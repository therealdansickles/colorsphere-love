import * as THREE from 'three';

/**
 * Cipher Style Visual Definitions
 *
 * These define the visual appearance of each cipher style.
 * The on-chain CipherRegistry stores metadata (name, artist, price),
 * while these definitions store the actual rendering parameters.
 *
 * In the future, this could be moved to IPFS/Arweave for full decentralization.
 */

export interface CipherStyleDefinition {
  id: number;
  name: string;
  description: string;
  artist: string;
  // Color palette - colors are applied based on character position
  colors: THREE.Color[];
  // Optional color mode
  colorMode: 'character' | 'gradient' | 'rainbow' | 'monochrome';
  // Shape modifier (affects particle distribution)
  shapeModifier?: {
    type: 'none' | 'wave' | 'spiral' | 'pulse';
    intensity: number; // 0-1
  };
  // Particle size modifier
  particleSizeMultiplier?: number;
  // Animation speed modifier
  animationSpeedMultiplier?: number;
}

// Default cipher style (Legacy - uses character-based coloring)
const legacyCipher: CipherStyleDefinition = {
  id: 0,
  name: 'Legacy',
  description: 'The original Colorsphere cipher from 2021',
  artist: 'Colorsphere',
  colors: [], // Empty = use legacy character-to-color mapping
  colorMode: 'character',
};

// Cipher #1: Classic Sphere (free, unlimited)
const classicSphere: CipherStyleDefinition = {
  id: 1,
  name: 'Classic Sphere',
  description: 'Clean, classic visualization with soft blues',
  artist: 'Colorsphere',
  colors: [
    new THREE.Color('#4F46E5'), // Indigo
    new THREE.Color('#6366F1'), // Lighter indigo
    new THREE.Color('#818CF8'), // Lavender
    new THREE.Color('#A5B4FC'), // Light lavender
    new THREE.Color('#C7D2FE'), // Pale lavender
  ],
  colorMode: 'gradient',
  shapeModifier: { type: 'none', intensity: 0 },
  particleSizeMultiplier: 1.0,
  animationSpeedMultiplier: 1.0,
};

// Cipher #2: Neon Grid
const neonGrid: CipherStyleDefinition = {
  id: 2,
  name: 'Neon Grid',
  description: 'Cyberpunk-inspired neon colors with pulse effect',
  artist: 'CyberArtist',
  colors: [
    new THREE.Color('#FF00FF'), // Magenta
    new THREE.Color('#00FFFF'), // Cyan
    new THREE.Color('#FF0080'), // Hot pink
    new THREE.Color('#00FF80'), // Neon green
    new THREE.Color('#8000FF'), // Electric purple
  ],
  colorMode: 'rainbow',
  shapeModifier: { type: 'pulse', intensity: 0.3 },
  particleSizeMultiplier: 1.2,
  animationSpeedMultiplier: 1.5,
};

// Cipher #3: Organic Flow
const organicFlow: CipherStyleDefinition = {
  id: 3,
  name: 'Organic Flow',
  description: 'Nature-inspired palette with wave motion',
  artist: 'NatureArt',
  colors: [
    new THREE.Color('#059669'), // Emerald
    new THREE.Color('#10B981'), // Green
    new THREE.Color('#34D399'), // Light green
    new THREE.Color('#6EE7B7'), // Mint
    new THREE.Color('#A7F3D0'), // Pale mint
  ],
  colorMode: 'gradient',
  shapeModifier: { type: 'wave', intensity: 0.4 },
  particleSizeMultiplier: 0.9,
  animationSpeedMultiplier: 0.8,
};

// Cipher #4: Pixelated Dreams
const pixelatedDreams: CipherStyleDefinition = {
  id: 4,
  name: 'Pixelated Dreams',
  description: 'Retro pixel art aesthetic with warm colors',
  artist: 'RetroPixel',
  colors: [
    new THREE.Color('#F59E0B'), // Amber
    new THREE.Color('#EF4444'), // Red
    new THREE.Color('#EC4899'), // Pink
    new THREE.Color('#8B5CF6'), // Purple
    new THREE.Color('#3B82F6'), // Blue
  ],
  colorMode: 'character',
  shapeModifier: { type: 'none', intensity: 0 },
  particleSizeMultiplier: 1.4, // Larger particles for pixel effect
  animationSpeedMultiplier: 0.6,
};

