import React, { useMemo, useRef, forwardRef, useImperativeHandle } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { ParticleTrack, DeviceStructure, LayerInfo } from '../../types';

export interface ParticleTrackViewerHandle {
  getCanvas: () => HTMLCanvasElement | null;
  captureScreenshot: () => string | null;
}

interface DeviceLayerProps {
  layer: LayerInfo;
  size?: number;
}

const DeviceLayer: React.FC<DeviceLayerProps> = ({ layer, size = 10 }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  return (
    <mesh
      ref={meshRef}
      position={[0, layer.zPosition, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial
        color={layer.color}
        transparent
        opacity={0.6}
        side={THREE.DoubleSide}
        metalness={0.3}
        roughness={0.4}
      />
    </mesh>
  );
};

interface ParticlePathProps {
  track: ParticleTrack;
}

const ParticlePath: React.FC<ParticlePathProps> = ({ track }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  const points = useMemo(() => {
    return track.path.map(
      (p) => new THREE.Vector3(p.x * 0.5, p.z * 0.5, p.y * 0.5)
    );
  }, [track.path]);

  const color = useMemo(() => {
    switch (track.particleType) {
      case 'proton': return '#00ffff';
      case 'neutron': return '#ffff00';
      case 'alpha': return '#ff6600';
      case 'heavy_ion': return '#ff0066';
      case 'electron': return '#00ff66';
      case 'gamma': return '#cc00ff';
      default: return '#00ffff';
    }
  }, [track.particleType]);

  useFrame((state) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.MeshBasicMaterial;
      const pulse = 0.7 + 0.3 * Math.sin(state.clock.elapsedTime * 2 + track.id.charCodeAt(0));
      material.opacity = pulse;
    }
  });

  const tubeGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, points.length * 2, 0.03, 4, false);
  }, [points]);

  return (
    <mesh ref={meshRef} geometry={tubeGeometry}>
      <meshBasicMaterial color={color} transparent opacity={0.8} />
    </mesh>
  );
};

interface SceneProps {
  tracks: ParticleTrack[];
  structure: DeviceStructure;
}

const Scene: React.FC<SceneProps> = ({ tracks, structure }) => {
  return (
    <>
      <PerspectiveCamera makeDefault position={[15, 15, 15]} fov={50} />
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        minDistance={5}
        maxDistance={50}
      />
      
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#ffffff" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4488ff" />
      <pointLight position={[0, 10, -10]} intensity={0.5} color="#00ffff" />
      
      <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
      
      <group>
        {structure.layers.map((layer) => (
          <DeviceLayer key={layer.id} layer={layer} />
        ))}
      </group>
      
      <group>
        {tracks.slice(0, 30).map((track) => (
          <ParticlePath key={track.id} track={track} />
        ))}
      </group>
      
      <gridHelper args={[20, 20, '#334155', '#1e293b']} position={[0, -3, 0]} />
    </>
  );
};

interface ParticleTrackViewerProps {
  tracks: ParticleTrack[];
  structure: DeviceStructure;
  height?: string;
}

export const ParticleTrackViewer = forwardRef<ParticleTrackViewerHandle, ParticleTrackViewerProps>(
  ({ tracks, structure, height = '400px' }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useImperativeHandle(ref, () => ({
      getCanvas: () => canvasRef.current,
      captureScreenshot: () => {
        if (canvasRef.current) {
          try {
            return canvasRef.current.toDataURL('image/png');
          } catch (e) {
            console.error('截图失败:', e);
            return null;
          }
        }
        return null;
      },
    }));

    const handleCreated = (state: { gl: THREE.WebGLRenderer }) => {
      canvasRef.current = state.gl.domElement;
    };

    return (
      <div
        ref={containerRef}
        className="w-full rounded-lg overflow-hidden bg-slate-950 border border-slate-700"
        style={{ height }}
      >
        <Canvas
          gl={{ 
            antialias: true, 
            alpha: false,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
          }}
          onCreated={handleCreated}
        >
          <color attach="background" args={['#020617']} />
          <fog attach="fog" args={['#020617', 20, 60]} />
          <Scene tracks={tracks} structure={structure} />
        </Canvas>
      </div>
    );
  }
);

ParticleTrackViewer.displayName = 'ParticleTrackViewer';
