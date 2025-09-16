# COFRAPLUS 60 Calculator Test Execution Guide

## Overview
This guide provides instructions for running comprehensive tests on the COFRAPLUS 60 Composite Slab Calculator, validating both frontend functionality and backend calculations according to AD150800 / CPT 3730_V2 / Eurocodes standards.

## Test Suite Components

### 1. Backend API Tests (`test_suite.py`)
- **15 comprehensive test cases** covering all calculation scenarios
- Validates calculation accuracy and API functionality
- Tests basic residential to complex industrial applications
- Includes advanced analysis (seismic, fatigue, post-elastic)

### 2. Frontend Validation (`frontend/src/test/slab-calculator.test.ts`)
- **15 frontend validation tests**
- Form validation and user input handling
- TypeScript type safety validation
- API integration testing

### 3. Comprehensive Test Runner (`run_comprehensive_tests.py`)
- Orchestrates all testing phases
- Performance benchmarking
- Engineering validation against expected results
- Generates HTML test reports

## Prerequisites

### Backend Server
```bash
cd /Users/Tangram/floor_composer/Seb
pip install -r requirements.txt
python app.py
```
**Expected**: Server running on http://localhost:8000

### Frontend Server (Optional for API tests)
```bash
cd /Users/Tangram/floor_composer/frontend
npm install
npm run dev
```
**Expected**: Frontend running on http://localhost:3000

## Test Execution

### Quick Test Run
```bash
cd /Users/Tangram/floor_composer/Seb
python run_comprehensive_tests.py
```

### Individual Test Components

#### 1. Backend Only
```bash
cd /Users/Tangram/floor_composer/Seb
python test_suite.py
```

#### 2. Frontend Only
```bash
cd /Users/Tangram/floor_composer/frontend
npm test -- src/test/slab-calculator.test.ts
```

#### 3. Manual API Testing
```bash
curl -X POST http://localhost:8000/api/calculer \
  -H "Content-Type: application/json" \
  -d '{
    "type_profil": "standard",
    "epaisseur_profil": 1.00,
    "portee": 6.0,
    "epaisseur_dalle": 140,
    "charge_permanente": 150,
    "charge_exploitation": 250,
    "type_utilisation": "bureau",
    "nuance_beton": "C30/37"
  }'
```

## Test Cases Overview

### Basic Scenarios (Tests 1-8)
1. **Basic Residential** - Simple housing application
2. **Office Building** - Standard commercial loads
3. **Parking Structure** - Heavy vehicle loads
4. **Long Span** - Maximum span configuration
5. **Thick Slab** - Heavy-duty industrial
6. **High Loads** - Storage applications
7. **Multi-span** - Continuous construction
8. **With Props** - Temporary supports

### Advanced Analysis (Tests 9-15)
9. **Fire Resistance** - REI 240 requirements
10. **Post-elastic** - Moment redistribution
11. **Seismic Analysis** - Diaphragm function
12. **Fatigue Analysis** - Cyclic loading
13. **Long-term Effects** - Creep and shrinkage
14. **Concentrated Loads** - Point loads and punching
15. **Optimization** - Automatic design optimization

## Expected Results

### Performance Benchmarks
- **Response Time**: < 2 seconds average
- **Success Rate**: > 95% for valid inputs
- **Calculation Accuracy**: Verified against manual calculations

### Compliance Validation
- All compliant designs should pass verification
- Non-compliant designs should be flagged with specific reasons
- Calculation ratios should be within expected ranges

### Engineering Validation Points
- Construction phase moments < resistance capacity
- Mixed phase deflections within L/350 limit
- Fire resistance meets specified REI class
- Support reactions within capacity limits

## Test Results Interpretation

### Success Indicators
- ✅ **All tests pass**: Calculator functioning correctly
- ✅ **High compliance rate**: Design validation working
- ✅ **Fast response times**: Performance acceptable

### Warning Indicators
- ⚠️ **Some tests fail**: Specific functionality issues
- ⚠️ **Low compliance rate**: Overly conservative calculations
- ⚠️ **Slow responses**: Performance optimization needed

### Failure Indicators
- ❌ **Many tests fail**: Major calculation errors
- ❌ **API errors**: Server configuration issues
- ❌ **No responses**: Service unavailable

## Generated Output Files

### Test Results
- `test_results.json` - Detailed test data
- `test_report.html` - Human-readable report
- Console output with real-time progress

### Report Contents
- Test execution summary
- Performance benchmarks
- Compliance statistics
- Failed test details
- Engineering validation results

## Troubleshooting

### Common Issues

#### Backend Not Responding
```bash
# Check if server is running
curl http://localhost:8000/api/health

# Restart backend
cd /Users/Tangram/floor_composer/Seb
python app.py
```

#### Import Errors
```bash
# Install missing dependencies
pip install requests fastapi uvicorn pydantic

# For frontend tests
cd frontend && npm install
```

#### Calculation Errors
- Check input data validation
- Verify profile data loading
- Review Eurocode implementation

#### Performance Issues
- Monitor system resources
- Check database query efficiency
- Profile calculation bottlenecks

### Debug Mode
```bash
# Run with debug output
python -u test_suite.py | tee test_debug.log

# Analyze specific test case
python -c "
from test_suite import TestSuite
suite = TestSuite()
result = suite.test_case_01_basic_residential()
print(result.__dict__)
"
```

## Validation Standards

### AD150800 Compliance
- Profile characteristics according to official tables
- Construction phase verification per §1.1.2
- Mixed phase calculation with τ method
- Fire resistance per Annex 4

### CPT 3730_V2 Compliance  
- Support verification procedures
- Seismic analysis per §1.4
- Quality control requirements

### Eurocode Compliance
- EN 1994-1-1: Composite structure design
- EN 1992-1-1: Concrete structure design
- EN 1993-1-1: Steel structure design

## Continuous Integration

### Automated Testing
```bash
# Add to CI/CD pipeline
./run_comprehensive_tests.py || exit 1
```

### Regression Testing
- Run tests before each release
- Compare results with baseline
- Validate against known good designs

## Contact and Support

For test failures or calculation discrepancies:
1. Review the detailed test output
2. Check against manual calculations
3. Verify input parameter validity
4. Consult AD150800 documentation

**Note**: This test suite validates the calculator's implementation of European standards for composite slab design. All calculations should be verified by qualified structural engineers before use in actual construction projects.