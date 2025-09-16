'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, BarChart, CheckCircle, FileText, Play, Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { BeamD3Visualizer, BeamStaticModelData, BeamDesignData, BeamResultsData } from '@/lib/beam-d3-visualizations';
import { beamApiClient, handleApiError, BeamAnalysisResponse } from '@/lib/beam-api-client';
import { BeamFormData } from '@/app/beam/page';

interface ViewerConfig {
  id: string;
  title: string;
  type: string;
  icon: React.ReactNode;
  description: string;
}

const VIEWERS: ViewerConfig[] = [
  {
    id: 'display_model',
    title: 'Static model and loads',
    type: 'D3View',
    icon: <BarChart className="h-5 w-5" />,
    description: 'Visual representation of the structural model with supports and loads'
  },
  {
    id: 'compute_ratios',
    title: 'Design check',
    type: 'D3DataView',
    icon: <CheckCircle className="h-5 w-5" />,
    description: 'Design verification ratios and safety factors analysis'
  },
  {
    id: 'compute_results',
    title: 'Complete results',
    type: 'D3View',
    icon: <FileText className="h-5 w-5" />,
    description: 'Comprehensive structural analysis results and diagrams'
  }
];

interface BeamViewersProps {
  formData?: BeamFormData;
}

interface AnalysisState {
  data: BeamAnalysisResponse | null;
  loading: boolean;
  error: string | null;
}

