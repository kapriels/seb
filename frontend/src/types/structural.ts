export interface StructuralDimensions {
  span: number;    // L - length in meters
  width: number;   // B - width in meters
}

export interface LoadData {
  value: number;   // Load value in kN/m²
  type: 'G' | 'Q'; // G = dead load, Q = live load
  label: string;   // Display label
  color: string;   // Arrow color
}

export interface LoadArrowPosition {
  x: number;       // X position in 3D space
  y: number;       // Y position in 3D space (always 0 for plane)
  z: number;       // Z position in 3D space
  loadData: LoadData;
}

export interface Structural3DData {
  dimensions: StructuralDimensions;
  loads: {
    deadLoad: LoadData;    // G - permanent loads
    liveLoad: LoadData;    // Q - live loads
  };
  loadPositions: {
    deadLoadArrows: LoadArrowPosition[];
    liveLoadArrows: LoadArrowPosition[];
  };
}

export interface Structural3DViewerProps {
  data: Structural3DData;
  showLabels: boolean;
  onLoadHover?: (loadData: LoadData | null) => void;
}

export interface LoadControlsProps {
  showLabels: boolean;
  onToggleLabels: (show: boolean) => void;
  onResetCamera: () => void;
  isOrthographic: boolean;
  onToggleCamera: (isOrtho: boolean) => void;
}