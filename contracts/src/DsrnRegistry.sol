// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title DSRN Registry — Deterministic State Replay Network Commitment Registry
/// @notice Records immutable commitments, TapeOut circuit references, explicit versioning,
///         and publication provenance for Replay Capsules on X Layer.
/// @dev Stores ONLY compact commitments and metadata onchain; capsule payloads stay offchain.
///      IMPORTANT: This contract proves publication/provenance of a commitment; it does NOT
///      claim that a replay is correct merely because a manifest hash was published.
///      Independent verifiers must check payload canonical hash and evaluate the TapeOut circuit.
contract DsrnRegistry {
    string public constant REGISTRY_VERSION = "1.0.0";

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

    mapping(bytes32 => CapsuleRecord) private _capsules;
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

    error InvalidCapsuleId();
    error InvalidManifestHash();
    error InvalidProcessor();
    error InvalidCircuitId();
    error InvalidModelVersion();
    error CapsuleAlreadyPublished(bytes32 capsuleId);
    error ParentCapsuleNotFound(bytes32 parentCapsuleId);
    error CapsuleNotFound(bytes32 capsuleId);
    error IndexOutOfBounds(uint256 index, uint256 length);

    /// @notice Publish a Replay Capsule commitment and its TapeOut circuit reference.
    /// @param capsuleId Deterministic bytes32 identifier (e.g. sha256(capsule_id)).
    /// @param manifestHash SHA-256 digest of the canonicalized Replay Capsule v1 manifest.
    /// @param processor TapeOut processor contract address on this chain.
    /// @param circuitId TapeOut circuit token ID on `processor` (starts at 1 per TAP-02).
    /// @param modelVersion Explicit positive integer version of the DSRN reference model.
    /// @param parentCapsuleId Optional parent capsule ID for version lineage (`bytes32(0)` for root).
    function publishCapsule(
        bytes32 capsuleId,
        bytes32 manifestHash,
        address processor,
        uint256 circuitId,
        uint32 modelVersion,
        bytes32 parentCapsuleId
    ) external {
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

    /// @notice Check whether a capsule ID has been published.
    function hasCapsule(bytes32 capsuleId) external view returns (bool) {
        return _capsules[capsuleId].publisher != address(0);
    }

    /// @notice Check whether an offchain capsule's manifest hash and TapeOut reference match
    ///         the onchain commitment. Does NOT verify replay execution itself.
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
