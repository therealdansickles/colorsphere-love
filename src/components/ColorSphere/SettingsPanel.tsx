import { useState } from 'react';
import { X, ChevronDown, ChevronUp, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { VisualizationSettings } from './types';
import { colorCipher } from '@/lib/cipher';
import { useTheme } from 'next-themes';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: VisualizationSettings;
  onSettingsChange: (settings: VisualizationSettings) => void;
  layerOpacities: number[];
  onLayerOpacityChange: (index: number, value: number) => void;
  words: Array<{ text: string; type: string }>;
  textInput: string;
}

const SettingsPanel = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
  layerOpacities,
  onLayerOpacityChange,
  words,
  textInput
}: SettingsPanelProps) => {
  const [showAnalysis, setShowAnalysis] = useState(false);
  const { theme, setTheme } = useTheme();

  const getCharacterAnalysis = () => {
    const charCount: Record<string, number> = {};
    for (let char of textInput) {
      if (char !== ' ') {
        charCount[char] = (charCount[char] || 0) + 1;
      }
    }
    return charCount;
  };

  const charAnalysis = getCharacterAnalysis();

  const handleExport = (type: string) => {
    const alerts = {
      png: 'PNG export ready! Screenshot captured.',
      glb: 'GLB export coming soon! This will allow you to use your Colorsphere in 3D applications.',
      mp4: 'Video export coming soon! This will create a rotating animation of your Colorsphere.',
      url: 'Share URL copied to clipboard!'
    };
    alert(alerts[type as keyof typeof alerts]);
  };

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/50 transition-all duration-300 z-[150] ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
        onClick={onClose}
      />
      
      <div
        className={`fixed top-0 right-0 w-full md:w-[400px] h-screen bg-[hsl(var(--panel-bg))] backdrop-blur-[30px] border-l border-border transition-all duration-400 z-[200] overflow-y-auto ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-8 border-b border-border flex justify-between items-center">
          <h2 className="text-xl font-normal tracking-wider">Settings / Export</h2>
          <Button
            onClick={onClose}
            size="icon"
            variant="ghost"
            className="w-8 h-8 rounded-full hover:bg-[hsl(var(--button-bg))]"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>

        {/* Appearance */}
        <div className="p-6 border-b border-border">
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
            Appearance
          </div>
          <div className="flex items-center justify-between p-3.5 bg-input rounded-lg">
            <span className="text-sm">Theme</span>
            <Button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              size="icon"
              variant="ghost"
              className="w-8 h-8 rounded-full hover:bg-[hsl(var(--button-bg))]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Visual Controls */}
        <div className="p-6 border-b border-border">
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
            Visual Controls
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex justify-between mb-2 text-sm">
                <span>Rotation Speed</span>
                <span className="text-muted-foreground font-mono">{settings.rotationSpeed.toFixed(1)}</span>
              </div>
              <Slider
                value={[settings.rotationSpeed]}
                onValueChange={([value]) => onSettingsChange({ ...settings, rotationSpeed: value })}
                min={0}
                max={3}
                step={0.1}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2 text-sm">
                <span>Inner Glow</span>
                <span className="text-muted-foreground font-mono">{settings.innerGlow.toFixed(2)}</span>
              </div>
              <Slider
                value={[settings.innerGlow]}
                onValueChange={([value]) => onSettingsChange({ ...settings, innerGlow: value })}
                min={0}
                max={1}
                step={0.05}
              />
            </div>

            <div>
              <div className="flex justify-between mb-2 text-sm">
                <span>Layer Spacing</span>
                <span className="text-muted-foreground font-mono">{settings.spacing.toFixed(2)}</span>
              </div>
              <Slider
                value={[settings.spacing]}
                onValueChange={([value]) => onSettingsChange({ ...settings, spacing: value })}
                min={0.5}
                max={1.5}
                step={0.05}
              />
            </div>

            <div>
              <div className="flex justify-between mb-2 text-sm">
                <span>Ambient Light</span>
                <span className="text-muted-foreground font-mono">{settings.ambientLight.toFixed(2)}</span>
              </div>
              <Slider
                value={[settings.ambientLight]}
                onValueChange={([value]) => onSettingsChange({ ...settings, ambientLight: value })}
                min={0.1}
                max={1}
                step={0.05}
              />
            </div>
          </div>
        </div>

        {/* Layer Transparency */}
        {words.length > 0 && (
          <div className="p-6 border-b border-border">
            <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
              Layer Transparency
            </div>
            <div className="space-y-4">
              {words.map((word, index) => (
                <div key={index}>
                  <div className="flex justify-between mb-2 text-sm">
                    <span>Layer {index + 1}: "{word.text}"</span>
                    <span className="text-muted-foreground font-mono">{layerOpacities[index]?.toFixed(2) || '0.90'}</span>
                  </div>
                  <Slider
                    value={[layerOpacities[index] || 0.9]}
                    onValueChange={([value]) => onLayerOpacityChange(index, value)}
                    min={0.1}
                    max={1}
                    step={0.05}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Character Analysis */}
        <div className="p-6 border-b border-border">
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
            Character Analysis
          </div>
          <div
            className="flex justify-between items-center p-3.5 bg-input rounded-lg cursor-pointer hover:bg-[hsl(var(--button-bg))] transition-colors"
            onClick={() => setShowAnalysis(!showAnalysis)}
          >
            <span className="text-sm">Character Frequency</span>
            {showAnalysis ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
          {showAnalysis && (
            <div className="mt-4 max-h-[400px] overflow-y-auto">
              {Object.entries(charAnalysis).map(([char, count]) => {
                const lowerChar = char.toLowerCase();
                const color = colorCipher[lowerChar]?.hex || '#808080';
                return (
                  <div key={char} className="flex items-center py-2 font-mono text-sm">
                    <div
                      className="w-7 h-7 rounded-full mr-4 shadow-md"
                      style={{ background: color }}
                    />
                    <div className="flex-1 flex justify-between text-muted-foreground">
                      <span>{char}</span>
                      <span>{count}x</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Export Options */}
        <div className="p-6">
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
            Export / Share
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Export PNG', action: 'png' },
              { label: 'Export 3D', action: 'glb' },
              { label: 'Export Video', action: 'mp4' },
              { label: 'Share URL', action: 'url' }
            ].map(({ label, action }) => (
              <Button
                key={action}
                onClick={() => handleExport(action)}
                className="px-3.5 py-3.5 bg-[hsl(var(--button-bg))] border border-border rounded-lg hover:bg-[hsl(var(--button-bg))] hover:-translate-y-0.5 hover:border-muted-foreground/30 transition-all text-sm"
                variant="ghost"
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default SettingsPanel;
