import { useState } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, RefreshCw } from 'lucide-react';
import { useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/lib/contracts/addresses';

// Placeholder for now - will need event queries or subgraph in production
const MY_PHRASES_ABI = [] as const;

export default function MyPhrases() {
  const { authenticated } = usePrivy();
  const { wallets } = useWallets();
  const navigate = useNavigate();
  const activeWallet = wallets[0];

  // Placeholder - in production, fetch user's phrases from events or subgraph
  const userPhrases: any[] = [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-background/80">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">My Phrases</h1>
          <p className="text-muted-foreground">
            Manage your registered Colorsphere phrases
          </p>
        </div>

        {!authenticated ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground mb-4">
              Connect your wallet to view your phrases
            </p>
          </Card>
        ) : userPhrases.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground mb-4">
              You haven't registered any phrases yet
            </p>
            <Button onClick={() => navigate('/')} variant="outline">
              Register Your First Phrase
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userPhrases.map((phrase: any, index: number) => (
              <Card key={index} className="p-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg mb-1">{phrase.text}</h3>
                    <p className="text-xs text-muted-foreground">
                      ID: {phrase.id.slice(0, 10)}...
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      Expires: {new Date(phrase.expiry * 1000).toLocaleDateString()}
                    </span>
                  </div>

                  <Button variant="outline" className="w-full" size="sm">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Renew
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