// Cipher #5: Midnight Aurora
const midnightAurora: CipherStyleDefinition = {
  id: 5,
  name: 'Midnight Aurora',
  description: 'Northern lights inspired with deep blues and greens',
  artist: 'AuroraMaster',
  colors: [
    new THREE.Color('#0F172A'), // Dark slate
    new THREE.Color('#1E3A5F'), // Deep blue
    new THREE.Color('#0D9488'), // Teal
    new THREE.Color('#22D3EE'), // Cyan
    new THREE.Color('#86EFAC'), // Light green
  ],
  colorMode: 'gradient',
  shapeModifier: { type: 'wave', intensity: 0.6 },
  particleSizeMultiplier: 1.1,
  animationSpeedMultiplier: 0.5,
};

// Cipher #6: Solar Flare
const solarFlare: CipherStyleDefinition = {
  id: 6,
  name: 'Solar Flare',
  description: 'Intense solar energy with fiery orange and yellow',
  artist: 'SunForge',
  colors: [
    new THREE.Color('#FBBF24'), // Yellow
    new THREE.Color('#F59E0B'), // Amber
    new THREE.Color('#F97316'), // Orange
    new THREE.Color('#EF4444'), // Red
    new THREE.Color('#DC2626'), // Dark red
  ],
  colorMode: 'rainbow',
  shapeModifier: { type: 'spiral', intensity: 0.5 },
  particleSizeMultiplier: 1.15,
  animationSpeedMultiplier: 1.8,
};

// Registry of all cipher styles
export const CIPHER_STYLES: Record<number, CipherStyleDefinition> = {
  0: legacyCipher,
  1: classicSphere,
  2: neonGrid,
  3: organicFlow,
  4: pixelatedDreams,
  5: midnightAurora,
  6: solarFlare,
};

/**
 * Get a cipher style definition by ID
 * Returns legacy cipher (ID 0) if not found
 */
export function getCipherStyle(id: number): CipherStyleDefinition {
  return CIPHER_STYLES[id] || CIPHER_STYLES[0];
}

/**
 * Get all available cipher styles
 */
export function getAllCipherStyles(): CipherStyleDefinition[] {
  return Object.values(CIPHER_STYLES);
}

/**
 * Get color for particle based on cipher style and position
 */
export function getCipherColor(
  style: CipherStyleDefinition,
  charIndex: number,
  totalChars: number,
  particleIndex: number,
  totalParticles: number
): THREE.Color {
  // If no colors defined, return white (will use legacy mapping)
  if (!style.colors || style.colors.length === 0) {
    return new THREE.Color(1, 1, 1);
  }

  const colors = style.colors;

  switch (style.colorMode) {
    case 'character':
      // Color based on character position in text
      return colors[charIndex % colors.length];

    case 'gradient':
      // Smooth gradient based on particle position
      const gradientProgress = particleIndex / totalParticles;
      const colorIndex = gradientProgress * (colors.length - 1);
      const lowerIndex = Math.floor(colorIndex);
      const upperIndex = Math.min(lowerIndex + 1, colors.length - 1);
      const lerpFactor = colorIndex - lowerIndex;
      return new THREE.Color().lerpColors(colors[lowerIndex], colors[upperIndex], lerpFactor);

    case 'rainbow':
      // Cycle through all colors based on particle index
      const cycleProgress = (particleIndex % (totalParticles / colors.length)) / (totalParticles / colors.length);
      const baseIndex = Math.floor(particleIndex / (totalParticles / colors.length)) % colors.length;
      const nextIndex = (baseIndex + 1) % colors.length;
      return new THREE.Color().lerpColors(colors[baseIndex], colors[nextIndex], cycleProgress);

    case 'monochrome':
      // Use first color only with slight variation
      const variation = 0.9 + Math.random() * 0.2;
      return new THREE.Color(
        colors[0].r * variation,
        colors[0].g * variation,
        colors[0].b * variation
      );

    default:
      return colors[0];
  }
}
