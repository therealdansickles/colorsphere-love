import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Loader2, CheckCircle2, ArrowLeft, LogOut } from 'lucide-react';
import { useAccount } from 'wagmi';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useSoulboundMintFlow } from '@/hooks/useSoulboundColorsphere';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import ImmersiveBackground from '@/components/ColorSphere/ImmersiveBackground';
import { useToast } from '@/hooks/use-toast';

export default function SoulboundMint() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { address } = useAccount();
  const { ready: privyReady, authenticated } = useSafePrivy();
  const { logout, user } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();

  // Get wallet address from either wagmi or Privy wallets
  const walletAddress = address || wallets?.[0]?.address;
  const isWalletReady = walletsReady && (!!address || wallets.length > 0);
  const [visualMode, setVisualMode] = useState<'sphere' | 'token' | 'mandala'>('sphere');
  const [hasStartedMint, setHasStartedMint] = useState(false);
  const [walletSetupTimeout, setWalletSetupTimeout] = useState(false);

  // Detect stuck wallet setup state
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (authenticated && !isWalletReady) {
      // If authenticated but wallet not ready after 10 seconds, show retry option
      timeoutId = setTimeout(() => {
        setWalletSetupTimeout(true);
      }, 10000);
    } else {
      setWalletSetupTimeout(false);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [authenticated, isWalletReady]);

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
      toast({
        title: 'Soulbound Colorsphere Minted!',
        description: 'Your identity token is now yours forever.',
      });
      setTimeout(() => {
        navigate('/colorlab');
      }, 2000);
    }
  }, [isSuccess, toast, navigate]);

  const handleMint = async () => {
    setHasStartedMint(true);
    await mint();
  };

  // If user already has soulbound, redirect to color lab
  // But only if they haven't just started minting (to allow success state to show)
  useEffect(() => {
    if (hasSoulbound && !isCheckingOwnership && !hasStartedMint && !isSuccess) {
      navigate('/colorlab');
    }
  }, [hasSoulbound, isCheckingOwnership, hasStartedMint, isSuccess, navigate]);

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#050505]">

      {/* Full-screen 3D Background */}
      <ImmersiveBackground seed={walletAddress || 'connect'} shape={visualMode} />

      {/* Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-xs font-mono hidden sm:inline">Back</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border border-white/30 rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            </div>
            <h1 className="text-lg font-bold tracking-widest uppercase">
              Colorsphere
            </h1>
          </div>
        </div>

        {/* Wallet Status */}
        {walletAddress && (
          <div className="flex items-center gap-2">
            <div className="font-mono text-xs px-4 py-2 bg-white/5 rounded-full border border-white/10">
              <span className="text-green-400">●</span> {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              title="Disconnect wallet"
            >
              <LogOut className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        )}
      </header>

      {/* Main Content - Glass Card Overlay */}
      <main className="relative z-10 h-full flex flex-col items-center justify-center px-6">

        {/* Identity Card */}
        <div className="glass-panel p-8 rounded-3xl text-center space-y-6 max-w-lg w-full slide-up">
          <div className="space-y-2">
            <div className="text-[10px] font-mono text-blue-400 uppercase tracking-widest">
              Step 1: The Foundation
            </div>
            <h3 className="text-3xl font-bold">Soulbound Colorsphere</h3>
            <p className="text-gray-400 text-xs max-w-xs mx-auto leading-relaxed">
              This visualization is derived from your wallet signature.
              It serves as the permanent "Key" to mint future Artist Cyphers.
            </p>
          </div>

          <div className="flex justify-center">
            {!privyReady ? (
              <div className="text-sm text-gray-500">Loading...</div>
            ) : !authenticated ? (
              <PrivyAuthButton />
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
                  Redirecting to Marketplace...
                </p>
              </div>
            ) : (
              <button
                onClick={handleMint}
                disabled={isMinting || isConfirming}
                className="group relative px-8 py-4 bg-white text-black font-bold rounded-full overflow-hidden hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {isMinting || isConfirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isMinting ? 'Confirm in Wallet...' : 'Minting...'}
                    </>
                  ) : (
                    <>
                      Mint Forever Identity <Lock className="w-4 h-4" />
                    </>
                  )}
                </span>
                <div className="absolute inset-0 bg-blue-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
              </button>
            )}
          </div>
        </div>

        {/* 3-Mode Preview Grid */}
        <div className="mt-6 space-y-3">
          <div className="text-[10px] font-mono text-gray-500 text-center uppercase tracking-widest">
            Preview Your Identity in 3 Modes
          </div>
          <div className="flex justify-center gap-3">
            {/* Sphere Preview */}
            <button
              onClick={() => setVisualMode('sphere')}
              className={`relative group flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                visualMode === 'sphere'
                  ? 'bg-white/10 border-white scale-105'
                  : 'bg-black/40 border-white/20 hover:border-white/50 hover:bg-black/60'
              }`}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-black/40">
                <svg className="w-full h-full p-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" className={visualMode === 'sphere' ? 'stroke-blue-400' : 'stroke-gray-400'} />
                  <path d="M2 12h20" className={visualMode === 'sphere' ? 'stroke-blue-400' : 'stroke-gray-400'} />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" className={visualMode === 'sphere' ? 'stroke-blue-400' : 'stroke-gray-400'} />
                </svg>
              </div>
              <span className={`text-[10px] font-mono ${visualMode === 'sphere' ? 'text-white' : 'text-gray-500'}`}>
                Sphere
              </span>
              {visualMode === 'sphere' && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-blue-400 rounded-full" />
              )}
            </button>

            {/* Token Preview */}
            <button
              onClick={() => setVisualMode('token')}
              className={`relative group flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                visualMode === 'token'
                  ? 'bg-white/10 border-white scale-105'
                  : 'bg-black/40 border-white/20 hover:border-white/50 hover:bg-black/60'
              }`}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-black/40">
                <svg className="w-full h-full p-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" className={visualMode === 'token' ? 'stroke-purple-400' : 'stroke-gray-400'} />
                  <circle cx="12" cy="12" r="4" className={visualMode === 'token' ? 'stroke-purple-400' : 'stroke-gray-400'} />
                </svg>
              </div>
              <span className={`text-[10px] font-mono ${visualMode === 'token' ? 'text-white' : 'text-gray-500'}`}>
                Token
              </span>
              {visualMode === 'token' && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-purple-400 rounded-full" />
              )}
            </button>

            {/* Mandala Preview */}
            <button
              onClick={() => setVisualMode('mandala')}
              className={`relative group flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                visualMode === 'mandala'
                  ? 'bg-white/10 border-white scale-105'
                  : 'bg-black/40 border-white/20 hover:border-white/50 hover:bg-black/60'
              }`}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-black/40">
                <svg className="w-full h-full p-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" className={visualMode === 'mandala' ? 'stroke-green-400' : 'stroke-gray-400'} />
                  <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" className={visualMode === 'mandala' ? 'stroke-green-400' : 'stroke-gray-400'} />
                </svg>
              </div>
              <span className={`text-[10px] font-mono ${visualMode === 'mandala' ? 'text-white' : 'text-gray-500'}`}>
                Mandala
              </span>
              {visualMode === 'mandala' && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-green-400 rounded-full" />
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
