"""
API Calculateur de Dalle Collaborante COFRAPLUS 60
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

app = FastAPI(title="Calculateur de Dalle Collaborante COFRAPLUS 60 - Version Complète AD150800")

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En production, remplacer par l'origine spécifique
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== ÉNUMÉRATIONS ====================

class TypeProfil(str, Enum):
    STANDARD = "standard"
    TYPE_C = "type_c"
    TYPE_P = "type_p"

class NuanceBeton(str, Enum):
    C25_30 = "C25/30"
    C30_37 = "C30/37"
    C35_45 = "C35/45"
    C40_50 = "C40/50"

class TypeCharge(str, Enum):
    UNIFORME = "uniforme"
    CONCENTREE = "concentree"
    MIXTE = "mixte"

class ClasseSismique(str, Enum):
    NULLE = "nulle"
    TRES_FAIBLE = "tres_faible"
    FAIBLE = "faible"
    MODEREE = "moderee"
    MOYENNE = "moyenne"
    FORTE = "forte"

class TypeUtilisation(str, Enum):
    BUREAU = "bureau"
    HABITATION = "habitation"
    PARKING = "parking"
    COMMERCIAL = "commercial"
    INDUSTRIEL = "industriel"
    STOCKAGE = "stockage"

class SequenceConstruction(str, Enum):
    STANDARD = "standard"  # Coulage par travée
    CONTINUE = "continue"  # Coulage continu
    ALTERNEE = "alternee"  # Travées alternées

# ==================== MODÈLES DE DONNÉES ====================

class ChargeConcentree(BaseModel):
    """Modèle pour charge concentrée"""
    valeur: float = Field(..., gt=0, description="Valeur de la charge en kN")
    position: float = Field(..., ge=0, description="Position depuis l'appui gauche en m")
    surface_impact: float = Field(0.2, gt=0, description="Surface d'impact en m²")

class DonneesSismiques(BaseModel):
    """Données pour calcul sismique"""
    classe_sismique: ClasseSismique = ClasseSismique.FAIBLE
    classe_ductilite: str = Field("DCM", pattern="^(DCL|DCM|DCH)$")
    coefficient_comportement: float = Field(1.5, ge=1.0, le=4.0)
    acceleration_sol: float = Field(1.0, ge=0, description="ag en m/s²")

class DonneesFatigue(BaseModel):
    """Données pour vérification en fatigue"""
    nombre_cycles: int = Field(2e6, ge=1000, description="Nombre de cycles")
    amplitude_charge: float = Field(100, ge=0, description="Amplitude en daN/m²")
    coefficient_dynamique: float = Field(1.2, ge=1.0, le=2.0)

class DonneesEntree(BaseModel):
    """Modèle complet pour les données d'entrée avec toutes les options avancées"""
    
    # Profil métallique
    type_profil: TypeProfil = TypeProfil.STANDARD
    epaisseur_profil: float = Field(0.75, ge=0.75, le=1.25)
    
    # Géométrie
    portee: float = Field(..., gt=0, le=15)
    nombre_travees: int = Field(1, ge=1, le=10)
    nombre_etais: int = Field(0, ge=0, le=3)
    largeur_appui_extremite: float = Field(50, ge=50, le=200)
    largeur_appui_intermediaire: float = Field(60, ge=60, le=200)
    epaisseur_dalle: float = Field(120, ge=100, le=280)
    epaisseur_chape: float = Field(0, ge=0, le=100)
    
    # Charges
    charge_permanente: float = Field(..., ge=0)
    charge_exploitation: float = Field(..., ge=0)
    type_charge: TypeCharge = TypeCharge.UNIFORME
    charges_concentrees: Optional[List[ChargeConcentree]] = None
    
    # Utilisation
    type_utilisation: TypeUtilisation = TypeUtilisation.BUREAU
    
    # Béton
    nuance_beton: NuanceBeton = NuanceBeton.C25_30
    age_chargement: int = Field(28, ge=7, le=90, description="Age du béton au chargement en jours")
    humidite_relative: float = Field(50, ge=40, le=90, description="Humidité relative en %")
    
    # Armatures
    limite_elasticite_armature: float = Field(500, ge=400, le=600)
    treillis_general: str = Field("ST25C", pattern="^ST\\d+C?S?$")
    armature_chapeau: Optional[float] = Field(None, ge=0)
    armature_renfort: Optional[float] = Field(None, ge=0)
    enrobage_minimum: float = Field(25, ge=20, le=50)
    diametre_renforts: float = Field(8, ge=6, le=20)
    espacement_renforts: float = Field(200, ge=100, le=300)
    
    # Critères de calcul
    resistance_feu: int = Field(60, ge=0, le=240)
    coefficient_psi0: float = Field(0.7, ge=0, le=1)
    coefficient_psi1: float = Field(0.5, ge=0, le=1)
    coefficient_psi2: float = Field(0.3, ge=0, le=1)
    
    # Options avancées
    calcul_sismique: bool = False
    donnees_sismiques: Optional[DonneesSismiques] = None
    
    calcul_fatigue: bool = False
    donnees_fatigue: Optional[DonneesFatigue] = None
    
    sequence_construction: SequenceConstruction = SequenceConstruction.STANDARD
    calcul_longue_duree: bool = True
    duree_vie: int = Field(50, ge=1, le=100, description="Durée de vie en années")
    
    analyse_post_elastique: bool = False
    
    @validator('charges_concentrees')
    def valider_charges_concentrees(cls, v, values):
        if v and 'type_charge' in values:
            if values['type_charge'] == TypeCharge.UNIFORME:
                raise ValueError("Charges concentrées définies mais type = uniforme")
        return v
    
    @validator('donnees_sismiques')
    def valider_donnees_sismiques(cls, v, values):
        if values.get('calcul_sismique') and not v:
            raise ValueError("Données sismiques requises si calcul_sismique = True")
        return v

