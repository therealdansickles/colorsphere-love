import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ImmersiveBackgroundProps {
  seed?: string;
  shape?: 'sphere' | 'token' | 'mandala';
}

const CONFIG = {
  particleCount: 5000,
  particleSize: 0.03,
  baseRotationSpeed: 0.0005,
  rainbowSpeed: 0.0002,
  morphSpeed: 0.03,
  mouseSensitivity: 0.02
};

export default function ImmersiveBackground({
  seed = 'colorsphere',
  shape = 'sphere'
}: ImmersiveBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const particleSystemRef = useRef<THREE.Points | null>(null);
  const targetPosRef = useRef<Float32Array | null>(null);
  const baseHSLArrayRef = useRef<Float32Array | null>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0, targetRotX: 0, targetRotY: 0 });

  // Hash function for seed -> number
  const cypherHash = (str: string): number => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) / 2147483647;
  };

  // Shape calculation functions
  const calculateSphere = (i: number, seedVal: number) => {
    const phi = Math.acos(-1 + (2 * i) / CONFIG.particleCount);
    const theta = Math.sqrt(CONFIG.particleCount * Math.PI) * phi;
    const r = 1.5 + (Math.random() - 0.5) * (0.3 * seedVal);

    return {
      x: r * Math.cos(theta) * Math.sin(phi),
      y: r * Math.sin(theta) * Math.sin(phi),
      z: r * Math.cos(phi)
    };
  };

  const calculateToken = (i: number, seedVal: number) => {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 1.5;
    const thickness = 0.2;
    const z = (Math.random() - 0.5) * thickness;
    const isRim = Math.random() > 0.85;
    const finalR = isRim ? 1.5 : radius;

    return {
      x: finalR * Math.cos(angle),
      y: finalR * Math.sin(angle),
      z: z
    };
  };

  const calculateMandala = (i: number, seedVal: number) => {
    const arms = 5 + Math.floor(seedVal * 5);
    const spin = i * 0.01;
    const angle = (i % arms) * (Math.PI * 2 / arms) + spin;
    const radius = (i / CONFIG.particleCount) * 2.0;
    const wave = Math.sin(radius * 10 + seedVal) * 0.2;

    return {
      x: radius * Math.cos(angle + wave),
      y: radius * Math.sin(angle + wave),
      z: (Math.random() - 0.5) * 0.1
    };
  };

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 3.5;
    cameraRef.current = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Particle geometry
    const geometry = new THREE.BufferGeometry();
    const currentPos = new Float32Array(CONFIG.particleCount * 3);
    const targetPos = new Float32Array(CONFIG.particleCount * 3);
    const colorArray = new Float32Array(CONFIG.particleCount * 3);
    const baseHSLArray = new Float32Array(CONFIG.particleCount * 3);

    // Initialize random positions
    for (let i = 0; i < CONFIG.particleCount * 3; i++) {
      currentPos[i] = (Math.random() - 0.5) * 10;
      targetPos[i] = currentPos[i];
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(currentPos, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

    // Material
    const material = new THREE.PointsMaterial({
      size: CONFIG.particleSize,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
    particleSystemRef.current = particleSystem;
    targetPosRef.current = targetPos;
    baseHSLArrayRef.current = baseHSLArray;

    // Mouse movement handler
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = (e.clientX - window.innerWidth / 2) * 0.001;
      mouseRef.current.y = (e.clientY - window.innerHeight / 2) * 0.001;
    };

    // Resize handler
    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    };

    document.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    // Animation loop
    const animate = () => {
      animationRef.current = requestAnimationFrame(animate);
      timeRef.current += 1;

      if (!particleSystemRef.current || !targetPosRef.current || !baseHSLArrayRef.current) return;

      const positions = particleSystemRef.current.geometry.attributes.position.array as Float32Array;
      const colors = particleSystemRef.current.geometry.attributes.color.array as Float32Array;

      // 1. Morphing
      for (let i = 0; i < positions.length; i++) {
        positions[i] += (targetPosRef.current[i] - positions[i]) * CONFIG.morphSpeed;
      }
      particleSystemRef.current.geometry.attributes.position.needsUpdate = true;

      // 2. Rotation
      mouseRef.current.targetRotY = mouseRef.current.targetRotY * 0.95 + mouseRef.current.x * CONFIG.mouseSensitivity;
      mouseRef.current.targetRotX = mouseRef.current.targetRotX * 0.95 + mouseRef.current.y * CONFIG.mouseSensitivity;

      particleSystemRef.current.rotation.y += CONFIG.baseRotationSpeed + mouseRef.current.targetRotY;
      particleSystemRef.current.rotation.x += mouseRef.current.targetRotX;

      // 3. Rainbow color shift
      const hueShift = (timeRef.current * CONFIG.rainbowSpeed) % 1.0;
      const colorHelper = new THREE.Color();

      for (let i = 0; i < CONFIG.particleCount; i++) {
        const i3 = i * 3;
        const h = (baseHSLArrayRef.current[i3] + hueShift) % 1.0;
        colorHelper.setHSL(h, baseHSLArrayRef.current[i3 + 1], baseHSLArrayRef.current[i3 + 2]);
        colors[i3] = colorHelper.r;
        colors[i3 + 1] = colorHelper.g;
        colors[i3 + 2] = colorHelper.b;
      }
      particleSystemRef.current.geometry.attributes.color.needsUpdate = true;

      // 4. Breathing effect
      const breath = Math.sin(timeRef.current * 0.02) * 0.02;
      particleSystemRef.current.scale.setScalar(1 + breath);

      if (rendererRef.current && cameraRef.current) {
        rendererRef.current.render(scene, cameraRef.current);
      }
    };

    animate();

    // Cleanup
    return () => {
      cancelAnimationFrame(animationRef.current);
      document.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
        rendererRef.current.dispose();
      }
    };
  }, []);

  // Update visuals when seed or shape changes
  useEffect(() => {
    if (!particleSystemRef.current || !targetPosRef.current || !baseHSLArrayRef.current) return;

    const seedVal = cypherHash(seed);

    // Update target positions based on shape
    for (let i = 0; i < CONFIG.particleCount; i++) {
      let pos;
      if (shape === 'token') pos = calculateToken(i, seedVal);
      else if (shape === 'mandala') pos = calculateMandala(i, seedVal);
      else pos = calculateSphere(i, seedVal);

      targetPosRef.current[i * 3] = pos.x;
      targetPosRef.current[i * 3 + 1] = pos.y;
      targetPosRef.current[i * 3 + 2] = pos.z;
    }

    // Update colors based on seed
    const hBase = seedVal;
    const sBase = 0.6 + (seedVal * 0.2);
    const lBase = 0.4 + (seedVal * 0.2);

    const colors = particleSystemRef.current.geometry.attributes.color.array as Float32Array;
    const colorHelper = new THREE.Color();

    for (let i = 0; i < CONFIG.particleCount; i++) {
      const i3 = i * 3;
      const hueVar = (Math.random() - 0.5) * 0.15;

      baseHSLArrayRef.current[i3] = (hBase + hueVar) % 1.0;
      baseHSLArrayRef.current[i3 + 1] = sBase;
      baseHSLArrayRef.current[i3 + 2] = lBase;

      colorHelper.setHSL(baseHSLArrayRef.current[i3], sBase, lBase);
      colors[i3] = colorHelper.r;
      colors[i3 + 1] = colorHelper.g;
      colors[i3 + 2] = colorHelper.b;
    }
    particleSystemRef.current.geometry.attributes.color.needsUpdate = true;
  }, [seed, shape]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0"
      style={{ opacity: 0.8 }}
    />
  );
}
