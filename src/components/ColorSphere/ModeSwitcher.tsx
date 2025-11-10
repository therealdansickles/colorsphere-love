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
    <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-1 bg-[hsl(var(--button-bg))] p-1 rounded-full backdrop-blur-3xl z-10">
      {modes.map(({ value, label }) => (
        <Button
          key={value}
          onClick={() => onModeChange(value)}
          className={`px-6 py-2.5 rounded-full text-sm font-normal transition-all ${
            currentMode === value
              ? 'gradient-primary text-white'
              : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-transparent'
          }`}
          variant="ghost"
        >
          {label}
        </Button>
      ))}
    </div>
  );
};

export default ModeSwitcher;
