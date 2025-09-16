'use client';

import { Text } from '@react-three/drei';

interface XYZAxesProps {
  size?: number;
  position?: [number, number, number];
}

export function XYZAxes({ size = 0.5, position = [0, 0, 0] }: XYZAxesProps) {
  const arrowHeadSize = size * 0.15;
  const lineWidth = 3;

  return (
    <group position={position}>
      {/* X-axis - Red */}
      <group>
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[new Float32Array([
                0, 0, 0,
                size, 0, 0
              ]), 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#ef4444" linewidth={lineWidth} />
        </line>
        <mesh position={[size, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[arrowHeadSize, arrowHeadSize * 2]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <Text
          position={[size + 0.15, 0, 0]}
          fontSize={0.12}
          color="#ef4444"
          anchorX="center"
          anchorY="middle"
        >
          X
        </Text>
      </group>

      {/* Z-axis - Green (renamed from Y) */}
      <group>
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[new Float32Array([
                0, 0, 0,
                0, size, 0
              ]), 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#22c55e" linewidth={lineWidth} />
        </line>
        <mesh position={[0, size, 0]} rotation={[0, 0, 0]}>
          <coneGeometry args={[arrowHeadSize, arrowHeadSize * 2]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
        <Text
          position={[0, size + 0.15, 0]}
          fontSize={0.12}
          color="#22c55e"
          anchorX="center"
          anchorY="middle"
        >
          Z
        </Text>
      </group>

      {/* Y-axis - Blue (mirrored and renamed from Z) */}
      <group>
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[new Float32Array([
                0, 0, 0,
                0, 0, -size
              ]), 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#3b82f6" linewidth={lineWidth} />
        </line>
        <mesh position={[0, 0, -size]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[arrowHeadSize, arrowHeadSize * 2]} />
          <meshBasicMaterial color="#3b82f6" />
        </mesh>
        <Text
          position={[0, 0, -size - 0.15]}
          fontSize={0.12}
          color="#3b82f6"
          anchorX="center"
          anchorY="middle"
        >
          Y
        </Text>
      </group>
    </group>
  );
}