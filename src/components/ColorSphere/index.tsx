import { useState, useEffect } from 'react';
import { Globe, Disc, Aperture } from 'lucide-react';
import ThreeCanvas from './ThreeCanvas';
import { VisualizationMode, VisualizationSettings } from './types';
import { useAnalytics } from '@/hooks/useAnalytics';

console.log('[ColorSphere] component loaded');

const ColorSphere = () => {
  // -- STATE --
  const [text, setText] = useState('Colorsphere');
  const [mode, setMode] = useState<VisualizationMode>('sphere');

  // We only need rotationSpeed for V3.3 (Inspection Mode logic)
  // 1.0 = Normal, 0 = Stop/Inspect
  const [rotationSpeed, setRotationSpeed] = useState(1.0);

  // -- ANALYTICS --
  const { trackTextInput, trackModeChange } = useAnalytics();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (text) trackTextInput(text);
    }, 2000);
    return () => clearTimeout(timer);
  }, [text, trackTextInput]);

  useEffect(() => {
    trackModeChange(mode);
  }, [mode, trackModeChange]);


  // -- SETTINGS ADAPTER --
  // The ThreeCanvas expects a 'settings' object to maintain type compatibility
  // We map our single slider to the expected format
  const currentSettings: VisualizationSettings = {
    sphere: { rotationSpeed, innerGlow: 0.3, spacing: 0.8, ambientLight: 0.5 },
    token: { rotationSpeed, tokenThickness: 0.15, metalness: 0.5, glowIntensity: 0.2, ambientLight: 0.8 },
    mandala: { layerSpacing: 0.9, outlineMode: false, petalScale: 1.8, metalness: 0.3, roughness: 0.8, ambientLight: 0.8 }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050505] text-white selection:bg-white/20">

      {/* 3D CANVAS LAYER */}
      <div className="absolute inset-0 z-0">
        <ThreeCanvas
          text={text}
          mode={mode}
          settings={currentSettings}
          layerOpacities={[]} // Legacy prop, ignored by V3 engine
          onLayerOpacitiesInit={() => {}} // Legacy prop
        />
      </div>

      {/* UI OVERLAY LAYER */}
      <div className="relative z-10 w-full h-full flex flex-col justify-between p-6 pointer-events-none">

        {/* HEADER & CONTROLS ROW */}
        <div className="flex justify-between items-start w-full">

          {/* BRANDING (Top Left) */}
          <div className="pointer-events-auto">
            <h1 className="font-bold tracking-widest uppercase text-sm">
              Colorsphere<span className="opacity-50">.xyz</span>
            </h1>
            <div className="mono-label mt-1 text-blue-400">V3.3 // STABILIZED</div>
          </div>

          {/* CONTROLS (Top Right) */}
          <div className="flex flex-col items-end gap-2 pointer-events-auto">

            {/* MODE SWITCHER */}
            <div className="glass-panel flex gap-2 p-2">
              <button
                onClick={() => setMode('sphere')}
                className={`mode-btn ${mode === 'sphere' ? 'active' : ''}`}
                title="Identity (Sphere)"
              >
                <Globe className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMode('token')}
                className={`mode-btn ${mode === 'token' ? 'active' : ''}`}
                title="Asset (Token)"
              >
                <Disc className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMode('mandala')}
                className={`mode-btn ${mode === 'mandala' ? 'active' : ''}`}
                title="Art (Mandala)"
              >
                <Aperture className="w-4 h-4" />
              </button>
            </div>

            {/* SPEED / INSPECT SLIDER */}
            <div className="glass-panel w-full py-3 px-4 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-3">
                <span className="mono-label">SPIN</span>
                <input
                  type="range"
                  min="0"
                  max="2.0"
                  step="0.1"
                  value={rotationSpeed}
                  onChange={(e) => setRotationSpeed(parseFloat(e.target.value))}
                  className="flex-1 cursor-pointer"
                />
              </div>
              {rotationSpeed === 0 && (
                <div className="text-[10px] font-mono text-green-400 tracking-tight text-center animate-pulse">
                  DRAG TO ROTATE • SCROLL TO ZOOM
                </div>
              )}
            </div>
          </div>
        </div>

        {/* INPUT AREA (Bottom Center) */}
        <div className="w-full max-w-md mx-auto pointer-events-auto pb-8">
          <div className="glass-panel flex items-center gap-4 p-4">
            <div className="mono-label text-white/50">INPUT:</div>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              className="bg-transparent border-none outline-none text-white w-full font-mono text-lg placeholder-white/20"
              placeholder="Enter text..."
            />
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]" />
          </div>
          <div className="text-center mt-4">
            <div className="mono-label opacity-30">RENDERED USING ORIGINAL 2021 HEX CIPHER</div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ColorSphere;
