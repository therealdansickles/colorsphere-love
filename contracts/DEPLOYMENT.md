# Colorsphere Smart Contract Deployment Guide

## Prerequisites

Before deploying, ensure you have:

1. **Node.js and npm** installed
2. **Hardhat** dependencies installed (already in `contracts/package.json`)
3. **Base Sepolia ETH** for deployment (get from [Base Sepolia Faucet](https://www.coinbase.com/faucet))
4. **Deployer wallet** with private key
5. **BaseScan API key** (optional, for contract verification)

## Environment Setup

Create a `.env` file in the `contracts/` directory:

```env
# Required: Your deployer wallet private key (keep this secret!)
DEPLOYER_PRIVATE_KEY=your_private_key_here

# Optional: For contract verification on BaseScan
BASESCAN_API_KEY=your_basescan_api_key

# Optional: Custom RPC URL (defaults to public Base Sepolia RPC)
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
```

⚠️ **Security Warning**: Never commit your `.env` file or private keys to git!

## Step-by-Step Deployment

### 1. Install Dependencies

```bash
cd contracts
npm install
```

### 2. Compile Contracts

```bash
npx hardhat compile
```

This will create the `artifacts/` directory with compiled contracts and ABIs.

### 3. Deploy to Base Sepolia

```bash
npx hardhat run scripts/deploy-base-sepolia.js --network baseSepolia
```

The deployment script will:
- Deploy all 8 contracts (PriceOracle, PhraseRegistry, Controller, ENSBridge, SoulboundColorsphere, CipherRegistry, CipherNFT, L1IdentityVerifier)
- Set CipherNFT as authorized minter on CipherRegistry
- Save deployment addresses to `src/lib/contracts/deployments/baseSepolia.json`
- Print contract addresses and verification links

### 4. Copy ABIs to Frontend

```bash
node scripts/copy-abis.js
```

This copies the compiled ABIs from `artifacts/` to `src/lib/contracts/abis/`.

### 5. Update Contract Addresses

The deployment script automatically updates `src/lib/contracts/addresses.ts` with the deployed addresses.

Verify the addresses are correctly populated (no longer `0x000...`).

### 6. Verify Contracts (Optional but Recommended)

```bash
npx hardhat verify --network baseSepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

Example for Controller:
```bash
npx hardhat verify --network baseSepolia 0xYourControllerAddress 0xYourRegistryAddress 0xYourOracleAddress
```

## Latest Deployment (2025-11-23)

**Network**: Base Sepolia (Chain ID: 84532)
**Deployer**: `0x0a1EBA507A2583AC2f1f0192f12b7c5d07faA880`

### Deployed Contract Addresses

| Contract | Address | BaseScan |
|----------|---------|----------|
| PriceOracle | `0xA16C1F19fE92cdB7f7FBd0a2CEbc6dA11F2Ea34e` | [View](https://sepolia.basescan.org/address/0xA16C1F19fE92cdB7f7FBd0a2CEbc6dA11F2Ea34e) |
| PhraseRegistry | `0x2F43817eD96Bf18eDa00Aa5e33f341B759568DCE` | [View](https://sepolia.basescan.org/address/0x2F43817eD96Bf18eDa00Aa5e33f341B759568DCE) |
| Controller | `0x05c493E90fcc55d95a8cCa1B40150565C09663d3` | [View](https://sepolia.basescan.org/address/0x05c493E90fcc55d95a8cCa1B40150565C09663d3) |
| ENSBridge | `0xf042F83cFB44717bD98D41BD0571F9bC2E502CF3` | [View](https://sepolia.basescan.org/address/0xf042F83cFB44717bD98D41BD0571F9bC2E502CF3) |
| SoulboundColorsphere | `0x3F32B6018c32343C5c7c22786668Ce7624FeDaE1` | [View](https://sepolia.basescan.org/address/0x3F32B6018c32343C5c7c22786668Ce7624FeDaE1) |
| CipherRegistry | `0x2083aa742DeFA2813B79DC6a9eb519b5f480e535` | [View](https://sepolia.basescan.org/address/0x2083aa742DeFA2813B79DC6a9eb519b5f480e535) |
| CipherNFT | `0xeb7d1c916fa69D07d48253062DA9940e353318C3` | [View](https://sepolia.basescan.org/address/0xeb7d1c916fa69D07d48253062DA9940e353318C3) |
| L1IdentityVerifier | `0xDFfAadAbF10Ca3Ac8B313f5628534155c3522FaD` | [View](https://sepolia.basescan.org/address/0xDFfAadAbF10Ca3Ac8B313f5628534155c3522FaD) |

### Post-Deployment Configuration

After deploying contracts, run these commands:

```bash
# Copy ABIs to frontend
node scripts/copy-abis.js

# Update frontend addresses (done automatically by deployment script)
node scripts/update-frontend-addresses.js

# Add initial cipher styles (recommended)
npx hardhat run scripts/add-cipher-styles.js --network baseSepolia
```

## Deployment Checklist

- [x] Contracts compiled successfully
- [x] All 8 contracts deployed to Base Sepolia
- [x] Deployment addresses saved to `baseSepolia.json`
- [x] ABIs copied to frontend (`src/lib/contracts/abis/`)
- [x] Contract addresses updated in `src/lib/contracts/addresses.ts`
- [x] CipherNFT set as authorized minter on CipherRegistry
- [ ] Contracts verified on BaseScan (optional)
- [ ] Cipher styles added to CipherRegistry
- [ ] Test minting flow in the app

## Contract Deployment Order

The deployment script deploys contracts in this order:

1. **ColorspherePriceOracle** - Dynamic pricing based on phrase length/duration (testnet-friendly prices)
2. **ColorspherePhraseRegistry** - ERC-721 registry for phrase ownership with expiry
3. **ColorsphereController** - Handles commit-reveal registration and ENS claiming
4. **ColorsphereENSBridge** - ENS integration (placeholder addresses for testnet)
5. **SoulboundColorsphere** - Non-transferable identity NFTs
6. **CipherRegistry** - Registry of artist cipher styles
7. **CipherNFT** - Tradeable NFTs in cipher styles (ERC-721 with ERC-2981 royalties)
8. **L1IdentityVerifier** - Merkle proof verification of L1 Soulbound ownership

The script also:
- Sets Controller as authorized controller on PhraseRegistry
- Sets CipherNFT as authorized minter on CipherRegistry

## Testing After Deployment

1. Navigate to `/mint` in your app
2. Enter a phrase
3. Check that price appears correctly
4. Check that availability status works
5. Connect wallet and test the full registration flow

## Troubleshooting

**"Insufficient funds"**: Ensure your deployer wallet has Base Sepolia ETH

**"Network not found"**: Check your RPC URL in `.env`

**"Nonce too high"**: Reset your account nonce or wait a few minutes

**ABIs not found**: Make sure you ran `npx hardhat compile` first

## Need Help?

- [Base Sepolia Faucet](https://www.coinbase.com/faucet)
- [BaseScan Testnet](https://sepolia.basescan.org)
- [Hardhat Documentation](https://hardhat.org/docs)
