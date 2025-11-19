import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { useCommitToRegister, useRegisterPhrase } from '@/hooks/useColorsphereController';
import { useWaitForTransactionReceipt, useAccount } from 'wagmi';
import { keccak256, toBytes, formatEther, encodeAbiParameters, parseAbiParameters } from 'viem';
import { canonicalizePhrase } from '@/lib/web3/canonicalize';
import { useToast } from '@/hooks/use-toast';
import { useSaveCipher } from '@/hooks/useUserCiphers';
import { textToColors } from '@/lib/cipher';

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
  const [step, setStep] = useState<Step>('commit');
  const [secret, setSecret] = useState<`0x${string}`>();
  const [commitment, setCommitment] = useState<`0x${string}`>();
  const [waitProgress, setWaitProgress] = useState(0);

  const { commit, hash: commitHash, isPending: isCommitting, error: commitError } = useCommitToRegister();
  const { register, hash: registerHash, isPending: isRegistering, error: registerError } = useRegisterPhrase();
  const { mutateAsync: saveCipher } = useSaveCipher();

  const { isLoading: isCommitConfirming, isSuccess: isCommitSuccess, isError: isCommitError } =
    useWaitForTransactionReceipt({ hash: commitHash });

  const { isLoading: isRegisterConfirming, isSuccess: isRegisterSuccess, isError: isRegisterError } =
    useWaitForTransactionReceipt({ hash: registerHash });

  useEffect(() => {
    if (open && step === 'commit' && address) {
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
        console.log('Commitment generated:', commitmentHash);
      } catch (error) {
        console.error('Error generating commitment:', error);
        toast({
          title: 'Error',
          description: 'Failed to prepare commitment. Please try again.',
          variant: 'destructive',
        });
      }
    }
  }, [open, phrase, address, step, toast]);

  // Handle commit errors
  useEffect(() => {
    if (commitError || isCommitError) {
      toast({
        title: 'Commit Failed',
        description: 'Failed to submit commitment. Please try again.',
        variant: 'destructive',
      });
    }
  }, [commitError, isCommitError, toast]);

  useEffect(() => {
    if (isCommitSuccess) {
      setStep('waiting');
      // Start 60 second countdown
      let progress = 0;
      const interval = setInterval(() => {
        progress += 100 / 60; // 60 seconds
        setWaitProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          setStep('register');
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isCommitSuccess]);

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
    }
  }, [registerError, isRegisterError, phrase, toast]);

  useEffect(() => {
    if (isRegisterSuccess && registerHash && address) {
      // Save to database
      const canonical = canonicalizePhrase(phrase);
      const phraseHash = keccak256(toBytes(canonical));
      const colors = textToColors(phrase);
      const durationSeconds = Number(duration);
      const expiryDate = new Date(Date.now() + durationSeconds * 1000);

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
      }).catch((error) => {
        console.error('Failed to save cipher:', error);
        // Still show success since blockchain tx succeeded
        setStep('success');
        toast({
          title: 'Registration Successful! 🎉',
          description: `"${phrase}" is now yours`,
        });
      });
    }
  }, [isRegisterSuccess, registerHash, phrase, price, duration, address, saveCipher, toast]);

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
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Register Phrase</DialogTitle>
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

              <Button
                onClick={handleCommit}
                disabled={isCommitting || isCommitConfirming || !isConnected || !commitment}
                className="w-full"
                size="lg"
              >
                {isCommitting || isCommitConfirming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Committing...
                  </>
                ) : !commitment ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparing...
                  </>
                ) : (
                  'Commit Transaction'
                )}
              </Button>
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
            </div>
          )}

          {step === 'register' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <CheckCircle2 className="w-5 h-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium mb-1">Step 3: Complete Registration</p>
                  <p className="text-sm text-muted-foreground">
                    Finalize your registration and pay {formatEther(price)} ETH.
                  </p>
                </div>
              </div>

              <Button
                onClick={handleRegister}
                disabled={isRegistering || isRegisterConfirming}
                className="w-full"
                size="lg"
              >
                {isRegistering || isRegisterConfirming ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Registering...
                  </>
                ) : (
                  'Register & Pay'
                )}
              </Button>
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
