// API client for beam analysis endpoints
// Handles communication between frontend components and FastAPI backend

import { BeamFormData } from '@/app/beam/page';

// API request/response types matching backend Pydantic models
export interface BeamAnalysisRequest {
  // Static model and loads
  span: number;
  leftSupport: 'Fixed' | 'Hinged' | 'Roll';
  rightSupport: 'Fixed' | 'Hinged' | 'Roll';
  loadCases: Array<{
    name: string;
    category: string;
    psi_0: number;
    psi_1: number;
    psi_2: number;
  }>;
  surfaceLoadsWidth: number;
  surfaceLoads: Array<{
    loadCase: string;
    load: number;
  }>;
  pointLoads: Array<{
    loadCase: string;
    x: number;
    Fx: number;
    Fy: number;
  }>;
  gammaG: number;
  gammaQ: number;
  loadCombinations: Array<{
    name: string;
    G: number;
    Q1: number;
  }>;

  // Cross-section
  material: 'structural steel' | 'reinforced concrete' | 'timber';
  
  // Steel section (conditional)
  profileType?: 'IPE' | 'HEA' | 'HEB';
  profileName?: string;
  steelGrade?: 'S235' | 'S275' | 'S355';
  carbonEmissionFactorSteel?: string;
  inclWeight?: boolean;
  hSup?: number;
  useHSup?: boolean;

  // RC section (conditional)  
  bUser?: number;
  optimizeB?: boolean;
  hUser?: number;
  optimizeH?: boolean;
  concreteGrade?: string;
  steelGradeRc?: string;
  phiInfinity?: number;
  rebarInput?: string;
  rebarPercentage?: number;
  phiBar?: string;
  cG?: number;
  maxBarsPerLayer?: number;
  rebarDicts?: Array<{
    n: number;
    z: number;
    phi: string;
  }>;
  cMin?: number;
  transRebar?: string;
  inclWeightRc?: boolean;

  // Timber section (conditional)
  bUserTimber?: number;
  hUserTimber?: number;
  bearing?: number;
  timberGrade?: string;
  carbonEmissionFactorTimber?: string;
  inclWeightTimber?: boolean;
  kCrit?: number;
  kDef?: number;
  kH?: number;
  kMod?: number;
  kSys?: number;
  kV?: number;
  kC90K?: number;

  // Design criteria
  deflectionCriteria: number;
}

export interface StaticModelData {
  nodes: Array<{
    id: number;
    x: number;
    y: number;
    support_type: string | null;
    reactions?: { [key: string]: number };
  }>;
  elements: Array<{
    id: number;
    start_node: number;
    end_node: number;
    length: number;
    element_type: string;
    properties?: { [key: string]: string | number | boolean };
  }>;
  loads: Array<{
    id: number;
    load_type: string;
    position: number;
    magnitude: number;
    end_position?: number;
    load_case: string;
  }>;
  span: number;
  load_case: string;
}

export interface SectionGeometry {
  section_type: string;
  profile_type?: string;
  profile_name?: string;
  geometry: { [key: string]: number };
  properties: { [key: string]: string | number | boolean };
  reinforcement?: Array<{
    n_bars: number;
    diameter: number;
    z_position: number;
    area: number;
  }>;
}

export interface DesignCheckData {
  ratios: { [combination: string]: {
    x: number[];
    y: number[];
    max_ratio: number;
    max_position: number;
  }};
  forces: { [key: string]: { [key: string]: number }};
  capacities: { [key: string]: { [key: string]: number }};
  status: { [combination: string]: {
    ratio: number;
    status: string;
    margin: number;
  }};
}

export interface CompleteResultsData {
  combinations: string[];
  diagrams: { [combination: string]: {
    [diagram_type: string]: {
      x: number[];
      y: number[];
      unit: string;
    };
  }};
}

export interface BeamAnalysisResponse {
  static_model: StaticModelData;
  section_properties: SectionGeometry;
  design_check: DesignCheckData;
  complete_results: CompleteResultsData;
  max_deflection: number;
  analysis_status: string;
  errors: string[];
}

