// TypeScript interfaces for Composite Decks Database

export interface FireResistance {
  R: number;
  E: number;
  I: number;
}

export interface AcousticPerformance {
  Rw_dB: number;
  C_Ctr_dB: {
    C: number;
    Ctr: number;
  };
}

export interface PreDesign {
  spans_m?: number[]; // Some products have explicit spans, others may not
  single_span_load_capacity_N_m2: (number | null)[];
  multiple_spans_load_capacity_N_m2: (number | null)[];
}

export interface CompositeDeckProduct {
  thickness: number; // meters
  concrete_volume_m3_m2: number;
  theoretical_floor_weight_N_m2: number;
  fire_resistance: FireResistance;
  acoustic_performance: AcousticPerformance;
  "pre-design": PreDesign;
}

export interface CompositeDecksDatabase {
  composite_decks: {
    [productKey: string]: CompositeDeckProduct;
  };
}

// Filtering and UI state interfaces
export interface CompositeDecksFilters {
  L_user: number; // Required span in meters
  q_user: number; // Required live load in kN/m² (will convert to N/m² for comparison)
  fire_resistance_user: "R30" | "R60" | "R90" | "R120" | "all";
  static_system: "single_span" | "multiple_spans" | "both";
}

export interface MatchingConfiguration {
  span_m: number;
  single_span_capacity_N_m2: number | null;
  multiple_spans_capacity_N_m2: number | null;
}

export interface CompositeDecksFilteredResult {
  productReference: string;
  product: CompositeDeckProduct;
  matchingConfigurations: MatchingConfiguration[];
}

// Available options for configurator dropdowns
export const FIRE_RESISTANCE_OPTIONS = [
  { value: "all", label: "Any Fire Resistance" },
  { value: "R30", label: "R30 (30 minutes)" },
  { value: "R60", label: "R60 (60 minutes)" },
  { value: "R90", label: "R90 (90 minutes)" },
  { value: "R120", label: "R120+ (120+ minutes)" }
] as const;

export const STATIC_SYSTEM_OPTIONS = [
  { value: "both", label: "Both Single & Multiple Spans" },
  { value: "single_span", label: "Single Span Only" },
  { value: "multiple_spans", label: "Multiple Spans Only" }
] as const;

// Default filter values for configurator
export const DEFAULT_COMPOSITE_DECKS_FILTERS: CompositeDecksFilters = {
  L_user: 3.0,
  q_user: 4.0, // kN/m²
  fire_resistance_user: "all",
  static_system: "both"
};