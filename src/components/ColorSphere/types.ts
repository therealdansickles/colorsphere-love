export type VisualizationMode = 'sphere' | 'token' | 'mandala';

export interface VisualizationSettings {
  rotationSpeed: number;
  innerGlow: number;
  spacing: number;
  ambientLight: number;
}

export interface RotationState {
  x: number;
  y: number;
}
