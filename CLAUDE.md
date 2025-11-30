# Colorsphere Project Context

This file provides context for Claude Code when working on the Colorsphere project.

## ⚠️ IMPORTANT: Design Feedback Reminder

**Before implementing major UI changes or completing phases**, ask the user for their design notes. The project is highly aesthetic-centered - the cipher graphic visualizations are the centerpiece and must shine.

**Core Design Principle:** Particle sphere graphics should be centered and unobstructed. All UI elements (panels, buttons, text, cards) should be cleanly arranged AROUND the visualization, never overlapping it.

**User's Standing Notes (Nov 2025):**
- `/soulbound` page: Side-by-side layout - sphere on left, glass panel on right ✅ IMPLEMENTED
- `/colorlab` page: Sphere-dominant center - search at top, library at bottom ✅ IMPLEMENTED
- `/my-phrases` page: Stats display moved here from colorlab ✅ IMPLEMENTED
- General: Minimize overlays on graphics - users need to see their cipher manifestations clearly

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
- `supabase/functions/` - Edge functions
  - `ens-attestation/` - Verifies ENS ownership on L1, returns signed attestation
  - `merkle-proof/` - Returns merkle proofs for L1 Soulbound holders
- `supabase/migrations/` - Database schema migrations

## Complete File Structure

```
colorsphere-love/
├── contracts/                    # Hardhat project for smart contracts
│   ├── contracts/               # Solidity source files
│   ├── scripts/                 # Deployment & utility scripts
│   │   ├── deploy-base-sepolia.js
│   │   ├── generate-merkle-tree.js  # L1 holder snapshot → merkle tree
│   │   ├── add-cipher-styles.js     # Add ciphers to CipherRegistry
│   │   └── set-ens-signer.js        # Authorize ENS attestation signer
│   └── test/                    # Contract tests
│
├── src/                         # Frontend source
│   ├── components/
│   │   ├── Canvas/
│   │   │   └── PersistentCanvas.tsx  # Global particle system (never unmounts)
│   │   ├── Cipher/
│   │   │   ├── CipherDetailPanel.tsx # Side panel for cipher details
│   │   │   ├── CipherMintPanel.tsx   # CipherNFT minting UI
│   │   │   └── CipherStyleOrb.tsx    # Cipher preview orb
│   │   ├── ColorSphere/
│   │   │   └── ThreeCanvas.tsx       # THREE.js particle visualization
│   │   ├── Layout/
│   │   │   └── GlobalLayout.tsx      # App shell with navigation
│   │   ├── ProtectedRoute.tsx        # Route guard for authenticated pages
│   │   └── Web3/
│   │       ├── PrivyAuthButton.tsx   # Wallet connection button
│   │       └── RegistrationModal.tsx # Phrase registration flow
│   │
│   ├── contexts/
│   │   └── ParticleContext.tsx       # Global particle state management
│   │
│   ├── hooks/                        # React hooks for contract interaction
│   │   ├── useCipherRegistry.ts      # Read cipher data from contract
│   │   ├── useCipherStyles.ts        # Get cipher visual definitions
│   │   ├── useColorsphereController.ts # Commit/reveal registration
│   │   ├── useL1Identity.ts          # L1 identity verification + merkle proofs
│   │   ├── usePhraseRegistry.ts      # Phrase availability, expiry, ownership
│   │   ├── usePriceOracle.ts         # Dynamic pricing
│   │   ├── useSoulboundColorsphere.ts # Soulbound ownership, minting, mint date
│   │   ├── useUserPhrasesOnChain.ts  # Fetch user's phrases from blockchain
│   │   └── useAutoConnectWallet.ts   # Auto-connect embedded wallets for email users
│   │
│   ├── lib/
│   │   ├── contracts/
│   │   │   ├── abis/                 # Contract ABIs (JSON)
│   │   │   └── addresses.ts          # Deployed contract addresses
│   │   ├── web3/
│   │   │   ├── canonicalize.ts       # Phrase normalization
│   │   │   ├── privy-config.ts       # Privy wallet configuration
│   │   │   ├── wagmi-config.ts       # wagmi chain configuration
│   │   │   └── waitForTransaction.ts # Viem-based tx confirmation utilities
│   │   ├── cipherStyles.ts           # Visual cipher style definitions
│   │   └── legacyCipher.ts           # Original 2021 character-to-color mapping
│   │
│   ├── pages/
│   │   ├── Index.tsx                 # Landing page (/)
│   │   ├── Foundry.tsx              # Cipher marketplace (/foundry)
│   │   ├── MintLab.tsx              # Phrase registration (/colorlab)
│   │   ├── MyPhrases.tsx            # User's collection (/my-phrases)
│   │   ├── SoulboundMint.tsx        # Soulbound minting (/soulbound)
│   │   └── Explore.tsx              # Browse all phrases (/explore)
│   │
│   └── vite-env.d.ts                # TypeScript env var definitions
│
├── supabase/
│   ├── functions/
│   │   ├── ens-attestation/         # ENS ownership verification
│   │   │   └── index.ts
│   │   └── merkle-proof/            # L1 identity merkle proofs
│   │       └── index.ts
│   └── migrations/
│       └── 20251129_create_merkle_trees.sql
│
├── .env                             # Environment variables (gitignored)
├── .env.example                     # Template for .env
└── CLAUDE.md                        # This file - project context
```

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
| `useSoulboundMintDate` | `useSoulboundColorsphere.ts` | Get actual mint date from Transfer events |
| `useUserPhrasesOnChain` | `useUserPhrasesOnChain.ts` | Get user's phrases from blockchain |
| `useAllPhrasesOnChain` | `useUserPhrasesOnChain.ts` | Get all phrases from blockchain |
| `useUserCipherNFTsOnChain` | `useUserCipherNFTsOnChain.ts` | Get user's CipherNFTs from blockchain |
| `useCipherStyle` | `useCipherStyles.ts` | Get cipher style definition by ID |
| `useAllCipherStyles` | `useCipherStyles.ts` | Get all available cipher styles |
| `useAutoConnectWallet` | `useAutoConnectWallet.ts` | Auto-connect Privy embedded wallets to wagmi for email users |
| `useL1IdentityFlow` | `useL1Identity.ts` | L1 identity verification with merkle proofs |

