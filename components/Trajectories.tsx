import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Trail } from '@react-three/drei';
import * as THREE from 'three';
import { Shot } from '../types';
import { COLORS } from '../constants';

interface TrajectoriesProps {
  shots: Shot[];
  showTrajectories: boolean;
  isLocked: boolean;
}

// Individual animated shot component for performance
const AnimatedShot: React.FC<{ shot: Shot; showTrajectories: boolean; isLocked: boolean }> = ({ shot, showTrajectories, isLocked }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Random offset so they don't all start at exactly the same time
  const speed = 0.5 + Math.random() * 0.5; // Random speed multiplier
  const timeOffset = Math.random() * 100;

  useFrame((state) => {
    // Only animate if the mesh exists (which implies isLocked is true)
    if (meshRef.current) {
      // Calculate progress (0 to 1) based on time
      const t = (state.clock.elapsedTime * speed + timeOffset) % 1;
      
      // Sample position from the pre-computed trajectory
      const points = shot.trajectory;
      
      // Safety check
      if (!points || points.length < 2) return;

      const totalSegments = points.length - 1;
      const indexFloat = t * totalSegments;
      const index = Math.floor(indexFloat);
      const nextIndex = Math.min(index + 1, totalSegments);
      const alpha = indexFloat - index;
      
      // Linear interpolation between the two closest points
      const p1 = points[index];
      const p2 = points[nextIndex];
      
      meshRef.current.position.x = p1.x + (p2.x - p1.x) * alpha;
      meshRef.current.position.y = p1.y + (p2.y - p1.y) * alpha;
      meshRef.current.position.z = p1.z + (p2.z - p1.z) * alpha;

      // Scale effect: grow as it flies, shrink at end
      const scale = t < 0.1 ? t * 10 : (t > 0.9 ? (1 - t) * 10 : 1);
      meshRef.current.scale.setScalar(scale);
    }
  });

  return (
    <>
      {/* The Ball - Only render when locked */}
      {isLocked && (
        <Trail
          width={0.4} // Exact ball diameter for realistic "smear"
          length={8} // Longer history for smoother flow
          color={new THREE.Color(shot.isGoal ? COLORS.goalPoint : COLORS.missPoint)}
          attenuation={(t) => t} // Linear taper to keep the trail visible longer
        >
          <mesh ref={meshRef} castShadow receiveShadow>
            <sphereGeometry args={[0.2, 32, 32]} />
            <meshPhysicalMaterial 
              color={shot.isGoal ? COLORS.goalPoint : COLORS.missPoint}
              emissive={shot.isGoal ? COLORS.goalPoint : COLORS.missPoint}
              emissiveIntensity={2} 
              toneMapped={false}
              roughness={0.2}
              metalness={0.1}
              clearcoat={1.0}
              clearcoatRoughness={0.1}
            />
          </mesh>
        </Trail>
      )}
      
      {/* The Static Trail (Conditional on showTrajectories) */}
      {showTrajectories && (
        <Line
          points={shot.trajectory}
          color={shot.isGoal ? COLORS.goalPoint : COLORS.missPoint}
          lineWidth={2} // Thicker lines for better visibility
          transparent
          opacity={0.3} // Higher opacity
        />
      )}

       {/* Impact Point (Small dot) - Show only when locked (result reveal) */}
       {isLocked && (
         <mesh position={shot.end}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color={shot.isGoal ? COLORS.goalPoint : COLORS.missPoint} transparent opacity={0.8} toneMapped={false} />
         </mesh>
       )}
    </>
  );
};

export const Trajectories: React.FC<TrajectoriesProps> = ({ shots, showTrajectories, isLocked }) => {
  return (
    <group>
      {shots.map((shot) => (
        <AnimatedShot key={shot.id} shot={shot} showTrajectories={showTrajectories} isLocked={isLocked} />
      ))}
    </group>
  );
};