export interface OptimizationSolution {
  id: number;
  feasible: boolean;
  b?: number;
  h?: number;
  rebar_percentage?: number;
  profile_name?: string;
  mass?: number;
  uls_ratio?: number;
  sls_ratio?: number;
}

export interface OptimizationData {
  solutions: OptimizationSolution[];
  objectives: Array<{
    name: string;
    unit: string;
    minimize: boolean;
  }>;
  constraints: Array<{
    name: string;
    type: string;
    value: number;
  }>;
}

export interface OptimizationResponse {
  optimization_data: OptimizationData;
  best_solution: OptimizationSolution;
  analysis_status: string;
  errors: string[];
}

export interface ApiResponse<T> {
  data?: T;
  status: string;
  message?: string;
}

export class BeamApiClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = 'http://localhost:8000', timeout: number = 30000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  /**
   * Convert frontend form data to API request format
   */
  private convertFormDataToRequest(formData: BeamFormData): BeamAnalysisRequest {
    return {
      // Static model and loads
      span: formData.span,
      leftSupport: formData.leftSupport as 'Fixed' | 'Hinged' | 'Roll',
      rightSupport: formData.rightSupport as 'Fixed' | 'Hinged' | 'Roll',
      loadCases: formData.loadCases,
      surfaceLoadsWidth: formData.surfaceLoadsWidth,
      surfaceLoads: formData.surfaceLoads,
      pointLoads: formData.pointLoads,
      gammaG: formData.gammaG,
      gammaQ: formData.gammaQ,
      loadCombinations: formData.loadCombinations,

      // Cross-section
      material: formData.material as 'structural steel' | 'reinforced concrete' | 'timber',

      // Steel section
      profileType: formData.profileType as 'IPE' | 'HEA' | 'HEB',
      profileName: formData.profileName,
      steelGrade: formData.steelGrade as 'S235' | 'S275' | 'S355',
      carbonEmissionFactorSteel: formData.carbonEmissionFactorSteel,
      inclWeight: formData.inclWeight,
      hSup: formData.hSup,
      useHSup: formData.useHSup,

      // RC section
      bUser: formData.bUser,
      optimizeB: formData.optimizeB,
      hUser: formData.hUser,
      optimizeH: formData.optimizeH,
      concreteGrade: formData.concreteGrade,
      steelGradeRc: formData.steelGradeRc,
      phiInfinity: formData.phiInfinity,
      rebarInput: formData.rebarInput,
      rebarPercentage: formData.rebarPercentage,
      phiBar: formData.phiBar,
      cG: formData.cG,
      maxBarsPerLayer: formData.maxBarsPerLayer,
      rebarDicts: formData.rebarDicts,
      cMin: formData.cMin,
      transRebar: formData.transRebar,
      inclWeightRc: formData.inclWeightRc,

      // Timber section
      bUserTimber: formData.bUserTimber,
      hUserTimber: formData.hUserTimber,
      bearing: formData.bearing,
      timberGrade: formData.timberGrade,
      carbonEmissionFactorTimber: formData.carbonEmissionFactorTimber,
      inclWeightTimber: formData.inclWeightTimber,
      kCrit: formData.kCrit,
      kDef: formData.kDef,
      kH: formData.kH,
      kMod: formData.kMod,
      kSys: formData.kSys,
      kV: formData.kV,
      kC90K: formData.kC90K,

      // Design criteria
      deflectionCriteria: formData.deflectionCriteria,
    };
  }

  /**
   * Make HTTP request with error handling and timeout
   */
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage: string;
        
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.detail || `HTTP ${response.status}`;
        } catch {
          errorMessage = `HTTP ${response.status}: ${errorText}`;
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error(`Request timeout after ${this.timeout}ms`);
        }
        throw error;
      }
      
      throw new Error('Unknown error occurred');
    }
  }

  /**
   * Perform complete beam analysis
   */
  async analyzeBeam(formData: BeamFormData): Promise<BeamAnalysisResponse> {
    const request = this.convertFormDataToRequest(formData);
    
    return this.makeRequest<BeamAnalysisResponse>('/api/beam/analyze', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * Get static model data for specific load case
   */
  async getStaticModel(formData: BeamFormData, loadCase: string = 'G'): Promise<ApiResponse<StaticModelData>> {
    const request = this.convertFormDataToRequest(formData);
    const params = new URLSearchParams({ load_case: loadCase });
    
    return this.makeRequest<ApiResponse<StaticModelData>>(
      `/api/beam/static-model?${params}`, 
      {
        method: 'POST',
        body: JSON.stringify(request),
      }
    );
  }

  /**
   * Get cross-section properties and geometry
   */
  async getSectionProperties(formData: BeamFormData): Promise<ApiResponse<SectionGeometry>> {
    const request = this.convertFormDataToRequest(formData);
    
    return this.makeRequest<ApiResponse<SectionGeometry>>('/api/beam/section-properties', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * Optimize steel section
   */
  async optimizeSteel(
    formData: BeamFormData,
    options: {
      maxIterations?: number;
      stepSize?: number;
      nSolutions?: number;
    } = {}
  ): Promise<OptimizationResponse> {
    const beamAnalysis = this.convertFormDataToRequest(formData);
    
    const request = {
      beam_analysis: beamAnalysis,
      optimization_type: 'steel',
      max_iterations: options.maxIterations || 20,
      step_size: options.stepSize || 0.01,
      n_solutions: options.nSolutions || 10,
    };
    
    return this.makeRequest<OptimizationResponse>('/api/beam/optimize-steel', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * Optimize concrete section
   */
  async optimizeConcrete(
    formData: BeamFormData,
    options: {
      maxIterations?: number;
      stepSize?: number;
      nSolutions?: number;
    } = {}
  ): Promise<OptimizationResponse> {
    const beamAnalysis = this.convertFormDataToRequest(formData);
    
    const request = {
      beam_analysis: beamAnalysis,
      optimization_type: 'concrete',
      max_iterations: options.maxIterations || 20,
      step_size: options.stepSize || 0.01,
      n_solutions: options.nSolutions || 10,
    };
    
    return this.makeRequest<OptimizationResponse>('/api/beam/optimize-concrete', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * Get available steel profiles for specified type
   */
  async getSteelProfiles(profileType: string): Promise<{ profiles: string[] }> {
    return this.makeRequest<{ profiles: string[] }>(`/api/beam/profiles/${profileType}`);
  }

  /**
   * Get available material grades
   */
  async getMaterialGrades(): Promise<{
    steel_grades: string[];
    concrete_grades: string[];
    rebar_grades: string[];
    timber_grades: string[];
    bar_diameters: string[];
    transverse_rebar: string[];
  }> {
    return this.makeRequest('/api/beam/materials');
  }

  /**
   * Health check endpoint
   */
  async healthCheck(): Promise<{
    status: string;
    database_loaded: boolean;
    profile_count?: number;
    error?: string;
  }> {
    return this.makeRequest('/api/health');
  }
}

// Default API client instance
export const beamApiClient = new BeamApiClient();

// Helper function for handling API errors in components
export const handleApiError = (error: Error): string => {
  if (error.message.includes('timeout')) {
    return 'Request timed out. The analysis may be taking longer than expected.';
  } else if (error.message.includes('400')) {
    return 'Invalid input parameters. Please check your form data.';
  } else if (error.message.includes('500')) {
    return 'Server error during analysis. Please try again or contact support.';
  } else if (error.message.includes('Failed to fetch')) {
    return 'Cannot connect to the analysis server. Please ensure the backend is running.';
  } else {
    return error.message || 'An unexpected error occurred.';
  }
};

// Hook for component-level loading and error state management
export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  execute: () => Promise<void>;
  reset: () => void;
}

export function createApiHook<T>(
  apiCall: () => Promise<T>
): () => UseApiState<T> {
  return () => {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const execute = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await apiCall();
        setData(result);
      } catch (err) {
        setError(handleApiError(err as Error));
      } finally {
        setLoading(false);
      }
    };

    const reset = () => {
      setData(null);
      setError(null);
      setLoading(false);
    };

    return { data, loading, error, execute, reset };
  };
}

// React imports for the hook (will be available in components)
import { useState } from 'react';