## Contract Addresses

### L2 Base Sepolia (Deployed 2025-11-23)

All L2 contracts deployed and addresses in `src/lib/contracts/addresses.ts`:

- **PriceOracle**: `0xA16C1F19fE92cdB7f7FBd0a2CEbc6dA11F2Ea34e`
- **PhraseRegistry**: `0x2F43817eD96Bf18eDa00Aa5e33f341B759568DCE`
- **Controller**: `0x05c493E90fcc55d95a8cCa1B40150565C09663d3`
- **ENSBridge**: `0xf042F83cFB44717bD98D41BD0571F9bC2E502CF3`
- **SoulboundColorsphere**: `0x3F32B6018c32343C5c7c22786668Ce7624FeDaE1`
- **CipherRegistry**: `0x2083aa742DeFA2813B79DC6a9eb519b5f480e535`
- **CipherNFT**: `0xeb7d1c916fa69D07d48253062DA9940e353318C3`
- **L1IdentityVerifier**: `0xDFfAadAbF10Ca3Ac8B313f5628534155c3522FaD`

View on BaseScan: https://sepolia.basescan.org/address/0x05c493E90fcc55d95a8cCa1B40150565C09663d3

### L1 Ethereum Sepolia (Deployed 2025-11-29)

- **SoulboundColorsphere**: `0x743477d49ADA434277222809F2bEDc7397be990A`

View on Etherscan: https://sepolia.etherscan.io/address/0x743477d49ADA434277222809F2bEDc7397be990A

## Recent Changes

### Mobile Layout Optimization (Nov 29, 2025)

Optimized TwoColumnLayout for mobile devices based on user feedback from live testing.

**Issues Identified:**
- Mode switcher awkwardly positioned at bottom-left on mobile (overlapping particles)
- Text saying "USE MODE SWITCHER ON LEFT" doesn't make sense on mobile (vertical stack)
- Panel content not aligned properly for mobile viewport

**Fixes Implemented:**

1. **TwoColumnLayout** (`src/components/Layout/TwoColumnLayout.tsx`):
   - Mobile: Mode switcher now floats at bottom-center (45% from bottom) above the panel
   - Mobile: Panel content aligns to bottom with `justify-end` for cleaner card appearance
   - Mobile: Responsive padding `pt-16` → `pt-20` (sm) → `pt-24` (lg)
   - Desktop: Unchanged - keeps 60/40 split with mode switcher at bottom-left

2. **SoulboundMint** (`src/pages/SoulboundMint.tsx`):
   - Responsive hint text: "on left" (desktop) vs "above" (mobile)
   - Uses `hidden lg:inline` / `lg:hidden` classes for breakpoint-aware text

**Result:** Particle sphere has more room on mobile, mode switcher is centered and accessible, text is contextually correct.

---

### L1 Sepolia Deployment Complete (Nov 29, 2025)

Successfully deployed SoulboundColorsphere to Ethereum Sepolia L1 testnet.

**Contract Address:** `0x743477d49ADA434277222809F2bEDc7397be990A`
**View on Etherscan:** https://sepolia.etherscan.io/address/0x743477d49ADA434277222809F2bEDc7397be990A

**Files Created/Modified:**
- `contracts/hardhat.config.js` - Added Sepolia network configuration
- `contracts/scripts/deploy-l1-sepolia.js` - New L1 deployment script
- `contracts/.env.example` - Added `SEPOLIA_RPC_URL` and `ETHERSCAN_API_KEY` vars
- `src/lib/contracts/addresses.ts` - Added `L1_CONTRACT_ADDRESSES` with deployed address

**Cross-Chain Flow Now Possible:**
1. User mints Soulbound on L1 Sepolia
2. Generate merkle tree snapshot with `contracts/scripts/generate-merkle-tree.js`
3. Upload merkle tree to Supabase
4. User proves L1 identity on L2 Base Sepolia via merkle proof

---

### Keyboard Shortcuts (Nov 29, 2025)

