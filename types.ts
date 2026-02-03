import * as THREE from 'three';

export interface GridCell {
  x: number;
  z: number;
  key: string;
}

export interface Shot {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  trajectory: THREE.Vector3[]; // Pre-computed physics path
  isGoal: boolean;
}

export interface PitchDimensions {
  length: number;
  width: number;
  lineColor: string;
  groundColor: string;
}