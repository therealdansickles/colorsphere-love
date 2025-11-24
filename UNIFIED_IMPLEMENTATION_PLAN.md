# Colorsphere: Unified Design + Technical Implementation Plan

**Version:** 1.1
**Date:** November 21, 2025
**Status:** Phase 1 Complete - Phase 2 In Progress

---

## 🎨 Design Philosophy

**Core Principle:** Colorsphere is an **immersive art platform**, not a transactional NFT marketplace.

### Design Mandates

1. **Persistent Canvas** - The Three.js particle system NEVER reloads between pages
2. **Try-On Experience** - Users experience art transformations live before minting
3. **Visual Storytelling** - State changes (expiry, minting, etc.) are expressed through particle behavior
4. **Glass Minimalism** - V3.3 aesthetic eliminates all native inputs and standard modals
5. **Emotional Connection** - Every interaction should feel like shaping reality, not clicking buttons

---

## 🏗️ Technical Architecture: Global Canvas System

### Current State (V3.3)
- ✅ GlobalLayout wraps all routes
- ✅ ThreeCanvas in GlobalLayout provides persistent background
- ✅ Context-aware opacity (interactive vs ambient pages)
- ⚠️ Each page controls its own particle text/mode

### Required Changes

#### 1. Elevate Canvas to App Root (CRITICAL)

**Current:**
```tsx
// App.tsx
<GlobalLayout>  {/* Canvas inside layout */}
  <Routes>
    <Route path="/" element={<Index />} />
    ...
  </Routes>
</GlobalLayout>
```

**Target:**
```tsx
// App.tsx
<ParticleContext.Provider>
  <PersistentCanvas />  {/* Canvas at root, never unmounts */}
  <GlobalLayout>
    <Routes>...</Routes>
  </GlobalLayout>
</ParticleContext.Provider>
```

**Why:** Prevents canvas reinitialization on route changes. Particles morph smoothly between pages.

#### 2. Global Particle State Management

**Create:** `src/contexts/ParticleContext.tsx`

```typescript
interface ParticleState {
  targetShape: 'dust' | 'sphere' | 'token' | 'mandala' | 'text' | 'cipher';
  text: string;
  mode: 'sphere' | 'token' | 'mandala';
  rotationSpeed: number;
  opacity: number;
  decay: boolean; // For expiring items
  cipherStyle?: {
    id: number;
    shader: string;
    geometry: string;
  };
}

// Pages dispatch actions to morph particles
const { morphTo, setText, applyCipherStyle } = useParticles();
```

**Usage Example:**
```tsx
// On /soulbound page mount
useEffect(() => {
  morphTo('sphere');
  setText(address);
  setOpacity(1.0);
}, []);

// On /foundry, user clicks cipher style
const tryOnStyle = (cipherId: number) => {
  applyCipherStyle({
    id: cipherId,
    shader: 'neonDreams',
    geometry: 'fractal'
  });
};
```

---

## 📄 Page-by-Page Implementation

### PAGE 1: Index (`/`) - The Invitation

**Design Concept:** Minimal landing, particles floating as "cosmic dust"

**Technical Requirements:**
- ✅ Smart routing based on `hasSoulbound`
- ❌ **ADD:** Wallet connection in GlobalLayout header (not hidden button)
- ❌ **ADD:** Loading state while checking soulbound

**Particle Behavior:**
```typescript
onMount: {
  targetShape: 'dust',
  text: 'Colorsphere',
  opacity: 1.0,
  rotationSpeed: 0.5
}
```

**UI Changes:**
- Integrate PrivyAuthButton into GlobalLayout header (visible, not DOM hack)
- Add skeleton pulse to "Enter" button during loading

---

### PAGE 2: SoulboundMint (`/soulbound`) - Identity Formation

**Design Concept:** Particles coalesce into the user's identity sphere

**Technical Requirements:**
- ✅ Mint flow works
- ❌ **CRITICAL:** Show user's wallet address as particles BEFORE minting
- ❌ **ADD:** Success animation (particle burst/solidification)
- ❌ **FIX:** Mobile wallet timeout - use bottom sheet instead of modal

