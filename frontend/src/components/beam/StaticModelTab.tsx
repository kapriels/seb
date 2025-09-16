'use client';

import { BeamFormData } from '@/app/beam/page';
import { 
  NumberField, 
  OptionField, 
  DynamicArray, 
  FormButton 
} from './BeamFormFields';

interface StaticModelTabProps {
  formData: BeamFormData;
  setFormData: React.Dispatch<React.SetStateAction<BeamFormData>>;
}

// Mock data for options
const EN1990_LOAD_CASES_OPTIONS = [
  'Permanent loads',
  'Imposed loads category A Residential areas',
  'Imposed loads category B Offices',
  'Imposed loads category C Areas where people may gather',
  'Imposed loads category D Shopping areas',
  'Wind loads',
  'Snow loads',
  'Temperature loads',
  'Earthquake loads'
];

export function StaticModelTab({ formData, setFormData }: StaticModelTabProps) {
  const updateFormData = (updates: Partial<BeamFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const handleAutoFillPsi = () => {
    // Mock auto-fill functionality for psi values
    const updatedLoadCases = formData.loadCases.map(loadCase => {
      if (loadCase.category === 'Imposed loads category A Residential areas') {
        return { ...loadCase, psi_0: 0.7, psi_1: 0.5, psi_2: 0.3 };
      } else if (loadCase.category === 'Imposed loads category B Offices') {
        return { ...loadCase, psi_0: 0.7, psi_1: 0.5, psi_2: 0.3 };
      } else if (loadCase.category === 'Permanent loads') {
        return { ...loadCase, psi_0: 1.0, psi_1: 1.0, psi_2: 1.0 };
      }
      return loadCase;
    });
    updateFormData({ loadCases: updatedLoadCases });
  };

  const handleAutoFillGammaPsi = () => {
    // Mock auto-fill functionality for gamma and psi coefficients
    const updatedCombinations = formData.loadCombinations.map(combo => {
      if (combo.name === 'ULS') {
        return { ...combo, G: 1.35, Q1: 1.50 };
      } else if (combo.name === 'SLS_char') {
        return { ...combo, G: 1.00, Q1: 1.00 };
      } else if (combo.name === 'SLS_frequent') {
        return { ...combo, G: 1.00, Q1: 0.7 };
      } else if (combo.name === 'SLS_qp') {
        return { ...combo, G: 1.00, Q1: 0.3 };
      }
      return combo;
    });
    updateFormData({ 
      loadCombinations: updatedCombinations,
      gammaG: 1.35,
      gammaQ: 1.50
    });
  };

  const getLoadCaseOptions = () => {
    return formData.loadCases.map(lc => lc.name);
  };

  return (
    <div className="space-y-6">
      {/* Static model section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
          Static model
        </h4>
        
        <NumberField
          id="span"
          label="Span L"
          value={formData.span}
          onChange={(value) => updateFormData({ span: value })}
          suffix="m"
          min={0}
        />

        <OptionField
          id="leftSupport"
          label="Left support"
          value={formData.leftSupport}
          onChange={(value) => updateFormData({ leftSupport: value })}
          options={['Fixed', 'Hinged', 'Roll']}
        />

        <OptionField
          id="rightSupport"
          label="Right support"
          value={formData.rightSupport}
          onChange={(value) => updateFormData({ rightSupport: value })}
          options={['Fixed', 'Hinged', 'Roll']}
        />
      </div>

      {/* Load cases section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
          Load cases
        </h4>

        <DynamicArray
          id="loadCases"
          items={formData.loadCases}
          onChange={(items) => updateFormData({ loadCases: items })}
          createNew={() => ({ name: 'Q2', category: 'Permanent loads', psi_0: 1, psi_1: 1, psi_2: 1 })}
          renderItem={(item, index, updateItem) => (
            <div className="grid grid-cols-1 gap-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => updateItem(index, { ...item, name: e.target.value })}
                  placeholder="Name"
                  className="px-2 py-1 border border-slate-200 rounded text-sm"
                />
                <select
                  value={item.category}
                  onChange={(e) => updateItem(index, { ...item, category: e.target.value })}
                  className="px-2 py-1 border border-slate-200 rounded text-sm"
                >
                  {EN1990_LOAD_CASES_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ψ0</label>
                  <input
                    type="number"
                    step="0.1"
                    value={item.psi_0}
                    onChange={(e) => updateItem(index, { ...item, psi_0: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ψ1</label>
                  <input
                    type="number"
                    step="0.1"
                    value={item.psi_1}
                    onChange={(e) => updateItem(index, { ...item, psi_1: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ψ2</label>
                  <input
                    type="number"
                    step="0.1"
                    value={item.psi_2}
                    onChange={(e) => updateItem(index, { ...item, psi_2: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        />

        <FormButton
          label="auto-fill ψ values"
          onClick={handleAutoFillPsi}
          variant="secondary"
        />
      </div>

      {/* Surfacic loads section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
          Surfacic loads
        </h4>

        <NumberField
          id="surfaceLoadsWidth"
          label="Width of application"
          value={formData.surfaceLoadsWidth}
          onChange={(value) => updateFormData({ surfaceLoadsWidth: value })}
          suffix="m"
          min={0}
        />

        <DynamicArray
          id="surfaceLoads"
          items={formData.surfaceLoads}
          onChange={(items) => updateFormData({ surfaceLoads: items })}
          createNew={() => ({ loadCase: formData.loadCases[0]?.name || 'G', load: 0 })}
          renderItem={(item, index, updateItem) => (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Load case</label>
                <select
                  value={item.loadCase}
                  onChange={(e) => updateItem(index, { ...item, loadCase: e.target.value })}
                  className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                >
                  {getLoadCaseOptions().map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Load (kN/m²)</label>
                <input
                  type="number"
                  step="0.1"
                  value={item.load}
                  onChange={(e) => updateItem(index, { ...item, load: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                />
              </div>
            </div>
          )}
        />
      </div>

      {/* Point loads section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
          Point loads
        </h4>

        <DynamicArray
          id="pointLoads"
          items={formData.pointLoads}
          onChange={(items) => updateFormData({ pointLoads: items })}
          createNew={() => ({ loadCase: formData.loadCases[0]?.name || 'G', x: 0, Fx: 0, Fy: 0 })}
          canDelete={true}
          renderItem={(item, index, updateItem) => (
            <div className="grid grid-cols-1 gap-2">
              <select
                value={item.loadCase}
                onChange={(e) => updateItem(index, { ...item, loadCase: e.target.value })}
                className="px-2 py-1 border border-slate-200 rounded text-sm"
              >
                {getLoadCaseOptions().map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">x (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={item.x}
                    onChange={(e) => updateItem(index, { ...item, x: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Fx (kN)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={item.Fx}
                    onChange={(e) => updateItem(index, { ...item, Fx: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Fy (kN)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={item.Fy}
                    onChange={(e) => updateItem(index, { ...item, Fy: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        />
      </div>

      {/* Load combinations section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
          Load combinations
        </h4>

        <div className="grid grid-cols-2 gap-2">
          <NumberField
            id="gammaG"
            label="γG"
            value={formData.gammaG}
            onChange={(value) => updateFormData({ gammaG: value })}
            step={0.01}
          />

          <NumberField
            id="gammaQ"
            label="γQ"
            value={formData.gammaQ}
            onChange={(value) => updateFormData({ gammaQ: value })}
            step={0.01}
          />
        </div>

        <DynamicArray
          id="loadCombinations"
          items={formData.loadCombinations}
          onChange={(items) => updateFormData({ loadCombinations: items })}
          createNew={() => ({ name: 'New', G: 1.0, Q1: 1.0 })}
          renderItem={(item, index, updateItem) => (
            <div className="grid grid-cols-1 gap-2">
              <input
                type="text"
                value={item.name}
                onChange={(e) => updateItem(index, { ...item, name: e.target.value })}
                placeholder="Combination name"
                className="px-2 py-1 border border-slate-200 rounded text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">G</label>
                  <input
                    type="number"
                    step="0.01"
                    value={item.G}
                    onChange={(e) => updateItem(index, { ...item, G: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Q1</label>
                  <input
                    type="number"
                    step="0.01"
                    value={item.Q1}
                    onChange={(e) => updateItem(index, { ...item, Q1: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        />

        <FormButton
          label="auto-fill coefficient values"
          onClick={handleAutoFillGammaPsi}
          variant="secondary"
        />
      </div>
    </div>
  );
}