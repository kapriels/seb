import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { SlabInputData, SlabResults, SlabCalculationResponse, ProfilesResponse, OptimizationResult } from '@/types/slab';

interface SlabState {
  // Data
  inputData: SlabInputData | null;
  results: SlabResults | null;
  availableProfiles: ProfilesResponse | null;
  optimizationResults: OptimizationResult | null;
  
  // UI State
  isCalculating: boolean;
  isOptimizing: boolean;
  error: string | null;
  lastCalculationTime: number | null;
  
  // Actions
  setInputData: (data: SlabInputData) => void;
  setResults: (results: SlabResults | null) => void;
  setOptimizationResults: (results: OptimizationResult | null) => void;
  setError: (error: string | null) => void;
  clearResults: () => void;
  calculateSlab: (data: SlabInputData) => Promise<void>;
  optimizeSlab: (data: SlabInputData) => Promise<void>;
  loadAvailableProfiles: () => Promise<void>;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const useSlabStore = create<SlabState>()(
  devtools(
    (set, get) => ({
      // Initial state
      inputData: null,
      results: null,
      availableProfiles: null,
      optimizationResults: null,
      isCalculating: false,
      isOptimizing: false,
      error: null,
      lastCalculationTime: null,

      // Actions
      setInputData: (data: SlabInputData) => {
        set({ inputData: data, error: null }, false, 'setInputData');
      },

      setResults: (results: SlabResults | null) => {
        set({ 
          results, 
          lastCalculationTime: results ? Date.now() : null 
        }, false, 'setResults');
      },

      setOptimizationResults: (results: OptimizationResult | null) => {
        set({ optimizationResults: results }, false, 'setOptimizationResults');
      },

      setError: (error: string | null) => {
        set({ error, isCalculating: false, isOptimizing: false }, false, 'setError');
      },

      clearResults: () => {
        set({ 
          results: null,
          optimizationResults: null,
          error: null, 
          lastCalculationTime: null 
        }, false, 'clearResults');
      },

      calculateSlab: async (data: SlabInputData) => {
        const { setError, setResults } = get();
        
        set({ isCalculating: true, error: null }, false, 'calculateSlab:start');

        try {
          console.log('Sending calculation request:', data);

          const response = await fetch(`${API_BASE_URL}/api/calculer`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(
              errorData.detail || 
              errorData.message || 
              `HTTP ${response.status}: ${response.statusText}`
            );
          }

          const result: SlabCalculationResponse = await response.json();
          
          console.log('Calculation response:', result);

          if (result.statut === 'succès' && result.resultats) {
            setResults(result.resultats);
            set({ isCalculating: false }, false, 'calculateSlab:success');
          } else {
            throw new Error('Invalid response format from server');
          }

        } catch (error) {
          console.error('Calculation error:', error);
          const errorMessage = error instanceof Error 
            ? error.message 
            : 'An unexpected error occurred during calculation';
          
          setError(errorMessage);
          setResults(null);
        }
      },

      optimizeSlab: async (data: SlabInputData) => {
        const { setError, setOptimizationResults } = get();
        
        set({ isOptimizing: true, error: null }, false, 'optimizeSlab:start');

        try {
          console.log('Sending optimization request:', data);

          const optimizationData = {
            portee_min: data.portee * 0.8,  // 20% variation
            portee_max: data.portee * 1.2,
            charge_permanente: data.charge_permanente,
            charge_exploitation: data.charge_exploitation,
            type_utilisation: data.type_utilisation,
            nuance_beton: data.nuance_beton,
            epaisseur_dalle_min: Math.max(100, data.epaisseur_dalle - 40),
            epaisseur_dalle_max: Math.min(280, data.epaisseur_dalle + 40),
            critere_optimisation: data.optimization_criteria || 'cost'
          };

          const response = await fetch(`${API_BASE_URL}/api/optimiser`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(optimizationData),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(
              errorData.detail || 
              errorData.message || 
              `HTTP ${response.status}: ${response.statusText}`
            );
          }

          const result = await response.json();
          
          console.log('Optimization response:', result);

          if (result.statut === 'succès' && result.solutions_optimales) {
            setOptimizationResults({
              solutions_optimales: result.solutions_optimales,
              critere_optimisation: result.metadata.critere_optimisation,
              nombre_solutions: result.metadata.nombre_solutions
            });
            set({ isOptimizing: false }, false, 'optimizeSlab:success');
          } else {
            throw new Error('Invalid optimization response format from server');
          }

        } catch (error) {
          console.error('Optimization error:', error);
          const errorMessage = error instanceof Error 
            ? error.message 
            : 'An unexpected error occurred during optimization';
          
          setError(errorMessage);
          setOptimizationResults(null);
        }
      },

      loadAvailableProfiles: async () => {
        try {
          console.log('Loading available profiles...');

          const response = await fetch(`${API_BASE_URL}/api/profils-disponibles`);
          
          if (!response.ok) {
            throw new Error(`Failed to load profiles: ${response.statusText}`);
          }

          const profiles: ProfilesResponse = await response.json();
          
          set({ availableProfiles: profiles }, false, 'loadAvailableProfiles');
          console.log('Loaded profiles:', profiles);

        } catch (error) {
          console.error('Error loading profiles:', error);
          // Don't set error for profiles loading as it's not critical
        }
      },
    }),
    {
      name: 'slab-calculator-store',
      // Only persist input data and settings, not calculation results
      partialize: (state) => ({
        inputData: state.inputData,
        availableProfiles: state.availableProfiles,
      }),
    }
  )
);

// Utility functions for the store
export const useSlabCalculation = () => {
  const { calculateSlab, isCalculating, error, results } = useSlabStore();
  
  return {
    calculate: calculateSlab,
    isCalculating,
    error,
    results,
    hasResults: !!results,
  };
};

export const useSlabInput = () => {
  const { inputData, setInputData } = useSlabStore();
  
  return {
    data: inputData,
    setData: setInputData,
    isValid: inputData && inputData.portee > 0 && inputData.epaisseur_dalle > 0,
  };
};

export const useSlabProfiles = () => {
  const { availableProfiles, loadAvailableProfiles } = useSlabStore();
  
  return {
    profiles: availableProfiles?.profils || [],
    count: availableProfiles?.nombre_profils || 0,
    load: loadAvailableProfiles,
    isLoaded: !!availableProfiles,
  };
};

// Helper function to create default input data
export const createDefaultSlabInput = (): SlabInputData => ({
  type_profil: 'standard',
  epaisseur_profil: 0.75,
  portee: 6.0,
  nombre_travees: 1,
  nombre_etais: 0,
  largeur_appui_extremite: 50,
  largeur_appui_intermediaire: 60,
  epaisseur_dalle: 140,
  epaisseur_chape: 0,
  charge_permanente: 150,
  charge_exploitation: 250,
  type_charge: 'uniforme',
  type_utilisation: 'bureau',
  nuance_beton: 'C25/30',
  age_chargement: 28,
  humidite_relative: 50,
  limite_elasticite_armature: 500,
  treillis_general: 'ST25C',
  enrobage_minimum: 25,
  diametre_renforts: 8,
  espacement_renforts: 200,
  resistance_feu: 60,
  coefficient_psi0: 0.7,
  coefficient_psi1: 0.5,
  coefficient_psi2: 0.3,
  calcul_sismique: false,
  calcul_fatigue: false,
  sequence_construction: 'standard',
  calcul_longue_duree: true,
  duree_vie: 50,
  analyse_post_elastique: false,
  enable_optimization: false,
  optimization_criteria: 'cost',
});

// Helper function to validate input data
export const validateSlabInput = (data: SlabInputData): string[] => {
  const errors: string[] = [];

  if (data.portee <= 0 || data.portee > 15) {
    errors.push('Span must be between 0 and 15 meters');
  }

  if (data.epaisseur_dalle < 100 || data.epaisseur_dalle > 280) {
    errors.push('Slab thickness must be between 100 and 280mm');
  }

  if (data.epaisseur_profil < 0.75 || data.epaisseur_profil > 1.25) {
    errors.push('Profile thickness must be between 0.75 and 1.25mm');
  }

  if (data.charge_permanente < 0) {
    errors.push('Permanent load cannot be negative');
  }

  if (data.charge_exploitation < 0) {
    errors.push('Live load cannot be negative');
  }

  if (data.resistance_feu < 0 || data.resistance_feu > 240) {
    errors.push('Fire resistance must be between 0 and 240 minutes');
  }

  return errors;
};