**Particle Behavior:**
```typescript
onMount: {
  targetShape: 'sphere',
  text: address || 'Identity',
  opacity: 0.4, // Ambient page
  rotationSpeed: 0.5
}

onMintSuccess: {
  // Trigger particle "solidification" animation
  particles.burst();
  particles.coalesce();
  // Then fade to colorlab
}
```

**UI Changes:**
- Replace hidden timeout message with `vaul` bottom sheet on mobile
- Add particle preview card: "This is Your Identity"
- Show real-time sphere morphing when wallet connects

---

### PAGE 3: MintLab (`/colorlab`) - Phrase Inscription

**Design Concept:** Type phrase → particles morph into text in real-time

**Current State:**
- ✅ Search updates particles ✓
- ⚠️ Native select dropdown (KILL THIS)
- ⚠️ Library cards dead-end

**Design Requirements:**
1. **Duration Selector:**
   - **Phase 1 (Acceptable):** Glass button group (1y | 2y | 5y | 10y)
   - **Phase 2 (Ideal):** Circular dial or time slider
   - As duration increases, particles get denser/brighter (metaphor for permanence)

2. **Search Enhancements:**
   - Add clear button (X icon) when text entered
   - Search icon triggers availability check animation
   - Typing = particles morphing in real-time (already working)

3. **Library Cards:**
   - Clicking a card should morph background to that phrase
   - Show side panel with cipher details (NOT center modal)

**Particle Behavior:**
```typescript
onTyping: {
  targetShape: 'text',
  text: currentPhrase,
  opacity: 1.0,
  rotationSpeed: 1.0 // Interactive mode
}

onDurationChange: (duration) => {
  // Visual feedback: particles get denser as duration increases
  particleDensity = 8000 + (duration * 100);
}
```

**Component Specs:**

**Duration Selector V1 (Phase 1):**
```tsx
<div className="glass-panel p-1 rounded-full flex gap-1">
  {[1, 2, 5, 10].map(years => (
    <button
      className={`px-4 py-2 rounded-full transition-all ${
        selected === years
          ? 'bg-white text-black'
          : 'hover:bg-white/10'
      }`}
    >
      {years}y
    </button>
  ))}
</div>
```

**Duration Slider V2 (Phase 2 - Optional Enhancement):**
```tsx
<input
  type="range"
  min="1"
  max="10"
  className="v3-glass-slider" // Custom styled range input
  onChange={(e) => {
    setDuration(e.target.value);
    updateParticleDensity(e.target.value);
  }}
/>
```

---

### PAGE 4: [NEW] The Foundry (`/foundry`) - Cipher Gallery

**Route:** `/foundry` (rename from `/ciphers` or `/marketplace`)

**Design Concept:** "Try-On" experience - live cipher previews on your active sphere

**Layout:**
```
┌─────────────────────────────────────┐
│     [Global Particle Canvas]        │ ← Your active sphere (Soulbound or Leased)
│         🔮 (Morphing Live)          │
│                                     │
├─────────────────────────────────────┤
│  [Artist Cipher Styles - Bottom]   │
│  🟣 Neon Dreams  🔵 Fractal Mist   │ ← Click = instantly applies to canvas
│  🟢 Liquid Gold  🔴 Void Shimmer   │
└─────────────────────────────────────┘
```

**User Flow:**
1. User arrives with active Soulbound or Leased phrase loaded in center
2. Cipher styles displayed as floating orbs/cards at bottom
3. **Hover:** Style name + artist + fee appears
4. **Click:** Style instantly applies to central sphere (shader changes particles)
5. **Like it?** Click "Mint This Style" → Side panel slides in with details
6. **Mint:** Transaction creates CipherNFT

**Technical Requirements:**
- ❌ **CREATE:** `/foundry` route and page component
- ❌ **CREATE:** CipherStyleOrb component (floating style preview)
- ❌ **HOOK:** useCipherRegistry.useAllCiphers() to fetch available styles
- ❌ **HOOK:** useMintPhraseCipher() for phrase-based minting
- ❌ **HOOK:** useMintSoulboundCipher() for identity-based minting
- ❌ **DEPLOY:** CipherNFT contract (update addresses.ts)

