# Calculateur de Dalle Collaborante COFRAPLUS 60

## Version 3.0.0 - Implémentation complète selon AD150800 / CPT 3730_V2 / Eurocodes

### Description

API complète pour le calcul de dalles collaborantes COFRAPLUS 60 selon les normes françaises et européennes les plus récentes. Cette version implémente l'intégralité des méthodes de calcul définies dans l'Agrément Technique Européen AD150800 et le Cahier des Prescriptions Techniques CPT 3730_V2.

### Fonctionnalités

#### Calculs de base
- ✅ **Phase de construction** : Vérification de la résistance du profil seul sous le poids du béton frais
- ✅ **Phase mixte** : Calcul de la résistance de la dalle composite selon la méthode τ complète
- ✅ **Résistance au feu** : Vérification selon l'Annexe 4 de l'AD150800
- ✅ **Vérification des appuis** : Appuis d'extrémité et intermédiaires avec interpolation

#### Analyses avancées
- ✅ **Analyse post-élastique** : Redistribution des moments selon le Tableau 6
- ✅ **Calcul sismique** : Vérification fonction diaphragme selon §1.4 du CPT
- ✅ **Fatigue** : Analyse selon EN 1994-1-1 §6.8 avec courbes S-N
- ✅ **Effets long terme** : Fluage et retrait selon EN 1992-1-1
- ✅ **Charges concentrées** : Poinçonnement et répartition selon EN 1994-1-1
- ✅ **Séquences de construction** : Impact du phasage de coulage

#### Optimisation et outils
- ✅ **Optimisation automatique** : Recherche de solutions optimales
- ✅ **Quantitatifs matériaux** : Volumes béton, poids acier, coûts estimatifs
- ✅ **Validation complète** : Vérification globale de conformité

### Installation

```bash
# Installer les dépendances
pip install -r requirements.txt

# Lancer le serveur de développement
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Utilisation

#### Démarrage rapide

```python
from main import DonneesEntree, CalculateurDalleAD150800Complet, TypeProfil, NuanceBeton

# Configuration de base
donnees = DonneesEntree(
    type_profil=TypeProfil.STANDARD,
    epaisseur_profil=0.75,
    portee=6.0,
    epaisseur_dalle=140,
    charge_permanente=150,  # daN/m²
    charge_exploitation=250,  # daN/m²
    nuance_beton=NuanceBeton.C25_30
)

# Calcul complet
calculateur = CalculateurDalleAD150800Complet(donnees)
resultats = calculateur.calculer_complet()

print(f"Conformité globale: {resultats['conformite']['conforme']}")
```

#### API REST

```bash
# Calcul complet
curl -X POST "http://localhost:8000/api/calculer" \
  -H "Content-Type: application/json" \
  -d '{
    "type_profil": "standard",
    "epaisseur_profil": 0.75,
    "portee": 6.0,
    "epaisseur_dalle": 140,
    "charge_permanente": 150,
    "charge_exploitation": 250
  }'

# Lister les profils disponibles
curl "http://localhost:8000/api/profils-disponibles"

# Optimisation
curl -X POST "http://localhost:8000/api/optimiser" \
  -H "Content-Type: application/json" \
  -d '{
    "portee_min": 4.0,
    "portee_max": 8.0,
    "charge_permanente": 150,
    "charge_exploitation": 250
  }'
```

### Structure des données

#### Profils disponibles
- **STANDARD** : 0.75mm, 0.88mm, 1.00mm, 1.25mm
- **TYPE_C** : 0.75mm, 0.88mm, 1.00mm, 1.25mm  
- **TYPE_P** : 0.75mm, 0.88mm, 1.00mm

#### Nuances de béton
- C25/30, C30/37, C35/45, C40/50

#### Types d'utilisation
- Bureau, Habitation, Parking, Commercial, Industriel, Stockage

### Normes et références

- **AD150800** : Agrément Technique Européen COFRAPLUS 60
- **CPT 3730_V2** : Cahier des Prescriptions Techniques (Révision 2)
- **EN 1994-1-1** : Eurocode 4 - Calcul des structures mixtes
- **EN 1992-1-1** : Eurocode 2 - Calcul des structures en béton
- **EN 1993-1-1** : Eurocode 3 - Calcul des structures en acier
- **EN 1990** : Eurocodes - Bases de calcul des structures

### Endpoints API

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/calculer` | POST | Calcul complet |
| `/api/calculer/phase-construction` | POST | Phase construction seule |
| `/api/calculer/phase-mixte` | POST | Phase mixte seule |
| `/api/calculer/resistance-feu` | POST | Résistance au feu |
| `/api/calculer/post-elastique` | POST | Analyse post-élastique |
| `/api/calculer/sismique` | POST | Vérification sismique |
| `/api/calculer/fatigue` | POST | Vérification fatigue |
| `/api/profils-disponibles` | GET | Liste des profils |
| `/api/nuances-beton` | GET | Nuances de béton |
| `/api/optimiser` | POST | Optimisation automatique |
| `/api/health` | GET | État de l'API |

### Documentation interactive

Une fois l'API lancée, accédez à :
- **Swagger UI** : http://localhost:8000/docs
- **ReDoc** : http://localhost:8000/redoc

### Exemple d'utilisation avancée

```python
from main import *

# Configuration complète avec options avancées
donnees = DonneesEntree(
    # Géométrie
    type_profil=TypeProfil.STANDARD,
    epaisseur_profil=1.00,
    portee=8.5,
    nombre_travees=2,
    epaisseur_dalle=160,
    
    # Charges
    charge_permanente=200,
    charge_exploitation=400,
    type_charge=TypeCharge.MIXTE,
    charges_concentrees=[
        ChargeConcentree(valeur=10, position=2.0, surface_impact=0.25)
    ],
    
    # Options avancées
    calcul_sismique=True,
    donnees_sismiques=DonneesSismiques(
        classe_sismique=ClasseSismique.MODEREE,
        acceleration_sol=1.5
    ),
    
    calcul_fatigue=True,
    donnees_fatigue=DonneesFatigue(
        nombre_cycles=int(2e6),
        amplitude_charge=150
    ),
    
    analyse_post_elastique=True,
    calcul_longue_duree=True,
    sequence_construction=SequenceConstruction.CONTINUE
)

# Calcul avec toutes les options
calculateur = CalculateurDalleAD150800Complet(donnees)
resultats = calculateur.calculer_complet()

# Affichage des résultats
print("=== RÉSULTATS DE CALCUL ===")
print(f"Conformité globale: {resultats['conformite']['conforme']}")
print(f"Taux de conformité: {resultats['conformite']['taux_conformite']}%")

if not resultats['conformite']['conforme']:
    print("Non-conformités détectées:")
    for nc in resultats['conformite']['non_conformites']:
        print(f"  - {nc}")
```

### Support et développement

- **Version** : 3.0.0
- **Licence** : Tous droits réservés
- **Contact** : [À définir]

### Historique des versions

#### v3.0.0 (Actuelle)
- Implémentation complète AD150800
- Toutes les fonctionnalités avancées
- API REST complète
- Optimisation automatique

#### v2.x
- Versions de développement

#### v1.x  
- Versions initiales