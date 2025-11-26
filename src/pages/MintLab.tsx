import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { isContractsConfigured } from '@/lib/contracts/isDeployed';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import RegistrationModal from '@/components/Web3/RegistrationModal';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { useCheckAvailability } from '@/hooks/usePhraseRegistry';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { useUserCiphers } from '@/hooks/useUserCiphers';
import { hashPhrase } from '@/lib/cipher';
import { validatePhrase } from '@/lib/web3/canonicalize';
import { formatEther } from 'viem';
import { Loader2, Lock, Search, Plus, X } from 'lucide-react';
import { useAccount } from 'wagmi';
import { differenceInDays } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { GlassButtonGroup } from '@/components/ui/GlassButtonGroup';
import { useParticles } from '@/contexts/ParticleContext';

type GlobalContext = {
  setText: (text: string) => void;
  setMode: (mode: 'sphere' | 'token' | 'mandala') => void;
  setRotationSpeed: (speed: number) => void;
};

// Duration options in seconds with ENS-style pricing multipliers
const DURATION_OPTIONS = [
  { label: '1y', value: '31536000', years: 1, discount: 0 },
  { label: '2y', value: '63072000', years: 2, discount: 5 },
  { label: '5y', value: '157680000', years: 5, discount: 15 },
  { label: '10y', value: '315360000', years: 10, discount: 25 },
];

