'use client';

import { BeamFormData } from '@/app/beam/page';
import { NumberField, OutputField } from './BeamFormFields';

interface DesignCriteriaTabProps {
  formData: BeamFormData;
  setFormData: React.Dispatch<React.SetStateAction<BeamFormData>>;
}

export function DesignCriteriaTab({ formData, setFormData }: DesignCriteriaTabProps) {
  const updateFormData = (updates: Partial<BeamFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  // Calculate admissible deflection
  const getAdmissibleDeflection = () => {
    const maxDeflection = (formData.span * 1000) / formData.deflectionCriteria; // Convert span to mm
    return maxDeflection.toFixed(1);
  };

  return (
    <div className="space-y-6">
      {/* Deflection section */}
      <div className="space-y-4">
        <NumberField
          id="deflectionCriteria"
          label="Deflection criteria = L /"
          value={formData.deflectionCriteria}
          onChange={(value) => updateFormData({ deflectionCriteria: value })}
          min={50}
          max={500}
          step={10}
        />

        <OutputField
          id="maxDeflection"
          label="w_max"
          value={getAdmissibleDeflection()}
          suffix="mm"
        />
      </div>

      {/* Additional design information */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
        <h5 className="text-sm font-medium text-slate-800 mb-2">Design Information</h5>
        <div className="space-y-2 text-sm text-slate-600">
          <p>• Deflection limit: L/{formData.deflectionCriteria}</p>
          <p>• Maximum allowable deflection: {getAdmissibleDeflection()} mm</p>
          <p>• For span L = {formData.span.toFixed(1)} m</p>
        </div>
      </div>
    </div>
  );
}