"""
Core structural calculation methods for composite slab calculator
"""

import math
from typing import Dict, Any

def _calculer_moment_resistant_mixte(self) -> float:
    """Calcul du moment résistant selon méthode τ complète"""
    
    fck = self.beton["fck"]
    fcd = fck / CoefficientsSecurite.GAMMA_C
    fyp = self.profil["limite_elasticite"]
    fyp_d = fyp / CoefficientsSecurite.GAMMA_M0
    
    b = 1000
    Ncf = 0.85 * fcd * b * self.hc / 1000
    
    Np = self.profil["aire_section"] * fyp_d / 1000
    
    if Ncf >= Np:
        xpl = Np / (0.85 * fcd * b / 1000)
        mode = "béton"
    else:
        xpl = self.hc
        mode = "acier"
    
    z = self.h - xpl/2 - 30
    
    Nc = min(Ncf, Np)
    Mrd = Nc * z / 1000
    
    if self.donnees.armature_renfort:
        As = self.donnees.armature_renfort * 100
        fsd = self.donnees.limite_elasticite_armature / CoefficientsSecurite.GAMMA_S
        Mrenfort = As * fsd * (self.dp - xpl/2) / 1e6
        Mrd += Mrenfort
    
    return Mrd

def _calculer_resistance_cisaillement_vertical(self) -> float:
    """Calcul selon §1.1.3.3 et formule (19) du CPT"""
    
    k = min(2.0, 1 + math.sqrt(200/self.dp))
    
    Ap = self.profil["aire_section"]
    As_renfort = (self.donnees.armature_renfort * 100) if self.donnees.armature_renfort else 0
    As = Ap + As_renfort
    
    rho1 = As / (self.bw * 5 * self.dp)
    rho1 = min(rho1, 0.02)
    
    CRd_c = 0.18 / CoefficientsSecurite.GAMMA_C
    fck = self.beton["fck"]
    
    Ac = self.bw * 5 * self.dp
    
    vmin = 0.035 * k**(3/2) * fck**(1/2)
    VRd_c1 = CRd_c * k * (100 * rho1 * fck)**(1/3) * Ac / 1000
    VRd_c2 = vmin * Ac / 1000
    
    VRd_c = max(VRd_c1, VRd_c2)
    
    Vb_Rd = self.profil["Vb_Rd"]
    
    return VRd_c + Vb_Rd

def _verifier_cisaillement_longitudinal(self, V_Ed: float, L: float) -> Dict:
    """Vérification selon méthode τ"""
    
    Ls = L * 1000 / 4
    
    tau_Ed = V_Ed * 1000 / (self.bw * 5 * Ls)
    tau_Rd = self.profil["tau_u_Rd"] / CoefficientsSecurite.GAMMA_VS
    
    return {
        "tau_Ed": round(tau_Ed, 3),
        "tau_Rd": round(tau_Rd, 3),
        "ratio": round(tau_Ed / tau_Rd, 3),
        "ok": tau_Ed <= tau_Rd
    }

def _calculer_fleche_mixte(self, g: float, q: float, L: float) -> float:
    """Calcul de flèche avec fissuration"""
    
    Ecm = self.beton["Ecm"]
    Ec_eff = Ecm / 2
    
    n = self.profil["module_elastique"] / Ec_eff
    
    I_mixte = self.profil["moment_inertie"] * 2.5 * 1e-8
    
    charge_quasi_permanente = g + self.donnees.coefficient_psi2 * q
    
    fleche = 5 * charge_quasi_permanente * L**4 / (384 * Ec_eff * I_mixte * 1e6)
    
    return fleche

