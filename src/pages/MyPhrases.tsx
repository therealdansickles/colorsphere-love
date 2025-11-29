import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { motion } from 'framer-motion';
import { Loader2, Lock, Plus } from 'lucide-react';
import { useUserPhrasesOnChain, type OwnedPhrase } from '@/hooks/useUserPhrasesOnChain';
import { useHasSoulbound, useSoulboundMintDate } from '@/hooks/useSoulboundColorsphere';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import CipherDetailPanel from '@/components/Cipher/CipherDetailPanel';
import RenewalPanel from '@/components/Phrase/RenewalPanel';
import { useParticles } from '@/contexts/ParticleContext';
import { differenceInDays } from 'date-fns';
import type { VisualizationSettings } from '@/components/ColorSphere/types';

// Stagger animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      damping: 20,
      stiffness: 300,
    },
  },
};

// Calculate decay effects based on days until expiry
function calculateDecayEffects(daysLeft: number) {
  return {
    decay: daysLeft <= 3 ? Math.min(1, (3 - daysLeft) / 3) : 0, // Drift apart in last 3 days
    glitch: daysLeft <= 7 && daysLeft > 0, // Glitch in last 7 days
    flicker: daysLeft <= 1 && daysLeft > 0, // Flicker in last 24 hours
  };
}

type GlobalContext = {
  setMode: (mode: 'sphere' | 'token' | 'mandala') => void;
};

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

