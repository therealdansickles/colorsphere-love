// SPDX-License-Identifier: MIT
//
// ColorsphereController
//
// Handles commit–reveal registrations and renewals for Colorsphere names.  This
// contract interacts with the ColorspherePhraseRegistry to mint tokens and with
// the ColorspherePriceOracle to determine costs.  Users submit a commitment
// hash, wait for a minimum delay, then reveal the name and secret.  Payments
// collected are forwarded to the contract owner.

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

import "./ColorspherePhraseRegistry.sol";
import "./ColorspherePriceOracle.sol";

/**
 * @title ColorsphereController
 * @notice Implements commit–reveal registration of Colorsphere names.
 */
contract ColorsphereController is Ownable {
    ColorspherePhraseRegistry public immutable registry;
    ColorspherePriceOracle public immutable priceOracle;

    /// @notice Minimum commitment age: users must wait at least this long between
    /// `commit` and `register` to avoid frontrunning.  Defaults to 60 seconds.
    uint256 public minCommitmentAge = 60;

    /// @notice Maximum commitment age: commitments expire after this period.
    /// Defaults to 24 hours.  Users must register before expiry or re‑commit.
    uint256 public maxCommitmentAge = 24 hours;

    /// @dev Mapping of commitment hash to timestamp.
    mapping(bytes32 => uint256) public commitments;

    event NameRegistered(string phrase, bytes32 phraseId, address indexed owner, uint256 cost, uint256 expires);
    event NameRenewed(string phrase, bytes32 phraseId, uint256 cost, uint256 expires);
    event CommitmentMade(bytes32 indexed commitment, address indexed sender);
    event CommitmentConsumed(bytes32 indexed commitment);
    event FundsWithdrawn(address indexed to, uint256 amount);

    constructor(ColorspherePhraseRegistry _registry, ColorspherePriceOracle _priceOracle) Ownable(msg.sender) {
        registry = _registry;
        priceOracle = _priceOracle;
    }

    /**
     * @notice Create a commitment to register a phrase.  The commitment is the
     *         keccak256 of the canonical phrase ID, the intended owner, and a secret.
     * @param phrase The raw phrase to register.
     * @param owner_ The address that will own the name.
     * @param secret A random secret used to ensure uniqueness and privacy.
     */
    function makeCommitment(string memory phrase, address owner_, bytes32 secret) public view returns (bytes32) {
        require(owner_ != address(0), "owner is zero");
        string memory canonical = _canonicalize(phrase);
        bytes32 phraseId = keccak256(bytes(canonical));
        return keccak256(abi.encode(phraseId, owner_, secret));
    }

    /**
     * @notice Submit a commitment.  The caller must later call register with the
     *         same parameters after `minCommitmentAge` seconds and before
     *         `maxCommitmentAge` seconds.
     * @param commitment The commitment returned by makeCommitment.
     */
    function commit(bytes32 commitment) external {
        require(commitment != bytes32(0), "invalid commitment");
        require(commitments[commitment] == 0, "commitment exists");
        commitments[commitment] = block.timestamp;
        emit CommitmentMade(commitment, msg.sender);
    }

    /**
     * @notice Register a phrase.  Requires a prior commitment and payment of the
     *         appropriate fee.  The caller may specify a different owner than
     *         themselves.  If the name is reserved, only the registry owner may
     *         register it.  See README for details on reserved names.
     * @param phrase The raw phrase to register (will be canonicalised).
     * @param owner_ The address that will own the name.
     * @param duration The registration duration in seconds.
     * @param secret The secret used during the commit.
     */
    function register(string calldata phrase, address owner_, uint256 duration, bytes32 secret) external payable {
        bytes32 commitment = makeCommitment(phrase, owner_, secret);
        uint256 committedAt = commitments[commitment];
        require(committedAt != 0, "no commitment found");
        require(block.timestamp - committedAt >= minCommitmentAge, "commitment too new");
        require(block.timestamp - committedAt <= maxCommitmentAge, "commitment expired");

        // Clear commitment
        delete commitments[commitment];
        emit CommitmentConsumed(commitment);

        // Canonicalise phrase and compute phraseId
        string memory canonical = _canonicalize(phrase);
        bytes32 phraseId = keccak256(bytes(canonical));
        // Check availability
        require(registry.available(phraseId), "name unavailable");
        // Check reserved names: only owner can register
        if (registry.reserved(phraseId)) {
            require(owner() == msg.sender, "reserved name");
        }
        // Price check
        uint256 cost = priceOracle.price(canonical, duration);
        require(msg.value >= cost, "insufficient payment");

        // Register via the registry
        registry.register(phraseId, owner_, duration);

        // Forward funds to contract owner
        payable(owner()).transfer(cost);
        // Refund overpayment if any
        if (msg.value > cost) {
            payable(msg.sender).transfer(msg.value - cost);
        }
        emit NameRegistered(canonical, phraseId, owner_, cost, registry.expiry(phraseId));
    }

    /**
     * @notice Renew a phrase.  Requires the correct payment.
     * @param phrase The raw phrase to renew (will be canonicalised).
     * @param duration Additional duration in seconds.
     */
    function renew(string calldata phrase, uint256 duration) external payable {
        string memory canonical = _canonicalize(phrase);
        bytes32 phraseId = keccak256(bytes(canonical));
        // Only the owner of the token (or an approved operator) can renew
        require(registry.ownerOf(uint256(phraseId)) == msg.sender || registry.isApprovedForAll(registry.ownerOf(uint256(phraseId)), msg.sender) || registry.getApproved(uint256(phraseId)) == msg.sender, "not authorised");
        // Compute cost and check payment
        uint256 cost = priceOracle.price(canonical, duration);
        require(msg.value >= cost, "insufficient payment");
        // Renew via registry
        registry.renew(phraseId, duration);
        payable(owner()).transfer(cost);
        if (msg.value > cost) {
            payable(msg.sender).transfer(msg.value - cost);
        }
        emit NameRenewed(canonical, phraseId, cost, registry.expiry(phraseId));
    }

    /**
     * @notice Compute the rental price for a given phrase and duration.
     */
    function rentPrice(string calldata phrase, uint256 duration) external view returns (uint256) {
        string memory canonical = _canonicalize(phrase);
        return priceOracle.price(canonical, duration);
    }

    /**
     * @notice Adjust commitment ages.  Only owner can call.
     */
    function setCommitmentAges(uint256 _minCommitmentAge, uint256 _maxCommitmentAge) external onlyOwner {
        require(_maxCommitmentAge > _minCommitmentAge, "invalid ages");
        minCommitmentAge = _minCommitmentAge;
        maxCommitmentAge = _maxCommitmentAge;
    }

    /**
     * @dev Converts an arbitrary string to a canonical form: ASCII lowercase
     *      conversion and collapse of multiple spaces.  Leading/trailing spaces
     *      are removed.  This function does not perform full Unicode
     *      normalisation; see README for notes.
     */
    function _canonicalize(string memory input) internal pure returns (string memory) {
        bytes memory inBytes = bytes(input);
        bytes memory outBytes = new bytes(inBytes.length);
        uint256 outLen = 0;
        bool inSpace = true;
        for (uint256 i = 0; i < inBytes.length; i++) {
            bytes1 b = inBytes[i];
            // Convert ASCII uppercase to lowercase
            if (b >= 0x41 && b <= 0x5A) {
                b = bytes1(uint8(b) + 32);
            }
            // If space, collapse multiple spaces
            if (b == 0x20 || b == 0x09) {
                if (!inSpace) {
                    outBytes[outLen++] = 0x20;
                    inSpace = true;
                }
                continue;
            }
            // Normal character
            outBytes[outLen++] = b;
            inSpace = false;
        }
        // Remove trailing space
        if (outLen > 0 && outBytes[outLen - 1] == 0x20) {
            outLen--;
        }
        bytes memory trimmed = new bytes(outLen);
        for (uint256 j = 0; j < outLen; j++) {
            trimmed[j] = outBytes[j];
        }
        return string(trimmed);
    }
}