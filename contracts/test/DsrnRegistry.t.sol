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

contract DsrnRegistryTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    DsrnRegistry private registry;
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
        registry = new DsrnRegistry();
    }

    function testPublishAndReadRootCapsule() public {
        bytes32 id = keccak256("dsrn-capsule-1");
        bytes32 hash = keccak256("canonical-manifest-v1");

        vm.warp(1_796_300_000);
        vm.roll(77_568_000);
        vm.prank(ALICE);
        vm.expectEmit(true, true, true, true);
        emit CapsulePublished(id, hash, ALICE, XLAYER_CPU41, 6, 1, bytes32(0), 1, 196);

        registry.publishCapsule(id, hash, XLAYER_CPU41, 6, 1, bytes32(0));

        assert(registry.hasCapsule(id));
        assert(registry.capsuleCount() == 1);
        assert(registry.capsuleIdAt(0) == id);

        (
            address publisher,
            bytes32 manifestHash,
            address processor,
            uint256 circuitId,
            uint32 modelVersion,
            bytes32 parentCapsuleId,
            uint256 publishedAt,
            uint256 blockNumber,
            uint32 capsuleVersion,
            uint256 tapeoutChainId
        ) = registry.getCapsule(id);

        assert(publisher == ALICE);
        assert(manifestHash == hash);
        assert(processor == XLAYER_CPU41);
        assert(circuitId == 6);
        assert(modelVersion == 1);
        assert(parentCapsuleId == bytes32(0));
        assert(publishedAt == 1_796_300_000);
        assert(blockNumber == 77_568_000);
        assert(capsuleVersion == 1);
        assert(tapeoutChainId == 196);

        assert(registry.verifyCommitment(id, hash, XLAYER_CPU41, 6));
        assert(!registry.verifyCommitment(id, keccak256("wrong"), XLAYER_CPU41, 6));
        assert(!registry.verifyCommitment(id, hash, XLAYER_CPU41, 7));
    }

    function testPublishChildCapsuleIncrementsVersion() public {
        bytes32 rootId = keccak256("root");
        bytes32 childId = keccak256("child");
        bytes32 rootHash = keccak256("manifest-root");
        bytes32 childHash = keccak256("manifest-child");

        vm.prank(ALICE);
        registry.publishCapsule(rootId, rootHash, XLAYER_CPU41, 6, 1, bytes32(0));

        vm.prank(BOB);
        registry.publishCapsule(childId, childHash, XLAYER_CPU41, 6, 1, rootId);

        (
            address publisher,
            bytes32 manifestHash,
            ,
            ,
            ,
            bytes32 parentId,
            ,
            ,
            uint32 capsuleVersion,
            uint256 chainId
        ) = registry.getCapsule(childId);

        assert(publisher == BOB);
        assert(manifestHash == childHash);
        assert(parentId == rootId);
        assert(capsuleVersion == 2);
        assert(chainId == 196);
        assert(registry.capsuleCount() == 2);
    }

    function testRevertOnDuplicateCapsuleId() public {
        bytes32 id = keccak256("dup-id");
        bytes32 hash = keccak256("manifest-1");

        vm.prank(ALICE);
        registry.publishCapsule(id, hash, XLAYER_CPU41, 6, 1, bytes32(0));

        vm.prank(BOB);
        vm.expectRevert(
            abi.encodeWithSelector(DsrnRegistry.CapsuleAlreadyPublished.selector, id)
        );
        registry.publishCapsule(id, keccak256("manifest-2"), XLAYER_CPU41, 6, 1, bytes32(0));
    }

    function testRevertOnInvalidInputsAndMissingParent() public {
        bytes32 id = keccak256("ok-id");
        bytes32 hash = keccak256("ok-hash");

        vm.expectRevert(DsrnRegistry.InvalidCapsuleId.selector);
        registry.publishCapsule(bytes32(0), hash, XLAYER_CPU41, 6, 1, bytes32(0));

        vm.expectRevert(DsrnRegistry.InvalidManifestHash.selector);
        registry.publishCapsule(id, bytes32(0), XLAYER_CPU41, 6, 1, bytes32(0));

        vm.expectRevert(DsrnRegistry.InvalidProcessor.selector);
        registry.publishCapsule(id, hash, address(0), 6, 1, bytes32(0));

        vm.expectRevert(DsrnRegistry.InvalidCircuitId.selector);
        registry.publishCapsule(id, hash, XLAYER_CPU41, 0, 1, bytes32(0));

        vm.expectRevert(DsrnRegistry.InvalidModelVersion.selector);
        registry.publishCapsule(id, hash, XLAYER_CPU41, 6, 0, bytes32(0));

        bytes32 missingParent = keccak256("nonexistent-parent");
        vm.expectRevert(
            abi.encodeWithSelector(
                DsrnRegistry.ParentCapsuleNotFound.selector,
                missingParent
            )
        );
        registry.publishCapsule(id, hash, XLAYER_CPU41, 6, 1, missingParent);
    }

    function testRevertGetCapsuleWhenMissing() public {
        bytes32 missing = keccak256("does-not-exist");
        assert(!registry.hasCapsule(missing));
        assert(!registry.verifyCommitment(missing, keccak256("h"), XLAYER_CPU41, 6));

        vm.expectRevert(
            abi.encodeWithSelector(DsrnRegistry.CapsuleNotFound.selector, missing)
        );
        registry.getCapsule(missing);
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
