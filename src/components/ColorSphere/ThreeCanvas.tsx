import { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getColorForChar } from '@/lib/legacyCipher';
import { VisualizationMode, VisualizationSettings } from './types';
import { getOptimalParticleCount, getOptimalPixelRatio, isMobile, getPerformanceTier } from '@/lib/utils/device';
import { CipherStyleDefinition, getCipherColor } from '@/lib/cipherStyles';

interface ThreeCanvasProps {
  text: string;
  mode: VisualizationMode;
  settings: VisualizationSettings;
  layerOpacities: number[]; // Kept for props compatibility, though V3 uses single particle cloud
  onLayerOpacitiesInit: (opacities: number[]) => void;
  // Phase 2: Decay effects for expiring items
  decay?: number;    // 0 = perfect, 1 = fully scattered (particles drift apart)
  glitch?: boolean;  // Random position jumps (expiry < 7 days)
  flicker?: boolean; // Opacity oscillation (expiry < 1 day)
  burst?: boolean;   // Explosion effect on success
  searching?: boolean; // Subtle shimmer while loading/searching
  // Cipher styling (null = use legacy character-based coloring)
  cipherStyle?: CipherStyleDefinition | null;
}

// V3.3 CONFIGURATION - Dynamic based on device
const getConfig = () => {
  const performanceTier = getPerformanceTier();
  const particleCount = getOptimalParticleCount();
  const mobile = isMobile();

  return {
    particleCount,
    // Slightly larger particles on mobile for visibility with fewer particles
    particleSize: mobile ? 0.045 : 0.035,
    // Faster morphing on mobile for responsiveness
    morphSpeed: performanceTier === 1 ? 0.06 : 0.04,
    mouseSensitivity: 0.01,
    maxRotationSpeed: 0.02,
    // Disable antialiasing on low-power devices
    antialias: performanceTier > 1,
  };
};

