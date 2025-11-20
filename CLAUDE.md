# Colorsphere Project Context

This file provides context for Claude Code when working on the Colorsphere project.

## Project Overview

Colorsphere is a Web3 application for registering and owning words/phrases as NFTs with an ENS-style leasing model. Users can mint artistic renderings of their phrases using different "cipher" styles created by artists.

**Live Site:** https://colorsphere.xyz

## Architecture

### Contract Hierarchy

```
L1 Ethereum (future)
└── SoulboundColorsphere - Non-transferable identity NFT (gates all other minting)

L2 Base
├── ColorspherePhraseRegistry - ERC721 for phrase ownership with expiry
├── ColorspherePriceOracle - Dynamic pricing based on phrase length/duration
├── ColorsphereController - Main entry point (commit-reveal, ENS claiming)
├── CipherRegistry - Registry of artist cipher styles
├── CipherNFT - Tradeable NFTs in cipher styles (ERC721 with royalties)
└── L1IdentityVerifier - Merkle proof verification of L1 Soulbound ownership
```

### Key Design Patterns

1. **Commit-Reveal**: Prevents front-running phrase registrations
   - User commits hash of (phrase + secret)
   - Wait for commitment to mature
   - Reveal phrase and secret to complete registration

2. **ENS-Style Leasing**: Phrases expire and can be renewed
   - `expiry(phraseId)` returns expiration timestamp
   - `available(phraseId)` checks if phrase can be registered

3. **Merkle Proof Verification**: Cross-chain identity
   - L1 Soulbound holders are snapshotted into merkle tree
   - Users prove L1 ownership on L2 with merkle proof

4. **Attestation Signatures**: Off-chain verification
   - Backend verifies ENS ownership on L1
   - Signs attestation for on-chain verification on L2

## File Locations

### Contracts
- `contracts/contracts/` - Solidity contracts
- `contracts/scripts/` - Deployment and utility scripts
- `contracts/test/` - Contract tests

### Frontend
- `src/pages/` - Main page components
- `src/components/` - Reusable components
- `src/hooks/` - React hooks for contract interactions
- `src/lib/contracts/` - ABIs and addresses
- `src/lib/web3/` - Web3 utilities (canonicalize, hash)

### Backend
- `supabase/functions/` - Edge functions (ens-attestation)

## Important Hooks

| Hook | File | Purpose |
|------|------|---------|
| `useCheckAvailability` | `usePhraseRegistry.ts` | Check if phrase is available |
| `usePhraseExpiry` | `usePhraseRegistry.ts` | Get phrase expiration |
| `useGetPrice` | `usePriceOracle.ts` | Get registration price |
| `useCommitPhrase` | `useColorsphereController.ts` | Commit phase of registration |
| `useRevealPhrase` | `useColorsphereController.ts` | Reveal phase of registration |
| `useENSClaimFlow` | `useENSClaim.ts` | Complete ENS claiming flow |
| `useL1IdentityFlow` | `useL1Identity.ts` | L1 identity verification |
| `useMintCipherNFT` | `useCipherNFT.ts` | Mint cipher-styled NFTs |
| `useHasSoulbound` | `useSoulboundColorsphere.ts` | Check Soulbound ownership |

## Contract Addresses

Update in `src/lib/contracts/addresses.ts` after deployment.

Current placeholder addresses need to be replaced with actual deployed addresses.

## Recent Changes (as of commit 270a0a4)

### New Features Added
1. **CipherNFT Contract** - Tradeable NFTs with ERC2981 royalties
2. **L1IdentityVerifier** - Merkle proof verification
3. **ENS Claiming** - Claim "domain.eth" phrases via attestation
4. **Wallet Address Blocking** - Can't register wallet addresses (except your own)
5. **Duration Selector** - Multi-year leases with discounts (1-10 years)

### Bug Fixes
- Fixed PhraseRegistry ABI (function names: `available`, `expiry`)
- Fixed `usePhraseOwner` argument type (uint256, not bytes32)

## Development Workflow

### Local Development
```bash
npm run dev
```

### Contract Development
```bash
cd contracts
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy-all.js --network baseSepolia
```

### Frontend Build
```bash
npm run build
```

## Remaining Work

### High Priority
- [ ] Deploy contracts to Base Sepolia and update addresses
- [ ] Deploy Supabase edge function for ENS attestation
- [ ] Test full mint workflow on testnet
- [ ] Add actual cipher styles to CipherRegistry

### Medium Priority
- [ ] Deploy SoulboundColorsphere on L1 Sepolia
- [ ] Generate merkle tree from L1 holders
- [ ] Create merkle-proof Supabase function
- [ ] Add renewal flow for expiring phrases
- [ ] Implement CipherNFT minting UI

### Future Features
- [ ] Artist dashboard for cipher management
- [ ] Secondary market integration
- [ ] Multi-chain support (other L2s)
- [ ] Token-gated features for Soulbound holders

## Technical Notes

### Phrase Canonicalization
Phrases are canonicalized before hashing:
- Trim whitespace
- Convert to lowercase
- Collapse multiple spaces

See `src/lib/web3/canonicalize.ts`

### Phrase ID Generation
```typescript
import { hashPhrase } from '@/lib/cipher';
const phraseId = hashPhrase(canonicalizedPhrase); // keccak256
```

### Wallet Address Validation
42-character hex strings starting with 0x are blocked (except user's own address).
See `validatePhrase()` in `src/lib/web3/canonicalize.ts`

### Price Calculation
Price depends on:
- Phrase length (shorter = more expensive)
- Duration (longer = discount)
- Character type (may have premium for certain characters)

## Environment Variables

### Frontend (.env)
```
VITE_SUPABASE_URL=https://delyvpewxnxfhkystmfi.supabase.co
VITE_SUPABASE_ANON_KEY=...
VITE_PRIVY_APP_ID=...
```

### Contracts (contracts/.env)
```
PRIVATE_KEY=...
BASE_SEPOLIA_RPC_URL=...
BASESCAN_API_KEY=...
```

### Supabase Edge Functions (secrets)
```
ETHEREUM_RPC_URL=...
ATTESTATION_SIGNER_KEY=...
```

## Common Issues

### "Contracts not configured"
- Check `src/lib/contracts/addresses.ts` has non-zero addresses
- Verify network matches (Base Sepolia)

### Transaction reverts
- Check contract authorization (controller set, minter set)
- Verify sufficient ETH for gas + value
- Check phrase availability before committing

### ABI mismatch errors
- Regenerate ABIs after contract changes: `npx hardhat compile`
- Copy from `contracts/artifacts/` to `src/lib/contracts/abis/`

## Testing on Testnet

See `DEPLOYMENT_GUIDE.md` for step-by-step deployment instructions.

Quick test flow:
1. Connect wallet with Base Sepolia ETH
2. Search for a phrase
3. Select duration, click Lease
4. Confirm commit transaction
5. Wait for commitment maturity
6. Confirm reveal transaction
7. Phrase is now owned!

## Contact

Repository: https://github.com/therealdansickles/colorsphere-love
