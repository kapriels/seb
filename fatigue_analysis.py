"""
Fatigue analysis and long-term effects for composite slab calculator
"""

import math
from typing import Dict, Any

def verifier_fatigue(self) -> Dict[str, Any]:
    """Vérification en fatigue selon EN 1994-1-1 §6.8"""
    
    if not self.donnees.donnees_fatigue:
        return {"effectue": False, "message": "Données de fatigue non fournies"}
    
    fatigue_data = self.donnees.donnees_fatigue
    
    # Coefficient λ selon type d'utilisation
    lambda_factor = CoefficientsFatigue.LAMBDA_FACTORS.get(
        self.donnees.type_utilisation, 0.6
    )
    
    # Étendue de contrainte
    Q_fat = fatigue_data.amplitude_charge * lambda_factor
    L = self.donnees.portee
    
    # Moment sous charge de fatigue
    M_fat = Q_fat * L**2 / 8000  # kNm/m
    
    # Contrainte dans la tôle
    W = self.profil["moment_inertie"] / (self.profil["hauteur"] / 2)  # cm³/m
    sigma_fat = M_fat * 1000 / W * 10  # MPa
    
    # Contrainte amplifiée par effet dynamique
    sigma_fat_dyn = sigma_fat * fatigue_data.coefficient_dynamique
    
    # Nombre de cycles équivalent
    N = fatigue_data.nombre_cycles
    
    # Résistance en fatigue (courbe S-N)
    categorie = ConstantesProfil.FATIGUE["categorie_detail"]
    m = ConstantesProfil.FATIGUE["exposant_m"]
    
    if N <= 5e6:
        Delta_sigma_R = categorie * (2e6 / N)**(1/m)
    elif N <= 1e8:
        Delta_sigma_R = ConstantesProfil.FATIGUE["limite_fatigue"] * (5e6 / N)**(1/5)
    else:
        Delta_sigma_R = ConstantesProfil.FATIGUE["limite_coupure"]
    
    # Vérification
    gamma_Mf = CoefficientsSecurite.GAMMA_MF
    ratio_fatigue = sigma_fat_dyn / (Delta_sigma_R / gamma_Mf)
    
    # Durée de vie estimée
    if ratio_fatigue > 1.0:
        N_max = 2e6 * (categorie / (sigma_fat_dyn * gamma_Mf))**m
        duree_vie = N_max / (365 * 1000)  # années (1000 cycles/jour)
    else:
        duree_vie = self.donnees.duree_vie
    
    return {
        "effectue": True,
        "coefficient_lambda": lambda_factor,
        "nombre_cycles": N,
        "contrainte_fatigue": round(sigma_fat, 2),
        "contrainte_dynamique": round(sigma_fat_dyn, 2),
        "resistance_fatigue": round(Delta_sigma_R / gamma_Mf, 2),
        "verification": {
            "ratio": round(ratio_fatigue, 3),
            "ok": ratio_fatigue <= 1.0
        },
        "duree_vie_estimee": round(duree_vie, 1) if duree_vie < 100 else ">100",
        "conforme": ratio_fatigue <= 1.0
    }

