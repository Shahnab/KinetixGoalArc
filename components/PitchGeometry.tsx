import React, { useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { 
  HALF_LENGTH, HALF_WIDTH, COLORS, 
  PENALTY_BOX_DEPTH, PENALTY_BOX_WIDTH,
  GOAL_AREA_DEPTH, GOAL_AREA_WIDTH,
  GOAL_WIDTH, GOAL_HEIGHT
} from '../constants';

const LineShape: React.FC<{ points: [number, number, number][], color?: string, lineWidth?: number, opacity?: number }> = ({ 
  points, 
  color = COLORS.lines, 
  lineWidth = 3,
  opacity = 0.8 // Increased opacity for better visibility on grass
}) => {
  const vectors = useMemo(() => points.map(p => new THREE.Vector3(...p)), [points]);
  return <Line points={vectors} color={color} lineWidth={lineWidth} transparent opacity={opacity} />;
};

export const PitchGeometry: React.FC = () => {
  const y = 0.04; // Slightly raised above grass

  return (
    <group>
      {/* Main Pitch Lines */}
      <group>
        <LineShape points={[
          [-HALF_LENGTH, y, -HALF_WIDTH],
          [HALF_LENGTH, y, -HALF_WIDTH],
          [HALF_LENGTH, y, HALF_WIDTH],
          [-HALF_LENGTH, y, HALF_WIDTH],
          [-HALF_LENGTH, y, -HALF_WIDTH],
        ]} color={COLORS.lines} lineWidth={4} opacity={0.9} />

        <LineShape points={[
          [0, y, -HALF_WIDTH],
          [0, y, HALF_WIDTH],
        ]} />

        {/* Center Circle */}
        <group position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <ringGeometry args={[9.15, 9.30, 64]} />
            <meshBasicMaterial color={COLORS.lines} transparent opacity={0.8} />
          </mesh>
          <mesh>
              <circleGeometry args={[0.2, 8]} />
              <meshBasicMaterial color={COLORS.lines} />
          </mesh>
        </group>

        {/* Left Penalty Area */}
        <LineShape points={[
          [-HALF_LENGTH, y, -PENALTY_BOX_WIDTH / 2],
          [-HALF_LENGTH + PENALTY_BOX_DEPTH, y, -PENALTY_BOX_WIDTH / 2],
          [-HALF_LENGTH + PENALTY_BOX_DEPTH, y, PENALTY_BOX_WIDTH / 2],
          [-HALF_LENGTH, y, PENALTY_BOX_WIDTH / 2],
        ]} />

        {/* Left Goal Area */}
        <LineShape points={[
          [-HALF_LENGTH, y, -GOAL_AREA_WIDTH / 2],
          [-HALF_LENGTH + GOAL_AREA_DEPTH, y, -GOAL_AREA_WIDTH / 2],
          [-HALF_LENGTH + GOAL_AREA_DEPTH, y, GOAL_AREA_WIDTH / 2],
          [-HALF_LENGTH, y, GOAL_AREA_WIDTH / 2],
        ]} />

        {/* Penalty Arc */}
        <group position={[-HALF_LENGTH + 11, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh rotation={[0, 0, -Math.PI/2 + 0.65]}> 
              <ringGeometry args={[9.15, 9.30, 32, 1, 0, 1.85]} />
              <meshBasicMaterial color={COLORS.lines} transparent opacity={0.8} />
          </mesh>
          <mesh>
              <circleGeometry args={[0.15, 8]} />
              <meshBasicMaterial color={COLORS.lines} />
          </mesh>
        </group>
      </group>

      {/* 3D Goal Structure (White) */}
      <group position={[-HALF_LENGTH, 0, 0]}>
         {/* Frame */}
         <mesh position={[0, GOAL_HEIGHT/2, -GOAL_WIDTH/2]}>
            <cylinderGeometry args={[0.08, 0.08, GOAL_HEIGHT]} />
            <meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.1} />
         </mesh>
         <mesh position={[0, GOAL_HEIGHT/2, GOAL_WIDTH/2]}>
            <cylinderGeometry args={[0.08, 0.08, GOAL_HEIGHT]} />
            <meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.1} />
         </mesh>
         <mesh position={[0, GOAL_HEIGHT, 0]} rotation={[Math.PI/2, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, GOAL_WIDTH]} />
            <meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.1} />
         </mesh>
         
         {/* Netting (Subtle) */}
         <mesh position={[-1, GOAL_HEIGHT/2, 0]}>
            <boxGeometry args={[2, GOAL_HEIGHT, GOAL_WIDTH]} />
            <meshBasicMaterial color="#ffffff" wireframe opacity={0.1} transparent />
         </mesh>
      </group>
    </group>
  );
};