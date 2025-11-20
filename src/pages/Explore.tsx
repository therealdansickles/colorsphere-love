import { useState, useMemo } from 'react';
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
    <div className="h-[calc(100vh-8rem)] overflow-auto px-6 py-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-12">
          <h1 className="text-5xl sm:text-6xl mb-4 font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Explore Ciphers
          </h1>
          <p className="text-gray-400 text-lg mb-8">
            Discover unique color languages minted by the community
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-2xl mb-8">
            <div className="glass-panel p-4 text-center rounded-xl">
              <div className="text-2xl font-bold text-white mb-1">
                {stats.total}
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wider font-mono">
                Total Minted
              </div>
            </div>
            <div className="glass-panel p-4 text-center rounded-xl">
              <div className="text-2xl font-bold text-green-400 mb-1">
                {stats.active}
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wider font-mono">
                Active
              </div>
            </div>
            <div className="glass-panel p-4 text-center rounded-xl">
              <div className="text-2xl font-bold text-red-400 mb-1">
                {stats.expired}
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wider font-mono">
                Expired
              </div>
            </div>
          </div>

          {/* Search and Sort */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="glass-panel flex-1 flex items-center gap-2 px-4 py-3 rounded-xl">
              <Search className="w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ciphers..."
                className="bg-transparent border-none outline-none text-white w-full font-mono placeholder-gray-700"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setSortMode('recent')}
                className={`glass-panel px-4 py-3 rounded-xl flex items-center gap-2 transition-all ${
                  sortMode === 'recent' ? 'bg-white text-black' : 'hover:bg-white/10'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs font-mono">Recent</span>
              </button>
              <button
                onClick={() => setSortMode('expiring')}
                className={`glass-panel px-4 py-3 rounded-xl flex items-center gap-2 transition-all ${
                  sortMode === 'expiring' ? 'bg-white text-black' : 'hover:bg-white/10'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span className="text-xs font-mono">Expiring</span>
              </button>
              <button
                onClick={() => setSortMode('oldest')}
                className={`glass-panel px-4 py-3 rounded-xl flex items-center gap-2 transition-all ${
                  sortMode === 'oldest' ? 'bg-white text-black' : 'hover:bg-white/10'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-mono">Oldest</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
          </div>
        ) : filteredCiphers.length === 0 ? (
          <div className="glass-panel p-12 text-center rounded-3xl">
            <p className="text-gray-400">
              {searchQuery ? 'No ciphers found matching your search.' : 'No ciphers have been minted yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-8">
            {filteredCiphers.map((cipher) => (
              <CipherCard key={cipher.id} cipher={cipher} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