**Particle Behavior:**
```typescript
onMount: {
  targetShape: 'sphere', // or 'text' if coming from phrase
  text: userActiveCipher.phrase || address,
  opacity: 1.0,
  rotationSpeed: 0.8
}

onStyleClick: (cipherStyle) => {
  applyCipherStyle({
    id: cipherStyle.id,
    shader: cipherStyle.shaderCode,
    geometry: cipherStyle.geometryType,
    colors: cipherStyle.colorPalette
  });
  // Particles instantly re-render with new style
}
```

**Component Specs:**

**CipherStyleOrb Component:**
```tsx
interface CipherStyleOrbProps {
  cipher: CipherData;
  onTryOn: (cipherId: number) => void;
  isActive: boolean;
}

export function CipherStyleOrb({ cipher, onTryOn, isActive }: CipherStyleOrbProps) {
  return (
    <button
      onClick={() => onTryOn(cipher.id)}
      className={`glass-panel p-4 rounded-2xl transition-all hover:scale-105 ${
        isActive ? 'ring-2 ring-blue-400' : ''
      }`}
    >
      {/* Mini ThreeCanvas preview (small sphere) */}
      <div className="w-16 h-16 rounded-full overflow-hidden mb-2">
        <ThreeCanvas text="Preview" mode="sphere" cipherStyle={cipher.id} />
      </div>

      <div className="text-xs text-center">
        <div className="font-bold text-white">{cipher.name}</div>
        <div className="text-gray-400">by {shortenAddress(cipher.artist)}</div>
        <div className="text-blue-400">{formatEther(cipher.claimFee)} ETH</div>
      </div>
    </button>
  );
}
```

**Foundry Page Layout:**
```tsx
export default function Foundry() {
  const { address } = useAccount();
  const { hasSoulbound } = useHasSoulbound();
  const { data: ciphers } = useAllCiphers();
  const { morphTo, applyCipherStyle } = useParticles();

  const [activeCipherId, setActiveCipherId] = useState<number | null>(null);
  const [showMintPanel, setShowMintPanel] = useState(false);

  // Load user's active cipher (Soulbound or most recent phrase)
  useEffect(() => {
    if (hasSoulbound) {
      morphTo('sphere');
      setText(address);
    } else {
      // Load most recent leased phrase
    }
  }, []);

  const handleTryOn = (cipherId: number) => {
    setActiveCipherId(cipherId);
    const cipher = ciphers.find(c => c.id === cipherId);
    if (cipher) {
      applyCipherStyle(cipher.styleData);
    }
  };

  const handleMint = () => {
    setShowMintPanel(true);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Top: Instructions */}
      <div className="text-center p-6">
        <h1 className="text-3xl font-bold mb-2">The Foundry</h1>
        <p className="text-gray-400 text-sm">
          Try on artist cipher styles. Click to preview, mint to own.
        </p>
      </div>

      {/* Center: Active visualization */}
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-xs text-blue-400 font-mono mb-2">
            CURRENTLY VIEWING: {activeCipherId ? `Cipher #${activeCipherId}` : 'Your Identity'}
          </div>
          {activeCipherId && (
            <button
              onClick={handleMint}
              className="px-6 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform"
            >
              Mint This Style
            </button>
          )}
        </div>
      </div>

      {/* Bottom: Cipher gallery */}
      <div className="border-t border-white/10 p-6">
        <div className="flex gap-4 overflow-x-auto pb-2">
          {ciphers?.map(cipher => (
            <CipherStyleOrb
              key={cipher.id}
              cipher={cipher}
              onTryOn={handleTryOn}
              isActive={activeCipherId === cipher.id}
            />
          ))}
        </div>
      </div>

      {/* Side Panel for Minting */}
      <CipherMintPanel
        open={showMintPanel}
        onClose={() => setShowMintPanel(false)}
        cipherId={activeCipherId}
      />
    </div>
  );
}
```

---

### PAGE 5: MyPhrases (`/my-phrases`) - Living Library

**Design Concept:** Collection of owned ciphers with visual decay on expiring items

**Current State:**
- ✅ Grid works
- ⚠️ Cards have no click handlers
- ⚠️ No visual feedback on expiring items

**Design Requirements:**

1. **Expiring Item Visual Decay:**
   - If expiry < 7 days: Particles start to **glitch** (random position offsets)
   - If expiry < 3 days: Particles **drift apart** (increase spacing)
   - If expiry < 1 day: Particles **flicker** (opacity oscillation)
   - **Expired:** Particles are **scattered dust** (barely visible)

2. **Renewal Interaction:**
   - Clicking "Renew" triggers **stabilization animation**
   - Particles snap back into perfect formation
   - Glow pulse on success

3. **Card Click Handler:**
   - Click card → Background morphs to that cipher
   - Side panel slides in from right (NOT center modal)
   - Shows full details, renewal button, download/share

**Particle Behavior:**
```typescript
onCardClick: (cipher) => {
  morphTo(cipher.mode || 'sphere');
  setText(cipher.phrase);

  if (cipher.isExpiring) {
    enableDecay(true);
  }
}

