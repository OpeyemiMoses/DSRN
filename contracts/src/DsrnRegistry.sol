// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ITapeOutFactory {
    function isCPU(address cpu) external view returns (bool);
}

interface ITapeOutProcessor {
    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory);
    function step(uint256 id, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs);
}

/// @title DSRN Registry v2 — Onchain TapeOut-Verifying Replay Capsule Registry
/// @notice Records immutable Replay Capsule commitments, parent->child lineage,
///         and chain-enforced TapeOut circuit transition & divergence proofs on X Layer.
/// @dev Two publication modes are cleanly separated:
///      1. `publishCapsule(...)` — Commitment & lineage provenance only (`verified == false`).
///      2. `publishVerifiedCapsule(...)` — Verifies `ITapeOutFactory.isCPU(processor)` and
///         invokes `ITapeOutProcessor.eval()` or `.step()` ONCHAIN inside the transaction,
///         cryptographically proving expected hardware output and optional observed-vs-expected
///         divergence (`verified == true`).
///      Payloads remain offchain; only compact hashes and circuit proofs are stored.
contract DsrnRegistry {
    string public constant REGISTRY_VERSION = "2.0.0";

    /// @notice Official TapeOut ProcessorFactory on this chain (`0x1f09...0761` on X Layer 196).
    address public immutable tapeoutFactory;

    struct CapsuleRecord {
        address publisher;
        bytes32 manifestHash;
        address processor;
        uint256 circuitId;
        uint32 modelVersion;
        bytes32 parentCapsuleId;
        uint256 publishedAt;
        uint256 blockNumber;
        uint32 capsuleVersion;
        uint256 tapeoutChainId;
    }

    struct OnChainTapeOutProof {
        bool verified;
        bool divergenceProven;
        bool stateful;
        bytes32 inputsHash;
        bytes32 expectedOutputHash;
        bytes32 observedOutputHash;
    }

    struct TapeOutProofInput {
        bytes stateBefore;
        bytes transitionInputs;
        bytes claimedExpectedOutput;
        bytes observedOutput;
        bool requireDivergence;
    }

    mapping(bytes32 => CapsuleRecord) private _capsules;
    mapping(bytes32 => OnChainTapeOutProof) private _proofs;
    bytes32[] private _capsuleIds;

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

    event VerifiedCapsulePublished(
        bytes32 indexed capsuleId,
        bytes32 indexed manifestHash,
        address indexed publisher,
        address processor,
        uint256 circuitId,
        bool divergenceProven,
        bool stateful,
        bytes32 inputsHash,
        bytes32 expectedOutputHash,
        bytes32 observedOutputHash
    );

    error InvalidCapsuleId();
    error InvalidManifestHash();
    error InvalidProcessor();
    error InvalidCircuitId();
    error InvalidModelVersion();
    error CapsuleAlreadyPublished(bytes32 capsuleId);
    error ParentCapsuleNotFound(bytes32 parentCapsuleId);
    error CapsuleNotFound(bytes32 capsuleId);
    error IndexOutOfBounds(uint256 index, uint256 length);
    error UnregisteredTapeOutProcessor(address processor);
    error TapeOutOutputMismatch(bytes32 actualHash, bytes32 claimedHash);
    error DivergenceNotProven();

    constructor(address _tapeoutFactory) {
        tapeoutFactory = _tapeoutFactory;
    }

    /// @notice Publish a commitment-only Replay Capsule record (`proof.verified == false`).
    function publishCapsule(
        bytes32 capsuleId,
        bytes32 manifestHash,
        address processor,
        uint256 circuitId,
        uint32 modelVersion,
        bytes32 parentCapsuleId
    ) external {
        _storeRecord(
            capsuleId,
            manifestHash,
            processor,
            circuitId,
            modelVersion,
            parentCapsuleId
        );
    }

    /// @notice Execute the referenced TapeOut circuit ONCHAIN (`eval` or `step`), verify
    ///         that its hardware output matches `claimedExpectedOutput`, optionally prove
    ///         that `observedOutput != expectedOutput`, and record an immutable proof.
    /// @param capsuleId Deterministic bytes32 identifier (e.g. sha256(capsule_id)).
    /// @param manifestHash SHA-256 digest of the canonicalized Replay Capsule v1 manifest.
    /// @param processor Registered TapeOut processor contract verified against `tapeoutFactory`.
    /// @param circuitId TapeOut circuit token ID on `processor` (e.g. DSRN 32-bit #16 or #6).
    /// @param modelVersion Positive integer version of the DSRN reference model.
    /// @param parentCapsuleId Parent capsule ID for lineage (`bytes32(0)` for root).
    /// @param proofInput Packed TapeOut state, inputs, expected/observed outputs, and divergence requirement.
    function publishVerifiedCapsule(
        bytes32 capsuleId,
        bytes32 manifestHash,
        address processor,
        uint256 circuitId,
        uint32 modelVersion,
        bytes32 parentCapsuleId,
        TapeOutProofInput calldata proofInput
    ) external returns (bool divergenceProven) {
        OnChainTapeOutProof memory proof = _executeAndVerifyTapeOut(
            processor,
            circuitId,
            proofInput
        );
        divergenceProven = proof.divergenceProven;

        _storeRecord(
            capsuleId,
            manifestHash,
            processor,
            circuitId,
            modelVersion,
            parentCapsuleId
        );

        _proofs[capsuleId] = proof;

        emit VerifiedCapsulePublished(
            capsuleId,
            manifestHash,
            msg.sender,
            processor,
            circuitId,
            proof.divergenceProven,
            proof.stateful,
            proof.inputsHash,
            proof.expectedOutputHash,
            proof.observedOutputHash
        );
    }

    function _executeAndVerifyTapeOut(
        address processor,
        uint256 circuitId,
        TapeOutProofInput calldata proofInput
    ) internal view returns (OnChainTapeOutProof memory proof) {
        if (processor == address(0)) revert InvalidProcessor();
        if (tapeoutFactory != address(0)) {
            if (!ITapeOutFactory(tapeoutFactory).isCPU(processor)) {
                revert UnregisteredTapeOutProcessor(processor);
            }
        }

        bool stateful = proofInput.stateBefore.length > 0;
        bytes memory actualOutput;
        if (stateful) {
            (, actualOutput) = ITapeOutProcessor(processor).step(
                circuitId,
                proofInput.stateBefore,
                proofInput.transitionInputs
            );
        } else {
            actualOutput = ITapeOutProcessor(processor).eval(
                circuitId,
                proofInput.transitionInputs
            );
        }

        bytes32 actualHash = keccak256(actualOutput);
        bytes32 claimedHash = keccak256(proofInput.claimedExpectedOutput);
        if (actualHash != claimedHash) {
            revert TapeOutOutputMismatch(actualHash, claimedHash);
        }

        bytes32 observedHash = keccak256(proofInput.observedOutput);
        bool divergenceProven = (actualHash != observedHash);
        if (proofInput.requireDivergence && !divergenceProven) {
            revert DivergenceNotProven();
        }

        proof = OnChainTapeOutProof({
            verified: true,
            divergenceProven: divergenceProven,
            stateful: stateful,
            inputsHash: keccak256(
                abi.encodePacked(proofInput.stateBefore, proofInput.transitionInputs)
            ),
            expectedOutputHash: actualHash,
            observedOutputHash: observedHash
        });
    }

    function _storeRecord(
        bytes32 capsuleId,
        bytes32 manifestHash,
        address processor,
        uint256 circuitId,
        uint32 modelVersion,
        bytes32 parentCapsuleId
    ) internal {
        if (capsuleId == bytes32(0)) revert InvalidCapsuleId();
        if (manifestHash == bytes32(0)) revert InvalidManifestHash();
        if (processor == address(0)) revert InvalidProcessor();
        if (circuitId == 0) revert InvalidCircuitId();
        if (modelVersion == 0) revert InvalidModelVersion();
        if (_capsules[capsuleId].publisher != address(0)) {
            revert CapsuleAlreadyPublished(capsuleId);
        }

        uint32 capsuleVersion = 1;
        if (parentCapsuleId != bytes32(0)) {
            CapsuleRecord storage parent = _capsules[parentCapsuleId];
            if (parent.publisher == address(0)) {
                revert ParentCapsuleNotFound(parentCapsuleId);
            }
            capsuleVersion = parent.capsuleVersion + 1;
        }

        uint256 chainId = block.chainid;
        _capsules[capsuleId] = CapsuleRecord({
            publisher: msg.sender,
            manifestHash: manifestHash,
            processor: processor,
            circuitId: circuitId,
            modelVersion: modelVersion,
            parentCapsuleId: parentCapsuleId,
            publishedAt: block.timestamp,
            blockNumber: block.number,
            capsuleVersion: capsuleVersion,
            tapeoutChainId: chainId
        });

        _capsuleIds.push(capsuleId);

        emit CapsulePublished(
            capsuleId,
            manifestHash,
            msg.sender,
            processor,
            circuitId,
            modelVersion,
            parentCapsuleId,
            capsuleVersion,
            chainId
        );
    }

    /// @notice Read a published capsule commitment record.
    function getCapsule(bytes32 capsuleId)
        external
        view
        returns (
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
        )
    {
        CapsuleRecord storage rec = _capsules[capsuleId];
        if (rec.publisher == address(0)) revert CapsuleNotFound(capsuleId);
        return (
            rec.publisher,
            rec.manifestHash,
            rec.processor,
            rec.circuitId,
            rec.modelVersion,
            rec.parentCapsuleId,
            rec.publishedAt,
            rec.blockNumber,
            rec.capsuleVersion,
            rec.tapeoutChainId
        );
    }

    /// @notice Read the onchain TapeOut verification proof for a published capsule.
    function getVerificationProof(bytes32 capsuleId)
        external
        view
        returns (
            bool verified,
            bool divergenceProven,
            bool stateful,
            bytes32 inputsHash,
            bytes32 expectedOutputHash,
            bytes32 observedOutputHash
        )
    {
        if (_capsules[capsuleId].publisher == address(0)) {
            revert CapsuleNotFound(capsuleId);
        }
        OnChainTapeOutProof storage p = _proofs[capsuleId];
        return (
            p.verified,
            p.divergenceProven,
            p.stateful,
            p.inputsHash,
            p.expectedOutputHash,
            p.observedOutputHash
        );
    }

    /// @notice Check whether a capsule ID has been published.
    function hasCapsule(bytes32 capsuleId) external view returns (bool) {
        return _capsules[capsuleId].publisher != address(0);
    }

    /// @notice Check whether an offchain capsule's manifest hash and TapeOut reference match.
    function verifyCommitment(
        bytes32 capsuleId,
        bytes32 manifestHash,
        address processor,
        uint256 circuitId
    ) external view returns (bool) {
        CapsuleRecord storage rec = _capsules[capsuleId];
        if (rec.publisher == address(0)) return false;
        return (
            rec.manifestHash == manifestHash &&
            rec.processor == processor &&
            rec.circuitId == circuitId
        );
    }

    /// @notice Total number of published capsules in this registry.
    function capsuleCount() external view returns (uint256) {
        return _capsuleIds.length;
    }

    /// @notice Enumerate published capsule IDs by insertion index.
    function capsuleIdAt(uint256 index) external view returns (bytes32) {
        uint256 len = _capsuleIds.length;
        if (index >= len) revert IndexOutOfBounds(index, len);
        return _capsuleIds[index];
    }
}
