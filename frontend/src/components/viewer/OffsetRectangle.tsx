'use client';

import { useMemo } from 'react';
import { StructuralDimensions } from '@/types/structural';

interface OffsetRectangleProps {
  dimensions: StructuralDimensions;
  zOffset: number;
  color?: string;
}

export function OffsetRectangle({ 
  dimensions, 
  zOffset, 
  color = "#f1f5f9"
}: OffsetRectangleProps) {
  
  // Create line geometry for the offset rectangle borders in XZ plane
  const borderPoints = useMemo(() => {
    return [
      // Rectangle border vertices in XZ plane at specified Y offset (height)
      // Span along X-axis (0 to span), Width along Z-axis (0 to width)
      [0, zOffset, 0],                           // Origin corner
      [dimensions.span, zOffset, 0],             // Span along X-axis
      [dimensions.span, zOffset, dimensions.width], // Far corner
      [0, zOffset, dimensions.width],            // Width along Z-axis
      [0, zOffset, 0],                          // Close the rectangle
    ];
  }, [dimensions.width, dimensions.span, zOffset]);

  return (
    <group>
      {/* Border lines only - no fill */}
      <line key={`${dimensions.span}-${dimensions.width}-${zOffset}`}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(borderPoints.flat()), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={color} linewidth={2} />
      </line>
    </group>
  );
}