onRenewSuccess: (cipher) => {
  particles.stabilize(); // Animation: scattered → cohesive
  particles.pulseGlow();
}
```

**Component Specs:**

**Enhanced CipherCard with Decay:**
```tsx
export function CipherCard({ cipher, onClick }: CipherCardProps) {
  const daysLeft = differenceInDays(new Date(cipher.expiry_at), new Date());
  const decayLevel = calculateDecay(daysLeft);

  return (
    <div
      onClick={() => onClick(cipher)}
      className="aspect-square cursor-pointer hover:scale-105 transition-transform"
    >
      <ThreeCanvas
        text={cipher.phrase}
        mode="sphere"
        decay={decayLevel} // 0 = perfect, 1 = scattered
        glitch={daysLeft < 7}
        flicker={daysLeft < 1}
      />

      {/* Overlay with expiry warning */}
      {daysLeft < 30 && (
        <div className="absolute bottom-3 left-3 right-3">
          <div className={`text-xs font-mono ${getExpiryColor(daysLeft)}`}>
            {daysLeft < 1 ? 'CRITICAL' : `${daysLeft}d LEFT`}
          </div>
        </div>
      )}
    </div>
  );
}
```

**Side Panel (NOT Modal):**
```tsx
<Sheet open={selectedCipher !== null} onOpenChange={setSelectedCipher}>
  <SheetContent
    side="right"
    className="glass-panel w-full sm:w-96 border-l border-white/10"
  >
    {/* Left side: Canvas still visible */}
    {/* Right side: Details panel */}

    <div className="space-y-6">
      {/* Large preview thumbnail */}
      <div className="aspect-square rounded-xl overflow-hidden">
        <ThreeCanvas text={selectedCipher.phrase} mode="sphere" />
      </div>

      {/* Metadata */}
      <div>
        <h3 className="text-2xl font-bold">"{selectedCipher.phrase}"</h3>
        <p className="text-sm text-gray-400">Leased Colorsphere</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-3 rounded-xl">
          <div className="text-xs text-gray-400">Minted</div>
          <div className="text-sm">{formatDate(selectedCipher.minted_at)}</div>
        </div>
        <div className="glass-panel p-3 rounded-xl">
          <div className="text-xs text-gray-400">Expires</div>
          <div className={`text-sm ${getExpiryColor(daysLeft)}`}>
            {daysLeft < 0 ? 'EXPIRED' : `${daysLeft} days`}
          </div>
        </div>
      </div>

      {/* Actions */}
      {daysLeft < 30 && (
        <button
          onClick={handleRenew}
          className="w-full px-6 py-3 bg-white text-black font-bold rounded-full"
        >
          Renew Lease
        </button>
      )}

      <button className="w-full border border-white/20 px-6 py-3 rounded-full">
        View on BaseScan
      </button>
    </div>
  </SheetContent>
