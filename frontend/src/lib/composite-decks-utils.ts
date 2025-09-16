import { 
  CompositeDecksDatabase,
  CompositeDeckProduct, 
  CompositeDecksFilters, 
  CompositeDecksFilteredResult,
  MatchingConfiguration
} from '@/types/composite-decks';

/**
 * Convert fire resistance numeric value to comparison number
 */
export function fireResistanceToNumber(resistance: string): number {
  const match = resistance.match(/R(\d+)/);
  return match ? parseInt(match[1]) : 0;
}

/**
 * Check if fire resistance meets or exceeds the requirement
 */
export function meetsFireResistance(productFireResistance: number, requiredResistance: string): boolean {
  if (requiredResistance === "all") return true;
  
  const requiredValue = fireResistanceToNumber(requiredResistance);
  return productFireResistance >= requiredValue;
}

/**
 * Get default spans for products that don't have explicit spans_m
 * Based on the analysis, all products should have spans_m, but this is a fallback
 */
export function getDefaultSpansForProduct(productKey: string): number[] {
  // Cofrastra_40 products use spans 2.0 to 4.0
  if (productKey.includes('cofrastra_40')) {
    return Array.from({length: 21}, (_, i) => 2.0 + i * 0.1);
  }
  // Cofraplus_80 products use spans 3.0 to 5.0  
  if (productKey.includes('cofraplus_80')) {
    return Array.from({length: 21}, (_, i) => 3.0 + i * 0.1);
  }
  // Default fallback (should not be needed based on database analysis)
  return Array.from({length: 21}, (_, i) => 2.0 + i * 0.1);
}

/**
 * Get spans array for a product, using explicit spans_m or generating default
 */
export function getSpansForProduct(productKey: string, product: CompositeDeckProduct): number[] {
  if (product["pre-design"].spans_m) {
    return product["pre-design"].spans_m;
  }
  return getDefaultSpansForProduct(productKey);
}

/**
 * Check if a span/load configuration matches the user requirements
 */
export function matchesConfiguration(
  span: number,
  singleSpanCapacity: number | null,
  multipleSpansCapacity: number | null,
  filters: CompositeDecksFilters
): boolean {
  // Check span requirement (span must be >= required span)
  if (span < filters.L_user) return false;
  
  // Convert user load from kN/m² to N/m² for comparison with database values
  const requiredLoadNm2 = filters.q_user * 1000;
  
  // Check if any of the applicable load capacities meet the requirement
  let hasValidCapacity = false;
  
  if (filters.static_system === "single_span" || filters.static_system === "both") {
    if (singleSpanCapacity !== null && singleSpanCapacity >= requiredLoadNm2) {
      hasValidCapacity = true;
    }
  }
  
  if (filters.static_system === "multiple_spans" || filters.static_system === "both") {
    if (multipleSpansCapacity !== null && multipleSpansCapacity >= requiredLoadNm2) {
      hasValidCapacity = true;
    }
  }
  
  return hasValidCapacity;
}

/**
 * Filter composite deck products based on user criteria
 */
export function filterCompositeDecks(
  database: CompositeDecksDatabase, 
  filters: CompositeDecksFilters
): CompositeDecksFilteredResult[] {
  const results: CompositeDecksFilteredResult[] = [];
  
  for (const [productReference, product] of Object.entries(database.composite_decks)) {
    // Check fire resistance constraint
    if (!meetsFireResistance(product.fire_resistance.R, filters.fire_resistance_user)) {
      continue;
    }
    
    // Get spans for this product
    const spans = getSpansForProduct(productReference, product);
    const preDesign = product["pre-design"];
    
    // Find matching configurations
    const matchingConfigurations: MatchingConfiguration[] = [];
    
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      const singleSpanCapacity = preDesign.single_span_load_capacity_N_m2[i] || null;
      const multipleSpansCapacity = preDesign.multiple_spans_load_capacity_N_m2[i] || null;
      
      if (matchesConfiguration(span, singleSpanCapacity, multipleSpansCapacity, filters)) {
        matchingConfigurations.push({
          span_m: span,
          single_span_capacity_N_m2: singleSpanCapacity,
          multiple_spans_capacity_N_m2: multipleSpansCapacity
        });
      }
    }
    
    // Include product only if it has at least one matching configuration
    if (matchingConfigurations.length > 0) {
      results.push({
        productReference,
        product,
        matchingConfigurations
      });
    }
  }
  
  return results;
}

/**
 * Extract unique fire resistance values from the database
 */
export function extractUniqueFireResistanceOptions(database: CompositeDecksDatabase): string[] {
  const resistanceSet = new Set<number>();
  
  for (const product of Object.values(database.composite_decks)) {
    resistanceSet.add(product.fire_resistance.R);
  }
  
  return Array.from(resistanceSet)
    .sort((a, b) => a - b)
    .map(r => `R${r}`);
}

/**
 * Get statistics about the filtered results
 */
export function getFilteredResultsStats(results: CompositeDecksFilteredResult[]): {
  totalProducts: number;
  totalMatchingConfigurations: number;
  thicknessRange: { min: number; max: number };
  spanRange: { min: number; max: number };
  loadRange: { min: number; max: number };
} {
  if (results.length === 0) {
    return {
      totalProducts: 0,
      totalMatchingConfigurations: 0,
      thicknessRange: { min: 0, max: 0 },
      spanRange: { min: 0, max: 0 },
      loadRange: { min: 0, max: 0 }
    };
  }
  
  const thicknesses = results.map(r => r.product.thickness);
  const spans = results.flatMap(r => r.matchingConfigurations.map(c => c.span_m));
  const loads = results.flatMap(r => 
    r.matchingConfigurations.flatMap(c => [
      c.single_span_capacity_N_m2,
      c.multiple_spans_capacity_N_m2
    ].filter(load => load !== null) as number[])
  );
  
  return {
    totalProducts: results.length,
    totalMatchingConfigurations: results.reduce((sum, r) => sum + r.matchingConfigurations.length, 0),
    thicknessRange: {
      min: Math.min(...thicknesses),
      max: Math.max(...thicknesses)
    },
    spanRange: {
      min: Math.min(...spans),
      max: Math.max(...spans)
    },
    loadRange: {
      min: Math.min(...loads),
      max: Math.max(...loads)
    }
  };
}

/**
 * Format thickness in mm for display
 */
export function formatThickness(thicknessInMeters: number): string {
  return `${Math.round(thicknessInMeters * 1000)} mm`;
}

/**
 * Format load capacity for display
 */
export function formatLoadCapacity(loadInNm2: number): string {
  return `${loadInNm2.toLocaleString()} N/m²`;
}

/**
 * Format load in kN/m² for display
 */
export function formatLoadKN(loadInNm2: number): string {
  return `${(loadInNm2 / 1000).toFixed(1)} kN/m²`;
}

/**
 * Format span for display
 */
export function formatSpan(spanInMeters: number): string {
  return `${spanInMeters.toFixed(1)} m`;
}

/**
 * Format fire resistance for display
 */
export function formatFireResistance(fireResistance: { R: number; E: number; I: number }): string {
  return `R${fireResistance.R}-E${fireResistance.E}-I${fireResistance.I}`;
}