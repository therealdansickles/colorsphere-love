import { useState } from 'react';
import { Input } from '@/components/ui/input';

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

const TextInputSimple = ({ value, onChange }: TextInputProps) => {
  const [showPresets, setShowPresets] = useState(false);

  const handlePresetClick = (preset: string) => {
    onChange(preset);
    setShowPresets(false);
  };

  return (
    <div className="absolute top-20 sm:top-24 md:top-32 left-1/2 -translate-x-1/2 z-10 w-[90%] max-w-[500px]">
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
    </div>
  );
};

export default TextInputSimple;
