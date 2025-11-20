// SPDX-License-Identifier: MIT
//
// CipherNFT
//
// ERC721 contract for minting artistic cipher renderings of Colorsphere tokens.
// Users who own phrases (via PhraseRegistry) or have a Soulbound token can mint
// cipher-styled versions as permanent, tradeable NFTs.
//
// Key features:
// - Verifies phrase ownership via PhraseRegistry
// - Verifies soulbound ownership via SoulboundColorsphere
// - Enforces per-phrase and per-address claim limits from CipherRegistry
// - Handles claim fees and distributes to artists
// - Supports ERC2981 royalties for secondary sales

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ICipherRegistry {
    struct Cipher {
        uint32 id;
        string name;
        address artist;
        uint256 maxClaimsPerPhrase;
        uint256 maxClaimsPerAddress;
        uint256 maxSupply;
        uint256 totalSupply;
        uint256 claimFee;
        address royaltyReceiver;
        uint96 royaltyBps;
        bool active;
    }

    function ciphers(uint32 id) external view returns (
        uint32, string memory, address, uint256, uint256, uint256, uint256, uint256, address, uint96, bool
    );
    function recordClaim(uint32 id) external;
}

interface IPhraseRegistry {
    function ownerOf(uint256 tokenId) external view returns (address);
    function expiry(bytes32 phraseId) external view returns (uint256);
}

interface ISoulboundColorsphere {
    function balanceOf(address owner) external view returns (uint256);
}

/**
 * @title CipherNFT
 * @notice Mints artistic cipher renderings as permanent, tradeable NFTs.
 *         Users can mint their owned phrases or soulbound identity in various
 *         artist-defined cipher styles.
 */
