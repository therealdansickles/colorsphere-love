import { useState, useEffect } from 'react';
import { Loader2, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { useRenewPhrase } from '@/hooks/useColorsphereController';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { useParticles } from '@/contexts/ParticleContext';
import { GlassButtonGroup } from '@/components/ui/GlassButtonGroup';
import { formatEther } from 'viem';
import { differenceInDays, addYears, format } from 'date-fns';

interface RenewalPanelProps {
  phrase: string;
  currentExpiry: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

// Duration options matching MintLab
const DURATION_OPTIONS = [
  { label: '1y', value: '31536000', years: 1, discount: 0 },
  { label: '2y', value: '63072000', years: 2, discount: 5 },
  { label: '5y', value: '157680000', years: 5, discount: 15 },
  { label: '10y', value: '315360000', years: 10, discount: 25 },
];

export default function RenewalPanel({ phrase, currentExpiry, onSuccess, onClose }: RenewalPanelProps) {
  const [durationSeconds, setDurationSeconds] = useState('31536000');
  const [showSuccess, setShowSuccess] = useState(false);
  const particles = useParticles();

  const { renew, isPending, isSuccess, error } = useRenewPhrase();
  const { data: price, isLoading: isPriceLoading } = useGetPrice(phrase, BigInt(durationSeconds));

  // Calculate expiry info
  const expiryDate = new Date(currentExpiry);
  const daysLeft = differenceInDays(expiryDate, new Date());
  const selectedOption = DURATION_OPTIONS.find(o => o.value === durationSeconds);
  const newExpiryDate = addYears(expiryDate, selectedOption?.years || 1);

  // Handle successful renewal
  useEffect(() => {
    if (isSuccess) {
      setShowSuccess(true);

      // Trigger stabilization animation
      triggerStabilization();

      // Notify parent after animation
      setTimeout(() => {
        onSuccess?.();
      }, 2000);
    }
  }, [isSuccess, onSuccess]);

  // Stabilization animation: rapidly reset decay effects
  const triggerStabilization = () => {
    // First, ensure decay is at max for dramatic effect
    particles.enableDecay(true, 0.8);
    particles.enableGlitch(true);

    // Then rapidly stabilize
    setTimeout(() => {
      particles.enableGlitch(false);
      particles.enableDecay(true, 0.4);
    }, 200);

    setTimeout(() => {
      particles.enableDecay(true, 0.2);
    }, 400);

    setTimeout(() => {
      particles.enableDecay(false);
      particles.enableFlicker(false);
    }, 600);
  };

  const handleRenew = async () => {
    if (!price) return;
    await renew(phrase, BigInt(durationSeconds), price);
  };

  if (showSuccess) {
    return (
      <div className="space-y-6 text-center py-8">
        <div className="w-16 h-16 rounded-full bg-green-500/20 mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-400" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-green-400">Renewal Successful!</h3>
          <p className="text-gray-400 text-sm mt-2">
            "{phrase}" is now valid until {format(newExpiryDate, 'MMM d, yyyy')}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 text-blue-400 text-sm">
          <Sparkles className="w-4 h-4" />
          <span>Cipher stabilized</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Status */}
      <div className="glass-panel p-4 rounded-xl space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-gray-400 uppercase">Current Status</span>
          <span className={`text-xs font-mono ${daysLeft <= 7 ? 'text-orange-400' : 'text-gray-400'}`}>
            {daysLeft <= 0 ? 'EXPIRED' : `${daysLeft} days left`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-500" />
          <span className="text-sm text-gray-300">
            Expires: {format(expiryDate, 'MMM d, yyyy')}
          </span>
        </div>
      </div>

      {/* Duration Selector */}
      <div className="space-y-3">
        <label className="text-xs font-mono text-gray-400 uppercase">Extend Duration</label>
        <GlassButtonGroup
          options={DURATION_OPTIONS}
          value={durationSeconds}
          onChange={setDurationSeconds}
        />
      </div>

      {/* New Expiry Preview */}
      <div className="glass-panel p-4 rounded-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-gray-400 uppercase">New Expiry</span>
          <span className="text-sm text-green-400 font-mono">
            {format(newExpiryDate, 'MMM d, yyyy')}
          </span>
        </div>
        {selectedOption && selectedOption.discount > 0 && (
          <div className="text-xs text-green-400 mt-1">
            {selectedOption.discount}% multi-year discount applied
          </div>
        )}
      </div>

      {/* Price & Action */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <span className="text-xs font-mono text-gray-400 uppercase">Renewal Cost</span>
          {isPriceLoading ? (
            <span className="text-sm text-gray-400">Calculating...</span>
          ) : price ? (
            <span className="text-lg font-bold text-white">{formatEther(price)} ETH</span>
          ) : (
            <span className="text-sm text-red-400">Error loading price</span>
          )}
        </div>

        <button
          onClick={handleRenew}
          disabled={isPending || isPriceLoading || !price}
          className="w-full px-6 py-4 bg-white text-black font-bold rounded-full hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {isPending ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Confirming...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5" />
              Renew Lease
            </span>
          )}
        </button>

        {error && (
          <p className="text-xs text-red-400 text-center">
            {error.message || 'Transaction failed. Please try again.'}
          </p>
        )}
      </div>
    </div>
  );
}
