# Colorsphere Contracts Deployment Guide

This directory contains the Solidity smart contracts for the Colorsphere project.

## Prerequisites

1. **Node.js and npm/yarn installed**
2. **Hardhat installed** (included in package.json)
3. **Base Sepolia ETH** in your deployer wallet
   - Get testnet ETH from [Base Sepolia Faucet](https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet)
4. **Private key** for deployment (keep this secure!)

## Setup

1. **Create a `.env` file in the project root** with the following:

```env
# Your deployer wallet private key (NEVER commit this!)
DEPLOYER_PRIVATE_KEY=your_private_key_here

# Base Sepolia RPC (optional, defaults to public RPC)
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# BaseScan API key for contract verification (optional)
BASESCAN_API_KEY=your_basescan_api_key
```

2. **Install dependencies:**

```bash
npm install --save-dev hardhat @nomiclabs/hardhat-waffle @nomicfoundation/hardhat-toolbox ethers dotenv
```

## Compile Contracts

Before deploying, compile the contracts:

```bash
npx hardhat compile
```

This will generate the contract ABIs in the `artifacts/` directory.

## Deploy to Base Sepolia

Run the deployment script:

```bash
npx hardhat run contracts/scripts/deploy-base-sepolia.js --network baseSepolia
```

The script will:
1. Deploy all 6 contracts in the correct order
2. Link contracts together (set controller on registry)
3. Save deployment addresses to `src/lib/contracts/deployments/baseSepolia.json`
4. Display contract addresses for verification

## After Deployment

1. **Update contract addresses** in `src/lib/contracts/addresses.ts` using the deployed addresses
2. **Copy ABIs** from `artifacts/contracts/` to `src/lib/contracts/abis/`
3. **Verify contracts** on BaseScan (optional but recommended):

```bash
npx hardhat verify --network baseSepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

## Contract Architecture

- **ColorspherePriceOracle**: Determines registration prices based on word/phrase length
- **ColorspherePhraseRegistry**: Core registry storing phrase ownership and expiry
- **ColorsphereController**: Main interface for commit-reveal registration flow
- **CipherRegistry**: Manages cipher (art style) definitions
- **SoulboundColorsphere**: Non-transferable NFTs bound to user addresses
- **ColorsphereENSBridge**: Bridge to ENS for .eth name integration (future)

## Testnet Pricing

Current testnet prices (much lower than production):
- 2-letter words: ~0.001 ETH/year
- 3-letter words: ~0.0005 ETH/year
- 4-letter words: ~0.0002 ETH/year
- 5-letter words: ~0.0001 ETH/year
- 6+ letter words: ~0.00005 ETH/year
- Phrases: ~0.00005 ETH/year

## Troubleshooting

### "Insufficient funds" error
- Make sure your deployer address has Base Sepolia ETH
- Get testnet ETH from the faucet linked above

### "Invalid nonce" error
- Reset your account nonce: `npx hardhat clean`
- Try again with a fresh deployment

### Compilation errors
- Ensure you're using Solidity 0.8.21
- Run `npx hardhat clean` and recompile

## Next Steps

After successful deployment:
1. Proceed to Phase 2: Privy authentication integration
2. Set up contract interaction hooks
3. Build the registration UI
