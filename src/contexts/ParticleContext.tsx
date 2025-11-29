import { createContext, useContext, useState, useCallback, useMemo, useEffect, ReactNode } from 'react';
import { VisualizationMode } from '@/components/ColorSphere/types';
import { CipherStyleDefinition, getCipherStyle } from '@/lib/cipherStyles';

// localStorage keys
const STORAGE_KEY_MODE = 'colorsphere-mode';

// Safe localStorage access (handles SSR and privacy mode)
const getStoredMode = (): VisualizationMode | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_MODE);
    if (stored && ['sphere', 'token', 'mandala'].includes(stored)) {
      return stored as VisualizationMode;
    }
  } catch {
    // localStorage not available (SSR or privacy mode)
  }
  return null;
};

const saveMode = (mode: VisualizationMode): void => {
  try {
    localStorage.setItem(STORAGE_KEY_MODE, mode);
  } catch {
    // localStorage not available
  }
};

// Particle shape targets
export type ParticleShape = 'dust' | 'sphere' | 'token' | 'mandala' | 'text';

// Re-export CipherStyleDefinition for convenience
export type { CipherStyleDefinition };

// Cipher style data structure (alias for CipherStyleDefinition)
export type CipherStyle = CipherStyleDefinition | null;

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

  // Cipher styling (null = use legacy cipher)
  cipherStyle: CipherStyleDefinition | null;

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

  // Cipher styling (accepts full definition or just { id, name } for lookup)
  applyCipherStyle: (style: CipherStyleDefinition | { id: number; name?: string } | null) => void;

  // Shape morphing
  morphTo: (shape: ParticleShape) => void;

  // Utility
  reset: () => void;
}

const ParticleContext = createContext<ParticleContextType | undefined>(undefined);

// Default state (mode loaded from localStorage if available)
const getDefaultState = (): ParticleState => ({
  text: 'Colorsphere',
  mode: getStoredMode() || 'sphere',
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
});

interface ParticleProviderProps {
  children: ReactNode;
}

export function ParticleProvider({ children }: ParticleProviderProps) {
  const [state, setState] = useState<ParticleState>(getDefaultState);

  // Text setter
  const setText = useCallback((text: string) => {
    setState(prev => ({ ...prev, text }));
  }, []);

  // Mode setter (persists to localStorage)
  const setMode = useCallback((mode: VisualizationMode) => {
    saveMode(mode);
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

  // Apply cipher style (accepts full definition or ID for lookup)
  const applyCipherStyle = useCallback((style: CipherStyleDefinition | { id: number; name?: string } | null) => {
    if (style === null) {
      setState(prev => ({ ...prev, cipherStyle: null }));
      return;
    }

    // If it's a full CipherStyleDefinition (has colors array), use it directly
    if ('colors' in style && 'colorMode' in style) {
      setState(prev => ({ ...prev, cipherStyle: style as CipherStyleDefinition }));
    } else {
      // It's just { id, name }, look up the full definition
      const fullStyle = getCipherStyle(style.id);
      setState(prev => ({ ...prev, cipherStyle: fullStyle }));
    }
  }, []);

  // Morph to shape
  const morphTo = useCallback((shape: ParticleShape) => {
    setState(prev => ({ ...prev, targetShape: shape }));
  }, []);

  // Reset to defaults (preserves stored mode preference)
  const reset = useCallback(() => {
    setState(getDefaultState());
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