# ==================== CONSTANTES ET TABLES ====================

class ConstantesProfil:
    """Constantes complètes pour le profil Cofraplus 60 selon AD150800"""
    
    # Tableau 2: Caractéristiques en travée
    PROFILES_TRAVEE = {
        (TypeProfil.STANDARD, 0.75): {
            "Mt_Rd": 4.21,
            "poids": 8.53,
            "Ape": 902,  # mm²/m
        },
        (TypeProfil.STANDARD, 0.88): {
            "Mt_Rd": 5.39,
            "poids": 10.01,
            "Ape": 1058,
        },
        (TypeProfil.STANDARD, 1.00): {
            "Mt_Rd": 6.59,
            "poids": 11.39,
            "Ape": 1202,
        },
        (TypeProfil.STANDARD, 1.25): {
            "Mt_Rd": 8.24,
            "poids": 14.23,
            "Ape": 1503,
        },
        (TypeProfil.TYPE_C, 0.75): {
            "Mt_Rd": 4.36,
            "poids": 8.53,
            "Ape": 902,
        },
        (TypeProfil.TYPE_C, 0.88): {
            "Mt_Rd": 5.67,
            "poids": 10.01,
            "Ape": 1058,
        },
        (TypeProfil.TYPE_C, 1.00): {
            "Mt_Rd": 7.03,
            "poids": 11.39,
            "Ape": 1202,
        },
        (TypeProfil.TYPE_C, 1.25): {
            "Mt_Rd": 8.79,
            "poids": 14.23,
            "Ape": 1503,
        },
        (TypeProfil.TYPE_P, 0.75): {
            "Mt_Rd": 4.21,
            "poids": 8.53,
            "Ape": 902,
        },
        (TypeProfil.TYPE_P, 0.88): {
            "Mt_Rd": 5.39,
            "poids": 10.01,
            "Ape": 1058,
        },
        (TypeProfil.TYPE_P, 1.00): {
            "Mt_Rd": 6.59,
            "poids": 11.39,
            "Ape": 1202,
        }
    }
    
    # Tableaux 3 et 4: Appuis intermédiaires
    APPUI_INTERMEDIAIRE = {
        # (type, épaisseur, largeur): {MRmax, Rmax, MRmin, Rmin, M0, alpha}
        (TypeProfil.STANDARD, 0.75, 60): {
            "MRmax": 3.92, "Rmax": 20.72, "MRmin": 2.23, 
            "Rmin": 10.19, "M0": 5.56, "alpha": -0.16
        },
        (TypeProfil.STANDARD, 0.75, 160): {
            "MRmax": 4.80, "Rmax": 32.36, "MRmin": 3.48,
            "Rmin": 12.48, "M0": 5.62, "alpha": -0.07
        },
        (TypeProfil.STANDARD, 0.88, 60): {
            "MRmax": 5.05, "Rmax": 28.14, "MRmin": 3.03,
            "Rmin": 13.14, "M0": 6.82, "alpha": -0.13
        },
        (TypeProfil.STANDARD, 0.88, 160): {
            "MRmax": 5.96, "Rmax": 43.83, "MRmin": 4.71,
            "Rmin": 15.50, "M0": 6.64, "alpha": -0.04
        },
        # Ajouter toutes les valeurs des tableaux 3 et 4...
    }
    
    # Tableau 5: Appui d'extrémité
    APPUI_EXTREMITE = {
        (TypeProfil.STANDARD, 0.75): {"VRd": 22.18},
        (TypeProfil.STANDARD, 0.88): {"VRd": 28.91},
        (TypeProfil.STANDARD, 1.00): {"VRd": 35.84},
        (TypeProfil.STANDARD, 1.25): {"VRd": 44.80},
        (TypeProfil.TYPE_C, 0.75): {"VRd": 23.53},
        (TypeProfil.TYPE_C, 0.88): {"VRd": 32.21},
        (TypeProfil.TYPE_C, 1.00): {"VRd": 41.43},
        (TypeProfil.TYPE_C, 1.25): {"VRd": 51.79},
    }
    
    # Tableau 6: Domaine post-élastique
    POST_ELASTIQUE = {
        # (type, épaisseur, largeur_appui): {MReag(θlim), θlim}
        (TypeProfil.STANDARD, 0.75, 60): {"MReag": 1.43, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 0.75, 160): {"MReag": 1.32, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 0.88, 60): {"MReag": 1.69, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 0.88, 160): {"MReag": 1.56, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 1.00, 60): {"MReag": 2.37, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 1.00, 160): {"MReag": 2.32, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 1.25, 60): {"MReag": 2.99, "theta_lim": 0.15},
        (TypeProfil.STANDARD, 1.25, 160): {"MReag": 2.92, "theta_lim": 0.15},
    }
    
    # Tableau 7: Résistance au cisaillement longitudinal
    CISAILLEMENT_LONGITUDINAL = {
        0.75: 0.1,
        0.88: 0.1,
        1.00: 0.1,
        1.25: 0.1,
    }
    
    # Tableau 8: Cisaillement vertical
    CISAILLEMENT_VERTICAL = {
        0.75: 59.22,
        0.88: 83.90,
        1.00: 108.27,
        1.25: 145.58,
    }
    
    # Propriétés générales
    PROPRIETES = {
        "limite_elasticite": 350,
        "hauteur_profil": 58,
        "largeur_utile": 1035,
        "module_elastique": 210000,
        "coefficient_poisson": 0.3,
        "aire_section": {
            0.75: 902,
            0.88: 1058,
            1.00: 1202,
            1.25: 1503,
        },
        "moment_inertie": {
            0.75: 44.57,
            0.88: 52.29,
            1.00: 59.47,
            1.25: 74.34,
        }
    }
    
    # Coefficients de fatigue (EN 1993-1-9)
    FATIGUE = {
        "categorie_detail": 80,  # MPa
        "exposant_m": 3,
        "limite_fatigue": 37,  # MPa à 5×10^6 cycles
        "limite_coupure": 20,  # MPa à 10^8 cycles
    }

