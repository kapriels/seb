// Type definitions for the composite slab calculator

export interface SlabInputData {
  // Profile
  type_profil: 'standard' | 'type_c';
  epaisseur_profil: number;
  
  // Geometry
  portee: number;
  nombre_travees: number;
  nombre_etais: number;
  largeur_appui_extremite: number;
  largeur_appui_intermediaire: number;
  epaisseur_dalle: number;
  epaisseur_chape: number;
  
  // Loads
  charge_permanente: number;
  charge_exploitation: number;
  type_charge: 'uniforme' | 'concentree' | 'mixte';
  charges_concentrees?: ChargeConcentree[];
  
  // Usage
  type_utilisation: 'bureau' | 'habitation' | 'parking' | 'commercial' | 'industriel' | 'stockage';
  
  // Concrete
  nuance_beton: 'C25/30' | 'C30/37' | 'C35/45' | 'C40/50';
  age_chargement?: number;
  humidite_relative?: number;
  
  // Reinforcement
  limite_elasticite_armature?: number;
  treillis_general?: string;
  armature_chapeau?: number;
  armature_renfort?: number;
  enrobage_minimum?: number;
  diametre_renforts?: number;
  espacement_renforts?: number;
  
  // Calculation criteria
  resistance_feu: number;
  coefficient_psi0?: number;
  coefficient_psi1?: number;
  coefficient_psi2?: number;
  
  // Advanced options
  calcul_sismique?: boolean;
  donnees_sismiques?: DonneesSismiques;
  calcul_fatigue?: boolean;
  donnees_fatigue?: DonneesFatigue;
  sequence_construction?: 'standard' | 'continue' | 'alternee';
  calcul_longue_duree?: boolean;
  duree_vie?: number;
  analyse_post_elastique?: boolean;
  
  // Optimization options
  enable_optimization?: boolean;
  optimization_criteria?: 'cost' | 'weight' | 'deflection' | 'moment';
}

export interface ChargeConcentree {
  valeur: number;
  position: number;
  surface_impact?: number;
}

export interface DonneesSismiques {
  classe_sismique: 'nulle' | 'tres_faible' | 'faible' | 'moderee' | 'moyenne' | 'forte';
  classe_ductilite?: string;
  coefficient_comportement?: number;
  acceleration_sol?: number;
}

export interface DonneesFatigue {
  nombre_cycles: number;
  amplitude_charge: number;
  coefficient_dynamique?: number;
}

// Results interfaces
export interface VerificationResult {
  ratio: number;
  ok: boolean;
}

export interface PhaseConstructionResult {
  charges: {
    poids_beton_frais: number;
    poids_profil: number;
    charge_construction: number;
    charge_elu: number;
  };
  sollicitations: {
    moment_elu: number;
    moment_resistant: number;
    reaction_elu: number;
    reaction_resistant: number;
  };
  deformations: {
    fleche: number;
    fleche_admissible: number;
  };
  verifications: {
    moment: VerificationResult;
    reaction: VerificationResult;
    fleche: VerificationResult;
  };
}

export interface PhaseMixteResult {
  charges: {
    permanentes: number;
    exploitation: number;
    elu: number;
  };
  sollicitations: {
    moment_elu: number;
    moment_resistant: number;
    effort_tranchant: number;
    resistance_cisaillement: number;
  };
  deformations: {
    fleche: number;
    fleche_admissible: number;
    frequence_propre: number;
  };
  verifications: {
    moment: VerificationResult;
    cisaillement_vertical: VerificationResult;
    cisaillement_longitudinal: VerificationResult;
    fleche: VerificationResult;
    vibration: VerificationResult;
  };
}

export interface ResistanceFeuResult {
  classe_rei: string;
  criteres: {
    epaisseur_minimale: number;
    enrobage_minimal: number;
    coefficient_reduction: number;
  };
  verifications: {
    epaisseur: {
      requise: number;
      disponible: number;
      ok: boolean;
    };
    enrobage: {
      requis: number;
      disponible: number;
      ok: boolean;
    };
    resistance: {
      moment_feu: number;
      moment_resistant: number;
      ratio: number;
      ok: boolean;
    };
  };
}

