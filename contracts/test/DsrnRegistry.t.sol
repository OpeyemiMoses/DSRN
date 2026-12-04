// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {DsrnRegistry} from "../src/DsrnRegistry.sol";

interface Vm {
    function prank(address) external;
    function expectRevert(bytes4) external;
    function expectRevert(bytes calldata) external;
    function expectEmit(bool, bool, bool, bool) external;
    function warp(uint256) external;
    function roll(uint256) external;
    function chainId(uint256) external;
}

contract MockTapeOutFactory {
    mapping(address => bool) public isCPU;

    function setCPU(address cpu, bool allowed) external {
        isCPU[cpu] = allowed;
    }
}

contract MockTapeOutProcessor {
    function eval(uint256 circuitId, bytes calldata inputs) external pure returns (bytes memory) {
        require(circuitId == 16 || circuitId == 6, "no circuit");
        // Deterministic mock output: XOR first byte with 0x55
        bytes memory out = new bytes(inputs.length);
        for (uint256 i = 0; i < inputs.length; i++) {
            out[i] = inputs[i] ^ bytes1(0x55);
        }
        return out;
    }

    function step(uint256 circuitId, bytes calldata state, bytes calldata inputs)
        external
        pure
        returns (bytes memory newState, bytes memory outputs)
    {
        require(circuitId == 10, "no circuit");
        newState = abi.encodePacked(state[0] ^ bytes1(0x01));
        outputs = abi.encodePacked(inputs.length > 0 ? inputs[0] : bytes1(0x01));
    }
}

