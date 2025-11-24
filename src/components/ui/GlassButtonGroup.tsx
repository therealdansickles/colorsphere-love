import { ReactNode } from 'react';

export interface GlassButtonOption<T = string> {
  label: string | ReactNode;
  value: T;
  discount?: number; // Optional discount percentage
}

interface GlassButtonGroupProps<T = string> {
  options: GlassButtonOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * GlassButtonGroup - V3.3 segmented control
 * Replaces native select elements with glass aesthetic
 */
export function GlassButtonGroup<T = string>({
  options,
  value,
  onChange,
  className = '',
}: GlassButtonGroupProps<T>) {
  return (
    <div className={`glass-panel p-1 rounded-full inline-flex gap-1 ${className}`}>
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={String(option.value)}
            onClick={() => onChange(option.value)}
            className={`px-4 py-2 rounded-full font-mono text-xs transition-all relative ${
              isActive
                ? 'bg-white text-black font-bold'
                : 'hover:bg-white/10 text-white/70'
            }`}
          >
            <span className="relative z-10">{option.label}</span>
            {option.discount && option.discount > 0 && (
              <span className={`absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold ${
                isActive
                  ? 'bg-green-500 text-white'
                  : 'bg-green-400/20 text-green-400'
              }`}>
                -{option.discount}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Vertical variant for different layouts
interface GlassButtonGroupVerticalProps<T = string> extends GlassButtonGroupProps<T> {
  vertical?: boolean;
}

export function GlassButtonGroupVertical<T = string>({
  options,
  value,
  onChange,
  className = '',
  vertical = false
}: GlassButtonGroupVerticalProps<T>) {
  return (
    <div className={`glass-panel p-1 rounded-2xl inline-flex ${vertical ? 'flex-col' : 'flex-row'} gap-1 ${className}`}>
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={String(option.value)}
            onClick={() => onChange(option.value)}
            className={`px-4 py-2 ${vertical ? 'rounded-xl' : 'rounded-full'} font-mono text-xs transition-all relative ${
              isActive
                ? 'bg-white text-black font-bold'
                : 'hover:bg-white/10 text-white/70'
            }`}
          >
            <span className="relative z-10">{option.label}</span>
            {option.discount && option.discount > 0 && (
              <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[8px] font-bold ${
                isActive
                  ? 'bg-green-500 text-white'
                  : 'bg-green-400/20 text-green-400'
              }`}>
                -{option.discount}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default GlassButtonGroup;
