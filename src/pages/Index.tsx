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
            Colorsphere<span className="text-gray-500">.io</span>
          </h1>
        </div>

        {/* Wallet Connect / Status */}
        {!privyReady ? (
          <div className="w-32" />
        ) : !authenticated ? (
          <button
            onClick={() => {
              const btn = document.querySelector('[data-privy-button]') as HTMLButtonElement;
              btn?.click();
            }}
            className="font-mono text-xs border border-white/20 hover:bg-white hover:text-black transition-colors px-6 py-2 rounded-full uppercase tracking-wide"
          >
            [ Connect Wallet ]
          </button>
        ) : address ? (
          <div className="font-mono text-xs px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <span className="text-green-400">●</span> {address.slice(0, 4)}...{address.slice(-4)}
          </div>
        ) : (
          <div className="w-32" />
        )}

        {/* Hidden Privy button for programmatic click */}
        <div className="hidden">
          <PrivyAuthButton />
        </div>
      </header>

      {/* Main Content - Centered over sphere */}
      <main className="relative z-10 h-full flex flex-col items-center justify-center px-6">
        <div className="text-center max-w-2xl space-y-6 slide-up">

          {/* Hero Text - overlaid on sphere */}
          <h2 className="text-5xl md:text-7xl font-light tracking-tighter">
            Mint Your <br/>
            <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-white">
              Reality
            </span>
          </h2>
          <p className="text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
            Your Soulbound Identity is the key.<br />
            Lease words. Mint Artist Cyphers.<br />
            Build your eternal library.
          </p>
        </div>
      </main>
    </div>
  );
}
