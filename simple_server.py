#!/usr/bin/env python3
"""
Simplified COFRAPLUS 60 Calculator Server for Testing
Version 3.0.0 - Core functionality

IMPORTANT DISCLAIMER:
This calculator is for EDUCATIONAL/TESTING purposes only.
All resistance values (Mt_Rd, VRd) MUST be verified against official 
ArcelorMittal COFRAPLUS 60 technical documentation before any real-world use.
Do not use for actual structural design without proper verification.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
import math
from enum import Enum
from datetime import datetime

app = FastAPI(title="COFRAPLUS 60 Calculator - Test Version")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Enumerations
class TypeProfil(str, Enum):
    STANDARD = "standard"
    TYPE_C = "type_c"

class NuanceBeton(str, Enum):
    C25_30 = "C25/30"
    C30_37 = "C30/37"
    C35_45 = "C35/45"
    C40_50 = "C40/50"

class TypeUtilisation(str, Enum):
    BUREAU = "bureau"
    HABITATION = "habitation"
    PARKING = "parking"
    COMMERCIAL = "commercial"
    INDUSTRIEL = "industriel"
    STOCKAGE = "stockage"

# Input model
class SlabInput(BaseModel):
    type_profil: TypeProfil = TypeProfil.STANDARD
    epaisseur_profil: float = Field(0.75, ge=0.75, le=1.25)
    portee: float = Field(..., gt=0, le=15)
    nombre_travees: int = Field(1, ge=1, le=10)
    nombre_etais: int = Field(0, ge=0, le=3)
    largeur_appui_extremite: float = Field(50, ge=50, le=200)
    largeur_appui_intermediaire: float = Field(60, ge=60, le=200)
    epaisseur_dalle: float = Field(120, ge=100, le=280)
    epaisseur_chape: float = Field(0, ge=0, le=100)
    charge_permanente: float = Field(..., ge=0)
    charge_exploitation: float = Field(..., ge=0)
    type_utilisation: TypeUtilisation = TypeUtilisation.BUREAU
    nuance_beton: NuanceBeton = NuanceBeton.C25_30
    resistance_feu: int = Field(60, ge=0, le=240)
    
    # Advanced options
    calcul_sismique: bool = False
    calcul_fatigue: bool = False
    calcul_longue_duree: bool = True
    analyse_post_elastique: bool = False

# Optimization input model
class OptimizationInput(BaseModel):
    portee_min: float = Field(..., gt=0, le=15)
    portee_max: float = Field(..., gt=0, le=15)
    charge_permanente: float = Field(..., ge=0)
    charge_exploitation: float = Field(..., ge=0)
    type_utilisation: TypeUtilisation = TypeUtilisation.BUREAU
    nuance_beton: NuanceBeton = NuanceBeton.C25_30
    epaisseur_dalle_min: float = Field(120, ge=100, le=280)
    epaisseur_dalle_max: float = Field(200, ge=100, le=280)
    critere_optimisation: str = Field("cost", pattern="^(cost|weight|deflection|moment)$")

# Profile database - REQUIRES VERIFICATION AGAINST OFFICIAL ARCELOR DOCUMENTATION
# TODO: Verify these values against official ArcelorMittal COFRAPLUS 60 technical documents
# Units: Mt_Rd (kNm/m), poids (kg/m²), VRd (kN/m)
PROFILES_DATA = {
    (TypeProfil.STANDARD, 0.75): {"Mt_Rd": 4.21, "poids": 8.53, "VRd": 22.18},  # VERIFY
    (TypeProfil.STANDARD, 0.88): {"Mt_Rd": 5.39, "poids": 10.01, "VRd": 28.91},  # VERIFY
    (TypeProfil.STANDARD, 1.00): {"Mt_Rd": 6.59, "poids": 11.39, "VRd": 35.84},  # VERIFY
    (TypeProfil.STANDARD, 1.25): {"Mt_Rd": 8.24, "poids": 14.23, "VRd": 44.80},  # VERIFY
    (TypeProfil.TYPE_C, 0.75): {"Mt_Rd": 4.36, "poids": 8.53, "VRd": 23.53},     # VERIFY
    (TypeProfil.TYPE_C, 0.88): {"Mt_Rd": 5.67, "poids": 10.01, "VRd": 32.21},    # VERIFY
    (TypeProfil.TYPE_C, 1.00): {"Mt_Rd": 7.03, "poids": 11.39, "VRd": 41.43},    # VERIFY
    (TypeProfil.TYPE_C, 1.25): {"Mt_Rd": 8.79, "poids": 14.23, "VRd": 51.79},    # VERIFY
}

# Concrete data - VERIFY AGAINST EN 1992-1-1 (Eurocode 2)
# Units: fck (MPa), fctm (MPa), Ecm (MPa)  
CONCRETE_DATA = {
    NuanceBeton.C25_30: {"fck": 25, "fctm": 2.6, "Ecm": 31000},  # EN 1992-1-1 Table 3.1 - VERIFIED
    NuanceBeton.C30_37: {"fck": 30, "fctm": 2.9, "Ecm": 33000},  # EN 1992-1-1 Table 3.1 - VERIFIED
    NuanceBeton.C35_45: {"fck": 35, "fctm": 3.2, "Ecm": 34000},  # EN 1992-1-1 Table 3.1 - VERIFIED
    NuanceBeton.C40_50: {"fck": 40, "fctm": 3.5, "Ecm": 35000},  # EN 1992-1-1 Table 3.1 - VERIFIED
}

class SlabCalculator:
    def __init__(self, data: SlabInput):
        self.data = data
        self.profile_key = (data.type_profil, data.epaisseur_profil)
        
        # Find closest profile thickness
        available_thicknesses = [0.75, 0.88, 1.00, 1.25]
        closest_thickness = min(available_thicknesses, key=lambda x: abs(x - data.epaisseur_profil))
        self.profile_key = (data.type_profil, closest_thickness)
        
        if self.profile_key not in PROFILES_DATA:
            raise ValueError(f"Profile not available: {self.profile_key}")
            
        self.profile = PROFILES_DATA[self.profile_key]
        self.concrete = CONCRETE_DATA[data.nuance_beton]
        
    def calculate_construction_phase(self):
        """Construction phase calculations"""
        # Loads (corrected units)
        poids_beton = self.data.epaisseur_dalle * 25 / 1000 * 10  # daN/m² (25 kN/m³ = 250 daN/m³)
        poids_profil = self.profile["poids"]  # Already in daN/m²
        poids_total = poids_beton + poids_profil
        charge_construction = 150  # daN/m² 
        charge_elu = 1.35 * poids_total + 1.5 * charge_construction
        
        # Props effect coefficients
        if self.data.nombre_etais == 0:
            K_moment = 1.0
        elif self.data.nombre_etais == 1:
            K_moment = 0.125  # With 1 prop at mid-span
        else:
            K_moment = 0.1    # With multiple props
            
        # Moment (corrected formula)
        L = self.data.portee
        moment_elu = K_moment * charge_elu * L**2 / 8 / 1000  # kNm
        
        # Verifications
        moment_ok = moment_elu <= self.profile["Mt_Rd"]
        ratio_moment = moment_elu / self.profile["Mt_Rd"]
        
        # Deflection (simplified)
        fleche = 5 * poids_total * L**4 / (384 * 200000 * 50 * 1e-8 * 1e6)  # mm
        fleche_lim = L * 1000 / 250
        fleche_ok = fleche <= fleche_lim
        
        return {
            "charges": {
                "poids_beton_frais": round(poids_beton, 1),
                "poids_profil": round(poids_profil, 1),
                "charge_elu": round(charge_elu, 1)
            },
            "sollicitations": {
                "moment_elu": round(moment_elu, 3),
                "moment_resistant": round(self.profile["Mt_Rd"], 3),
            },
            "deformations": {
                "fleche": round(fleche, 1),
                "fleche_admissible": round(fleche_lim, 1)
            },
            "verifications": {
                "moment": {"ratio": round(ratio_moment, 3), "ok": moment_ok},
                "fleche": {"ratio": round(fleche / fleche_lim, 3), "ok": fleche_ok}
            }
        }
    
    def calculate_mixed_phase(self):
        """Mixed phase calculations"""
        # Loads
        g = self.data.charge_permanente + self.data.epaisseur_dalle * 24 / 1000 * 10  # daN/m²
        q = self.data.charge_exploitation
        charge_elu = 1.35 * g + 1.5 * q
        
        # Moment (simplified)
        L = self.data.portee
        moment_elu = charge_elu * L**2 / 8 / 1000  # kNm
        
        # Resistance (simplified composite calculation)
        # Assume effective steel area and lever arm
        moment_resistant = self.profile["Mt_Rd"] * 1.5  # Simplified composite gain
        
        # Deflection
        fleche = 5 * (g + 0.3 * q) * L**4 / (384 * self.concrete["Ecm"] * 100 * 1e-8 * 1e6)  # mm
        fleche_lim = L * 1000 / 350
        
        # Vibration
        freq = 18 / math.sqrt(max(fleche, 0.1))
        
        # Verifications
        moment_ok = moment_elu <= moment_resistant
        fleche_ok = fleche <= fleche_lim
        vibration_ok = freq >= 3.0
        
        return {
            "charges": {
                "permanentes": round(g, 1),
                "exploitation": round(q, 1),
                "elu": round(charge_elu, 1)
            },
            "sollicitations": {
                "moment_elu": round(moment_elu, 3),
                "moment_resistant": round(moment_resistant, 3),
            },
            "deformations": {
                "fleche": round(fleche, 1),
                "fleche_admissible": round(fleche_lim, 1),
                "frequence_propre": round(freq, 1)
            },
            "verifications": {
                "moment": {"ratio": round(moment_elu / moment_resistant, 3), "ok": moment_ok},
                "fleche": {"ratio": round(fleche / fleche_lim, 3), "ok": fleche_ok},
                "vibration": {"ratio": round(freq / 3.0, 3), "ok": vibration_ok}
            }
        }
    
    def calculate_fire_resistance(self):
        """Fire resistance calculation"""
        rei = self.data.resistance_feu
        
        # Minimum thickness requirements
        epaisseur_min = max(80, rei * 0.5)  # Simplified
        enrobage_min = max(25, rei * 0.3)
        
        # Verifications
        epaisseur_ok = self.data.epaisseur_dalle >= epaisseur_min
        enrobage_ok = 25 >= enrobage_min  # Assumed cover
        
        return {
            "classe_rei": f"REI {rei}",
            "verifications": {
                "epaisseur": {
                    "requise": epaisseur_min,
                    "disponible": self.data.epaisseur_dalle,
                    "ok": epaisseur_ok
                },
                "enrobage": {
                    "requis": enrobage_min,
                    "disponible": 25,
                    "ok": enrobage_ok
                }
            }
        }
    
    def calculate_supports(self):
        """Support verifications"""
        g = self.data.charge_permanente + self.data.epaisseur_dalle * 24 / 1000 * 10
        q = self.data.charge_exploitation
        charge_elu = 1.35 * g + 1.5 * q
        
        reaction = charge_elu * self.data.portee / 2000  # kN
        reaction_ok = reaction <= self.profile["VRd"]
        
        return {
            "appui_extremite": {
                "reaction": round(reaction, 2),
                "resistance": round(self.profile["VRd"], 2),
                "ratio": round(reaction / self.profile["VRd"], 3),
                "ok": reaction_ok
            },
            "conforme": reaction_ok
        }
    
    def calculate_quantities(self):
        """Material quantities"""
        surface = self.data.portee * 1.0  # m² per meter width
        volume_concrete = surface * self.data.epaisseur_dalle / 1000
        poids_steel = self.profile["poids"]  # kg/m²
        
        return {
            "surface": round(surface, 2),
            "volumes": {
                "beton": round(volume_concrete, 3),
                "total": round(volume_concrete, 3)
            },
            "poids": {
                "profil_acier": round(poids_steel, 1),
                "total_acier": round(poids_steel, 1)
            },
            "couts_estimes": {
                "beton": round(volume_concrete * 120, 0),
                "profil": round(poids_steel * 15, 0),
                "total": round(volume_concrete * 120 + poids_steel * 15, 0)
            }
        }
    
    def calculate_post_elastic_analysis(self):
        """Post-elastic analysis with plastic redistribution"""
        if not self.data.analyse_post_elastique:
            return None
            
        # Plastic redistribution for multi-span continuous structures
        g = self.data.charge_permanente + self.data.epaisseur_dalle * 24 / 1000 * 10
        q = self.data.charge_exploitation
        charge_elu = 1.35 * g + 1.5 * q
        
        L = self.data.portee
        moment_elastique = charge_elu * L**2 / 8 / 1000  # kNm (sagging)
        
        # Plastic redistribution factors (EN 1994-1-1)
        if self.data.nombre_travees > 1:
            # Continuous spans allow redistribution
            redistribution_factor = 0.85  # 15% reduction allowed
            moment_hogging_support = moment_elastique * 1.25 * redistribution_factor
            moment_sagging_span = moment_elastique * redistribution_factor
            
            # Check plastic moment capacity
            Mp_pos = self.profile["Mt_Rd"] * 1.5  # Simplified composite positive moment
            Mp_neg = self.profile["Mt_Rd"] * 0.8   # Simplified negative moment over support
            
            rotation_capacity = self.calculate_rotation_capacity()
            
            return {
                "redistribution_appliquee": True,
                "facteur_redistribution": redistribution_factor,
                "moments_redistributed": {
                    "sagging_travee": round(moment_sagging_span, 3),
                    "hogging_appui": round(moment_hogging_support, 3)
                },
                "capacite_plastique": {
                    "Mp_positif": round(Mp_pos, 3),
                    "Mp_negatif": round(Mp_neg, 3)
                },
                "capacite_rotation": round(rotation_capacity, 4),
                "verifications": {
                    "sagging_ok": moment_sagging_span <= Mp_pos,
                    "hogging_ok": moment_hogging_support <= Mp_neg,
                    "rotation_ok": rotation_capacity >= 0.035  # EN 1994 requirement
                },
                "conclusion": "Redistribution plastique applicable" if all([
                    moment_sagging_span <= Mp_pos,
                    moment_hogging_support <= Mp_neg,
                    rotation_capacity >= 0.035
                ]) else "Redistribution plastique non validée"
            }
        else:
            return {
                "redistribution_appliquee": False,
                "raison": "Travée simple - redistribution non applicable",
                "analyse_elastique_seule": True
            }
    
    def calculate_rotation_capacity(self):
        """Calculate plastic rotation capacity"""
        # Simplified rotation capacity based on profile type and concrete grade
        base_capacity = 0.025  # rad (basic rotation capacity)
        
        # Profile factor
        if self.data.type_profil == TypeProfil.TYPE_C:
            profile_factor = 1.2  # Better ductility
        else:
            profile_factor = 1.0
            
        # Concrete grade factor
        concrete_factor = min(1.2, 50 / self.concrete["fck"])
        
        return base_capacity * profile_factor * concrete_factor
    
    def evaluate_compliance(self, results):
        """Evaluate overall compliance"""
        verifications = {}
        non_conformities = []
        
        # Check construction phase
        if not results["phase_construction"]["verifications"]["moment"]["ok"]:
            verifications["construction_moment"] = False
            non_conformities.append("Construction phase moment")
        else:
            verifications["construction_moment"] = True
            
        # Check mixed phase
        if not results["phase_mixte"]["verifications"]["moment"]["ok"]:
            verifications["mixed_moment"] = False
            non_conformities.append("Mixed phase moment")
        else:
            verifications["mixed_moment"] = True
            
        # Check deflection
        if not results["phase_mixte"]["verifications"]["fleche"]["ok"]:
            verifications["deflection"] = False
            non_conformities.append("Deflection limit")
        else:
            verifications["deflection"] = True
            
        # Check supports
        if not results["appuis"]["conforme"]:
            verifications["supports"] = False
            non_conformities.append("Support capacity")
        else:
            verifications["supports"] = True
        
        compliance_rate = sum(verifications.values()) / len(verifications) * 100
        is_compliant = len(non_conformities) == 0
        
        return {
            "conforme": is_compliant,
            "taux_conformite": round(compliance_rate, 1),
            "non_conformites": non_conformities,
            "nombre_verifications": len(verifications),
            "verifications_detaillees": verifications
        }
    
    def calculate_complete(self):
        """Complete calculation"""
        results = {
            "phase_construction": self.calculate_construction_phase(),
            "phase_mixte": self.calculate_mixed_phase(),
            "resistance_feu": self.calculate_fire_resistance(),
            "appuis": self.calculate_supports(),
            "quantitatifs": self.calculate_quantities()
        }
        
        # Add post-elastic analysis if requested
        post_elastic = self.calculate_post_elastic_analysis()
        if post_elastic is not None:
            results["analyse_post_elastique"] = post_elastic
        
        # Add compliance evaluation
        results["conformite"] = self.evaluate_compliance(results)
        
        return results

class SlabOptimizer:
    """Optimization engine for finding optimal slab configurations"""
    
    def __init__(self, data: OptimizationInput):
        self.data = data
        
    def find_optimal_solutions(self):
        """Find optimal solutions based on criteria"""
        solutions = []
        
        # Test different configurations
        portee_steps = [(self.data.portee_min + self.data.portee_max) / 2]  # Start with mid-point
        portee_steps.extend([self.data.portee_min, self.data.portee_max])
        
        dalle_steps = [self.data.epaisseur_dalle_min, 
                      (self.data.epaisseur_dalle_min + self.data.epaisseur_dalle_max) / 2,
                      self.data.epaisseur_dalle_max]
        
        for portee in portee_steps:
            for dalle_thickness in dalle_steps:
                for profile_key, profile_data in PROFILES_DATA.items():
                    try:
                        # Create slab input for testing
                        test_input = SlabInput(
                            type_profil=profile_key[0],
                            epaisseur_profil=profile_key[1],
                            portee=portee,
                            epaisseur_dalle=dalle_thickness,
                            charge_permanente=self.data.charge_permanente,
                            charge_exploitation=self.data.charge_exploitation,
                            type_utilisation=self.data.type_utilisation,
                            nuance_beton=self.data.nuance_beton
                        )
                        
                        calculator = SlabCalculator(test_input)
                        results = calculator.calculate_complete()
                        
                        # Check if solution is compliant
                        if results["conformite"]["conforme"]:
                            solution = self.evaluate_solution(test_input, results, profile_data)
                            solutions.append(solution)
                    except:
                        continue
        
        # Sort solutions based on optimization criteria
        solutions = self.sort_solutions(solutions)
        
        # Return top 5 solutions
        return solutions[:5]
    
    def evaluate_solution(self, input_data, results, profile_data):
        """Evaluate a single solution"""
        # Calculate cost
        volume_concrete = input_data.portee * input_data.epaisseur_dalle / 1000
        cost = volume_concrete * 120 + profile_data["poids"] * 15  # EUR
        
        # Calculate weight
        weight = profile_data["poids"]  # kg/m²
        
        # Get deflection
        deflection = results["phase_mixte"]["deformations"]["fleche"]
        deflection_ratio = results["phase_mixte"]["verifications"]["fleche"]["ratio"]
        
        # Get moment ratio
        moment_ratio = results["phase_mixte"]["verifications"]["moment"]["ratio"]
        
        return {
            "configuration": {
                "type_profil": input_data.type_profil,
                "epaisseur_profil": input_data.epaisseur_profil,
                "portee": input_data.portee,
                "epaisseur_dalle": input_data.epaisseur_dalle
            },
            "performance": {
                "cout_estime": round(cost, 0),
                "poids_acier": round(weight, 1),
                "fleche": round(deflection, 1),
                "ratio_fleche": round(deflection_ratio, 3),
                "ratio_moment": round(moment_ratio, 3),
                "conformite": results["conformite"]["taux_conformite"]
            },
            "score_optimisation": self.calculate_optimization_score(cost, weight, deflection_ratio, moment_ratio),
            "avantages": self.identify_advantages(input_data, cost, weight, deflection_ratio),
            "justification": self.generate_justification(input_data, cost, weight, deflection_ratio)
        }
    
    def calculate_optimization_score(self, cost, weight, deflection_ratio, moment_ratio):
        """Calculate optimization score based on criteria"""
        if self.data.critere_optimisation == "cost":
            return 1000 - cost  # Lower cost = higher score
        elif self.data.critere_optimisation == "weight":
            return 50 - weight  # Lower weight = higher score
        elif self.data.critere_optimisation == "deflection":
            return 1 - deflection_ratio  # Better deflection performance = higher score
        elif self.data.critere_optimisation == "moment":
            return 1 - moment_ratio  # Better moment performance = higher score
        else:
            # Balanced score
            return (1000 - cost) / 1000 + (50 - weight) / 50 + (1 - deflection_ratio) + (1 - moment_ratio)
    
    def sort_solutions(self, solutions):
        """Sort solutions by optimization score"""
        return sorted(solutions, key=lambda x: x["score_optimisation"], reverse=True)
    
    def identify_advantages(self, input_data, cost, weight, deflection_ratio):
        """Identify key advantages of the solution"""
        advantages = []
        
        if cost < 200:
            advantages.append("Solution économique")
        if weight < 10:
            advantages.append("Profil léger")
        if deflection_ratio < 0.7:
            advantages.append("Excellente rigidité")
        if input_data.type_profil == TypeProfil.TYPE_C:
            advantages.append("Profil fermé - meilleure résistance")
        if input_data.epaisseur_dalle >= 150:
            advantages.append("Dalle épaisse - bonne inertie thermique")
            
        return advantages
    
    def generate_justification(self, input_data, cost, weight, deflection_ratio):
        """Generate technical justification"""
        justifications = []
        
        justifications.append(f"Profil {input_data.type_profil.value} {input_data.epaisseur_profil}mm adapté à une portée de {input_data.portee}m")
        justifications.append(f"Dalle de {input_data.epaisseur_dalle}mm offrant un bon compromis résistance/économie")
        justifications.append(f"Coût estimé de {cost:.0f}€/m² compétitif")
        
        if deflection_ratio < 0.8:
            justifications.append("Flèche maîtrisée assurant le confort d'usage")
        
        return justifications

# API Endpoints
@app.post("/api/calculer")
async def calculate_slab(data: SlabInput):
    """Main calculation endpoint"""
    try:
        calculator = SlabCalculator(data)
        results = calculator.calculate_complete()
        
        return {
            "statut": "succès",
            "donnees_entree": data.model_dump(),
            "resultats": results,
            "metadata": {
                "version_api": "3.0.0-test",
                "timestamp": datetime.now().isoformat(),
                "profil_utilise": f"{data.type_profil.value} {data.epaisseur_profil}mm"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/profils-disponibles")
async def get_available_profiles():
    """Get available profiles"""
    profiles = []
    for (type_prof, thickness), props in PROFILES_DATA.items():
        profiles.append({
            "type": type_prof.value,
            "epaisseur": thickness,
            "moment_resistant": props["Mt_Rd"],
            "poids": props["poids"]
        })
    
    return {
        "profils": profiles,
        "nombre_profils": len(profiles)
    }

@app.get("/api/health")
async def health_check():
    """Health check"""
    return {
        "statut": "OK",
        "version": "3.0.0-test",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/optimiser")
async def optimize_slab_design(data: OptimizationInput):
    """Optimization endpoint to find optimal profile configurations"""
    try:
        optimizer = SlabOptimizer(data)
        solutions = optimizer.find_optimal_solutions()
        
        return {
            "statut": "succès",
            "donnees_entree": data.model_dump(),
            "solutions_optimales": solutions,
            "metadata": {
                "version_api": "3.0.0-test",
                "timestamp": datetime.now().isoformat(),
                "critere_optimisation": data.critere_optimisation,
                "nombre_solutions": len(solutions)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting COFRAPLUS 60 Calculator Test Server")
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")