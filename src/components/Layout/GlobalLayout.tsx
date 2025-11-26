import { Outlet, useLocation, Link } from 'react-router-dom';
import { useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Disc, Aperture, Menu, Wallet } from 'lucide-react';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { useAccount } from 'wagmi';
import { usePrivy } from '@privy-io/react-auth';
import { useParticles } from '@/contexts/ParticleContext';
import { useToast } from '@/hooks/use-toast';
import { VisualizationMode } from '@/components/ColorSphere/types';
import PageTransition, { fadeVariants, fadeTransition } from './PageTransition';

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
      <div className="fixed top-0 left-0 w-full z-50 p-4 sm:p-6 flex justify-between items-start pointer-events-none">

        {/* BRANDING */}
        <a href="/" className="pointer-events-auto glass-panel px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3 hover:bg-white/10 transition-colors">
          <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 bg-white rounded-full animate-pulse shadow-[0_0_10px_white]" />
          <div>
            <h1 className="font-bold tracking-widest uppercase text-[10px] sm:text-xs">Colorsphere</h1>
            <div className="text-[7px] sm:text-[8px] font-mono text-blue-400 uppercase tracking-wider hidden sm:block">V3.3 STABLE</div>
          </div>
        </a>

        {/* RIGHT DOCK (Wallet + Menu) */}
        <div className="pointer-events-auto flex gap-1.5 sm:gap-2 items-center">
          {/* Controls ONLY appear on interactive pages - hidden on very small screens */}
          {isInteractivePage && (
             <div className="glass-panel flex gap-1 sm:gap-2 p-1.5 sm:p-2 mr-1 sm:mr-4">
               <button
                 onClick={() => handleModeChange('sphere')}
                 className={`mode-btn ${particles.mode === 'sphere' ? 'active' : ''}`}
                 title="Sphere Mode"
                 aria-label="Sphere visualization mode"
               >
                 <Globe className="w-3.5 sm:w-4 h-3.5 sm:h-4"/>
               </button>
               <button
                 onClick={() => handleModeChange('token')}
                 className={`mode-btn ${particles.mode === 'token' ? 'active' : ''}`}
                 title="Token Mode"
                 aria-label="Token visualization mode"
               >
                 <Disc className="w-3.5 sm:w-4 h-3.5 sm:h-4"/>
               </button>
               <button
                 onClick={() => handleModeChange('mandala')}
                 className={`mode-btn ${particles.mode === 'mandala' ? 'active' : ''}`}
                 title="Mandala Mode"
                 aria-label="Mandala visualization mode"
               >
                 <Aperture className="w-3.5 sm:w-4 h-3.5 sm:h-4"/>
               </button>
             </div>
          )}

          {/* Wallet Connection - show abbreviated on mobile */}
          {!privyReady ? (
            <div className="glass-panel px-2 sm:px-4 py-2 text-[10px] sm:text-xs font-mono text-white/50">...</div>
          ) : !authenticated ? (
            <div className="hidden">
              <PrivyAuthButton />
            </div>
          ) : address ? (
            <button
              onClick={logout}
              className="glass-panel px-2 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2 hover:bg-white hover:text-black transition-colors"
              aria-label="Disconnect wallet"
            >
              <Wallet className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
              <span className="text-[10px] sm:text-xs font-mono font-bold">
                <span className="hidden sm:inline">{address.slice(0, 4)}...{address.slice(-4)}</span>
                <span className="sm:hidden">{address.slice(0, 4)}...</span>
              </span>
            </button>
          ) : null}

          {/* Menu Toggle */}
          <button
            onClick={() => setShowMenu(!showMenu)}
            className={`glass-panel p-2 transition-colors ${showMenu ? 'bg-white text-black' : 'hover:bg-white hover:text-black'}`}
            aria-label="Open menu"
            aria-expanded={showMenu}
          >
            <Menu className="w-4 sm:w-5 h-4 sm:h-5" />
          </button>
        </div>
      </div>

      {/* 3. MENU OVERLAY */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setShowMenu(false)}
          >
            <motion.nav
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="glass-panel p-8 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <Link to="/" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Home</Link>
              <Link to="/soulbound" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Mint Identity</Link>
              <Link to="/colorlab" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Color Lab</Link>
              <Link to="/my-phrases" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>My Library</Link>
              <Link to="/foundry" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>The Foundry</Link>
              <Link to="/explore" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Explore</Link>
              <Link to="/smoke" className="block text-lg font-mono hover:text-blue-400 transition-colors" onClick={() => setShowMenu(false)}>Smoke Test</Link>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. PAGE CONTENT */}
      <main className="relative z-10 w-full min-h-screen pt-20 sm:pt-24 px-4 sm:px-6">
        <AnimatePresence mode="wait">
          <PageTransition key={location.pathname}>
            <Outlet context={{
              setText: particles.setText,
              setMode: particles.setMode,
              setRotationSpeed: particles.setRotationSpeed
            }} />
          </PageTransition>
        </AnimatePresence>
      </main>

    </div>
  );
};

export default GlobalLayout;
