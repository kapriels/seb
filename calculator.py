"""
Continuation of the CalculateurDalleAD150800Complet class methods
"""

import math
from typing import Dict, Any

# This continues the CalculateurDalleAD150800Complet class from main.py

def calculer_complet(self) -> Dict[str, Any]:
    """Effectue tous les calculs disponibles"""
    resultats = {
        "phase_construction": self.calculer_phase_construction(),
        "phase_mixte": self.calculer_phase_mixte(),
        "resistance_feu": self.calculer_resistance_feu(),
        "appuis": self.verifier_appuis(),
        "quantitatifs": self.calculer_quantitatifs(),
    }
    
    # Calculs optionnels avancés
    if self.donnees.analyse_post_elastique:
        resultats["analyse_post_elastique"] = self.analyser_domaine_post_elastique()
    
    if self.donnees.calcul_sismique:
        resultats["verification_sismique"] = self.verifier_seisme()
    
    if self.donnees.type_charge in [TypeCharge.CONCENTREE, TypeCharge.MIXTE]:
        resultats["charges_concentrees"] = self.analyser_charges_concentrees()
    
    if self.donnees.calcul_fatigue:
        resultats["verification_fatigue"] = self.verifier_fatigue()
    
    if self.donnees.calcul_longue_duree:
        resultats["effets_longue_duree"] = self.calculer_effets_longue_duree()
    
    if self.donnees.sequence_construction != SequenceConstruction.STANDARD:
        resultats["effets_construction"] = self.analyser_sequence_construction()
    
    # Synthèse conformité
    resultats["conformite"] = self._evaluer_conformite_globale(resultats)
    
    return resultats

def calculer_phase_construction(self) -> Dict[str, Any]:
    """Phase de construction selon §1.1.2 du CPT 3730_V2"""
    
    poids_beton_frais = self.h * self.beton["poids_volumique_frais"] / 10
    poids_total = poids_beton_frais + self.profil["poids"]
    
    charge_construction = 150
    charge_hors_zone = 50
    
    charge_elu = CoefficientsSecurite.GAMMA_G * poids_total + CoefficientsSecurite.GAMMA_Q * charge_construction
    
    L = self.donnees.portee
    n_etais = self.donnees.nombre_etais
    
    if n_etais == 0:
        K_moment = 1.0
        K_reaction = 1.0
    elif n_etais == 1:
        K_moment = 0.125
        K_reaction = 0.625
    else:
        K_moment = 0.1
        K_reaction = 0.6
    
    moment_elu = K_moment * charge_elu * L**2 / 1000
    reaction_elu = K_reaction * charge_elu * L / 1000
    
    I_profil = self.profil["moment_inertie"] * 1e-8
    E_acier = self.profil["module_elastique"]
    
    if n_etais == 0:
        fleche = 5 * poids_total * L**4 / (384 * E_acier * I_profil * 1e6)
    else:
        fleche = 2.1 * poids_total * L**4 / (384 * E_acier * I_profil * 1e6)
    
    fleche_admissible = L * 1000 / 250
    
    ratio_moment = moment_elu / self.profil["Mt_Rd"]
    ratio_reaction = reaction_elu / self.profil.get("VRd_extremite", 30)
    ratio_fleche = fleche / fleche_admissible
    
    return {
        "charges": {
            "poids_beton_frais": round(poids_beton_frais, 1),
            "poids_profil": round(self.profil["poids"], 1),
            "charge_construction": charge_construction,
            "charge_elu": round(charge_elu, 1)
        },
        "sollicitations": {
            "moment_elu": round(moment_elu, 3),
            "moment_resistant": round(self.profil["Mt_Rd"], 3),
            "reaction_elu": round(reaction_elu, 2),
            "reaction_resistant": round(self.profil.get("VRd_extremite", 30), 2)
        },
        "deformations": {
            "fleche": round(fleche, 2),
            "fleche_admissible": round(fleche_admissible, 2)
        },
        "verifications": {
            "moment": {"ratio": round(ratio_moment, 3), "ok": ratio_moment <= 1.0},
            "reaction": {"ratio": round(ratio_reaction, 3), "ok": ratio_reaction <= 1.0},
            "fleche": {"ratio": round(ratio_fleche, 3), "ok": ratio_fleche <= 1.0}
        }
    }

