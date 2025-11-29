import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Clock, Loader2, X } from 'lucide-react';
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
        // This must match the contract's makeCommitment function
        const canonical = canonicalizePhrase(phrase);
        const phraseId = keccak256(toBytes(canonical));

        // Use abi.encode to match Solidity's keccak256(abi.encode(...))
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

      // Check for user rejection
      if (errorMessage.toLowerCase().includes('rejected') ||
          errorMessage.toLowerCase().includes('denied') ||
          errorMessage.toLowerCase().includes('cancelled') ||
          errorMessage.toLowerCase().includes('user refused')) {
        toast({
          title: 'Transaction Cancelled',
          description: 'You cancelled the transaction. Click "Commit Transaction" to try again.',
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
      // Reset all commit states so user can try again
      setIsCommitConfirming(false);
      setIsCommitSuccess(false);
      setIsCommitError(false);
      resetCommit();
    }
  }, [commitError, toast, resetCommit]);

  // Handle on-chain commit failure (detected via event watching timeout or explicit error)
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
      }, 30000); // 30 seconds
      return () => clearTimeout(timer);
    }
  }, [commitHash, isCommitConfirming, step]);

  // Manual proceed function for when commit confirmation is stuck
  const handleManualProceed = () => {
    toast({
      title: 'Proceeding to wait step',
      description: 'Please verify your transaction on BaseScan before completing registration.',
    });
    // Reset commit confirmation state and proceed
    setIsCommitConfirming(false);
    setIsCommitSuccess(true);
    setStep('waiting');
  };

  // Timeout for register confirmation - show manual complete option after 30 seconds
  useEffect(() => {
    if (registerHash && isRegisterConfirming && step === 'register') {
      setRegisterConfirmationTimeout(false);
      const timer = setTimeout(() => {
        setRegisterConfirmationTimeout(true);
      }, 30000); // 30 seconds
      return () => clearTimeout(timer);
    }
  }, [registerHash, isRegisterConfirming, step]);

  // Manual complete function for when register confirmation is stuck
  const handleManualComplete = () => {
    toast({
      title: 'Registration likely complete!',
      description: 'Please check BaseScan to verify. Your phrase should appear in your library.',
    });
    // Reset register confirmation state and mark as success
    setIsRegisterConfirming(false);
    setIsRegisterSuccess(true);
    // Trigger burst animation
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
  // This runs whether triggered by isCommitSuccess OR manual proceed
  useEffect(() => {
    if (step === 'waiting') {
      // Reset progress when entering waiting step
      setWaitProgress(0);
      let progress = 0;
      const interval = setInterval(() => {
        progress += 100 / 60; // 60 seconds total
        setWaitProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          setStep('register');
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [step]);

  // Handle registration errors (e.g., phrase already claimed)
  useEffect(() => {
    if (registerError || isRegisterError) {
      const errorMessage = registerError?.message || 'Registration failed';

      // Check if error indicates phrase is already registered
      if (errorMessage.toLowerCase().includes('already') ||
          errorMessage.toLowerCase().includes('unavailable') ||
          errorMessage.toLowerCase().includes('exists') ||
          errorMessage.toLowerCase().includes('owned')) {
        toast({
          title: 'Colorsphere Claimed',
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

      // Reset to commit step so user can try a different phrase
      setStep('commit');
      setWaitProgress(0);
      // Reset event-based states
      setIsRegisterConfirming(false);
      setIsRegisterSuccess(false);
      setIsRegisterError(false);
    }
  }, [registerError, isRegisterError, phrase, toast]);

  useEffect(() => {
    if (isRegisterSuccess && registerHash && address) {
      // Trigger burst animation on success
      particles.triggerBurst();

      // Save to database
      const canonical = canonicalizePhrase(phrase);
      const phraseHash = keccak256(toBytes(canonical));
      const colors = textToColors(phrase);
      const durationSeconds = Number(duration);

      // Use event-based expiry if available, otherwise calculate from duration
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
          title: 'Cipher Minted! 🎉',
          description: `"${phrase}" is now in your collection`,
        });
      }).catch(() => {
        // Still show success since blockchain tx succeeded
        setStep('success');
        toast({
          title: 'Registration Successful! 🎉',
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
    // Reset all state when closing
    setStep('commit');
    setWaitProgress(0);
    setSecret(undefined);
    setCommitment(undefined);
    setCommitmentError(false);
    setConfirmationTimeout(false);
    setRegisterConfirmationTimeout(false);
    // Reset event-based confirmation states
    setIsCommitConfirming(false);
    setIsCommitSuccess(false);
    setIsCommitError(false);
    setIsRegisterConfirming(false);
    setIsRegisterSuccess(false);
    setIsRegisterError(false);
    setRegistrationExpires(undefined);
    phraseIdRef.current = null;
    resetCommit(); // Reset wagmi state
    onOpenChange(false);
  };

  // Check if user can cancel (not in middle of transaction)
  const canCancel = !isCommitting && !isCommitConfirming && !isRegistering && !isRegisterConfirming;

  return (
    <Dialog open={open} onOpenChange={canCancel ? handleClose : undefined}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="relative">
          <DialogTitle className="text-2xl">Register Phrase</DialogTitle>
          {canCancel && step !== 'success' && (
            <button
              onClick={handleClose}
              className="absolute right-0 top-0 p-1 rounded-full hover:bg-muted transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <p className="text-lg font-medium mb-1">{phrase}</p>
            <p className="text-sm text-muted-foreground">
              Price: {formatEther(price)} ETH
            </p>
          </div>

          {step === 'commit' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <Clock className="w-5 h-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium mb-1">Step 1: Commit</p>
                  <p className="text-sm text-muted-foreground">
                    Submit your commitment to register this phrase. This prevents front-running.
                  </p>
                </div>
              </div>

              {/* Show transaction hash if submitted */}
              {commitHash && (
                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <p className="text-xs text-blue-200 mb-1">Transaction submitted!</p>
                  <a
                    href={`https://sepolia.basescan.org/tx/${commitHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-400 hover:underline font-mono break-all"
                  >
                    {commitHash.slice(0, 20)}...{commitHash.slice(-8)}
                  </a>
                  <p className="text-[10px] text-gray-400 mt-2">
                    Waiting for blockchain confirmation...
                  </p>
                  {confirmationTimeout && (
                    <button
                      onClick={handleManualProceed}
                      className="mt-2 text-xs text-orange-400 hover:text-orange-300 underline"
                    >
                      Taking too long? Proceed anyway →
                    </button>
                  )}
                </div>
              )}

              <Button
                onClick={handleCommit}
                disabled={isCommitting || isCommitConfirming || !isConnected || !commitment || commitmentError}
                className="w-full"
                size="lg"
              >
                {commitHash && isCommitConfirming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Confirming on chain...
                  </>
                ) : isCommitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Approve in wallet...
                  </>
                ) : commitmentError ? (
                  'Error - Close and try again'
                ) : !commitment ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparing...
                  </>
                ) : (
                  'Commit Transaction'
                )}
              </Button>

              {canCancel && (
                <Button
                  variant="ghost"
                  onClick={handleClose}
                  className="w-full"
                  size="sm"
                >
                  Cancel
                </Button>
              )}
            </div>
          )}

          {step === 'waiting' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <Clock className="w-5 h-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium mb-1">Step 2: Wait 60 seconds</p>
                  <p className="text-sm text-muted-foreground">
                    Required waiting period for commit-reveal security.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Progress value={waitProgress} className="h-2" />
                <p className="text-center text-sm text-muted-foreground">
                  {Math.ceil((100 - waitProgress) * 0.6)} seconds remaining
                </p>
              </div>

              <Button
                variant="ghost"
                onClick={handleClose}
                className="w-full"
                size="sm"
              >
                Cancel (commitment will expire)
              </Button>
            </div>
          )}

          {step === 'register' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <CheckCircle2 className="w-5 h-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium mb-1">Step 3: Complete Registration</p>
                  <p className="text-sm text-muted-foreground">
                    Finalize your registration by confirming the transaction.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
                <p className="text-sm text-yellow-200">
                  You will pay <span className="font-bold">{formatEther(price)} ETH</span>
                </p>
              </div>

              {/* Show register transaction hash if submitted */}
              {registerHash && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <p className="text-xs text-green-200 mb-1">Payment submitted!</p>
                  <a
                    href={`https://sepolia.basescan.org/tx/${registerHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-green-400 hover:underline font-mono break-all"
                  >
                    {registerHash.slice(0, 20)}...{registerHash.slice(-8)}
                  </a>
                  <p className="text-[10px] text-gray-400 mt-2">
                    Waiting for blockchain confirmation...
                  </p>
                  {registerConfirmationTimeout && (
                    <button
                      onClick={handleManualComplete}
                      className="mt-2 text-xs text-orange-400 hover:text-orange-300 underline"
                    >
                      Taking too long? Complete anyway →
                    </button>
                  )}
                </div>
              )}

              <Button
                onClick={handleRegister}
                disabled={isRegistering || isRegisterConfirming}
                className="w-full"
                size="lg"
              >
                {registerHash && isRegisterConfirming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Confirming payment...
                  </>
                ) : isRegistering ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Approve in wallet...
                  </>
                ) : (
                  `Register & Pay ${formatEther(price)} ETH`
                )}
              </Button>

              {canCancel && !registerHash && (
                <Button
                  variant="ghost"
                  onClick={handleClose}
                  className="w-full"
                  size="sm"
                >
                  Cancel
                </Button>
              )}
            </div>
          )}

          {step === 'success' && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-primary" />
              </div>
              <div>
                <p className="font-medium text-lg mb-1">Registration Complete!</p>
                <p className="text-sm text-muted-foreground">
                  Your phrase is now registered on the blockchain.
                </p>
              </div>
              <Button onClick={handleClose} className="w-full" size="lg">
                Done
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
