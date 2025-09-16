'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, OrthographicCamera } from '@react-three/drei';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { LoadControls } from './LoadControls';
import { XYZAxes } from './XYZAxes';
import * as THREE from 'three';
import { GeometryData, Curve, GeometryElement } from '@/types/geometry';

interface ExtrudedProfileViewerProps {
  geometryData: GeometryData;
  length: number; // Extrusion length in meters
  materialPalette: {
    [key: string]: {
      fill: string;
      stroke: string;
      pattern: string;
      description: string;
    };
  };
  visibleMaterials: Set<string>;
  onVisibilityChange?: (material: string, visible: boolean) => void;
}

interface ExtrudedProfileProps {
  curve: Curve;
  length: number;
  color: string;
}

function ExtrudedProfile({ curve, length, color }: ExtrudedProfileProps) {
  const { geometry } = useMemo(() => {
    const materialName = curve.material?.name || 'default';
    const isSteelMaterial = materialName.includes('metal') || materialName.includes('steel');
    
    // Convert 2D curve geometry to 3D points in YZ plane
    const points: THREE.Vector2[] = [];
    
    curve.geometry.elements.forEach((element: GeometryElement) => {
      if (element.type === 'line') {
        // Add start point (map x->z, y->y for YZ plane)
        points.push(new THREE.Vector2(element.start.x, element.start.y));
        // Add end point
        points.push(new THREE.Vector2(element.end.x, element.end.y));
      } else if (element.type === 'arc') {
        // For arcs, approximate with multiple line segments
        const segments = 16;
        const center = new THREE.Vector2(element.center.x, element.center.y);
        const start = new THREE.Vector2(element.start.x, element.start.y);
        const end = new THREE.Vector2(element.end.x, element.end.y);
        
        const startAngle = Math.atan2(start.y - center.y, start.x - center.x);
        const endAngle = Math.atan2(end.y - center.y, end.x - center.x);
        const radius = start.distanceTo(center);
        
        let angleDiff = endAngle - startAngle;
        if (element.clockwise && angleDiff > 0) angleDiff -= 2 * Math.PI;
        if (!element.clockwise && angleDiff < 0) angleDiff += 2 * Math.PI;
        
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const angle = startAngle + t * angleDiff;
          const x = center.x + radius * Math.cos(angle);
          const y = center.y + radius * Math.sin(angle);
          points.push(new THREE.Vector2(x, y));
        }
      }
    });
    
    // Remove duplicate consecutive points
    const uniquePoints: THREE.Vector2[] = [];
    points.forEach((point, i) => {
      if (i === 0 || !point.equals(points[i - 1])) {
        uniquePoints.push(point);
      }
    });
    
    let geometry: THREE.BufferGeometry;
    
    if (isSteelMaterial) {
      // For steel: create simple surface geometry (no thickness)
      const shape = new THREE.Shape(uniquePoints);
      geometry = new THREE.ShapeGeometry(shape);
      
      // Instead of multiple surfaces, just use a single extruded surface with minimal depth
      const extrudeSettings = {
        depth: 0.001, // Very thin extrusion for steel (1mm)
        bevelEnabled: false,
        curveSegments: 4
      };
      geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    } else {
      // For concrete: create extruded geometry (with thickness)
      const shape = new THREE.Shape(uniquePoints);
      const extrudeSettings = {
        depth: length,
        bevelEnabled: false,
        curveSegments: 8
      };
      geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    }
    
    // Rotate geometry to align properly:
    // - Original shape is in XY plane, extruded along Z
    // - We want shape in YZ plane, extruded along X
    // So we rotate 90° around Y axis
    geometry.rotateY(Math.PI / 2);
    
    // Center the geometry at origin
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const centerX = (box.max.x + box.min.x) * 0.5;
    const centerY = (box.max.y + box.min.y) * 0.5;
    const centerZ = (box.max.z + box.min.z) * 0.5;
    geometry.translate(-centerX, -centerY, -centerZ);
    
    return { geometry };
  }, [curve, length]);
  
  // Determine material and position based on curve material
  const { material, position } = useMemo(() => {
    const materialName = curve.material?.name || 'default';
    
    if (materialName.includes('concrete')) {
      return {
        material: new THREE.MeshPhongMaterial({
          color: new THREE.Color(0.8, 0.8, 0.8),
          transparent: false,
          shininess: 5,
          specular: new THREE.Color(0.1, 0.1, 0.1),
          side: THREE.DoubleSide
        }),
        position: [0, 0, 0] as [number, number, number] // Concrete at base position
      };
    } else if (materialName.includes('metal') || materialName.includes('steel')) {
      return {
        material: new THREE.MeshPhongMaterial({
          color: new THREE.Color(0.3, 0.3, 0.35),
          transparent: false,
          shininess: 80,
          specular: new THREE.Color(0.5, 0.5, 0.5),
          side: THREE.DoubleSide
        }),
        position: [0, 0, 0] as [number, number, number] // Steel at same position but as surface
      };
    } else {
      return {
        material: new THREE.MeshPhongMaterial({
          color: new THREE.Color(color),
          transparent: false,
          shininess: 30,
          side: THREE.DoubleSide
        }),
        position: [0, 0, 0] as [number, number, number]
      };
    }
  }, [curve.material, color]);
  
  return (
    <mesh position={position}>
      <primitive object={geometry} />
      <primitive object={material} />
    </mesh>
  );
}

