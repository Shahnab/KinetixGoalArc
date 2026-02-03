import React, { useState, useCallback, useRef } from 'react';
import { useThree, ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { PitchGeometry } from './PitchGeometry';
import { Trajectories } from './Trajectories';
import { Grass } from './Grass';
import { GridCell } from '../types';
import { COLORS, PITCH_LENGTH, PITCH_WIDTH, generateShotsForCell } from '../constants';

interface SceneProps {
  onCellHover: (cell: GridCell | null, count: number, isLocked: boolean) => void;
  showTrajectories: boolean;
}

export const Scene: React.FC<SceneProps> = ({ onCellHover, showTrajectories }) => {
  const [activeCell, setActiveCell] = useState<GridCell | null>(null);
  const [shots, setShots] = useState<any[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const hoverMeshRef = useRef<THREE.Mesh>(null);

  const CELL_SIZE = 2;

  const handlePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    // If locked, we ignore hover updates to allow inspection
    if (isLocked) return;

    e.stopPropagation();
    
    const x = e.point.x;
    const z = e.point.z;

    if (Math.abs(x) > PITCH_LENGTH / 2 || Math.abs(z) > PITCH_WIDTH / 2) {
      if (activeCell !== null) {
        setActiveCell(null);
        setShots([]);
        onCellHover(null, 0, false);
      }
      if (hoverMeshRef.current) hoverMeshRef.current.visible = false;
      return;
    }

    const snappedX = Math.round(x / CELL_SIZE) * CELL_SIZE;
    const snappedZ = Math.round(z / CELL_SIZE) * CELL_SIZE;
    const cellKey = `${snappedX},${snappedZ}`;

    if (!activeCell || activeCell.key !== cellKey) {
      const newCell = { x: snappedX, z: snappedZ, key: cellKey };
      const newShots = generateShotsForCell(snappedX, snappedZ);
      
      setActiveCell(newCell);
      setShots(newShots);
      onCellHover(newCell, newShots.length, false);

      if (hoverMeshRef.current) {
        hoverMeshRef.current.visible = true;
        hoverMeshRef.current.position.set(snappedX, 0.05, snappedZ);
      }
    }
  }, [activeCell, onCellHover, isLocked]);

  const handlePointerClick = useCallback((e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      // Lock on single click if not already locked
      if (!isLocked && activeCell) {
          setIsLocked(true);
          onCellHover(activeCell, shots.length, true);
      }
  }, [isLocked, activeCell, shots, onCellHover]);

  const handleDoubleClick = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    // Unlock on double click
    if (isLocked) {
        setIsLocked(false);
        // We don't verify activeCell here because unlock should just work
        // UI update will happen on next hover move or immediately if we want:
        if (activeCell) {
            onCellHover(activeCell, shots.length, false);
        }
    }
  }, [isLocked, activeCell, shots, onCellHover]);

  return (
    <>
      <color attach="background" args={['#02040a']} />
      
      {/* Fog - Dark atmosphere around the bright pitch */}
      <fog attach="fog" args={['#02040a', 20, 150]} />

      {/* Lighting: Stadium Floodlights */}
      <ambientLight intensity={0.6} color={"#ffffff"} />
      
      {/* Main floodlight from side */}
      <directionalLight 
        position={[20, 50, 20]} 
        intensity={1.5} 
        color="#ffffff"
        castShadow
      />
      
      {/* Fill light from opposite side */}
      <directionalLight 
        position={[-20, 30, -20]} 
        intensity={0.8} 
        color="#dbeafe" // Slight blue tint
      />

      <OrbitControls 
        makeDefault 
        minPolarAngle={0} 
        maxPolarAngle={Math.PI / 2.1} 
        minDistance={10}
        maxDistance={120}
        enablePan={true}
        target={[0, 0, 0]}
        dampingFactor={0.05}
      />

      {/* Post Processing - Subtle bloom for the ball/overlays */}
      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.6} 
            mipmapBlur 
            intensity={1.0} 
            radius={0.4}
        />
      </EffectComposer>

      {/* Realistic Grass Ground */}
      <group 
        onPointerMove={handlePointerMove}
        onClick={handlePointerClick}
        onDoubleClick={handleDoubleClick}
      >
        <Grass />
      </group>

      <PitchGeometry />
      
      {/* Selection Cursor */}
      <mesh 
        ref={hoverMeshRef} 
        rotation={[-Math.PI / 2, 0, 0]} 
        visible={false}
      >
        <planeGeometry args={[CELL_SIZE, CELL_SIZE]} />
        <meshBasicMaterial color={isLocked ? "#ffffff" : "#ffffff"} opacity={0.2} transparent />
        <lineSegments>
            <edgesGeometry args={[new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE)]} />
            <meshBasicMaterial color={isLocked ? "#ffffff" : "#ffffff"} toneMapped={false} />
        </lineSegments>
      </mesh>

      <Trajectories shots={shots} showTrajectories={showTrajectories} isLocked={isLocked} />
    </>
  );
};