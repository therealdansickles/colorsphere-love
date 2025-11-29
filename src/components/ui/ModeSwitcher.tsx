import { useCallback } from 'react';
import { Globe, Disc, Aperture } from 'lucide-react';
import { useParticles } from '@/contexts/ParticleContext';
import { useToast } from '@/hooks/use-toast';
import { VisualizationMode } from '@/components/ColorSphere/types';

// Mode display names
const MODE_NAMES: Record<VisualizationMode, string> = {
  sphere: 'Sphere',
  token: 'Token',
  mandala: 'Mandala'
};

interface ModeSwitcherProps {
  className?: string;
}

/**
 * ModeSwitcher - Standalone mode selection component for sphere/token/mandala
 *
 * Uses global ParticleContext to control visualization mode.
 * Positioned in the sphere area (left side) of TwoColumnLayout pages.
 */
const ModeSwitcher = ({ className = '' }: ModeSwitcherProps) => {
  const particles = useParticles();
  const { toast } = useToast();

  const handleModeChange = useCallback((mode: VisualizationMode) => {
    if (particles.mode === mode) return;
    particles.setMode(mode);
    toast({
      title: `${MODE_NAMES[mode]} Mode`,
      description: `Visualization switched to ${MODE_NAMES[mode].toLowerCase()}`,
      duration: 1500,
    });
  }, [particles, toast]);

  return (
    <div className={`glass-panel flex gap-1 sm:gap-2 p-1.5 sm:p-2 ${className}`}>
      <button
        onClick={() => handleModeChange('sphere')}
        className={`mode-btn ${particles.mode === 'sphere' ? 'active' : ''}`}
        title="Sphere Mode"
        aria-label="Sphere visualization mode"
      >
        <Globe className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
      </button>
      <button
        onClick={() => handleModeChange('token')}
        className={`mode-btn ${particles.mode === 'token' ? 'active' : ''}`}
        title="Token Mode"
        aria-label="Token visualization mode"
      >
        <Disc className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
      </button>
      <button
        onClick={() => handleModeChange('mandala')}
        className={`mode-btn ${particles.mode === 'mandala' ? 'active' : ''}`}
        title="Mandala Mode"
        aria-label="Mandala visualization mode"
      >
        <Aperture className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
      </button>
    </div>
  );
};

export default ModeSwitcher;
