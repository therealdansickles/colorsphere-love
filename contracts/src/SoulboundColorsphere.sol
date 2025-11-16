// SPDX-License-Identifier: MIT
//
// SoulboundColorsphere
//
// A non‑transferable registry of addresses.  Each address may mint exactly one
// token which cannot be transferred or approved.  The token ID is derived
// directly from the 160‑bit address, so the contract stores no additional
// mappings.  Users may burn their token if they wish to remove it.

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SoulboundColorsphere
 * @notice Non‑transferable NFT representing a wallet address.  Each address can
 *         claim exactly one soulbound token.  Transfers and approvals are
 *         disabled.  Users may burn their token to renounce the soulbound
 *         association.
 */
contract SoulboundColorsphere is ERC721, Ownable {
    /// @dev Track whether an address has minted its token.
    mapping(address => bool) private _minted;

    constructor() ERC721("Colorsphere Soulbound", "CSBND") {}

    /**
     * @notice Mint the caller's soulbound token.  Reverts if the caller has
     *         already minted.
     */
    function mint() external {
        require(!_minted[msg.sender], "already minted");
        _minted[msg.sender] = true;
        uint256 tokenId = uint256(uint160(msg.sender));
        _mint(msg.sender, tokenId);
    }

    /**
     * @notice Burn (renounce) the caller's soulbound token.  Only the token
     *         holder may call this function.
     */
    function renounce() external {
        uint256 tokenId = uint256(uint160(msg.sender));
        require(ownerOf(tokenId) == msg.sender, "not owner");
        _burn(tokenId);
        _minted[msg.sender] = false;
    }

    /**
     * @dev Override to disable transfers.  Always reverts.
     */
    function _transfer(address from, address to, uint256 tokenId) internal pure override {
        from; to; tokenId; // silence unused warnings
        revert("Soulbound token: non‑transferable");
    }

    /**
     * @dev Override to disable approvals.
     */
    function approve(address /*to*/, uint256 /*tokenId*/) public pure override {
        revert("Soulbound token: approvals disabled");
    }

    /**
     * @dev Override to disable approvals for all.
     */
    function setApprovalForAll(address /*operator*/, bool /*approved*/) public pure override {
        revert("Soulbound token: approvals disabled");
    }
}