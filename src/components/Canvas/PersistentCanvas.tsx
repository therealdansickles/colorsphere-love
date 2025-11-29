import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { useParticles } from '@/contexts/ParticleContext';
import { VisualizationSettings } from '@/components/ColorSphere/types';

/**
 * PersistentCanvas - Global particle system that never unmounts
 * Lives at App root level, morphs between pages seamlessly
 */
const PersistentCanvas = () => {
  const location = useLocation();
  const particles = useParticles();

  // Interactive pages have 100% opacity, others are ambient (40%)
  const interactivePages = ['/', '/colorlab', '/smoke', '/foundry'];
  const isInteractive = interactivePages.includes(location.pathname);

  // Pages with side panels need the sphere shifted left
  const sidePanelPages = ['/colorlab', '/soulbound'];
  const hasSidePanel = sidePanelPages.includes(location.pathname);

  // Auto-adjust rotation speed based on page type
  useEffect(() => {
    if (!isInteractive) {
      particles.setRotationSpeed(0.2); // Slow ambient drift
    } else {
      particles.setRotationSpeed(1.0); // Active rotation
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInteractive]); // particles.setRotationSpeed is stable (memoized)

  // Map current settings for ThreeCanvas
  const currentSettings: VisualizationSettings = {
    sphere: {
      rotationSpeed: particles.rotationSpeed,
      innerGlow: 0.3,
      spacing: 0.8,
      ambientLight: 0.5
    },
    token: {
      rotationSpeed: particles.rotationSpeed,
      tokenThickness: 0.15,
      metalness: 0.5,
      glowIntensity: 0.2,
      ambientLight: 0.8
    },
    mandala: {
      layerSpacing: 0.9,
      outlineMode: false,
      petalScale: 1.8,
      metalness: 0.3,
      roughness: 0.8,
      ambientLight: 0.8
    }
  };

  return (
    <div
      className={`fixed inset-0 z-0 transition-all duration-1000 pointer-events-none`}
      style={{
        opacity: isInteractive ? particles.opacity : particles.opacity * 0.4,
        // Shift sphere left on pages with side panels (roughly 20% of viewport)
        transform: hasSidePanel ? 'translateX(-20%)' : 'translateX(0)',
      }}
    >
      <ThreeCanvas
        text={particles.text}
        mode={particles.mode}
        settings={currentSettings}
        layerOpacities={[]}
        onLayerOpacitiesInit={() => {}}
        // Phase 2: Decay effects
        decay={particles.decayLevel}
        glitch={particles.glitch}
        flicker={particles.flicker}
        burst={particles.burst}
        searching={particles.searching}
        // Cipher styling
        cipherStyle={particles.cipherStyle}
      />
    </div>
  );
};

export default PersistentCanvas;
