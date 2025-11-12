import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { textToColors, parseTextToWords } from '@/lib/cipher';
import { VisualizationMode, VisualizationSettings, RotationState, SphereSettings, TokenSettings, MandalaSettings } from './types';

interface ThreeCanvasProps {
  text: string;
  mode: VisualizationMode;
  settings: VisualizationSettings;
  layerOpacities: number[];
  onLayerOpacitiesInit: (opacities: number[]) => void;
}

const ThreeCanvas = ({ text, mode, settings, layerOpacities, onLayerOpacitiesInit }: ThreeCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const meshGroupRef = useRef<THREE.Group | null>(null);
  const layerMeshesRef = useRef<THREE.Mesh[]>([]);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const directionalLightRef = useRef<THREE.DirectionalLight | null>(null);
  
  const rotationStateRef = useRef<{ current: RotationState; velocity: RotationState }>({
    current: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 }
  });
  const isDraggingRef = useRef(false);
  const previousMouseRef = useRef({ x: 0, y: 0 });
  
  // Refs to track latest mode and speed for reliable auto-rotation
  const modeRef = useRef(mode);
  const speedRef = useRef(mode === 'sphere' ? settings.sphere.rotationSpeed : mode === 'token' ? settings.token.rotationSpeed : 0);

  // Initialize Three.js scene
  useEffect(() => {
    if (!canvasRef.current) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 5;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio * 2, 3));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    rendererRef.current = renderer;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, settings.sphere.ambientLight);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);
    directionalLightRef.current = directionalLight;

    const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    scene.add(hemisphereLight);

    const backLight = new THREE.DirectionalLight(0x6666ff, 0.3);
    backLight.position.set(-5, -5, -5);
    scene.add(backLight);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);

      if (meshGroupRef.current && !isDraggingRef.current) {
        const { current, velocity } = rotationStateRef.current;
        current.x += velocity.x;
        current.y += velocity.y;

        velocity.x *= 0.95;
        velocity.y *= 0.95;

        // Auto-rotate for sphere and token modes only
        if (modeRef.current === 'sphere' || modeRef.current === 'token') {
          current.y += 0.005 * speedRef.current;
        }

        meshGroupRef.current.rotation.x = current.x;
        meshGroupRef.current.rotation.y = current.y;
      }

      if (rendererRef.current && cameraRef.current && sceneRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (!canvasRef.current || !cameraRef.current || !rendererRef.current) return;
      const container = canvasRef.current.parentElement;
      if (!container) return;

      const size = Math.min(container.clientWidth, container.clientHeight);
      cameraRef.current.aspect = 1;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(size, size);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Keep refs in sync with props
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    speedRef.current = mode === 'sphere' ? settings.sphere.rotationSpeed : mode === 'token' ? settings.token.rotationSpeed : 0;
  }, [settings.sphere.rotationSpeed, settings.token.rotationSpeed, mode]);

  // Update lighting
  useEffect(() => {
    if (ambientLightRef.current) {
      const ambientLight = mode === 'sphere' ? settings.sphere.ambientLight : mode === 'token' ? settings.token.ambientLight : settings.mandala.ambientLight;
      ambientLightRef.current.intensity = ambientLight;
    }
  }, [settings.sphere.ambientLight, settings.token.ambientLight, settings.mandala.ambientLight, mode]);

  // Update visualization
  useEffect(() => {
    if (!sceneRef.current) return;

    // Clear existing meshes
    if (meshGroupRef.current) {
      sceneRef.current.remove(meshGroupRef.current);
      meshGroupRef.current.traverse(child => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }

    const meshGroup = new THREE.Group();
    meshGroupRef.current = meshGroup;
    layerMeshesRef.current = [];

    const words = parseTextToWords(text);
    
    // Initialize layer opacities
    const opacities = words.map((_, index) => Math.max(0.3, 0.9 - (index * 0.15)));
    onLayerOpacitiesInit(opacities);

    if (mode === 'sphere') {
      createAdditiveSpheres(words, meshGroup, opacities, settings.sphere);
    } else if (mode === 'token') {
      createToken(words, meshGroup, settings.token);
    } else if (mode === 'mandala') {
      createMandala(text, meshGroup, settings.mandala);
    }

    sceneRef.current.add(meshGroup);

    // Ensure Mandala starts facing front and remains still until user interaction
    if (mode === 'mandala') {
      rotationStateRef.current.current = { x: 0, y: Math.PI };
      rotationStateRef.current.velocity = { x: 0, y: 0 };
      meshGroup.rotation.set(0, Math.PI, 0);
    }
  }, [text, mode, settings]);

  // Update layer opacities
  useEffect(() => {
    layerMeshesRef.current.forEach((mesh, index) => {
      if (mesh.material && layerOpacities[index] !== undefined) {
        (mesh.material as THREE.Material & { opacity: number }).opacity = layerOpacities[index];
      }
    });
  }, [layerOpacities]);

  const createAdditiveSpheres = (words: Array<{ text: string }>, group: THREE.Group, opacities: number[], sphereSettings: SphereSettings) => {
    words.forEach((wordObj, index) => {
      const colors = textToColors(wordObj.text);
      const radius = 1.5 - (index * 0.2 * sphereSettings.spacing);
      const segments = Math.max(colors.length * 2, 64);

      const geometry = new THREE.SphereGeometry(radius, segments, segments);
      const vertexColors = new Float32Array(geometry.attributes.position.count * 3);

      for (let i = 0; i < geometry.attributes.position.count; i++) {
        const colorIndex = Math.floor((i / geometry.attributes.position.count) * colors.length);
        const color = new THREE.Color(colors[colorIndex]);
        
        // Inner Glow controls brightness factor (range: 0.3-0.6)
        const brightnessFactor = 0.3 + (sphereSettings.innerGlow * 0.3);
        vertexColors[i * 3] = color.r * brightnessFactor;
        vertexColors[i * 3 + 1] = color.g * brightnessFactor;
        vertexColors[i * 3 + 2] = color.b * brightnessFactor;
      }

      geometry.setAttribute('color', new THREE.BufferAttribute(vertexColors, 3));

      const material = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        metalness: 0.3,
        roughness: 0.4,
        clearcoat: 0.8,
        transparent: true,
        opacity: opacities[index] * Math.pow(0.85, index),
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        emissiveIntensity: 0
      });

      const mesh = new THREE.Mesh(geometry, material);
      layerMeshesRef.current.push(mesh);
      group.add(mesh);
    });
  };

  const createToken = (words: Array<{ text: string }>, group: THREE.Group, tokenSettings: TokenSettings) => {
    const maxRadius = 1.5; // Match sphere size
    const thickness = tokenSettings.tokenThickness;

    words.forEach((wordObj, index) => {
      const innerRadius = (index * maxRadius) / Math.max(words.length, 1);
      const outerRadius = ((index + 1) * maxRadius) / Math.max(words.length, 1);
      const colors = textToColors(wordObj.text);

      colors.forEach((color, colorIndex) => {
        // Add small gap between segments to prevent color bleeding
        const angleGap = (0.5 * Math.PI) / 180; // 0.5 degree gap
        const angleStart = (colorIndex / colors.length) * Math.PI * 2 + angleGap / 2;
        const angleEnd = ((colorIndex + 1) / colors.length) * Math.PI * 2 - angleGap / 2;

        const shape = new THREE.Shape();
        const segments = 64;

        for (let i = 0; i <= segments; i++) {
          const angle = angleStart + (angleEnd - angleStart) * (i / segments);
          const x = Math.cos(angle) * outerRadius;
          const y = Math.sin(angle) * outerRadius;
          if (i === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        }

        for (let i = segments; i >= 0; i--) {
          const angle = angleStart + (angleEnd - angleStart) * (i / segments);
          const x = Math.cos(angle) * innerRadius;
          const y = Math.sin(angle) * innerRadius;
          shape.lineTo(x, y);
        }

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: false // Disable bevel to prevent color bleeding
        });

        const material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(color),
          metalness: tokenSettings.metalness,
          roughness: 0.2,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
          transparent: true,
          opacity: layerOpacities[index] || 1.0,
          emissive: new THREE.Color(color),
          emissiveIntensity: tokenSettings.glowIntensity,
          side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.z = -thickness / 2;
        group.add(mesh);
      });
    });
  };

  const createMandala = (textInput: string, group: THREE.Group, mandalaSettings: MandalaSettings) => {
    const colors = textToColors(textInput.replace(/ /g, ''));
    const symmetry = 8;
    const scale = mandalaSettings.petalScale;

    const layers = Math.ceil(colors.length / symmetry);
    const layerSpacing = mandalaSettings.layerSpacing;

    for (let layer = 0; layer < layers; layer++) {
      const radius = (0.5 + layer * 0.3) * scale;

      // Build one shared petal geometry per layer for stability and perf
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(
        radius * 0.3, radius * 0.2,
        radius * 0.6, radius * 0.8,
        0, radius
      );
      shape.bezierCurveTo(
        -radius * 0.6, radius * 0.8,
        -radius * 0.3, radius * 0.2,
        0, 0
      );

      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.06 + layer * 0.02,
        bevelEnabled: false
      });
      geometry.computeVertexNormals();

      for (let p = 0; p < symmetry; p++) {
        const idx = layer * symmetry + p;
        if (idx >= colors.length) break;

        const color = colors[idx];
        const material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(color),
          metalness: mandalaSettings.metalness,
          roughness: mandalaSettings.roughness,
          clearcoat: 0.5,
          clearcoatRoughness: mandalaSettings.roughness * 0.5,
          reflectivity: 0.8,
          transparent: true,
          opacity: layerOpacities[layer] || 1.0,
          depthWrite: true,
          depthTest: true,
          side: THREE.DoubleSide,
          wireframe: mandalaSettings.outlineMode,
          emissive: new THREE.Color(color).multiplyScalar(0.05),
          emissiveIntensity: 0.3
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.z = (p / symmetry) * Math.PI * 2;
        // Only per-layer z, with tiny epsilon to avoid exact z-fighting at extreme angles
        mesh.position.z = layer * layerSpacing + p * 0.0002;
        mesh.renderOrder = layer; // depthWrite handles most ordering
        group.add(mesh);
      }
    }
  };

  // Mouse/touch interaction
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      previousMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;

      const deltaX = e.clientX - previousMouseRef.current.x;
      const deltaY = e.clientY - previousMouseRef.current.y;

      rotationStateRef.current.velocity.x = 0;
      rotationStateRef.current.velocity.y = 0;

      rotationStateRef.current.current.x += deltaY * 0.02;
      rotationStateRef.current.current.y += deltaX * 0.02;

      // Apply rotation immediately for instant feedback
      if (meshGroupRef.current) {
        meshGroupRef.current.rotation.x = rotationStateRef.current.current.x;
        meshGroupRef.current.rotation.y = rotationStateRef.current.current.y;
      }

      previousMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      isDraggingRef.current = true;
      previousMouseRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current) return;

      const deltaX = e.touches[0].clientX - previousMouseRef.current.x;
      const deltaY = e.touches[0].clientY - previousMouseRef.current.y;

      rotationStateRef.current.velocity.x = 0;
      rotationStateRef.current.velocity.y = 0;

      rotationStateRef.current.current.x += deltaY * 0.02;
      rotationStateRef.current.current.y += deltaX * 0.02;

      // Apply rotation immediately for instant feedback
      if (meshGroupRef.current) {
        meshGroupRef.current.rotation.x = rotationStateRef.current.current.x;
        meshGroupRef.current.rotation.y = rotationStateRef.current.current.y;
      }

      previousMouseRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    };

    const handleTouchEnd = () => {
      isDraggingRef.current = false;
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', handleTouchEnd);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('mouseleave', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  // Zoom handlers (wheel + pinch) for all modes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cameraRef.current) return;

    let prevDist: number | null = null;

    const clampZ = (z: number) => Math.max(2, Math.min(10, z));

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      cameraRef.current.position.z = clampZ(cameraRef.current.position.z + e.deltaY * 0.005);
    };

    const handleTouchMovePinch = (e: TouchEvent) => {
      if (e.touches.length === 2 && cameraRef.current) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (prevDist != null) {
          const delta = prevDist - dist; // pinch out -> negative delta
          cameraRef.current.position.z = clampZ(cameraRef.current.position.z + delta * 0.01);
        }
        prevDist = dist;
      } else {
        prevDist = null;
      }
    };

    const handleTouchEndPinch = () => {
      prevDist = null;
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMovePinch, { passive: false });
    canvas.addEventListener('touchend', handleTouchEndPinch);
    canvas.addEventListener('touchcancel', handleTouchEndPinch);

    return () => {
      canvas.removeEventListener('wheel', handleWheel as any);
      canvas.removeEventListener('touchmove', handleTouchMovePinch as any);
      canvas.removeEventListener('touchend', handleTouchEndPinch as any);
      canvas.removeEventListener('touchcancel', handleTouchEndPinch as any);
    };
  }, []);

  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(70vh,70vw)] h-[min(70vh,70vw)] flex items-center justify-center cursor-grab active:cursor-grabbing">
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
};

export default ThreeCanvas;
