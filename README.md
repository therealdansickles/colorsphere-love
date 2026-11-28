# Colorsphere · 2025 prototype

The current [Colorsphere by Dan Sickles](https://colorsphere.io/) turns names and phrases into interactive color sculptures using Daniel Darwin’s color cipher. [Color Lab](https://colorsphere.io/colorlab) is free to explore without a wallet. You can [make a color art gift](https://colorsphere.io/color-art-gift) and [read an original gift file](https://colorsphere.io/decode). The [Foundry](https://colorsphere.io/foundry) lists the current status and terms of artist editions. As of November 28, 2026, collecting is an invitation-only Sepolia test-network beta.

## Historical prototype documentation

The sections below describe this repository’s 2025 Base prototype. For current availability and pricing, use the live links above.

### Prototype design

Colorsphere is a Web3 application that transforms words and phrases into dynamic 3D particle visualizations. Users can:

- **Mint a Soulbound Identity** - A non-transferable on-chain identity represented as a unique particle sphere
- **Lease Phrases** - Register and own word combinations with ENS-style expiring leases
- **Try On Cipher Styles** - Preview artist-created visual transformations before minting
- **Collect & Trade** - Mint cipher-styled NFTs with artist royalties

Built on **Base L2** with cross-chain identity verification from Ethereum L1.

---

## ✨ Recent Updates

### Phase 1 Complete (November 2025) ✅

**Global Canvas Architecture:**
- Persistent particle background that never reloads between pages
- Global state management via ParticleContext
- Smooth morphing transitions when navigating

**The Foundry - Cipher Marketplace:**
- Try-on experience: preview cipher styles live on your sphere before minting
- Interactive cipher gallery with artist info, pricing, supply tracking
- Auth-gated access (requires Soulbound identity)

**UX Enhancements:**
- Side panels instead of blocking modals
- Custom glass UI components (no native inputs)
- Interactive library cards with cipher details
- Proper SPA navigation throughout

**Components Added:**
- `ParticleContext` - Global particle state management
- `PersistentCanvas` - Root-level canvas that never unmounts
- `GlassButtonGroup` - V3.3 segmented controls
- `CipherStyleOrb` - Interactive cipher selectors
- `CipherDetailPanel` - Right-sliding detail panels

---

## 🏗️ Architecture

### Smart Contracts

**L1 Ethereum:**
- `SoulboundColorsphere` - Non-transferable identity NFT (gates all L2 minting)

**L2 Base:**
- `ColorspherePhraseRegistry` - ERC721 for phrase ownership with expiry
- `ColorspherePriceOracle` - Dynamic pricing based on phrase length/duration
- `ColorsphereController` - Main entry point (commit-reveal, ENS claiming)
- `CipherRegistry` - Registry of artist cipher styles
- `CipherNFT` - Tradeable cipher-styled NFTs (ERC721 with ERC2981 royalties)
- `L1IdentityVerifier` - Merkle proof verification of L1 Soulbound ownership

### Frontend Stack

- **React 18** with TypeScript
- **Three.js** - 8000-particle morphing engine with custom shaders
- **Vite** - Build tool and dev server
- **Tailwind CSS** - V3.3 glass aesthetic
- **Wagmi + Privy** - Web3 wallet connection and authentication
- **React Router** - SPA navigation
- **Supabase** - Backend (user data, ENS attestations)

### Key Design Patterns

1. **Commit-Reveal** - Prevents front-running phrase registrations
2. **ENS-Style Leasing** - Phrases expire and can be renewed
3. **Merkle Proof Verification** - Cross-chain L1 identity verification
4. **Attestation Signatures** - Off-chain ENS ownership verification
5. **Global Canvas State** - Persistent particle background via React Context

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Base Sepolia ETH for testnet transactions
- MetaMask, Rainbow, Coinbase Wallet, or email login via Privy

### Local Development

```bash
# Clone the repository
git clone https://github.com/therealdansickles/colorsphere-love.git
cd colorsphere-love

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:8080](http://localhost:8080) in your browser.

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=https://delyvpewxnxfhkystmfi.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_PRIVY_APP_ID=your_privy_app_id
```

### Contract Development

```bash
cd contracts

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Deploy to Base Sepolia
npx hardhat run scripts/deploy-all.js --network baseSepolia
```

See `contracts/DEPLOYMENT_GUIDE.md` for full deployment instructions.

---

## 📖 User Flow

### 1. Mint Soulbound Identity
- Connect wallet (MetaMask, Rainbow, Coinbase, or email)
- Mint your permanent on-chain identity (free on testnet)
- Your wallet address becomes a unique particle sphere

### 2. Lease a Phrase
- Navigate to **Color Lab** (`/colorlab`)
- Search for an available phrase (e.g., "hello world")
- Select lease duration (1y, 2y, 5y, 10y) with discounts
- Complete commit-reveal transaction flow
- Watch particles morph into your phrase

### 3. Explore The Foundry
- Navigate to **The Foundry** (`/foundry`)
- Browse artist-created cipher styles
- Click a cipher to try it on your active sphere
- Mint cipher NFTs to own transformations forever

### 4. Manage Your Library
- Navigate to **My Library** (`/my-phrases`)
- View all owned phrases and cipher NFTs
- Click any card to see details in side panel
- Renew expiring leases (coming in Phase 2)

---

## 🎨 Design Philosophy

**Core Principle:** Colorsphere is an **immersive art platform**, not a transactional NFT marketplace.

### V3.3 Design Mandates

1. **Persistent Canvas** - Particles never reload between pages
2. **Try-On Experience** - Preview transformations before minting
3. **Visual Storytelling** - State changes expressed through particle behavior
4. **Glass Minimalism** - No native inputs or standard modals
5. **Emotional Connection** - Every interaction shapes reality

### Visual Design

- **Glass Panels:** `rgba(10, 10, 10, 0.6)` with `backdrop-filter: blur(12px)`
- **White Pill Buttons:** Rounded-full primary actions
- **Particle Modes:** Sphere, Token, Mandala (8000 particles each)
- **Legacy Cipher:** 89 unique character-to-color mappings from 2021
- **Adaptive Opacity:** 100% on interactive pages, 40% on ambient pages

---

## 📂 Project Structure

```
colorsphere-love/
├── src/
│   ├── components/
│   │   ├── Canvas/
│   │   │   └── PersistentCanvas.tsx       # Global canvas at app root
│   │   ├── Cipher/
│   │   │   ├── CipherStyleOrb.tsx         # Foundry cipher selectors
│   │   │   └── CipherDetailPanel.tsx      # Side panel for details
│   │   ├── ColorSphere/
│   │   │   └── ThreeCanvas.tsx            # 8000-particle morphing engine
│   │   ├── Layout/
│   │   │   └── GlobalLayout.tsx           # Floating navigation + menu
│   │   ├── UI/
│   │   │   └── GlassButtonGroup.tsx       # Segmented controls
│   │   └── Web3/
│   │       ├── PrivyAuthButton.tsx        # Wallet connection
│   │       └── useSafePrivy.tsx           # Privy integration
│   ├── contexts/
│   │   └── ParticleContext.tsx            # Global particle state
│   ├── hooks/
│   │   ├── usePhraseRegistry.ts           # Phrase ownership
│   │   ├── useCipherRegistry.ts           # Cipher styles
│   │   └── useSoulboundColorsphere.ts     # Identity verification
│   ├── lib/
│   │   ├── contracts/                     # ABIs and addresses
│   │   ├── web3/                          # Canonicalization, hashing
│   │   └── legacyCipher.ts                # Character color mappings
│   ├── pages/
│   │   ├── Index.tsx                      # Landing page
│   │   ├── SoulboundMint.tsx              # Identity minting
│   │   ├── MintLab.tsx                    # Phrase leasing
│   │   ├── Foundry.tsx                    # Cipher marketplace
│   │   ├── MyPhrases.tsx                  # User library
│   │   └── Explore.tsx                    # Community discovery
│   └── App.tsx                            # Root with ParticleProvider
├── contracts/
│   ├── contracts/                         # Solidity contracts
│   ├── scripts/                           # Deployment scripts
│   └── test/                              # Contract tests
├── supabase/
│   └── functions/                         # Edge functions (ENS attestation)
├── CLAUDE.md                              # Project context for Claude Code
├── UNIFIED_IMPLEMENTATION_PLAN.md         # 4-phase roadmap
└── DEPLOYMENT_GUIDE.md                    # Contract deployment guide
```

---

## 🛠️ Tech Stack

### Core
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Utility-first styling

### Web3
- **Wagmi** - React hooks for Ethereum
- **Privy** - Wallet connection and authentication
- **Viem** - Low-level Ethereum utilities
- **WalletConnect** - Mobile wallet support

### 3D Graphics
- **Three.js** - WebGL rendering
- **@react-three/fiber** - React renderer for Three.js
- **@react-three/drei** - Three.js helpers

### Backend
- **Supabase** - User data and edge functions
- **PostgreSQL** - Database for user ciphers

### UI Components
- **shadcn/ui** - Headless component library
- **Radix UI** - Accessible primitives
- **Lucide React** - Icon library

---

## 📋 Roadmap

### ✅ Phase 1 - Global Canvas & The Foundry (Complete)
- Global canvas architecture
- The Foundry page with try-on experience
- Side panel system
- Glass UI components

### 🚀 Phase 2 - Visual Decay & Renewal Flow (In Progress)
- Visual decay effects on expiring phrases
- Renewal transaction flow
- Particle animations (burst, stabilization, scatter)
- Enhanced search states

### ⏳ Phase 3 - Polish & Optimization (Pending)
- Mobile optimization (adaptive particle count)
- Loading states with particle spinners
- Accessibility improvements (WCAG AA)
- Error boundaries for WebGL failures

### ⏳ Phase 4 - Artist Tools (Pending)
- Admin cipher creation interface
- Analytics dashboard
- Bulk renewal
- Export and sharing features

---

## 🤝 Contributing

We welcome contributions! Please see our contributing guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

**Development Guidelines:**
- Follow the existing code style
- Use TypeScript for type safety
- Test on real mobile devices (not just simulators)
- Ensure particles run at 30+ FPS on mobile
- Maintain V3.3 glass aesthetic

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🔗 Links

- **Live Site:** [https://colorsphere.xyz](https://colorsphere.xyz)
- **Repository:** [https://github.com/therealdansickles/colorsphere-love](https://github.com/therealdansickles/colorsphere-love)
- **Base Sepolia Testnet:** [https://sepolia.basescan.org](https://sepolia.basescan.org)
- **Base Mainnet:** [https://basescan.org](https://basescan.org)

---

## 🙏 Acknowledgments

- **Original Cipher** - Color mapping algorithm from 2021
- **Design Team** - V3.3 aesthetic and UX vision
- **Base** - L2 infrastructure
- **Privy** - Wallet authentication

---

## 📞 Contact

For questions or support, please open an issue on GitHub or contact the maintainers.

**Built with ❤️ by the Colorsphere team**