export default function MintLab() {
  const navigate = useNavigate();
  const { address } = useAccount();
  const { toast } = useToast();
  const { setText } = useOutletContext<GlobalContext>();
  const particles = useParticles();
  const [phrase, setPhrase] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState('31536000');
  const contractsReady = isContractsConfigured();
  const { ready: privyReady, authenticated } = useSafePrivy();

  // Update global text when phrase changes
  useEffect(() => {
    setText(phrase || 'Colorsphere');
  }, [phrase, setText]);

  // Check for soulbound ownership
  const { hasSoulbound, isLoading: isCheckingSoulbound } = useHasSoulbound();

  // Get user's ciphers for library display
  const { data: ciphers } = useUserCiphers(address);

  // Calculate stats
  const activeCiphers = ciphers?.filter(c => new Date(c.expiry_at) > new Date()) || [];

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

  // Trigger searching animation while loading
  const isSearching = phrase.trim().length > 0 && (isPriceLoading || isAvailabilityLoading);
  useEffect(() => {
    particles.setSearching(isSearching);
    return () => particles.setSearching(false);
  }, [isSearching, particles]);

  const handleMintClick = () => {
    if (!phrase.trim() || !price) return;

    // Validate phrase (including wallet address blocking)
    const validation = validatePhrase(phrase.trim(), address);
    if (!validation.valid) {
      toast({
        title: 'Invalid Phrase',
        description: validation.error,
        variant: 'destructive',
      });
      return;
    }

    // Double-check availability before opening modal
    if (isAvailable === false) {
      toast({
        title: 'Phrase Unavailable',
        description: `"${phrase.trim()}" is already registered. Try a different phrase.`,
        variant: 'destructive',
      });
      return;
    }

    setModalOpen(true);
  };

  // Get validation state for UI feedback
  const phraseValidation = useMemo(() => {
    if (!phrase.trim()) return { valid: true };
    return validatePhrase(phrase.trim(), address);
  }, [phrase, address]);

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">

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
          {/* TOP: Search Bar */}
          <div className="px-6 pt-4 pb-2">
            <div className="max-w-xl mx-auto">
              <label className="text-xs font-mono text-blue-400 uppercase tracking-widest px-2 mb-2 block">
                Colorsphere Marketplace
              </label>

              <div className="glass-panel rounded-2xl p-2 flex items-center gap-2 transition-all">
                <div className="pl-4 text-gray-500 font-mono text-sm">WORD:</div>
                <input
                  type="text"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  className="bg-transparent border-none outline-none text-white w-full h-10 font-mono text-lg placeholder-gray-700"
                  placeholder="Search availability (e.g. 'Solitude')"
                  autoComplete="off"
                />
                {phrase && (
                  <button
                    onClick={() => setPhrase('')}
                    className="p-2 rounded-xl hover:bg-white/10 transition-colors text-gray-500 hover:text-white"
                    title="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  className="p-3 rounded-xl bg-white/10 hover:bg-white hover:text-black transition-colors"
                  title="Check availability"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>

              {/* Action Bar (only when searching) */}
              {phrase.trim() && (
                <div className="space-y-2 mt-3">
                  {/* Status and Duration Selector Row */}
                  <div className="flex justify-between items-center px-2">
                    <div className="text-xs text-gray-500 font-mono">
                      {!phraseValidation.valid ? (
                        <span className="text-red-400">{phraseValidation.error}</span>
                      ) : isPriceLoading || isAvailabilityLoading ? (
                        <span>Checking...</span>
                      ) : (
                        <span>
                          STATUS: <span className={isAvailable ? 'text-green-400' : 'text-orange-400'}>
                            {isAvailable ? 'AVAILABLE' : 'TAKEN'}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Duration Selector */}
                    {isAvailable && phraseValidation.valid && (
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider">Duration:</span>
                        <GlassButtonGroup
                          options={DURATION_OPTIONS}
                          value={durationSeconds}
                          onChange={setDurationSeconds}
                        />
                      </div>
                    )}
                  </div>

                  {/* Price and Lease Button Row */}
                  <div className="flex justify-between items-center px-2">
                    <div className="text-xs text-gray-500 font-mono">
                      {price && phraseValidation.valid && (
                        <span>
                          TOTAL: <span className="text-white">{formatEther(price)} ETH</span>
                          {(() => {
                            const option = DURATION_OPTIONS.find(o => o.value === durationSeconds);
                            if (option && option.discount > 0) {
                              return <span className="text-green-400 ml-2">({option.discount}% OFF)</span>;
                            }
                            return null;
                          })()}
                        </span>
                      )}
                    </div>
                    {isAvailable && contractsReady && phraseValidation.valid && (
                      <button
                        onClick={handleMintClick}
                        disabled={!price || isPriceLoading}
                        className="font-mono text-[10px] border border-white/20 px-4 py-2 rounded hover:bg-white hover:text-black transition-all uppercase disabled:opacity-50 flex items-center gap-2"
                      >
                        {isPriceLoading ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          `[ Lease "${phrase.toUpperCase()}" ]`
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* MIDDLE: Empty space for sphere (takes remaining height) */}
          <div className="flex-1" />

          {/* BOTTOM: Library Cards (horizontal scroll) */}
          <div className="px-6 pb-6">
            <div className="border-t border-white/10 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4 px-2">My Library</h4>

              <div className="flex gap-3 overflow-x-auto pb-2 px-2">
                {/* Soulbound Identity */}
                <div className="group relative w-20 h-20 flex-shrink-0 rounded-xl bg-gray-900/50 border border-blue-500/30 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-blue-500/60 transition-all">
                  <div className="absolute inset-0 bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors" />
                  <Lock className="w-4 h-4 text-blue-400 mb-1" />
                  <span className="text-[8px] font-mono text-blue-200">IDENTITY</span>
                </div>

                {/* Leased Ciphers */}
                {ciphers?.slice(0, 5).map((cipher) => {
                  const daysLeft = differenceInDays(new Date(cipher.expiry_at), new Date());
                  const isExpiringSoon = daysLeft > 0 && daysLeft <= 30;
                  return (
                    <div
                      key={cipher.id}
                      className={`group relative w-20 h-20 flex-shrink-0 rounded-xl bg-gray-900/50 border flex flex-col items-center justify-center cursor-pointer transition-all ${
                        isExpiringSoon
                          ? 'border-orange-400/30 hover:border-orange-400/60'
                          : 'border-white/10 hover:border-white/40'
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full mb-1 shadow-lg ${
                        isExpiringSoon ? 'bg-orange-400' : 'bg-purple-400'
                      }`} />
                      <span className="text-[8px] font-mono text-white truncate max-w-[70px] px-1">"{cipher.phrase}"</span>
                      <span className={`text-[7px] font-mono ${
                        isExpiringSoon ? 'text-orange-400' : 'text-green-400'
                      }`}>
                        {daysLeft}d
                      </span>
                    </div>
                  );
                })}

                {/* Add New */}
                <div
                  onClick={() => document.querySelector('input')?.focus()}
                  className="w-20 h-20 flex-shrink-0 rounded-xl bg-transparent border border-white/10 border-dashed flex flex-col items-center justify-center text-gray-600 gap-1 cursor-pointer hover:border-white/30 hover:text-gray-400 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[7px] font-mono">NEW</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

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
    </div>
  );
}
