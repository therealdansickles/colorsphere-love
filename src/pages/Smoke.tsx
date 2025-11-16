import React from 'react';
import ThreeCanvas from '@/components/ColorSphere/ThreeCanvas';
import { VisualizationSettings, VisualizationMode } from '@/components/ColorSphere/types';

const settings: VisualizationSettings = {
  sphere: { rotationSpeed: 1.0, innerGlow: 0.3, spacing: 0.8, ambientLight: 0.5 },
  token: { rotationSpeed: 1.0, tokenThickness: 0.15, metalness: 0.5, glowIntensity: 0.2, ambientLight: 0.8 },
  mandala: { layerSpacing: 0.9, outlineMode: false, petalScale: 1.8, metalness: 0.3, roughness: 0.8, ambientLight: 0.8 }
};

const Smoke: React.FC = () => {
  const [mode] = React.useState<VisualizationMode>('sphere');
  const [opacities, setOpacities] = React.useState<number[]>([]);
  return (
    <main className="min-h-screen flex items-center justify-center">
      <ThreeCanvas
        text="hello world"
        mode={mode}
        settings={settings}
        layerOpacities={opacities}
        onLayerOpacitiesInit={setOpacities}
      />
    </main>
  );
};

export default Smoke;
