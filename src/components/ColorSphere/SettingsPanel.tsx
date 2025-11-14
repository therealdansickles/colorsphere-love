import { useState } from 'react';
import { X, ChevronDown, ChevronUp, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { VisualizationSettings, VisualizationMode } from './types';
import { colorCipher } from '@/lib/cipher';
import { useTheme } from 'next-themes';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useToast } from '@/hooks/use-toast';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  mode: VisualizationMode;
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
  mode,
  settings,
  onSettingsChange,
  layerOpacities,
  onLayerOpacityChange,
  words,
  textInput
}: SettingsPanelProps) => {
  const [showAnalysis, setShowAnalysis] = useState(false);
  const { theme, setTheme } = useTheme();
  const { trackExport } = useAnalytics();
  const { toast } = useToast();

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
    // Track the export
    trackExport(type, textInput, mode, settings);
    
    const messages = {
      png: 'PNG export ready! Screenshot captured.',
      glb: 'GLB export coming soon! This will allow you to use your Colorsphere in 3D applications.',
      mp4: 'Video export coming soon! This will create a rotating animation of your Colorsphere.',
      url: 'Share URL copied to clipboard!'
    };
    
    toast({
      title: 'Export',
      description: messages[type as keyof typeof messages],
    });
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

        {/* Sphere Controls */}
        {mode === 'sphere' && (
          <div className="p-6 border-b border-border">
            <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
              Sphere Controls
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Rotation Speed</span>
                  <span className="text-muted-foreground font-mono">{settings.sphere.rotationSpeed.toFixed(1)}</span>
                </div>
                <Slider
                  value={[settings.sphere.rotationSpeed]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, sphere: { ...settings.sphere, rotationSpeed: value } })}
                  min={0}
                  max={3}
                  step={0.1}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Inner Glow</span>
                  <span className="text-muted-foreground font-mono">{settings.sphere.innerGlow.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.sphere.innerGlow]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, sphere: { ...settings.sphere, innerGlow: value } })}
                  min={0}
                  max={1.5}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Layer Spacing</span>
                  <span className="text-muted-foreground font-mono">{settings.sphere.spacing.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.sphere.spacing]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, sphere: { ...settings.sphere, spacing: value } })}
                  min={0.5}
                  max={1.5}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Ambient Light</span>
                  <span className="text-muted-foreground font-mono">{settings.sphere.ambientLight.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.sphere.ambientLight]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, sphere: { ...settings.sphere, ambientLight: value } })}
                  min={0.1}
                  max={1}
                  step={0.05}
                />
              </div>
            </div>
          </div>
        )}

        {/* Token Controls */}
        {mode === 'token' && (
          <div className="p-6 border-b border-border">
            <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
              Token Controls
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Rotation Speed</span>
                  <span className="text-muted-foreground font-mono">{settings.token.rotationSpeed.toFixed(1)}</span>
                </div>
                <Slider
                  value={[settings.token.rotationSpeed]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, token: { ...settings.token, rotationSpeed: value } })}
                  min={0}
                  max={3}
                  step={0.1}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Token Thickness</span>
                  <span className="text-muted-foreground font-mono">{settings.token.tokenThickness.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.token.tokenThickness]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, token: { ...settings.token, tokenThickness: value } })}
                  min={0.05}
                  max={0.4}
                  step={0.01}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Metalness</span>
                  <span className="text-muted-foreground font-mono">{settings.token.metalness.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.token.metalness]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, token: { ...settings.token, metalness: value } })}
                  min={0}
                  max={1}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Glow Intensity</span>
                  <span className="text-muted-foreground font-mono">{settings.token.glowIntensity.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.token.glowIntensity]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, token: { ...settings.token, glowIntensity: value } })}
                  min={0}
                  max={0.5}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Ambient Light</span>
                  <span className="text-muted-foreground font-mono">{settings.token.ambientLight.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.token.ambientLight]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, token: { ...settings.token, ambientLight: value } })}
                  min={0.2}
                  max={2.0}
                  step={0.1}
                />
              </div>
            </div>
          </div>
        )}

        {/* Mandala Controls */}
        {mode === 'mandala' && (
          <div className="p-6 border-b border-border">
            <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
              Mandala Controls
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Layer Spacing</span>
                  <span className="text-muted-foreground font-mono">{settings.mandala.layerSpacing.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.mandala.layerSpacing]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, mandala: { ...settings.mandala, layerSpacing: value } })}
                  min={0.3}
                  max={2.0}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex items-center justify-between p-3.5 bg-input rounded-lg">
                  <span className="text-sm">Outline Mode</span>
                  <Switch
                    checked={settings.mandala.outlineMode}
                    onCheckedChange={(checked) => onSettingsChange({ ...settings, mandala: { ...settings.mandala, outlineMode: checked } })}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Petal Scale</span>
                  <span className="text-muted-foreground font-mono">{settings.mandala.petalScale.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.mandala.petalScale]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, mandala: { ...settings.mandala, petalScale: value } })}
                  min={0.8}
                  max={2.5}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Metalness</span>
                  <span className="text-muted-foreground font-mono">{settings.mandala.metalness.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.mandala.metalness]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, mandala: { ...settings.mandala, metalness: value } })}
                  min={0}
                  max={1}
                  step={0.05}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Roughness</span>
                  <span className="text-muted-foreground font-mono">{settings.mandala.roughness.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.mandala.roughness]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, mandala: { ...settings.mandala, roughness: value } })}
                  min={0}
                  max={2}
                  step={0.1}
                />
              </div>

              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span>Ambient Light</span>
                  <span className="text-muted-foreground font-mono">{settings.mandala.ambientLight.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.mandala.ambientLight]}
                  onValueChange={([value]) => onSettingsChange({ ...settings, mandala: { ...settings.mandala, ambientLight: value } })}
                  min={0.2}
                  max={2.0}
                  step={0.1}
                />
              </div>
            </div>
          </div>
        )}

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