class ConstantesBeton:
    """Constantes pour les bétons selon EN 206 avec fluage"""
    
    BETONS = {
        NuanceBeton.C25_30: {
            "fck": 25,
            "fctm": 2.6,
            "Ecm": 31000,
            "poids_volumique_frais": 25,
            "poids_volumique_sec": 24,
            "coefficient_fluage_infini": 2.5,
        },
        NuanceBeton.C30_37: {
            "fck": 30,
            "fctm": 2.9,
            "Ecm": 33000,
            "poids_volumique_frais": 25,
            "poids_volumique_sec": 24,
            "coefficient_fluage_infini": 2.3,
        },
        NuanceBeton.C35_45: {
            "fck": 35,
            "fctm": 3.2,
            "Ecm": 34000,
            "poids_volumique_frais": 25,
            "poids_volumique_sec": 24,
            "coefficient_fluage_infini": 2.2,
        },
        NuanceBeton.C40_50: {
            "fck": 40,
            "fctm": 3.5,
            "Ecm": 35000,
            "poids_volumique_frais": 25,
            "poids_volumique_sec": 24,
            "coefficient_fluage_infini": 2.0,
        }
    }

class CoefficientsSecurite:
    """Coefficients de sécurité selon Eurocodes et situations"""
    
    # Matériaux - Situations durables
    GAMMA_M0 = 1.0
    GAMMA_M1 = 1.0
    GAMMA_S = 1.15
    GAMMA_C = 1.5
    GAMMA_VS = 1.25
    
    # Matériaux - Situation accidentelle (feu, séisme)
    GAMMA_M0_ACC = 1.0
    GAMMA_S_ACC = 1.0
    GAMMA_C_ACC = 1.2
    
    # Actions - ELU fondamental
    GAMMA_G = 1.35
    GAMMA_G_FAV = 1.0
    GAMMA_Q = 1.5
    
    # Actions - ELU accidentel
    GAMMA_G_ACC = 1.0
    GAMMA_Q_ACC = 1.0
    
    # Fatigue
    GAMMA_MF = 1.15
    GAMMA_FF = 1.0

