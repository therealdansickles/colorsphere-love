import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Loader2, CheckCircle2 } from 'lucide-react';
import { useAccount } from 'wagmi';
import { useSoulboundMintFlow } from '@/hooks/useSoulboundColorsphere';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { useToast } from '@/hooks/use-toast';
import type { VisualizationSettings, VisualizationMode } from '@/components/ColorSphere/types';

const defaultSettings: VisualizationSettings = {
  sphere: {
    rotationSpeed: 0.5,
    innerGlow: 0.3,
    spacing: 0.8,
    ambientLight: 0.5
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

export default function SoulboundMint() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address } = useAccount();
  const { ready: privyReady, authenticated } = useSafePrivy();
  const [visualMode, setVisualMode] = useState<VisualizationMode>('sphere');
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const {
    hasSoulbound,
    isCheckingOwnership,
    mint,
    isMinting,
    isConfirming,
    isSuccess,
  } = useSoulboundMintFlow();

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

  // Show success toast and redirect when mint succeeds
  useEffect(() => {
    if (isSuccess) {
      toast({
        title: 'Soulbound Colorsphere Minted!',
        description: 'Your identity token is now yours forever.',
      });
      setTimeout(() => {
        navigate('/mint');
      }, 2000);
    }
  }, [isSuccess, toast, navigate]);

  const handleMint = async () => {
    await mint();
  };

  // If user already has soulbound, redirect to mint lab
  useEffect(() => {
    if (hasSoulbound && !isCheckingOwnership) {
      navigate('/mint');
    }
  }, [hasSoulbound, isCheckingOwnership, navigate]);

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
          text={address || 'Connect'}
          mode={visualMode}
          settings={defaultSettings}
          layerOpacities={layerOpacities}
          onLayerOpacitiesInit={setLayerOpacities}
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

        {/* Wallet Status */}
        {address && (
          <div className="font-mono text-xs px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <span className="text-green-400">●</span> {address.slice(0, 4)}...{address.slice(-4)}
          </div>
        )}
      </header>

      {/* Main Content - Glass Card Overlay */}
      <main className="relative z-10 h-full flex flex-col items-center justify-center px-6">

        {/* Identity Card */}
        <div className="glass-panel p-8 rounded-3xl text-center space-y-6 max-w-lg w-full slide-up">
          <div className="space-y-2">
            <div className="text-[10px] font-mono text-blue-400 uppercase tracking-widest">
              Step 1: The Foundation
            </div>
            <h3 className="text-3xl font-bold">Soulbound Colorsphere</h3>
            <p className="text-gray-400 text-xs max-w-xs mx-auto leading-relaxed">
              This visualization is derived from your wallet signature.
              It serves as the permanent "Key" to mint future Artist Cyphers.
            </p>
          </div>

          <div className="flex justify-center">
            {!privyReady ? (
              <div className="text-sm text-gray-500">Loading...</div>
            ) : !authenticated ? (
              <PrivyAuthButton />
            ) : isCheckingOwnership ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                Checking ownership...
              </div>
            ) : isSuccess ? (
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 text-green-400 mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-medium">Minted Successfully!</span>
                </div>
                <p className="text-xs text-gray-500">
                  Redirecting to Marketplace...
                </p>
              </div>
            ) : (
              <button
                onClick={handleMint}
                disabled={isMinting || isConfirming}
                className="group relative px-8 py-4 bg-white text-black font-bold rounded-full overflow-hidden hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {isMinting || isConfirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isMinting ? 'Confirm in Wallet...' : 'Minting...'}
                    </>
                  ) : (
                    <>
                      Mint Forever Identity <Lock className="w-4 h-4" />
                    </>
                  )}
                </span>
                <div className="absolute inset-0 bg-blue-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
              </button>
            )}
          </div>
        </div>

        {/* Visualization Toggles */}
        <div className="flex justify-center gap-2 mt-6">
          <button
            onClick={() => setVisualMode('sphere')}
            className={`p-3 rounded-full border transition-all ${
              visualMode === 'sphere'
                ? 'bg-white text-black border-white'
                : 'bg-black/40 text-white border-white/20 hover:border-white'
            }`}
            title="Sphere View"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </button>
          <button
            onClick={() => setVisualMode('token')}
            className={`p-3 rounded-full border transition-all ${
              visualMode === 'token'
                ? 'bg-white text-black border-white'
                : 'bg-black/40 text-white border-white/20 hover:border-white'
            }`}
            title="Token View"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="4" />
            </svg>
          </button>
          <button
            onClick={() => setVisualMode('mandala')}
            className={`p-3 rounded-full border transition-all ${
              visualMode === 'mandala'
                ? 'bg-white text-black border-white'
                : 'bg-black/40 text-white border-white/20 hover:border-white'
            }`}
            title="Mandala View"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
            </svg>
          </button>
        </div>
      </main>
    </div>
  );
}
