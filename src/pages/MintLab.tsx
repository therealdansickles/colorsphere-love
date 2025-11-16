import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isContractsConfigured, getContractStatus } from '@/lib/contracts/isDeployed';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { useCheckAvailability } from '@/hooks/usePhraseRegistry';
import { hashPhrase } from '@/lib/cipher';
import { formatEther } from 'viem';

export default function MintLab() {
  const [phrase, setPhrase] = useState('');
  const contractsReady = isContractsConfigured();
  const { ready: privyReady, authenticated } = useSafePrivy();

  // Generate phrase ID for contract queries
  const phraseId = useMemo(() => {
    if (!phrase.trim()) return undefined;
    return hashPhrase(phrase.trim()) as `0x${string}`;
  }, [phrase]);

  // Query contract state
  const { data: price, isLoading: isPriceLoading } = useGetPrice(phrase.trim() || undefined);
  const { data: isAvailable, isLoading: isAvailabilityLoading } = useCheckAvailability(phraseId);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-6 p-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Mint Your Cipher</h1>
          <p className="text-muted-foreground">
            Enter a phrase to mint your unique Colorsphere cipher
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="phrase" className="text-sm font-medium text-foreground">
              Cipher Phrase
            </label>
            <Input
              id="phrase"
              type="text"
              placeholder="Enter your phrase..."
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              className="w-full"
            />
            
            {/* Contract state display */}
            {contractsReady && phrase.trim() && (
              <div className="space-y-1 text-xs">
                {isPriceLoading || isAvailabilityLoading ? (
                  <p className="text-muted-foreground">Checking blockchain...</p>
                ) : (
                  <>
                    {isAvailable !== undefined && (
                      <p className={isAvailable ? "text-green-600" : "text-red-600"}>
                        {isAvailable ? "✓ Available" : "✗ Already registered"}
                      </p>
                    )}
                    {price !== undefined && (
                      <p className="text-muted-foreground">
                        Price: {formatEther(price)} ETH
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {!privyReady ? (
            <div className="w-full py-3 text-center text-sm text-muted-foreground">
              Loading wallet connection...
            </div>
          ) : !authenticated ? (
            <div className="space-y-2">
              <PrivyAuthButton />
              <p className="text-xs text-center text-muted-foreground">
                Connect your wallet to mint
              </p>
            </div>
          ) : (
            <>
              <Button
                className="w-full"
                disabled={
                  !contractsReady || 
                  !phrase.trim() || 
                  isAvailable === false ||
                  isPriceLoading ||
                  isAvailabilityLoading
                }
                onClick={() => {
                  console.log('Mint clicked:', phrase, { price, isAvailable });
                  // Registration flow will be added in next step
                }}
              >
                {!contractsReady 
                  ? 'Contracts Not Deployed'
                  : isAvailable === false
                  ? 'Already Registered'
                  : 'Mint Cipher'}
              </Button>

              <div className="text-center">
                <p className="text-xs text-muted-foreground">
                  {getContractStatus()}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="text-center">
          <a href="/" className="text-sm text-primary hover:underline">
            ← Back to Home
          </a>
        </div>
      </div>
    </main>
  );
}
