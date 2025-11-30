import { Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Wallet } from 'lucide-react';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { useAccount } from 'wagmi';
import { usePrivy } from '@privy-io/react-auth';
import { useParticles } from '@/contexts/ParticleContext';
import PageTransition from './PageTransition';

const GlobalLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);

  // Keyboard shortcuts
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Don't trigger shortcuts when typing in inputs
    const target = e.target as HTMLElement;
    const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

    // Esc - Close menu (works even when typing)
    if (e.key === 'Escape') {
      if (showMenu) {
        setShowMenu(false);
        e.preventDefault();
      }
      return;
    }

    // Don't process other shortcuts while typing
    if (isTyping) return;

    // / - Focus search (go to MintLab if not there)
    if (e.key === '/') {
      e.preventDefault();
      if (location.pathname !== '/colorlab') {
        navigate('/colorlab');
        // Focus will happen after navigation via autoFocus or timeout
        setTimeout(() => {
          const input = document.querySelector('input[type="text"]') as HTMLInputElement;
          input?.focus();
        }, 100);
      } else {
        const input = document.querySelector('input[type="text"]') as HTMLInputElement;
        input?.focus();
      }
      return;
    }

    // M - Toggle menu
    if (e.key === 'm' || e.key === 'M') {
      setShowMenu(prev => !prev);
      e.preventDefault();
      return;
    }
  }, [showMenu, location.pathname, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Use global particle context
  const particles = useParticles();

  // Web3 state
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { address } = useAccount();
  const { logout } = usePrivy();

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
