import * as THREE from 'three';
import { Shot } from './types';

// Standard Pitch Dimensions (Meters)
export const PITCH_LENGTH = 105;
export const PITCH_WIDTH = 68;
export const HALF_LENGTH = PITCH_LENGTH / 2;
export const HALF_WIDTH = PITCH_WIDTH / 2;
export const GOAL_WIDTH = 7.32;
export const GOAL_HEIGHT = 2.44;
export const PENALTY_BOX_WIDTH = 40.32;
export const PENALTY_BOX_DEPTH = 16.5;
export const GOAL_AREA_WIDTH = 18.32;
export const GOAL_AREA_DEPTH = 5.5;

// Aesthetics - Realistic Stadium Night
export const COLORS = {
  ground: '#0f240f',     // Deeper green fallback matching the new shader
  lines: '#ffffff',      // White pitch markings
  linesEmissive: '#cccccc',
  text: '#e5e7eb',       // Light grey text
  shotTrace: '#ffffff',  // White trails
  goalPoint: '#10ff00',  // Pure Neon Green for goals
  missPoint: '#ff0000',  // Pure Red for misses
  highlight: '#ffffff',  // Cell highlight color
};

// Simulation Utils
export const generateShotsForCell = (cx: number, cz: number): Shot[] => {
  const seed = Math.abs(cx * 1000 + cz);
  // Dynamic count based on seed
  const numShots = Math.floor((seed % 35) + 15);
  
  const shots: Shot[] = [];
  const halfGW = GOAL_WIDTH / 2; // 3.66m

  for (let i = 0; i < numShots; i++) {
    const localSeed = seed + i;
    
    // Deterministic pseudo-randoms (0 to 1)
    const r1 = Math.abs(Math.sin(localSeed * 12.9898)); 
    const r2 = Math.abs(Math.cos(localSeed * 78.233)); 
    const r3 = Math.abs(Math.sin(localSeed * 123.456)); 
    const r4 = Math.abs(Math.cos(localSeed * 987.654)); 

    // Start point: Randomize slightly within the cell
    const startX = cx + (r1 - 0.5) * 2;
    const startZ = cz + (r2 - 0.5) * 2;
    const start = new THREE.Vector3(startX, 0.1, startZ);

    // Goal Target Setup
    const goalX = -HALF_LENGTH;
    const goalCenter = new THREE.Vector3(goalX, 0, 0);
    const dist = start.distanceTo(goalCenter);
    
    // --- REALISTIC xG CALCULATION ---
    
    // 1. Distance Penalty: Flatter distribution for visualization purposes
    // Floor of 0.4 ensures ~40% of shots are visualized as goals even from long range
    // This prioritizes "fun" visualization over statistical realism
    const distFactor = Math.max(0.4, 1 - (dist / 100)); 
    
    // 2. Angle Penalty: Very forgiving
    const dirToGoal = new THREE.Vector3().subVectors(goalCenter, start).normalize();
    // Use square root to keep value high until very sharp angles
    const angleQuality = Math.max(0.4, Math.pow(Math.abs(dirToGoal.x), 0.5)); 
    
    // Ensure visually pleasing mix (approx 40-70% success depending on difficulty)
    const baseProbability = Math.min(0.8, 0.3 + (0.5 * distFactor * angleQuality));
    const isGoal = r3 < baseProbability;
    
    let endZ = 0;
    let endY = 0;
    
    if (isGoal) {
       // --- GOAL TARGETING (Aim for corners) ---
       // r4 determines zone
       const side = (localSeed % 2 === 0) ? 1 : -1; 
       
       if (r4 < 0.45) {
           // Bottom Corners (Low/Driven)
           endZ = side * (2.0 + r1 * (halfGW - 2.2)); // 2.0 to ~3.4m (Inside post)
           endY = 0.1 + r2 * 0.6; 
       } else if (r4 < 0.75) {
           // Top Corners (Top Bins)
           endZ = side * (1.8 + r1 * (halfGW - 2.0));
           endY = 1.6 + r2 * (GOAL_HEIGHT - 1.8); 
       } else {
           // Central/Keeper Zone (Less sophisticated)
           endZ = (r1 - 0.5) * 3; 
           endY = r2 * 1.5;
       }
       
       // Clamp to stay inside posts/bar
       endZ = Math.max(-halfGW + 0.15, Math.min(halfGW - 0.15, endZ));
       endY = Math.max(0.1, Math.min(GOAL_HEIGHT - 0.15, endY));

    } else {
       // --- MISS PROFILES ---
       // FORCE NEAR MISSES ONLY
       const randomSide = (r2 > 0.5) ? 1 : -1;

       // Distribute misses closely around the frame
       if (r1 < 0.4) {
           // Hit Post / Shave Paint (Very close width-wise)
           // 0.05m to 0.45m outside the post
           endZ = randomSide * (halfGW + 0.05 + (r2 * 0.4)); 
           endY = r4 * (GOAL_HEIGHT + 0.2);
       } else if (r1 < 0.7) {
           // Crossbar / Just Over
           // 0.05m to 0.55m over the bar
           endZ = (r2 - 0.5) * GOAL_WIDTH; // Anywhere along width
           endY = GOAL_HEIGHT + 0.05 + (r4 * 0.5); 
       } else {
           // Side Netting (Slightly wider but still close)
           // 0.2m to 1.0m wide
           endZ = randomSide * (halfGW + 0.2 + (r2 * 0.8));
           endY = r4 * 2.0;
       }
    }
    
    // --- PHYSICS / MAGNUS EFFECT ---
    const end = new THREE.Vector3(goalX, endY, endZ);
    const distanceToTarget = start.distanceTo(end);
    
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const perp = new THREE.Vector3(-direction.z, 0, direction.x).normalize();
    
    // Curve Factor 
    const curveRand = Math.abs(Math.sin(localSeed * 999));
    let curveFactor = 0;
    if (curveRand < 0.35) curveFactor = 1;      // Curve Right
    else if (curveRand > 0.65) curveFactor = -1; // Curve Left
    // else Straight (Knuckleball)
    
    const maxCurve = distanceToTarget * 0.12; 
    const curveAmount = curveFactor * (r1 * maxCurve);
    
    // Loft
    let loft = distanceToTarget * 0.15 + (r2 * 2.5);
    // Ensure high balls clear the bar logic visually
    if (endY > GOAL_HEIGHT) loft += 1.0; 

    // Bezier Control Points
    const cp1 = start.clone().add(direction.clone().multiplyScalar(distanceToTarget * 0.33));
    cp1.y += loft;
    cp1.add(perp.clone().multiplyScalar(curveAmount * 0.4)); // Start curve

    const cp2 = start.clone().add(direction.clone().multiplyScalar(distanceToTarget * 0.66));
    cp2.y += loft * 0.7; // Gravity starts acting
    cp2.add(perp.clone().multiplyScalar(curveAmount)); // Full curve

    const curve = new THREE.CubicBezierCurve3(start, cp1, cp2, end);
    const trajectory = curve.getPoints(45); // Smooth path

    shots.push({
      id: `shot-${cx}-${cz}-${i}`,
      start,
      end,
      trajectory, // Physics path
      isGoal
    });
  }
  return shots;
};