def calculer_effets_longue_duree(self) -> Dict[str, Any]:
    """Calcul des effets à long terme (fluage, retrait)"""
    
    # Coefficient de fluage
    t0 = self.donnees.age_chargement  # jours
    RH = self.donnees.humidite_relative  # %
    h0 = 2 * self.hc  # mm - épaisseur fictive
    
    # Fluage selon EN 1992-1-1
    phi_infini = self.beton["coefficient_fluage_infini"]
    
    # Ajustement pour l'âge de chargement
    beta_t0 = 1 / (0.1 + t0**0.2)
    
    # Ajustement pour l'humidité
    if self.beton["fck"] <= 35:
        phi_RH = 1 + (1 - RH/100) / (0.1 * h0**(1/3))
    else:
        phi_RH = (1 + (1 - RH/100) / (0.1 * h0**(1/3))) * (35/self.beton["fck"])**0.5
    
    phi_final = phi_infini * beta_t0 * phi_RH
    
    # Module effectif
    Ec = self.beton["Ecm"]
    Ec_eff = Ec / (1 + phi_final)
    
    # Retrait selon EN 1992-1-1
    epsilon_cd_0 = 0.85 * ((220 + 110 * 1) * math.exp(-0.1 * self.beton["fck"]/10)) * 1e-6
    beta_RH = 1.55 * (1 - (RH/100)**3)
    epsilon_cd = beta_RH * epsilon_cd_0
    
    # Retrait endogène
    epsilon_ca = 2.5 * (self.beton["fck"] - 10) * 1e-6
    
    # Retrait total
    epsilon_cs = epsilon_cd + epsilon_ca
    
    # Flèche additionnelle due au fluage
    g = self.h * self.beton["poids_volumique_sec"] / 10 + self.profil["poids"]
    g += self.donnees.charge_permanente
    q_perm = self.donnees.coefficient_psi2 * self.donnees.charge_exploitation
    
    L = self.donnees.portee
    I_mixte = self.profil["moment_inertie"] * 2.5 * 1e-8  # Approximation
    
    fleche_instantanee = 5 * (g + q_perm) * L**4 / (384 * Ec * I_mixte * 1e6)
    fleche_fluage = fleche_instantanee * phi_final
    fleche_totale = fleche_instantanee + fleche_fluage
    
    # Courbure due au retrait différentiel
    n = self.profil["module_elastique"] / Ec_eff
    distance_cdg = self.dp / 2  # Approximation
    courbure_retrait = epsilon_cs * n / (distance_cdg / 1000)
    fleche_retrait = courbure_retrait * L**2 * 1000 / 8
    
    fleche_finale = fleche_totale + fleche_retrait
    fleche_admissible = L * 1000 / 250
    
    return {
        "coefficient_fluage": round(phi_final, 2),
        "module_effectif": round(Ec_eff, 0),
        "retrait_total": round(epsilon_cs * 1e6, 1),  # en µm/m
        "fleches": {
            "instantanee": round(fleche_instantanee, 2),
            "fluage": round(fleche_fluage, 2),
            "retrait": round(fleche_retrait, 2),
            "totale": round(fleche_finale, 2),
            "admissible": round(fleche_admissible, 2)
        },
        "verification": {
            "ratio": round(fleche_finale / fleche_admissible, 3),
            "ok": fleche_finale <= fleche_admissible
        },
        "duree_consideree": f"{self.donnees.duree_vie} ans"
    }

def analyser_sequence_construction(self) -> Dict[str, Any]:
    """Analyse l'effet de la séquence de construction"""
    
    sequence = self.donnees.sequence_construction
    n_travees = self.donnees.nombre_travees
    
    if n_travees == 1:
        return {
            "effectue": False,
            "message": "Analyse non nécessaire pour une travée unique"
        }
    
    resultats = {
        "sequence": sequence.value,
        "nombre_travees": n_travees,
    }
    
    if sequence == SequenceConstruction.CONTINUE:
        # Coulage continu - moments de continuité complets
        coef_moment_travee = 0.07
        coef_moment_appui = -0.125
        message = "Coulage continu - continuité complète"
        
    elif sequence == SequenceConstruction.ALTERNEE:
        # Travées alternées - redistribution partielle
        coef_moment_travee = 0.09
        coef_moment_appui = -0.10
        message = "Coulage alterné - redistribution partielle"
        
    else:  # STANDARD
        coef_moment_travee = 0.08
        coef_moment_appui = -0.11
        message = "Coulage standard travée par travée"
    
    # Calcul des moments
    g = self.h * self.beton["poids_volumique_sec"] / 10 + self.profil["poids"]
    g += self.donnees.charge_permanente
    q = self.donnees.charge_exploitation
    
    charge_totale = CoefficientsSecurite.GAMMA_G * g + CoefficientsSecurite.GAMMA_Q * q
    L = self.donnees.portee
    
    moment_travee = coef_moment_travee * charge_totale * L**2 / 1000
    moment_appui = abs(coef_moment_appui * charge_totale * L**2 / 1000)
    
    # Armatures nécessaires sur appuis
    fsd = self.donnees.limite_elasticite_armature / CoefficientsSecurite.GAMMA_S
    z = 0.9 * self.dp  # Bras de levier
    As_appui = moment_appui * 1e6 / (fsd * z)  # mm²/m
    
    resultats.update({
        "message": message,
        "coefficients": {
            "moment_travee": coef_moment_travee,
            "moment_appui": coef_moment_appui
        },
        "moments": {
            "travee": round(moment_travee, 3),
            "appui": round(moment_appui, 3)
        },
        "armatures_appui_requises": round(As_appui / 100, 2),  # cm²/m
        "effectue": True
    })
    
    return resultats