contract DsrnRegistryTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    DsrnRegistry private registry;
    MockTapeOutFactory private factory;
    MockTapeOutProcessor private mockCpu;

    address private constant ALICE = address(0xA11CE);
    address private constant BOB = address(0xB0B);
    address private constant XLAYER_CPU41 = 0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88;

    event CapsulePublished(
        bytes32 indexed capsuleId,
        bytes32 indexed manifestHash,
        address indexed publisher,
        address processor,
        uint256 circuitId,
        uint32 modelVersion,
        bytes32 parentCapsuleId,
        uint32 capsuleVersion,
        uint256 tapeoutChainId
    );

    function setUp() public {
        vm.chainId(196);
        factory = new MockTapeOutFactory();
        mockCpu = new MockTapeOutProcessor();
        factory.setCPU(address(mockCpu), true);
        factory.setCPU(XLAYER_CPU41, true);
        registry = new DsrnRegistry(address(factory));
    }

    function testPublishAndReadRootCapsule() public {
        bytes32 id = keccak256("dsrn-capsule-1");
        bytes32 hash = keccak256("canonical-manifest-v1");

        vm.warp(1_796_300_000);
        vm.roll(77_621_218);
        vm.prank(ALICE);
        vm.expectEmit(true, true, true, true);
        emit CapsulePublished(id, hash, ALICE, XLAYER_CPU41, 16, 2, bytes32(0), 1, 196);

        registry.publishCapsule(id, hash, XLAYER_CPU41, 16, 2, bytes32(0));

        assert(registry.hasCapsule(id));
        assert(registry.capsuleCount() == 1);
        assert(registry.capsuleIdAt(0) == id);

        (bool verified,,,,,) = registry.getVerificationProof(id);
        assert(!verified);

        assert(registry.verifyCommitment(id, hash, XLAYER_CPU41, 16));
        assert(!registry.verifyCommitment(id, keccak256("wrong"), XLAYER_CPU41, 16));
    }

    function testPublishVerifiedCapsuleOnChainEvalAndDivergence() public {
        bytes32 id = keccak256("dsrn-verified-bug-1");
        bytes memory inputs = hex"1122";
        bytes memory expectedOut = hex"4477"; // 0x11^0x55 = 0x44, 0x22^0x55 = 0x77
        bytes memory buggyObserved = hex"9999";

        vm.prank(ALICE);
        bool divProven = registry.publishVerifiedCapsule(
            id,
            keccak256("manifest-bug-1"),
            address(mockCpu),
            16,
            2,
            bytes32(0),
            DsrnRegistry.TapeOutProofInput({
                stateBefore: hex"",
                transitionInputs: inputs,
                claimedExpectedOutput: expectedOut,
                observedOutput: buggyObserved,
                requireDivergence: true
            })
        );
        assert(divProven);

        {
            (
                bool verified,
                bool divergenceProven,
                bool stateful,
                bytes32 inputsHash,
                bytes32 expectedHash,
                bytes32 observedHash
            ) = registry.getVerificationProof(id);

            assert(verified);
            assert(divergenceProven);
            assert(!stateful);
            assert(inputsHash == keccak256(inputs));
            assert(expectedHash == keccak256(expectedOut));
            assert(observedHash == keccak256(buggyObserved));
        }

        // Publish verified child fix capsule (observed == expected, requireDivergence = false)
        bytes32 fixId = keccak256("dsrn-verified-fix-1");
        vm.prank(BOB);
        bool fixDiv = registry.publishVerifiedCapsule(
            fixId,
            keccak256("manifest-fix-1"),
            address(mockCpu),
            16,
            2,
            id,
            DsrnRegistry.TapeOutProofInput({
                stateBefore: hex"",
                transitionInputs: inputs,
                claimedExpectedOutput: expectedOut,
                observedOutput: expectedOut,
                requireDivergence: false
            })
        );
        assert(!fixDiv);

        {
            (bool fixVerified, bool fixDivStored,,,,) = registry.getVerificationProof(fixId);
            assert(fixVerified);
            assert(!fixDivStored);

            (,,,,, bytes32 parentId,,, uint32 ver,) = registry.getCapsule(fixId);
            assert(parentId == id);
            assert(ver == 2);
        }
    }

    function testPublishVerifiedCapsuleStatefulStep() public {
        bytes32 id = keccak256("dsrn-verified-stateful-1");
        vm.prank(ALICE);
        registry.publishVerifiedCapsule(
            id,
            keccak256("manifest-stateful"),
            address(mockCpu),
            10,
            2,
            bytes32(0),
            DsrnRegistry.TapeOutProofInput({
                stateBefore: hex"00",
                transitionInputs: hex"01",
                claimedExpectedOutput: hex"01",
                observedOutput: hex"01",
                requireDivergence: false
            })
        );
        (bool verified, bool divProven, bool stateful,,,) = registry.getVerificationProof(id);
        assert(verified);
        assert(!divProven);
        assert(stateful);
    }

    function testRevertVerifiedCapsuleOnSpoofedOutputOrFakeProcessorOrNoDivergence() public {
        bytes memory inputs = hex"1122";
        bytes memory expectedOut = hex"4477";
        bytes memory wrongOut = hex"0000";

        // 1. Spoofed TapeOut expected output MUST revert
        vm.expectRevert(
            abi.encodeWithSelector(
                DsrnRegistry.TapeOutOutputMismatch.selector,
                keccak256(expectedOut),
                keccak256(wrongOut)
            )
        );
        registry.publishVerifiedCapsule(
            keccak256("bad-out"),
            keccak256("m1"),
            address(mockCpu),
            16,
            2,
            bytes32(0),
            DsrnRegistry.TapeOutProofInput({
                stateBefore: hex"",
                transitionInputs: inputs,
                claimedExpectedOutput: wrongOut,
                observedOutput: hex"9999",
                requireDivergence: true
            })
        );

        // 2. Claiming divergence when observed == expected MUST revert
        vm.expectRevert(DsrnRegistry.DivergenceNotProven.selector);
        registry.publishVerifiedCapsule(
            keccak256("fake-div"),
            keccak256("m2"),
            address(mockCpu),
            16,
            2,
            bytes32(0),
            DsrnRegistry.TapeOutProofInput({
                stateBefore: hex"",
                transitionInputs: inputs,
                claimedExpectedOutput: expectedOut,
                observedOutput: expectedOut,
                requireDivergence: true
            })
        );

        // 3. Unregistered mock processor MUST revert
        address rogueCpu = address(0xDEAD);
        vm.expectRevert(
            abi.encodeWithSelector(
                DsrnRegistry.UnregisteredTapeOutProcessor.selector,
                rogueCpu
            )
        );
        registry.publishVerifiedCapsule(
            keccak256("rogue-cpu"),
            keccak256("m3"),
            rogueCpu,
            16,
            2,
            bytes32(0),
            DsrnRegistry.TapeOutProofInput({
                stateBefore: hex"",
                transitionInputs: inputs,
                claimedExpectedOutput: expectedOut,
                observedOutput: hex"9999",
                requireDivergence: true
            })
        );
    }

    function testRevertOnDuplicateCapsuleIdAndInvalidInputs() public {
        bytes32 id = keccak256("dup-id");
        bytes32 hash = keccak256("manifest-1");

        vm.prank(ALICE);
        registry.publishCapsule(id, hash, XLAYER_CPU41, 16, 2, bytes32(0));

        vm.prank(BOB);
        vm.expectRevert(
            abi.encodeWithSelector(DsrnRegistry.CapsuleAlreadyPublished.selector, id)
        );
        registry.publishCapsule(id, keccak256("manifest-2"), XLAYER_CPU41, 16, 2, bytes32(0));

        vm.expectRevert(DsrnRegistry.InvalidCapsuleId.selector);
        registry.publishCapsule(bytes32(0), hash, XLAYER_CPU41, 16, 2, bytes32(0));

        bytes32 missingParent = keccak256("missing-parent");
        vm.expectRevert(
            abi.encodeWithSelector(DsrnRegistry.ParentCapsuleNotFound.selector, missingParent)
        );
        registry.publishCapsule(keccak256("child-orphan"), hash, XLAYER_CPU41, 16, 2, missingParent);
    }

    function testFuzzPublishUniqueCapsules(
        bytes32 capsuleId,
        bytes32 manifestHash,
        address processor,
        uint256 circuitId,
        uint32 modelVersion
    ) public {
        if (
            capsuleId == bytes32(0) ||
            manifestHash == bytes32(0) ||
            processor == address(0) ||
            circuitId == 0 ||
            modelVersion == 0
        ) {
            return;
        }

        registry.publishCapsule(
            capsuleId,
            manifestHash,
            processor,
            circuitId,
            modelVersion,
            bytes32(0)
        );
        assert(registry.verifyCommitment(capsuleId, manifestHash, processor, circuitId));
    }
}
