import { useState, useMemo } from 'react';
import { MainNav } from '@/components/Navigation/MainNav';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CipherCard } from '@/components/Cipher/CipherCard';
import { useAllCiphers } from '@/hooks/useUserCiphers';
import { Loader2, Search, TrendingUp, Clock, Sparkles } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type UserCipher = Tables<'user_ciphers'>;
type SortMode = 'recent' | 'expiring' | 'oldest';

export default function Explore() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  
  const { data: allCiphers, isLoading } = useAllCiphers(100);

  // Filter and sort ciphers
  const filteredCiphers = useMemo(() => {
    if (!allCiphers) return [];

    let filtered = allCiphers;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(cipher => 
        cipher.phrase.toLowerCase().includes(query)
      );
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      switch (sortMode) {
        case 'recent':
          return new Date(b.minted_at).getTime() - new Date(a.minted_at).getTime();
        case 'expiring':
          return new Date(a.expiry_at).getTime() - new Date(b.expiry_at).getTime();
        case 'oldest':
          return new Date(a.minted_at).getTime() - new Date(b.minted_at).getTime();
        default:
          return 0;
      }
    });

    return sorted;
  }, [allCiphers, searchQuery, sortMode]);

  const stats = useMemo(() => {
    if (!allCiphers) return { total: 0, active: 0, expired: 0 };
    
    const now = Date.now();
    const active = allCiphers.filter(c => new Date(c.expiry_at).getTime() > now).length;
    const expired = allCiphers.length - active;
    
    return {
      total: allCiphers.length,
      active,
      expired
    };
  }, [allCiphers]);

  return (
    <>
      <MainNav variant="dark" />
      
      <main className="min-h-screen bg-[hsl(var(--background-charcoal))] relative overflow-hidden pt-16">
        {/* Vignette overlay */}
        <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,hsl(var(--background-charcoal))_100%)] pointer-events-none" />
        
        <div className="relative container mx-auto px-4 py-12 max-w-7xl">
          {/* Header */}
          <div className="mb-12">
            <h1 className="font-display text-5xl sm:text-6xl mb-4 bg-gradient-to-r from-[hsl(var(--gradient-red))] via-[hsl(var(--gradient-yellow))] to-[hsl(var(--gradient-cyan))] bg-clip-text text-transparent">
              Explore Ciphers
            </h1>
            <p className="text-foreground/60 text-lg mb-8">
              Discover unique color languages minted by the community
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 max-w-2xl mb-8">
              <Card className="glass-panel p-4 text-center">
                <div className="text-2xl font-display font-bold gradient-canonical-text mb-1">
                  {stats.total}
                </div>
                <div className="text-xs text-foreground/60 uppercase tracking-wider">
                  Total Minted
                </div>
              </Card>
              <Card className="glass-panel p-4 text-center">
                <div className="text-2xl font-display font-bold text-[hsl(var(--gradient-green))] mb-1">
                  {stats.active}
                </div>
                <div className="text-xs text-foreground/60 uppercase tracking-wider">
                  Active
                </div>
              </Card>
              <Card className="glass-panel p-4 text-center">
                <div className="text-2xl font-display font-bold text-foreground/40 mb-1">
                  {stats.expired}
                </div>
                <div className="text-xs text-foreground/60 uppercase tracking-wider">
                  Expired
                </div>
              </Card>
            </div>

            {/* Search & Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
                <Input
                  type="text"
                  placeholder="Search phrases..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 glass-panel border-border/30 bg-background/5 backdrop-blur-xl h-12"
                />
              </div>

              {/* Sort buttons */}
              <div className="flex gap-2">
                <Button
                  variant={sortMode === 'recent' ? 'default' : 'outline'}
                  onClick={() => setSortMode('recent')}
                  className="glass-panel"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Recent
                </Button>
                <Button
                  variant={sortMode === 'expiring' ? 'default' : 'outline'}
                  onClick={() => setSortMode('expiring')}
                  className="glass-panel"
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Expiring
                </Button>
                <Button
                  variant={sortMode === 'oldest' ? 'default' : 'outline'}
                  onClick={() => setSortMode('oldest')}
                  className="glass-panel"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Oldest
                </Button>
              </div>
            </div>
          </div>

          {/* Gallery Grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-foreground/40" />
            </div>
          ) : filteredCiphers.length === 0 ? (
            <Card className="glass-panel p-16 text-center">
              <div className="max-w-md mx-auto space-y-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[hsl(var(--gradient-red))] to-[hsl(var(--gradient-cyan))] opacity-20 mx-auto" />
                <div>
                  <h3 className="font-display text-2xl text-foreground mb-2">
                    {searchQuery ? 'No Ciphers Found' : 'No Ciphers Yet'}
                  </h3>
                  <p className="text-foreground/60">
                    {searchQuery 
                      ? 'Try a different search term'
                      : 'Be the first to mint a cipher'
                    }
                  </p>
                </div>
              </div>
            </Card>
          ) : (
            <>
              {/* Results count */}
              <p className="text-sm text-foreground/60 mb-6">
                Showing {filteredCiphers.length} {filteredCiphers.length === 1 ? 'cipher' : 'ciphers'}
              </p>

              {/* Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCiphers.map((cipher) => (
                  <CipherCard 
                    key={cipher.id} 
                    cipher={cipher}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
