// SPDX-License-Identifier: MIT
//
// ColorspherePhraseRegistry
//
// A lightweight registry contract for leasing words and phrases.  Inspired by the
// Ethereum Name Service (ENS) .eth registrar, this contract holds the
// authoritative mapping from phrase IDs to owners and expiry times.  It is
// designed to be called by a controller contract that implements commit–reveal
// registration and pricing logic.  The registry itself only enforces access
// control and tracks ownership; it does not perform pricing or reservations.
//
// Note: this contract is released under the MIT licence to match ENS.  See
// LICENCE file for details.  You must retain this header and the LICENCE text
// when copying or modifying this file.

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ColorspherePhraseRegistry
 * @notice Stores ownership and expiry data for Colorsphere phrase tokens.  Only the
 *         designated controller may register or renew names.  The contract is
 *         deliberately minimal: it does not implement commit–reveal or pricing.
 */
contract ColorspherePhraseRegistry is ERC721, Ownable {
    /// @notice The controller authorised to call register and renew.
    address public controller;

    /// @notice Grace period after expiry during which the previous owner can renew.
    ///         After this period, the name is available for auction.  Defaults to
    ///         90 days (approximately the ENS grace period).
    uint256 public constant GRACE_PERIOD = 90 days;

    /// @dev Mapping from phraseId to expiry timestamp.
    mapping(bytes32 => uint256) private _expiries;

    /// @dev Mapping of reserved names (e.g., sensitive or trademarked phrases) to
    /// boolean.  Reserved names can only be registered by the owner.  This map
    /// should be populated via the `setReserved` function.
    mapping(bytes32 => bool) public reserved;

    /// Events
    event NameRegistered(bytes32 indexed phraseId, address indexed owner, uint256 expiry);
    event NameRenewed(bytes32 indexed phraseId, uint256 newExpiry);
    event ControllerChanged(address indexed oldController, address indexed newController);
    event ReservedStatusChanged(bytes32 indexed phraseId, bool reserved);

    constructor(address _controller) ERC721("Colorsphere Phrase", "CSPH") Ownable(msg.sender) {
        require(_controller != address(0), "invalid controller");
        controller = _controller;
    }

    /**
     * @notice Only the authorised controller may call functions with this modifier.
     */
    modifier onlyController() {
        require(msg.sender == controller, "caller is not controller");
        _;
    }

    /**
     * @notice Change the controller.  Only the owner can call this.
     */
    function setController(address newController) external onlyOwner {
        require(newController != address(0), "new controller is zero");
        address old = controller;
        controller = newController;
        emit ControllerChanged(old, newController);
    }

    /**
     * @notice Mark or unmark a phrase ID as reserved.  Reserved names may only
     *         be registered by the owner (e.g. to protect brands or slurs).
     */
    function setReserved(bytes32 phraseId, bool isReserved) external onlyOwner {
        reserved[phraseId] = isReserved;
        emit ReservedStatusChanged(phraseId, isReserved);
    }

    /**
     * @notice Register a new name.  Can only be called by the controller.  Reverts
     *         if the phrase is still within its active or grace period.
     * @param phraseId The canonicalised keccak256 hash of the phrase.
     * @param owner_ The address that will own the new token.
     * @param duration Registration duration in seconds.
     */
    function register(bytes32 phraseId, address owner_, uint256 duration) external onlyController {
        require(owner_ != address(0), "invalid owner");
        uint256 currentExpiry = _expiries[phraseId];
        require(currentExpiry + GRACE_PERIOD < block.timestamp, "name not available");
        // If the name is currently owned, burn it first.  This ensures the tokenId
        // can be reused without lingering approvals.
        if (_ownerOf(uint256(phraseId)) != address(0)) {
            _burn(uint256(phraseId));
        }
        _mint(owner_, uint256(phraseId));
        uint256 newExpiry = block.timestamp + duration;
        _expiries[phraseId] = newExpiry;
        emit NameRegistered(phraseId, owner_, newExpiry);
    }

    /**
     * @notice Renew an existing name.  Can only be called by the controller.
     * @param phraseId The phraseId to renew.
     * @param duration Additional duration in seconds.
     */
    function renew(bytes32 phraseId, uint256 duration) external onlyController {
        require(_ownerOf(uint256(phraseId)) != address(0), "not registered");
        uint256 currentExpiry = _expiries[phraseId];
        require(currentExpiry + GRACE_PERIOD >= block.timestamp, "not within renewal period");
        uint256 newExpiry = currentExpiry + duration;
        _expiries[phraseId] = newExpiry;
        emit NameRenewed(phraseId, newExpiry);
    }

    /**
     * @notice Returns true if the name is available for registration.  A name is
     *         available if the current time is greater than expiry + grace period.
     */
    function available(bytes32 phraseId) public view returns (bool) {
        return _expiries[phraseId] + GRACE_PERIOD < block.timestamp;
    }

    /**
     * @notice Returns the expiry timestamp for a given phrase.
     */
    function expiry(bytes32 phraseId) external view returns (uint256) {
        return _expiries[phraseId];
    }

    /**
     * @dev We override the tokenURI function to return an empty string.  In a full
     *      implementation, this would point to metadata describing the name.
     */
    function tokenURI(uint256 /*tokenId*/) public view override returns (string memory) {
        return "";
    }
}