</Sheet>
```

**ThreeCanvas Decay Implementation:**
```typescript
// In ThreeCanvas component
useFrame((state, delta) => {
  if (decay > 0) {
    particles.forEach((particle, i) => {
      // Add random position offset based on decay level
      const jitter = Math.sin(state.clock.elapsedTime * 5 + i) * decay * 0.5;
      particle.position.x += jitter * 0.1;
      particle.position.y += jitter * 0.1;

      // Reduce opacity
      particle.material.opacity = 1 - (decay * 0.7);

      // Increase spacing
      const targetPos = getTargetPosition(particle);
      const spacing = 1 + (decay * 2);
      particle.targetX = targetPos.x * spacing;
      particle.targetY = targetPos.y * spacing;
    });
  }

  if (glitch) {
    // Random position jumps
    if (Math.random() < 0.05) {
      const randomParticle = particles[Math.floor(Math.random() * particles.length)];
      randomParticle.position.x += (Math.random() - 0.5) * 2;
    }
  }

  if (flicker) {
    // Opacity oscillation
    particles.forEach(p => {
      p.material.opacity = 0.3 + Math.sin(state.clock.elapsedTime * 10) * 0.7;
    });
  }
});
```

---

### PAGE 6: Explore (`/explore`) - Community Discovery

**Current State:** ✅ Works well, just needs side panel integration

**Design Requirements:**
- Keep existing search/sort/stats
- Click card → Side panel (same as MyPhrases)
- No need for decay effects (not user's ciphers)

**Changes:**
- Reuse `CipherDetailPanel` component from MyPhrases
- Remove "Renew" button for non-owned ciphers
- Add "View Owner" link

---

## 🧩 Reusable Component Library

### 1. PersistentCanvas (New)
**File:** `src/components/Canvas/PersistentCanvas.tsx`
**Purpose:** Global Three.js canvas that never unmounts

### 2. ParticleContext (New)
**File:** `src/contexts/ParticleContext.tsx`
**Purpose:** Global state for particle morphing

### 3. GlassButtonGroup (New)
**File:** `src/components/UI/GlassButtonGroup.tsx`
**Purpose:** Segmented control for duration selector

### 4. CipherStyleOrb (New)
**File:** `src/components/Cipher/CipherStyleOrb.tsx`
**Purpose:** Try-on style selector for Foundry

### 5. CipherDetailPanel (New)
**File:** `src/components/Cipher/CipherDetailPanel.tsx`
**Purpose:** Side panel for cipher details (replaces modal)

### 6. RenewalFlow (New)
**File:** `src/components/Phrase/RenewalFlow.tsx`
**Purpose:** Renewal transaction + stabilization animation

### 7. DecayEffect (Enhancement)
**File:** `src/components/ColorSphere/effects/DecayEffect.ts`
**Purpose:** Particle decay logic for expiring items

---

## 📱 Mobile-Specific Fixes

### 1. Wallet Connection Timeout
**Current:** Hidden timeout message
**Fix:** Use `vaul` for bottom sheet

```tsx
import { Drawer } from 'vaul';

<Drawer.Root open={walletSetupTimeout}>
  <Drawer.Content className="glass-panel">
    <div className="p-6">
      <p className="text-orange-400 mb-4">
        Wallet setup is taking longer than expected
      </p>
      <button onClick={logout} className="w-full">
        Sign out and try again
      </button>
    </div>
  </Drawer.Content>
