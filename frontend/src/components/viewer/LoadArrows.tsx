'use client';

import { useRef, useState } from 'react';
import { Group } from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { LoadArrowPosition, LoadData } from '@/types/structural';

interface LoadArrowProps {
  position: LoadArrowPosition;
  showLabel: boolean;
  baseZOffset: number;
  onHover?: (loadData: LoadData | null) => void;
}

function LoadArrow({ position, showLabel, baseZOffset, onHover }: LoadArrowProps) {
  const groupRef = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);
  
  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
    onHover?.(position.loadData);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(false);
    onHover?.(null);
  };

  return (
    <group 
      ref={groupRef} 
      position={[position.x, baseZOffset, position.z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Arrow shaft line - from offset rectangle downward stopping 0.1m above floor */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array([
              0, 0, 0,                        // Base at offset rectangle
              0, -baseZOffset + 0.1, 0        // Down to 0.1m above floor
            ]), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial 
          color={hovered ? '#ffff00' : position.loadData.color}
          linewidth={2}
        />
      </line>

      {/* Arrow head pointing down at the end of the line (0.1m above floor) */}
      <mesh position={[0, -baseZOffset + 0.1 + 0.0135, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.01, 0.027]} />
        <meshStandardMaterial 
          color={hovered ? '#ffff00' : position.loadData.color}
        />
      </mesh>

      {/* Load label above arrow */}
      {showLabel && (
        <Text
          position={[0, 0.1, 0]}
          fontSize={0.08}
          color={position.loadData.color}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#ffffff"
        >
          {position.loadData.label}
        </Text>
      )}
    </group>
  );
}

interface LoadArrowsProps {
  deadLoadArrows: LoadArrowPosition[];
  liveLoadArrows: LoadArrowPosition[];
  showLabels: boolean;
  deadLoadZBase: number;
  liveLoadZBase: number;
  onLoadHover?: (loadData: LoadData | null) => void;
}

export function LoadArrows({ 
  deadLoadArrows, 
  liveLoadArrows, 
  showLabels,
  deadLoadZBase,
  liveLoadZBase,
  onLoadHover 
}: LoadArrowsProps) {
  return (
    <group>
      {/* Dead load arrows (G) - first level */}
      {deadLoadArrows.map((arrow, index) => (
        <LoadArrow
          key={`dead-${index}`}
          position={arrow}
          showLabel={showLabels}
          baseZOffset={deadLoadZBase}
          onHover={onLoadHover}
        />
      ))}

      {/* Live load arrows (Q) - second level */}
      {liveLoadArrows.map((arrow, index) => (
        <LoadArrow
          key={`live-${index}`}
          position={arrow}
          showLabel={showLabels}
          baseZOffset={liveLoadZBase}
          onHover={onLoadHover}
        />
      ))}
    </group>
  );
}