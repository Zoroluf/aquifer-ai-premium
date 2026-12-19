import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { EarthFallback } from './EarthFallback';

// Convert lat/lng (degrees) to 3D Cartesian coordinates on a sphere of radius R
function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

// Create a rich high-contrast procedural Earth map emphasizing Eurasia/Africa/Middle East
// so it loads instantaneously with zero external texture CDN failures or CORS issues.
function createEarthTexture(): { colorMap: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 512;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const em = emCanvas.getContext('2d')!;

  // Deep ocean navy base
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#041224');
  oceanGrad.addColorStop(0.5, '#030d1d');
  oceanGrad.addColorStop(1, '#020812');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  em.fillStyle = '#000000';
  em.fillRect(0, 0, w, h);

  // Subtle bathymetry latitude/longitude grid lines for aerospace telemetry aesthetic
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.lineWidth = 0.7;
  for (let x = 0; x < w; x += w / 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += h / 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Helper to project lon/lat to canvas coords
  const px = (lng: number, lat: number): [number, number] => [
    ((lng + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  const drawLand = (coords: [number, number][], fill = '#0b2236', stroke = '#1f6f78') => {
    ctx.beginPath();
    coords.forEach(([lng, lat], i) => {
      const [x, y] = px(lng, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  };

  // Simplified yet accurate macro continent polygons (heavy visual fidelity around Middle East)
  // Africa
  drawLand([
    [-17, 15], [-16, 21], [-10, 31], [-5, 35], [10, 37], [12, 33], [24, 32],
    [32, 31], [34, 27], [38, 20], [43, 12], [51, 12], [49, 5], [41, -3],
    [40, -15], [35, -24], [28, -33], [18, -34], [14, -22], [12, -6], [8, 4],
    [0, 5], [-8, 5], [-15, 11],
  ]);

  // Europe
  drawLand([
    [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 55], [10, 58],
    [5, 62], [14, 68], [28, 70], [40, 67], [55, 68], [60, 56], [46, 47],
    [38, 45], [30, 42], [26, 40], [23, 37], [18, 40], [12, 44], [6, 43], [0, 39],
  ]);

  // Arabian Peninsula (emphasized!)
  drawLand(
    [
      [34.5, 29.5], [36, 31], [41, 32], [46, 30.5], [48.5, 29.2], [50.2, 26.5],
      [51.5, 25.0], [54.2, 24.4], [56.3, 25.5], [59.5, 22.6], [56.0, 18.8],
      [52.5, 16.4], [46.5, 13.5], [43.5, 12.6], [41.2, 16.5], [38.5, 21.8],
      [35.2, 27.6],
    ],
    '#0e3144',
    '#22d3ee',
  );

  // Asia
  drawLand([
    [40, 67], [60, 69], [92, 72], [130, 72], [168, 66], [160, 54], [142, 52],
    [135, 44], [128, 35], [122, 31], [119, 24], [109, 20], [104, 10], [99, 14],
    [92, 22], [87, 21], [80, 12], [77, 8], [72, 20], [67, 24], [60, 25.5],
    [56.8, 27.2], [50.5, 29.8], [46, 31], [40, 34], [35.5, 36.8], [28, 36.8],
    [27, 41], [35, 42], [44, 42], [52, 46], [58, 56],
  ]);

  // Australia
  drawLand([
    [114, -22], [122, -16], [131, -12], [137, -14], [142, -11], [150, -21],
    [153, -28], [149, -37], [138, -35], [125, -33], [115, -34], [113, -26],
  ]);

  // Americas (subtle far side context)
  drawLand([
    [-168, 66], [-135, 69], [-96, 68], [-64, 59], [-55, 49], [-70, 41],
    [-81, 25], [-97, 22], [-88, 16], [-78, 8], [-85, 11], [-105, 21],
    [-122, 38], [-135, 55],
  ]);
  drawLand([
    [-78, 9], [-62, 10], [-48, -2], [-35, -8], [-40, -22], [-54, -34],
    [-68, -54], [-74, -44], [-72, -18], [-80, -4],
  ]);

  // Illuminate the Middle East & Al Dhafra Aquifer Belt on emissive map
  const glowAt = (lng: number, lat: number, r: number, color: string, alpha: number) => {
    const [x, y] = px(lng, lat);
    const g = em.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    em.globalAlpha = alpha;
    em.fillStyle = g;
    em.beginPath();
    em.arc(x, y, r, 0, Math.PI * 2);
    em.fill();
    em.globalAlpha = 1;
  };

  // Al Dhafra & UAE luminous core
  glowAt(53.7, 23.6, 52, '#22d3ee', 0.92);
  glowAt(54.37, 24.45, 28, '#6ee7b7', 0.85);
  glowAt(55.27, 25.2, 22, '#22d3ee', 0.65);
  glowAt(52.73, 24.1, 22, '#14b8a6', 0.72);
  glowAt(53.78, 23.13, 24, '#10b981', 0.85);

  // Subtle regional network illumination across Arabian Peninsula / Gulf
  const cities: [number, number, number][] = [
    [46.7, 24.7, 16], [51.5, 25.3, 14], [58.4, 23.6, 15], [47.9, 29.3, 13],
    [39.2, 21.5, 14], [31.2, 30.0, 14], [35.9, 31.9, 12], [50.6, 26.2, 12],
    [44.4, 33.3, 12], [72.8, 19.0, 10], [36.8, -1.3, 9], [12.5, 41.9, 9],
  ];
  cities.forEach(([lng, lat, r]) => glowAt(lng, lat, r, '#22d3ee', 0.45));

  // Add subtle subterranean aquifer contour veins beneath Arabia
  em.strokeStyle = 'rgba(16, 185, 129, 0.48)';
  em.lineWidth = 1.4;
  const veinPaths: [number, number][][] = [
    [[44, 27], [48, 25.2], [51.8, 23.9], [53.8, 23.2], [56, 22.8]],
    [[46, 21], [49.5, 22.1], [52.8, 23.1], [54.6, 24.2]],
    [[51.8, 24.1], [53.2, 24.0], [54.5, 24.5], [55.7, 24.8]],
  ];
  veinPaths.forEach((path) => {
    em.beginPath();
    path.forEach(([lng, lat], i) => {
      const [x, y] = px(lng, lat);
      if (i === 0) em.moveTo(x, y);
      else em.lineTo(x, y);
    });
    em.stroke();
  });

  // Scatter subtle micro-star-like city lights
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * w;
    const y = h * 0.16 + Math.random() * (h * 0.64);
    const alpha = 0.08 + Math.random() * 0.25;
    em.fillStyle = Math.random() > 0.35 ? `rgba(34, 211, 238, ${alpha})` : `rgba(110, 231, 183, ${alpha})`;
    em.fillRect(x, y, 1.4, 1.4);
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.needsUpdate = true;

  return { colorMap, emissiveMap };
}

// Custom GLSL Fresnel volumetric atmosphere shader
const atmosphereVertexShader = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const atmosphereFragmentShader = `
  varying vec3 vNormal;
  void main() {
    float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
    vec3 glow = mix(vec3(0.06, 0.72, 0.51), vec3(0.13, 0.83, 0.93), 0.65);
    gl_FragColor = vec4(glow, intensity * 0.95);
  }
`;

// Monitoring stations on the globe centered on Al Dhafra + regional Middle East telemetry links
const GLOBE_NODES: { lat: number; lng: number; color: string; size: number; primary?: boolean }[] = [
  { lat: 23.13, lng: 53.78, color: '#22d3ee', size: 0.048, primary: true }, // Liwa
  { lat: 23.66, lng: 53.7, color: '#6ee7b7', size: 0.04, primary: true }, // Madinat Zayed
  { lat: 24.1, lng: 52.73, color: '#f43f5e', size: 0.036 }, // Ruwais coastal
  { lat: 23.84, lng: 52.81, color: '#14b8a6', size: 0.032 }, // Ghayathi
  { lat: 24.09, lng: 53.49, color: '#f59e0b', size: 0.032 }, // Mirfa
  { lat: 24.45, lng: 54.38, color: '#22d3ee', size: 0.036 }, // Abu Dhabi
  { lat: 24.71, lng: 46.68, color: '#10b981', size: 0.025 }, // Riyadh link
  { lat: 25.29, lng: 51.53, color: '#22d3ee', size: 0.024 }, // Doha link
  { lat: 23.59, lng: 58.38, color: '#14b8a6', size: 0.024 }, // Muscat link
  { lat: 29.38, lng: 47.98, color: '#22d3ee', size: 0.022 }, // Kuwait link
  { lat: 21.49, lng: 39.19, color: '#10b981', size: 0.024 }, // Red Sea corridor
];

const ARC_PAIRS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [1, 4], [4, 5],
  [5, 6], [5, 7], [5, 8], [6, 9], [6, 10], [0, 8],
];

function GlobeScene({ reducedMotion }: { reducedMotion: boolean }) {
  const earthGroup = useRef<THREE.Group>(null);
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const particleRef = useRef<THREE.Points>(null);
  const radius = 2.15;

  const { colorMap, emissiveMap } = useMemo(() => createEarthTexture(), []);

  useEffect(() => {
    return () => {
      colorMap.dispose();
      emissiveMap.dispose();
    };
  }, [colorMap, emissiveMap]);

  // Initial rotation facing the Arabian Peninsula / Al Dhafra directly toward the viewer
  // At lng=53.7, theta = (53.7+180)deg; rotating around Y by ~ -2.5 rad brings Middle East front-center
  const baseRotY = -2.46;

  // Build glowing orbital connection arcs
  const arcLines = useMemo(() => {
    return ARC_PAIRS.map(([a, b], idx) => {
      const start = latLngToVec3(GLOBE_NODES[a].lat, GLOBE_NODES[a].lng, radius + 0.01);
      const end = latLngToVec3(GLOBE_NODES[b].lat, GLOBE_NODES[b].lng, radius + 0.01);
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(radius + 0.18 + dist * 0.25);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const pts = curve.getPoints(36);
      const geometry = new THREE.BufferGeometry().setFromPoints(pts);
      const material = new THREE.LineBasicMaterial({
        color: idx % 2 === 0 ? '#22d3ee' : '#10b981',
        transparent: true,
        opacity: idx < 5 ? 0.65 : 0.35,
      });
      return new THREE.Line(geometry, material);
    });
  }, []);

  useEffect(() => {
    return () => {
      arcLines.forEach((line) => {
        line.geometry.dispose();
        (line.material as THREE.Material).dispose();
      });
    };
  }, [arcLines]);

  // Ambient atmospheric dust particles
  const particleGeo = useMemo(() => {
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.65 + Math.random() * 2.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => particleGeo.dispose();
  }, [particleGeo]);

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    if (earthGroup.current) {
      if (reducedMotion) {
        earthGroup.current.rotation.y = baseRotY;
        earthGroup.current.rotation.x = 0.28;
      } else {
        // Gentle oscillation centered around Middle East + subtle pointer parallax
        earthGroup.current.rotation.y = baseRotY + Math.sin(t * 0.14) * 0.24 + pointer.x * 0.12;
        earthGroup.current.rotation.x = 0.28 + pointer.y * 0.08 + Math.cos(t * 0.11) * 0.03;
      }
    }
    if (particleRef.current && !reducedMotion) {
      particleRef.current.rotation.y = t * 0.025;
      particleRef.current.rotation.x = t * 0.01;
    }
    pulseRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const s = reducedMotion ? 1.25 : 1 + ((t * 1.1 + idx * 0.4) % 1.4);
      mesh.scale.setScalar(s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = reducedMotion ? 0.4 : Math.max(0, 0.72 * (1 - (s - 1) / 1.4));
    });
  });

  return (
    <group position={[1.4, -0.05, 0]}>
      {/* Deep space stars */}
      <Stars radius={45} depth={30} count={1400} factor={2.4} saturation={0.3} fade speed={reducedMotion ? 0 : 0.4} />

      <group ref={earthGroup} rotation={[0.28, baseRotY, 0]}>
        {/* Subtle inner glowing subterranean aquifer shell */}
        <mesh>
          <sphereGeometry args={[radius * 0.965, 40, 40]} />
          <meshBasicMaterial color="#0d9488" transparent opacity={0.18} wireframe />
        </mesh>

        {/* Primary Earth surface */}
        <mesh>
          <sphereGeometry args={[radius, 64, 64]} />
          <meshStandardMaterial
            map={colorMap}
            emissiveMap={emissiveMap}
            emissive="#14b8a6"
            emissiveIntensity={1.65}
            roughness={0.72}
            metalness={0.22}
          />
        </mesh>

        {/* Subtle telemetry latitude ring */}
        <mesh rotation={[Math.PI / 2 - 0.18, 0.12, 0]}>
          <ringGeometry args={[radius + 0.34, radius + 0.348, 96]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>

        {/* Glowing groundwater monitoring nodes */}
        {GLOBE_NODES.map((node, i) => {
          const p = latLngToVec3(node.lat, node.lng, radius + 0.015);
          return (
            <group key={i} position={p}>
              <mesh>
                <sphereGeometry args={[node.size, 14, 14]} />
                <meshBasicMaterial color={node.color} />
              </mesh>
              <mesh
                ref={(el) => {
                  pulseRefs.current[i] = el;
                }}
              >
                <sphereGeometry args={[node.size * 1.45, 14, 14]} />
                <meshBasicMaterial color={node.color} transparent opacity={0.5} depthWrite={false} />
              </mesh>
            </group>
          );
        })}

        {/* Environmental telemetry data arcs */}
        {arcLines.map((line, i) => (
          <primitive key={i} object={line} />
        ))}
      </group>

      {/* Outer Fresnel volumetric atmosphere halo */}
      <mesh>
        <sphereGeometry args={[radius * 1.135, 64, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVertexShader}
          fragmentShader={atmosphereFragmentShader}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Orbital atmospheric particles */}
      <points ref={particleRef} geometry={particleGeo}>
        <pointsMaterial
          color="#5eead4"
          size={0.022}
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

interface EarthHeroCanvasProps {
  reducedMotion?: boolean;
}

export function EarthHeroCanvas({ reducedMotion = false }: EarthHeroCanvasProps) {
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }
  }, []);

  if (!webglOk) {
    return <EarthFallback />;
  }

  return (
    <div className="h-full w-full" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 6.2], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setWebglOk(false);
          });
        }}
      >
        <ambientLight intensity={0.45} color="#7dd3fc" />
        <directionalLight position={[-4, 3, 5]} intensity={1.85} color="#e0f2fe" />
        <directionalLight position={[5, -2, -3]} intensity={1.1} color="#10b981" />
        <pointLight position={[2.2, 0.8, 3.2]} intensity={1.8} color="#22d3ee" distance={10} />
        <GlobeScene reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
