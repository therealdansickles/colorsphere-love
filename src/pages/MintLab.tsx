import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isContractsConfigured, getContractStatus } from '@/lib/contracts/isDeployed';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import RegistrationModal from '@/components/Web3/RegistrationModal';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { useCheckAvailability } from '@/hooks/usePhraseRegistry';
import { hashPhrase } from '@/lib/cipher';
import { formatEther } from 'viem';
import type { VisualizationSettings } from '@/components/ColorSphere/types';
import { MainNav } from '@/components/Navigation/MainNav';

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

export default function MintLab() {
  const [phrase, setPhrase] = useState('Hello');
  const [modalOpen, setModalOpen] = useState(false);
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  const contractsReady = isContractsConfigured();
  const { ready: privyReady, authenticated } = useSafePrivy();

  // Generate phrase ID for contract queries
  const phraseId = useMemo(() => {
    if (!phrase.trim()) return undefined;
    return hashPhrase(phrase.trim()) as `0x${string}`;
  }, [phrase]);

  // Query contract state
  const { data: price, isLoading: isPriceLoading } = useGetPrice(phrase.trim() || undefined);
  const { data: isAvailable, isLoading: isAvailabilityLoading } = useCheckAvailability(phraseId);

  const handleMintClick = () => {
    if (!phrase.trim() || !price) return;
    setModalOpen(true);
  };

  return (
    <>
      <MainNav variant="dark" />
      
      <main className="min-h-screen relative dark pt-16">
        {/* Background gradient handled by global styles */}
        
        <div className="container mx-auto px-4 py-12 relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[0.12em] uppercase gradient-canonical-text mb-3">
            Mint Your Cipher
          </h1>
          <p className="text-muted-foreground text-lg">
            Enter a phrase to mint your unique Colorsphere cipher
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-2 gap-12 max-w-7xl mx-auto">
          {/* Left: 3D Preview */}
          <div className="relative aspect-square glass-panel-subtle rounded-2xl overflow-hidden">
            <ThreeCanvas
              text={phrase || 'Hello'}
              mode="sphere"
              settings={defaultSettings}
              layerOpacities={layerOpacities}
              onLayerOpacitiesInit={setLayerOpacities}
            />
          </div>

          {/* Right: Form */}
          <div className="space-y-8">
            <div className="space-y-6 glass-panel-subtle p-8 rounded-2xl backdrop-blur-xl">
              <div className="space-y-3">
                <label htmlFor="phrase" className="text-sm font-medium text-foreground uppercase tracking-wider">
                  Cipher Phrase
                </label>
                <Input
                  id="phrase"
                  type="text"
                  placeholder="Enter your phrase..."
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  className="w-full h-14 px-6 rounded-full glass-panel text-base focus:ring-2 focus:ring-[hsl(var(--gradient-cyan))] transition-all"
                />
                
                {/* Contract state display */}
                {contractsReady && phrase.trim() && (
                  <div className="space-y-2 p-4 rounded-xl glass-panel">
                    {isPriceLoading || isAvailabilityLoading ? (
                      <p className="text-sm text-muted-foreground">Checking blockchain...</p>
                    ) : (
                      <div className="flex items-center justify-between text-sm">
                        <div className="space-y-1">
                          {isAvailable !== undefined && (
                            <p className="text-muted-foreground">
                              Status: <span className={`font-medium ${isAvailable ? "text-[hsl(var(--gradient-green))]" : "text-[hsl(var(--gradient-yellow))]"}`}>
                                {isAvailable ? "Available" : "Already registered"}
                              </span>
                            </p>
                          )}
                          {price !== undefined && (
                            <p className="text-muted-foreground">
                              Price: <span className="text-foreground font-semibold">
                                {formatEther(price)} ETH
                              </span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!privyReady ? (
                <div className="w-full py-3 text-center text-sm text-muted-foreground">
                  Loading wallet connection...
                </div>
              ) : !authenticated ? (
                <div className="space-y-3">
                  <PrivyAuthButton />
                  <p className="text-sm text-center text-muted-foreground">
                    Connect your wallet to mint
                  </p>
                </div>
              ) : (
                <>
                  <Button
                    variant="gradient"
                    size="lg"
                    className="w-full"
                    disabled={
                      !contractsReady || 
                      !phrase.trim() || 
                      isAvailable === false ||
                      isPriceLoading ||
                      isAvailabilityLoading
                    }
                    onClick={handleMintClick}
                  >
                    <span>
                      {!contractsReady 
                        ? 'Contracts Not Deployed'
                        : isAvailable === false
                        ? 'Already Registered'
                        : 'Mint This Language'}
                    </span>
                  </Button>

                  {!contractsReady && (
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">
                        {getContractStatus()}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="text-center pt-4">
              <a href="/" className="text-sm gradient-canonical-text hover:opacity-80 transition-opacity">
                ← Back to Home
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal */}
      {price && (
        <RegistrationModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          phrase={phrase.trim()}
          price={price}
        />
      )}
    </main>
    </>
  );
}
