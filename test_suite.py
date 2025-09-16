"""
Comprehensive test suite for COFRAPLUS 60 Composite Slab Calculator
Tests 15 different scenarios to validate frontend and backend functionality
"""

import requests
import json
import time
from typing import Dict, Any, List
from dataclasses import dataclass
from enum import Enum

# Test configuration
API_BASE_URL = "http://localhost:8000"
FRONTEND_URL = "http://localhost:3000"

@dataclass
class TestResult:
    test_name: str
    input_data: Dict[str, Any]
    success: bool
    response_data: Dict[str, Any] = None
    error: str = None
    execution_time: float = 0.0
    compliance: bool = None
    verification_details: Dict[str, Any] = None

class TestSuite:
    def __init__(self):
        self.results: List[TestResult] = []
        
    def run_all_tests(self):
        """Run all 15 test cases"""
        print("🚀 Starting COFRAPLUS 60 Calculator Test Suite")
        print("=" * 60)
        
        test_cases = [
            self.test_case_01_basic_residential,
            self.test_case_02_office_building,
            self.test_case_03_parking_structure,
            self.test_case_04_long_span,
            self.test_case_05_thick_slab,
            self.test_case_06_high_loads,
            self.test_case_07_multi_span,
            self.test_case_08_with_props,
            self.test_case_09_fire_resistance,
            self.test_case_10_post_elastic,
            self.test_case_11_seismic_analysis,
            self.test_case_12_fatigue_analysis,
            self.test_case_13_long_term_effects,
            self.test_case_14_concentrated_loads,
            self.test_case_15_optimization
        ]
        
        for i, test_case in enumerate(test_cases, 1):
            print(f"\n📋 Test Case {i:02d}: {test_case.__name__.replace('test_case_', '').replace('_', ' ').title()}")
            print("-" * 40)
            
            try:
                result = test_case()
                self.results.append(result)
                
                if result.success:
                    print(f"✅ PASS - {result.test_name}")
                    if result.compliance is not None:
                        status = "COMPLIANT" if result.compliance else "NON-COMPLIANT"
                        print(f"   🏗️  Design Status: {status}")
                    print(f"   ⏱️  Execution Time: {result.execution_time:.2f}s")
                else:
                    print(f"❌ FAIL - {result.test_name}")
                    print(f"   💥 Error: {result.error}")
                    
            except Exception as e:
                print(f"❌ EXCEPTION - {test_case.__name__}: {str(e)}")
                self.results.append(TestResult(
                    test_name=test_case.__name__,
                    input_data={},
                    success=False,
                    error=str(e)
                ))
        
        self.print_summary()
        self.save_detailed_results()
    
    def call_api(self, endpoint: str, data: Dict[str, Any]) -> TestResult:
        """Make API call and measure performance"""
        start_time = time.time()
        
        try:
            response = requests.post(
                f"{API_BASE_URL}{endpoint}",
                json=data,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            execution_time = time.time() - start_time
            
            if response.status_code == 200:
                result_data = response.json()
                
                # Extract compliance information
                compliance = None
                verification_details = None
                
                if 'resultats' in result_data and 'conformite' in result_data['resultats']:
                    conformite = result_data['resultats']['conformite']
                    compliance = conformite.get('conforme', None)
                    verification_details = {
                        'taux_conformite': conformite.get('taux_conformite', 0),
                        'non_conformites': conformite.get('non_conformites', []),
                        'nombre_verifications': conformite.get('nombre_verifications', 0)
                    }
                
                return TestResult(
                    test_name="API Call Success",
                    input_data=data,
                    success=True,
                    response_data=result_data,
                    execution_time=execution_time,
                    compliance=compliance,
                    verification_details=verification_details
                )
            else:
                return TestResult(
                    test_name="API Call Failed",
                    input_data=data,
                    success=False,
                    error=f"HTTP {response.status_code}: {response.text}",
                    execution_time=execution_time
                )
                
        except Exception as e:
            execution_time = time.time() - start_time
            return TestResult(
                test_name="API Exception",
                input_data=data,
                success=False,
                error=str(e),
                execution_time=execution_time
            )
    
    # Test Case 01: Basic Residential Building
    def test_case_01_basic_residential(self) -> TestResult:
        """Basic residential slab - should be compliant"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 0.75,
            "portee": 4.0,
            "epaisseur_dalle": 120,
            "charge_permanente": 100,
            "charge_exploitation": 150,
            "type_utilisation": "habitation",
            "nuance_beton": "C25/30",
            "resistance_feu": 60
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Basic Residential Slab"
        
        # Additional validation
        if result.success and result.response_data:
            # Check that all basic phases are calculated
            resultats = result.response_data.get('resultats', {})
            required_phases = ['phase_construction', 'phase_mixte', 'resistance_feu', 'appuis']
            
            for phase in required_phases:
                if phase not in resultats:
                    result.success = False
                    result.error = f"Missing required calculation phase: {phase}"
                    break
        
        return result
    
    # Test Case 02: Office Building
    def test_case_02_office_building(self) -> TestResult:
        """Standard office building with higher loads"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 140,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_utilisation": "bureau",
            "nuance_beton": "C30/37",
            "resistance_feu": 90
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Office Building Slab"
        return result
    
    # Test Case 03: Parking Structure
    def test_case_03_parking_structure(self) -> TestResult:
        """Parking structure with heavy loads"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 5.0,
            "epaisseur_dalle": 160,
            "charge_permanente": 200,
            "charge_exploitation": 400,
            "type_utilisation": "parking",
            "nuance_beton": "C35/45",
            "resistance_feu": 60
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Parking Structure Slab"
        return result
    
    # Test Case 04: Long Span
    def test_case_04_long_span(self) -> TestResult:
        """Maximum span configuration"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 10.0,
            "epaisseur_dalle": 200,
            "charge_permanente": 150,
            "charge_exploitation": 200,
            "type_utilisation": "bureau",
            "nuance_beton": "C40/50",
            "resistance_feu": 120,
            "nombre_etais": 2
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Long Span Configuration"
        return result
    
    # Test Case 05: Thick Slab
    def test_case_05_thick_slab(self) -> TestResult:
        """Maximum thickness slab"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 250,
            "charge_permanente": 300,
            "charge_exploitation": 150,
            "type_utilisation": "industriel",
            "nuance_beton": "C35/45",
            "resistance_feu": 180
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Thick Slab Design"
        return result
    
    # Test Case 06: High Loads
    def test_case_06_high_loads(self) -> TestResult:
        """High load scenario"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 4.0,
            "epaisseur_dalle": 180,
            "charge_permanente": 400,
            "charge_exploitation": 600,
            "type_utilisation": "stockage",
            "nuance_beton": "C40/50",
            "resistance_feu": 120
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "High Load Scenario"
        return result
    
    # Test Case 07: Multi-span
    def test_case_07_multi_span(self) -> TestResult:
        """Multiple span continuous slab"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "nombre_travees": 3,
            "epaisseur_dalle": 150,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_utilisation": "bureau",
            "nuance_beton": "C30/37",
            "sequence_construction": "continue",
            "largeur_appui_intermediaire": 100
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Multi-span Continuous Slab"
        return result
    
    # Test Case 08: With Props
    def test_case_08_with_props(self) -> TestResult:
        """Construction with temporary props"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 0.88,
            "portee": 8.0,
            "nombre_etais": 3,
            "epaisseur_dalle": 140,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_utilisation": "bureau",
            "nuance_beton": "C25/30"
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Construction with Props"
        return result
    
    # Test Case 09: Fire Resistance
    def test_case_09_fire_resistance(self) -> TestResult:
        """High fire resistance requirement"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 200,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_utilisation": "commercial",
            "nuance_beton": "C35/45",
            "resistance_feu": 240,
            "enrobage_minimum": 40
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "High Fire Resistance"
        return result
    
    # Test Case 10: Post-elastic Analysis
    def test_case_10_post_elastic(self) -> TestResult:
        """Post-elastic analysis with moment redistribution"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "nombre_travees": 2,
            "epaisseur_dalle": 150,
            "charge_permanente": 150,
            "charge_exploitation": 300,
            "type_utilisation": "bureau",
            "nuance_beton": "C30/37",
            "analyse_post_elastique": True,
            "largeur_appui_intermediaire": 120
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Post-elastic Analysis"
        
        # Verify post-elastic results are included
        if result.success and result.response_data:
            resultats = result.response_data.get('resultats', {})
            if 'analyse_post_elastique' not in resultats:
                result.success = False
                result.error = "Post-elastic analysis not performed"
        
        return result
    
    # Test Case 11: Seismic Analysis
    def test_case_11_seismic_analysis(self) -> TestResult:
        """Seismic verification"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 160,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_utilisation": "bureau",
            "nuance_beton": "C30/37",
            "calcul_sismique": True,
            "donnees_sismiques": {
                "classe_sismique": "moderee",
                "acceleration_sol": 2.0,
                "coefficient_comportement": 2.0
            }
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Seismic Analysis"
        return result
    
    # Test Case 12: Fatigue Analysis
    def test_case_12_fatigue_analysis(self) -> TestResult:
        """Fatigue verification for cyclic loads"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 140,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_utilisation": "industriel",
            "nuance_beton": "C30/37",
            "calcul_fatigue": True,
            "donnees_fatigue": {
                "nombre_cycles": 2000000,
                "amplitude_charge": 100,
                "coefficient_dynamique": 1.3
            }
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Fatigue Analysis"
        return result
    
    # Test Case 13: Long-term Effects
    def test_case_13_long_term_effects(self) -> TestResult:
        """Long-term creep and shrinkage effects"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 8.0,
            "epaisseur_dalle": 160,
            "charge_permanente": 200,
            "charge_exploitation": 200,
            "type_utilisation": "bureau",
            "nuance_beton": "C25/30",
            "calcul_longue_duree": True,
            "duree_vie": 100,
            "age_chargement": 7,
            "humidite_relative": 60
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Long-term Effects"
        return result
    
    # Test Case 14: Concentrated Loads
    def test_case_14_concentrated_loads(self) -> TestResult:
        """Point loads and punching shear"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 180,
            "charge_permanente": 150,
            "charge_exploitation": 250,
            "type_charge": "mixte",
            "charges_concentrees": [
                {
                    "valeur": 25.0,
                    "position": 2.0,
                    "surface_impact": 0.25
                },
                {
                    "valeur": 30.0,
                    "position": 4.0,
                    "surface_impact": 0.30
                }
            ],
            "type_utilisation": "commercial",
            "nuance_beton": "C35/45"
        }
        
        result = self.call_api("/api/calculer", data)
        result.test_name = "Concentrated Loads"
        return result
    
    # Test Case 15: Optimization
    def test_case_15_optimization(self) -> TestResult:
        """Test optimization endpoint"""
        data = {
            "portee_min": 4.0,
            "portee_max": 8.0,
            "charge_permanente": 150,
            "charge_exploitation": 250
        }
        
        result = self.call_api("/api/optimiser", data)
        result.test_name = "Optimization Analysis"
        
        # Verify optimization results
        if result.success and result.response_data:
            if 'solutions_optimales' not in result.response_data:
                result.success = False
                result.error = "No optimization solutions returned"
        
        return result
    
    def print_summary(self):
        """Print test results summary"""
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for r in self.results if r.success)
        failed = len(self.results) - passed
        
        print(f"Total Tests: {len(self.results)}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"Success Rate: {(passed/len(self.results)*100):.1f}%")
        
        # Compliance statistics
        compliant_tests = [r for r in self.results if r.compliance is not None]
        if compliant_tests:
            compliant = sum(1 for r in compliant_tests if r.compliance)
            print(f"\n🏗️ Design Compliance:")
            print(f"Compliant Designs: {compliant}/{len(compliant_tests)}")
            print(f"Compliance Rate: {(compliant/len(compliant_tests)*100):.1f}%")
        
        # Performance statistics
        successful_tests = [r for r in self.results if r.success and r.execution_time > 0]
        if successful_tests:
            avg_time = sum(r.execution_time for r in successful_tests) / len(successful_tests)
            max_time = max(r.execution_time for r in successful_tests)
            min_time = min(r.execution_time for r in successful_tests)
            print(f"\n⏱️ Performance:")
            print(f"Average Response Time: {avg_time:.2f}s")
            print(f"Fastest Response: {min_time:.2f}s")
            print(f"Slowest Response: {max_time:.2f}s")
        
        # Failed tests details
        failed_tests = [r for r in self.results if not r.success]
        if failed_tests:
            print(f"\n💥 Failed Tests:")
            for test in failed_tests:
                print(f"  - {test.test_name}: {test.error}")
    
    def save_detailed_results(self):
        """Save detailed results to JSON file"""
        results_data = []
        for result in self.results:
            results_data.append({
                'test_name': result.test_name,
                'success': result.success,
                'error': result.error,
                'execution_time': result.execution_time,
                'compliance': result.compliance,
                'verification_details': result.verification_details,
                'input_data': result.input_data,
                # Don't include full response_data to keep file size manageable
                'has_response': result.response_data is not None
            })
        
        with open('/Users/Tangram/floor_composer/Seb/test_results.json', 'w') as f:
            json.dump({
                'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'),
                'summary': {
                    'total_tests': len(self.results),
                    'passed': sum(1 for r in self.results if r.success),
                    'failed': sum(1 for r in self.results if not r.success),
                    'success_rate': sum(1 for r in self.results if r.success) / len(self.results) * 100
                },
                'detailed_results': results_data
            }, f, indent=2)
        
        print(f"\n📄 Detailed results saved to: test_results.json")

if __name__ == "__main__":
    # Check if API is running
    try:
        response = requests.get(f"{API_BASE_URL}/api/health", timeout=5)
        if response.status_code != 200:
            print(f"❌ API not accessible at {API_BASE_URL}")
            exit(1)
        print(f"✅ API health check passed at {API_BASE_URL}")
    except Exception as e:
        print(f"❌ Cannot connect to API at {API_BASE_URL}: {e}")
        print("Make sure the backend server is running on port 8000")
        exit(1)
    
    # Run the test suite
    suite = TestSuite()
    suite.run_all_tests()