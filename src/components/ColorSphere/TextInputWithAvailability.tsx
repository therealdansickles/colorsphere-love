import { useState, useEffect, useMemo } from 'react';
import { useSafePrivy } from '@/components/Web3/useSafePrivy';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { getPhraseId, validatePhrase } from '@/lib/web3/canonicalize';
import { useCheckAvailability } from '@/hooks/usePhraseRegistry';
import { useGetPrice } from '@/hooks/usePriceOracle';
import { formatEther } from 'viem';
import RegistrationModal from '@/components/Web3/RegistrationModal';

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
}

const presets = [
  'Hello World',
  'Satoshi Nakamoto',
  '0x742d35Cc6634C0532925a3b844Bc',
  'To be or not to be',
];

const TextInputWithAvailability = ({ value, onChange }: TextInputProps) => {
  const { authenticated } = useSafePrivy();
  const [showPresets, setShowPresets] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [debouncedValue, setDebouncedValue] = useState(value);

  const validation = useMemo(() => validatePhrase(value), [value]);
  const phraseId = useMemo(
    () => (validation.valid ? getPhraseId(value) : undefined),
    [value, validation.valid]
  );

  const { data: isAvailable, isLoading: checkingAvailability } = useCheckAvailability(phraseId);
  const { data: price, isLoading: fetchingPrice } = useGetPrice(
    validation.valid ? value : undefined
  );

  // Check if contracts are deployed
  const contractsDeployed = price !== undefined || isAvailable !== undefined;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, 500);
    return () => clearTimeout(timer);
  }, [value]);

  const handlePresetClick = (preset: string) => {
    onChange(preset);
    setShowPresets(false);
  };

  const showAvailability = value.length > 0 && validation.valid;
  const canRegister = authenticated && isAvailable && price && !checkingAvailability;

  return (
    <>
      <div className="absolute top-20 sm:top-24 md:top-32 left-1/2 -translate-x-1/2 z-10 w-[90%] max-w-[500px]">
        <div className="relative space-y-2">
          <div className="relative">
            <Input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Enter your phrase..."
              className="w-full px-4 py-3 sm:py-3.5 bg-input border border-border rounded-full text-sm sm:text-base text-center backdrop-blur-lg transition-all focus:bg-[hsl(var(--button-bg))] focus:border-muted-foreground/30"
            />
            <span
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer text-sm transition-colors hover:text-foreground"
              onClick={() => setShowPresets(!showPresets)}
            >
              ▼
            </span>

            {showPresets && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-[hsl(var(--panel-bg))] border border-border rounded-xl p-2 backdrop-blur-3xl shadow-xl z-50">
                {presets.map((preset, index) => (
                  <div
                    key={index}
                    className="px-3 py-3 cursor-pointer rounded-lg transition-all text-muted-foreground hover:bg-[hsl(var(--button-bg))] hover:text-foreground text-sm touch-manipulation"
                    onClick={() => handlePresetClick(preset)}
                  >
                    {preset}
                  </div>
                ))}
              </div>
            )}
          </div>

          {showAvailability && !contractsDeployed && (
            <div className="bg-[hsl(var(--panel-bg))] border border-border rounded-2xl p-4 backdrop-blur-3xl">
              <p className="text-xs text-muted-foreground text-center">
                Minting will be available once contracts are deployed to Base Sepolia
              </p>
            </div>
          )}

          {showAvailability && contractsDeployed && (
            <div className="bg-[hsl(var(--panel-bg))] border border-border rounded-2xl p-4 backdrop-blur-3xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {checkingAvailability ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Checking...</span>
                    </>
                  ) : isAvailable ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-medium text-green-500">Available</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-500" />
                      <span className="text-sm font-medium text-red-500">Taken</span>
                    </>
                  )}
                </div>

                {price && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Price: </span>
                    <span className="font-medium">{formatEther(price)} ETH</span>
                  </div>
                )}
              </div>

              {canRegister && (
                <Button
                  onClick={() => setShowRegistration(true)}
                  className="w-full gradient-primary text-white"
                  size="sm"
                >
                  Register Phrase
                </Button>
              )}

              {!authenticated && isAvailable && (
                <p className="text-xs text-muted-foreground text-center">
                  Connect wallet to register
                </p>
              )}
            </div>
          )}

          {!validation.valid && value.length > 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-3 backdrop-blur-3xl">
              <p className="text-xs text-destructive text-center">{validation.error}</p>
            </div>
          )}
        </div>
      </div>

      {canRegister && price && (
        <RegistrationModal
          open={showRegistration}
          onOpenChange={setShowRegistration}
          phrase={value}
          price={price}
        />
      )}
    </>
  );
};

export default TextInputWithAvailability;
