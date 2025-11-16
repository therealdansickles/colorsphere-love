import { useState, useEffect, useRef } from 'react';
import { parseTextToWords } from '@/lib/cipher';
import { VisualizationMode, VisualizationSettings } from './types';
import { useAnalytics } from '@/hooks/useAnalytics';
import Header from './Header';
import TextInputWithAvailability from './TextInputWithAvailability';
import ThreeCanvas from './ThreeCanvas';
import ModeSwitcher from './ModeSwitcher';
import TopControls from './TopControls';
import SettingsPanel from './SettingsPanel';
import FullscreenButton from './FullscreenButton';

console.log('[ColorSphere] component loaded');
const ColorSphere = () => {
  console.log('[ColorSphere] rendering');
  const [text, setText] = useState('Hello World');
  const [mode, setMode] = useState<VisualizationMode>('sphere');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  const { trackTextInput, trackModeChange } = useAnalytics();
  const textDebounceRef = useRef<NodeJS.Timeout>();
  const [settings, setSettings] = useState<VisualizationSettings>({
    sphere: {
      rotationSpeed: 1.0,
      innerGlow: 0.3,
      spacing: 0.8,
      ambientLight: 0.5
    },
    token: {
      rotationSpeed: 1.0,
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
  });

  const words = parseTextToWords(text);

  // Track text changes with debounce
  useEffect(() => {
    if (textDebounceRef.current) {
      clearTimeout(textDebounceRef.current);
    }
    
    textDebounceRef.current = setTimeout(() => {
      if (text && text !== 'Hello World') {
        trackTextInput(text);
      }
    }, 2000);

    return () => {
      if (textDebounceRef.current) {
        clearTimeout(textDebounceRef.current);
      }
    };
  }, [text, trackTextInput]);

  // Track mode changes
  useEffect(() => {
    trackModeChange(mode);
  }, [mode, trackModeChange]);

  const handleLayerOpacityChange = (index: number, value: number) => {
    setLayerOpacities(prev => {
      const newOpacities = [...prev];
      newOpacities[index] = value;
      return newOpacities;
    });
  };

  return (
    <div className="min-h-screen overflow-hidden relative flex flex-col items-center">
      <Header />
      <TextInputWithAvailability value={text} onChange={setText} />
      <ThreeCanvas
        text={text}
        mode={mode}
        settings={settings}
        layerOpacities={layerOpacities}
        onLayerOpacitiesInit={setLayerOpacities}
      />
      <ModeSwitcher currentMode={mode} onModeChange={setMode} />
      <TopControls onSettingsClick={() => setSettingsOpen(true)} />
      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={mode}
        settings={settings}
        onSettingsChange={setSettings}
        layerOpacities={layerOpacities}
        onLayerOpacityChange={handleLayerOpacityChange}
        words={words}
        textInput={text}
      />
      <FullscreenButton />
      
      <div className="fixed bottom-4 left-4 text-xs text-text-tertiary opacity-50 hover:opacity-100 transition-opacity hidden sm:block">
        Press ? for shortcuts
      </div>
    </div>
  );
};

export default ColorSphere;
