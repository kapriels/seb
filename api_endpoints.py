"""
API endpoints for the composite slab calculator
"""

from fastapi import HTTPException
from datetime import datetime
import traceback

# Add these endpoints to the main FastAPI app

@app.post("/api/calculer", response_model=Dict[str, Any])
async def calculer_dalle_complete(donnees: DonneesEntree):
    """
    Endpoint principal pour le calcul complet de dalle collaborante
    """
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_complet()
        
        # Ajout des métadonnées
        resultats["metadata"] = {
            "version_api": "3.0.0",
            "timestamp": datetime.now().isoformat(),
            "duree_calcul": "< 1s",
            "profil_utilise": f"{donnees.type_profil.value} {donnees.epaisseur_profil}mm",
            "normes_appliquees": ["AD150800", "CPT 3730_V2", "EN 1994-1-1", "EN 1992-1-1"]
        }
        
        return {
            "statut": "succès",
            "donnees_entree": donnees.dict(),
            "resultats": resultats
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Erreur de validation: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de calcul: {str(e)}")

@app.post("/api/calculer/phase-construction")
async def calculer_phase_construction_seule(donnees: DonneesEntree):
    """
    Calcul de la phase de construction uniquement
    """
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_phase_construction()
        
        return {
            "statut": "succès",
            "phase": "construction",
            "resultats": resultats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/phase-mixte")
async def calculer_phase_mixte_seule(donnees: DonneesEntree):
    """
    Calcul de la phase mixte uniquement
    """
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_phase_mixte()
        
        return {
            "statut": "succès",
            "phase": "mixte",
            "resultats": resultats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/resistance-feu")
async def calculer_resistance_feu_seule(donnees: DonneesEntree):
    """
    Calcul de la résistance au feu uniquement
    """
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_resistance_feu()
        
        return {
            "statut": "succès",
            "verification": "resistance_feu",
            "resultats": resultats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/post-elastique")
async def analyser_post_elastique(donnees: DonneesEntree):
    """
    Analyse post-élastique avec redistribution des moments
    """
    if not donnees.analyse_post_elastique:
        donnees.analyse_post_elastique = True
        
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.analyser_domaine_post_elastique()
        
        return {
            "statut": "succès",
            "analyse": "post_elastique",
            "resultats": resultats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/sismique")
async def verifier_sismique(donnees: DonneesEntree):
    """
    Vérification sismique selon §1.4 du CPT 3730_V2
    """
    if not donnees.calcul_sismique:
        raise HTTPException(status_code=400, detail="Calcul sismique non activé")
        
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.verifier_seisme()
        
        return {
            "statut": "succès",
            "verification": "sismique",
            "resultats": resultats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/fatigue")
async def verifier_fatigue(donnees: DonneesEntree):
    """
    Vérification en fatigue
    """
    if not donnees.calcul_fatigue:
        raise HTTPException(status_code=400, detail="Calcul de fatigue non activé")
        
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.verifier_fatigue()
        
        return {
            "statut": "succès",
            "verification": "fatigue",
            "resultats": resultats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/profils-disponibles")
async def lister_profils_disponibles():
    """
    Liste tous les profils disponibles avec leurs caractéristiques
    """
    profils = []
    
    for (type_profil, epaisseur), caracteristiques in ConstantesProfil.PROFILES_TRAVEE.items():
        profils.append({
            "type": type_profil.value,
            "epaisseur": epaisseur,
            "moment_resistant": caracteristiques["Mt_Rd"],
            "poids": caracteristiques["poids"],
            "aire_effective": caracteristiques["Ape"],
            "disponible": True
        })
    
    return {
        "profils": sorted(profils, key=lambda x: (x["type"], x["epaisseur"])),
        "nombre_profils": len(profils)
    }

@app.get("/api/nuances-beton")
async def lister_nuances_beton():
    """
    Liste toutes les nuances de béton disponibles
    """
    nuances = []
    
    for nuance, caracteristiques in ConstantesBeton.BETONS.items():
        nuances.append({
            "designation": nuance.value,
            "fck": caracteristiques["fck"],
            "fctm": caracteristiques["fctm"],
            "module_elastique": caracteristiques["Ecm"],
            "coefficient_fluage": caracteristiques["coefficient_fluage_infini"]
        })
    
    return {
        "nuances": nuances,
        "nombre_nuances": len(nuances)
    }

@app.post("/api/optimiser")
async def optimiser_dalle(criteres: Dict[str, Any]):
    """
    Optimisation automatique de la dalle selon des critères
    """
    try:
        # Critères d'optimisation
        portee_min = criteres.get("portee_min", 3.0)
        portee_max = criteres.get("portee_max", 12.0)
        charge_permanente = criteres.get("charge_permanente", 150)
        charge_exploitation = criteres.get("charge_exploitation", 250)
        
        solutions = []
        
        # Tester différentes configurations
        for type_profil in TypeProfil:
            for epaisseur in [0.75, 0.88, 1.00, 1.25]:
                if (type_profil, epaisseur) in ConstantesProfil.PROFILES_TRAVEE:
                    for epaisseur_dalle in range(120, 201, 20):
                        try:
                            donnees = DonneesEntree(
                                type_profil=type_profil,
                                epaisseur_profil=epaisseur,
                                portee=(portee_min + portee_max) / 2,
                                epaisseur_dalle=epaisseur_dalle,
                                charge_permanente=charge_permanente,
                                charge_exploitation=charge_exploitation
                            )
                            
                            calculateur = CalculateurDalleAD150800Complet(donnees)
                            resultats = calculateur.calculer_complet()
                            
                            if resultats["conformite"]["conforme"]:
                                solutions.append({
                                    "configuration": {
                                        "type_profil": type_profil.value,
                                        "epaisseur_profil": epaisseur,
                                        "epaisseur_dalle": epaisseur_dalle
                                    },
                                    "performance": {
                                        "poids_total": resultats["quantitatifs"]["poids"]["total_acier"],
                                        "cout_estime": resultats["quantitatifs"]["couts_estimes"]["total"],
                                        "portee_max": donnees.portee * 1.2  # Estimation
                                    },
                                    "conforme": True
                                })
                        except:
                            continue
        
        # Trier par coût
        solutions_triees = sorted(solutions, key=lambda x: x["performance"]["cout_estime"])
        
        return {
            "statut": "succès",
            "nombre_solutions": len(solutions_triees),
            "solutions_optimales": solutions_triees[:5],  # Top 5
            "criteres_utilises": criteres
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/health")
async def health_check():
    """
    Vérification de l'état de l'API
    """
    return {
        "statut": "OK",
        "version": "3.0.0",
        "nom": "Calculateur COFRAPLUS 60 - Version Complète AD150800",
        "timestamp": datetime.now().isoformat(),
        "fonctionnalites": [
            "Calcul phase construction",
            "Calcul phase mixte", 
            "Résistance au feu",
            "Analyse post-élastique",
            "Vérification sismique",
            "Calcul en fatigue",
            "Effets long terme",
            "Charges concentrées",
            "Optimisation automatique"
        ]
    }

@app.exception_handler(Exception)
async def exception_handler(request: Request, exc: Exception):
    """
    Gestionnaire global d'exceptions
    """
    return JSONResponse(
        status_code=500,
        content={
            "statut": "erreur",
            "message": "Erreur interne du serveur",
            "detail": str(exc),
            "timestamp": datetime.now().isoformat(),
            "trace": traceback.format_exc() if app.debug else None
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )