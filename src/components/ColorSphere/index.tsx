import { useState } from 'react';
import { parseTextToWords } from '@/lib/cipher';
import { VisualizationMode, VisualizationSettings } from './types';
import Header from './Header';
import TextInput from './TextInput';
import ThreeCanvas from './ThreeCanvas';
import ModeSwitcher from './ModeSwitcher';
import TopControls from './TopControls';
import SettingsPanel from './SettingsPanel';
import FullscreenButton from './FullscreenButton';

const ColorSphere = () => {
  const [text, setText] = useState('Hello World');
  const [mode, setMode] = useState<VisualizationMode>('sphere');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layerOpacities, setLayerOpacities] = useState<number[]>([]);
  const [settings, setSettings] = useState<VisualizationSettings>({
    rotationSpeed: 1.0,
    innerGlow: 0.5,
    spacing: 0.8,
    ambientLight: 0.5
  });

  const words = parseTextToWords(text);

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
      <TextInput value={text} onChange={setText} />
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
        settings={settings}
        onSettingsChange={setSettings}
        layerOpacities={layerOpacities}
        onLayerOpacityChange={handleLayerOpacityChange}
        words={words}
        textInput={text}
      />
      <FullscreenButton />
      
      <div className="fixed bottom-4 left-4 text-xs text-text-tertiary opacity-50 hover:opacity-100 transition-opacity">
        Press ? for shortcuts
      </div>
    </div>
  );
};

export default ColorSphere;
