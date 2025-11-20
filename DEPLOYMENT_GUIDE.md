# Colorsphere Testnet Deployment Guide

This guide walks through deploying and testing the Colorsphere contracts on Base Sepolia testnet.

## Prerequisites

- Node.js 18+
- Git
- A wallet with Base Sepolia ETH (get from [Base Sepolia Faucet](https://www.coinbase.com/faucets/base-ethereum-goerli-faucet))
- Alchemy or Infura API key for RPC access
- Supabase account (for edge functions)

## Step 1: Environment Setup

### 1.1 Install Dependencies

```bash
cd /Users/dansickles/colorsphere-love
npm install

cd contracts
npm install
```

### 1.2 Configure Environment Variables

Create `contracts/.env`:

```env
# Deployer wallet private key (without 0x prefix)
PRIVATE_KEY=your_private_key_here

# RPC URLs
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/YOUR_API_KEY
ETHEREUM_SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY

# Optional: Etherscan API key for contract verification
BASESCAN_API_KEY=your_basescan_api_key
```

Create `supabase/.env.local` (for local testing):

```env
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
ATTESTATION_SIGNER_KEY=your_attestation_signer_private_key
```

## Step 2: Deploy Contracts to Base Sepolia

### 2.1 Compile Contracts

```bash
cd contracts
npx hardhat compile
```

### 2.2 Deploy Core Contracts

The contracts should be deployed in this order due to dependencies:

1. **ColorspherePhraseRegistry** - The NFT registry for phrases
2. **ColorspherePriceOracle** - Pricing logic
3. **ColorsphereController** - Main entry point for users
4. **CipherRegistry** - Registry for artist cipher styles
5. **CipherNFT** - Tradeable NFTs in cipher styles
6. **L1IdentityVerifier** - Merkle proof verification (optional for initial testing)

Create a deployment script at `contracts/scripts/deploy-all.js`:

```javascript
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  // 1. Deploy PhraseRegistry
  const PhraseRegistry = await hre.ethers.getContractFactory("ColorspherePhraseRegistry");
  const phraseRegistry = await PhraseRegistry.deploy();
  await phraseRegistry.waitForDeployment();
  console.log("PhraseRegistry:", await phraseRegistry.getAddress());

  // 2. Deploy PriceOracle
  const PriceOracle = await hre.ethers.getContractFactory("ColorspherePriceOracle");
  const priceOracle = await PriceOracle.deploy();
  await priceOracle.waitForDeployment();
  console.log("PriceOracle:", await priceOracle.getAddress());

  // 3. Deploy Controller
  const Controller = await hre.ethers.getContractFactory("ColorsphereController");
  const controller = await Controller.deploy(
    await phraseRegistry.getAddress(),
    await priceOracle.getAddress()
  );
  await controller.waitForDeployment();
  console.log("Controller:", await controller.getAddress());

  // 4. Set controller as authorized minter on PhraseRegistry
  await phraseRegistry.setController(await controller.getAddress());
  console.log("Controller authorized on PhraseRegistry");

  // 5. Deploy CipherRegistry
  const CipherRegistry = await hre.ethers.getContractFactory("CipherRegistry");
  const cipherRegistry = await CipherRegistry.deploy();
  await cipherRegistry.waitForDeployment();
  console.log("CipherRegistry:", await cipherRegistry.getAddress());

  // 6. Deploy CipherNFT (needs registry addresses)
  const CipherNFT = await hre.ethers.getContractFactory("CipherNFT");
  const cipherNFT = await CipherNFT.deploy(
    await cipherRegistry.getAddress(),
    await phraseRegistry.getAddress(),
    "0x0000000000000000000000000000000000000000" // SoulboundColorsphere (not deployed yet)
  );
  await cipherNFT.waitForDeployment();
  console.log("CipherNFT:", await cipherNFT.getAddress());

  // 7. Set CipherNFT as minter on CipherRegistry
  await cipherRegistry.setMinter(await cipherNFT.getAddress());
  console.log("CipherNFT authorized on CipherRegistry");

  // 8. Deploy L1IdentityVerifier
  const L1IdentityVerifier = await hre.ethers.getContractFactory("L1IdentityVerifier");
  const l1Verifier = await L1IdentityVerifier.deploy();
  await l1Verifier.waitForDeployment();
  console.log("L1IdentityVerifier:", await l1Verifier.getAddress());

  console.log("\n=== DEPLOYMENT COMPLETE ===");
  console.log("Update src/lib/contracts/addresses.ts with these addresses");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

Run deployment:

```bash
npx hardhat run scripts/deploy-all.js --network baseSepolia
```

### 2.3 Update Frontend Addresses

Edit `src/lib/contracts/addresses.ts` with the deployed addresses:

```typescript
export const CONTRACT_ADDRESSES = {
  baseSepolia: {
    phraseRegistry: '0x...', // From deployment output
    priceOracle: '0x...',
    controller: '0x...',
    cipherRegistry: '0x...',
    cipherNFT: '0x...',
    l1IdentityVerifier: '0x...',
  },
  // ... other networks
};
```

## Step 3: Configure ENS Attestation Service

### 3.1 Set Up Supabase Edge Function

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Login to Supabase:
```bash
supabase login
```

3. Link your project:
```bash
supabase link --project-ref delyvpewxnxfhkystmfi
```

4. Set secrets for the edge function:
```bash
supabase secrets set ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
supabase secrets set ATTESTATION_SIGNER_KEY=your_private_key_here
```

5. Deploy the edge function:
```bash
supabase functions deploy ens-attestation
```

### 3.2 Configure Controller for ENS Claiming

After deployment, set the ENS signer address on the Controller:

```bash
npx hardhat console --network baseSepolia
```

```javascript
const controller = await ethers.getContractAt("ColorsphereController", "0x...");
await controller.setEnsSigner("0x..."); // Address corresponding to ATTESTATION_SIGNER_KEY
```

## Step 4: Test the Mint Workflow

### 4.1 Test Phrase Registration

1. Open the app at `https://colorsphere.xyz` (or local dev server)
2. Connect wallet with Base Sepolia ETH
3. Enter a phrase in the search box
4. Select duration and click "Lease"
5. Confirm the transaction in your wallet

### 4.2 Test ENS Claiming (requires mainnet ENS ownership)

1. Use the ENS claim feature with a domain you own on mainnet
2. The backend will verify ownership and return a signed attestation
3. Submit the claim transaction on Base Sepolia

### 4.3 Verify Transactions

Check transactions on [Base Sepolia Explorer](https://sepolia.basescan.org/)

## Step 5: Add Test Ciphers (Optional)

To test CipherNFT minting, add cipher styles to the registry:

```bash
npx hardhat console --network baseSepolia
```

```javascript
const cipherRegistry = await ethers.getContractAt("CipherRegistry", "0x...");

// Add a test cipher
await cipherRegistry.addCipher(
  "Neon Dreams",           // name
  "Cyberpunk neon style",  // description
  ethers.parseEther("0.001"), // mintFee
  100,                     // maxSupply (0 = unlimited)
  5                        // maxPerAddress
);
```

## Troubleshooting

### "Contracts not configured" error
- Ensure all addresses in `src/lib/contracts/addresses.ts` are updated
- Verify `isContractsConfigured()` returns true

### Transaction fails with "not authorized"
- Check that Controller is set on PhraseRegistry: `phraseRegistry.controller()`
- Check that CipherNFT is set as minter: `cipherRegistry.minter()`

### ENS attestation fails
- Verify Supabase edge function is deployed
- Check secrets are set correctly
- Ensure the address actually owns the ENS domain on mainnet

### Price shows as 0
- Verify PriceOracle is deployed and address is correct
- Check that phrase length pricing is configured

## Next Steps After Initial Testing

1. **Deploy SoulboundColorsphere on L1** - For the identity gating feature
2. **Generate Merkle Tree** - Run `contracts/scripts/generate-merkle-tree.js` with L1 Soulbound holders
3. **Update L1IdentityVerifier** - Set the merkle root for cross-chain verification
4. **Add Production Ciphers** - Work with artists to create cipher styles
5. **Deploy to Mainnet** - Once testing is complete
