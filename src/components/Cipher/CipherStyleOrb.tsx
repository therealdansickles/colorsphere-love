import { Sparkles } from 'lucide-react';
import { formatEther } from 'viem';
import type { CipherData } from '@/hooks/useCipherRegistry';

interface CipherStyleOrbProps {
  cipher: CipherData;
  onTryOn: (cipherId: number) => void;
  isActive: boolean;
}

/**
 * CipherStyleOrb - Interactive cipher style selector for The Foundry
 * Displays cipher preview with artist info and mint fee
 */
export function CipherStyleOrb({ cipher, onTryOn, isActive }: CipherStyleOrbProps) {
  const handleClick = () => {
    onTryOn(cipher.id);
  };

  // Truncate address for display
  const shortenAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Calculate availability
  const isAvailable = cipher.active && (cipher.maxSupply === BigInt(0) || cipher.totalSupply < cipher.maxSupply);
  const remainingSupply = cipher.maxSupply === BigInt(0)
    ? null
    : Number(cipher.maxSupply - cipher.totalSupply);

  return (
    <button
      onClick={handleClick}
      disabled={!isAvailable}
      className={`flex-shrink-0 glass-panel p-4 rounded-2xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${
        isActive ? 'ring-2 ring-blue-400' : ''
      }`}
    >
      {/* Mini ThreeCanvas preview (placeholder for now) */}
      <div className={`w-24 h-24 rounded-full mb-3 flex items-center justify-center relative overflow-hidden ${
        isAvailable
          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20'
          : 'bg-gray-800/20'
      }`}>
        {/* Placeholder visualization */}
        <Sparkles className={`w-8 h-8 ${isAvailable ? 'text-white/50' : 'text-gray-500/30'}`} />

        {/* Active indicator */}
        {isActive && (
          <div className="absolute inset-0 border-2 border-blue-400 rounded-full animate-pulse" />
        )}

        {/* Sold out overlay */}
        {!isAvailable && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-xs font-mono text-gray-400 uppercase">
              {cipher.active ? 'Sold Out' : 'Inactive'}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="text-center space-y-1">
        {/* Name */}
        <div className="font-bold text-white text-sm truncate max-w-[120px]">
          {cipher.name}
        </div>

        {/* Artist */}
        <div className="text-gray-400 text-xs font-mono">
          by {shortenAddress(cipher.artist)}
        </div>

        {/* Price */}
        <div className="text-blue-400 text-xs font-mono font-bold">
          {formatEther(cipher.claimFee)} ETH
        </div>

        {/* Supply info */}
        {remainingSupply !== null && (
          <div className={`text-[10px] font-mono ${
            remainingSupply === 0
              ? 'text-red-400'
              : remainingSupply < 10
              ? 'text-orange-400'
              : 'text-gray-500'
          }`}>
            {remainingSupply} left
          </div>
        )}

        {/* Royalty badge */}
        {cipher.royaltyBps > 0 && (
          <div className="inline-block px-2 py-0.5 bg-purple-500/20 rounded-full text-[8px] text-purple-400 font-mono">
            {(cipher.royaltyBps / 100).toFixed(1)}% royalty
          </div>
        )}
      </div>
    </button>
  );
}

export default CipherStyleOrb;