def calculer_resistance_feu(self) -> Dict[str, Any]:
    """Calcul selon Annexe 4 de l'AD150800"""
    
    rei = self.donnees.resistance_feu
    
    epaisseurs_min = {
        30: 68,
        60: 80,
        90: 100,
        120: 120,
        180: 150,
        240: 175
    }
    
    epaisseur_min = 68
    for rei_ref, ep_ref in sorted(epaisseurs_min.items()):
        if rei <= rei_ref:
            epaisseur_min = ep_ref
            break
    
    enrobages_min = {
        60: 25,
        90: 55,
        120: 65
    }
    
    enrobage_min = 25
    for rei_ref, enr_ref in sorted(enrobages_min.items()):
        if rei <= rei_ref:
            enrobage_min = enr_ref
            break
    
    g = self.h * self.beton["poids_volumique_sec"] / 10 + self.profil["poids"]
    g += self.donnees.charge_permanente
    q_feu = self.donnees.charge_exploitation * self.donnees.coefficient_psi1
    
    charge_feu = g + q_feu
    L = self.donnees.portee
    moment_feu = charge_feu * L**2 / 8000
    
    reduction_factors = {
        60: 0.7,
        90: 0.6,
        120: 0.5,
        180: 0.4,
        240: 0.3
    }
    
    reduction = 0.7
    for rei_ref, red_ref in sorted(reduction_factors.items()):
        if rei <= rei_ref:
            reduction = red_ref
            break
    
    moment_resistant_feu = self.profil["Mt_Rd"] * reduction
    
    verifications = {
        "epaisseur": {
            "requise": epaisseur_min,
            "disponible": self.h,
            "ok": self.h >= epaisseur_min
        },
        "enrobage": {
            "requis": enrobage_min,
            "disponible": self.donnees.enrobage_minimum,
            "ok": self.donnees.enrobage_minimum >= enrobage_min
        },
        "resistance": {
            "moment_feu": round(moment_feu, 3),
            "moment_resistant": round(moment_resistant_feu, 3),
            "ratio": round(moment_feu / moment_resistant_feu, 3),
            "ok": moment_feu <= moment_resistant_feu
        }
    }
    
    return {
        "classe_rei": f"REI {rei}",
        "criteres": {
            "epaisseur_minimale": epaisseur_min,
            "enrobage_minimal": enrobage_min,
            "coefficient_reduction": reduction
        },
        "verifications": verifications
    }

def verifier_appuis(self) -> Dict[str, Any]:
    """Vérification complète des appuis avec interpolation"""
    
    g = self.h * self.beton["poids_volumique_sec"] / 10 + self.profil["poids"]
    g += self.donnees.charge_permanente
    q = self.donnees.charge_exploitation
    
    charge_elu = CoefficientsSecurite.GAMMA_G * g + CoefficientsSecurite.GAMMA_Q * q
    L = self.donnees.portee
    
    reaction_elu = charge_elu * L / 2000
    
    VRd_extremite = self.profil.get("VRd_extremite", 30)
    
    verif_extremite = {
        "reaction": round(reaction_elu, 2),
        "resistance": round(VRd_extremite, 2),
        "ratio": round(reaction_elu / VRd_extremite, 3),
        "ok": reaction_elu <= VRd_extremite
    }
    
    verif_intermediaire = None
    if self.donnees.largeur_appui_intermediaire > 0 and self.donnees.nombre_travees > 1:
        # Interpolation pour appuis intermédiaires
        largeur = self.donnees.largeur_appui_intermediaire
        
        # Rechercher les données d'appuis intermédiaires appropriées
        cle_60 = (self.donnees.type_profil, self.donnees.epaisseur_profil, 60)
        cle_160 = (self.donnees.type_profil, self.donnees.epaisseur_profil, 160)
        
        if cle_60 in ConstantesProfil.APPUI_INTERMEDIAIRE and cle_160 in ConstantesProfil.APPUI_INTERMEDIAIRE:
            data_60 = ConstantesProfil.APPUI_INTERMEDIAIRE[cle_60]
            data_160 = ConstantesProfil.APPUI_INTERMEDIAIRE[cle_160]
            
            # Interpolation linéaire
            if largeur <= 60:
                data_inter = data_60
            elif largeur >= 160:
                data_inter = data_160
            else:
                ratio = (largeur - 60) / 100
                data_inter = {}
                for key in data_60.keys():
                    data_inter[key] = data_60[key] + ratio * (data_160[key] - data_60[key])
            
            # Calcul du moment résistant sur appui intermédiaire
            moment_appui = reaction_elu * data_inter["M0"] / data_inter["Rmax"]
            MR_inter = data_inter["MRmax"] - data_inter["alpha"] * (reaction_elu - data_inter["Rmin"])
            
            verif_intermediaire = {
                "moment": round(moment_appui, 3),
                "moment_resistant": round(MR_inter, 3),
                "ratio": round(moment_appui / MR_inter, 3),
                "ok": moment_appui <= MR_inter,
                "reaction_max": round(data_inter["Rmax"], 2),
                "reaction_min": round(data_inter["Rmin"], 2)
            }
    
    return {
        "appui_extremite": verif_extremite,
        "appui_intermediaire": verif_intermediaire,
        "conforme": verif_extremite["ok"] and (verif_intermediaire is None or verif_intermediaire["ok"])
    }

