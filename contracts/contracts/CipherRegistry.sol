// SPDX-License-Identifier: MIT
//
// CipherRegistry
//
// Stores metadata about artist‑defined ciphers.  Each cipher defines a unique
// rendering programme for phrase or address tokens.  The registry tracks
// supply limits, fees and royalties.  Ciphers are added by artists and are
// immutable once published, except for toggling their active status.

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title CipherRegistry
 * @notice Registry of ciphers (art programmes) available in Colorsphere.  Artists
 *         register a cipher with a unique ID, supply caps and fee settings.
 */
contract CipherRegistry is Ownable {
    /// @notice The authorized minter contract that can record claims
    address public minter;

    constructor() Ownable(msg.sender) {}

    struct Cipher {
        uint32 id;                  // Unique identifier
        string name;                // Human‑readable name
        address artist;             // Creator of the cipher
        uint256 maxClaimsPerPhrase; // Maximum claims per phrase (0 = unlimited)
        uint256 maxClaimsPerAddress;// Maximum claims per address (0 = unlimited)
        uint256 maxSupply;          // Global supply cap (0 = unlimited)
        uint256 totalSupply;        // Total minted so far
        uint256 claimFee;           // Fee in wei per claim
        address royaltyReceiver;    // Receiver of secondary royalties
        uint96 royaltyBps;          // Royalty basis points (e.g. 500 = 5%)
        bool active;                // Whether claims are permitted
    }

    /// @notice Next cipher identifier (incremental).
    uint32 public nextCipherId = 1;

    /// @dev Mapping from cipher ID to cipher metadata.
    mapping(uint32 => Cipher) public ciphers;

    event CipherAdded(uint32 indexed id, string name, address indexed artist);
    event CipherUpdated(uint32 indexed id, bool active, uint256 claimFee);
    event SupplyIncremented(uint32 indexed id, uint256 newTotal);
    event MinterUpdated(address indexed oldMinter, address indexed newMinter);

    /**
     * @notice Set the authorized minter contract.  Only owner may call.
     * @param newMinter Address of the CipherNFT contract.
     */
    function setMinter(address newMinter) external onlyOwner {
        address old = minter;
        minter = newMinter;
        emit MinterUpdated(old, newMinter);
    }

    /**
     * @notice Register a new cipher.  Only the owner may call this function to
     *         prevent arbitrary spam.  Artists can coordinate with the owner to
     *         publish their ciphers.
     *
     * @param name Human‑readable name of the cipher.
     * @param artist Address of the cipher creator (receives primary claim fees).
     * @param maxClaimsPerPhrase Maximum claims allowed per phrase (0 = unlimited).
     * @param maxClaimsPerAddress Maximum claims allowed per address (0 = unlimited).
     * @param maxSupply Total supply cap (0 = unlimited).
     * @param claimFee Fee in wei per claim.
     * @param royaltyReceiver Address to receive secondary royalties.
     * @param royaltyBps Royalty fee in basis points (e.g. 500 = 5%).
     */
    function addCipher(
        string calldata name,
        address artist,
        uint256 maxClaimsPerPhrase,
        uint256 maxClaimsPerAddress,
        uint256 maxSupply,
        uint256 claimFee,
        address royaltyReceiver,
        uint96 royaltyBps
    ) external onlyOwner returns (uint32) {
        require(bytes(name).length > 0, "name required");
        require(artist != address(0), "artist is zero");
        require(royaltyBps <= 1_0000, "royalty too high"); // Max 100%
        uint32 id = nextCipherId++;
        ciphers[id] = Cipher({
            id: id,
            name: name,
            artist: artist,
            maxClaimsPerPhrase: maxClaimsPerPhrase,
            maxClaimsPerAddress: maxClaimsPerAddress,
            maxSupply: maxSupply,
            totalSupply: 0,
            claimFee: claimFee,
            royaltyReceiver: royaltyReceiver,
            royaltyBps: royaltyBps,
            active: true
        });
        emit CipherAdded(id, name, artist);
        return id;
    }

    /**
     * @notice Update cipher status and claim fee.  Only owner may call.
     * @param id Cipher ID to update.
     * @param active Whether the cipher should be active for claims.
     * @param claimFee New fee per claim (set to 0 to keep previous value).
     */
    function updateCipher(uint32 id, bool active, uint256 claimFee) external onlyOwner {
        Cipher storage cipher = ciphers[id];
        require(cipher.id != 0, "unknown cipher");
        cipher.active = active;
        if (claimFee > 0) {
            cipher.claimFee = claimFee;
        }
        emit CipherUpdated(id, active, cipher.claimFee);
    }

    /**
     * @notice Record a new claim on a cipher.  Called by the minter contract on
     *         successful mint.  Increments total supply and enforces global cap.
     *         Reverts if supply would exceed `maxSupply`.
     * @param id The cipher being claimed.
     */
    function recordClaim(uint32 id) external {
        require(msg.sender == minter || msg.sender == owner(), "not authorized");
        Cipher storage cipher = ciphers[id];
        require(cipher.id != 0, "unknown cipher");
        if (cipher.maxSupply != 0) {
            require(cipher.totalSupply < cipher.maxSupply, "max supply reached");
        }
        cipher.totalSupply += 1;
        emit SupplyIncremented(id, cipher.totalSupply);
    }
}