Added global keyboard shortcuts in `GlobalLayout.tsx`:
- **Esc**: Close menu (works even when typing in inputs)
- **/**: Focus search input (navigates to /colorlab if not there)
- **M**: Toggle menu

---

### Smooth Scroll (Nov 29, 2025)

Added `scroll-behavior: smooth` to html element in `src/index.css` with `prefers-reduced-motion` respect for accessibility.

---

### Security & TODO Cleanup (Nov 29, 2025)

Comprehensive security improvements and resolution of all outstanding TODO items.

**Security Improvements:**
- ✅ Extracted hardcoded API keys to environment variables
- ✅ Created `.env.example` template for new developers
- ✅ Updated `.gitignore` to exclude sensitive files
- ✅ Added TypeScript definitions for environment variables

**Files Changed:**
- `.gitignore` - Added `.env` exclusions
- `.env.example` - New file documenting required env vars
- `src/vite-env.d.ts` - Added `ImportMetaEnv` interface
- `src/lib/web3/privy-config.ts` - Uses `VITE_PRIVY_APP_ID` env var

**New Cipher Styles System:**
- ✅ Created `src/lib/cipherStyles.ts` - Visual style definitions (colors, modes, effects)
- ✅ Created `src/hooks/useCipherStyles.ts` - Hook to get cipher styles by ID
- ✅ Updated `ParticleContext` - Enhanced `applyCipherStyle()` to accept full definitions
- ✅ Updated `ThreeCanvas` - Applies cipher colors when style is active
- ✅ Updated `Foundry.tsx` - Now loads and applies actual cipher style definitions

**Cipher Styles Include:**
1. Legacy (ID 0) - Original 2021 character-based coloring
2. Classic Sphere (ID 1) - Soft blue gradient
3. Neon Grid (ID 2) - Cyberpunk neon colors with pulse
4. Organic Flow (ID 3) - Nature-inspired greens with wave
5. Pixelated Dreams (ID 4) - Retro warm colors
6. Midnight Aurora (ID 5) - Northern lights blues/greens
7. Solar Flare (ID 6) - Fiery orange/yellow with spiral

**L1 Identity Verification System:**
- ✅ Enhanced `contracts/scripts/generate-merkle-tree.js` - Now uploads to Supabase
- ✅ Created `supabase/functions/merkle-proof/index.ts` - Edge function for proof generation
- ✅ Created `supabase/migrations/20251129_create_merkle_trees.sql` - Database schema
- ✅ Updated `useL1Identity.ts` - Uses contract address from addresses.ts

**New Soulbound Mint Date Hook:**
- ✅ Created `useSoulboundMintDate()` in `useSoulboundColorsphere.ts`
- Queries Transfer events from contract to get actual mint timestamp
- Used in `MyPhrases.tsx` to display real mint date

---

### 🚨 Registration Flow Fix (Nov 29, 2025)

**Status:** FIXED - Replaced unreliable wagmi hooks with direct viem implementation

**Previous Issue:**
The phrase registration flow (commit → wait → reveal) had persistent issues with transaction receipt detection. The modal got stuck at "Committing..." or "Registering..." even when transactions completed successfully.

**Root Cause:**
- `useWatchContractEvent` from wagmi v2 has a race condition - events may fire before the watcher is enabled
- HTTP polling with 2-second intervals missed fast confirmations
- No historical event query to catch missed events

**Solution Implemented:**
Created `src/lib/web3/waitForTransaction.ts` - a reliable transaction confirmation utility using viem directly:

1. **`waitForReceipt()`** - Polls for transaction receipt with configurable retries and timeout
2. **`waitForCommitConfirmation()`** - Waits for commit tx and extracts `CommitmentMade` event from receipt logs
3. **`waitForRegisterConfirmation()`** - Waits for register tx and extracts `NameRegistered` event from receipt logs

**Key Changes:**
- Replaced `useWatchContractEvent` with direct viem calls via `usePublicClient`
- Parse transaction receipt logs to verify events (more reliable than polling)
- Added proper error handling and timeouts
- Kept manual "Proceed anyway" / "Complete anyway" buttons as fallback

**Files Modified:**
- `src/lib/web3/waitForTransaction.ts` - NEW: Viem-based transaction confirmation utilities
- `src/components/Web3/RegistrationModal.tsx` - Uses new utility functions

---

### Previous: Registration Flow Issues (Nov 27, 2025)

**Historical context - now resolved:**

The original issue was with transaction receipt detection on Base Sepolia. Previous fix attempts:

**Symptoms:**
1. User clicks "Lease" → Commit transaction sent
2. Wallet shows transaction as "complete"
3. App stuck on "Committing..." spinner indefinitely
4. Console shows `useWaitForTransactionReceipt` with `isConfirming: true, isSuccess: false`
5. Same issue occurs at "Registering..." step after the 60-second wait

**Root Cause Analysis:**
The `useWaitForTransactionReceipt` hook from wagmi v2 is not reliably detecting transaction confirmations on Base Sepolia testnet. Possible causes:
- RPC endpoint issues (tried both default and `https://sepolia.base.org`)
- Chain ID mismatch or configuration issues
- wagmi/viem internal polling not working correctly
- Base Sepolia testnet instability

**Fixes Attempted (all committed):**
1. ✅ Added explicit `chainId: baseSepolia.id` to `useWaitForTransactionReceipt`
2. ✅ Changed RPC to Base's official endpoint with retry logic
3. ✅ Added 2-second polling interval
4. ✅ Added 30-second timeout with "Proceed anyway" / "Complete anyway" buttons
5. ✅ Display transaction hash with BaseScan link for manual verification
6. ✅ Fixed timer not counting down (changed useEffect dependency from `isCommitSuccess` to `step === 'waiting'`)
7. ✅ Fixed infinite render loops in ParticleContext, MintLab, PersistentCanvas

**Current Workaround:**
Users can click "Proceed anyway" (commit step) or "Complete anyway" (register step) after 30 seconds to bypass the stuck receipt detection. They should verify on BaseScan that their transaction succeeded.

**Files Modified:**
- `src/components/Web3/RegistrationModal.tsx` - Main registration modal with timeouts
- `src/lib/web3/wagmi-config.ts` - RPC configuration
- `src/contexts/ParticleContext.tsx` - Fixed infinite loop (useMemo)
- `src/pages/MintLab.tsx` - Fixed infinite loop (useEffect deps)
- `src/components/Canvas/PersistentCanvas.tsx` - Fixed infinite loop (useEffect deps)

**Next Steps to Investigate:**
1. Try using viem's `waitForTransactionReceipt` directly instead of wagmi hook
2. Check if Privy's wallet provider is interfering with receipt detection
3. Test with a different RPC provider (Alchemy, Infura for Base Sepolia)
4. Add more detailed logging around the receipt watcher
5. Consider switching to event-based confirmation (listen for `NameRegistered` event)
6. Test on Base mainnet to see if it's testnet-specific

**Relevant Code Location:**
```typescript
// src/components/Web3/RegistrationModal.tsx
const { isLoading: isCommitConfirming, isSuccess: isCommitSuccess } = useWaitForTransactionReceipt({
  hash: commitHash,
  chainId: baseSepolia.id,
  pollingInterval: 2000,
});
```

**Console Debug Output Pattern:**
```
Commit hash: 0x...
isCommitConfirming: true, isCommitSuccess: false  // Stays here forever
```

---

### Blockchain Data Consistency Update (Nov 26, 2025)

Migrated from Supabase to blockchain-based data fetching for production readiness.

**Problem Solved:**
- Previously, MyPhrases and Explore pages read data from Supabase (`user_ciphers` table)
- This caused inconsistent data across devices if Supabase sync failed
- Blockchain is the source of truth for NFT ownership

**New Hooks Created:**
- **`useUserPhrasesOnChain`** (`src/hooks/useUserPhrasesOnChain.ts`)
  - Fetches user's owned phrases by reading `NameRegistered` events from Controller
  - Verifies current ownership via `ownerOf` calls to PhraseRegistry
  - Returns phrase text, expiry, mint date from blockchain

- **`useAllPhrasesOnChain`** (`src/hooks/useUserPhrasesOnChain.ts`)
  - Fetches all registered phrases for Explore page
  - Reads events from earliest block, verifies current state

- **`useUserCipherNFTsOnChain`** (`src/hooks/useUserCipherNFTsOnChain.ts`)
  - Fetches user's CipherNFTs by checking ownership of all token IDs
  - Returns cipher style, phrase association, mint date

**Pages Updated:**
- `MyPhrases.tsx` - Now uses `useUserPhrasesOnChain` instead of `useUserCiphers`
- `Explore.tsx` - Now uses `useAllPhrasesOnChain` instead of `useAllCiphers`
- `CipherCard.tsx` - Updated to accept generic interface (works with both data sources)

**Benefits:**
- Data is always consistent across all users/devices
- No dependency on Supabase for core functionality
- Blockchain events are the single source of truth

**Note:** Supabase hooks (`useUserCiphers`, `useAllCiphers`) still exist for backward compatibility but are no longer used by main pages.

### Route Guards & Mode Persistence (Nov 29, 2025)

UX improvements for authentication flow and user preferences.

**Route Guards:**
- **ProtectedRoute Component** (`src/components/ProtectedRoute.tsx`)
  - Wraps protected routes to check authentication
  - `requireSoulbound` prop gates access to Soulbound token holders
  - Redirects unauthenticated users to `/soulbound`
  - Shows loading state while checking auth/ownership
  - Stores intended destination in `sessionStorage` for post-auth redirect

- **Protected Routes:**
  - `/colorlab` - Phrase registration (requires Soulbound)
  - `/my-phrases` - User's collection (requires Soulbound)
  - `/foundry` - Cipher marketplace (requires Soulbound)

- **Public Routes:**
  - `/` - Landing page
  - `/soulbound` - Soulbound minting
  - `/explore` - Browse all phrases
  - `/smoke` - Testing/debug page

**Mode Persistence:**
- Mode preference (sphere/token/mandala) saved to `localStorage`
- Automatically restored on page load
- Key: `colorsphere-mode`
- Implemented in `ParticleContext.tsx`

**Mode Switching Feedback:**
- Toast notification on mode change (already implemented in ModeSwitcher.tsx)
- Shows mode name and description
- 1.5 second duration

### Phase 2.5: Mobile Optimization & CipherNFT Minting (Nov 26, 2025)

Complete mobile optimization and CipherNFT minting implementation.

**Mobile Performance Optimization:**
- **Device Detection** (`src/lib/utils/device.ts`)
  - `isMobile()` - detects mobile devices via touch/screen/UA
  - `isLowPowerDevice()` - detects low memory/CPU devices
  - `getOptimalParticleCount()` - returns 2000/4000/8000 based on device tier
  - `getOptimalPixelRatio()` - caps at 1/1.5/2 based on device
  - `getPerformanceTier()` - returns 1/2/3 for low/medium/high

- **Dynamic Particle System** (`src/components/ColorSphere/ThreeCanvas.tsx`)
  - Desktop: 8000 particles, antialiased, high-performance GPU
  - Mobile: 4000 particles, antialiased, balanced
  - Low-power: 2000 particles, no antialias, power-saving mode
  - Larger particle size on mobile (0.045 vs 0.035) for visibility
  - Touch-optimized OrbitControls (disabled pan, slower rotate/zoom)

- **Responsive CSS** (`src/index.css`)
  - Mobile breakpoints at 768px and 480px
  - 44px minimum touch targets
  - Safe area insets for notched phones
  - `prefers-reduced-motion` support
  - High contrast mode support
  - Touch-specific interactions (no hover, active states)

- **Responsive Navigation** (`src/components/Layout/GlobalLayout.tsx`)
  - Compact padding/gaps on mobile
  - Abbreviated wallet addresses
  - Responsive icon and text sizes
  - ARIA labels for accessibility

- **Mobile Loader** (`src/components/ui/MobileLoader.tsx`)
  - GPU-accelerated CSS spinner for mobile
  - Fancy dot animation for desktop
  - Skeleton loader component

**Expanded Wallet Options:**
- **Privy Configuration** (`src/lib/web3/privy-config.ts`)
  - Added `externalWallets.walletConnect.enabled: true`
  - Added `showWalletLoginFirst: true` for better UX
  - Users can now connect via MetaMask, Rainbow, Trust Wallet, etc. via WalletConnect

**CipherNFT Minting UI:**
- **CipherMintPanel** (`src/components/Cipher/CipherMintPanel.tsx`)
  - Mint type selector: Leased Phrase vs Soulbound Identity
  - Phrase selector showing user's active (non-expired) phrases
  - Cipher info display: price, royalty, supply, remaining claims
  - Transaction status indicators (waiting, confirming, success)
  - Burst animation on successful mint

- **Foundry Integration** (`src/pages/Foundry.tsx`)
  - Real minting flow replacing "Coming Soon" placeholder
  - Auto-closes panel after successful mint
  - Staggered animation for cipher gallery

**Route Transition Animations:**
- **PageTransition** (`src/components/Layout/PageTransition.tsx`)
  - Fade + slide-up animation variants
  - Stagger container/item variants for lists

- **Animated Pages**
  - Menu overlay: fade backdrop + spring scale panel
  - Route transitions: AnimatePresence with location key
  - MyPhrases: staggered grid card animations
  - Foundry: staggered cipher gallery animations

**UX Polish:**
- Mode switching toast notifications
- Enhanced mode button styles (hover, active, click animation)

### Phase 1: Global Canvas & The Foundry (Nov 2025)

Complete implementation of global canvas architecture and cipher marketplace per UNIFIED_IMPLEMENTATION_PLAN.md.

**Global Canvas System:**
- **ParticleContext** (`src/contexts/ParticleContext.tsx`)
  - Global state management for particles across all routes
  - Manages text, mode, rotation speed, opacity, decay effects, cipher styles
  - Provides centralized particle control via `useParticles()` hook

- **PersistentCanvas** (`src/components/Canvas/PersistentCanvas.tsx`)
  - Lives at App root level, never unmounts during navigation
  - Auto-adjusts opacity: 100% on interactive pages (/, /colorlab, /smoke, /foundry), 40% on ambient pages
  - Smooth transitions between text/mode changes via context

- **Refactored GlobalLayout** (`src/components/Layout/GlobalLayout.tsx`)
  - Removed local ThreeCanvas (now uses global canvas at App root)
  - Mode switcher buttons use `particles.setMode()`
  - Proper React Router navigation with `<Link>` components
  - Menu includes The Foundry link

**The Foundry - Cipher Marketplace:**
- **Foundry Page** (`src/pages/Foundry.tsx`)
  - Try-on experience: preview cipher styles on active sphere before minting
  - Auth checks: requires wallet connection and Soulbound identity
  - Contract status checks: shows warning if CipherRegistry/CipherNFT not deployed
  - Cipher gallery with availability status, pricing, supply info

- **CipherStyleOrb** (`src/components/Cipher/CipherStyleOrb.tsx`)
  - Interactive cipher selectors showing artist, price, supply, royalty
  - Availability checks (active status, remaining supply)
  - Active state highlighting when cipher is being previewed

- **CipherDetailPanel** (`src/components/Cipher/CipherDetailPanel.tsx`)
  - Right-sliding panel (replaces center modals)
  - 3D cipher preview, metadata grid, status badges
  - Custom action slots (mint options, renewal buttons)
  - Keeps particle background visible during viewing

**UX Enhancements:**
- **GlassButtonGroup** (`src/components/UI/GlassButtonGroup.tsx`)
  - V3.3 segmented control replacing native `<select>` elements
  - Discount badges, active state highlighting, pill-shaped buttons
  - Used in MintLab duration selector (1y, 2y, 5y, 10y options)

- **MintLab Improvements** (`src/pages/MintLab.tsx`)
  - Clear button (X icon) on search input
  - Glass duration selector with discount badges
  - Simplified duration options for better UX

- **MyPhrases Interactivity** (`src/pages/MyPhrases.tsx`)
  - Click handlers on all cipher cards
  - Integrated CipherDetailPanel for viewing details
  - Renewal action button (placeholder for Phase 2)

**Architecture Benefits:**
- Particles persist across all page transitions (no reload/flicker)
- Single source of truth for particle state
- Backward compatible via Outlet context
- Side panels keep particle background visible
- All native inputs replaced with V3.3 glass components

### V3.3 Aesthetic Redesign (commit 8fe948b - Nov 2025)

Complete redesign of the application with minimalist V3.3 aesthetic and persistent particle morphing background.

**Core Architecture:**
- **GlobalLayout Component** (`src/components/Layout/GlobalLayout.tsx`)
  - Persistent particle background using V3.3 ThreeCanvas with 8000 particles
  - Context-aware opacity: 100% on interactive pages (/, /colorlab, /smoke), 40% ambient on others
  - Floating glass navigation: branding, mode switcher, wallet connect, menu
  - Mode switcher only visible on interactive pages
  - Provides global context (setText, setMode, setRotationSpeed) to child pages

- **V3.3 Particle System** (`src/components/ColorSphere/ThreeCanvas.tsx`)
  - 8000-particle morphing engine with legacy cipher color mapping
  - OrbitControls for inspection mode (when rotationSpeed = 0)
  - Additive blending for glowing particle effect
  - Morphing speed: 0.04 (CONFIG.morphSpeed)

- **Legacy Cipher** (`src/lib/legacyCipher.ts`)
  - 89 unique character-to-color mappings from original 2021 cipher
  - THREE.js Color integration for particle visualization

**Redesigned Pages:**

1. **Index** (`/`) - Interactive background, hero text, white pill "Enter" button
2. **SoulboundMint** (`/soulbound`) - Ambient background, glass panel minting card
3. **MintLab** (`/colorlab`) - Interactive background, marketplace with search/lease, phrase updates global particles
4. **MyPhrases** (`/my-phrases`) - Ambient background, grid of 3D card previews with ThreeCanvas
5. **Smoke** (`/smoke`) - Interactive background, text input with spin control for particle testing
6. **Explore** (`/explore`) - Ambient background, search/sort/stats, cipher discovery grid
7. **NotFound** (`/*`) - Ambient background, glass 404 error card

**V3.3 Design System:**
- Glass panels: `rgba(10, 10, 10, 0.6)` with `backdrop-filter: blur(12px)`
- White pill buttons: `bg-white text-black rounded-full`
- Mode buttons: Circular glass with active state highlighting
- Custom range sliders with white thumb and blue track
- Mono labels: Uppercase, tracked, small font for system text
- No solid backgrounds: Particles show through all interfaces

**Code Metrics:**
- GlobalLayout wraps all main routes (admin routes excluded)
- Removed 863 lines of duplicate backgrounds, headers, navigation
- Added 463 lines for GlobalLayout and new functionality
- Net reduction: 400 lines while improving aesthetics

### Previous Features (commit eec73d6)
1. **CipherNFT Contract** - Tradeable NFTs with ERC2981 royalties
2. **L1IdentityVerifier** - Merkle proof verification
3. **ENS Claiming** - Claim "domain.eth" phrases via attestation
4. **Wallet Address Blocking** - Can't register wallet addresses (except your own)
5. **Duration Selector** - Multi-year leases with discounts (1-10 years)

### Bug Fixes
- Fixed PhraseRegistry ABI (function names: `available`, `expiry`)
- Fixed `usePhraseOwner` argument type (uint256, not bytes32)
- Fixed WalletConnect for Rainbow/MetaMask mobile (added mainnet to supportedChains)
- Fixed infinite "Connecting wallet..." for email login (use Privy's useWallets hook)
- Added timeout detection for stuck wallet setup with retry option
- Removed Lovable branding from index.html (favicon, author, social images)

### UX Improvements (commit 26a9fb1)
- Added close/cancel buttons to RegistrationModal at all steps
- Reset modal state properly when closing (prevents stuck states)
- Show clear price warning before final payment step
- Added loading spinner to Lease button while price loads
- Improved error handling for commitment generation failures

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

# Deploy all contracts
npx hardhat run scripts/deploy-base-sepolia.js --network baseSepolia

# Copy ABIs to frontend
node scripts/copy-abis.js

# Update frontend addresses
node scripts/update-frontend-addresses.js

# Add cipher styles (after deployment)
npx hardhat run scripts/add-cipher-styles.js --network baseSepolia
```

### Frontend Build
```bash
npm run build
```

## Deployment Status (2025-11-24)

### ✅ Completed - Contract Deployment
- [x] All 8 contracts deployed to Base Sepolia testnet
- [x] ABIs copied to frontend (`src/lib/contracts/abis/`)
- [x] Contract addresses updated in frontend (`src/lib/contracts/addresses.ts`)
- [x] CipherNFT set as authorized minter on CipherRegistry
- [x] Supabase CLI installed (v2.58.5)
- [x] Frontend build successful
- [x] Created script for adding cipher styles (`contracts/scripts/add-cipher-styles.js`)

### ✅ Phase 1 Complete - Global Canvas & The Foundry
All Phase 1 tasks from UNIFIED_IMPLEMENTATION_PLAN.md have been implemented:
- [x] Global Canvas System (ParticleContext + PersistentCanvas)
- [x] The Foundry Page (try-on interface, cipher gallery)
- [x] Side Panel System (CipherDetailPanel)
- [x] Duration Selector Upgrade (GlassButtonGroup)
- [x] Navigation fixes (React Router Links)
- [x] MyPhrases interactivity (click handlers, side panel)

### ✅ ENS Attestation Function Deployed (2025-11-24)
- [x] Created standalone Supabase project for Edge Functions (project ref: `bpvxupgoaxpncgxrabkx`)
- [x] Set up Alchemy RPC URL for Ethereum mainnet
- [x] Created attestation signer wallet: `0x2feca0c433eb4b70fe0f3ab8567c6c66c9ea0835`
- [x] Deployed ENS attestation edge function
- [x] Function URL: `https://bpvxupgoaxpncgxrabkx.supabase.co/functions/v1/ens-attestation`
- [x] Created authorization script: `contracts/scripts/set-ens-signer.js`

### 🔄 Next Steps - Resume Tomorrow (Nov 30, 2025)

#### What's Done (Nov 29 Session)
- ✅ L1 Sepolia deployment complete (`0x743477d49ADA434277222809F2bEDc7397be990A`)
- ✅ Mobile layout optimization (TwoColumnLayout + responsive text)
- ✅ Keyboard shortcuts (Esc, /, M)
- ✅ Smooth scroll with reduced-motion respect
- ✅ All changes pushed to main

#### 1. Pull Latest Changes
```bash
git pull origin main
npm install
```

#### 2. Remaining Contract Tasks (Optional)
These tasks require the deployer wallet private key in `contracts/.env`:

**Authorize ENS Attestation Signer:**
```bash
cd contracts
npx hardhat run scripts/set-ens-signer.js --network baseSepolia
```
This authorizes `0x2feca0c433eb4b70fe0f3ab8567c6c66c9ea0835` to sign ENS attestations.

**Add Cipher Styles to CipherRegistry:**
```bash
npx hardhat run scripts/add-cipher-styles.js --network baseSepolia
```

#### 3. Test Mobile Experience
Visit https://colorsphere.xyz on mobile to verify:
- Mode switcher centered above panel on Soulbound page
- Text says "above" not "on left" on mobile
- Particle sphere has breathing room

#### 4. Suggested Next Features
Based on remaining roadmap items:
- [ ] Add "Back to Top" button on long scrolling pages
- [ ] Create loading animation using particles (replace generic spinners)
- [ ] Accessibility improvements (aria labels, keyboard nav, focus states)
- [ ] Error boundaries for WebGL failures
- [ ] Verify L1 contract on Etherscan (needs `ETHERSCAN_API_KEY`)

## Remaining Work

### 🚀 Phase 2 (In Progress) - Visual Decay & Renewal Flow
Per UNIFIED_IMPLEMENTATION_PLAN.md, implement visual urgency system for expiring ciphers:

**Visual Decay System:** ✅ COMPLETE (Nov 26, 2025)
- [x] Add decay effects to ThreeCanvas component (glitch, drift, flicker)
- [x] Implement decay state management in ParticleContext
- [x] Update MyPhrases to trigger visual decay when selecting expiring cards
- [x] Decay progression: Normal → Glitch (7d) → Drift (3d) → Flicker (1d)

**Renewal Flow:** ✅ COMPLETE (Nov 26, 2025)
- [x] Create RenewalPanel component with stabilization preview
- [x] Implement renewal transaction flow in MyPhrases
- [x] Add stabilization animation when renewal succeeds
- [x] Show clear renewal pricing and duration extension

**Particle Animations:** ✅ COMPLETE (Nov 26, 2025)
- [x] Burst effect on successful phrase mint (RegistrationModal + SoulboundMint)
- [x] Stabilization effect on successful renewal (RenewalPanel)
- [ ] Scatter effect when cipher expires (MyPhrases only)

**Search Enhancements:** ✅ COMPLETE (Nov 26, 2025)
- [x] Add particle-based loading states in MintLab (shimmer effect while searching)
- [x] Show availability status with visual feedback
- [ ] Real-time phrase typing animation

### High Priority - V3.3 UX Refinements
- [x] **Menu overlay navigation** - Fixed with React Router Links ✅
- [x] **MyPhrases card interactions** - Added click handlers and side panel ✅
- [x] **Mode switching feedback** - ✅ Toast notification on mode change (ModeSwitcher.tsx)
- [x] **Mode persistence** - ✅ Mode preference saved to localStorage (ParticleContext.tsx)
- [x] **Mobile layout optimization** - ✅ TwoColumnLayout mobile-optimized (Nov 29)
- [ ] **GlobalLayout wallet connection** - Hidden PrivyAuthButton in Index needs proper integration in GlobalLayout
- [ ] **Particle performance on mobile** - Test and optimize 8000-particle system for mobile devices
- [ ] **Glass panel hierarchy** - Ensure proper z-index stacking for overlays, modals, and menus
- [ ] **Loading states** - Add skeleton loaders for ThreeCanvas initialization on slow connections
- [ ] **Error boundaries** - Add fallback UI for ThreeCanvas/WebGL failures
- [ ] **Ambient vs Interactive transition** - Smooth fade animation when changing routes

### High Priority - Critical Bugs
- [x] **🚨 FIX REGISTRATION FLOW** - ✅ FIXED (Nov 29) - Replaced wagmi hooks with direct viem implementation. See "Registration Flow Fix" section above.
- [x] **Route guards** - ✅ ADDED (Nov 29) - ProtectedRoute component protects `/colorlab`, `/my-phrases`, `/foundry`
- [x] **ABI cleanup** - ✅ DONE (Nov 29) - All hooks now import compiled ABIs from `@/lib/contracts/abis/`
- [x] **Email login embedded wallet fix** - ✅ FIXED (Nov 29) - Created `useAutoConnectWallet` hook that uses `useSetActiveWallet` from `@privy-io/wagmi` to connect embedded wallets to wagmi for email users
- [x] **RegistrationModal V3.3 styling** - ✅ DONE (Nov 29) - Replaced Shadcn Dialog with custom glass modal, framer-motion animations, step indicator, animated progress bar

### Medium Priority - Features
- [x] Deploy SoulboundColorsphere on L1 Sepolia - ✅ DEPLOYED (Nov 29) `0x743477d49ADA434277222809F2bEDc7397be990A`
- [x] Generate merkle tree from L1 holders ✅ `contracts/scripts/generate-merkle-tree.js`
- [x] Create merkle-proof Supabase function ✅ `supabase/functions/merkle-proof/index.ts`
- [x] Add renewal flow for expiring phrases ✅ RenewalPanel + MyPhrases integration
- [x] Implement CipherNFT minting UI ✅ Foundry page with cipher styles
- [x] Persist visual mode preference in localStorage ✅ ParticleContext + ModeSwitcher
- [x] Add particle text animation when typing in MintLab search ✅ setText + setSearching shimmer effect
- [x] Implement cipher detail modal/page from MyPhrases cards ✅ CipherDetailPanel integrated

### Medium Priority - V3.3 Enhancements
- [x] Add custom favicon matching V3.3 aesthetic ✅ Gradient sphere with particle dots in public/favicon.svg
- [x] Implement smooth scroll ✅ Added scroll-behavior: smooth with prefers-reduced-motion respect
- [ ] Add "Back to Top" button on long scrolling pages
- [ ] Create loading animation using particles (replace generic spinners)
- [ ] Add particle trail effect on cursor movement (optional, user preference)
- [x] Implement keyboard shortcuts ✅ Esc (close menu), / (focus search), M (toggle menu)

### Medium Priority - Accessibility
- [ ] Add aria labels to visual mode buttons in GlobalLayout
- [ ] Fix label association for search inputs (add htmlFor and id)
- [ ] Add semantic roles and aria-pressed states to interactive elements
- [ ] Ensure keyboard navigation works for all glass panels and buttons
- [ ] Add focus visible states that match V3.3 aesthetic
- [ ] Test screen reader compatibility with particle background

### Low Priority - Code Quality
- [ ] Remove console.log statements for production
- [x] Import actual compiled ABIs instead of inline definitions ✅ All hooks updated
- [ ] Extract glass panel variants into reusable component
- [ ] Create shared button component with V3.3 pill styling
- [ ] Document GlobalLayout context API for future developers
- [ ] Add Storybook stories for V3.3 components

### Future Features
- [ ] Artist dashboard for cipher management
- [ ] Secondary market integration
- [ ] Multi-chain support (other L2s)
- [ ] Token-gated features for Soulbound holders
- [ ] Particle presets (different morphing patterns, speeds, color schemes)
- [ ] Export particle animation as video/GIF

## Technical Notes

### V3.3 Architecture

**ParticleContext Pattern (Phase 1):**
```typescript
// Global state management - use this for all new code
import { useParticles } from '@/contexts/ParticleContext';

// Access particle controls from any component
const particles = useParticles();

// Update particle text
particles.setText('Hello World');

// Change visualization mode
particles.setMode('sphere'); // 'sphere' | 'token' | 'mandala'

// Apply cipher style (try-on experience)
particles.applyCipherStyle({ id: 1, name: 'Cipher #1' });

// Trigger decay effects (Phase 2)
particles.triggerDecay('glitch'); // 'glitch' | 'drift' | 'flicker'
```

**GlobalLayout Context Pattern (Backward Compatibility):**
```typescript
// Legacy pattern - still supported via Outlet context
const { setText, setMode, setRotationSpeed } = useOutletContext<GlobalContext>();

// Example: Update particle text from page
useEffect(() => {
  setText(userInput || 'Colorsphere');
}, [userInput, setText]);
```

**Interactive vs Ambient Pages:**
```typescript
// GlobalLayout determines mode based on route
const isInteractivePage = ['/', '/colorlab', '/smoke'].includes(location.pathname);

// Background opacity adjusts automatically
<div className={`... ${isInteractivePage ? 'opacity-100' : 'opacity-40'}`}>
  <ThreeCanvas ... />
</div>
```

**Particle System Configuration:**
```typescript
// src/components/ColorSphere/ThreeCanvas.tsx
const CONFIG = {
  particleCount: 8000,
  particleSize: 0.035,
  morphSpeed: 0.04,        // Lerp speed for position transitions
  mouseSensitivity: 0.01,
  maxRotationSpeed: 0.02
};

// Inspection mode (rotationSpeed = 0)
if (currentSpeed === 0) {
  controlsRef.current.enabled = true;  // Enable OrbitControls
  canvasRef.current.style.cursor = 'grab';
}
```

**Legacy Cipher Integration:**
```typescript
// src/lib/legacyCipher.ts
import { getColorForChar } from '@/lib/legacyCipher';

// Each character maps to unique color from 2021 cipher
const color = getColorForChar('A');  // Returns THREE.Color
```

**Cipher Styles System:**
```typescript
// src/lib/cipherStyles.ts - Visual definitions for each cipher
import { getCipherStyle, getCipherColor, CipherStyleDefinition } from '@/lib/cipherStyles';

// Get a cipher's visual style by ID
const style = getCipherStyle(2);  // Returns Neon Grid style

// Style includes:
interface CipherStyleDefinition {
  id: number;
  name: string;
  description: string;
  artist: string;
  colors: THREE.Color[];           // Color palette
  colorMode: 'character' | 'gradient' | 'rainbow' | 'monochrome';
  shapeModifier?: { type: 'none' | 'wave' | 'spiral' | 'pulse', intensity: number };
  particleSizeMultiplier?: number;
  animationSpeedMultiplier?: number;
}

// Apply cipher style to particles (from any component)
import { useParticles } from '@/contexts/ParticleContext';

const particles = useParticles();
particles.applyCipherStyle(getCipherStyle(2));  // Apply Neon Grid
particles.applyCipherStyle(null);                // Reset to legacy cipher
```

**Adding New Cipher Styles:**
1. Edit `src/lib/cipherStyles.ts`
2. Add new style definition with unique ID
3. Add to `CIPHER_STYLES` registry
4. Colors use `new THREE.Color('#HEXCODE')`

**Glass Panel Styling:**
```css
/* Reusable glass effect */
.glass-panel {
  background: rgba(10, 10, 10, 0.6);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
}
```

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
See `.env.example` for template. Required variables:
```bash
# Supabase Configuration
VITE_SUPABASE_PROJECT_ID=your_project_id
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key

