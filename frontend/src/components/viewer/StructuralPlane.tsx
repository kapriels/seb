'use client';

import { useRef, useMemo } from 'react';
import { Mesh } from 'three';
import { StructuralDimensions } from '@/types/structural';

interface StructuralPlaneProps {
  dimensions: StructuralDimensions;
}

export function StructuralPlane({ dimensions }: StructuralPlaneProps) {
  const meshRef = useRef<Mesh>(null);
  
  // Origin at (0,0) in XZ plane - span along X-axis, width along Z-axis (Y=0 for horizontal)
  const geometry = useMemo(() => {
    return [dimensions.span, dimensions.width, 1, 1] as const; // width, height, widthSegments, heightSegments
  }, [dimensions.span, dimensions.width]);

  // Create line geometry for the borders in XZ plane - origin at (0,0,0)
  const borderPoints = useMemo(() => {
    return [
      // Rectangle border vertices with origin at (0,0,0) in XZ plane
      // Span along X-axis (0 to span), Width along Z-axis (0 to width), Y=0 (horizontal)
      [0, 0, 0],                           // Origin corner
      [dimensions.span, 0, 0],             // Span along X-axis
      [dimensions.span, 0, dimensions.width], // Far corner
      [0, 0, dimensions.width],            // Width along Z-axis
      [0, 0, 0],                          // Close the rectangle
    ];
  }, [dimensions.width, dimensions.span]);

  return (
    <group>
      {/* Main plane - horizontal in XZ plane at Y=0 (natural Three.js horizontal) */}
      <mesh ref={meshRef} position={[dimensions.span/2, 0, dimensions.width/2]} rotation={[-Math.PI/2, 0, 0]}>
        <planeGeometry args={geometry} />
        <meshStandardMaterial
          color="#e2e8f0"
          transparent
          opacity={0.7}
          side={2} // DoubleSide
        />
      </mesh>

      {/* Border lines - highlighted edges */}
      <line key={`${dimensions.span}-${dimensions.width}`}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(borderPoints.flat()), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#1e293b" linewidth={3} />
      </line>

      {/* Corner markers for better visibility */}
      {borderPoints.slice(0, 4).map((point, index) => (
        <mesh key={index} position={point as [number, number, number]}>
          <sphereGeometry args={[0.02]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      ))}
    </group>
  );
}