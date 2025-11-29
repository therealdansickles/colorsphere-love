import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { motion } from 'framer-motion';
import { Loader2, Lock, Sparkles, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { useParticles } from '@/contexts/ParticleContext';
import { useAllCiphers, useCipherData } from '@/hooks/useCipherRegistry';
import { useCipherStyle } from '@/hooks/useCipherStyles';
import { getCipherStyle } from '@/lib/cipherStyles';
import CipherStyleOrb from '@/components/Cipher/CipherStyleOrb';
import CipherDetailPanel from '@/components/Cipher/CipherDetailPanel';
import CipherMintPanel from '@/components/Cipher/CipherMintPanel';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { isContractsConfigured } from '@/lib/contracts/isDeployed';

// Stagger animation for cipher gallery
const galleryVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const cipherItemVariants = {
  hidden: { opacity: 0, x: -20, scale: 0.9 },
  show: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      type: 'spring',
      damping: 20,
      stiffness: 200,
    },
  },
};

/**
 * The Foundry - Cipher Marketplace
 * Try-on experience where users preview cipher styles on their active sphere
 */
export default function Foundry() {
  const navigate = useNavigate();
  const { address } = useAccount();
  const { authenticated } = useSafePrivy();
  const { hasSoulbound, isLoading: isLoadingSoulbound } = useHasSoulbound();
  const particles = useParticles();

  const [activeCipherId, setActiveCipherId] = useState<number | null>(null);
  const [showMintPanel, setShowMintPanel] = useState(false);

  // Check if contracts are configured
  const contractsReady = isContractsConfigured();

  // Get available cipher count (actual cipher data will be loaded per-cipher)
  const { cipherCount, isLoading: isLoadingCiphers } = useAllCiphers();

  // Load first cipher data for testing (when available)
  const { data: firstCipher } = useCipherData(cipherCount > 0 ? 1 : undefined);

  // Load active cipher's full data for minting
  const { data: activeCipherData } = useCipherData(activeCipherId ?? undefined);

  // Load user's active visualization (Soulbound identity)
  useEffect(() => {
    if (hasSoulbound && address) {
      particles.morphTo('sphere');
      particles.setText(address);
      particles.setOpacity(1.0);
    }
  }, [hasSoulbound, address, particles]);

  // Handle trying on a cipher style
  const handleTryOn = (cipherId: number) => {
    setActiveCipherId(cipherId);

    // Load and apply the full cipher style definition
    const styleDefinition = getCipherStyle(cipherId);
    particles.applyCipherStyle(styleDefinition);
  };

  // Handle minting the selected cipher
  const handleMint = () => {
    setShowMintPanel(true);
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Auth Check */}
      {!authenticated ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="glass-panel p-8 rounded-3xl text-center space-y-4 max-w-md">
            <h3 className="text-xl font-bold">Connect Your Wallet</h3>
            <p className="text-gray-400 text-sm">
              Sign in to access The Foundry and mint cipher styles
            </p>
            <PrivyAuthButton />
          </div>
        </div>
      ) : isLoadingSoulbound ? (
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
              You need to mint your Soulbound Colorsphere identity before accessing The Foundry.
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
          {/* Header */}
          <div className="text-center p-6">
            <h1 className="text-4xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              The Foundry
            </h1>
            <p className="text-gray-400 text-sm max-w-2xl mx-auto">
              Try on artist cipher styles. Click to preview how your identity transforms, mint to own forever.
            </p>
          </div>

          {/* Center: Active visualization + Action */}
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-4">
              {/* Status indicator */}
              <div className="flex items-center justify-center gap-2 text-xs font-mono text-gray-500">
                <Sparkles className="w-3 h-3" />
                <span className="uppercase tracking-wider">
                  {activeCipherId
                    ? `Previewing: Cipher #${activeCipherId}`
                    : 'Viewing: Your Identity'}
                </span>
              </div>

              {/* Mint button (appears when cipher selected) */}
              {activeCipherId && (
                <button
                  onClick={handleMint}
                  className="px-8 py-4 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform shadow-lg"
                >
                  Mint This Style
                </button>
              )}

              {/* Reset button */}
              {activeCipherId && (
                <button
                  onClick={() => {
                    setActiveCipherId(null);
                    particles.applyCipherStyle(null);
                  }}
                  className="block text-xs text-gray-500 hover:text-white transition-colors mx-auto"
                >
                  Reset to Identity
                </button>
              )}
            </div>
          </div>

          {/* Bottom: Cipher gallery */}
          <div className="border-t border-white/10 p-6">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-mono text-gray-500 uppercase tracking-wider">
                  Available Cipher Styles
                </h3>
                <span className="text-xs font-mono text-gray-500">
                  {cipherCount} {cipherCount === 1 ? 'Style' : 'Styles'}
                </span>
              </div>

              {!contractsReady ? (
                <div className="glass-panel p-12 text-center rounded-2xl space-y-4">
                  <AlertCircle className="w-12 h-12 text-orange-400 mx-auto" />
                  <div>
                    <h4 className="text-lg font-bold text-white mb-2">Contracts Not Deployed</h4>
                    <p className="text-gray-400 text-sm max-w-md mx-auto">
                      The Foundry requires CipherRegistry and CipherNFT contracts to be deployed.
                      Once deployed, artist cipher styles will appear here.
                    </p>
                  </div>
                  <div className="text-xs text-gray-500 font-mono">
                    See DEPLOYMENT_GUIDE.md for deployment instructions
                  </div>
                </div>
              ) : isLoadingCiphers ? (
                <div className="glass-panel p-12 text-center rounded-2xl">
                  <Loader2 className="w-8 h-8 text-blue-400 mx-auto mb-4 animate-spin" />
                  <p className="text-gray-400 text-sm">Loading cipher styles...</p>
                </div>
              ) : cipherCount === 0 ? (
                <div className="glass-panel p-12 text-center rounded-2xl">
                  <Sparkles className="w-12 h-12 text-blue-400/50 mx-auto mb-4" />
                  <p className="text-gray-400 text-sm">
                    No cipher styles available yet. Artists can create styles via the admin dashboard.
                  </p>
                </div>
              ) : (
                <motion.div
                  className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
                  variants={galleryVariants}
                  initial="hidden"
                  animate="show"
                >
                  {/* Render cipher style orbs */}
                  {Array.from({ length: cipherCount }, (_, i) => {
                    const cipherId = i + 1;
                    const isActive = activeCipherId === cipherId;

                    // Use CipherStyleOrb if we have real cipher data
                    if (firstCipher && cipherId === 1) {
                      return (
                        <motion.div key={cipherId} variants={cipherItemVariants}>
                          <CipherStyleOrb
                            cipher={firstCipher}
                            onTryOn={handleTryOn}
                            isActive={isActive}
                          />
                        </motion.div>
                      );
                    }

                    // Placeholder for additional ciphers
                    return (
                      <motion.button
                        key={cipherId}
                        variants={cipherItemVariants}
                        onClick={() => handleTryOn(cipherId)}
                        className={`flex-shrink-0 glass-panel p-4 rounded-2xl transition-all hover:scale-105 ${
                          isActive ? 'ring-2 ring-blue-400' : ''
                        }`}
                      >
                        {/* Mini particle preview (placeholder) */}
                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 mb-3 flex items-center justify-center">
                          <Sparkles className="w-8 h-8 text-white/50" />
                        </div>

                        {/* Info */}
                        <div className="text-center">
                          <div className="font-bold text-white text-sm">Cipher #{cipherId}</div>
                          <div className="text-gray-400 text-xs">Loading...</div>
                          <div className="text-blue-400 text-xs font-mono mt-1">-- ETH</div>
                        </div>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </div>
          </div>

          {/* Cipher Detail / Mint Panel */}
          {showMintPanel && activeCipherId && activeCipherData && (
            <CipherDetailPanel
              open={showMintPanel}
              onClose={() => setShowMintPanel(false)}
              cipher={{
                id: activeCipherId,
                phrase: activeCipherData.name,
              }}
              actions={
                <CipherMintPanel
                  cipher={activeCipherData}
                  onSuccess={() => {
                    // Close panel after successful mint
                    setTimeout(() => {
                      setShowMintPanel(false);
                      setActiveCipherId(null);
                      particles.applyCipherStyle(null);
                    }, 2000);
                  }}
                  onClose={() => setShowMintPanel(false)}
                />
              }
            />
          )}
        </>
      )}
    </div>
  );
}
