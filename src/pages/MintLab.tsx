import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isContractsConfigured, getContractStatus } from '@/lib/contracts/isDeployed';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import PrivyAuthButton from '@/components/Web3/PrivyAuthButton';

export default function MintLab() {
  const [phrase, setPhrase] = useState('');
  const contractsReady = isContractsConfigured();
  const { ready: privyReady, authenticated } = useSafePrivy();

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
          </div>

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
                disabled={!contractsReady || !phrase.trim()}
                onClick={() => {
                  console.log('Mint clicked:', phrase);
                  // Registration flow will be added in next step
                }}
              >
                {contractsReady ? 'Mint Cipher' : 'Contracts Not Deployed'}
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
