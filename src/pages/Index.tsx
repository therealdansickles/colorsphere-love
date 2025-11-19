import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { useAccount } from 'wagmi';
import type { VisualizationSettings } from '@/components/ColorSphere/types';

const defaultSettings: VisualizationSettings = {
  sphere: {
    rotationSpeed: 0.3,
    innerGlow: 0.4,
    spacing: 0.8,
    ambientLight: 0.6
  },
  token: {
    rotationSpeed: 1.0,
    tokenThickness: 0.15,
    metalness: 0.5,
    glowIntensity: 0.2,
    ambientLight: 0.8
  },
  mandala: {
    layerSpacing: 0.9,
    outlineMode: false,
    petalScale: 1.8,
    metalness: 0.3,
    roughness: 0.8,
    ambientLight: 0.8
  }
};

export default function Index() {
  const navigate = useNavigate();
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { address } = useAccount();
  const { hasSoulbound, isLoading: isCheckingSoulbound } = useHasSoulbound();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Track mouse for parallax effect
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX - window.innerWidth / 2) * 0.0005,
        y: (e.clientY - window.innerHeight / 2) * 0.0005
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Handle CTA click based on auth state
  const handleCTA = () => {
    if (!authenticated) {
      // PrivyAuthButton handles this
      return;
    }
    if (!hasSoulbound) {
      navigate('/soulbound');
    } else {
      navigate('/mint');
    }
  };

  // Generate text for sphere based on wallet
  const sphereText = address
    ? `${address.slice(0, 10)}`
    : 'Colorsphere';

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#050505]">

      {/* Full-screen 3D Background */}
      <div
        className="absolute inset-0 opacity-80"
        style={{
          transform: `translate(${mousePos.x * 20}px, ${mousePos.y * 20}px)`
        }}
      >
        <ThreeCanvas
          text={sphereText}
          mode="sphere"
          settings={defaultSettings}
          layerOpacities={[]}
          onLayerOpacitiesInit={() => {}}
        />
      </div>

      {/* Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border border-white/30 rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          </div>
          <h1 className="text-lg font-bold tracking-widest uppercase">
            Colorsphere<span className="text-gray-500">.xyz</span>
          </h1>
        </div>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-8 text-sm text-gray-400">
          <a href="/explore" className="hover:text-white transition-colors">Explore</a>
          <a href="/mint" className="hover:text-white transition-colors">Mint</a>
          <a href="/my-phrases" className="hover:text-white transition-colors">My Ciphers</a>
        </nav>

        {/* Wallet Status */}
        {authenticated && address ? (
          <div className="font-mono text-xs px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <span className="text-[#60A5FA]">●</span> {address.slice(0, 6)}...{address.slice(-4)}
          </div>
        ) : (
          <div className="w-32" />
        )}
      </header>

      {/* Main Content - Centered */}
      <main className="relative z-10 h-full flex flex-col items-center justify-center px-6">
        <div className="text-center max-w-2xl space-y-8 slide-up">

          {/* Hero Text */}
          <div className="space-y-4">
            <h2 className="text-5xl md:text-7xl font-light tracking-tighter">
              Mint Your <br/>
              <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#60A5FA] via-[#C084FC] to-white">
                Reality
              </span>
            </h2>
            <p className="text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
              Your Soulbound Identity is the key.<br />
              Lease words. Mint Artist Cyphers.<br />
              Build your eternal library.
            </p>
          </div>

          {/* CTA */}
          <div className="pt-4">
            {!privyReady ? (
              <div className="text-sm text-gray-500">Loading...</div>
            ) : !authenticated ? (
              <PrivyAuthButton />
            ) : isCheckingSoulbound ? (
              <div className="text-sm text-gray-500">Checking identity...</div>
            ) : (
              <button
                onClick={handleCTA}
                className="group relative px-8 py-4 bg-white text-black font-bold rounded-full overflow-hidden transition-all hover:scale-105 glow-gradient hover-glow"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {hasSoulbound ? 'Enter Marketplace' : 'Mint Your Identity'}
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-[#60A5FA] to-[#C084FC] transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Stats/Info */}
      <footer className="absolute bottom-0 left-0 right-0 p-6 flex justify-between items-center z-20 text-[10px] font-mono text-gray-600">
        <div className="flex gap-6">
          <span>SOULBOUND IDENTITY</span>
          <span>ENS-STYLE LEASING</span>
          <span>ARTIST CYPHERS</span>
        </div>
        <div className="hidden md:block">
          BASE NETWORK
        </div>
      </footer>
    </div>
  );
}
