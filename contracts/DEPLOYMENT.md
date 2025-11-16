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
- Deploy all 6 contracts (PriceOracle, PhraseRegistry, Controller, ENSBridge, SoulboundColorsphere, CipherRegistry)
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

## Deployment Checklist

- [ ] Contracts compiled successfully
- [ ] All 6 contracts deployed to Base Sepolia
- [ ] Deployment addresses saved to `baseSepolia.json`
- [ ] ABIs copied to frontend (`src/lib/contracts/abis/`)
- [ ] Contract addresses updated in `src/lib/contracts/addresses.ts`
- [ ] Contracts verified on BaseScan (optional)
- [ ] Test minting flow in the app

## Contract Deployment Order

The deployment script deploys contracts in this order:

1. **ColorspherePriceOracle** - Sets pricing (0.001 ETH for 3-char words, 0.01 ETH for phrases)
2. **ColorspherePhraseRegistry** - ERC-721 registry for phrase ownership
3. **ColorsphereController** - Handles commit-reveal registration
4. **ColorsphereENSBridge** - ENS integration (placeholder addresses)
5. **SoulboundColorsphere** - Soulbound tokens
6. **CipherRegistry** - Additional registry functionality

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