def calculer_phase_mixte(self) -> Dict[str, Any]:
    """Phase mixte selon §1.1.3 avec méthode τ complète"""
    
    poids_dalle = self.h * self.beton["poids_volumique_sec"] / 10
    poids_total_g = poids_dalle + self.profil["poids"] + self.donnees.epaisseur_chape * 2.0
    g = poids_total_g + self.donnees.charge_permanente
    q = self.donnees.charge_exploitation
    
    charge_elu = CoefficientsSecurite.GAMMA_G * g + CoefficientsSecurite.GAMMA_Q * q
    
    L = self.donnees.portee
    
    K1 = 1.0
    K2 = 1.0
    moment_elu = L**2 / 8 * (CoefficientsSecurite.GAMMA_G * K1 * g + CoefficientsSecurite.GAMMA_Q * K2 * q) / 1000
    
    moment_resistant = self._calculer_moment_resistant_mixte()
    
    effort_tranchant = charge_elu * L / 2000
    
    resistance_cisaillement = self._calculer_resistance_cisaillement_vertical()
    
    cisaillement_longitudinal = self._verifier_cisaillement_longitudinal(effort_tranchant, L)
    
    fleche = self._calculer_fleche_mixte(g, q, L)
    fleche_admissible = L * 1000 / 350
    
    masse = (poids_total_g + 0.3 * q) / 9.81
    freq = 18 / math.sqrt(max(fleche, 0.1))
    
    verifications = {
        "moment": {
            "ratio": round(moment_elu / moment_resistant, 3),
            "ok": moment_elu <= moment_resistant
        },
        "cisaillement_vertical": {
            "ratio": round(effort_tranchant / resistance_cisaillement, 3),
            "ok": effort_tranchant <= resistance_cisaillement
        },
        "cisaillement_longitudinal": cisaillement_longitudinal,
        "fleche": {
            "ratio": round(fleche / fleche_admissible, 3),
            "ok": fleche <= fleche_admissible
        },
        "vibration": {
            "frequence": round(freq, 2),
            "ok": freq >= 3.0
        }
    }
    
    return {
        "charges": {
            "permanentes": round(g, 1),
            "exploitation": round(q, 1),
            "elu": round(charge_elu, 1)
        },
        "sollicitations": {
            "moment_elu": round(moment_elu, 3),
            "moment_resistant": round(moment_resistant, 3),
            "effort_tranchant": round(effort_tranchant, 2),
            "resistance_cisaillement": round(resistance_cisaillement, 2)
        },
        "deformations": {
            "fleche": round(fleche, 2),
            "fleche_admissible": round(fleche_admissible, 2),
            "frequence_propre": round(freq, 2)
        },
        "verifications": verifications
    }

def analyser_domaine_post_elastique(self) -> Dict[str, Any]:
    """Analyse post-élastique selon Tableau 6 de l'AD150800"""
    
    largeur_appui = self.donnees.largeur_appui_intermediaire
    
    # Interpolation entre 60 et 160mm
    if largeur_appui <= 60:
        key_60 = f"post_elastique_60"
        if key_60 in self.profil:
            data = self.profil[key_60]
        else:
            return {"disponible": False, "message": "Données post-élastiques non disponibles"}
    elif largeur_appui >= 160:
        key_160 = f"post_elastique_160"
        if key_160 in self.profil:
            data = self.profil[key_160]
        else:
            return {"disponible": False, "message": "Données post-élastiques non disponibles"}
    else:
        # Interpolation linéaire
        key_60 = f"post_elastique_60"
        key_160 = f"post_elastique_160"
        if key_60 in self.profil and key_160 in self.profil:
            data_60 = self.profil[key_60]
            data_160 = self.profil[key_160]
            ratio = (largeur_appui - 60) / 100
            MReag = data_60["MReag"] + ratio * (data_160["MReag"] - data_60["MReag"])
            theta_lim = data_60["theta_lim"]  # Constant
            data = {"MReag": MReag, "theta_lim": theta_lim}
        else:
            return {"disponible": False, "message": "Données post-élastiques non disponibles"}
    
    # Calcul de la capacité de rotation
    L = self.donnees.portee
    theta_max = L * 1000 * data["theta_lim"] / (8 * self.dp)
    
    # Moment redistributé
    g = self.h * self.beton["poids_volumique_sec"] / 10 + self.profil["poids"]
    g += self.donnees.charge_permanente
    q = self.donnees.charge_exploitation
    
    moment_elastique = (CoefficientsSecurite.GAMMA_G * g + CoefficientsSecurite.GAMMA_Q * q) * L**2 / 8000
    moment_redistribue = moment_elastique * 0.85  # 15% de redistribution
    
    capacite_rotation_ok = theta_max >= data["theta_lim"]
    moment_redistribue_ok = data["MReag"] >= moment_redistribue
    
    return {
        "disponible": True,
        "moment_reagissant": round(data["MReag"], 3),
        "rotation_limite": data["theta_lim"],
        "rotation_maximale": round(theta_max, 4),
        "moment_elastique": round(moment_elastique, 3),
        "moment_redistribue": round(moment_redistribue, 3),
        "verifications": {
            "rotation": {
                "ok": capacite_rotation_ok,
                "ratio": round(data["theta_lim"] / theta_max, 3) if theta_max > 0 else 999
            },
            "moment": {
                "ok": moment_redistribue_ok,
                "ratio": round(moment_redistribue / data["MReag"], 3) if data["MReag"] > 0 else 999
            }
        },
        "redistribution_possible": capacite_rotation_ok and moment_redistribue_ok
    }

# Additional methods would continue here...