import { VisualizationMode } from './types';
import { Button } from '@/components/ui/button';

interface ModeSwitcherProps {
  currentMode: VisualizationMode;
  onModeChange: (mode: VisualizationMode) => void;
}

const ModeSwitcher = ({ currentMode, onModeChange }: ModeSwitcherProps) => {
  const modes: { value: VisualizationMode; label: string }[] = [
    { value: 'sphere', label: 'Spheres' },
    { value: 'token', label: 'Token' },
    { value: 'mandala', label: 'Mandala' }
  ];

  return (
    <div className="absolute bottom-8 sm:bottom-12 left-1/2 -translate-x-1/2 flex gap-1 glass-panel-subtle p-1.5 rounded-full backdrop-blur-xl z-10">
      {modes.map(({ value, label }) => (
        <button
          key={value}
          onClick={() => onModeChange(value)}
          className={`relative px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 min-h-[44px] rounded-full text-xs sm:text-sm font-medium transition-all duration-300 touch-manipulation ${
            currentMode === value
              ? 'text-white scale-105'
              : 'text-muted-foreground hover:text-foreground hover:scale-105'
          }`}
        >
          {currentMode === value && (
            <div className="absolute inset-0 gradient-canonical animate-gradient-drift rounded-full -z-10" />
          )}
          <span className="relative z-10">{label}</span>
        </button>
      ))}
    </div>
  );
};

export default ModeSwitcher;
