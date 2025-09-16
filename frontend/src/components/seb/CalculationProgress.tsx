'use client';

import { useEffect, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';

const calculationSteps = [
  { id: 'profile', name: 'Loading profile data', duration: 200 },
  { id: 'geometry', name: 'Calculating geometry', duration: 300 },
  { id: 'construction', name: 'Construction phase analysis', duration: 500 },
  { id: 'mixed', name: 'Mixed phase verification', duration: 600 },
  { id: 'fire', name: 'Fire resistance check', duration: 400 },
  { id: 'supports', name: 'Support verifications', duration: 300 },
  { id: 'advanced', name: 'Advanced analysis', duration: 400 },
  { id: 'compliance', name: 'Compliance evaluation', duration: 200 }
];

interface CalculationProgressProps {
  onComplete?: () => void;
}

export function CalculationProgress({ onComplete }: CalculationProgressProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (currentStep >= calculationSteps.length) {
      onComplete?.();
      return;
    }

    const step = calculationSteps[currentStep];
    const stepProgress = (currentStep / calculationSteps.length) * 100;
    
    // Animate progress within current step
    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + 2;
        if (newProgress >= stepProgress + (100 / calculationSteps.length)) {
          clearInterval(interval);
          setTimeout(() => setCurrentStep(prev => prev + 1), 100);
          return stepProgress + (100 / calculationSteps.length);
        }
        return newProgress;
      });
    }, step.duration / 50);

    return () => clearInterval(interval);
  }, [currentStep, onComplete]);

  const currentStepData = calculationSteps[currentStep] || calculationSteps[calculationSteps.length - 1];

  return (
    <Card className="bg-slate-50 border-slate-200">
      <CardContent className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-slate-900">Calculating...</h4>
            <span className="text-xs text-slate-500">
              {Math.round(progress)}%
            </span>
          </div>
          
          <Progress value={progress} className="h-2" />
          
          <div className="space-y-2">
            <div className="text-xs text-slate-600 flex items-center gap-2">
              <div className="animate-spin rounded-full h-3 w-3 border border-slate-400 border-t-slate-700"></div>
              {currentStepData.name}
            </div>
            
            <div className="text-xs text-slate-500 space-y-1">
              <p>Step {currentStep + 1} of {calculationSteps.length}</p>
              <div className="grid grid-cols-2 gap-2">
                {calculationSteps.map((step, index) => (
                  <div 
                    key={step.id}
                    className={`flex items-center gap-1 ${
                      index < currentStep 
                        ? 'text-green-600' 
                        : index === currentStep 
                        ? 'text-blue-600' 
                        : 'text-slate-400'
                    }`}
                  >
                    {index < currentStep ? '✓' : index === currentStep ? '◦' : '○'}
                    <span className="truncate">{step.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}