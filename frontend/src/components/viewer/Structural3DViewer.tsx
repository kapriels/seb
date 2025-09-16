'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, OrthographicCamera } from '@react-three/drei';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { StructuralPlane } from './StructuralPlane';
import { LoadArrows } from './LoadArrows';
import { LoadControls } from './LoadControls';
import { OffsetRectangle } from './OffsetRectangle';
import { XYZAxes } from './XYZAxes';
import { Structural3DViewerProps, LoadData, LoadArrowPosition } from '@/types/structural';

export function Structural3DViewer({ data, showLabels, onLoadHover }: Structural3DViewerProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [hoveredLoad, setHoveredLoad] = useState<LoadData | null>(null);
  const [isOrthographic, setIsOrthographic] = useState(false);

  // Generate load arrow positions along the rectangle outline with new coordinate system
  const loadPositions = useMemo(() => {
    const { width, span } = data.dimensions;
    
    const deadLoadArrows: LoadArrowPosition[] = [];
    const liveLoadArrows: LoadArrowPosition[] = [];
    
    // Generate arrows along each side of the rectangle in XZ plane with origin at (0,0,0)
    // Span along X-axis, Width along Z-axis
    const sides = [
      // Bottom side (z = 0)
      { start: [0, 0, 0], end: [span, 0, 0], length: span, normal: [0, 0, -1] },
      // Right side (x = span) 
      { start: [span, 0, 0], end: [span, 0, width], length: width, normal: [1, 0, 0] },
      // Top side (z = width)
      { start: [span, 0, width], end: [0, 0, width], length: span, normal: [0, 0, 1] },
      // Left side (x = 0)
      { start: [0, 0, width], end: [0, 0, 0], length: width, normal: [-1, 0, 0] },
    ];

    sides.forEach((side) => {
      // Calculate number of arrows based on 0.5m intervals, rounded down to closest integer
      // Add 1 to include both corner positions (start and end of edge)
      const arrowsOnThisSide = Math.max(2, Math.floor(side.length / 0.5) + 1);
      
      for (let i = 0; i < arrowsOnThisSide; i++) {
        // Distribute arrows from corner to corner (t = 0 to t = 1)
        const t = arrowsOnThisSide > 1 ? i / (arrowsOnThisSide - 1) : 0;
        
        // Interpolate position along the side in XZ plane
        const x = side.start[0] + t * (side.end[0] - side.start[0]);
        const z = side.start[2] + t * (side.end[2] - side.start[2]);
        
        // Dead load arrows (G) - on the outline
        deadLoadArrows.push({
          x,
          y: 0, // Y coordinate (not used in positioning, but kept for interface compatibility)
          z,
          loadData: data.loads.deadLoad,
        });
        
        // Live load arrows (Q) - same horizontal position but stacked vertically
        liveLoadArrows.push({
          x, // Same X position as dead load
          y: 0, // Y coordinate (not used in positioning, but kept for interface compatibility)
          z, // Same Z position as dead load
          loadData: data.loads.liveLoad,
        });
      }
    });

    return { deadLoadArrows, liveLoadArrows };
  }, [data.dimensions, data.loads]);

  // Calculate proportional arrow heights and positions
  const maxLoadValue = Math.max(data.loads.deadLoad.value, data.loads.liveLoad.value);
  const baseHeight = 0.1; // Minimum height above floor
  const maxHeight = 0.8; // Maximum height for arrows
  
  // Calculate proportional heights (minimum 0.2m, maximum 0.8m)
  const getProportionalHeight = (loadValue: number) => {
    if (maxLoadValue === 0) return baseHeight + 0.1;
    return baseHeight + 0.1 + (loadValue / maxLoadValue) * (maxHeight - baseHeight - 0.1);
  };
  
  const deadLoadHeight = getProportionalHeight(data.loads.deadLoad.value);
  const liveLoadHeight = getProportionalHeight(data.loads.liveLoad.value);
  
  // Position Q loads 10cm above G loads when both are defined
  const bothLoadsDefined = data.loads.deadLoad.value > 0 && data.loads.liveLoad.value > 0;
  const deadLoadZBase = deadLoadHeight;
  const liveLoadZBase = bothLoadsDefined ? deadLoadHeight + 0.1 + liveLoadHeight : liveLoadHeight;

  const handleLoadHover = useCallback((loadData: LoadData | null) => {
    setHoveredLoad(loadData);
    onLoadHover?.(loadData);
  }, [onLoadHover]);

  const handleResetCamera = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  }, []);

  const [internalShowLabels, setInternalShowLabels] = useState(showLabels);

  const handleToggleLabels = useCallback((show: boolean) => {
    setInternalShowLabels(show);
  }, []);

  const handleToggleCamera = useCallback((isOrtho: boolean) => {
    setIsOrthographic(isOrtho);
  }, []);

  return (
    <div className="w-full">
      <LoadControls
        showLabels={internalShowLabels}
        onToggleLabels={handleToggleLabels}
        onResetCamera={handleResetCamera}
        isOrthographic={isOrthographic}
        onToggleCamera={handleToggleCamera}
      />
      
      {/* Hovered load info */}
      {hoveredLoad && (
        <div className="mb-2 p-2 bg-slate-100 rounded border text-sm">
          <strong>{hoveredLoad.type} Load:</strong> {hoveredLoad.value} kN/m² - {hoveredLoad.label}
        </div>
      )}

      {/* 3D Canvas */}
      <div className="w-full h-[500px] bg-gradient-to-b from-slate-50 to-slate-100 rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <Canvas>
          {/* Static Camera - Perspective or Orthographic */}
          {isOrthographic ? (
            <OrthographicCamera
              makeDefault
              position={[2.5, 2.5, 8]}
              zoom={80}
              left={-10}
              right={10}
              top={10}
              bottom={-10}
              near={0.1}
              far={1000}
            />
          ) : (
            <PerspectiveCamera
              makeDefault
              position={[2.5, 2.5, 6]}
              fov={60}
            />
          )}
          
          {/* Controls without inertia - static target */}
          <OrbitControls
            ref={controlsRef}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            enableDamping={false}
            minDistance={1}
            maxDistance={30}
            maxPolarAngle={Math.PI * 0.48} // Limit to prevent going below floor
          />

          {/* Lighting */}
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[5, 10, 5]}
            intensity={0.8}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-5, 5, -5]} intensity={0.3} />

          {/* 3D Scene */}
          <StructuralPlane dimensions={data.dimensions} />
          
          {/* Top rectangles for load arrow bases */}
          {data.loads.deadLoad.value > 0 && (
            <OffsetRectangle
              dimensions={data.dimensions}
              zOffset={deadLoadZBase}
              color={data.loads.deadLoad.color}
            />
          )}
          
          {data.loads.liveLoad.value > 0 && (
            <OffsetRectangle
              dimensions={data.dimensions}
              zOffset={liveLoadZBase}
              color={data.loads.liveLoad.color}
            />
          )}

          {/* Bottom rectangles at arrow endpoints (0.1m above floor) */}
          {data.loads.deadLoad.value > 0 && (
            <OffsetRectangle
              dimensions={data.dimensions}
              zOffset={0.1}
              color={data.loads.deadLoad.color}
            />
          )}
          
          {data.loads.liveLoad.value > 0 && (
            <OffsetRectangle
              dimensions={data.dimensions}
              zOffset={0.1}
              color={data.loads.liveLoad.color}
            />
          )}
          
          <LoadArrows
            deadLoadArrows={data.loads.deadLoad.value > 0 ? loadPositions.deadLoadArrows : []}
            liveLoadArrows={data.loads.liveLoad.value > 0 ? loadPositions.liveLoadArrows : []}
            showLabels={internalShowLabels}
            deadLoadZBase={deadLoadZBase}
            liveLoadZBase={liveLoadZBase}
            onLoadHover={handleLoadHover}
          />

          {/* XYZ Reference Axes positioned at origin */}
          <XYZAxes position={[0, 0, 0]} size={0.3} />

        </Canvas>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <div 
            className="w-3 h-3 rounded-full border" 
            style={{ backgroundColor: data.loads.deadLoad.color }}
          />
          <span>G (Dead Load): {data.loads.deadLoad.value} kN/m²</span>
        </div>
        <div className="flex items-center gap-2">
          <div 
            className="w-3 h-3 rounded-full border" 
            style={{ backgroundColor: data.loads.liveLoad.color }}
          />
          <span>Q (Live Load): {data.loads.liveLoad.value} kN/m²</span>
        </div>
      </div>
    </div>
  );
}