const ThreeCanvas = ({ text, mode, settings, decay = 0, glitch = false, flicker = false, burst = false, searching = false, cipherStyle = null }: ThreeCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Memoize config to prevent recalculation on every render
  const CONFIG = useMemo(() => getConfig(), []);

  // Scene State
  const particleSystemRef = useRef<THREE.Points | null>(null);
  const targetsRef = useRef<Float32Array | null>(null);
  const rotationStateRef = useRef({ x: 0, y: 0, velX: 0, velY: 0 });

  // Effect refs (updated via useEffect, read in animation loop)
  const effectsRef = useRef({ decay, glitch, flicker, burst, burstProgress: 0, searching });

  // Keep effects ref in sync with props
  useEffect(() => {
    // When burst triggers, start progress from 0
    if (burst && !effectsRef.current.burst) {
      effectsRef.current.burstProgress = 0;
    }
    effectsRef.current = { ...effectsRef.current, decay, glitch, flicker, burst, searching };
  }, [decay, glitch, flicker, burst, searching]);

  // 1. INITIALIZATION
  useEffect(() => {
    if (!canvasRef.current) return;

    // Scene Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    camera.position.z = 4;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: CONFIG.antialias,
      // Optimize power preference for mobile
      powerPreference: isMobile() ? 'low-power' : 'high-performance',
    });
    renderer.setPixelRatio(getOptimalPixelRatio());
    rendererRef.current = renderer;

    // Orbit Controls (For Inspection Mode)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 2;
    controls.maxDistance = 10;
    controls.enabled = false; // Disabled by default

    // Mobile-optimized touch settings
    if (isMobile()) {
      controls.enablePan = false; // Disable pan on mobile (prevent accidental drags)
      controls.rotateSpeed = 0.5; // Slower rotation for precision on touch
      controls.zoomSpeed = 0.8;   // Slower zoom for control
      // Enable touch for two-finger interactions
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_ROTATE
      };
    }

    controlsRef.current = controls;

    // Particle System Initialization
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(CONFIG.particleCount * 3);
    const colors = new Float32Array(CONFIG.particleCount * 3);

    // Initialize with random scatter
    for (let i = 0; i < CONFIG.particleCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 10;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: CONFIG.particleSize,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
    particleSystemRef.current = particleSystem;

    // Create targets array for morphing
    targetsRef.current = new Float32Array(CONFIG.particleCount * 3);

    // Animation Loop
    let time = 0;
    const animate = () => {
      requestAnimationFrame(animate);
      time += 1;

      if (!particleSystemRef.current || !targetsRef.current) return;

      // A. Morphing Logic (Lerp positions to targets)
      const positions = particleSystemRef.current.geometry.attributes.position.array as Float32Array;
      const targets = targetsRef.current;
      const effects = effectsRef.current;
      const { decay: currentDecay, glitch: currentGlitch, flicker: currentFlicker, burst: currentBurst, searching: currentSearching } = effects;

      let needsUpdate = false;

      // E. BURST EFFECT (Success Animation)
      if (currentBurst) {
        effects.burstProgress += 0.025; // Animation speed
        const progress = effects.burstProgress;
        const material = particleSystemRef.current.material as THREE.PointsMaterial;

        if (progress < 1) {
          // Phase 1 (0-0.3): Expand outward explosively
          if (progress < 0.3) {
            const expandFactor = 1 + (progress / 0.3) * 2; // Expand up to 3x
            for (let i = 0; i < CONFIG.particleCount; i++) {
              const idx = i * 3;
              // Push particles outward from center
              const dx = positions[idx];
              const dy = positions[idx + 1];
              const dz = positions[idx + 2];
              const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
              const pushStrength = 0.15 * (1 - progress / 0.3);
              positions[idx] += (dx / dist) * pushStrength;
              positions[idx + 1] += (dy / dist) * pushStrength;
              positions[idx + 2] += (dz / dist) * pushStrength;
            }
            // Bright flash
            material.opacity = 0.9 + (0.1 * Math.sin(progress * 30));
          }
          // Phase 2 (0.3-1): Contract back with sparkle
          else {
            const contractProgress = (progress - 0.3) / 0.7;
            for (let i = 0; i < CONFIG.particleCount * 3; i++) {
              const diff = targets[i] - positions[i];
              // Faster lerp during contraction
              positions[i] += diff * (CONFIG.morphSpeed * 2);
            }
            // Sparkle effect during contraction
            material.opacity = 0.8 + Math.sin(contractProgress * 10) * 0.1;
          }
          needsUpdate = true;
        } else {
          // Animation complete, reset
          effects.burstProgress = 0;
          material.opacity = 0.9;
        }
      }
      // Normal morphing (only if not bursting)
      else {
        for (let i = 0; i < CONFIG.particleCount * 3; i++) {
          const diff = targets[i] - positions[i];
          if (Math.abs(diff) > 0.001) {
            positions[i] += diff * CONFIG.morphSpeed;
            needsUpdate = true;
          }
        }

        // F. SEARCHING EFFECT (Subtle shimmer while loading)
        if (currentSearching) {
          const material = particleSystemRef.current.material as THREE.PointsMaterial;
          const shimmerPhase = time * 0.1;

          // Gentle particle wobble around their positions
          for (let i = 0; i < CONFIG.particleCount; i++) {
            const idx = i * 3;
            // Create a wave effect using particle index
            const wave = Math.sin(shimmerPhase + i * 0.01) * 0.015;
            positions[idx] += wave;
            positions[idx + 1] += Math.cos(shimmerPhase + i * 0.01) * 0.015;
            positions[idx + 2] += Math.sin(shimmerPhase * 1.5 + i * 0.01) * 0.01;
          }

          // Subtle opacity pulse
          material.opacity = 0.75 + Math.sin(shimmerPhase * 2) * 0.15;
          needsUpdate = true;
        }
      }

      // D. DECAY EFFECTS (Phase 2) - Skip during burst
      if (!currentBurst && (currentDecay > 0 || currentGlitch || currentFlicker)) {
        const material = particleSystemRef.current.material as THREE.PointsMaterial;

        // Decay: Particles drift apart (scale up positions from center)
        if (currentDecay > 0) {
          const driftScale = 1 + (currentDecay * 0.5); // Up to 50% expansion at full decay
          for (let i = 0; i < CONFIG.particleCount; i++) {
            const idx = i * 3;
            // Add jitter based on decay level
            const jitterAmount = currentDecay * 0.05;
            positions[idx] *= driftScale;
            positions[idx + 1] *= driftScale;
            positions[idx + 2] *= driftScale;
            // Random jitter
            positions[idx] += (Math.random() - 0.5) * jitterAmount;
            positions[idx + 1] += (Math.random() - 0.5) * jitterAmount;
            positions[idx + 2] += (Math.random() - 0.5) * jitterAmount;
          }
          // Reduce opacity slightly with decay
          material.opacity = Math.max(0.3, 0.9 - (currentDecay * 0.4));
          needsUpdate = true;
        }

        // Glitch: Random position jumps (occasional large displacement)
        if (currentGlitch && Math.random() < 0.03) { // 3% chance per frame
          const numGlitched = Math.floor(CONFIG.particleCount * 0.02); // Glitch 2% of particles
          for (let g = 0; g < numGlitched; g++) {
            const idx = Math.floor(Math.random() * CONFIG.particleCount) * 3;
            positions[idx] += (Math.random() - 0.5) * 0.8;
            positions[idx + 1] += (Math.random() - 0.5) * 0.8;
            positions[idx + 2] += (Math.random() - 0.5) * 0.8;
          }
          needsUpdate = true;
        }

        // Flicker: Opacity oscillation (rapid on/off effect)
        if (currentFlicker) {
          const flickerValue = 0.4 + Math.abs(Math.sin(time * 0.3)) * 0.5;
          material.opacity = flickerValue;
        }
      }

      if (needsUpdate) {
        particleSystemRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // B. Pulse Effect (reduced when decaying or bursting)
      const pulseAmount = (currentDecay > 0 || currentBurst) ? 0.01 : 0.02;
      const scale = 1 + Math.sin(time * 0.02) * pulseAmount;
      particleSystemRef.current.scale.setScalar(scale);

      // C. Rotation Logic (Orbit vs Auto-Spin)
      if (controls.enabled) {
        controls.update();
      } else {
        const { velX, velY } = rotationStateRef.current;

        // Get current rotation speed setting based on mode
        // Mapping your 1.0 settings to our 0.0005 scale
        let currentSpeed = 0.0005;
        if (mode === 'sphere') currentSpeed = settings.sphere.rotationSpeed * 0.001;
        if (mode === 'token') currentSpeed = settings.token.rotationSpeed * 0.001;
        // Mandala often looks best static or very slow, using token speed for now
        if (mode === 'mandala') currentSpeed = settings.token.rotationSpeed * 0.0005;

        // Apply momentum
        particleSystemRef.current.rotation.y += currentSpeed + velX;
        particleSystemRef.current.rotation.x += velY;

        // Decay momentum
        rotationStateRef.current.velX *= 0.95;
        rotationStateRef.current.velY *= 0.95;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Resize Handler
    const handleResize = () => {
        if (!canvasRef.current || !rendererRef.current || !cameraRef.current) return;
        const parent = canvasRef.current.parentElement;
        if (parent) {
            const size = Math.min(parent.clientWidth, parent.clientHeight);
            rendererRef.current.setSize(size, size);
            cameraRef.current.aspect = 1;
            cameraRef.current.updateProjectionMatrix();
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, []); // Run once on mount


  // 2. HANDLE UPDATES (Text, Mode, Settings, CipherStyle)
  useEffect(() => {
    if (!particleSystemRef.current || !targetsRef.current) return;

    const cleanText = text || "Colorsphere";
    const len = cleanText.length;

    // Pre-calculate colors for the string (legacy cipher)
    const legacyColors = cleanText.split('').map(char => getColorForChar(char));

    const colorAttr = particleSystemRef.current.geometry.attributes.color;
    const targets = targetsRef.current;

    for (let i = 0; i < CONFIG.particleCount; i++) {
      const charIndex = i % len;

      // Determine color based on cipher style or legacy
      let color: THREE.Color;
      if (cipherStyle && cipherStyle.colors && cipherStyle.colors.length > 0) {
        // Use cipher style colors
        color = getCipherColor(cipherStyle, charIndex, len, i, CONFIG.particleCount);
      } else {
        // Use legacy character-based coloring
        color = legacyColors[charIndex];
      }

      // Update Color
      colorAttr.setXYZ(i, color.r, color.g, color.b);

      // Calculate Target Position based on Mode
      let pos = { x: 0, y: 0, z: 0 };
      const progress = (charIndex + Math.random()) / len;

      if (mode === 'sphere') {
        // SPHERE LOGIC: Latitude Bands
        const phi = progress * Math.PI;
        const theta = Math.random() * Math.PI * 2;
        const r = 1.8;
        pos.x = r * Math.sin(phi) * Math.cos(theta);
        pos.y = r * Math.cos(phi);
        pos.z = r * Math.sin(phi) * Math.sin(theta);
      }
      else if (mode === 'token') {
        // TOKEN LOGIC: Concentric Rings
        const rMin = 0.5;
        const rMax = 2.2;
        const r = rMin + (progress * (rMax - rMin));
        const theta = Math.random() * Math.PI * 2;
        pos.x = r * Math.cos(theta);
        pos.y = r * Math.sin(theta);
        pos.z = (Math.random() - 0.5) * 0.1;
      }
      else if (mode === 'mandala') {
        // MANDALA LOGIC: Fibonacci Spiral
        const r = progress * 2.5;
        const angle = i * 2.39996;
        const petal = Math.sin(angle * 5) * 0.2;
        pos.x = r * Math.cos(angle);
        pos.y = r * Math.sin(angle);
        pos.z = petal;
      }

      // Update Target Buffer
      targets[i * 3] = pos.x;
      targets[i * 3 + 1] = pos.y;
      targets[i * 3 + 2] = pos.z;
    }

    particleSystemRef.current.geometry.attributes.color.needsUpdate = true;

  }, [text, mode, cipherStyle]); // Re-run when text, mode, or cipher style changes


  // 3. HANDLE SETTINGS (Inspection Mode Check)
  useEffect(() => {
    if (!controlsRef.current) return;

    // Determine current speed based on mode settings
    let currentSpeed = 0;
    if (mode === 'sphere') currentSpeed = settings.sphere.rotationSpeed;
    if (mode === 'token') currentSpeed = settings.token.rotationSpeed;
    if (mode === 'mandala') currentSpeed = settings.token.rotationSpeed; // Use token speed as fallback

    // If speed is 0, enable Inspection Mode
    if (currentSpeed === 0) {
        controlsRef.current.enabled = true;
        if (canvasRef.current) canvasRef.current.style.cursor = 'grab';
    } else {
        controlsRef.current.enabled = false;
        if (canvasRef.current) canvasRef.current.style.cursor = 'default';
    }
  }, [settings, mode]);


  // 4. MOUSE INTERACTION (Momentum for Auto-Spin)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Only apply momentum if NOT in inspection mode
      if (controlsRef.current?.enabled) return;

      const x = (e.clientX - window.innerWidth / 2) * CONFIG.mouseSensitivity;
      const y = (e.clientY - window.innerHeight / 2) * CONFIG.mouseSensitivity;

      // Apply smoothed momentum target
      rotationStateRef.current.velX = Math.max(Math.min(x * 0.05, CONFIG.maxRotationSpeed), -CONFIG.maxRotationSpeed);
      rotationStateRef.current.velY = Math.max(Math.min(y * 0.05, CONFIG.maxRotationSpeed), -CONFIG.maxRotationSpeed);
    };

    const handleMouseLeave = () => {
       rotationStateRef.current.velX = 0;
       rotationStateRef.current.velY = 0;
    };

    window.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(70vh,70vw)] h-[min(70vh,70vw)] flex items-center justify-center">
      <canvas ref={canvasRef} className="w-full h-full outline-none" />
    </div>
  );
};

export default ThreeCanvas;