</Drawer.Root>
```

### 2. Particle Performance
**Current:** 8000 particles on all devices
**Fix:** Adaptive particle count

```typescript
const getParticleCount = () => {
  const isMobile = window.innerWidth < 768;
  const isLowEnd = navigator.hardwareConcurrency < 4;

  if (isMobile && isLowEnd) return 2000;
  if (isMobile) return 4000;
  return 8000;
};
```

### 3. Touch Interactions
**Add:** Pinch-to-zoom on particle canvas (inspection mode)
**Add:** Swipe between ciphers in MyPhrases

---

## 🎯 Revised Implementation Phases

### **PHASE 1: Core Flow ✅ COMPLETE**

**Completion Date:** November 21, 2025

**Deliverables:**
1. ✅ **Global Canvas System** - COMPLETE
   - ✅ Created `ParticleContext` (`src/contexts/ParticleContext.tsx`)
   - ✅ Created `PersistentCanvas` component (`src/components/Canvas/PersistentCanvas.tsx`)
   - ✅ Moved canvas to App root (never unmounts)
   - ✅ Refactored GlobalLayout to use ParticleContext
   - ✅ Tested smooth morphing between all routes

2. ✅ **The Foundry Page** - COMPLETE
   - ✅ Created `/foundry` route and page component (`src/pages/Foundry.tsx`)
   - ✅ Built CipherStyleOrb component (`src/components/Cipher/CipherStyleOrb.tsx`)
   - ✅ Implemented try-on experience with `particles.applyCipherStyle()`
   - ✅ Added auth checks (wallet + Soulbound requirement)
   - ✅ Added contract status checks with deployment warnings
   - ✅ Live style switching fully functional

3. ⚠️ **Deploy CipherNFT Contract** - DEFERRED
   - ❌ Deploy to Base Sepolia (not yet deployed)
   - ✅ Contract integration code ready in Foundry page
   - ✅ Mint options UI implemented (awaiting contract deployment)
   - **Note:** Contract deployment moved to deployment phase

4. ✅ **Side Panel System** - COMPLETE
   - ✅ Created CipherDetailPanel component (`src/components/Cipher/CipherDetailPanel.tsx`)
   - ✅ Right-sliding panel with glass styling
   - ✅ Implemented in MyPhrases with click handlers
   - ✅ Displays 3D preview, metadata, status badges
   - ✅ Custom action slots (renewal buttons, mint options)

5. ✅ **Duration Selector Upgrade** - COMPLETE
   - ✅ Created GlassButtonGroup component (`src/components/UI/GlassButtonGroup.tsx`)
   - ✅ Replaced native `<select>` in MintLab
   - ✅ Added discount badges (10%, 20%, 50%)
   - ✅ Simplified to 4 options: 1y, 2y, 5y, 10y
   - ✅ Added clear button (X icon) to search input

**Bonus Deliverables:**
- ✅ Fixed menu navigation with React Router `<Link>` components
- ✅ Added The Foundry link to menu overlay
- ✅ Made MyPhrases cards interactive with click handlers
- ✅ Updated GlobalLayout to use proper SPA navigation

**Success Criteria:**
- ✅ Canvas never reloads between pages (confirmed)
- ✅ Clicking cipher style in Foundry instantly updates particles (working)
- ✅ Side panel doesn't block particle view (verified)
- ⚠️ Users can mint CipherNFTs (pending contract deployment)

**Files Created:**
- `src/contexts/ParticleContext.tsx` (142 lines)
- `src/components/Canvas/PersistentCanvas.tsx` (58 lines)
- `src/components/UI/GlassButtonGroup.tsx` (94 lines)
- `src/pages/Foundry.tsx` (274 lines)
- `src/components/Cipher/CipherStyleOrb.tsx` (106 lines)
- `src/components/Cipher/CipherDetailPanel.tsx` (198 lines)

**Files Modified:**
- `src/App.tsx` (added ParticleProvider, PersistentCanvas, /foundry route)
- `src/components/Layout/GlobalLayout.tsx` (refactored to use ParticleContext)
- `src/pages/MintLab.tsx` (added GlassButtonGroup, clear button)
- `src/pages/MyPhrases.tsx` (added click handlers, CipherDetailPanel)

**Total Impact:**
- 872 lines added
- 87 lines refactored
- Zero breaking changes (backward compatible via Outlet context)

---

### **PHASE 2: Visual Storytelling (Week 2) - IN PROGRESS**

**Status:** Ready to start
**Priority:** HIGH

**Deliverables:**
1. ⏳ **Visual Decay System** - NEXT
   - [ ] Add decay props to ThreeCanvas component (`decay`, `glitch`, `flicker`)
   - [ ] Implement glitch effect (random position jumps when expiry < 7 days)
   - [ ] Implement drift effect (increased particle spacing when expiry < 3 days)
   - [ ] Implement flicker effect (opacity oscillation when expiry < 1 day)
   - [ ] Add decay state management to ParticleContext
   - [ ] Apply decay to MyPhrases expiring cards
   - [ ] Test performance on mobile devices

2. ⏳ **Renewal Flow** - PENDING
   - [ ] Create RenewalPanel component
   - [ ] Add renewal transaction flow using PhraseRegistry
   - [ ] Implement stabilization animation (particles snap back to formation)
   - [ ] Add glow pulse effect on renewal success
   - [ ] Show renewal pricing and duration extension
   - [ ] Integrate with MyPhrases CipherDetailPanel

3. ⏳ **Particle Animations** - PENDING
   - [ ] Burst effect on successful phrase mint
   - [ ] Stabilization effect on successful renewal
   - [ ] Scatter effect when cipher expires (MyPhrases only)
   - [ ] Smooth shader transition for cipher style switching

4. ✅ **Search Enhancements** - PARTIAL
   - ✅ Clear button (X icon) - DONE in Phase 1
   - [ ] Search icon triggers availability check animation
   - [ ] Loading states with particle-based spinners
   - [ ] Real-time typing animation feedback

**Success Criteria:**
- [ ] Expiring items show visible decay progression
- [ ] Renewal shows satisfying stabilization animation
- [ ] All state changes have particle feedback
- [ ] Mobile performance remains 30+ FPS with decay effects

**Technical Notes:**
- Decay effects should be additive to existing particle behavior
- Performance-critical: use requestAnimationFrame for smooth animations
- Mobile: consider reducing decay complexity on low-end devices

---

### **PHASE 3: Polish & Optimization (Week 3) - PENDING**

**Status:** Not started
**Priority:** MEDIUM

**Deliverables:**
1. ⏳ **Mobile Optimization**
   - [ ] Adaptive particle count based on device capability
   - [ ] Bottom sheet for wallet timeout (replace hidden message)
   - [ ] Touch gestures (pinch-to-zoom, swipe between ciphers)
   - [ ] Test on real iOS and Android devices

2. ⏳ **Loading States**
   - [ ] Replace Loader2 with particle-based spinners
   - [ ] Add skeleton cards for ThreeCanvas initialization
   - [ ] Progress indicators for multi-step flows (commit-reveal)
   - [ ] Smooth transitions between loading and loaded states

3. ⏳ **Accessibility**
   - [ ] Aria labels on all glass components
   - [ ] Keyboard navigation for Foundry (Tab, Enter, Arrow keys)
   - [ ] Screen reader support for particle states
   - [ ] Focus visible states matching V3.3 aesthetic
   - [ ] Run full WCAG AA audit

4. ⏳ **Error Boundaries**
   - [ ] WebGL failure fallback UI
   - [ ] Graceful degradation for unsupported browsers
   - [ ] User-friendly error messages
   - [ ] Retry mechanisms for failed transactions

**Success Criteria:**
- [ ] 30+ FPS on mobile devices with 2000-4000 particles
- [ ] WCAG AA compliant
- [ ] No jarring errors on WebGL failure
- [ ] Full keyboard navigation support

---

### **PHASE 4: Artist Tools (Week 4) - PENDING**

**Status:** Not started
**Priority:** LOW

**Deliverables:**
1. ⏳ **Admin Cipher Creation**
   - [ ] Form to create new cipher styles
   - [ ] Upload shader code / geometry configs
   - [ ] Set mint fees, royalties, supply limits
   - [ ] Preview cipher before deploying
   - [ ] Integration with CipherRegistry contract

2. ⏳ **Cipher Analytics**
   - [ ] Dashboard showing mints per cipher
   - [ ] Revenue tracking (mint fees + royalties)
   - [ ] Popular styles leaderboard
   - [ ] Artist earnings overview

3. ⏳ **Advanced Features**
   - [ ] Bulk renewal for multiple phrases
   - [ ] Export library as JSON
   - [ ] Share visualization links (social media)
   - [ ] Download particle animation as video/GIF

**Success Criteria:**
- [ ] Artists can create ciphers without writing code
- [ ] Analytics provide actionable insights
- [ ] Users can share their ciphers easily

---

## 📐 Design Specifications

### Glass Panel Variants

```css
/* Standard Panel */
.glass-panel {
  background: rgba(10, 10, 10, 0.6);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
}

