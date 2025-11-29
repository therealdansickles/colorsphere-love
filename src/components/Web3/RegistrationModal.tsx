import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Loader2, X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCommitToRegister, useRegisterPhrase } from '@/hooks/useColorsphereController';
import { useAccount, usePublicClient } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { keccak256, toBytes, formatEther, encodeAbiParameters, parseAbiParameters } from 'viem';
import { canonicalizePhrase } from '@/lib/web3/canonicalize';
import { useToast } from '@/hooks/use-toast';
import { useSaveCipher } from '@/hooks/useUserCiphers';
import { textToColors } from '@/lib/cipher';
import { useParticles } from '@/contexts/ParticleContext';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';
import {
  waitForCommitConfirmation,
  waitForRegisterConfirmation,
} from '@/lib/web3/waitForTransaction';

interface RegistrationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phrase: string;
  price: bigint;
  duration: bigint;
}

type Step = 'commit' | 'waiting' | 'register' | 'success';

export default function RegistrationModal({
  open,
  onOpenChange,
  phrase,
  price,
  duration,
}: RegistrationModalProps) {
  const { address, isConnected } = useAccount();
  const { toast } = useToast();
  const navigate = useNavigate();
  const particles = useParticles();
  const publicClient = usePublicClient({ chainId: baseSepolia.id });
  const [step, setStep] = useState<Step>('commit');
  const [secret, setSecret] = useState<`0x${string}`>();
  const [commitment, setCommitment] = useState<`0x${string}`>();
  const [waitProgress, setWaitProgress] = useState(0);
  const [commitmentError, setCommitmentError] = useState(false);
  const [confirmationTimeout, setConfirmationTimeout] = useState(false);
  const [registerConfirmationTimeout, setRegisterConfirmationTimeout] = useState(false);

  const { commit, hash: commitHash, isPending: isCommitting, error: commitError, reset: resetCommit } = useCommitToRegister();
  const { register, hash: registerHash, isPending: isRegistering, error: registerError } = useRegisterPhrase();
  const { mutateAsync: saveCipher } = useSaveCipher();

  // Track confirmation states
  const [isCommitConfirming, setIsCommitConfirming] = useState(false);
  const [isCommitSuccess, setIsCommitSuccess] = useState(false);
  const [isCommitError, setIsCommitError] = useState(false);
  const [isRegisterConfirming, setIsRegisterConfirming] = useState(false);
  const [isRegisterSuccess, setIsRegisterSuccess] = useState(false);
  const [isRegisterError, setIsRegisterError] = useState(false);
  const [registrationExpires, setRegistrationExpires] = useState<bigint>();

  // Track the phraseId for event matching
  const phraseIdRef = useRef<`0x${string}` | null>(null);

  // Compute phraseId when modal opens
  useEffect(() => {
    if (open && phrase) {
      const canonical = canonicalizePhrase(phrase);
      phraseIdRef.current = keccak256(toBytes(canonical));
    }
  }, [open, phrase]);

  // Use viem directly to wait for commit transaction confirmation
  useEffect(() => {
    if (!commitHash || !publicClient || !commitment || !address || step !== 'commit') return;

    let cancelled = false;
    setIsCommitConfirming(true);
    setIsCommitSuccess(false);
    setIsCommitError(false);

    const confirmCommit = async () => {
      console.log('Waiting for commit confirmation...', { commitHash, commitment });

      const result = await waitForCommitConfirmation(
        publicClient,
        commitHash,
        commitment,
        address
      );

      if (cancelled) return;

      console.log('Commit confirmation result:', result);

      if (result.success) {
        setIsCommitConfirming(false);
        setIsCommitSuccess(true);
        toast({
          title: 'Commitment confirmed!',
          description: 'Moving to waiting period...',
        });
      } else {
        setIsCommitConfirming(false);
        setIsCommitError(true);
        toast({
          title: 'Commit failed',
          description: result.error || 'Transaction failed on-chain',
          variant: 'destructive',
        });
      }
    };

    confirmCommit();

    return () => {
      cancelled = true;
    };
  }, [commitHash, publicClient, commitment, address, step, toast]);

  // Use viem directly to wait for register transaction confirmation
  useEffect(() => {
    if (!registerHash || !publicClient || !phraseIdRef.current || !address || step !== 'register') return;

    let cancelled = false;
    setIsRegisterConfirming(true);
    setIsRegisterSuccess(false);
    setIsRegisterError(false);

    const confirmRegister = async () => {
      console.log('Waiting for register confirmation...', { registerHash, phraseId: phraseIdRef.current });

      const result = await waitForRegisterConfirmation(
        publicClient,
        registerHash,
        phraseIdRef.current!,
        address
      );

      if (cancelled) return;

      console.log('Register confirmation result:', result);

      if (result.success) {
        setIsRegisterConfirming(false);
        setIsRegisterSuccess(true);
        if (result.event?.expires) {
          setRegistrationExpires(result.event.expires);
        }
      } else {
        setIsRegisterConfirming(false);
        setIsRegisterError(true);
        toast({
          title: 'Registration failed',
          description: result.error || 'Transaction failed on-chain',
          variant: 'destructive',
        });
      }
    };

    confirmRegister();

    return () => {
      cancelled = true;
    };
  }, [registerHash, publicClient, address, step, toast]);

  useEffect(() => {
    if (open && step === 'commit' && address) {
      setCommitmentError(false);
      try {
        // Generate random secret
        const randomBytes = new Uint8Array(32);
        crypto.getRandomValues(randomBytes);
        const randomSecret = keccak256(randomBytes) as `0x${string}`;
        setSecret(randomSecret);

        // Generate commitment: keccak256(abi.encode(phraseId, owner, secret))
        const canonical = canonicalizePhrase(phrase);
        const phraseId = keccak256(toBytes(canonical));

        const encoded = encodeAbiParameters(
          parseAbiParameters('bytes32, address, bytes32'),
          [phraseId, address, randomSecret]
        );
        const commitmentHash = keccak256(encoded);
        setCommitment(commitmentHash);
      } catch (error) {
        console.error('Error generating commitment:', error);
        setCommitmentError(true);
        toast({
          title: 'Error',
          description: 'Failed to prepare commitment. Please try again.',
          variant: 'destructive',
        });
      }
    }
  }, [open, phrase, address, step, toast]);

  // Handle commit errors (including user rejection)
  useEffect(() => {
    if (commitError) {
      const errorMessage = commitError.message || 'Unknown error';

      if (errorMessage.toLowerCase().includes('rejected') ||
          errorMessage.toLowerCase().includes('denied') ||
          errorMessage.toLowerCase().includes('cancelled') ||
          errorMessage.toLowerCase().includes('user refused')) {
        toast({
          title: 'Transaction Cancelled',
          description: 'You cancelled the transaction. Click "Commit" to try again.',
        });
      } else {
        toast({
          title: 'Commit Failed',
          description: errorMessage.length > 100
            ? 'Failed to submit commitment. Please try again.'
            : errorMessage,
          variant: 'destructive',
        });
      }
      setIsCommitConfirming(false);
      setIsCommitSuccess(false);
      setIsCommitError(false);
      resetCommit();
    }
  }, [commitError, toast, resetCommit]);

  // Handle on-chain commit failure
  useEffect(() => {
    if (isCommitError) {
      toast({
        title: 'Transaction Failed',
        description: 'The commit transaction failed on-chain. Please try again.',
        variant: 'destructive',
      });
      setIsCommitConfirming(false);
      setIsCommitSuccess(false);
      setIsCommitError(false);
      resetCommit();
    }
  }, [isCommitError, toast, resetCommit]);

  // Timeout for confirmation - show manual proceed option after 30 seconds
  useEffect(() => {
    if (commitHash && isCommitConfirming && step === 'commit') {
      setConfirmationTimeout(false);
      const timer = setTimeout(() => {
        setConfirmationTimeout(true);
      }, 30000);
      return () => clearTimeout(timer);
    }
  }, [commitHash, isCommitConfirming, step]);

  // Manual proceed function for when commit confirmation is stuck
  const handleManualProceed = () => {
    toast({
      title: 'Proceeding to wait step',
      description: 'Please verify your transaction on BaseScan before completing registration.',
    });
    setIsCommitConfirming(false);
    setIsCommitSuccess(true);
    setStep('waiting');
  };

  // Timeout for register confirmation
  useEffect(() => {
    if (registerHash && isRegisterConfirming && step === 'register') {
      setRegisterConfirmationTimeout(false);
      const timer = setTimeout(() => {
        setRegisterConfirmationTimeout(true);
      }, 30000);
      return () => clearTimeout(timer);
    }
  }, [registerHash, isRegisterConfirming, step]);

  // Manual complete function for when register confirmation is stuck
  const handleManualComplete = () => {
    toast({
      title: 'Registration likely complete!',
      description: 'Please check BaseScan to verify. Your phrase should appear in your library.',
    });
    setIsRegisterConfirming(false);
    setIsRegisterSuccess(true);
    particles.triggerBurst();
    setStep('success');
  };

  // Transition to waiting step when commit is confirmed
  useEffect(() => {
    if (isCommitSuccess && step === 'commit') {
      setStep('waiting');
    }
  }, [isCommitSuccess, step]);

  // Start 60-second countdown when entering waiting step
  useEffect(() => {
    if (step === 'waiting') {
      setWaitProgress(0);
      let progress = 0;
      const interval = setInterval(() => {
        progress += 100 / 60;
        setWaitProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          setStep('register');
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [step]);

  // Handle registration errors
  useEffect(() => {
    if (registerError || isRegisterError) {
      const errorMessage = registerError?.message || 'Registration failed';

      if (errorMessage.toLowerCase().includes('already') ||
          errorMessage.toLowerCase().includes('unavailable') ||
          errorMessage.toLowerCase().includes('exists') ||
          errorMessage.toLowerCase().includes('owned')) {
        toast({
          title: 'Phrase Claimed',
          description: `"${phrase}" has already been registered by another user.`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Registration Failed',
          description: errorMessage.length > 100 ? 'Transaction failed. The phrase may already be claimed.' : errorMessage,
          variant: 'destructive',
        });
      }

      setStep('commit');
      setWaitProgress(0);
      setIsRegisterConfirming(false);
      setIsRegisterSuccess(false);
      setIsRegisterError(false);
    }
  }, [registerError, isRegisterError, phrase, toast]);

  useEffect(() => {
    if (isRegisterSuccess && registerHash && address) {
      particles.triggerBurst();

      const canonical = canonicalizePhrase(phrase);
      const phraseHash = keccak256(toBytes(canonical));
      const colors = textToColors(phrase);
      const durationSeconds = Number(duration);

      const expiryDate = registrationExpires
        ? new Date(Number(registrationExpires) * 1000)
        : new Date(Date.now() + durationSeconds * 1000);

      saveCipher({
        wallet_address: address,
        phrase,
        phrase_hash: phraseHash,
        colors: {
          primary: colors[0] || '#808080',
          secondary: colors[1] || '#808080',
          tertiary: colors[2] || '#808080',
        },
        expiry_at: expiryDate.toISOString(),
        duration_seconds: durationSeconds,
        price_paid: formatEther(price),
        tx_hash: registerHash,
      }).then(() => {
        setStep('success');
        toast({
          title: 'Success!',
          description: `"${phrase}" is now in your collection`,
        });
      }).catch(() => {
        setStep('success');
        toast({
          title: 'Registration Successful!',
          description: `"${phrase}" is now yours`,
        });
      });
    }
  }, [isRegisterSuccess, registerHash, phrase, price, duration, address, saveCipher, toast, particles, registrationExpires]);

  const handleCommit = async () => {
    if (!commitment || !isConnected) return;
    await commit(commitment);
  };

  const handleRegister = async () => {
    if (!secret || !address) return;
    const canonical = canonicalizePhrase(phrase);
    await register(canonical, address, duration, secret, price);
  };

  const handleClose = () => {
    setStep('commit');
    setWaitProgress(0);
    setSecret(undefined);
    setCommitment(undefined);
    setCommitmentError(false);
    setConfirmationTimeout(false);
    setRegisterConfirmationTimeout(false);
    setIsCommitConfirming(false);
    setIsCommitSuccess(false);
    setIsCommitError(false);
    setIsRegisterConfirming(false);
    setIsRegisterSuccess(false);
    setIsRegisterError(false);
    setRegistrationExpires(undefined);
    phraseIdRef.current = null;
    resetCommit();
    onOpenChange(false);
  };

  const canCancel = !isCommitting && !isCommitConfirming && !isRegistering && !isRegisterConfirming;

  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={canCancel ? handleClose : undefined}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="glass-panel rounded-3xl w-full max-w-md p-6 pointer-events-auto">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="text-[10px] font-mono text-blue-400 uppercase tracking-widest mb-1">
                    {step === 'commit' && 'Step 1 of 3'}
                    {step === 'waiting' && 'Step 2 of 3'}
                    {step === 'register' && 'Step 3 of 3'}
                    {step === 'success' && 'Complete'}
                  </div>
                  <h2 className="text-xl font-bold text-white">
                    {step === 'commit' && 'Commit Phrase'}
                    {step === 'waiting' && 'Waiting Period'}
                    {step === 'register' && 'Complete Registration'}
                    {step === 'success' && 'Registration Complete'}
                  </h2>
                </div>
                {canCancel && step !== 'success' && (
                  <button
                    onClick={handleClose}
                    className="p-2 rounded-full hover:bg-white/10 transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                )}
              </div>

              {/* Phrase Display */}
              <div className="glass-panel rounded-2xl p-4 mb-6">
                <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-1">
                  Phrase
                </div>
                <p className="text-lg font-bold text-white truncate">"{phrase}"</p>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
                  <span className="text-xs text-gray-400">Total Cost</span>
                  <span className="text-sm font-bold text-white">{formatEther(price)} ETH</span>
                </div>
              </div>

              {/* Step Content */}
              {step === 'commit' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20">
                    <Clock className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-300">
                      Submit your commitment to prevent front-running. This is the first of two transactions.
                    </p>
                  </div>

                  {/* Transaction Status */}
                  {commitHash && (
                    <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                        <span className="text-sm text-blue-300">Confirming on chain...</span>
                      </div>
                      <a
                        href={`https://sepolia.basescan.org/tx/${commitHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 font-mono"
                      >
                        View on BaseScan <ExternalLink className="w-3 h-3" />
                      </a>
                      {confirmationTimeout && (
                        <button
                          onClick={handleManualProceed}
                          className="mt-3 text-xs text-orange-400 hover:text-orange-300 underline"
                        >
                          Taking too long? Proceed anyway →
                        </button>
                      )}
                    </div>
                  )}

                  {/* Commit Button */}
                  <button
                    onClick={handleCommit}
                    disabled={isCommitting || isCommitConfirming || !isConnected || !commitment || commitmentError}
                    className="w-full py-4 bg-white text-black font-bold rounded-full hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {commitHash && isCommitConfirming ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Confirming...
                      </span>
                    ) : isCommitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Approve in Wallet
                      </span>
                    ) : commitmentError ? (
                      'Error - Close and Retry'
                    ) : !commitment ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Preparing...
                      </span>
                    ) : (
                      'Commit'
                    )}
                  </button>

                  {canCancel && (
                    <button
                      onClick={handleClose}
                      className="w-full py-3 text-gray-400 hover:text-white text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}

              {step === 'waiting' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20">
                    <Clock className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-300">
                      Required 60-second waiting period for commit-reveal security.
                    </p>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${waitProgress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                    <p className="text-center text-sm text-gray-400 font-mono">
                      {Math.ceil((100 - waitProgress) * 0.6)}s remaining
                    </p>
                  </div>

                  <button
                    onClick={handleClose}
                    className="w-full py-3 text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    Cancel (commitment will expire)
                  </button>
                </div>
              )}

              {step === 'register' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-green-500/10 border border-green-500/20">
                    <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-300">
                      Finalize your registration. This transaction will transfer ETH and register your phrase.
                    </p>
                  </div>

                  {/* Payment Warning */}
                  <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-center">
                    <p className="text-sm text-orange-200">
                      You will pay <span className="font-bold">{formatEther(price)} ETH</span>
                    </p>
                  </div>

                  {/* Transaction Status */}
                  {registerHash && (
                    <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Loader2 className="w-4 h-4 text-green-400 animate-spin" />
                        <span className="text-sm text-green-300">Confirming payment...</span>
                      </div>
                      <a
                        href={`https://sepolia.basescan.org/tx/${registerHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-green-400 hover:text-green-300 font-mono"
                      >
                        View on BaseScan <ExternalLink className="w-3 h-3" />
                      </a>
                      {registerConfirmationTimeout && (
                        <button
                          onClick={handleManualComplete}
                          className="mt-3 text-xs text-orange-400 hover:text-orange-300 underline"
                        >
                          Taking too long? Complete anyway →
                        </button>
                      )}
                    </div>
                  )}

                  {/* Register Button */}
                  <button
                    onClick={handleRegister}
                    disabled={isRegistering || isRegisterConfirming}
                    className="w-full py-4 bg-white text-black font-bold rounded-full hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {registerHash && isRegisterConfirming ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Confirming Payment...
                      </span>
                    ) : isRegistering ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Approve in Wallet
                      </span>
                    ) : (
                      `Pay ${formatEther(price)} ETH`
                    )}
                  </button>

                  {canCancel && !registerHash && (
                    <button
                      onClick={handleClose}
                      className="w-full py-3 text-gray-400 hover:text-white text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}

              {step === 'success' && (
                <div className="space-y-6 text-center">
                  <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10 text-green-400" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white mb-2">You own "{phrase}"</p>
                    <p className="text-sm text-gray-400">
                      Your phrase is now registered on the blockchain.
                    </p>
                  </div>
                  <button
                    onClick={handleClose}
                    className="w-full py-4 bg-white text-black font-bold rounded-full hover:scale-[1.02] transition-all"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
