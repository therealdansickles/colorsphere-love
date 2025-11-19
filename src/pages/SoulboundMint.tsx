import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Lock, Loader2, CheckCircle2 } from 'lucide-react';
import { useAccount } from 'wagmi';
import { useSoulboundMintFlow } from '@/hooks/useSoulboundColorsphere';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { MainNav } from '@/components/Navigation/MainNav';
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

  const {
    hasSoulbound,
    isCheckingOwnership,
    mint,
    isMinting,
    isConfirming,
    isSuccess,
  } = useSoulboundMintFlow();

  // Show success toast and redirect when mint succeeds
  useEffect(() => {
    if (isSuccess) {
      toast({
        title: 'Soulbound Colorsphere Minted!',
        description: 'Your identity token is now yours forever.',
      });
      // Redirect to MintLab after short delay
      setTimeout(() => {
        navigate('/mint');
      }, 2000);
    }
  }, [isSuccess, toast, navigate]);

  // Generate wallet-derived text for visualization
  const walletText = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : 'Connect Wallet';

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
    <>
      <MainNav variant="dark" />

      <main className="min-h-screen relative dark pt-16">
        <div className="container mx-auto px-4 py-12 relative z-10">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-[10px] font-mono text-blue-400 uppercase tracking-widest mb-2">
              Step 1: The Foundation
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-3">
              Mint Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-white">Soulbound</span> Identity
            </h1>
            <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
              Your Soulbound Colorsphere is derived from your wallet address.
              It serves as the permanent "Key" to mint future Tradeable Colorspheres and Artist Cyphers.
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid lg:grid-cols-2 gap-12 max-w-7xl mx-auto">

            {/* Left: 3D Preview */}
            <div className="relative aspect-square glass-panel-subtle rounded-2xl overflow-hidden">
              <ThreeCanvas
                text={address || 'Connect'}
                mode={visualMode}
                settings={defaultSettings}
                layerOpacities={layerOpacities}
                onLayerOpacitiesInit={setLayerOpacities}
              />

              {/* Visualization Mode Toggles */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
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
            </div>

            {/* Right: Mint Panel */}
            <div className="space-y-8">
              <div className="space-y-6 glass-panel-subtle p-8 rounded-2xl backdrop-blur-xl">

                {/* Wallet Address Display */}
                {address && (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Your Wallet Signature
                    </div>
                    <div className="font-mono text-sm text-white">
                      {walletText}
                    </div>
                  </div>
                )}

                {/* Info Card */}
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-blue-400 mt-0.5" />
                    <div>
                      <p className="font-medium text-sm mb-1">Soulbound = Forever Yours</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        This token cannot be transferred or sold. It's your permanent identity
                        on Colorsphere that unlocks all future minting capabilities.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                {!privyReady ? (
                  <div className="w-full py-4 text-center text-sm text-muted-foreground">
                    Loading wallet connection...
                  </div>
                ) : !authenticated ? (
                  <div className="space-y-3">
                    <PrivyAuthButton />
                    <p className="text-sm text-center text-muted-foreground">
                      Connect your wallet to mint your identity
                    </p>
                  </div>
                ) : isCheckingOwnership ? (
                  <div className="w-full py-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking ownership...
                  </div>
                ) : isSuccess ? (
                  <div className="w-full py-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-green-400 mb-2">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="font-medium">Minted Successfully!</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Redirecting to Colorsphere Marketplace...
                    </p>
                  </div>
                ) : (
                  <Button
                    onClick={handleMint}
                    disabled={isMinting || isConfirming}
                    className="w-full h-14 text-base font-bold"
                    size="lg"
                  >
                    {isMinting || isConfirming ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {isMinting ? 'Confirm in Wallet...' : 'Minting...'}
                      </>
                    ) : (
                      <>
                        Mint Forever Identity
                        <Lock className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                )}

                {/* Stats */}
                <div className="flex justify-center gap-6 text-[10px] font-mono text-gray-500 pt-4 border-t border-white/10">
                  <span>COST: <span className="text-white">FREE</span></span>
                  <span>DURATION: <span className="text-blue-400">FOREVER</span></span>
                  <span>LIMIT: <span className="text-white">1 PER WALLET</span></span>
                </div>
              </div>

              <div className="text-center">
                <a href="/" className="text-sm gradient-canonical-text hover:opacity-80 transition-opacity">
                  Back to Home
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