export interface AppuisResult {
  appui_extremite: {
    reaction: number;
    resistance: number;
    ratio: number;
    ok: boolean;
  };
  appui_intermediaire?: {
    moment: number;
    moment_resistant: number;
    ratio: number;
    ok: boolean;
    reaction_max: number;
    reaction_min: number;
  };
  conforme: boolean;
}

export interface AnalysePostElastiqueResult {
  redistribution_appliquee: boolean;
  facteur_redistribution?: number;
  moments_redistributed?: {
    sagging_travee: number;
    hogging_appui: number;
  };
  capacite_plastique?: {
    Mp_positif: number;
    Mp_negatif: number;
  };
  capacite_rotation?: number;
  verifications?: {
    sagging_ok: boolean;
    hogging_ok: boolean;
    rotation_ok: boolean;
  };
  conclusion?: string;
  raison?: string;
  analyse_elastique_seule?: boolean;
}

export interface VerificationSismiqueResult {
  effectue: boolean;
  message?: string;
  classe_sismique?: string;
  acceleration_sol?: number;
  coefficient_comportement?: number;
  force_sismique?: number;
  verifications?: {
    traction_diaphragme: {
      effort: number;
      resistance: number;
      ratio: number;
      ok: boolean;
    };
    cisaillement_diaphragme: {
      effort: number;
      resistance: number;
      ratio: number;
      ok: boolean;
    };
  };
  armatures_supplementaires?: {
    section_requise: number;
    disposition: string;
  };
  conforme?: boolean;
}

export interface VerificationFatigueResult {
  effectue: boolean;
  message?: string;
  coefficient_lambda?: number;
  nombre_cycles?: number;
  contrainte_fatigue?: number;
  contrainte_dynamique?: number;
  resistance_fatigue?: number;
  verification?: VerificationResult;
  duree_vie_estimee?: number | string;
  conforme?: boolean;
}

export interface EffetsLonguedureeResult {
  coefficient_fluage: number;
  module_effectif: number;
  retrait_total: number;
  fleches: {
    instantanee: number;
    fluage: number;
    retrait: number;
    totale: number;
    admissible: number;
  };
  verification: VerificationResult;
  duree_consideree: string;
}

export interface QuantitatifsResult {
  surface: number;
  volumes: {
    beton: number;
    chape: number;
    total: number;
  };
  poids: {
    profil_acier: number;
    armatures: number;
    total_acier: number;
  };
  couts_estimes: {
    beton: number;
    chape: number;
    profil: number;
    armatures: number;
    total: number;
  };
  unite: string;
}

export interface ConformiteResult {
  conforme: boolean;
  verifications_detaillees: { [key: string]: boolean };
  non_conformites: string[];
  nombre_verifications: number;
  taux_conformite: number;
}

export interface OptimizationSolution {
  configuration: {
    type_profil: string;
    epaisseur_profil: number;
    portee: number;
    epaisseur_dalle: number;
  };
  performance: {
    cout_estime: number;
    poids_acier: number;
    fleche: number;
    ratio_fleche: number;
    ratio_moment: number;
    conformite: number;
  };
  score_optimisation: number;
  avantages: string[];
  justification: string[];
}

export interface OptimizationResult {
  solutions_optimales: OptimizationSolution[];
  critere_optimisation: string;
  nombre_solutions: number;
}

export interface SlabResults {
  phase_construction?: PhaseConstructionResult;
  phase_mixte?: PhaseMixteResult;
  resistance_feu?: ResistanceFeuResult;
  appuis?: AppuisResult;
  quantitatifs?: QuantitatifsResult;
  analyse_post_elastique?: AnalysePostElastiqueResult;
  verification_sismique?: VerificationSismiqueResult;
  charges_concentrees?: any;
  verification_fatigue?: VerificationFatigueResult;
  effets_longue_duree?: EffetsLonguedureeResult;
  effets_construction?: any;
  optimisation?: OptimizationResult;
  conformite: ConformiteResult;
  metadata?: {
    version_api: string;
    timestamp: string;
    profil_utilise: string;
    normes_appliquees: string[];
  };
}

export interface SlabCalculationResponse {
  statut: string;
  donnees_entree?: SlabInputData;
  resultats?: SlabResults;
}

// Available profiles
export interface ProfileInfo {
  type: string;
  epaisseur: number;
  moment_resistant: number;
  poids: number;
  aire_effective: number;
}

export interface ProfilesResponse {
  profils: ProfileInfo[];
  nombre_profils: number;
}