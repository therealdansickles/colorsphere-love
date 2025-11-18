// SPDX-License-Identifier: MIT
//
// ColorspherePriceOracle
//
// Provides a simple pricing oracle for Colorsphere names.  Single words are
// priced based on length (similar to ENS), while phrases (containing spaces) pay
// a flat fee per year.  Prices are denominated in wei.  The oracle is
// upgradable via the `setPrices` and `setPhrasePrice` functions.

pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ColorspherePriceOracle
 * @notice Price oracle for Colorsphere registrations and renewals.  The
 *         controller queries this contract to determine the cost of registering or
 *         renewing a name for a given duration.  Prices are multiplied by the
 *         number of seconds in the requested duration.
 */
contract ColorspherePriceOracle is Ownable {
    /// @notice Prices for word lengths.  Index 0 is unused (1‑letter names are
    /// reserved), indices 2–5 represent 2–5 characters, and index >=6 holds the
    /// price for 6+ characters.  All values are in wei per second.
    uint256[7] public wordPrices;

    /// @notice Flat price per second for phrases (containing spaces).
    uint256 public phrasePricePerSecond;

    event WordPricesUpdated(uint256[7] newPrices);
    event PhrasePriceUpdated(uint256 newPrice);

    constructor(uint256[7] memory _wordPrices, uint256 _phrasePricePerSecond) Ownable(msg.sender) {
        wordPrices = _wordPrices;
        phrasePricePerSecond = _phrasePricePerSecond;
    }

    /**
     * @notice Set prices for word lengths.  Only the owner may call.
     * @param _wordPrices Array of prices indexed by length.  Index 1 must be 0
     *        since one‑letter words are reserved.
     */
    function setWordPrices(uint256[7] calldata _wordPrices) external onlyOwner {
        // ensure one‑letter names are not priced
        require(_wordPrices[1] == 0, "one-letter names are reserved");
        wordPrices = _wordPrices;
        emit WordPricesUpdated(_wordPrices);
    }

    /**
     * @notice Set the phrase price.  Only the owner may call.
     */
    function setPhrasePrice(uint256 _phrasePricePerSecond) external onlyOwner {
        phrasePricePerSecond = _phrasePricePerSecond;
        emit PhrasePriceUpdated(_phrasePricePerSecond);
    }

    /**
     * @notice Return the price to register or renew a phrase for a given duration.
     * @param phrase The canonicalised phrase (lowercase, collapsed whitespace).
     * @param duration Duration in seconds.
     */
    function price(string calldata phrase, uint256 duration) external view returns (uint256) {
        bytes memory bytesPhrase = bytes(phrase);
        bool hasSpace = false;
        for (uint256 i = 0; i < bytesPhrase.length; i++) {
            if (bytesPhrase[i] == 0x20) { // ASCII space
                hasSpace = true;
                break;
            }
        }
        if (hasSpace) {
            return phrasePricePerSecond * duration;
        }
        uint256 len = bytesPhrase.length;
        if (len >= wordPrices.length) {
            len = wordPrices.length - 1;
        }
        uint256 unitPrice = wordPrices[len];
        require(unitPrice > 0, "reserved or unpriced length");
        return unitPrice * duration;
    }
}