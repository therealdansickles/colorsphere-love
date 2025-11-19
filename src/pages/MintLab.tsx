import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isContractsConfigured, getContractStatus } from '@/lib/contracts/isDeployed';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import RegistrationModal from '@/components/Web3/RegistrationModal';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import SettingsPanel from '@/components/ColorSphere/SettingsPanel';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { useCheckAvailability } from '@/hooks/usePhraseRegistry';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { hashPhrase, parseTextToWords } from '@/lib/cipher';
import { formatEther } from 'viem';
import type { VisualizationSettings, VisualizationMode } from '@/components/ColorSphere/types';
import { MainNav } from '@/components/Navigation/MainNav';
import { Loader2, Lock, Settings } from 'lucide-react';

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

// Duration options in seconds
const DURATION_OPTIONS = [
  { label: '1 Year', value: '31536000', years: 1 },
  { label: '2 Years', value: '63072000', years: 2 },
  { label: '3 Years', value: '94608000', years: 3 },
  { label: '5 Years', value: '157680000', years: 5 },
];

export default function MintLab() {
  const navigate = useNavigate();
  const [phrase, setPhrase] = useState('Hello');
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  const [durationSeconds, setDurationSeconds] = useState('31536000'); // Default 1 year
  const [visualMode, setVisualMode] = useState<VisualizationMode>('sphere');
  const [settings, setSettings] = useState<VisualizationSettings>(defaultSettings);
  const contractsReady = isContractsConfigured();
  const { ready: privyReady, authenticated } = useSafePrivy();

  // Parse words for settings panel
  const words = parseTextToWords(phrase || 'Hello');

  // Handle layer opacity changes
  const handleLayerOpacityChange = (index: number, value: number) => {
    setLayerOpacities(prev => {
      const newOpacities = [...prev];
      newOpacities[index] = value;
      return newOpacities;
    });
  };

  // Check for soulbound ownership
  const { hasSoulbound, isLoading: isCheckingSoulbound } = useHasSoulbound();

  // Generate phrase ID for contract queries
  const phraseId = useMemo(() => {
    if (!phrase.trim()) return undefined;
    return hashPhrase(phrase.trim()) as `0x${string}`;
  }, [phrase]);

  // Query contract state with selected duration
  const { data: price, isLoading: isPriceLoading } = useGetPrice(
    phrase.trim() || undefined,
    BigInt(durationSeconds)
  );
  const { data: isAvailable, isLoading: isAvailabilityLoading } = useCheckAvailability(phraseId);

  // Get selected duration label for display
  const selectedDuration = DURATION_OPTIONS.find(d => d.value === durationSeconds);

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
              mode={visualMode}
              settings={settings}
              layerOpacities={layerOpacities}
              onLayerOpacitiesInit={setLayerOpacities}
            />

            {/* Settings Button - Top Right */}
            <button
              onClick={() => setSettingsOpen(true)}
              className="absolute top-4 right-4 p-3 rounded-full bg-black/40 border border-white/20 hover:border-white/60 hover:bg-black/60 transition-all group"
              title="Customize Settings"
            >
              <Settings className="w-5 h-5 text-white/70 group-hover:text-white transition-colors" />
            </button>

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
              </div>

              {/* Duration selector */}
              <div className="space-y-3">
                <label htmlFor="duration" className="text-sm font-medium text-foreground uppercase tracking-wider">
                  Registration Duration
                </label>
                <Select value={durationSeconds} onValueChange={setDurationSeconds}>
                  <SelectTrigger className="w-full h-14 px-6 rounded-full glass-panel text-base">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATION_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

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
              ) : isCheckingSoulbound ? (
                <div className="w-full py-3 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking Soulbound status...
                </div>
              ) : !hasSoulbound ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-start gap-3">
                      <Lock className="w-5 h-5 text-blue-400 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm mb-1">Soulbound Required</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          You need to mint your Soulbound Colorsphere identity first.
                          This is your permanent key to the Colorsphere ecosystem.
                        </p>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="gradient"
                    size="lg"
                    className="w-full"
                    onClick={() => navigate('/soulbound')}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    Mint Soulbound Identity First
                  </Button>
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
          duration={BigInt(durationSeconds)}
        />
      )}

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={visualMode}
        settings={settings}
        onSettingsChange={setSettings}
        layerOpacities={layerOpacities}
        onLayerOpacityChange={handleLayerOpacityChange}
        words={words}
        textInput={phrase || 'Hello'}
      />
    </main>
    </>
  );
}