# Privy Authentication
VITE_PRIVY_APP_ID=your_privy_app_id

# WalletConnect (optional - has fallback for development)
VITE_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

### Contracts (contracts/.env)
```bash
DEPLOYER_PRIVATE_KEY=0x...
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
BASESCAN_API_KEY=...
L1_SOULBOUND_ADDRESS=0x...  # For merkle tree generation
L1_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/...

# For Supabase upload (merkle tree script)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
```

### Supabase Edge Functions (secrets)
Set via Supabase CLI or dashboard:
```bash
# ENS Attestation function
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/...
ATTESTATION_SIGNER_KEY=0x...

# Merkle Proof function (auto-configured)
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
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

### Mobile wallet connection fails (Rainbow/MetaMask)
- **Issue**: "No accounts found in approved namespaces" or only Coinbase/Base shown
- **Cause**: `supportedChains` in Privy config only had testnet
- **Fix**: Added mainnet and base to `supportedChains` in `src/lib/web3/privy-config.ts`
- Wallets need mainnet in the WalletConnect namespace to connect properly

### Email login stuck on "Setting up wallet..." - ✅ FIXED
- **Issue**: Infinite spinner after email authentication
- **Root Cause**: Privy creates an embedded wallet for email users, but wagmi's `useAccount` hook doesn't automatically see it because the wallet needs to be explicitly set as "active"
- **Fix**: Created `useAutoConnectWallet` hook (`src/hooks/useAutoConnectWallet.ts`) that:
  1. Detects when user is authenticated but wagmi has no address
  2. Finds the embedded wallet using `wallets.find(w => w.walletClientType === 'privy')`
  3. Calls `setActiveWallet(embeddedWallet)` from `@privy-io/wagmi` to connect it
- **Files Updated**:
  - `src/hooks/useAutoConnectWallet.ts` (new) - Auto-connect hook
  - `src/pages/SoulboundMint.tsx` - Uses new hook, shows "Connecting wallet..." state
  - `src/components/ProtectedRoute.tsx` - Waits for wallet connection before Soulbound check
- **Reference**: [Privy wagmi integration docs](https://docs.privy.io/wallets/connectors/ethereum/integrations/wagmi)

### Registration modal won't close
- **Issue**: Modal stuck open after errors or during waiting
- **Fix**: Added cancel buttons at all steps, reset state on close
- See `RegistrationModal.tsx` for implementation

### Registration flow stuck on "Committing..." or "Registering..."
- **Issue**: Transaction completes in wallet but app doesn't detect it
- **Cause**: `useWaitForTransactionReceipt` from wagmi v2 unreliable on Base Sepolia
- **Symptoms**: Console shows `isConfirming: true, isSuccess: false` indefinitely
- **Current workaround**: 30-second timeout shows "Proceed anyway" / "Complete anyway" button
- **Attempted fixes that didn't fully resolve**:
  - Added explicit `chainId: baseSepolia.id`
  - Changed RPC to `https://sepolia.base.org` with retries
  - Added `pollingInterval: 2000`
- **Future investigation needed**: Try viem directly, check Privy interference, test different RPC
- See "CRITICAL: Registration Flow Issues" section in Recent Changes for full details

## Key Configuration Files

### Privy Config (`src/lib/web3/privy-config.ts`)
- `walletConnectCloudProjectId` - Required for mobile wallet connections
- `supportedChains` - Must include mainnet for WalletConnect compatibility
- `embeddedWallets.createOnLogin` - Creates wallet for email users

### Wagmi Config (`src/lib/web3/wagmi-config.ts`)
- Chain configurations for Base Sepolia and mainnet
- Transport settings for RPC calls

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
