'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { SlabInputForm } from '@/components/seb/SlabInputForm';
import { SlabResults } from '@/components/seb/SlabResults';
import { SlabVisualization } from '@/components/seb/SlabVisualization';
import { CalculationProgress } from '@/components/seb/CalculationProgress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import { useSlabStore } from '@/lib/slab-store';

export default function SlabCalculatorPage() {
  const { 
    inputData, 
    results, 
    isCalculating, 
    error, 
    setInputData, 
    calculateSlab,
    clearResults 
  } = useSlabStore();

  const [showVisualization, setShowVisualization] = useState(false);

  // Note: Auto-calculation removed to prevent constant blinking
  // Calculations now only trigger when "Calculate Slab" button is pressed

  const handleCalculate = () => {
    if (inputData) {
      calculateSlab(inputData);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      <Header />
      
      {/* Mobile Controls - Only visible on small screens */}
      <div className="lg:hidden bg-white border-b border-slate-200">
        <div className="p-4 space-y-4 overflow-y-auto max-h-80">
          <div className="text-center">
            <h2 className="text-lg font-semibold text-slate-900">Composite Slab Calculator</h2>
            <p className="text-sm text-slate-600">COFRAPLUS 60 - AD150800</p>
          </div>
          <SlabInputForm 
            onDataChange={setInputData} 
            onCalculate={handleCalculate}
            isCalculating={isCalculating}
          />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Controls Panel */}
        <div className="w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col max-lg:hidden">
          <div className="p-4 lg:p-6 space-y-4 lg:space-y-6 overflow-y-auto">
            {/* Header */}
            <div className="text-center border-b border-slate-200 pb-4">
              <h2 className="text-xl font-semibold text-slate-900">Composite Slab Calculator</h2>
              <p className="text-sm text-slate-600 mt-1">COFRAPLUS 60 - AD150800</p>
              <p className="text-xs text-slate-500 mt-1">Version 3.0.0</p>
              
              {/* Verification Warning */}
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2 text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="font-medium text-xs">EDUCATIONAL USE ONLY</span>
                </div>
                <p className="text-xs text-amber-700 mt-1">
                  Profile resistance values require verification against official ArcelorMittal documentation before real-world use.
                </p>
              </div>
            </div>

            {/* Input Form */}
            <SlabInputForm 
              onDataChange={setInputData} 
              onCalculate={handleCalculate}
              isCalculating={isCalculating}
            />

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-4 border-t border-slate-200">
              <Button 
                onClick={handleCalculate}
                disabled={isCalculating || !inputData?.portee}
                className="w-full"
                size="sm"
              >
                {isCalculating ? 'Calculating...' : 'Calculate Slab'}
              </Button>
              
              <Button 
                onClick={() => setShowVisualization(!showVisualization)}
                variant="outline"
                size="sm"
                className="w-full"
                disabled={!results}
              >
                {showVisualization ? 'Hide' : 'Show'} Visualization
              </Button>

              {results && (
                <Button 
                  onClick={clearResults}
                  variant="ghost"
                  size="sm"
                  className="w-full text-slate-600"
                >
                  Clear Results
                </Button>
              )}
            </div>

            {/* Calculation Progress */}
            {isCalculating && (
              <div className="pt-4 border-t border-slate-200">
                <CalculationProgress />
              </div>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Error Display */}
          {error && (
            <div className="p-4">
              <Alert className="border-red-200 bg-red-50">
                <AlertDescription className="text-red-700">
                  <strong>Calculation Error:</strong> {error}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* Loading State */}
          {isCalculating && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mx-auto"></div>
                <p className="text-slate-600">Calculating composite slab...</p>
                <p className="text-sm text-slate-500">Analyzing phases, verifications & compliance</p>
              </div>
            </div>
          )}

          {/* Results Display */}
          {!isCalculating && results && (
            <div className="flex-1 overflow-y-auto">
              <div className="p-6">
                <SlabResults results={results} />
              </div>
            </div>
          )}

          {/* Visualization Panel */}
          {showVisualization && results && (
            <div className="border-t border-slate-200 bg-white">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Cross-Section View</h3>
                <SlabVisualization results={results} inputData={inputData} />
              </div>
            </div>
          )}

          {/* Default State - No Results */}
          {!isCalculating && !results && !error && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4 max-w-md">
                <div className="text-slate-400 text-6xl">🏗️</div>
                <h3 className="text-lg font-semibold text-slate-900">Composite Slab Calculator</h3>
                <p className="text-slate-600">
                  Enter slab parameters in the left panel to begin calculations according to 
                  AD150800 and CPT 3730_V2 standards.
                </p>
                <div className="text-sm text-slate-500 space-y-1">
                  <p>• Construction phase analysis</p>
                  <p>• Mixed phase verification</p>
                  <p>• Fire resistance calculation</p>
                  <p>• Advanced analysis options</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Footer */}
      <footer className="bg-slate-100 border-t border-slate-200 px-6 py-3">
        <p className="text-sm text-slate-600 text-center">
          Composite Slab Calculator - COFRAPLUS 60 according to AD150800 / CPT 3730_V2 / Eurocodes
        </p>
      </footer>
    </div>
  );
}