export type VisualizationMode = 'sphere' | 'token' | 'mandala';

export interface SphereSettings {
  rotationSpeed: number;
  innerGlow: number;
  spacing: number;
  ambientLight: number;
}

export interface TokenSettings {
  rotationSpeed: number;
  tokenThickness: number;
  metalness: number;
  glowIntensity: number;
  ambientLight: number;
}

export interface MandalaSettings {
  layerSpacing: number;
  outlineMode: boolean;
  petalScale: number;
  metalness: number;
  roughness: number;
  ambientLight: number;
}

export interface VisualizationSettings {
  sphere: SphereSettings;
  token: TokenSettings;
  mandala: MandalaSettings;
}

export interface RotationState {
  x: number;
  y: number;
}
