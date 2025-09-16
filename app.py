"""
API Calculateur de Dalle Collaborante COFRAPLUS 60 - Version intégrée complète
Version 3.0.0 - Implementation complète selon AD150800 / CPT 3730_V2 / Eurocodes
Copyright (c) 2024 - Tous droits réservés
"""

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, validator
from typing import Optional, Dict, Any, List, Tuple
import math
from enum import Enum
from datetime import datetime
import traceback

# Import all the components from other files
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from main import *

app = FastAPI(title="Calculateur de Dalle Collaborante COFRAPLUS 60 - Version Complète AD150800")

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add all the calculation methods to the CalculateurDalleAD150800Complet class
# This integrates all the methods from the separate files

# Bind the methods from calculator.py
CalculateurDalleAD150800Complet.calculer_complet = calculer_complet
CalculateurDalleAD150800Complet.calculer_phase_construction = calculer_phase_construction
CalculateurDalleAD150800Complet.calculer_phase_mixte = calculer_phase_mixte
CalculateurDalleAD150800Complet.analyser_domaine_post_elastique = analyser_domaine_post_elastique

# Bind methods from seismic_analysis.py  
CalculateurDalleAD150800Complet.verifier_seisme = verifier_seisme
CalculateurDalleAD150800Complet.analyser_charges_concentrees = analyser_charges_concentrees

# Bind methods from fatigue_analysis.py
CalculateurDalleAD150800Complet.verifier_fatigue = verifier_fatigue
CalculateurDalleAD150800Complet.calculer_effets_longue_duree = calculer_effets_longue_duree
CalculateurDalleAD150800Complet.analyser_sequence_construction = analyser_sequence_construction

# Bind methods from structural_calculations.py
CalculateurDalleAD150800Complet._calculer_moment_resistant_mixte = _calculer_moment_resistant_mixte
CalculateurDalleAD150800Complet._calculer_resistance_cisaillement_vertical = _calculer_resistance_cisaillement_vertical
CalculateurDalleAD150800Complet._verifier_cisaillement_longitudinal = _verifier_cisaillement_longitudinal
CalculateurDalleAD150800Complet._calculer_fleche_mixte = _calculer_fleche_mixte
CalculateurDalleAD150800Complet.calculer_resistance_feu = calculer_resistance_feu
CalculateurDalleAD150800Complet.verifier_appuis = verifier_appuis
CalculateurDalleAD150800Complet.calculer_quantitatifs = calculer_quantitatifs
CalculateurDalleAD150800Complet._evaluer_conformite_globale = _evaluer_conformite_globale

# ==================== API ENDPOINTS ====================

@app.post("/api/calculer", response_model=Dict[str, Any])
async def calculer_dalle_complete(donnees: DonneesEntree):
    """Endpoint principal pour le calcul complet de dalle collaborante"""
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_complet()
        
        resultats["metadata"] = {
            "version_api": "3.0.0",
            "timestamp": datetime.now().isoformat(),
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
    """Calcul de la phase de construction uniquement"""
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_phase_construction()
        return {"statut": "succès", "phase": "construction", "resultats": resultats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/phase-mixte")
async def calculer_phase_mixte_seule(donnees: DonneesEntree):
    """Calcul de la phase mixte uniquement"""
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_phase_mixte()
        return {"statut": "succès", "phase": "mixte", "resultats": resultats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/calculer/resistance-feu")
async def calculer_resistance_feu_seule(donnees: DonneesEntree):
    """Calcul de la résistance au feu uniquement"""
    try:
        calculateur = CalculateurDalleAD150800Complet(donnees)
        resultats = calculateur.calculer_resistance_feu()
        return {"statut": "succès", "verification": "resistance_feu", "resultats": resultats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/profils-disponibles")
async def lister_profils_disponibles():
    """Liste tous les profils disponibles avec leurs caractéristiques"""
    profils = []
    for (type_profil, epaisseur), caracteristiques in ConstantesProfil.PROFILES_TRAVEE.items():
        profils.append({
            "type": type_profil.value,
            "epaisseur": epaisseur,
            "moment_resistant": caracteristiques["Mt_Rd"],
            "poids": caracteristiques["poids"],
            "aire_effective": caracteristiques["Ape"]
        })
    
    return {
        "profils": sorted(profils, key=lambda x: (x["type"], x["epaisseur"])),
        "nombre_profils": len(profils)
    }

@app.get("/api/health")
async def health_check():
    """Vérification de l'état de l'API"""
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
            "Charges concentrées"
        ]
    }

@app.exception_handler(Exception)
async def exception_handler(request: Request, exc: Exception):
    """Gestionnaire global d'exceptions"""
    return JSONResponse(
        status_code=500,
        content={
            "statut": "erreur",
            "message": "Erreur interne du serveur",
            "detail": str(exc),
            "timestamp": datetime.now().isoformat()
        }
    )

# ==================== EXEMPLE D'UTILISATION ====================

def exemple_calcul_simple():
    """Exemple de calcul simple pour tester l'API"""
    
    donnees = DonneesEntree(
        type_profil=TypeProfil.STANDARD,
        epaisseur_profil=0.75,
        portee=6.0,
        epaisseur_dalle=140,
        charge_permanente=150,
        charge_exploitation=250,
        nuance_beton=NuanceBeton.C25_30
    )
    
    calculateur = CalculateurDalleAD150800Complet(donnees)
    resultats = calculateur.calculer_complet()
    
    print("=== EXEMPLE DE CALCUL ===")
    print(f"Profil: {donnees.type_profil.value} {donnees.epaisseur_profil}mm")
    print(f"Portée: {donnees.portee}m")
    print(f"Épaisseur dalle: {donnees.epaisseur_dalle}mm")
    print(f"Conformité: {'✅ OUI' if resultats['conformite']['conforme'] else '❌ NON'}")
    
    if not resultats['conformite']['conforme']:
        print("Non-conformités:")
        for nc in resultats['conformite']['non_conformites']:
            print(f"  - {nc}")
    
    return resultats

if __name__ == "__main__":
    # Test de l'API en local
    print("🚀 Lancement du calculateur COFRAPLUS 60")
    
    # Exemple de calcul
    try:
        exemple_calcul_simple()
        print("✅ Test réussi!")
    except Exception as e:
        print(f"❌ Erreur dans le test: {e}")
    
    # Lancement du serveur
    import uvicorn
    uvicorn.run(
        "app:app",
        host="0.0.0.0", 
        port=8000,
        reload=True,
        log_level="info"
    )