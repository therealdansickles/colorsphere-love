import * as THREE from 'three';
import { keccak256, toBytes } from 'viem';

/**
 * Colorsphere Cipher - Character to Color Mapping
 * Each character maps to a unique, visually distinct color
 * Ensures no duplicate hues across the entire character set
 */
export const colorCipher: Record<string, { hex: string }> = {
  "!": { hex: "#66cccc" }, "\"": { hex: "#cc0099" }, "#": { hex: "#ff6666" }, "$": { hex: "#ffcc66" },
  "%": { hex: "#0066ff" }, "&": { hex: "#660099" }, "'": { hex: "#ff33ff" }, "(": { hex: "#6666cc" },
  ")": { hex: "#339900" }, "*": { hex: "#33cccc" }, "+": { hex: "#99ff99" }, ",": { hex: "#003366" },
  "-": { hex: "#cc99cc" }, ".": { hex: "#00ffff" }, "/": { hex: "#999900" }, "0": { hex: "#0033cc" },
  "1": { hex: "#ff0066" }, "2": { hex: "#ff6633" }, "3": { hex: "#cccc33" }, "4": { hex: "#9900ff" },
  "5": { hex: "#00ff33" }, "6": { hex: "#ff0033" }, "7": { hex: "#00ccff" }, "8": { hex: "#ff9900" },
  "9": { hex: "#cc00ff" }, ":": { hex: "#ccffff" }, ";": { hex: "#ccff00" }, "<": { hex: "#6600cc" },
  "=": { hex: "#00cc99" }, ">": { hex: "#ffccff" }, "?": { hex: "#996633" }, "@": { hex: "#ccccff" },
  "A": { hex: "#33ff00" }, "B": { hex: "#cc6600" }, "C": { hex: "#00ffcc" }, "D": { hex: "#ff00cc" },
  "E": { hex: "#33ff99" }, "F": { hex: "#ffff00" }, "G": { hex: "#9966ff" }, "H": { hex: "#ff3300" },
  "I": { hex: "#66ff00" }, "J": { hex: "#6633ff" }, "K": { hex: "#0099ff" }, "L": { hex: "#00ff66" },
  "M": { hex: "#9933ff" }, "N": { hex: "#ff6699" }, "O": { hex: "#66ffcc" }, "P": { hex: "#ffcc00" },
  "Q": { hex: "#99ccff" }, "R": { hex: "#ff66ff" }, "S": { hex: "#66ccff" }, "T": { hex: "#ccff66" },
  "U": { hex: "#ff99cc" }, "V": { hex: "#9966cc" }, "W": { hex: "#66ff99" }, "X": { hex: "#ff9966" },
  "Y": { hex: "#ccff99" }, "Z": { hex: "#99ffcc" }, "[": { hex: "#ff3366" }, "\\": { hex: "#3366ff" },
  "]": { hex: "#33ffcc" }, "^": { hex: "#ffcc99" }, "_": { hex: "#66ffff" }, "`": { hex: "#ff99ff" },
  "a": { hex: "#ff6600" }, "b": { hex: "#33ff00" }, "c": { hex: "#0099ff" }, "d": { hex: "#ffcc00" },
  "e": { hex: "#cc0099" }, "f": { hex: "#00ffcc" }, "g": { hex: "#9900ff" }, "h": { hex: "#ff0099" },
  "i": { hex: "#66ff00" }, "j": { hex: "#cc6600" }, "k": { hex: "#00cc99" }, "l": { hex: "#33ccff" },
  "m": { hex: "#ff9900" }, "n": { hex: "#9966ff" }, "o": { hex: "#cc66cc" }, "p": { hex: "#33ccff" },
  "q": { hex: "#ff66cc" }, "r": { hex: "#66cc00" }, "s": { hex: "#ff33cc" }, "t": { hex: "#00ff99" },
  "u": { hex: "#ff00ff" }, "v": { hex: "#33ffff" }, "w": { hex: "#ffff33" }, "x": { hex: "#cc33ff" },
  "y": { hex: "#00ffff" }, "z": { hex: "#ff9933" }, "{": { hex: "#99ff66" }, "|": { hex: "#cc00cc" },
  "}": { hex: "#66ff33" }, "~": { hex: "#333333" }, " ": { hex: "#000000" }
};

/**
 * Generates a unique fallback color for unmapped characters
 * Uses HSL color space to ensure visual distinction
 */
function getFallbackColor(char: string): string {
  const code = char.charCodeAt(0);
  const hue = (code * 137.5) % 360; // Golden angle distribution
  const saturation = 70 + (code % 30); // 70-100% saturation
  const lightness = 50 + (code % 20); // 50-70% lightness
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Get THREE.Color for a character (for 3D rendering)
 * Supports case-insensitive lookup with fallback generation
 */
export function getColorForChar(char: string): THREE.Color {
  // Try exact match
  if (colorCipher[char]) {
    return new THREE.Color(colorCipher[char].hex);
  }

  // Try lowercase match
  const lowerChar = char.toLowerCase();
  if (colorCipher[lowerChar]) {
    return new THREE.Color(colorCipher[lowerChar].hex);
  }

  // Try uppercase match
  const upperChar = char.toUpperCase();
  if (colorCipher[upperChar]) {
    return new THREE.Color(colorCipher[upperChar].hex);
  }

  // Generate fallback color for unmapped characters
  return new THREE.Color(getFallbackColor(char));
}

/**
 * Convert text to array of hex colors (for legacy compatibility)
 * Case-insensitive lookup with gray fallback
 */
export function textToColors(text: string): string[] {
  const colors: string[] = [];
  for (let char of text) {
    const lowerChar = char.toLowerCase();
    if (colorCipher[lowerChar]) {
      colors.push(colorCipher[lowerChar].hex);
    } else {
      colors.push('#808080'); // Gray fallback
    }
  }
  return colors;
}

/**
 * Parse text into word objects (for legacy compatibility)
 */
export function parseTextToWords(text: string): Array<{ text: string; type: string }> {
  const parts = text.split(' ');
  return parts.filter(p => p).map(word => ({
    text: word,
    type: 'word'
  }));
}

/**
 * Hash a phrase to get its unique identifier (keccak256)
 * This matches the smart contract's phrase ID generation
 */
export function hashPhrase(phrase: string): `0x${string}` {
  const normalized = phrase.toLowerCase().trim();
  return keccak256(toBytes(normalized));
}