export function BeamViewers({ formData }: BeamViewersProps) {
  const [visibleViewers, setVisibleViewers] = useState<Set<string>>(new Set(['display_model']));
  const [analysisState, setAnalysisState] = useState<AnalysisState>({
    data: null,
    loading: false,
    error: null
  });
  const [selectedLoadCase, setSelectedLoadCase] = useState('G');
  const [selectedCombination, setSelectedCombination] = useState('ULS');
  const [selectedDiagram, setSelectedDiagram] = useState('moment');
  const containerRef = useRef<HTMLDivElement>(null);
  const visualizerRef = useRef<BeamD3Visualizer | null>(null);

  const toggleViewer = (viewerId: string) => {
    // For consolidated view, only show one viewer at a time
    if (visibleViewers.has(viewerId)) {
      // If clicking the active viewer, keep it active (don't hide)
      // User can switch between viewers but always have one visible
      return;
    } else {
      // Switch to the new viewer
      setVisibleViewers(new Set([viewerId]));
    }
  };

  const runAnalysis = async () => {
    if (!formData) return;

    setAnalysisState({ data: null, loading: true, error: null });

    try {
      const result = await beamApiClient.analyzeBeam(formData);
      setAnalysisState({ data: result, loading: false, error: null });
    } catch (error) {
      setAnalysisState({
        data: null,
        loading: false,
        error: handleApiError(error as Error)
      });
    }
  };

  // Initialize D3 visualizer
  useEffect(() => {
    if (containerRef.current && !visualizerRef.current) {
      visualizerRef.current = new BeamD3Visualizer(containerRef.current, {
        margin: { top: 40, right: 40, bottom: 60, left: 60 },
        minZoom: 0.5,
        maxZoom: 5,
        transitionDuration: 500
      });
      visualizerRef.current.initialize();
    }

    return () => {
      visualizerRef.current = null;
    };
  }, []);

  // Update visualization when data changes
  useEffect(() => {
    if (!visualizerRef.current || !analysisState.data) return;

    // Find the currently visible viewer
    const activeViewerId = Array.from(visibleViewers)[0]; // Get first visible viewer
    if (!activeViewerId) return;

    switch (activeViewerId) {
      case 'display_model':
        const staticModelData: BeamStaticModelData = {
          ...analysisState.data.static_model,
          load_case: selectedLoadCase
        };
        visualizerRef.current.drawStaticModel(staticModelData);
        break;

      case 'compute_ratios':
        const designData: BeamDesignData = analysisState.data.design_check;
        visualizerRef.current.drawDesignCheck(designData, selectedCombination);
        break;

      case 'compute_results':
        const resultsData: BeamResultsData = analysisState.data.complete_results;
        visualizerRef.current.drawForceResults(resultsData, selectedCombination, selectedDiagram);
        break;
    }
  }, [analysisState.data, visibleViewers, selectedLoadCase, selectedCombination, selectedDiagram]);

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'success': return 'text-green-600';
      case 'warning': return 'text-yellow-600'; 
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const hasData = analysisState.data && analysisState.data.analysis_status === 'success';
  const showPlaceholder = !hasData && !analysisState.loading;
  const activeViewer = VIEWERS.find(v => visibleViewers.has(v.id));

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Analysis Control Section */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          {analysisState.data && (
            <span className={`text-sm font-medium ${getStatusColor(analysisState.data.analysis_status)}`}>
              {analysisState.data.analysis_status.toUpperCase()}
            </span>
          )}
        </div>
        <Button 
          onClick={runAnalysis} 
          disabled={analysisState.loading || !formData}
          className="min-w-32 flex-shrink-0"
        >
          {analysisState.loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Run Analysis
            </>
          )}
        </Button>
      </div>

      {/* Error Alert */}
      {analysisState.error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{analysisState.error}</AlertDescription>
        </Alert>
      )}

      {/* Analysis Controls */}
      {analysisState.data && (
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <label className="font-medium">Load Case:</label>
            <select 
              value={selectedLoadCase}
              onChange={(e) => setSelectedLoadCase(e.target.value)}
              className="px-2 py-1 border rounded"
            >
              {formData?.loadCases.map(lc => (
                <option key={lc.name} value={lc.name}>{lc.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-medium">Combination:</label>
            <select 
              value={selectedCombination}
              onChange={(e) => setSelectedCombination(e.target.value)}
              className="px-2 py-1 border rounded"
            >
              {analysisState.data.complete_results.combinations.map(combo => (
                <option key={combo} value={combo}>{combo}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-medium">Diagram:</label>
            <select 
              value={selectedDiagram}
              onChange={(e) => setSelectedDiagram(e.target.value)}
              className="px-2 py-1 border rounded"
            >
              <option value="moment">Moment</option>
              <option value="shear">Shear</option>
              <option value="axial">Axial</option>
              <option value="deflection">Deflection</option>
            </select>
          </div>
        </div>
      )}

      {/* Consolidated D3 Visualization */}
      <div className="relative">
        {/* Loading Overlay */}
        {analysisState.loading && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10 rounded">
            <div className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Running analysis...</span>
            </div>
          </div>
        )}

        {/* Visualization Container */}
        <div 
          ref={containerRef}
          className="w-full border border-slate-200 rounded bg-white overflow-hidden"
          style={{ height: 'calc(100vh - 300px)', minHeight: '400px' }}
        />

        {/* Status Message */}
        <div className="mt-2 text-xs text-center">
          {showPlaceholder && (
            <span className="text-slate-500">
              Click &quot;Run Analysis&quot; to generate visualization
            </span>
          )}
          {hasData && (
            <span className="text-green-600">
              Interactive D3.js visualization - Click and drag to pan, scroll to zoom
            </span>
          )}
        </div>
      </div>

      {/* Viewer Controls Section - Moved after D3 viewer */}
      <div className="space-y-4">
        {/* Visibility Toggle Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {VIEWERS.map((viewer) => (
            <Button
              key={viewer.id}
              variant={visibleViewers.has(viewer.id) ? "default" : "outline"}
              size="sm"
              onClick={() => toggleViewer(viewer.id)}
              className="justify-start"
            >
              {visibleViewers.has(viewer.id) ? <Eye className="h-4 w-4 mr-2" /> : <EyeOff className="h-4 w-4 mr-2" />}
              {viewer.icon}
              {viewer.title}
            </Button>
          ))}
        </div>
      </div>

      {/* Data Summary for Design Check */}
      {hasData && activeViewer?.id === 'compute_ratios' && (
        <div className="p-4 bg-slate-50 rounded">
          <h4 className="font-medium text-sm mb-2">Analysis Summary</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            {Object.entries(analysisState.data.design_check.status).map(([combo, status]) => (
              <div key={combo}>
                <span className="font-medium">{combo} Status:</span>
                <div className={`capitalize ${status.status === 'pass' ? 'text-green-600' : 'text-red-600'}`}>
                  {status.status} ({(status.ratio * 100).toFixed(1)}%)
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

