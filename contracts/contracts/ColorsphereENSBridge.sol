// SPDX-License-Identifier: MIT
//
// ColorsphereENSBridge
//
// Provides helper functions to query ownership of `.eth` second‑level domains
// through the ENS BaseRegistrar and NameWrapper contracts.  This contract is
// intended to be read‑only and can be referenced by other contracts to grant
// Colorsphere rights to current `.eth` owners.  For wrapped names, the
// NameWrapper (ERC‑1155) exposes an `ownerOf` method that returns the owner.

pragma solidity ^0.8.21;

interface INameWrapper {
    function ownerOf(uint256 id) external view returns (address);
}

interface IBaseRegistrar {
    function ownerOf(uint256 id) external view returns (address);
}

/**
 * @title ColorsphereENSBridge
 * @notice Utility contract to determine whether an address owns a `.eth` label.
 *         It checks both the NameWrapper and BaseRegistrar for the given label
 *         hash.  If either contract reports ownership, the function returns true.
 */
contract ColorsphereENSBridge {
    INameWrapper public wrapper;
    IBaseRegistrar public baseRegistrar;

    event WrapperUpdated(address indexed oldWrapper, address indexed newWrapper);
    event BaseRegistrarUpdated(address indexed oldRegistrar, address indexed newRegistrar);

    constructor(INameWrapper _wrapper, IBaseRegistrar _baseRegistrar) {
        wrapper = _wrapper;
        baseRegistrar = _baseRegistrar;
    }

    /**
     * @notice Returns true if the user owns the specified word via ENS.  A word
     *         must be lower‑cased prior to computing the labelhash; call
     *         canonicalize() in the controller before passing the label here.
     * @param word The lower‑cased word (no spaces) to check.
     * @param user The address to check ownership against.
     */
    function ownsWordViaENS(string memory word, address user) external view returns (bool) {
        bytes32 labelhash = keccak256(bytes(word));
        uint256 tokenId = uint256(labelhash);
        // Check wrapped names
        try wrapper.ownerOf(tokenId) returns (address wrapOwner) {
            if (wrapOwner == user) {
                return true;
            }
        } catch {}
        // Check base registrar for unwrapped names
        try baseRegistrar.ownerOf(tokenId) returns (address baseOwner) {
            if (baseOwner == user) {
                return true;
            }
        } catch {}
        return false;
    }

    /**
     * @notice Set a new NameWrapper.  Only the deploying address should call this.
     */
    function setWrapper(INameWrapper newWrapper) external {
        require(msg.sender == address(this), "cannot update wrapper externally");
        address old = address(wrapper);
        wrapper = newWrapper;
        emit WrapperUpdated(old, address(newWrapper));
    }

    /**
     * @notice Set a new BaseRegistrar.  Only the deploying address should call this.
     */
    function setBaseRegistrar(IBaseRegistrar newRegistrar) external {
        require(msg.sender == address(this), "cannot update registrar externally");
        address old = address(baseRegistrar);
        baseRegistrar = newRegistrar;
        emit BaseRegistrarUpdated(old, address(newRegistrar));
    }
}