import React, { useMemo } from 'react';
import { PITCH_LENGTH, PITCH_WIDTH } from '../constants';

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  
  // COLORS - "Night Match" Deep Greens
  // Darker and cooler to allow neon balls to pop
  vec3 colorA = vec3(0.05, 0.16, 0.05); 
  vec3 colorB = vec3(0.07, 0.20, 0.07); 

  // Simple pseudo-random function
  float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }

  // 2D Noise
  float noise(vec2 st) {
      vec2 i = floor(st);
      vec2 f = fract(st);
      float a = random(i);
      float b = random(i + vec2(1.0, 0.0));
      float c = random(i + vec2(0.0, 1.0));
      float d = random(i + vec2(1.0, 1.0));
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  void main() {
    // 1. STRIPES
    float stripeWidth = 5.5; 
    float stripe = step(0.5, fract((vPosition.x + 100.0) / (stripeWidth * 2.0)));
    
    vec3 grassColor = mix(colorA, colorB, stripe);

    // 2. TEXTURE / NOISE
    // Reduced intensity so the field looks cleaner and objects stand out more
    float grain = noise(vPosition.xz * 15.0); 
    float patches = noise(vPosition.xz * 0.15); 

    // Mix: Less noise influence than before
    vec3 finalColor = grassColor * (0.92 + 0.1 * grain) * (0.95 + 0.1 * patches);

    // 3. VIGNETTE
    // Darken the edges of the world slightly to focus on the center pitch
    float dist = length(vPosition.xz);
    float vignette = smoothstep(40.0, 90.0, dist);
    finalColor = mix(finalColor, finalColor * 0.4, vignette);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const Grass: React.FC = () => {
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
    }),
    []
  );

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[PITCH_LENGTH + 40, PITCH_WIDTH + 40, 1, 1]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
};