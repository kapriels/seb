// API client utilities for the composite slab calculator

import { SlabInputData, SlabCalculationResponse, ProfilesResponse } from '@/types/slab';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

class SlabApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public detail?: string
  ) {
    super(message);
    this.name = 'SlabApiError';
  }
}

async function fetchWithErrorHandling(
  url: string, 
  options?: RequestInit
): Promise<Response> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new SlabApiError(
        errorData.detail || errorData.message || `HTTP ${response.status}`,
        response.status,
        errorData.detail
      );
    }

    return response;
  } catch (error) {
    if (error instanceof SlabApiError) {
      throw error;
    }
    
    // Network or other errors
    throw new SlabApiError(
      'Network error or server unavailable',
      0,
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}

export const slabApi = {
  // Main calculation endpoint
  async calculateCompleteSlab(data: SlabInputData): Promise<SlabCalculationResponse> {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    return response.json();
  },

  // Individual phase calculations
  async calculateConstructionPhase(data: SlabInputData) {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer/phase-construction`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    return response.json();
  },

  async calculateMixedPhase(data: SlabInputData) {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer/phase-mixte`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    return response.json();
  },

  async calculateFireResistance(data: SlabInputData) {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer/resistance-feu`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    return response.json();
  },

  // Advanced analyses
  async analyzePostElastic(data: SlabInputData) {
    const dataWithPostElastic = { ...data, analyse_post_elastique: true };
    
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer/post-elastique`,
      {
        method: 'POST',
        body: JSON.stringify(dataWithPostElastic),
      }
    );

    return response.json();
  },

  async verifySeismic(data: SlabInputData) {
    if (!data.calcul_sismique) {
      throw new SlabApiError('Seismic calculation not enabled');
    }

    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer/sismique`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    return response.json();
  },

  async verifyFatigue(data: SlabInputData) {
    if (!data.calcul_fatigue) {
      throw new SlabApiError('Fatigue calculation not enabled');
    }

    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/calculer/fatigue`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    return response.json();
  },

  // Information endpoints
  async getAvailableProfiles(): Promise<ProfilesResponse> {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/profils-disponibles`
    );

    return response.json();
  },

  async getConcreteGrades() {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/nuances-beton`
    );

    return response.json();
  },

  async optimizeSlab(criteria: {
    portee_min?: number;
    portee_max?: number;
    charge_permanente?: number;
    charge_exploitation?: number;
  }) {
    const response = await fetchWithErrorHandling(
      `${API_BASE_URL}/api/optimiser`,
      {
        method: 'POST',
        body: JSON.stringify(criteria),
      }
    );

    return response.json();
  },

  // Health check
  async healthCheck() {
    const response = await fetchWithErrorHandling(`${API_BASE_URL}/api/health`);
    return response.json();
  },
};

// Hook for easy API usage in React components
export function useSlabApi() {
  return {
    api: slabApi,
    SlabApiError,
  };
}

// Helper function to check if API is available
export async function checkApiHealth(): Promise<boolean> {
  try {
    await slabApi.healthCheck();
    return true;
  } catch (error) {
    console.warn('API health check failed:', error);
    return false;
  }
}

// Helper to get user-friendly error messages
export function getApiErrorMessage(error: unknown): string {
  if (error instanceof SlabApiError) {
    if (error.status === 0) {
      return 'Unable to connect to the calculation server. Please check your connection and try again.';
    }
    
    if (error.status === 400) {
      return `Invalid input data: ${error.detail || error.message}`;
    }
    
    if (error.status === 500) {
      return `Server calculation error: ${error.detail || error.message}`;
    }
    
    return error.message;
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'An unexpected error occurred. Please try again.';
}