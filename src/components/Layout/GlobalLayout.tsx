import { Outlet, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { VisualizationMode, VisualizationSettings } from '@/components/ColorSphere/types';
import { Globe, Disc, Aperture, Menu, Wallet } from 'lucide-react';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { useAccount } from 'wagmi';
import { usePrivy } from '@privy-io/react-auth';

const GlobalLayout = () => {
  const location = useLocation();
  const isInteractivePage = ['/', '/colorlab', '/smoke'].includes(location.pathname);

  // Global Visual State
  const [text, setText] = useState('Colorsphere');
  const [mode, setMode] = useState<VisualizationMode>('sphere');
  const [rotationSpeed, setRotationSpeed] = useState(1.0);
  const [showMenu, setShowMenu] = useState(false);

  // Web3 state
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { address } = useAccount();
  const { logout } = usePrivy();

  // Reset to defaults when navigating to non-interactive pages
  useEffect(() => {
    if (!isInteractivePage) {
      setRotationSpeed(0.2); // Slow, ambient drift
      setText('Colorsphere'); // Reset morph target
    } else {
      setRotationSpeed(1.0); // Active state
    }
  }, [isInteractivePage]);

  // Map settings for the engine
  const currentSettings: VisualizationSettings = {
    sphere: { rotationSpeed, innerGlow: 0.3, spacing: 0.8, ambientLight: 0.5 },
    token: { rotationSpeed, tokenThickness: 0.15, metalness: 0.5, glowIntensity: 0.2, ambientLight: 0.8 },
    mandala: { layerSpacing: 0.9, outlineMode: false, petalScale: 1.8, metalness: 0.3, roughness: 0.8, ambientLight: 0.8 }
  };

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-[#050505] text-white selection:bg-white/20">

      {/* 1. GLOBAL BACKGROUND (Persistent) */}
      <div className={`fixed inset-0 z-0 transition-opacity duration-1000 ${isInteractivePage ? 'opacity-100' : 'opacity-40'}`}>
        <ThreeCanvas
          text={text}
          mode={mode}
          settings={currentSettings}
          layerOpacities={[]}
          onLayerOpacitiesInit={() => {}}
        />
      </div>

      {/* 2. GLOBAL NAVIGATION (Floating Glass) */}
      <div className="fixed top-0 left-0 w-full z-50 p-6 flex justify-between items-start pointer-events-none">

        {/* BRANDING */}
        <a href="/" className="pointer-events-auto glass-panel px-4 py-2 flex items-center gap-3 hover:bg-white/10 transition-colors">
          <div className="w-3 h-3 bg-white rounded-full animate-pulse shadow-[0_0_10px_white]" />
          <div>
            <h1 className="font-bold tracking-widest uppercase text-xs">Colorsphere</h1>
            <div className="text-[8px] font-mono text-blue-400 uppercase tracking-wider">V3.3 STABLE</div>
          </div>
        </a>

        {/* RIGHT DOCK (Wallet + Menu) */}
        <div className="pointer-events-auto flex gap-2">
          {/* Controls ONLY appear on interactive pages */}
          {isInteractivePage && (
             <div className="glass-panel flex gap-2 p-2 mr-4">
               <button onClick={() => setMode('sphere')} className={`mode-btn ${mode === 'sphere' ? 'active' : ''}`} title="Sphere Mode">
                 <Globe className="w-4 h-4"/>
               </button>
               <button onClick={() => setMode('token')} className={`mode-btn ${mode === 'token' ? 'active' : ''}`} title="Token Mode">
                 <Disc className="w-4 h-4"/>
               </button>
               <button onClick={() => setMode('mandala')} className={`mode-btn ${mode === 'mandala' ? 'active' : ''}`} title="Mandala Mode">
                 <Aperture className="w-4 h-4"/>
               </button>
             </div>
          )}

          {/* Wallet Connection */}
          {!privyReady ? (
            <div className="glass-panel px-4 py-2 text-xs font-mono text-white/50">Loading...</div>
          ) : !authenticated ? (
            <div className="hidden">
              <PrivyAuthButton />
            </div>
          ) : address ? (
            <button
              onClick={logout}
              className="glass-panel px-4 py-2 flex items-center gap-2 hover:bg-white hover:text-black transition-colors"
            >
              <Wallet className="w-4 h-4" />
              <span className="text-xs font-mono font-bold">{address.slice(0, 4)}...{address.slice(-4)}</span>
            </button>
          ) : null}

          {/* Menu Toggle */}
          <button
            onClick={() => setShowMenu(!showMenu)}
            className={`glass-panel p-2 transition-colors ${showMenu ? 'bg-white text-black' : 'hover:bg-white hover:text-black'}`}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 3. MENU OVERLAY */}
      {showMenu && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowMenu(false)}>
          <nav className="glass-panel p-8 space-y-4" onClick={(e) => e.stopPropagation()}>
            <a href="/" className="block text-lg font-mono hover:text-blue-400 transition-colors">Home</a>
            <a href="/soulbound" className="block text-lg font-mono hover:text-blue-400 transition-colors">Mint Identity</a>
            <a href="/colorlab" className="block text-lg font-mono hover:text-blue-400 transition-colors">Color Lab</a>
            <a href="/my-phrases" className="block text-lg font-mono hover:text-blue-400 transition-colors">My Library</a>
            <a href="/explore" className="block text-lg font-mono hover:text-blue-400 transition-colors">Explore</a>
            <a href="/smoke" className="block text-lg font-mono hover:text-blue-400 transition-colors">Smoke Test</a>
          </nav>
        </div>
      )}

      {/* 4. PAGE CONTENT */}
      <main className="relative z-10 w-full min-h-screen pt-24 px-6">
        <Outlet context={{ setText, setMode, setRotationSpeed }} />
      </main>

    </div>
  );
};

export default GlobalLayout;