class CoefficientsFatigue:
    """Coefficients pour calcul en fatigue selon EN 1994-1-1"""
    
    LAMBDA_FACTORS = {
        TypeUtilisation.PARKING: 0.7,
        TypeUtilisation.BUREAU: 0.6,
        TypeUtilisation.HABITATION: 0.4,
        TypeUtilisation.COMMERCIAL: 0.6,
        TypeUtilisation.INDUSTRIEL: 0.8,
        TypeUtilisation.STOCKAGE: 0.9,
    }

# ==================== CALCULATEUR PRINCIPAL ====================

class CalculateurDalleAD150800Complet:
    """Calculateur complet avec toutes les fonctionnalités avancées"""
    
    def __init__(self, donnees: DonneesEntree):
        self.donnees = donnees
        self.beton = ConstantesBeton.BETONS[donnees.nuance_beton]
        self._charger_profil()
        self._calculer_geometrie()
        self.resultats_intermediaires = {}
        
    def _charger_profil(self):
        """Charge les caractéristiques complètes du profil"""
        cle_profil = (self.donnees.type_profil, self.donnees.epaisseur_profil)
        
        if cle_profil not in ConstantesProfil.PROFILES_TRAVEE:
            raise ValueError(f"Profil {self.donnees.type_profil} {self.donnees.epaisseur_profil}mm non disponible")
        
        self.profil = {
            **ConstantesProfil.PROFILES_TRAVEE[cle_profil],
            "limite_elasticite": ConstantesProfil.PROPRIETES["limite_elasticite"],
            "hauteur": ConstantesProfil.PROPRIETES["hauteur_profil"],
            "largeur_utile": ConstantesProfil.PROPRIETES["largeur_utile"],
            "aire_section": ConstantesProfil.PROPRIETES["aire_section"][self.donnees.epaisseur_profil],
            "moment_inertie": ConstantesProfil.PROPRIETES["moment_inertie"][self.donnees.epaisseur_profil],
            "module_elastique": ConstantesProfil.PROPRIETES["module_elastique"],
            "coefficient_poisson": ConstantesProfil.PROPRIETES["coefficient_poisson"],
        }
        
        if cle_profil in ConstantesProfil.APPUI_EXTREMITE:
            self.profil["VRd_extremite"] = ConstantesProfil.APPUI_EXTREMITE[cle_profil]["VRd"]
        
        self.profil["tau_u_Rd"] = ConstantesProfil.CISAILLEMENT_LONGITUDINAL.get(
            self.donnees.epaisseur_profil, 0.1
        )
        self.profil["Vb_Rd"] = ConstantesProfil.CISAILLEMENT_VERTICAL.get(
            self.donnees.epaisseur_profil, 59.22
        )
        
        # Charger les données post-élastiques si disponibles
        for largeur in [60, 160]:
            cle_post = (self.donnees.type_profil, self.donnees.epaisseur_profil, largeur)
            if cle_post in ConstantesProfil.POST_ELASTIQUE:
                self.profil[f"post_elastique_{largeur}"] = ConstantesProfil.POST_ELASTIQUE[cle_post]
    
    def _calculer_geometrie(self):
        """Calcule les dimensions géométriques de la dalle"""
        self.h = self.donnees.epaisseur_dalle
        self.hc = self.h - self.profil["hauteur"]
        self.dp = self.h - self.donnees.enrobage_minimum
        self.bw = self.profil["largeur_utile"] / 5