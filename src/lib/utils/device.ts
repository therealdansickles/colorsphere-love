/**
 * Device detection utilities for performance optimization
 */

// Detect if running on mobile device
export function isMobile(): boolean {
  if (typeof window === 'undefined') return false;

  // Check for touch capability and screen size
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isSmallScreen = window.innerWidth <= 768;

  // Also check user agent for mobile devices
  const mobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );

  return (hasTouch && isSmallScreen) || mobileUA;
}

// Detect if device is low-powered (older phones, etc.)
export function isLowPowerDevice(): boolean {
  if (typeof window === 'undefined') return false;

  // Check for low memory (if available)
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (nav.deviceMemory && nav.deviceMemory < 4) {
    return true;
  }

  // Check for low CPU cores
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) {
    return true;
  }

  // Very small screens are likely low-powered
  if (window.innerWidth < 400) {
    return true;
  }

  return false;
}

// Get optimal particle count based on device
export function getOptimalParticleCount(): number {
  if (isLowPowerDevice()) {
    return 2000; // Minimal for smooth performance
  }
  if (isMobile()) {
    return 4000; // Reduced for mobile
  }
  return 8000; // Full quality for desktop
}

// Get optimal pixel ratio for rendering
export function getOptimalPixelRatio(): number {
  if (typeof window === 'undefined') return 1;

  if (isLowPowerDevice()) {
    return 1; // Lowest for performance
  }
  if (isMobile()) {
    return Math.min(window.devicePixelRatio, 1.5); // Cap at 1.5x for mobile
  }
  return Math.min(window.devicePixelRatio, 2); // Cap at 2x for desktop
}

// Check if device supports WebGL 2
export function supportsWebGL2(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

// Get device performance tier (1=low, 2=medium, 3=high)
export function getPerformanceTier(): 1 | 2 | 3 {
  if (isLowPowerDevice()) return 1;
  if (isMobile()) return 2;
  return 3;
}
