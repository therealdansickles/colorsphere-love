import { useNavigate } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Lock, Plus } from 'lucide-react';
import { useUserCiphers } from '@/hooks/useUserCiphers';
import { useHasSoulbound } from '@/hooks/useSoulboundColorsphere';
import { CipherCard } from '@/components/Cipher/CipherCard';
import { MainNav } from '@/components/Navigation/MainNav';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { formatDistanceToNow, differenceInDays } from 'date-fns';

export default function MyPhrases() {
  const { authenticated } = useSafePrivy();
  const { address } = useAccount();
  const navigate = useNavigate();

  const { data: ciphers, isLoading: isLoadingCiphers } = useUserCiphers(address);
  const { hasSoulbound, isLoading: isLoadingSoulbound } = useHasSoulbound();

  const isLoading = isLoadingCiphers || isLoadingSoulbound;

  // Calculate stats
  const activeCiphers = ciphers?.filter(c => new Date(c.expiry_at) > new Date()) || [];
  const expiringSoon = ciphers?.filter(c => {
    const daysLeft = differenceInDays(new Date(c.expiry_at), new Date());
    return daysLeft > 0 && daysLeft <= 30;
  }) || [];

  return (
    <>
      <MainNav variant="dark" />

      <div className="min-h-screen bg-[hsl(var(--background-charcoal))] relative overflow-hidden pt-16">
        {/* Vignette overlay */}
        <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,hsl(var(--background-charcoal))_100%)] pointer-events-none" />

        <div className="relative container mx-auto px-4 py-12 max-w-7xl">
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            className="mb-8 text-foreground/70 hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          {/* Header with Stats */}
          <div className="mb-12">
            <h1 className="font-display text-5xl sm:text-6xl mb-4 bg-gradient-to-r from-[hsl(var(--gradient-red))] via-[hsl(var(--gradient-yellow))] to-[hsl(var(--gradient-cyan))] bg-clip-text text-transparent">
              My Library
            </h1>
            <p className="text-foreground/60 text-lg mb-6">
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
                <span className={activeCiphers.length > 0 ? 'text-white' : ''}>
                  {activeCiphers.length} LEASED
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
            <Card className="glass-panel p-16 text-center">
              <div className="max-w-md mx-auto space-y-4">
                <h3 className="font-display text-2xl text-foreground">
                  Connect Your Wallet
                </h3>
                <p className="text-foreground/60 mb-4">
                  Sign in to view your cipher collection
                </p>
                <PrivyAuthButton />
              </div>
            </Card>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-foreground/40" />
            </div>
          ) : (
            <div className="space-y-8">
              {/* Library Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">

                {/* 1. Soulbound Identity Card */}
                {hasSoulbound ? (
                  <div className="group relative aspect-square rounded-xl bg-gray-900 border border-blue-500/30 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-blue-500/60 transition-all">
                    <div className="absolute inset-0 bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors" />
                    <Lock className="w-5 h-5 text-blue-400 mb-2" />
                    <span className="text-[10px] font-mono text-blue-200">IDENTITY</span>
                    <span className="absolute bottom-2 text-[8px] text-gray-500 font-mono">FOREVER</span>
                  </div>
                ) : (
                  <div
                    onClick={() => navigate('/soulbound')}
                    className="group relative aspect-square rounded-xl bg-gray-900 border border-dashed border-blue-500/30 flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-blue-500/60 transition-all"
                  >
                    <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors" />
                    <Plus className="w-5 h-5 text-blue-400 mb-2" />
                    <span className="text-[10px] font-mono text-blue-300">MINT IDENTITY</span>
                    <span className="absolute bottom-2 text-[8px] text-gray-500 font-mono">REQUIRED</span>
                  </div>
                )}

                {/* 2. Leased Colorspheres (Ciphers) */}
                {ciphers?.map((cipher) => {
                  const expiryDate = new Date(cipher.expiry_at);
                  const daysLeft = differenceInDays(expiryDate, new Date());
                  const isExpired = daysLeft <= 0;
                  const isExpiringSoon = daysLeft > 0 && daysLeft <= 30;

                  return (
                    <div
                      key={cipher.id}
                      className={`group relative aspect-square rounded-xl bg-gray-900 border flex flex-col items-center justify-center cursor-pointer transition-all ${
                        isExpired
                          ? 'border-red-500/30 hover:border-red-500/60'
                          : isExpiringSoon
                          ? 'border-orange-400/30 hover:border-orange-400/60'
                          : 'border-white/10 hover:border-white/40'
                      }`}
                    >
                      {/* Color dot based on cipher */}
                      <div
                        className={`w-2 h-2 rounded-full mb-2 ${
                          isExpired
                            ? 'bg-red-500'
                            : isExpiringSoon
                            ? 'bg-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.5)]'
                            : 'bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,0.5)]'
                        }`}
                      />
                      <span className="text-[10px] font-mono text-white uppercase">
                        "{cipher.phrase.length > 8 ? cipher.phrase.slice(0, 8) + '...' : cipher.phrase}"
                      </span>
                      <span className={`absolute bottom-2 text-[8px] font-mono ${
                        isExpired
                          ? 'text-red-400'
                          : isExpiringSoon
                          ? 'text-orange-400 animate-pulse'
                          : 'text-green-400'
                      }`}>
                        {isExpired
                          ? 'EXPIRED'
                          : `EXP: ${daysLeft} DAYS`
                        }
                      </span>
                    </div>
                  );
                })}

                {/* Add New Card */}
                <div
                  onClick={() => navigate('/mint')}
                  className="aspect-square rounded-xl bg-transparent border border-white/5 border-dashed flex flex-col items-center justify-center text-gray-700 gap-2 cursor-pointer hover:border-white/20 hover:text-gray-500 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[8px] font-mono">MINT NEW</span>
                </div>
              </div>

              {/* Empty State */}
              {!hasSoulbound && (!ciphers || ciphers.length === 0) && (
                <Card className="glass-panel p-12 text-center mt-8">
                  <div className="max-w-md mx-auto space-y-6">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 mx-auto flex items-center justify-center">
                      <Lock className="w-8 h-8 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-display text-2xl text-foreground mb-2">
                        Start Your Collection
                      </h3>
                      <p className="text-foreground/60">
                        Mint your Soulbound Identity to unlock the Colorsphere ecosystem
                      </p>
                    </div>
                    <Button
                      onClick={() => navigate('/soulbound')}
                      variant="gradient"
                      className="mt-4"
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      Mint Soulbound Identity
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
