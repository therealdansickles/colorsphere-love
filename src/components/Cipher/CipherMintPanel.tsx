import { useState, useEffect } from 'react';
import { useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { Loader2, Check, AlertCircle, Sparkles, Lock } from 'lucide-react';
import { formatEther } from 'viem';
import { useUserCiphers } from '@/hooks/useUserCiphers';
import { useMintPhraseCipher, useMintSoulboundCipher, useRemainingAddressClaims } from '@/hooks/useCipherNFT';
import { useParticles } from '@/contexts/ParticleContext';
import { useToast } from '@/hooks/use-toast';
import { hashPhrase } from '@/lib/cipher';
import type { CipherData } from '@/hooks/useCipherRegistry';
import type { Tables } from '@/integrations/supabase/types';
import { differenceInDays } from 'date-fns';

type UserCipher = Tables<'user_ciphers'>;

interface CipherMintPanelProps {
  cipher: CipherData;
  onSuccess?: () => void;
  onClose?: () => void;
}

type MintType = 'phrase' | 'soulbound';

export default function CipherMintPanel({ cipher, onSuccess, onClose }: CipherMintPanelProps) {
  const { address } = useAccount();
  const { toast } = useToast();
  const particles = useParticles();

  const [mintType, setMintType] = useState<MintType>('phrase');
  const [selectedPhraseId, setSelectedPhraseId] = useState<string | null>(null);

  // Get user's owned phrases
  const { data: userPhrases, isLoading: isLoadingPhrases } = useUserCiphers(address);

  // Filter to active (non-expired) phrases
  const activePhrases = userPhrases?.filter(p => new Date(p.expiry_at) > new Date()) || [];

  // Check remaining claims for this user on this cipher
  const { data: remainingClaims } = useRemainingAddressClaims(cipher.id, address);

  // Mint hooks
  const { mint: mintPhrase, hash: phraseHash, isPending: isPhraseLoading, error: phraseError } = useMintPhraseCipher();
  const { mint: mintSoulbound, hash: soulboundHash, isPending: isSoulboundLoading, error: soulboundError } = useMintSoulboundCipher();

  // Transaction receipts
  const { isLoading: isConfirmingPhrase, isSuccess: isPhraseSuccess } = useWaitForTransactionReceipt({ hash: phraseHash });
  const { isLoading: isConfirmingSoulbound, isSuccess: isSoulboundSuccess } = useWaitForTransactionReceipt({ hash: soulboundHash });

  // Combined loading state
  const isLoading = isPhraseLoading || isSoulboundLoading || isConfirmingPhrase || isConfirmingSoulbound;
  const isSuccess = isPhraseSuccess || isSoulboundSuccess;
  const error = phraseError || soulboundError;

  // Handle success
  useEffect(() => {
    if (isSuccess) {
      particles.triggerBurst();
      toast({
        title: 'Cipher Minted!',
        description: `Successfully minted ${cipher.name} cipher NFT`,
      });
      onSuccess?.();
    }
  }, [isSuccess, cipher.name, particles, toast, onSuccess]);

  // Handle errors
  useEffect(() => {
    if (error) {
      toast({
        title: 'Mint Failed',
        description: error.message || 'Failed to mint cipher NFT',
        variant: 'destructive',
      });
    }
  }, [error, toast]);

  // Auto-select first phrase if available
  useEffect(() => {
    if (activePhrases.length > 0 && !selectedPhraseId) {
      setSelectedPhraseId(activePhrases[0].phrase_hash);
    }
  }, [activePhrases, selectedPhraseId]);

  const handleMint = async () => {
    if (mintType === 'phrase' && selectedPhraseId) {
      const phraseIdHex = selectedPhraseId as `0x${string}`;
      await mintPhrase(cipher.id, phraseIdHex, cipher.claimFee);
    } else if (mintType === 'soulbound') {
      await mintSoulbound(cipher.id, cipher.claimFee);
    }
  };

  const canMint = mintType === 'soulbound' || (mintType === 'phrase' && selectedPhraseId);
  const hasRemainingClaims = remainingClaims === undefined || remainingClaims > 0n;

  // Get selected phrase details
  const selectedPhrase = activePhrases.find(p => p.phrase_hash === selectedPhraseId);

  return (
    <div className="space-y-5">
      {/* Cipher Info */}
      <div className="glass-panel p-4 rounded-xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white/70" />
          </div>
          <div>
            <div className="font-bold text-white">{cipher.name}</div>
            <div className="text-xs text-gray-400">Cipher #{cipher.id}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-500">Price</span>
            <span className="text-white font-mono">
              {cipher.claimFee === 0n ? 'FREE' : `${formatEther(cipher.claimFee)} ETH`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Royalty</span>
            <span className="text-white font-mono">{Number(cipher.royaltyBps) / 100}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Minted</span>
            <span className="text-white font-mono">
              {cipher.totalSupply.toString()}{cipher.maxSupply > 0n ? ` / ${cipher.maxSupply.toString()}` : ''}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Your Claims</span>
            <span className="text-white font-mono">
              {remainingClaims !== undefined
                ? (cipher.maxClaimsPerAddress > 0n
                    ? `${remainingClaims.toString()} left`
                    : 'Unlimited')
                : '...'}
            </span>
          </div>
        </div>
      </div>

      {/* Mint Type Selector */}
      <div className="space-y-2">
        <div className="text-xs font-mono text-gray-500 uppercase tracking-wider">Mint For</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setMintType('phrase')}
            disabled={activePhrases.length === 0}
            className={`p-3 rounded-xl border transition-all text-left ${
              mintType === 'phrase'
                ? 'bg-white/10 border-white/30 text-white'
                : 'bg-transparent border-white/10 text-gray-400 hover:border-white/20'
            } ${activePhrases.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="text-sm font-medium">Leased Phrase</div>
            <div className="text-xs text-gray-500">Apply to owned word</div>
          </button>
          <button
            onClick={() => setMintType('soulbound')}
            className={`p-3 rounded-xl border transition-all text-left ${
              mintType === 'soulbound'
                ? 'bg-white/10 border-white/30 text-white'
                : 'bg-transparent border-white/10 text-gray-400 hover:border-white/20'
            }`}
          >
            <div className="text-sm font-medium flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Soulbound
            </div>
            <div className="text-xs text-gray-500">Apply to your identity</div>
          </button>
        </div>
      </div>

      {/* Phrase Selector (if phrase mint type) */}
      {mintType === 'phrase' && (
        <div className="space-y-2">
          <div className="text-xs font-mono text-gray-500 uppercase tracking-wider">Select Phrase</div>
          {isLoadingPhrases ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
            </div>
          ) : activePhrases.length === 0 ? (
            <div className="glass-panel p-4 rounded-xl text-center">
              <p className="text-gray-400 text-sm">No active phrases found.</p>
              <p className="text-xs text-gray-500 mt-1">Lease a phrase in the Color Lab first.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {activePhrases.map((phrase) => {
                const daysLeft = differenceInDays(new Date(phrase.expiry_at), new Date());
                const isSelected = selectedPhraseId === phrase.phrase_hash;
                return (
                  <button
                    key={phrase.id}
                    onClick={() => setSelectedPhraseId(phrase.phrase_hash)}
                    className={`w-full p-3 rounded-xl border transition-all text-left flex items-center justify-between ${
                      isSelected
                        ? 'bg-white/10 border-white/30'
                        : 'bg-transparent border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="font-mono text-white">"{phrase.phrase}"</div>
                      <div className={`text-xs ${daysLeft <= 30 ? 'text-orange-400' : 'text-green-400'}`}>
                        {daysLeft}d remaining
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-green-400" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Warnings */}
      {!hasRemainingClaims && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <span className="text-xs text-red-400">
            You've reached the maximum claims for this cipher.
          </span>
        </div>
      )}

      {/* Transaction Status */}
      {isLoading && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-500/10 border border-blue-500/30">
          <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
          <span className="text-xs text-blue-400">
            {(isPhraseLoading || isSoulboundLoading) ? 'Confirm in wallet...' : 'Confirming transaction...'}
          </span>
        </div>
      )}

      {isSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/30">
          <Check className="w-4 h-4 text-green-400" />
          <span className="text-xs text-green-400">
            Cipher minted successfully!
          </span>
        </div>
      )}

      {/* Mint Button */}
      <button
        onClick={handleMint}
        disabled={isLoading || isSuccess || !canMint || !hasRemainingClaims}
        className="w-full px-6 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            {(isPhraseLoading || isSoulboundLoading) ? 'Waiting...' : 'Confirming...'}
          </span>
        ) : isSuccess ? (
          <span className="flex items-center justify-center gap-2">
            <Check className="w-4 h-4" />
            Minted!
          </span>
        ) : (
          `Mint ${cipher.name} ${mintType === 'soulbound' ? '(Soulbound)' : ''}`
        )}
      </button>

      {/* Price Summary */}
      <div className="text-center text-xs text-gray-500">
        {cipher.claimFee === 0n
          ? 'Free mint (gas only)'
          : `Total: ${formatEther(cipher.claimFee)} ETH + gas`
        }
      </div>
    </div>
  );
}
