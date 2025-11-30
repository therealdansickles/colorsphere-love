import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Loader2, CheckCircle2 } from 'lucide-react';
import { usePrivy } from '@privy-io/react-auth';
import { useSoulboundMintFlow } from '@/hooks/useSoulboundColorsphere';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import { useAutoConnectWallet } from '@/hooks/useAutoConnectWallet';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { useToast } from '@/hooks/use-toast';
import { useParticles } from '@/contexts/ParticleContext';
import TwoColumnLayout from '@/components/Layout/TwoColumnLayout';
import ModeSwitcher from '@/components/ui/ModeSwitcher';

export default function SoulboundMint() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const particles = useParticles();
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { logout } = usePrivy();

  // Auto-connect embedded wallet for email users
  const { effectiveAddress, isReady: isWalletReady, isConnecting } = useAutoConnectWallet();

  const [hasStartedMint, setHasStartedMint] = useState(false);
  const [walletSetupTimeout, setWalletSetupTimeout] = useState(false);

  // Detect stuck wallet setup state (only if not actively connecting)
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (authenticated && !isWalletReady && !isConnecting) {
      timeoutId = setTimeout(() => {
        setWalletSetupTimeout(true);
      }, 10000);
    } else {
      setWalletSetupTimeout(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [authenticated, isWalletReady, isConnecting]);

  const {
    hasSoulbound,
    isCheckingOwnership,
    mint,
    isMinting,
    isConfirming,
    isSuccess,
    isTxError,
    mintError,
  } = useSoulboundMintFlow();

  // Handle transaction errors
  useEffect(() => {
    if (isTxError || mintError) {
      setHasStartedMint(false);
      toast({
        title: 'Mint Failed',
        description: mintError?.message || 'Transaction failed. Please try again.',
        variant: 'destructive',
      });
    }
  }, [isTxError, mintError, toast]);

  // Show success toast and redirect when mint succeeds
  useEffect(() => {
    if (isSuccess) {
      // Trigger burst animation on success
      particles.triggerBurst();

      toast({
        title: 'Soulbound Colorsphere Minted!',
        description: 'Your identity token is now yours forever.',
      });
      setTimeout(() => {
        navigate('/colorlab');
      }, 2000);
    }
  }, [isSuccess, toast, navigate, particles]);

  const handleMint = async () => {
    setHasStartedMint(true);
    await mint();
  };

  // If user already has soulbound, redirect to color lab
  useEffect(() => {
    if (hasSoulbound && !isCheckingOwnership && !hasStartedMint && !isSuccess) {
      navigate('/colorlab');
    }
  }, [hasSoulbound, isCheckingOwnership, hasStartedMint, isSuccess, navigate]);

  return (
    <TwoColumnLayout
      leftContent={<ModeSwitcher />}
      rightContent={
        <div className="w-full max-w-md">
          <div className="glass-panel p-8 rounded-3xl space-y-6 slide-up">
            <div className="space-y-2">
              <div className="text-[10px] font-mono text-blue-400 uppercase tracking-widest">
                Step 1: The Foundation
              </div>
              <h3 className="text-3xl font-bold">Soulbound Colorsphere</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                This visualization is derived from your wallet signature.
                It serves as the permanent "Key" to mint future Artist Cyphers.
              </p>
            </div>

            <div className="flex justify-center">
              {!privyReady ? (
                <div className="text-sm text-gray-500">Loading...</div>
              ) : !authenticated ? (
                <PrivyAuthButton />
              ) : isConnecting ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting wallet...
                </div>
              ) : !isWalletReady ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Setting up wallet...
                  </div>
                  {walletSetupTimeout && (
                    <div className="text-center">
                      <p className="text-xs text-orange-400 mb-2">
                        Wallet setup is taking longer than expected
                      </p>
                      <button
                        onClick={() => {
                          logout();
                          setWalletSetupTimeout(false);
                        }}
                        className="text-xs text-blue-400 hover:text-blue-300 underline"
                      >
                        Sign out and try again
                      </button>
                    </div>
                  )}
                </div>
              ) : isCheckingOwnership ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking ownership...
                </div>
              ) : isSuccess ? (
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 text-green-400 mb-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-medium">Minted Successfully!</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Redirecting to Color Lab...
                  </p>
                </div>
              ) : (
                <button
                  onClick={handleMint}
                  disabled={isMinting || isConfirming}
                  className="w-full px-8 py-4 bg-white text-black font-bold rounded-full hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isMinting || isConfirming ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isMinting ? 'Confirm in Wallet...' : 'Minting...'}
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      Mint Forever Identity <Lock className="w-4 h-4" />
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Mode switcher hint - responsive text */}
            <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest text-center">
              <span className="hidden lg:inline">Use mode switcher on left to preview your identity</span>
              <span className="lg:hidden">Use mode switcher above to preview your identity</span>
            </p>
          </div>
        </div>
      }
    />
  );
}
