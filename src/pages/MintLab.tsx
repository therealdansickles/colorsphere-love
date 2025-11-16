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
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Mint Your Cipher</h1>
          <p className="text-muted-foreground">
            Enter a phrase to mint your unique Colorsphere cipher
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
          {/* Left: 3D Preview */}
          <div className="relative aspect-square bg-card rounded-lg border border-border overflow-hidden">
            <ThreeCanvas
              text={phrase || 'Hello'}
              mode="sphere"
              settings={defaultSettings}
              layerOpacities={layerOpacities}
              onLayerOpacitiesInit={setLayerOpacities}
            />
          </div>

          {/* Right: Form */}
          <div className="space-y-6">
            <div className="space-y-4 bg-card p-6 rounded-lg border border-border">
              <div className="space-y-2">
                <label htmlFor="phrase" className="text-sm font-medium text-foreground">
                  Cipher Phrase
                </label>
                <Input
                  id="phrase"
                  type="text"
                  placeholder="Enter your phrase..."
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  className="w-full"
                />
                
                {/* Contract state display */}
                {contractsReady && phrase.trim() && (
                  <div className="space-y-1 text-xs">
                    {isPriceLoading || isAvailabilityLoading ? (
                      <p className="text-muted-foreground">Checking blockchain...</p>
                    ) : (
                      <>
                        {isAvailable !== undefined && (
                          <p className={isAvailable ? "text-green-600" : "text-red-600"}>
                            {isAvailable ? "✓ Available" : "✗ Already registered"}
                          </p>
                        )}
                        {price !== undefined && (
                          <p className="text-muted-foreground">
                            Price: {formatEther(price)} ETH
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {!privyReady ? (
                <div className="w-full py-3 text-center text-sm text-muted-foreground">
                  Loading wallet connection...
                </div>
              ) : !authenticated ? (
                <div className="space-y-2">
                  <PrivyAuthButton />
                  <p className="text-xs text-center text-muted-foreground">
                    Connect your wallet to mint
                  </p>
                </div>
              ) : (
                <>
                  <Button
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
                    {!contractsReady 
                      ? 'Contracts Not Deployed'
                      : isAvailable === false
                      ? 'Already Registered'
                      : 'Mint Cipher'}
                  </Button>

                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">
                      {getContractStatus()}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="text-center">
              <a href="/" className="text-sm text-primary hover:underline">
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
  );
}