def calculer_quantitatifs(self) -> Dict[str, Any]:
    """Calcul des quantitatifs matériaux"""
    
    # Surface unitaire
    surface = self.donnees.portee * 1.0  # m² par mètre de largeur
    
    # Béton
    volume_beton = surface * self.h / 1000  # m³/m²
    if self.donnees.epaisseur_chape > 0:
        volume_chape = surface * self.donnees.epaisseur_chape / 1000
    else:
        volume_chape = 0
    
    # Acier de coffrage
    poids_profil = self.profil["poids"]  # kg/m²
    
    # Armatures
    poids_treillis = 0
    if "ST25C" in self.donnees.treillis_general:
        poids_treillis = 2.5  # kg/m²
    elif "ST35C" in self.donnees.treillis_general:
        poids_treillis = 3.5  # kg/m²
    
    poids_armatures = poids_treillis
    if self.donnees.armature_chapeau:
        poids_armatures += self.donnees.armature_chapeau * 0.785 * 10  # kg/m²
    if self.donnees.armature_renfort:
        poids_armatures += self.donnees.armature_renfort * 0.785 * 10  # kg/m²
    
    # Coûts estimatifs (€/unité)
    prix_beton = 120  # €/m³
    prix_chape = 80   # €/m³
    prix_profil = 15  # €/kg
    prix_armatures = 1.5  # €/kg
    
    cout_total = (volume_beton * prix_beton + 
                  volume_chape * prix_chape +
                  poids_profil * prix_profil +
                  poids_armatures * prix_armatures)
    
    return {
        "surface": round(surface, 2),
        "volumes": {
            "beton": round(volume_beton, 3),
            "chape": round(volume_chape, 3),
            "total": round(volume_beton + volume_chape, 3)
        },
        "poids": {
            "profil_acier": round(poids_profil, 2),
            "armatures": round(poids_armatures, 2),
            "total_acier": round(poids_profil + poids_armatures, 2)
        },
        "couts_estimes": {
            "beton": round(volume_beton * prix_beton, 2),
            "chape": round(volume_chape * prix_chape, 2),
            "profil": round(poids_profil * prix_profil, 2),
            "armatures": round(poids_armatures * prix_armatures, 2),
            "total": round(cout_total, 2)
        },
        "unite": "Par m² de dalle"
    }

def _evaluer_conformite_globale(self, resultats: Dict[str, Any]) -> Dict[str, Any]:
    """Évalue la conformité globale de tous les calculs"""
    
    verifications = {}
    non_conformites = []
    
    # Phase construction
    if "phase_construction" in resultats:
        phase_const = resultats["phase_construction"]["verifications"]
        verifications["construction"] = all(v["ok"] for v in phase_const.values())
        if not verifications["construction"]:
            non_conformites.append("Phase de construction")
    
    # Phase mixte
    if "phase_mixte" in resultats:
        phase_mixte = resultats["phase_mixte"]["verifications"]
        verifications["exploitation"] = all(v["ok"] for v in phase_mixte.values())
        if not verifications["exploitation"]:
            non_conformites.append("Phase d'exploitation")
    
    # Résistance au feu
    if "resistance_feu" in resultats:
        feu = resultats["resistance_feu"]["verifications"]
        verifications["feu"] = all(v["ok"] for v in feu.values())
        if not verifications["feu"]:
            non_conformites.append("Résistance au feu")
    
    # Appuis
    if "appuis" in resultats:
        verifications["appuis"] = resultats["appuis"]["conforme"]
        if not verifications["appuis"]:
            non_conformites.append("Vérification des appuis")
    
    # Calculs avancés optionnels
    if "verification_sismique" in resultats:
        verifications["sismique"] = resultats["verification_sismique"]["conforme"]
        if not verifications["sismique"]:
            non_conformites.append("Vérification sismique")
    
    if "verification_fatigue" in resultats:
        verifications["fatigue"] = resultats["verification_fatigue"]["conforme"]
        if not verifications["fatigue"]:
            non_conformites.append("Vérification en fatigue")
    
    if "charges_concentrees" in resultats:
        verifications["charges_concentrees"] = resultats["charges_concentrees"]["conforme"]
        if not verifications["charges_concentrees"]:
            non_conformites.append("Charges concentrées")
    
    if "effets_longue_duree" in resultats:
        verifications["longue_duree"] = resultats["effets_longue_duree"]["verification"]["ok"]
        if not verifications["longue_duree"]:
            non_conformites.append("Effets à long terme")
    
    conforme_global = len(non_conformites) == 0
    
    return {
        "conforme": conforme_global,
        "verifications_detaillees": verifications,
        "non_conformites": non_conformites,
        "nombre_verifications": len(verifications),
        "taux_conformite": round(sum(verifications.values()) / len(verifications) * 100, 1) if verifications else 0
    }