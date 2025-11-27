import { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import { VisualizationMode } from '@/components/ColorSphere/types';

// Particle shape targets
export type ParticleShape = 'dust' | 'sphere' | 'token' | 'mandala' | 'text';

// Cipher style data structure
export interface CipherStyle {
  id: number;
  name: string;
  shader?: string;
  geometry?: string;
  colors?: string[];
}

// Global particle state
interface ParticleState {
  // Display properties
  text: string;
  mode: VisualizationMode;
  rotationSpeed: number;
  opacity: number;

  // Visual effects
  decay: boolean;
  decayLevel: number; // 0 = perfect, 1 = scattered
  glitch: boolean;
  flicker: boolean;
  burst: boolean; // Explosion effect on success
  searching: boolean; // Subtle shimmer while loading/searching

  // Cipher styling
  cipherStyle: CipherStyle | null;

  // Target shape for morphing
  targetShape: ParticleShape;
}

interface ParticleContextType extends ParticleState {
  // State setters
  setText: (text: string) => void;
  setMode: (mode: VisualizationMode) => void;
  setRotationSpeed: (speed: number) => void;
  setOpacity: (opacity: number) => void;

  // Effect controls
  enableDecay: (enabled: boolean, level?: number) => void;
  enableGlitch: (enabled: boolean) => void;
  enableFlicker: (enabled: boolean) => void;
  triggerBurst: () => void; // Explosion effect on success
  setSearching: (searching: boolean) => void; // Loading/searching indicator

  // Cipher styling
  applyCipherStyle: (style: CipherStyle | null) => void;

  // Shape morphing
  morphTo: (shape: ParticleShape) => void;

  // Utility
  reset: () => void;
}

const ParticleContext = createContext<ParticleContextType | undefined>(undefined);

// Default state
const defaultState: ParticleState = {
  text: 'Colorsphere',
  mode: 'sphere',
  rotationSpeed: 1.0,
  opacity: 1.0,
  decay: false,
  decayLevel: 0,
  glitch: false,
  flicker: false,
  burst: false,
  searching: false,
  cipherStyle: null,
  targetShape: 'dust',
};

interface ParticleProviderProps {
  children: ReactNode;
}

export function ParticleProvider({ children }: ParticleProviderProps) {
  const [state, setState] = useState<ParticleState>(defaultState);

  // Text setter
  const setText = useCallback((text: string) => {
    setState(prev => ({ ...prev, text }));
  }, []);

  // Mode setter
  const setMode = useCallback((mode: VisualizationMode) => {
    setState(prev => ({ ...prev, mode }));
  }, []);

  // Rotation speed setter
  const setRotationSpeed = useCallback((speed: number) => {
    setState(prev => ({ ...prev, rotationSpeed: speed }));
  }, []);

  // Opacity setter
  const setOpacity = useCallback((opacity: number) => {
    setState(prev => ({ ...prev, opacity }));
  }, []);

  // Decay control
  const enableDecay = useCallback((enabled: boolean, level: number = 0.5) => {
    setState(prev => ({
      ...prev,
      decay: enabled,
      decayLevel: enabled ? level : 0
    }));
  }, []);

  // Glitch control
  const enableGlitch = useCallback((enabled: boolean) => {
    setState(prev => ({ ...prev, glitch: enabled }));
  }, []);

  // Flicker control
  const enableFlicker = useCallback((enabled: boolean) => {
    setState(prev => ({ ...prev, flicker: enabled }));
  }, []);

  // Burst effect (explosion on success)
  const triggerBurst = useCallback(() => {
    setState(prev => ({ ...prev, burst: true }));
    // Auto-reset after animation completes
    setTimeout(() => {
      setState(prev => ({ ...prev, burst: false }));
    }, 800);
  }, []);

  // Searching/loading indicator
  const setSearching = useCallback((searching: boolean) => {
    setState(prev => ({ ...prev, searching }));
  }, []);

  // Apply cipher style
  const applyCipherStyle = useCallback((style: CipherStyle | null) => {
    setState(prev => ({ ...prev, cipherStyle: style }));
  }, []);

  // Morph to shape
  const morphTo = useCallback((shape: ParticleShape) => {
    setState(prev => ({ ...prev, targetShape: shape }));
  }, []);

  // Reset to defaults
  const reset = useCallback(() => {
    setState(defaultState);
  }, []);

  // Memoize context value to prevent unnecessary re-renders
  const value = useMemo<ParticleContextType>(() => ({
    ...state,
    setText,
    setMode,
    setRotationSpeed,
    setOpacity,
    enableDecay,
    enableGlitch,
    enableFlicker,
    triggerBurst,
    setSearching,
    applyCipherStyle,
    morphTo,
    reset,
  }), [
    state,
    setText,
    setMode,
    setRotationSpeed,
    setOpacity,
    enableDecay,
    enableGlitch,
    enableFlicker,
    triggerBurst,
    setSearching,
    applyCipherStyle,
    morphTo,
    reset,
  ]);

  return (
    <ParticleContext.Provider value={value}>
      {children}
    </ParticleContext.Provider>
  );
}

// Hook to use particle context
export function useParticles() {
  const context = useContext(ParticleContext);
  if (context === undefined) {
    throw new Error('useParticles must be used within a ParticleProvider');
  }
  return context;
}

// Export context for advanced use cases
export { ParticleContext };
