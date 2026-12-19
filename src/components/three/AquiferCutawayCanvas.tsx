import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface CutawaySceneProps {
  waterLevelPct: number; // 0 = deepest (depleted), 100 = highest water table
  showPlume: boolean;
  showLabels: boolean;
  reducedMotion: boolean;
  activeLayer: string | null;
}

function CutawayBlock({
  waterLevelPct,
  showPlume,
  showLabels,
  reducedMotion,
  activeLayer,
}: CutawaySceneProps) {
  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const plumeRef = useRef<THREE.Mesh>(null);
  const beaconRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Block dimensions: 8 wide x 4.4 tall x 3.6 deep
  const W = 8;
  const D = 3.6;

  // Map waterLevelPct (0-100) to water table Y coordinate inside the aquifer stratum (-1.25 to +0.35)
  const waterTopY = -1.15 + (waterLevelPct / 100) * 1.4;
  const aquiferBottomY = -1.55;
  const waterHeight = Math.max(0.28, waterTopY - aquiferBottomY);
  const waterCenterY = aquiferBottomY + waterHeight / 2;

  // Flowing groundwater particles inside the saturated zone
  const particleCount = 190;
  const particleData = useMemo(() => {
    return Array.from({ length: particleCount }, () => ({
      x: (Math.random() - 0.5) * (W - 0.3),
      yNorm: Math.random(), // normalized 0..1 inside saturated band
      z: (Math.random() - 0.5) * (D - 0.3),
      speed: 0.4 + Math.random() * 0.65,
      scale: 0.042 + Math.random() * 0.038,
      phase: Math.random() * Math.PI * 2,
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Animate flowing groundwater particles moving left -> right along hydraulic gradient
    if (particlesRef.current) {
      for (let i = 0; i < particleCount; i++) {
        const p = particleData[i];
        const move = reducedMotion ? 0 : t * p.speed;
        const x = ((p.x + W / 2 + move) % (W - 0.25)) - (W / 2 - 0.125);
        const bob = reducedMotion ? 0 : Math.sin(t * 1.6 + p.phase) * 0.04;
        const y = aquiferBottomY + 0.1 + p.yNorm * (waterHeight - 0.2) + bob;
        dummy.position.set(x, y, p.z);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        particlesRef.current.setMatrixAt(i, dummy.matrix);
      }
      particlesRef.current.instanceMatrix.needsUpdate = true;
    }

    // Subtle contamination plume breathing
    if (plumeRef.current && showPlume) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 1.15) * 0.06;
      plumeRef.current.scale.set(pulse, 0.92 + (pulse - 1) * 0.4, pulse * 0.96);
    }

    // Well beacon pulsing
    beaconRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = reducedMotion ? 0.65 : 0.35 + Math.abs(Math.sin(t * 2.2 + idx)) * 0.55;
      const s = reducedMotion ? 1 : 1 + Math.sin(t * 2.2 + idx) * 0.22;
      mesh.scale.setScalar(s);
    });
  });

  const wells = [
    { x: -2.4, z: 0.4, label: 'AD-GH-019', status: '#10b981', depth: 2.35 },
    { x: 0.1, z: -0.35, label: 'AD-MZ-007', status: '#f59e0b', depth: 2.95 },
    { x: 2.25, z: 0.55, label: 'AD-RW-022', status: '#f43f5e', depth: 2.7 },
  ];

  const layerHighlight = (name: string) => (activeLayer === name ? 0.35 : 0.06);

  return (
    <group position={[0, 0.05, 0]}>
      {/* Desert ground surface cap */}
      <mesh position={[0, 1.38, 0]} receiveShadow>
        <boxGeometry args={[W, 0.24, D]} />
        <meshStandardMaterial color="#3c2f24" roughness={0.95} metalness={0.05} />
      </mesh>
      {/* Subtle sculpted sand dune ridge */}
      <mesh position={[-1.9, 1.56, -0.5]} scale={[2.4, 0.32, 1.25]}>
        <sphereGeometry args={[0.9, 24, 16]} />
        <meshStandardMaterial color="#4a392a" roughness={0.96} />
      </mesh>
      <mesh position={[1.4, 1.52, -0.9]} scale={[1.9, 0.24, 1.05]}>
        <sphereGeometry args={[0.85, 24, 16]} />
        <meshStandardMaterial color="#433426" roughness={0.96} />
      </mesh>

      {/* Layer 1: Unsaturated Aeolian Sand */}
      <mesh position={[0, 0.86, 0]}>
        <boxGeometry args={[W, 0.82, D]} />
        <meshStandardMaterial
          color="#2c2520"
          emissive="#f59e0b"
          emissiveIntensity={layerHighlight('sand')}
          roughness={0.9}
        />
      </mesh>

      {/* Layer 2: Caliche / Semi-Confining Clay Aquitard */}
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[W, 0.28, D]} />
        <meshStandardMaterial
          color="#1d2c36"
          emissive="#14b8a6"
          emissiveIntensity={layerHighlight('aquitard')}
          roughness={0.85}
        />
      </mesh>

      {/* Layer 3: Porous Sandstone Aquifer Frame (translucent glass cutaway) */}
      <mesh position={[0, -0.68, 0]}>
        <boxGeometry args={[W, 1.72, D]} />
        <meshStandardMaterial
          color="#0a2033"
          transparent
          opacity={0.48}
          emissive="#0ea5e9"
          emissiveIntensity={layerHighlight('aquifer')}
          roughness={0.4}
        />
      </mesh>

      {/* Animated Glowing Water Table Volume inside Aquifer */}
      <mesh position={[0, waterCenterY, 0]}>
        <boxGeometry args={[W - 0.06, waterHeight, D - 0.06]} />
        <meshPhysicalMaterial
          color="#0ea5a0"
          emissive="#0891b2"
          emissiveIntensity={0.55}
          transparent
          opacity={0.48}
          roughness={0.18}
          transmission={0.2}
        />
      </mesh>
      {/* Crisp glowing water table horizon line */}
      <mesh position={[0, waterTopY, 0]}>
        <boxGeometry args={[W - 0.02, 0.045, D - 0.02]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.92} />
      </mesh>

      {/* Flowing groundwater instanced particles */}
      <instancedMesh ref={particlesRef} args={[undefined, undefined, particleCount]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.88} />
      </instancedMesh>

      {/* Layer 4: Impermeable Deep Bedrock */}
      <mesh position={[0, -1.88, 0]}>
        <boxGeometry args={[W, 0.68, D]} />
        <meshStandardMaterial
          color="#09111c"
          emissive="#334155"
          emissiveIntensity={layerHighlight('bedrock')}
          roughness={0.95}
        />
      </mesh>

      {/* Fine wireframe outline framing the cutaway block */}
      <lineSegments position={[0, -0.35, 0]}>
        <edgesGeometry args={[new THREE.BoxGeometry(W + 0.04, 3.74, D + 0.04)]} />
        <lineBasicMaterial color="#22d3ee" transparent opacity={0.2} />
      </lineSegments>

      {/* Waste Containment Site on surface + vertical infiltration */}
      <group position={[1.45, 1.56, 0.35]}>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[1.35, 0.14, 0.95]} />
          <meshStandardMaterial color="#3b1d28" emissive="#f43f5e" emissiveIntensity={0.35} roughness={0.65} />
        </mesh>
        <mesh position={[-0.35, 0.18, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.22, 12]} />
          <meshStandardMaterial color="#9f1239" emissive="#f43f5e" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0.25, 0.16, 0.12]}>
          <boxGeometry args={[0.38, 0.16, 0.34]} />
          <meshStandardMaterial color="#881337" emissive="#fb7185" emissiveIntensity={0.3} />
        </mesh>
        {showLabels && (
          <Html position={[0, 0.62, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-full border border-rose-400/50 bg-midnight/85 px-2.5 py-0.5 font-mono text-[9px] tracking-wider text-rose-200 uppercase backdrop-blur-md">
              Waste Screening Site
            </div>
          </Html>
        )}
      </group>

      {/* Subsurface Contamination Plume */}
      {showPlume && (
        <group>
          {/* Vertical seepage streaks */}
          <mesh position={[1.45, 0.55, 0.35]}>
            <cylinderGeometry args={[0.2, 0.58, 1.9, 16, 1, true]} />
            <meshBasicMaterial color="#f43f5e" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* Spreading horizontal plume body inside water table */}
          <mesh ref={plumeRef} position={[1.95, waterTopY - 0.34, 0.35]} rotation={[0, 0, -0.06]}>
            <sphereGeometry args={[1.05, 24, 18]} />
            <meshBasicMaterial color="#f43f5e" transparent opacity={0.42} depthWrite={false} />
          </mesh>
          <mesh position={[2.22, waterTopY - 0.36, 0.38]}>
            <sphereGeometry args={[0.56, 20, 14]} />
            <meshBasicMaterial color="#fb7185" transparent opacity={0.55} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Monitoring Wells */}
      {wells.map((well, idx) => (
        <group key={well.label} position={[well.x, 1.5, well.z]}>
          {/* Borehole casing penetrating underground */}
          <mesh position={[0, -well.depth / 2, 0]}>
            <cylinderGeometry args={[0.045, 0.045, well.depth, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
          </mesh>
          {/* Glowing water sensor tip */}
          <mesh position={[0, waterTopY - 1.52, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshBasicMaterial color={well.status} />
          </mesh>
          {/* Surface monitoring wellhead */}
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.11, 0.14, 0.28, 12]} />
            <meshStandardMaterial color="#0f2940" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.34, 8]} />
            <meshStandardMaterial color="#94b0c4" />
          </mesh>
          {/* Pulsing beacon */}
          <mesh
            position={[0, 0.62, 0]}
            ref={(el) => {
              beaconRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.085, 14, 14]} />
            <meshBasicMaterial color={well.status} transparent opacity={0.7} />
          </mesh>
          {showLabels && (
            <Html position={[0, 0.92, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
              <div className="pointer-events-none flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-midnight/85 px-2.5 py-0.5 font-mono text-[9px] tracking-wider text-ice backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: well.status }} />
                {well.label}
              </div>
            </Html>
          )}
        </group>
      ))}

      {/* Layer labels neatly positioned on the front edge */}
      {showLabels && (
        <>
          <Html position={[-3.35, 0.88, 1.84]} center distanceFactor={13} zIndexRange={[2, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-midnight/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.14em] text-amber-200/90 uppercase backdrop-blur-sm">
              01 · Dune Sand
            </div>
          </Html>
          <Html position={[-3.35, 0.32, 1.84]} center distanceFactor={13} zIndexRange={[2, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-midnight/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.14em] text-teal-200/90 uppercase backdrop-blur-sm">
              02 · Aquitard
            </div>
          </Html>
          <Html position={[-3.35, waterTopY, 1.84]} center distanceFactor={13} zIndexRange={[2, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded border border-cyanElectric/45 bg-midnight/85 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.14em] text-cyanElectric uppercase">
              Water Table
            </div>
          </Html>
          <Html position={[-3.35, -1.85, 1.84]} center distanceFactor={13} zIndexRange={[2, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-midnight/75 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.14em] text-slate-300 uppercase backdrop-blur-sm">
              04 · Bedrock
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

interface AquiferCutawayCanvasProps {
  waterLevelPct: number;
  showPlume: boolean;
  showLabels: boolean;
  reducedMotion?: boolean;
  activeLayer?: string | null;
}

export function AquiferCutawayCanvas({
  waterLevelPct,
  showPlume,
  showLabels,
  reducedMotion = false,
  activeLayer = null,
}: AquiferCutawayCanvasProps) {
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      if (!c.getContext('webgl') && !c.getContext('experimental-webgl')) {
        setWebglOk(false);
      }
    } catch {
      setWebglOk(false);
    }
  }, []);

  if (!webglOk) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-2xl border border-white/10 bg-abyss p-8 text-center">
        <div>
          <p className="eyebrow mb-2">Cross-Section View</p>
          <p className="text-sm text-mist">
            Interactive 3D cutaway requires WebGL. Use the layer cards beside this panel to inspect Al Dhafra&apos;s subsurface geology.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full cursor-grab active:cursor-grabbing">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [4.2, 2.9, 9.8], fov: 36 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.65} color="#cbd5e1" />
        <directionalLight position={[6, 8, 6]} intensity={1.6} color="#e0f2fe" />
        <directionalLight position={[-6, -2, 3]} intensity={0.85} color="#14b8a6" />
        <pointLight position={[0, -0.4, 2.8]} intensity={1.4} color="#22d3ee" distance={9} />
        <CutawayBlock
          waterLevelPct={waterLevelPct}
          showPlume={showPlume}
          showLabels={showLabels}
          reducedMotion={reducedMotion}
          activeLayer={activeLayer}
        />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI * 0.28}
          maxPolarAngle={Math.PI * 0.52}
          minAzimuthAngle={-0.6}
          maxAzimuthAngle={0.75}
          autoRotate={false}
        />
      </Canvas>
    </div>
  );
}