contract CipherNFT is ERC721Royalty, Ownable, ReentrancyGuard {
    /// @notice Reference to the CipherRegistry for cipher metadata
    ICipherRegistry public cipherRegistry;

    /// @notice Reference to the PhraseRegistry for phrase ownership
    IPhraseRegistry public phraseRegistry;

    /// @notice Reference to the SoulboundColorsphere for identity verification
    ISoulboundColorsphere public soulboundColorsphere;

    /// @notice Next token ID
    uint256 public nextTokenId = 1;

    /// @notice Base URI for token metadata
    string public baseURI;

    /// @notice Struct to store token metadata
    struct TokenData {
        uint32 cipherId;      // Which cipher style
        bytes32 phraseId;     // The phrase being rendered (0 for soulbound)
        bool isSoulbound;     // True if this is a soulbound render
        address originalOwner; // Who minted it
    }

    /// @notice Mapping from tokenId to token data
    mapping(uint256 => TokenData) public tokenData;

    /// @notice Track claims: cipherId => phraseId => count
    mapping(uint32 => mapping(bytes32 => uint256)) public claimsPerPhrase;

    /// @notice Track claims: cipherId => address => count
    mapping(uint32 => mapping(address => uint256)) public claimsPerAddress;

    /// Events
    event CipherMinted(
        uint256 indexed tokenId,
        address indexed owner,
        uint32 indexed cipherId,
        bytes32 phraseId,
        bool isSoulbound
    );

    constructor(
        address _cipherRegistry,
        address _phraseRegistry,
        address _soulboundColorsphere
    ) ERC721("Colorsphere Cipher", "CSCIPHER") Ownable(msg.sender) {
        require(_cipherRegistry != address(0), "invalid cipher registry");
        require(_phraseRegistry != address(0), "invalid phrase registry");
        require(_soulboundColorsphere != address(0), "invalid soulbound");

        cipherRegistry = ICipherRegistry(_cipherRegistry);
        phraseRegistry = IPhraseRegistry(_phraseRegistry);
        soulboundColorsphere = ISoulboundColorsphere(_soulboundColorsphere);
    }

    /**
     * @notice Mint a cipher-styled NFT of a phrase you own
     * @param cipherId The cipher style to use
     * @param phraseId The phrase hash (must own in PhraseRegistry)
     */
    function mintPhraseCipher(uint32 cipherId, bytes32 phraseId) external payable nonReentrant {
        // Verify phrase ownership
        uint256 tokenId = uint256(phraseId);
        require(phraseRegistry.ownerOf(tokenId) == msg.sender, "not phrase owner");

        // Verify phrase hasn't expired
        uint256 exp = phraseRegistry.expiry(phraseId);
        require(exp > block.timestamp, "phrase expired");

        // Get cipher data and validate
        (
            uint32 id,
            ,
            address artist,
            uint256 maxClaimsPerPhrase,
            uint256 maxClaimsPerAddress,
            ,
            ,
            uint256 claimFee,
            address royaltyReceiver,
            uint96 royaltyBps,
            bool active
        ) = cipherRegistry.ciphers(cipherId);

        require(id != 0, "unknown cipher");
        require(active, "cipher not active");
        require(msg.value >= claimFee, "insufficient fee");

        // Check claim limits
        if (maxClaimsPerPhrase > 0) {
            require(claimsPerPhrase[cipherId][phraseId] < maxClaimsPerPhrase, "phrase claim limit");
        }
        if (maxClaimsPerAddress > 0) {
            require(claimsPerAddress[cipherId][msg.sender] < maxClaimsPerAddress, "address claim limit");
        }

        // Record the claim in CipherRegistry (enforces global supply)
        cipherRegistry.recordClaim(cipherId);

        // Update local claim counts
        claimsPerPhrase[cipherId][phraseId] += 1;
        claimsPerAddress[cipherId][msg.sender] += 1;

        // Mint the NFT
        uint256 newTokenId = nextTokenId++;
        _mint(msg.sender, newTokenId);

        // Store token data
        tokenData[newTokenId] = TokenData({
            cipherId: cipherId,
            phraseId: phraseId,
            isSoulbound: false,
            originalOwner: msg.sender
        });

        // Set royalties for this token
        if (royaltyReceiver != address(0) && royaltyBps > 0) {
            _setTokenRoyalty(newTokenId, royaltyReceiver, royaltyBps);
        }

        // Transfer fee to artist
        if (claimFee > 0 && artist != address(0)) {
            (bool success, ) = artist.call{value: claimFee}("");
            require(success, "fee transfer failed");
        }

        // Refund excess payment
        if (msg.value > claimFee) {
            (bool refunded, ) = msg.sender.call{value: msg.value - claimFee}("");
            require(refunded, "refund failed");
        }

        emit CipherMinted(newTokenId, msg.sender, cipherId, phraseId, false);
    }

    /**
     * @notice Mint a cipher-styled NFT of your soulbound identity
     * @param cipherId The cipher style to use
     */
    function mintSoulboundCipher(uint32 cipherId) external payable nonReentrant {
        // Verify soulbound ownership
        require(soulboundColorsphere.balanceOf(msg.sender) > 0, "no soulbound token");

        // Use sender address as the "phraseId" for soulbound renders
        bytes32 soulboundKey = bytes32(uint256(uint160(msg.sender)));

        // Get cipher data and validate
        (
            uint32 id,
            ,
            address artist,
            uint256 maxClaimsPerPhrase,
            uint256 maxClaimsPerAddress,
            ,
            ,
            uint256 claimFee,
            address royaltyReceiver,
            uint96 royaltyBps,
            bool active
        ) = cipherRegistry.ciphers(cipherId);

        require(id != 0, "unknown cipher");
        require(active, "cipher not active");
        require(msg.value >= claimFee, "insufficient fee");

        // Check claim limits (using address as key for soulbound)
        if (maxClaimsPerPhrase > 0) {
            require(claimsPerPhrase[cipherId][soulboundKey] < maxClaimsPerPhrase, "soulbound claim limit");
        }
        if (maxClaimsPerAddress > 0) {
            require(claimsPerAddress[cipherId][msg.sender] < maxClaimsPerAddress, "address claim limit");
        }

        // Record the claim
        cipherRegistry.recordClaim(cipherId);

        // Update local claim counts
        claimsPerPhrase[cipherId][soulboundKey] += 1;
        claimsPerAddress[cipherId][msg.sender] += 1;

        // Mint the NFT
        uint256 newTokenId = nextTokenId++;
        _mint(msg.sender, newTokenId);

        // Store token data
        tokenData[newTokenId] = TokenData({
            cipherId: cipherId,
            phraseId: soulboundKey,
            isSoulbound: true,
            originalOwner: msg.sender
        });

        // Set royalties
        if (royaltyReceiver != address(0) && royaltyBps > 0) {
            _setTokenRoyalty(newTokenId, royaltyReceiver, royaltyBps);
        }

        // Transfer fee to artist
        if (claimFee > 0 && artist != address(0)) {
            (bool success, ) = artist.call{value: claimFee}("");
            require(success, "fee transfer failed");
        }

        // Refund excess
        if (msg.value > claimFee) {
            (bool refunded, ) = msg.sender.call{value: msg.value - claimFee}("");
            require(refunded, "refund failed");
        }

        emit CipherMinted(newTokenId, msg.sender, cipherId, soulboundKey, true);
    }

    /**
     * @notice Get the cipher data for a token
     * @param tokenId The token to query
     */
    function getTokenCipher(uint256 tokenId) external view returns (
        uint32 cipherId,
        bytes32 phraseId,
        bool isSoulbound,
        address originalOwner
    ) {
        TokenData memory data = tokenData[tokenId];
        return (data.cipherId, data.phraseId, data.isSoulbound, data.originalOwner);
    }

    /**
     * @notice Check how many claims remain for a phrase on a cipher
     */
    function remainingClaimsForPhrase(uint32 cipherId, bytes32 phraseId) external view returns (uint256) {
        (,,, uint256 maxClaimsPerPhrase,,,,,,, bool active) = cipherRegistry.ciphers(cipherId);
        if (!active) return 0;
        if (maxClaimsPerPhrase == 0) return type(uint256).max; // Unlimited
        uint256 claimed = claimsPerPhrase[cipherId][phraseId];
        return maxClaimsPerPhrase > claimed ? maxClaimsPerPhrase - claimed : 0;
    }

    /**
     * @notice Check how many claims remain for an address on a cipher
     */
    function remainingClaimsForAddress(uint32 cipherId, address user) external view returns (uint256) {
        (,,,, uint256 maxClaimsPerAddress,,,,,, bool active) = cipherRegistry.ciphers(cipherId);
        if (!active) return 0;
        if (maxClaimsPerAddress == 0) return type(uint256).max; // Unlimited
        uint256 claimed = claimsPerAddress[cipherId][user];
        return maxClaimsPerAddress > claimed ? maxClaimsPerAddress - claimed : 0;
    }

    /**
     * @notice Set the base URI for token metadata
     */
    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        baseURI = newBaseURI;
    }

    /**
     * @notice Update registry addresses (emergency only)
     */
    function setRegistries(
        address _cipherRegistry,
        address _phraseRegistry,
        address _soulboundColorsphere
    ) external onlyOwner {
        if (_cipherRegistry != address(0)) {
            cipherRegistry = ICipherRegistry(_cipherRegistry);
        }
        if (_phraseRegistry != address(0)) {
            phraseRegistry = IPhraseRegistry(_phraseRegistry);
        }
        if (_soulboundColorsphere != address(0)) {
            soulboundColorsphere = ISoulboundColorsphere(_soulboundColorsphere);
        }
    }

    /**
     * @dev Override to return the base URI for all tokens
     */
    function _baseURI() internal view override returns (string memory) {
        return baseURI;
    }

    /**
     * @dev Required override for ERC721Royalty
     */
    function supportsInterface(bytes4 interfaceId) public view override(ERC721Royalty) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