/* Side Panel (for details) */
.glass-panel-side {
  background: rgba(10, 10, 10, 0.8);
  backdrop-filter: blur(16px);
  border-left: 1px solid rgba(255, 255, 255, 0.2);
}

/* Floating Orb (for Foundry) */
.glass-orb {
  background: rgba(10, 10, 10, 0.5);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 24px;
}
```

### Button Variants

```css
/* Primary Action (Mint, Renew) */
.btn-primary {
  background: white;
  color: black;
  border-radius: 9999px;
  font-weight: bold;
  transition: transform 0.2s;
}
.btn-primary:hover {
  transform: scale(1.05);
}

/* Secondary Action (View, Cancel) */
.btn-secondary {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  border-radius: 9999px;
}
.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.1);
}

/* Segmented Control (Duration) */
.btn-segment {
  padding: 0.5rem 1rem;
  border-radius: 9999px;
  transition: all 0.2s;
}
.btn-segment.active {
  background: white;
  color: black;
}
.btn-segment:not(.active):hover {
  background: rgba(255, 255, 255, 0.1);
}
```

### Typography Scale

```css
/* Hero */
.text-hero {
  font-size: clamp(3rem, 8vw, 6rem);
  font-weight: 700;
  line-height: 1.1;
}

/* Section Title */
.text-section {
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 600;
}

