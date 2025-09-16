"""
Seismic analysis methods for composite slab calculator
"""

import math
from typing import Dict, Any

def verifier_seisme(self) -> Dict[str, Any]:
    """Vérification sismique selon §1.4 du CPT 3730_V2"""
    
    if not self.donnees.donnees_sismiques:
        return {"effectue": False, "message": "Données sismiques non fournies"}
    
    donnees_sism = self.donnees.donnees_sismiques
    
    # Calcul de l'effort sismique horizontal
    ag = donnees_sism.acceleration_sol
    S = 1.0  # Sol type A par défaut
    q = donnees_sism.coefficient_comportement
    
    # Masse sismique
    g = self.h * self.beton["poids_volumique_sec"] / 10 + self.profil["poids"]
    g += self.donnees.charge_permanente
    masse_sismique = g + self.donnees.coefficient_psi2 * self.donnees.charge_exploitation
    
    # Force sismique horizontale
    Fb = ag * S * masse_sismique / (q * 9.81)  # kN/m²
    
    # Vérification fonction diaphragme
    # Effort de traction minimal selon §1.4
    if donnees_sism.classe_sismique in [ClasseSismique.FAIBLE, ClasseSismique.MODEREE]:
        traction_min = 15  # kN/ml
    else:
        traction_min = 20  # kN/ml
    
    # Capacité de traction de la dalle
    As_profil = self.profil["aire_section"]  # mm²/m
    fyd = self.profil["limite_elasticite"] / CoefficientsSecurite.GAMMA_M0
    traction_profil = As_profil * fyd / 1000  # kN/m
    
    # Armatures complémentaires si nécessaire
    if self.donnees.armature_chapeau:
        As_comp = self.donnees.armature_chapeau * 100  # mm²/m
        fsd = self.donnees.limite_elasticite_armature / CoefficientsSecurite.GAMMA_S
        traction_armature = As_comp * fsd / 1000  # kN/m
    else:
        traction_armature = 0
    
    traction_totale = traction_profil + traction_armature
    
    # Vérification cisaillement dans le diaphragme
    L = self.donnees.portee
    V_dia = Fb * L / 2  # kN/m
    
    # Résistance au cisaillement du diaphragme
    tau_Rd_c = 0.035 * self.beton["fck"]**(1/2)  # MPa
    V_dia_Rd = tau_Rd_c * self.hc * 1000 / 1000  # kN/m
    
    verifications = {
        "traction_diaphragme": {
            "effort": round(traction_min, 2),
            "resistance": round(traction_totale, 2),
            "ratio": round(traction_min / traction_totale, 3),
            "ok": traction_totale >= traction_min
        },
        "cisaillement_diaphragme": {
            "effort": round(V_dia, 2),
            "resistance": round(V_dia_Rd, 2),
            "ratio": round(V_dia / V_dia_Rd, 3),
            "ok": V_dia <= V_dia_Rd
        }
    }
    
    # Armatures nécessaires si insuffisant
    armatures_supplementaires = None
    if not verifications["traction_diaphragme"]["ok"]:
        As_requis = (traction_min - traction_profil) * 1000 / fsd  # mm²/m
        armatures_supplementaires = {
            "section_requise": round(As_requis / 100, 2),  # cm²/m
            "disposition": "Armatures longitudinales continues"
        }
    
    return {
        "effectue": True,
        "classe_sismique": donnees_sism.classe_sismique.value,
        "acceleration_sol": ag,
        "coefficient_comportement": q,
        "force_sismique": round(Fb, 2),
        "verifications": verifications,
        "armatures_supplementaires": armatures_supplementaires,
        "conforme": all(v["ok"] for v in verifications.values())
    }

def analyser_charges_concentrees(self) -> Dict[str, Any]:
    """Analyse des charges concentrées selon EN 1994-1-1"""
    
    if not self.donnees.charges_concentrees:
        return {"effectue": False, "message": "Pas de charges concentrées"}
    
    resultats_charges = []
    L = self.donnees.portee
    
    for charge in self.donnees.charges_concentrees:
        P = charge.valeur  # kN
        a = charge.position  # m depuis appui gauche
        b = L - a  # m jusqu'appui droit
        
        # Moment maximal sous charge concentrée
        if a <= b:
            M_max = P * a * b / L  # kNm
            x_max = a  # Position du moment max
        else:
            M_max = P * a * b / L
            x_max = a
        
        # Effort tranchant
        V_gauche = P * b / L  # kN
        V_droit = P * a / L  # kN
        
        # Largeur effective selon §9.7.2 EN 1994-1-1
        surface = charge.surface_impact
        largeur_impact = math.sqrt(surface)
        
        # Distribution à 45° jusqu'à mi-hauteur de dalle
        largeur_eff = largeur_impact + self.hc / 1000  # m
        
        # Vérification poinçonnement
        perimetre = 2 * (largeur_impact + self.dp / 1000)  # m
        surface_cisaillement = perimetre * self.dp / 1000  # m²
        
        # Résistance au poinçonnement
        k = min(2.0, 1 + math.sqrt(200 / self.dp))
        vRd_c = 0.18 / CoefficientsSecurite.GAMMA_C * k * (100 * 0.01 * self.beton["fck"])**(1/3)
        VRd_poinc = vRd_c * surface_cisaillement * 1000  # kN
        
        ratio_poinc = P / VRd_poinc
        
        resultats_charges.append({
            "charge": round(P, 2),
            "position": round(a, 2),
            "moment_max": round(M_max, 3),
            "effort_tranchant_gauche": round(V_gauche, 2),
            "effort_tranchant_droit": round(V_droit, 2),
            "largeur_effective": round(largeur_eff, 3),
            "verification_poinconnement": {
                "resistance": round(VRd_poinc, 2),
                "ratio": round(ratio_poinc, 3),
                "ok": ratio_poinc <= 1.0
            }
        })
    
    # Moment total si charges multiples
    moment_total = sum(c["moment_max"] for c in resultats_charges)
    
    return {
        "effectue": True,
        "nombre_charges": len(self.donnees.charges_concentrees),
        "charges": resultats_charges,
        "moment_total": round(moment_total, 3),
        "conforme": all(c["verification_poinconnement"]["ok"] for c in resultats_charges)
    }