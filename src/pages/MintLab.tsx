import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isContractsConfigured, getContractStatus } from '@/lib/contracts/isDeployed';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import RegistrationModal from '@/components/Web3/RegistrationModal';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import SettingsPanel from '@/components/ColorSphere/SettingsPanel';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { useCheckAvailability } from '@/hooks/usePhraseRegistry';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { useUserCiphers } from '@/hooks/useUserCiphers';
import { hashPhrase, parseTextToWords } from '@/lib/cipher';
import { formatEther } from 'viem';
import type { VisualizationSettings, VisualizationMode } from '@/components/ColorSphere/types';
import { Loader2, Lock, Search, Plus, Settings } from 'lucide-react';
import { useAccount } from 'wagmi';
import { differenceInDays } from 'date-fns';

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
  const { address } = useAccount();
  const [phrase, setPhrase] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  const [durationSeconds, setDurationSeconds] = useState('31536000');
  const [visualMode, setVisualMode] = useState<VisualizationMode>('sphere');
  const [settings, setSettings] = useState<VisualizationSettings>(defaultSettings);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const contractsReady = isContractsConfigured();
  const { ready: privyReady, authenticated } = useSafePrivy();

  // Parse words for settings panel
  const words = parseTextToWords(phrase || 'Colorsphere');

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

  // Get user's ciphers for library display
  const { data: ciphers } = useUserCiphers(address);

  // Calculate stats
  const activeCiphers = ciphers?.filter(c => new Date(c.expiry_at) > new Date()) || [];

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

  const handleMintClick = () => {
    if (!phrase.trim() || !price) return;
    setModalOpen(true);
  };

  const handleSearch = () => {
    // Trigger availability check (already done reactively)
  };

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
          text={phrase || 'Colorsphere'}
          mode={visualMode}
          settings={settings}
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

      {/* Main Content */}
      <main className="relative z-10 h-full flex flex-col pt-24 px-6 pb-6">

        {/* Auth Check */}
        {!privyReady ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-sm text-gray-500">Loading...</div>
          </div>
        ) : !authenticated ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="glass-panel p-8 rounded-3xl text-center space-y-4 max-w-md">
              <h3 className="text-xl font-bold">Connect Your Wallet</h3>
              <p className="text-gray-400 text-sm">Sign in to access the Colorsphere Marketplace</p>
              <PrivyAuthButton />
            </div>
          </div>
        ) : isCheckingSoulbound ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              Checking Soulbound status...
            </div>
          </div>
        ) : !hasSoulbound ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="glass-panel p-8 rounded-3xl text-center space-y-4 max-w-md">
              <Lock className="w-8 h-8 text-blue-400 mx-auto" />
              <h3 className="text-xl font-bold">Soulbound Required</h3>
              <p className="text-gray-400 text-sm">
                You need to mint your Soulbound Colorsphere identity first.
              </p>
              <button
                onClick={() => navigate('/soulbound')}
                className="px-6 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform"
              >
                Mint Soulbound Identity
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Search / Lease Bar */}
            <div className="space-y-2 max-w-2xl mx-auto w-full">
              <div className="flex justify-between items-end px-2">
                <label className="text-xs font-mono text-blue-400 uppercase tracking-widest">
                  Colorsphere Marketplace
                </label>
                <span className="text-[10px] text-gray-500 font-mono">ENS-STYLE LEASING</span>
              </div>
              <div className="glass-panel rounded-2xl p-2 flex items-center gap-2 neon-border transition-all">
                <div className="pl-4 text-gray-500 font-mono text-sm">WORD:</div>
                <input
                  type="text"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  onKeyUp={(e) => e.key === 'Enter' && handleSearch()}
                  className="bg-transparent border-none outline-none text-white w-full h-12 font-mono text-lg placeholder-gray-700"
                  placeholder="Search availability (e.g. 'Solitude')"
                  autoComplete="off"
                />
                <button
                  onClick={handleSearch}
                  className="p-3 rounded-xl bg-white/10 hover:bg-white hover:text-black transition-colors"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>

              {/* Action Bar */}
              {phrase.trim() && (
                <div className="flex justify-between items-center px-2 h-8">
                  <div className="text-xs text-gray-500 font-mono flex gap-4">
                    {isPriceLoading || isAvailabilityLoading ? (
                      <span>Checking...</span>
                    ) : (
                      <>
                        <span>
                          STATUS: <span className={isAvailable ? 'text-green-400' : 'text-orange-400'}>
                            {isAvailable ? 'AVAILABLE' : 'TAKEN'}
                          </span>
                        </span>
                        {price && (
                          <span>
                            LEASE: <span className="text-white">{formatEther(price)} ETH / YR</span>
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {isAvailable && contractsReady && (
                    <button
                      onClick={handleMintClick}
                      disabled={!price || isPriceLoading}
                      className="font-mono text-[10px] border border-white/20 px-4 py-2 rounded hover:bg-white hover:text-black transition-all uppercase disabled:opacity-50"
                    >
                      [ Lease "{phrase.toUpperCase()}" ]
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Wallet Library */}
            <div className="border-t border-white/10 pt-6 mt-auto max-w-2xl mx-auto w-full">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400">My Library</h4>
                <div className="flex gap-4 text-[10px] font-mono text-gray-500">
                  <span className={hasSoulbound ? 'text-white' : ''}>
                    {hasSoulbound ? '1' : '0'} SOULBOUND
                  </span>
                  <span className={activeCiphers.length > 0 ? 'text-white' : ''}>
                    {activeCiphers.length} LEASED
                  </span>
                  <span>0 ARTIST MINTS</span>
                </div>
              </div>

              <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                {/* Soulbound Identity */}
                <div className="group relative aspect-square rounded-xl bg-gray-900 border border-blue-500/30 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-blue-500/60 transition-all">
                  <div className="absolute inset-0 bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors" />
                  <Lock className="w-5 h-5 text-blue-400 mb-2" />
                  <span className="text-[10px] font-mono text-blue-200">IDENTITY</span>
                  <span className="absolute bottom-2 text-[8px] text-gray-500 font-mono">FOREVER</span>
                </div>

                {/* Leased Ciphers */}
                {ciphers?.slice(0, 2).map((cipher) => {
                  const daysLeft = differenceInDays(new Date(cipher.expiry_at), new Date());
                  const isExpiringSoon = daysLeft > 0 && daysLeft <= 30;
                  return (
                    <div
                      key={cipher.id}
                      className={`group relative aspect-square rounded-xl bg-gray-900 border flex flex-col items-center justify-center cursor-pointer transition-all ${
                        isExpiringSoon
                          ? 'border-orange-400/30 hover:border-orange-400/60'
                          : 'border-white/10 hover:border-white/40'
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full mb-2 shadow-lg ${
                        isExpiringSoon ? 'bg-orange-400' : 'bg-purple-400'
                      }`} />
                      <span className="text-[10px] font-mono text-white">"{cipher.phrase}"</span>
                      <span className={`absolute bottom-2 text-[8px] font-mono ${
                        isExpiringSoon ? 'text-orange-400 animate-pulse' : 'text-green-400'
                      }`}>
                        EXP: {daysLeft} DAYS
                      </span>
                    </div>
                  );
                })}

                {/* Add New */}
                <div className="aspect-square rounded-xl bg-transparent border border-white/5 border-dashed flex flex-col items-center justify-center text-gray-700 gap-2 cursor-pointer hover:border-white/20 hover:text-gray-500 transition-all">
                  <Plus className="w-4 h-4" />
                  <span className="text-[8px] font-mono">MINT NEW</span>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Settings Button */}
      <button
        onClick={() => setSettingsOpen(true)}
        className="fixed bottom-6 right-6 p-3 rounded-full bg-black/40 border border-white/20 hover:border-white/60 hover:bg-black/60 transition-all group z-30"
        title="Settings"
      >
        <Settings className="w-5 h-5 text-white/70 group-hover:text-white transition-colors" />
      </button>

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
        textInput={phrase || 'Colorsphere'}
      />
    </div>
  );
}