/* Mono Label */
.text-mono-label {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.625rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

/* Body */
.text-body {
  font-size: 1rem;
  line-height: 1.5;
}
```

---

## 🚨 Implementation Constraints (Non-Negotiable)

1. ✅ **Global Canvas:** ThreeCanvas MUST be at App root, not in page components
2. ✅ **No Native Inputs:** All form elements must use V3.3 glass styling
3. ✅ **No Center Modals:** Use side panels (Sheet component) exclusively
4. ✅ **Try-On First:** Foundry must allow style preview before minting
5. ✅ **Visual Decay:** Expiring items MUST show particle decay effects
6. ✅ **Smooth Morphing:** Particle transitions between pages must be seamless

---

## 📊 Success Metrics

### Performance Targets
- ✅ 60 FPS on desktop (particle rendering)
- ✅ 30+ FPS on mobile
- ✅ < 500ms canvas initialization
- ✅ < 2s page transitions (with morphing)

### UX Targets
- ✅ Zero center modals (all side panels)
- ✅ Zero native inputs (all custom glass components)
- ✅ 100% particle state feedback (every action has visual response)

### Accessibility Targets
- ✅ WCAG AA compliance
- ✅ Full keyboard navigation
- ✅ Screen reader compatible

---

## 🛠️ Developer Handoff Checklist

### Before Starting Phase 1:
- [ ] Review this entire document with design team
- [ ] Confirm CipherNFT deployment timeline
- [ ] Set up ParticleContext architecture
- [ ] Install `vaul` for mobile sheets
- [ ] Create component stubs for new files

### During Development:
- [ ] Daily: Test canvas morphing between all routes
- [ ] Weekly: Mobile device testing (real devices, not simulators)
- [ ] Weekly: Design review of glass components

### Before Each Phase Completion:
- [ ] Run full accessibility audit
- [ ] Performance profiling (FPS, bundle size)
- [ ] Cross-browser testing (Chrome, Safari, Firefox)
- [ ] Mobile testing (iOS Safari, Android Chrome)

---

## 📞 Communication Protocol

**For Technical Questions:**
- Reference this document first
- If unclear, create GitHub issue with "SPEC-CLARIFICATION" label

**For Design Questions:**
- Tag @design in issue
- Attach screenshot/video of current implementation
- Ask specific question (not "does this look right?")

**For Blockers:**
- Identify root cause
- Propose 2-3 solutions with trade-offs
- Request design/tech lead input

---

**Document Status:** PHASE 1 COMPLETE ✅
**Next Review:** End of Phase 2 (Week 2)
**Version History:**
- v1.1 (Nov 21, 2025) - Phase 1 complete, Phase 2 in progress
- v1.0 (Nov 20, 2025) - Initial unified plan

**Phase Progress:**
- ✅ Phase 1: Core Flow (100% complete)
- ⏳ Phase 2: Visual Storytelling (0% complete - ready to start)
- ⏳ Phase 3: Polish & Optimization (0% complete)
- ⏳ Phase 4: Artist Tools (0% complete)