export function ExtrudedProfileViewer({ 
  geometryData, 
  length, 
  materialPalette, 
  visibleMaterials,
  onVisibilityChange 
}: ExtrudedProfileViewerProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [isOrthographic, setIsOrthographic] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [localVisibleMaterials, setLocalVisibleMaterials] = useState<Set<string>>(visibleMaterials);
  
  // Handle material visibility toggle
  const handleMaterialToggle = useCallback((materialName: string, visible: boolean) => {
    const newVisibleMaterials = new Set(localVisibleMaterials);
    if (visible) {
      newVisibleMaterials.add(materialName);
    } else {
      newVisibleMaterials.delete(materialName);
    }
    setLocalVisibleMaterials(newVisibleMaterials);
    onVisibilityChange?.(materialName, visible);
  }, [localVisibleMaterials, onVisibilityChange]);
  
  // Filter visible curves
  const visibleCurves = useMemo(() => {
    return geometryData.curves.filter(curve => {
      const materialName = curve.material?.name || 'default';
      return localVisibleMaterials.has(materialName);
    });
  }, [geometryData.curves, localVisibleMaterials]);
  
  const handleResetCamera = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  }, []);

  const handleToggleLabels = useCallback((show: boolean) => {
    setShowLabels(show);
  }, []);

  const handleToggleCamera = useCallback((isOrtho: boolean) => {
    setIsOrthographic(isOrtho);
  }, []);

  return (
    <div className="w-full">
      <LoadControls
        showLabels={showLabels}
        onToggleLabels={handleToggleLabels}
        onResetCamera={handleResetCamera}
        isOrthographic={isOrthographic}
        onToggleCamera={handleToggleCamera}
      />
      
      {/* 3D Canvas */}
      <div className="w-full h-[500px] bg-gradient-to-b from-slate-50 to-slate-100 rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <Canvas>
          {/* Camera */}
          {isOrthographic ? (
            <OrthographicCamera
              makeDefault
              position={[3, 2, 3]}
              zoom={100}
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
              position={[3, 2, 3]}
              fov={60}
            />
          )}
          
          {/* Controls */}
          <OrbitControls
            ref={controlsRef}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            enableDamping={false}
            minDistance={1}
            maxDistance={20}
          />

          {/* Lighting */}
          <ambientLight intensity={0.4} />
          <directionalLight
            position={[5, 10, 5]}
            intensity={1.0}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-near={0.5}
            shadow-camera-far={50}
            shadow-camera-left={-10}
            shadow-camera-right={10}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />
          <directionalLight
            position={[-5, 8, -3]}
            intensity={0.4}
            color={0xffffff}
          />
          <pointLight position={[0, 5, 0]} intensity={0.3} color={0xffffff} />
          
          {/* Render extruded profiles */}
          {visibleCurves.map((curve, index) => {
            const materialName = curve.material?.name || 'default';
            const materialStyle = materialPalette[materialName];
            const color = materialStyle?.stroke || '#374151';
            
            return (
              <ExtrudedProfile
                key={`${curve.id}-${index}`}
                curve={curve}
                length={length}
                color={color}
              />
            );
          })}

          {/* XYZ Reference Axes */}
          <XYZAxes position={[0, 0, 0]} size={0.5} />
        </Canvas>
      </div>

      {/* Material Controls */}
      <div className="mt-2 space-y-2">
        <div className="flex flex-wrap gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-medium">Length:</span>
            <span>{length.toFixed(2)}m</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Profile:</span>
            <span>{geometryData.name}</span>
          </div>
        </div>
        
        {/* Material Toggles */}
        <div className="flex flex-wrap gap-4">
          {Object.entries(materialPalette).map(([materialName, style]) => {
            const isVisible = localVisibleMaterials.has(materialName);
            return (
              <div key={materialName} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`material-${materialName}`}
                  checked={isVisible}
                  onChange={(e) => handleMaterialToggle(materialName, e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <label 
                  htmlFor={`material-${materialName}`}
                  className="flex items-center gap-2 text-sm cursor-pointer"
                >
                  <div 
                    className="w-3 h-3 rounded border" 
                    style={{ backgroundColor: isVisible ? style.stroke : '#e5e7eb' }}
                  />
                  <span className={isVisible ? 'text-slate-900' : 'text-slate-400'}>
                    {style.description}
                  </span>
                </label>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}