export default function MyPhrases() {
  const { authenticated } = useSafePrivy();
  const { address } = useAccount();
  const navigate = useNavigate();
  const { setMode } = useOutletContext<GlobalContext>();
  const particles = useParticles();

  const [selectedPhrase, setSelectedPhrase] = useState<OwnedPhrase | null>(null);
  const [showSoulboundPanel, setShowSoulboundPanel] = useState(false);

  // Use blockchain data instead of Supabase
  const { data: phrases, isLoading: isLoadingPhrases } = useUserPhrasesOnChain();
  const { hasSoulbound, isLoading: isLoadingSoulbound } = useHasSoulbound();
  const { mintDate: soulboundMintDate } = useSoulboundMintDate();

  const isLoading = isLoadingPhrases || isLoadingSoulbound;

  // Calculate stats
  const activePhrases = phrases?.filter(p => p.expiryDate > new Date()) || [];
  const expiringSoon = phrases?.filter(p => {
    const daysLeft = differenceInDays(p.expiryDate, new Date());
    return daysLeft > 0 && daysLeft <= 30;
  }) || [];

  // Apply decay effects when a phrase is selected
  const handlePhraseSelect = (phrase: OwnedPhrase) => {
    setSelectedPhrase(phrase);

    // Update global particle text to show the selected phrase
    particles.setText(phrase.phrase);

    // Calculate and apply decay effects based on expiry
    const daysLeft = differenceInDays(phrase.expiryDate, new Date());
    const effects = calculateDecayEffects(daysLeft);

    particles.enableDecay(effects.decay > 0, effects.decay);
    particles.enableGlitch(effects.glitch);
    particles.enableFlicker(effects.flicker);
  };

  // Reset decay effects when panel closes
  const handlePanelClose = () => {
    setSelectedPhrase(null);
    particles.enableDecay(false);
    particles.enableGlitch(false);
    particles.enableFlicker(false);
    particles.setText(address || 'Colorsphere');
  };

  // Reset effects on unmount
  useEffect(() => {
    return () => {
      particles.enableDecay(false);
      particles.enableGlitch(false);
      particles.enableFlicker(false);
    };
  }, [particles]);

  return (
    <div className="h-[calc(100vh-8rem)] overflow-auto px-6 py-8">
      <div className="max-w-7xl mx-auto">

        {/* Header with Stats */}
        <div className="mb-8">
          <h1 className="text-5xl sm:text-6xl mb-4 font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
            My Library
          </h1>
          <p className="text-gray-400 text-lg mb-6">
            {address
              ? `${address.slice(0, 6)}...${address.slice(-4)}`
              : 'Connect your wallet to view your collection'
            }
          </p>

          {/* Stats Bar */}
          {authenticated && !isLoading && (
            <div className="flex gap-6 text-xs font-mono text-gray-500">
              <span className={hasSoulbound ? 'text-white' : ''}>
                {hasSoulbound ? '1' : '0'} SOULBOUND
              </span>
              <span className={activePhrases.length > 0 ? 'text-white' : ''}>
                {activePhrases.length} LEASED
              </span>
              <span>0 ARTIST MINTS</span>
              {expiringSoon.length > 0 && (
                <span className="text-orange-400 animate-pulse">
                  {expiringSoon.length} EXPIRING SOON
                </span>
              )}
            </div>
          )}
        </div>

        {!authenticated ? (
          <div className="glass-panel p-16 text-center rounded-3xl">
            <div className="max-w-md mx-auto space-y-4">
              <h3 className="text-2xl font-bold">
                Connect Your Wallet
              </h3>
              <p className="text-gray-400">
                Sign in to view your cipher collection
              </p>
              <PrivyAuthButton />
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Library Grid */}
            <motion.div
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              variants={containerVariants}
              initial="hidden"
              animate="show"
            >

              {/* 1. Soulbound Identity Card */}
              {hasSoulbound ? (
                <motion.div
                  variants={itemVariants}
                  onClick={() => {
                    setShowSoulboundPanel(true);
                    particles.setText(address || 'Identity');
                    // Clear any decay effects for Soulbound (it's permanent)
                    particles.enableDecay(false);
                    particles.enableGlitch(false);
                    particles.enableFlicker(false);
                  }}
                  className="group relative aspect-square rounded-xl bg-gray-900 border border-blue-500/30 overflow-hidden hover:border-blue-500/60 transition-all cursor-pointer"
                >
                  {/* 3D Visualization */}
                  <div className="absolute inset-0">
                    <ThreeCanvas
                      text={address || 'Identity'}
                      mode="sphere"
                      settings={defaultSettings}
                      layerOpacities={[]}
                      onLayerOpacitiesInit={() => {}}
                    />
                  </div>
                  {/* Overlay with info */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Lock className="w-3 h-3 text-blue-400" />
                      <span className="text-[10px] font-mono text-blue-200 uppercase">Identity</span>
                    </div>
                    <span className="text-[8px] text-gray-400 font-mono">FOREVER</span>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  variants={itemVariants}
                  onClick={() => navigate('/soulbound')}
                  className="group relative aspect-square rounded-xl bg-gray-900 border border-dashed border-blue-500/30 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-blue-500/60 transition-all"
                >
                  <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors" />
                  <Plus className="w-5 h-5 text-blue-400 mb-2" />
                  <span className="text-[10px] font-mono text-blue-300">MINT IDENTITY</span>
                  <span className="absolute bottom-2 text-[8px] text-gray-500 font-mono">REQUIRED</span>
                </motion.div>
              )}

              {/* 2. Leased Colorspheres (Phrases from blockchain) */}
              {phrases?.map((phrase) => {
                const daysLeft = differenceInDays(phrase.expiryDate, new Date());
                const isExpired = daysLeft <= 0;
                const isExpiringSoon = daysLeft > 0 && daysLeft <= 30;

                return (
                  <motion.div
                    key={phrase.phraseId}
                    variants={itemVariants}
                    onClick={() => handlePhraseSelect(phrase)}
                    className={`group relative aspect-square rounded-xl bg-gray-900 border overflow-hidden cursor-pointer transition-all ${
                      isExpired
                        ? 'border-red-500/30 hover:border-red-500/60'
                        : isExpiringSoon
                        ? 'border-orange-400/30 hover:border-orange-400/60'
                        : 'border-white/10 hover:border-white/40'
                    }`}
                  >
                    {/* 3D Visualization */}
                    <div className="absolute inset-0">
                      <ThreeCanvas
                        text={phrase.phrase}
                        mode="sphere"
                        settings={defaultSettings}
                        layerOpacities={[]}
                        onLayerOpacitiesInit={() => {}}
                      />
                    </div>
                    {/* Overlay with info */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3">
                      <span className="text-[10px] font-mono text-white uppercase truncate">
                        "{phrase.phrase}"
                      </span>
                      <span className={`text-[8px] font-mono ${
                        isExpired
                          ? 'text-red-400'
                          : isExpiringSoon
                          ? 'text-orange-400'
                          : 'text-green-400'
                      }`}>
                        {isExpired
                          ? 'EXPIRED'
                          : `EXP: ${daysLeft} DAYS`
                        }
                      </span>
                    </div>
                  </motion.div>
                );
              })}

              {/* Add New Card */}
              <motion.div
                variants={itemVariants}
                onClick={() => navigate('/colorlab')}
                className="aspect-square rounded-xl bg-transparent border border-white/5 border-dashed flex flex-col items-center justify-center text-gray-700 gap-2 cursor-pointer hover:border-white/20 hover:text-gray-500 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span className="text-[8px] font-mono">MINT NEW</span>
              </motion.div>
            </motion.div>

            {/* Empty State */}
            {!hasSoulbound && (!phrases || phrases.length === 0) && (
              <div className="glass-panel p-12 text-center rounded-3xl mt-8">
                <div className="max-w-md mx-auto space-y-6">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 mx-auto flex items-center justify-center">
                    <Lock className="w-8 h-8 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold mb-2">
                      Start Your Collection
                    </h3>
                    <p className="text-gray-400">
                      Mint your Soulbound Identity to unlock the Colorsphere ecosystem
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/soulbound')}
                    className="px-6 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-all mt-4"
                  >
                    <Lock className="w-4 h-4 mr-2 inline" />
                    Mint Soulbound Identity
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Phrase Detail Panel */}
      {selectedPhrase && (
        <CipherDetailPanel
          open={!!selectedPhrase}
          onClose={handlePanelClose}
          cipher={{
            id: selectedPhrase.phraseId,
            phrase: selectedPhrase.phrase,
            minted_at: selectedPhrase.mintedAt.toISOString(),
            expiry_at: selectedPhrase.expiryDate.toISOString(),
            owner: address,
          }}
          actions={
            <RenewalPanel
              phrase={selectedPhrase.phrase}
              currentExpiry={selectedPhrase.expiryDate.toISOString()}
              onSuccess={() => {
                handlePanelClose();
                // Data will be refetched from blockchain on next render
              }}
            />
          }
          explorerUrl={`https://sepolia.basescan.org`}
        />
      )}

      {/* Soulbound Identity Panel */}
      {showSoulboundPanel && (
        <CipherDetailPanel
          open={showSoulboundPanel}
          onClose={() => {
            setShowSoulboundPanel(false);
            particles.setText(address || 'Colorsphere');
          }}
          cipher={{
            id: 'soulbound',
            phrase: address ? `${address.slice(0, 6)}...${address.slice(-4)}` : 'Identity',
            minted_at: soulboundMintDate?.toISOString() || new Date().toISOString(),
            owner: address,
          }}
          actions={
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="w-4 h-4 text-blue-400" />
                  <span className="text-sm font-bold text-blue-200">Soulbound Identity</span>
                </div>
                <p className="text-xs text-gray-400">
                  This is your permanent on-chain identity. It cannot be transferred or sold.
                  Your Soulbound Colorsphere unlocks access to phrase minting and The Foundry.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white/5">
                  <span className="text-gray-500 block mb-1">Status</span>
                  <span className="text-green-400 font-mono">PERMANENT</span>
                </div>
                <div className="p-3 rounded-lg bg-white/5">
                  <span className="text-gray-500 block mb-1">Type</span>
                  <span className="text-blue-400 font-mono">ERC721</span>
                </div>
              </div>
            </div>
          }
          explorerUrl={`https://sepolia.basescan.org`}
        />
      )}
    </div>
  );
}
