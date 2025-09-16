#!/usr/bin/env python3
"""
Extended COFRAPLUS 60 Calculator Test Suite
Additional 20 realistic test cases for comprehensive validation
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
from dataclasses import dataclass

@dataclass
class TestResult:
    test_name: str
    success: bool
    error: Optional[str]
    execution_time: float
    compliance: Optional[bool]
    verification_details: Optional[Dict[str, Any]]
    input_data: Dict[str, Any]
    has_response: bool
    response_data: Optional[Dict[str, Any]] = None

class ExtendedTestSuite:
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.results: List[TestResult] = []
        
    def call_api(self, endpoint: str, data: Dict[str, Any]) -> TestResult:
        """Make API call and return test result"""
        start_time = time.time()
        try:
            response = requests.post(f"{self.base_url}{endpoint}", json=data, timeout=10)
            execution_time = time.time() - start_time
            
            if response.status_code == 200:
                response_data = response.json()
                
                # Extract compliance info if available
                compliance = None
                verification_details = None
                if 'resultats' in response_data and 'conformite' in response_data['resultats']:
                    conformite = response_data['resultats']['conformite']
                    compliance = conformite.get('conforme', None)
                    verification_details = {
                        'taux_conformite': conformite.get('taux_conformite', 0),
                        'non_conformites': conformite.get('non_conformites', []),
                        'nombre_verifications': conformite.get('nombre_verifications', 0)
                    }
                
                return TestResult(
                    test_name="",
                    success=True,
                    error=None,
                    execution_time=execution_time,
                    compliance=compliance,
                    verification_details=verification_details,
                    input_data=data,
                    has_response=True,
                    response_data=response_data
                )
            else:
                return TestResult(
                    test_name="",
                    success=False,
                    error=f"HTTP {response.status_code}: {response.text}",
                    execution_time=execution_time,
                    compliance=None,
                    verification_details=None,
                    input_data=data,
                    has_response=False
                )
                
        except Exception as e:
            execution_time = time.time() - start_time
            return TestResult(
                test_name="",
                success=False,
                error=str(e),
                execution_time=execution_time,
                compliance=None,
                verification_details=None,
                input_data=data,
                has_response=False
            )

    def run_all_tests(self):
        """Run all 20 extended test cases"""
        test_methods = [
            self.test_case_16_hospital_slab,
            self.test_case_17_school_classroom,
            self.test_case_18_warehouse_heavy_duty,
            self.test_case_19_shopping_mall,
            self.test_case_20_apartment_balcony,
            self.test_case_21_office_tower,
            self.test_case_22_data_center,
            self.test_case_23_laboratory_cleanroom,
            self.test_case_24_hotel_conference,
            self.test_case_25_restaurant_kitchen,
            self.test_case_26_library_archive,
            self.test_case_27_gym_sports_hall,
            self.test_case_28_parking_underground,
            self.test_case_29_manufacturing_plant,
            self.test_case_30_cold_storage,
            self.test_case_31_airport_terminal,
            self.test_case_32_metro_station,
            self.test_case_33_shopping_center_roof,
            self.test_case_34_medical_equipment,
            self.test_case_35_server_room_raised_floor
        ]
        
        print("🚀 Starting Extended COFRAPLUS 60 Test Suite (20 Additional Cases)")
        print("=" * 70)
        
        for i, test_method in enumerate(test_methods, 16):
            print(f"\n📋 Test Case {i:02d}: {test_method.__name__.replace('test_case_', '').replace('_', ' ').title()}")
            print("-" * 50)
            
            result = test_method()
            result.test_name = test_method.__name__.replace('test_case_', '').replace('_', ' ').title()
            self.results.append(result)
            
            if result.success:
                status_icon = "✅ PASS"
                compliance_text = f"🏗️  Design Status: {'COMPLIANT' if result.compliance else 'NON-COMPLIANT'}" if result.compliance is not None else ""
            else:
                status_icon = "❌ FAIL"
                compliance_text = f"❗ Error: {result.error}"
            
            print(f"{status_icon} - {result.test_name}")
            if compliance_text:
                print(f"   {compliance_text}")
            print(f"   ⏱️  Execution Time: {result.execution_time:.2f}s")

    # Test Case 16: Hospital Slab
    def test_case_16_hospital_slab(self) -> TestResult:
        """Hospital floor with medical equipment loads"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.00,
            "portee": 7.0,
            "epaisseur_dalle": 180,
            "charge_permanente": 200,  # Medical equipment
            "charge_exploitation": 300,  # High live loads
            "type_utilisation": "commercial",
            "nuance_beton": "C35/45",
            "resistance_feu": 120,
            "calcul_longue_duree": True
        }
        return self.call_api("/api/calculer", data)

    # Test Case 17: School Classroom
    def test_case_17_school_classroom(self) -> TestResult:
        """Educational building standard classroom"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 0.88,
            "portee": 6.5,
            "epaisseur_dalle": 140,
            "charge_permanente": 120,
            "charge_exploitation": 250,  # Classroom loading
            "type_utilisation": "bureau",
            "nuance_beton": "C30/37",
            "resistance_feu": 90
        }
        return self.call_api("/api/calculer", data)

    # Test Case 18: Warehouse Heavy Duty
    def test_case_18_warehouse_heavy_duty(self) -> TestResult:
        """Industrial warehouse with heavy storage"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 8.0,
            "epaisseur_dalle": 200,
            "charge_permanente": 300,
            "charge_exploitation": 800,  # Heavy storage
            "type_utilisation": "stockage",
            "nuance_beton": "C40/50",
            "resistance_feu": 60,
            "nombre_etais": 1  # Mid-span prop during construction
        }
        return self.call_api("/api/calculer", data)

    # Test Case 19: Shopping Mall
    def test_case_19_shopping_mall(self) -> TestResult:
        """Retail space with crowd loading"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 8.5,
            "epaisseur_dalle": 160,
            "charge_permanente": 150,
            "charge_exploitation": 400,  # Crowd loading
            "type_utilisation": "commercial",
            "nuance_beton": "C30/37",
            "resistance_feu": 120,
            "nombre_etais": 2
        }
        return self.call_api("/api/calculer", data)

    # Test Case 20: Apartment Balcony
    def test_case_20_apartment_balcony(self) -> TestResult:
        """Residential balcony cantilever"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 0.75,
            "portee": 2.5,  # Short cantilever
            "epaisseur_dalle": 120,
            "charge_permanente": 100,
            "charge_exploitation": 150,
            "type_utilisation": "habitation",
            "nuance_beton": "C25/30",
            "resistance_feu": 60
        }
        return self.call_api("/api/calculer", data)

    # Test Case 21: Office Tower
    def test_case_21_office_tower(self) -> TestResult:
        """High-rise office building typical floor"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.00,
            "portee": 9.0,
            "epaisseur_dalle": 170,
            "charge_permanente": 180,
            "charge_exploitation": 250,
            "type_utilisation": "bureau",
            "nuance_beton": "C35/45",
            "resistance_feu": 120,
            "calcul_sismique": True,
            "nombre_etais": 3
        }
        return self.call_api("/api/calculer", data)

    # Test Case 22: Data Center
    def test_case_22_data_center(self) -> TestResult:
        """Data center with server racks and cooling"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 6.0,
            "epaisseur_dalle": 200,
            "charge_permanente": 400,  # Heavy equipment
            "charge_exploitation": 600,  # Server loads
            "type_utilisation": "industriel",
            "nuance_beton": "C40/50",
            "resistance_feu": 90,
            "calcul_longue_duree": True
        }
        return self.call_api("/api/calculer", data)

    # Test Case 23: Laboratory Cleanroom
    def test_case_23_laboratory_cleanroom(self) -> TestResult:
        """Laboratory with specialized equipment"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 5.5,
            "epaisseur_dalle": 160,
            "charge_permanente": 250,
            "charge_exploitation": 350,
            "type_utilisation": "industriel",
            "nuance_beton": "C35/45",
            "resistance_feu": 120,
            "calcul_fatigue": True
        }
        return self.call_api("/api/calculer", data)

    # Test Case 24: Hotel Conference Room
    def test_case_24_hotel_conference(self) -> TestResult:
        """Hotel conference room with variable loading"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 0.88,
            "portee": 7.5,
            "epaisseur_dalle": 150,
            "charge_permanente": 140,
            "charge_exploitation": 300,  # Conference loading
            "type_utilisation": "commercial",
            "nuance_beton": "C30/37",
            "resistance_feu": 90,
            "nombre_etais": 1
        }
        return self.call_api("/api/calculer", data)

    # Test Case 25: Restaurant Kitchen
    def test_case_25_restaurant_kitchen(self) -> TestResult:
        """Commercial kitchen with equipment loads"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.00,
            "portee": 6.0,
            "epaisseur_dalle": 160,
            "charge_permanente": 300,  # Kitchen equipment
            "charge_exploitation": 400,
            "type_utilisation": "commercial",
            "nuance_beton": "C35/45",
            "resistance_feu": 120
        }
        return self.call_api("/api/calculer", data)

    # Test Case 26: Library Archive
    def test_case_26_library_archive(self) -> TestResult:
        """Library with book storage loads"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 8.0,
            "epaisseur_dalle": 180,
            "charge_permanente": 200,
            "charge_exploitation": 600,  # Book storage
            "type_utilisation": "stockage",
            "nuance_beton": "C30/37",
            "resistance_feu": 120,
            "nombre_etais": 2
        }
        return self.call_api("/api/calculer", data)

    # Test Case 27: Gym Sports Hall
    def test_case_27_gym_sports_hall(self) -> TestResult:
        """Sports facility with dynamic loads"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 12.0,  # Long span for sports
            "epaisseur_dalle": 200,
            "charge_permanente": 150,
            "charge_exploitation": 400,
            "type_utilisation": "commercial",
            "nuance_beton": "C35/45",
            "resistance_feu": 60,
            "calcul_fatigue": True,
            "nombre_etais": 3
        }
        return self.call_api("/api/calculer", data)

    # Test Case 28: Underground Parking
    def test_case_28_parking_underground(self) -> TestResult:
        """Underground parking with waterproofing"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 7.5,
            "epaisseur_dalle": 180,
            "charge_permanente": 250,  # Waterproofing + soil
            "charge_exploitation": 250,  # Vehicle loads
            "type_utilisation": "parking",
            "nuance_beton": "C35/45",
            "resistance_feu": 90
        }
        return self.call_api("/api/calculer", data)

    # Test Case 29: Manufacturing Plant
    def test_case_29_manufacturing_plant(self) -> TestResult:
        """Industrial manufacturing with machinery"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 9.0,
            "epaisseur_dalle": 220,
            "charge_permanente": 350,
            "charge_exploitation": 750,  # Heavy machinery
            "type_utilisation": "industriel",
            "nuance_beton": "C40/50",
            "resistance_feu": 60,
            "calcul_fatigue": True,
            "nombre_etais": 2
        }
        return self.call_api("/api/calculer", data)

    # Test Case 30: Cold Storage
    def test_case_30_cold_storage(self) -> TestResult:
        """Cold storage facility with insulation"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 8.0,
            "epaisseur_dalle": 180,
            "charge_permanente": 200,  # Insulation + structure
            "charge_exploitation": 500,  # Stored goods
            "type_utilisation": "stockage",
            "nuance_beton": "C30/37",
            "resistance_feu": 60,
            "calcul_longue_duree": True
        }
        return self.call_api("/api/calculer", data)

    # Test Case 31: Airport Terminal
    def test_case_31_airport_terminal(self) -> TestResult:
        """Airport terminal with large spans"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 15.0,  # Maximum span
            "epaisseur_dalle": 250,
            "charge_permanente": 200,
            "charge_exploitation": 400,  # Crowd loading
            "type_utilisation": "commercial",
            "nuance_beton": "C40/50",
            "resistance_feu": 120,
            "calcul_sismique": True,
            "nombre_etais": 3
        }
        return self.call_api("/api/calculer", data)

    # Test Case 32: Metro Station
    def test_case_32_metro_station(self) -> TestResult:
        """Underground metro station platform"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 10.0,
            "epaisseur_dalle": 200,
            "charge_permanente": 300,  # Platform equipment
            "charge_exploitation": 500,  # Crowd loading
            "type_utilisation": "commercial",
            "nuance_beton": "C40/50",
            "resistance_feu": 120,
            "calcul_sismique": True,
            "nombre_etais": 2
        }
        return self.call_api("/api/calculer", data)

    # Test Case 33: Shopping Center Roof
    def test_case_33_shopping_center_roof(self) -> TestResult:
        """Shopping center roof with MEP loads"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 1.00,
            "portee": 11.0,
            "epaisseur_dalle": 160,
            "charge_permanente": 180,  # MEP equipment
            "charge_exploitation": 150,  # Maintenance access
            "type_utilisation": "commercial",
            "nuance_beton": "C30/37",
            "resistance_feu": 60,
            "nombre_etais": 2
        }
        return self.call_api("/api/calculer", data)

    # Test Case 34: Medical Equipment Room
    def test_case_34_medical_equipment(self) -> TestResult:
        """Medical facility with heavy equipment"""
        data = {
            "type_profil": "type_c",
            "epaisseur_profil": 1.25,
            "portee": 5.0,
            "epaisseur_dalle": 200,
            "charge_permanente": 500,  # MRI, CT scanners
            "charge_exploitation": 200,
            "type_utilisation": "industriel",
            "nuance_beton": "C40/50",
            "resistance_feu": 120,
            "calcul_fatigue": True
        }
        return self.call_api("/api/calculer", data)

    # Test Case 35: Server Room Raised Floor
    def test_case_35_server_room_raised_floor(self) -> TestResult:
        """Server room with raised floor system"""
        data = {
            "type_profil": "standard",
            "epaisseur_profil": 0.88,
            "portee": 4.5,
            "epaisseur_dalle": 140,
            "charge_permanente": 250,  # Raised floor + equipment
            "charge_exploitation": 400,  # Server racks
            "type_utilisation": "industriel",
            "nuance_beton": "C35/45",
            "resistance_feu": 90,
            "calcul_longue_duree": True
        }
        return self.call_api("/api/calculer", data)

    def print_summary(self):
        """Print test results summary"""
        print("\n" + "=" * 70)
        print("📊 EXTENDED TEST RESULTS SUMMARY")
        print("=" * 70)
        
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
        avg_time = sum(r.execution_time for r in self.results) / len(self.results)
        min_time = min(r.execution_time for r in self.results)
        max_time = max(r.execution_time for r in self.results)
        
        print(f"\n⏱️ Performance:")
        print(f"Average Response Time: {avg_time:.2f}s")
        print(f"Fastest Response: {min_time:.2f}s")
        print(f"Slowest Response: {max_time:.2f}s")
        
        # Failed tests details
        if failed > 0:
            print(f"\n❌ Failed Tests:")
            for result in self.results:
                if not result.success:
                    print(f"   • {result.test_name}: {result.error}")
                    
        print(f"\n📄 Extended results will be saved to: extended_test_results.json")

    def save_results(self):
        """Save test results to JSON file"""
        results_data = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "summary": {
                "total_tests": len(self.results),
                "passed": sum(1 for r in self.results if r.success),
                "failed": sum(1 for r in self.results if not r.success),
                "success_rate": (sum(1 for r in self.results if r.success) / len(self.results)) * 100
            },
            "detailed_results": []
        }
        
        for result in self.results:
            results_data["detailed_results"].append({
                "test_name": result.test_name,
                "success": result.success,
                "error": result.error,
                "execution_time": result.execution_time,
                "compliance": result.compliance,
                "verification_details": result.verification_details,
                "input_data": result.input_data,
                "has_response": result.has_response
            })
        
        with open("extended_test_results.json", "w") as f:
            json.dump(results_data, f, indent=2)

def main():
    # Health check
    try:
        response = requests.get("http://localhost:8000/api/health", timeout=5)
        if response.status_code == 200:
            print("✅ API health check passed at http://localhost:8000")
        else:
            print("❌ API health check failed")
            return
    except:
        print("❌ Cannot connect to API at http://localhost:8000")
        print("Please ensure the server is running with: python3 simple_server.py")
        return
    
    # Run extended tests
    suite = ExtendedTestSuite()
    suite.run_all_tests()
    suite.print_summary()
    suite.save_results()

if __name__ == "__main__":
    main()