'use client';

import { useState, useRef, useEffect } from 'react';
import { BeamFormData } from '@/app/beam/page';
import { 
  NumberField, 
  OptionField, 
  BooleanField,
  DynamicArray,
  FormButton,
  OutputField,
  AutocompleteField 
} from './BeamFormFields';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Loader2 } from 'lucide-react';
import { BeamD3Visualizer, BeamSectionData } from '@/lib/beam-d3-visualizations';
import { beamApiClient, handleApiError, BeamAnalysisResponse } from '@/lib/beam-api-client';

interface CrossSectionTabProps {
  formData: BeamFormData;
  setFormData: React.Dispatch<React.SetStateAction<BeamFormData>>;
}

// Mock data for options
const PROFILE_TYPES = ['IPE100', 'IPE120', 'IPE140', 'IPE160', 'IPE180', 'IPE200', 'IPE220', 'IPE240', 'IPE270', 'IPE300', 'IPE330', 'IPE360', 'IPE400', 'IPE450', 'IPE500', 'IPE550', 'IPE600'];
const TIMBER_GRADES = ['C14', 'C16', 'C18', 'C20', 'C22', 'C24', 'C27', 'C30', 'C35', 'C40', 'GL24h', 'GL28h', 'GL32h'];

const CONCRETE_GRADES = [
  'C12_15', 'C16_20', 'C20_25', 'C25_30', 'C30_37', 'C35_45', 
  'C40_50', 'C45_55', 'C50_60', 'C55_67', 'C60_75', 'C70_85', 
  'C80_95', 'C90_105'
];

const REBAR_GRADES = ['B500A', 'B500B', 'B500C'];

