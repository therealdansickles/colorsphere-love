// SPDX-License-Identifier: MIT
//
// L1IdentityVerifier
//
// Verifies L1 Soulbound ownership using merkle proofs. The merkle root is
// periodically updated by an authorized updater (can be automated via a keeper
// or manual updates). Users prove their L1 identity by providing a merkle proof
// that their address is included in the current snapshot.

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

/**
 * @title L1IdentityVerifier
 * @notice Verifies L1 Soulbound token ownership via merkle proofs.
 *         The merkle tree is a snapshot of all L1 Soulbound holders.
 */
contract L1IdentityVerifier is Ownable {
    /// @notice Current merkle root of L1 Soulbound holders
    bytes32 public merkleRoot;

    /// @notice Block number on L1 when the merkle root was captured
    uint256 public snapshotBlock;

    /// @notice Timestamp when the merkle root was last updated
    uint256 public lastUpdated;

    /// @notice Address authorized to update the merkle root
    address public updater;

    /// @notice Mapping of addresses that have verified their L1 identity
    /// This caches verification so users don't need to prove every time
    mapping(address => bool) public verified;

    /// @notice Mapping to track if an address was verified in a specific root
    /// Allows re-verification when root changes
    mapping(address => bytes32) public verifiedInRoot;

    event MerkleRootUpdated(bytes32 indexed oldRoot, bytes32 indexed newRoot, uint256 snapshotBlock);
    event UpdaterChanged(address indexed oldUpdater, address indexed newUpdater);
    event IdentityVerified(address indexed account, bytes32 indexed merkleRoot);
    event IdentityRevoked(address indexed account);

    constructor() Ownable(msg.sender) {}

    /**
     * @notice Set the authorized updater address. Only owner can call.
     * @param newUpdater Address authorized to update merkle roots.
     */
    function setUpdater(address newUpdater) external onlyOwner {
        address old = updater;
        updater = newUpdater;
        emit UpdaterChanged(old, newUpdater);
    }

    /**
     * @notice Update the merkle root. Only owner or updater can call.
     * @param newRoot New merkle root of L1 Soulbound holders.
     * @param _snapshotBlock L1 block number when snapshot was taken.
     */
    function updateMerkleRoot(bytes32 newRoot, uint256 _snapshotBlock) external {
        require(msg.sender == owner() || msg.sender == updater, "not authorized");
        require(newRoot != bytes32(0), "invalid root");

        bytes32 oldRoot = merkleRoot;
        merkleRoot = newRoot;
        snapshotBlock = _snapshotBlock;
        lastUpdated = block.timestamp;

        emit MerkleRootUpdated(oldRoot, newRoot, _snapshotBlock);
    }

    /**
     * @notice Verify L1 identity using a merkle proof.
     *         Once verified, the address is cached until the root changes.
     * @param proof Merkle proof that the sender is in the tree.
     */
    function verifyIdentity(bytes32[] calldata proof) external {
        require(merkleRoot != bytes32(0), "merkle root not set");

        // Create leaf from sender address
        bytes32 leaf = keccak256(abi.encodePacked(msg.sender));

        // Verify the proof
        require(MerkleProof.verify(proof, merkleRoot, leaf), "invalid proof");

        // Cache verification
        verified[msg.sender] = true;
        verifiedInRoot[msg.sender] = merkleRoot;

        emit IdentityVerified(msg.sender, merkleRoot);
    }

    /**
     * @notice Check if an address has verified L1 identity.
     *         Returns true if verified in the current merkle root.
     * @param account Address to check.
     */
    function hasVerifiedIdentity(address account) external view returns (bool) {
        // Must be verified and verification must be in current root
        return verified[account] && verifiedInRoot[account] == merkleRoot;
    }

    /**
     * @notice Check if an address is in the merkle tree (without caching).
     * @param account Address to check.
     * @param proof Merkle proof for the address.
     */
    function isInMerkleTree(address account, bytes32[] calldata proof) external view returns (bool) {
        if (merkleRoot == bytes32(0)) return false;
        bytes32 leaf = keccak256(abi.encodePacked(account));
        return MerkleProof.verify(proof, merkleRoot, leaf);
    }

    /**
     * @notice Revoke cached verification for an address. Only owner can call.
     *         Useful if an address is found to be invalid.
     * @param account Address to revoke.
     */
    function revokeVerification(address account) external onlyOwner {
        verified[account] = false;
        emit IdentityRevoked(account);
    }

    /**
     * @notice Batch revoke verifications. Only owner can call.
     * @param accounts Addresses to revoke.
     */
    function batchRevokeVerifications(address[] calldata accounts) external onlyOwner {
        for (uint256 i = 0; i < accounts.length; i++) {
            verified[accounts[i]] = false;
            emit IdentityRevoked(accounts[i]);
        }
    }

    /**
     * @notice Get verification status details for an address.
     * @param account Address to query.
     * @return isVerified Whether the address is currently verified.
     * @return rootVerifiedIn The merkle root the address was verified in.
     * @return needsReverification Whether verification is stale (root changed).
     */
    function getVerificationStatus(address account) external view returns (
        bool isVerified,
        bytes32 rootVerifiedIn,
        bool needsReverification
    ) {
        isVerified = verified[account] && verifiedInRoot[account] == merkleRoot;
        rootVerifiedIn = verifiedInRoot[account];
        needsReverification = verified[account] && verifiedInRoot[account] != merkleRoot;
    }
}
