import { Outlet, useLocation, Link } from 'react-router-dom';
import { useState, useCallback } from 'react';
import { Globe, Disc, Aperture, Menu, Wallet } from 'lucide-react';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { useAccount } from 'wagmi';
import { usePrivy } from '@privy-io/react-auth';
import { useParticles } from '@/contexts/ParticleContext';
import { useToast } from '@/hooks/use-toast';
import { VisualizationMode } from '@/components/ColorSphere/types';

// Mode display names
const MODE_NAMES: Record<VisualizationMode, string> = {
  sphere: 'Sphere',
  token: 'Token',
  mandala: 'Mandala'
};

const GlobalLayout = () => {
  const location = useLocation();
  const isInteractivePage = ['/', '/colorlab', '/smoke', '/foundry'].includes(location.pathname);
  const [showMenu, setShowMenu] = useState(false);
  const { toast } = useToast();

  // Use global particle context
  const particles = useParticles();

  // Web3 state
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { address } = useAccount();
  const { logout } = usePrivy();

  // Handle mode change with feedback
  const handleModeChange = useCallback((mode: VisualizationMode) => {
    if (particles.mode === mode) return; // Already active
    particles.setMode(mode);
    toast({
      title: `${MODE_NAMES[mode]} Mode`,
      description: `Visualization switched to ${MODE_NAMES[mode].toLowerCase()}`,
      duration: 1500,
    });
  }, [particles, toast]);

  return (
    <div className="relative w-full min-h-screen overflow-hidden text-white selection:bg-white/20">

      {/* NOTE: Global background (PersistentCanvas) is now at App root level */}

      {/* 1. GLOBAL NAVIGATION (Floating Glass) */}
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
               <button
                 onClick={() => handleModeChange('sphere')}
                 className={`mode-btn ${particles.mode === 'sphere' ? 'active' : ''}`}
                 title="Sphere Mode"
               >
                 <Globe className="w-4 h-4"/>
               </button>
               <button
                 onClick={() => handleModeChange('token')}
                 className={`mode-btn ${particles.mode === 'token' ? 'active' : ''}`}
                 title="Token Mode"
               >
                 <Disc className="w-4 h-4"/>
               </button>
               <button
                 onClick={() => handleModeChange('mandala')}
                 className={`mode-btn ${particles.mode === 'mandala' ? 'active' : ''}`}
                 title="Mandala Mode"
               >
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
            <Link to="/" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Home</Link>
            <Link to="/soulbound" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Mint Identity</Link>
            <Link to="/colorlab" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Color Lab</Link>
            <Link to="/my-phrases" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>My Library</Link>
            <Link to="/foundry" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>The Foundry</Link>
            <Link to="/explore" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Explore</Link>
            <Link to="/smoke" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Smoke Test</Link>
          </nav>
        </div>
      )}

      {/* 2. PAGE CONTENT */}
      <main className="relative z-10 w-full min-h-screen pt-24 px-6">
        <Outlet context={{
          setText: particles.setText,
          setMode: particles.setMode,
          setRotationSpeed: particles.setRotationSpeed
        }} />
      </main>

    </div>
  );
};

export default GlobalLayout;
