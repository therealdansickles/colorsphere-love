import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getColorForChar } from '@/lib/cipher';
import { VisualizationMode, VisualizationSettings } from './types';

interface ThreeCanvasProps {
  text: string;
  mode: VisualizationMode;
  settings: VisualizationSettings;
  layerOpacities: number[];
  onLayerOpacitiesInit: (opacities: number[]) => void;
}

// V3.3 PARTICLE MORPHING ENGINE - CONFIGURATION
const CONFIG = {
  particleCount: 8000,
  baseParticleSize: 0.035,
  morphSpeed: 0.04,
  mouseSensitivity: 0.01,
  maxRotationSpeed: 0.02,
  pulseAmplitude: 0.02,
  pulseFrequency: 0.02,
};

const ThreeCanvas = ({ text, mode, settings, layerOpacities, onLayerOpacitiesInit }: ThreeCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Particle System State
  const particleSystemRef = useRef<THREE.Points | null>(null);
  const targetsRef = useRef<Float32Array | null>(null);
  const rotationStateRef = useRef({ x: 0, y: 0, velX: 0, velY: 0 });
  const mouseRef = useRef({ x: 0, y: 0 });

  // Initialize layer opacities once
  useEffect(() => {
    if (layerOpacities.length === 0) {
      onLayerOpacitiesInit([1.0]);
    }
  }, []);

  // 1. INITIALIZATION - Scene, Camera, Renderer, Particles
  useEffect(() => {
    if (!canvasRef.current) return;

    // Scene Setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera Setup
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    camera.position.z = 4;
    cameraRef.current = camera;

    // Renderer Setup
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    // Orbit Controls (Always Available for Zoom)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 2;
    controls.maxDistance = 10;
    controls.enableRotate = false; // Rotation handled by auto-spin or inspection mode
    controlsRef.current = controls;

    // Particle Geometry & Material
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(CONFIG.particleCount * 3);
    const colors = new Float32Array(CONFIG.particleCount * 3);

    // Initialize particles with random scatter
    for (let i = 0; i < CONFIG.particleCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 10;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: CONFIG.baseParticleSize,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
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

      // A. Morphing Logic (Lerp particle positions to targets)
      const positions = particleSystemRef.current.geometry.attributes.position.array as Float32Array;
      const targets = targetsRef.current;

      let needsUpdate = false;
      for (let i = 0; i < CONFIG.particleCount * 3; i++) {
        const diff = targets[i] - positions[i];
        if (Math.abs(diff) > 0.001) {
          positions[i] += diff * CONFIG.morphSpeed;
          needsUpdate = true;
        }
      }
      if (needsUpdate) {
        particleSystemRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // B. Pulse Effect (Subtle breathing animation)
      const scale = 1 + Math.sin(time * CONFIG.pulseFrequency) * CONFIG.pulseAmplitude;
      particleSystemRef.current.scale.setScalar(scale);

      // C. Rotation Logic
      if (controls.enableRotate) {
        // Inspection Mode - User controls rotation
        controls.update();
      } else {
        // Auto-Spin Mode - Apply momentum and auto-rotation
        const { velX, velY } = rotationStateRef.current;

        // Get current rotation speed from settings
        let currentSpeed = 0.0005; // Default
        if (mode === 'sphere') currentSpeed = settings.sphere.rotationSpeed * 0.001;
        if (mode === 'token') currentSpeed = settings.token.rotationSpeed * 0.001;

        // Apply auto-rotation + momentum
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

  // 2. UPDATE PARTICLES - Text, Mode, Settings
  useEffect(() => {
    if (!particleSystemRef.current || !targetsRef.current) return;

    const cleanText = text || " ";
    const len = cleanText.length;

    // Pre-calculate colors for the string
    const stringColors = cleanText.split('').map(char => getColorForChar(char));

    const colorAttr = particleSystemRef.current.geometry.attributes.color;
    const targets = targetsRef.current;
    const material = particleSystemRef.current.material as THREE.PointsMaterial;

    // Get mode-specific settings
    let particleSize = CONFIG.baseParticleSize;
    let particleOpacity = 0.9;
    let blendingStrength = 1.0;

    if (mode === 'sphere') {
      particleSize = CONFIG.baseParticleSize * (1 + settings.sphere.spacing * 0.5);
      particleOpacity = 0.7 + (settings.sphere.innerGlow * 0.3);
      blendingStrength = settings.sphere.innerGlow;
    } else if (mode === 'token') {
      particleSize = CONFIG.baseParticleSize * (1 + settings.token.metalness * 0.3);
      particleOpacity = 0.8 + (settings.token.glowIntensity);
      blendingStrength = settings.token.glowIntensity * 2;
    } else if (mode === 'mandala') {
      particleSize = CONFIG.baseParticleSize * (1 + settings.mandala.metalness * 0.2);
      particleOpacity = 0.85;
    }

    // Apply layer opacity multiplier
    const layerOpacityMultiplier = layerOpacities[0] || 1.0;
    particleOpacity *= layerOpacityMultiplier;

    // Update material properties
    material.size = particleSize;
    material.opacity = particleOpacity;
    material.needsUpdate = true;

    // Calculate particle positions and colors for current mode
    for (let i = 0; i < CONFIG.particleCount; i++) {
      const charIndex = i % len;
      const color = stringColors[charIndex];

      // Update Color
      colorAttr.setXYZ(i, color.r, color.g, color.b);

      // Calculate Target Position based on Mode
      let pos = { x: 0, y: 0, z: 0 };
      const progress = (charIndex + Math.random()) / len;

      if (mode === 'sphere') {
        // SPHERE MODE - Particles distributed on sphere surface
        const phi = progress * Math.PI;
        const theta = Math.random() * Math.PI * 2;
        const r = 1.8 * (1 + settings.sphere.spacing * 0.2);
        pos.x = r * Math.sin(phi) * Math.cos(theta);
        pos.y = r * Math.cos(phi);
        pos.z = r * Math.sin(phi) * Math.sin(theta);
      } else if (mode === 'token') {
        // TOKEN MODE - Disc/ring formation
        const rMin = 0.5;
        const rMax = 2.2;
        const r = rMin + (progress * (rMax - rMin));
        const theta = Math.random() * Math.PI * 2;
        const thickness = settings.token.tokenThickness || 0.15;
        pos.x = r * Math.cos(theta);
        pos.y = r * Math.sin(theta);
        pos.z = (Math.random() - 0.5) * thickness;
      } else if (mode === 'mandala') {
        // MANDALA MODE - Flower/geometric pattern
        const r = progress * (settings.mandala.petalScale || 1.8) * 1.4;
        const angle = i * 2.39996; // Golden angle
        const petalModulation = Math.sin(angle * 5) * 0.2;
        const spacing = settings.mandala.layerSpacing || 0.9;
        pos.x = r * Math.cos(angle) * spacing;
        pos.y = r * Math.sin(angle) * spacing;
        pos.z = petalModulation;
      }

      // Update Target Buffer
      targets[i * 3] = pos.x;
      targets[i * 3 + 1] = pos.y;
      targets[i * 3 + 2] = pos.z;
    }

    colorAttr.needsUpdate = true;
  }, [text, mode, settings, layerOpacities]);

  // 3. INSPECTION MODE - Toggle rotation controls based on rotation speed
  useEffect(() => {
    if (!controlsRef.current) return;

    let currentSpeed = 0;
    if (mode === 'sphere') currentSpeed = settings.sphere.rotationSpeed;
    if (mode === 'token') currentSpeed = settings.token.rotationSpeed;

    // Enable inspection mode (user rotation) when speed is 0
    if (currentSpeed === 0) {
      controlsRef.current.enableRotate = true;
      if (canvasRef.current) canvasRef.current.style.cursor = 'grab';
    } else {
      controlsRef.current.enableRotate = false;
      if (canvasRef.current) canvasRef.current.style.cursor = 'default';
    }
  }, [settings, mode]);

  // 4. AMBIENT LIGHT - Scene brightness based on settings
  useEffect(() => {
    if (!sceneRef.current) return;

    let ambientLevel = 0.5;
    if (mode === 'sphere') ambientLevel = settings.sphere.ambientLight;
    if (mode === 'token') ambientLevel = settings.token.ambientLight;
    if (mode === 'mandala') ambientLevel = settings.mandala.ambientLight;

    // Adjust scene background opacity based on ambient light
    const bgAlpha = Math.floor(ambientLevel * 10).toString(16);
    sceneRef.current.background = new THREE.Color(`#${bgAlpha}${bgAlpha}${bgAlpha}`);
  }, [settings, mode]);

  // 5. MOUSE INTERACTION - Momentum for auto-spin
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Only apply momentum if NOT in inspection mode
      if (controlsRef.current?.enableRotate) return;

      const x = (e.clientX - window.innerWidth / 2) * CONFIG.mouseSensitivity;
      const y = (e.clientY - window.innerHeight / 2) * CONFIG.mouseSensitivity;

      // Apply smoothed momentum
      rotationStateRef.current.velX = Math.max(
        Math.min(x * 0.05, CONFIG.maxRotationSpeed),
        -CONFIG.maxRotationSpeed
      );
      rotationStateRef.current.velY = Math.max(
        Math.min(y * 0.05, CONFIG.maxRotationSpeed),
        -CONFIG.maxRotationSpeed
      );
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