export function CrossSectionTab({ formData, setFormData }: CrossSectionTabProps) {
  const [analysisData, setAnalysisData] = useState<BeamAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const visualizerRef = useRef<BeamD3Visualizer | null>(null);

  const updateFormData = (updates: Partial<BeamFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  // Initialize D3 visualizer
  useEffect(() => {
    if (containerRef.current && !visualizerRef.current) {
      visualizerRef.current = new BeamD3Visualizer(containerRef.current, {
        margin: { top: 20, right: 20, bottom: 30, left: 30 },
        minZoom: 0.5,
        maxZoom: 3,
        transitionDuration: 300
      });
      visualizerRef.current.initialize();
    }

    return () => {
      visualizerRef.current = null;
    };
  }, []);

  // Auto-run analysis when form data changes
  useEffect(() => {
    const runAnalysis = async () => {
      if (!formData) return;

      setLoading(true);
      setError(null);

      try {
        const result = await beamApiClient.analyzeBeam(formData);
        setAnalysisData(result);
        setError(null);
      } catch (error) {
        setAnalysisData(null);
        setError(handleApiError(error as Error));
      } finally {
        setLoading(false);
      }
    };

    const debounceTimeout = setTimeout(runAnalysis, 500);
    return () => clearTimeout(debounceTimeout);
  }, [formData]);

  // Update visualization when analysis data changes
  useEffect(() => {
    if (!visualizerRef.current || !analysisData || analysisData.analysis_status !== 'success') return;

    const sectionData: BeamSectionData = analysisData.section_properties;
    visualizerRef.current.drawCrossSection(sectionData);
  }, [analysisData]);

  const handleOptimizeSteel = () => {
    // Mock optimization - just change to a larger profile
    const currentIndex = PROFILE_TYPES.indexOf(formData.profileName);
    const newIndex = Math.min(currentIndex + 2, PROFILE_TYPES.length - 1);
    updateFormData({ profileName: PROFILE_TYPES[newIndex] });
  };

  const handleOptimizeConcrete = () => {
    // Mock optimization - increase dimensions
    updateFormData({ 
      bUser: Math.min(formData.bUser + 5, 50),
      hUser: Math.min(formData.hUser + 10, 80)
    });
  };

  // Calculate mock section weight
  const getSectionWeight = () => {
    if (formData.material === 'structural steel') {
      const profileNum = parseInt(formData.profileName.replace('IPE', '')) || 100;
      return (profileNum * 0.1).toFixed(1);
    } else if (formData.material === 'reinforced concrete') {
      const weight = (formData.bUser * formData.hUser * 25 / 1000).toFixed(1);
      return weight;
    } else if (formData.material === 'timber') {
      const weight = (formData.bUserTimber * formData.hUserTimber * 4.5 / 100).toFixed(1);
      return weight;
    }
    return '0';
  };

  return (
    <div className="space-y-6">
      {/* Material category section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
          Material category
        </h4>
        
        <OptionField
          id="material"
          label="Select"
          value={formData.material}
          onChange={(value) => updateFormData({ material: value })}
          options={['structural steel', 'reinforced concrete', 'timber']}
          variant="radio-inline"
        />
      </div>


      {/* Steel section */}
      {formData.material === 'structural steel' && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
            Cross-section
          </h4>

          <FormButton
            label="Optimize"
            onClick={handleOptimizeSteel}
            variant="optimization"
          />

          <NumberField
            id="hSup"
            label="height constraint for optimization"
            value={formData.hSup}
            onChange={(value) => updateFormData({ hSup: value })}
            suffix="cm"
          />

          <BooleanField
            id="useHSup"
            label="Apply for optimization"
            value={formData.useHSup}
            onChange={(value) => updateFormData({ useHSup: value })}
          />

          <OptionField
            id="profileType"
            label="Profile family"
            value={formData.profileType}
            onChange={(value) => updateFormData({ profileType: value })}
            options={['IPE', 'HEA', 'HEB']}
            variant="radio-inline"
          />

          <AutocompleteField
            id="profileName"
            label="Profile"
            value={formData.profileName}
            onChange={(value) => updateFormData({ profileName: value })}
            options={PROFILE_TYPES}
          />

          <OptionField
            id="steelGrade"
            label="Steel grade"
            value={formData.steelGrade}
            onChange={(value) => updateFormData({ steelGrade: value })}
            options={['S235', 'S275', 'S355']}
          />

          <OptionField
            id="carbonEmissionFactorSteel"
            label="Carbon emission factor"
            value={formData.carbonEmissionFactorSteel}
            onChange={(value) => updateFormData({ carbonEmissionFactorSteel: value })}
            options={['0.1', '0.2', '0.3']}
            suffix="TeqC02"
          />

          <BooleanField
            id="inclWeight"
            label="Include self-weight"
            value={formData.inclWeight}
            onChange={(value) => updateFormData({ inclWeight: value })}
          />

          <OutputField
            id="sectionWeight"
            label="Section mass"
            value={getSectionWeight()}
            suffix="kg/m"
          />
        </div>
      )}

      {/* Reinforced concrete section */}
      {formData.material === 'reinforced concrete' && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
            RC Cross-section
          </h4>

          <FormButton
            label="Optimize"
            onClick={handleOptimizeConcrete}
            variant="optimization"
          />

          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id="bUser"
              label="width : b"
              value={formData.bUser}
              onChange={(value) => updateFormData({ bUser: value })}
              suffix="cm"
            />
            <BooleanField
              id="optimizeB"
              label="optimize"
              value={formData.optimizeB}
              onChange={(value) => updateFormData({ optimizeB: value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id="hUser"
              label="height : h"
              value={formData.hUser}
              onChange={(value) => updateFormData({ hUser: value })}
              suffix="cm"
            />
            <BooleanField
              id="optimizeH"
              label=""
              value={formData.optimizeH}
              onChange={(value) => updateFormData({ optimizeH: value })}
            />
          </div>

          <OptionField
            id="concreteGrade"
            label="concrete grade :"
            value={formData.concreteGrade}
            onChange={(value) => updateFormData({ concreteGrade: value })}
            options={CONCRETE_GRADES}
          />

          <OptionField
            id="steelGradeRc"
            label="reinforcement steel :"
            value={formData.steelGradeRc}
            onChange={(value) => updateFormData({ steelGradeRc: value })}
            options={REBAR_GRADES}
          />

          <NumberField
            id="phiInfinity"
            label="equivalence factor : phi(t0,infinity)"
            value={formData.phiInfinity}
            onChange={(value) => updateFormData({ phiInfinity: value })}
          />

          <OptionField
            id="rebarInput"
            label="Rebar configuration defined by :"
            value={formData.rebarInput}
            onChange={(value) => updateFormData({ rebarInput: value })}
            options={['steel percentage', 'coordinates table']}
            variant="radio-inline"
          />

          {formData.rebarInput === 'steel percentage' && (
            <>
              <NumberField
                id="rebarPercentage"
                label="steel percentage"
                value={formData.rebarPercentage}
                onChange={(value) => updateFormData({ rebarPercentage: value })}
                suffix="%"
                min={0.13}
                max={4.0}
                step={0.1}
              />

              <OptionField
                id="phiBar"
                label="phi"
                value={formData.phiBar}
                onChange={(value) => updateFormData({ phiBar: value })}
                options={['8', '10', '12', '16', '20', '25', '32', '40']}
                suffix="mm"
              />

              <NumberField
                id="cG"
                label="c_g"
                value={formData.cG}
                onChange={(value) => updateFormData({ cG: value })}
                suffix="mm"
              />

              <NumberField
                id="maxBarsPerLayer"
                label="maximum number of bars per layer"
                value={formData.maxBarsPerLayer}
                onChange={(value) => updateFormData({ maxBarsPerLayer: value })}
                min={0}
                step={1}
              />
            </>
          )}

          {formData.rebarInput === 'coordinates table' && (
            <DynamicArray
              id="rebarDicts"
              label="Reinforcement bars Table"
              items={formData.rebarDicts}
              onChange={(items) => updateFormData({ rebarDicts: items })}
              createNew={() => ({ n: 1, z: 50.0, phi: '12' })}
              renderItem={(item, index, updateItem) => (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">n</label>
                    <input
                      type="number"
                      value={item.n}
                      onChange={(e) => updateItem(index, { ...item, n: parseInt(e.target.value) || 1 })}
                      className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">z (mm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={item.z}
                      onChange={(e) => updateItem(index, { ...item, z: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">phi (mm)</label>
                    <select
                      value={item.phi}
                      onChange={(e) => updateItem(index, { ...item, phi: e.target.value })}
                      className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                    >
                      {['8', '10', '12', '16', '20', '25', '32', '40'].map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            />
          )}

          <NumberField
            id="cMin"
            label="c_min"
            value={formData.cMin}
            onChange={(value) => updateFormData({ cMin: value })}
            suffix="mm"
          />

          <OptionField
            id="transRebar"
            label="transversal rebar"
            value={formData.transRebar}
            onChange={(value) => updateFormData({ transRebar: value })}
            options={['8', '10']}
            suffix="mm"
          />

          <BooleanField
            id="inclWeightRc"
            label="Include self-weight"
            value={formData.inclWeightRc}
            onChange={(value) => updateFormData({ inclWeightRc: value })}
          />

          <OutputField
            id="sectionWeightRc"
            label="Section mass"
            value={getSectionWeight()}
            suffix="kg/m"
          />
        </div>
      )}

      {/* Timber section */}
      {formData.material === 'timber' && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-800 border-b border-slate-200 pb-1">
            Cross-section
          </h4>

          <NumberField
            id="bUserTimber"
            label="width : b"
            value={formData.bUserTimber}
            onChange={(value) => updateFormData({ bUserTimber: value })}
            suffix="cm"
          />

          <NumberField
            id="hUserTimber"
            label="height : h"
            value={formData.hUserTimber}
            onChange={(value) => updateFormData({ hUserTimber: value })}
            suffix="cm"
          />

          <NumberField
            id="bearing"
            label="bearing depth"
            value={formData.bearing}
            onChange={(value) => updateFormData({ bearing: value })}
            suffix="cm"
          />

          <AutocompleteField
            id="timberGrade"
            label="Timber grade"
            value={formData.timberGrade}
            onChange={(value) => updateFormData({ timberGrade: value })}
            options={TIMBER_GRADES}
          />

          <OptionField
            id="carbonEmissionFactorTimber"
            label="Carbon emission factor"
            value={formData.carbonEmissionFactorTimber}
            onChange={(value) => updateFormData({ carbonEmissionFactorTimber: value })}
            options={['0.1', '0.2', '0.3']}
            suffix="TeqC02"
          />

          <BooleanField
            id="inclWeightTimber"
            label="Include self-weight"
            value={formData.inclWeightTimber}
            onChange={(value) => updateFormData({ inclWeightTimber: value })}
          />

          <OutputField
            id="sectionWeightTimber"
            label="Section mass"
            value={getSectionWeight()}
            suffix="kg/m"
          />

          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id="kCrit"
              label="Lateral buckling factor k_crit"
              value={formData.kCrit}
              onChange={(value) => updateFormData({ kCrit: value })}
              step={0.01}
            />

            <NumberField
              id="kDef"
              label="Deformation factor k_def"
              value={formData.kDef}
              onChange={(value) => updateFormData({ kDef: value })}
              step={0.01}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id="kH"
              label="Depth factor k_h"
              value={formData.kH}
              onChange={(value) => updateFormData({ kH: value })}
              step={0.01}
            />

            <NumberField
              id="kMod"
              label="Load duration factor k_mod"
              value={formData.kMod}
              onChange={(value) => updateFormData({ kMod: value })}
              step={0.01}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id="kSys"
              label="System strength factor k_sys"
              value={formData.kSys}
              onChange={(value) => updateFormData({ kSys: value })}
              step={0.01}
            />

            <NumberField
              id="kV"
              label="Notched beams factor k_v"
              value={formData.kV}
              onChange={(value) => updateFormData({ kV: value })}
              step={0.01}
            />
          </div>

          <NumberField
            id="kC90K"
            label="Support bearing factor k_c,90,k"
            value={formData.kC90K}
            onChange={(value) => updateFormData({ kC90K: value })}
            step={0.01}
          />
        </div>
      )}

      {/* Cross-section Visualization */}
      <div className="space-y-4 mt-6 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="h-4 w-4 text-slate-600" />
          <h4 className="text-sm font-semibold text-slate-800">
            Cross-section Visualization
          </h4>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
        </div>

        <div className="relative">
          {/* Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10 rounded">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-xs">Analyzing...</span>
              </div>
            </div>
          )}

          {/* Visualization Container */}
          <div 
            ref={containerRef}
            className="w-full h-48 border border-slate-200 rounded bg-white"
            style={{ minHeight: '200px' }}
          />

          {/* Status Message */}
          <div className="mt-2 text-xs text-center">
            {!analysisData && !loading && (
              <span className="text-slate-500">
                Configure parameters above to see cross-section
              </span>
            )}
            {analysisData && analysisData.analysis_status === 'success' && (
              <span className="text-green-600">
                Interactive D3.js visualization - Click and drag to pan, scroll to zoom
              </span>
            )}
            {error && (
              <span className="text-red-600">
                {error}
              </span>
            )}
          </div>
        </div>

        {/* Analysis Summary */}
        {analysisData && analysisData.analysis_status === 'success' && (
          <div className="mt-3 p-3 bg-slate-50 rounded">
            <h4 className="font-medium text-xs mb-2">Section Properties</h4>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Section Type:</span>
                <span className="font-medium capitalize">{analysisData.section_properties.section_type}</span>
              </div>
              {analysisData.section_properties.profile_name && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Profile:</span>
                  <span className="font-medium">{analysisData.section_properties.profile_name}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Section Weight:</span>
                <span className="font-medium">{getSectionWeight()} kg/m</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}