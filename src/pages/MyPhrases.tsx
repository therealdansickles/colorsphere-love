import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useUserCiphers } from '@/hooks/useUserCiphers';
import { CipherCard } from '@/components/Cipher/CipherCard';
import { MainNav } from '@/components/Navigation/MainNav';

export default function MyPhrases() {
  const { authenticated } = usePrivy();
  const { wallets } = useWallets();
  const navigate = useNavigate();
  const activeWallet = wallets[0];

  const { data: ciphers, isLoading } = useUserCiphers(activeWallet?.address);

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
          Back to Mint Lab
        </Button>

        <div className="mb-12">
          <h1 className="font-display text-5xl sm:text-6xl mb-4 bg-gradient-to-r from-[hsl(var(--gradient-red))] via-[hsl(var(--gradient-yellow))] to-[hsl(var(--gradient-cyan))] bg-clip-text text-transparent">
            My Ciphers
          </h1>
          <p className="text-foreground/60 text-lg">
            {activeWallet?.address 
              ? `${activeWallet.address.slice(0, 6)}...${activeWallet.address.slice(-4)}`
              : 'Connect your wallet to view your collection'
            }
          </p>
        </div>

        {!authenticated ? (
          <Card className="glass-panel p-16 text-center">
            <div className="max-w-md mx-auto space-y-4">
              <h3 className="font-display text-2xl text-foreground">
                Connect Your Wallet
              </h3>
              <p className="text-foreground/60">
                Sign in to view your cipher collection
              </p>
            </div>
          </Card>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-foreground/40" />
          </div>
        ) : !ciphers || ciphers.length === 0 ? (
          <Card className="glass-panel p-16 text-center">
            <div className="max-w-md mx-auto space-y-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[hsl(var(--gradient-red))] to-[hsl(var(--gradient-cyan))] opacity-20 mx-auto" />
              <div>
                <h3 className="font-display text-2xl text-foreground mb-2">
                  No Ciphers Yet
                </h3>
                <p className="text-foreground/60">
                  Mint your first cipher to see it here
                </p>
              </div>
              <Button 
                onClick={() => navigate('/mint')} 
                variant="gradient"
                className="mt-4"
              >
                Mint Your First Cipher
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ciphers.map((cipher) => (
              <CipherCard 
                key={cipher.id} 
                cipher={cipher}
                onRenew={() => {
                  // TODO: Implement renewal flow
                  console.log('Renew cipher:', cipher.id);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );
}
