'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { BeamSidebar } from '@/components/beam/BeamSidebar';
import { BeamViewers } from '@/components/beam/BeamViewers';

export interface BeamFormData {
  // Static model and loads
  span: number;
  leftSupport: string;
  rightSupport: string;
  loadCases: Array<{
    name: string;
    category: string;
    psi_0: number;
    psi_1: number;
    psi_2: number;
  }>;
  surfaceLoadsWidth: number;
  surfaceLoads: Array<{
    loadCase: string;
    load: number;
  }>;
  pointLoads: Array<{
    loadCase: string;
    x: number;
    Fx: number;
    Fy: number;
  }>;
  gammaG: number;
  gammaQ: number;
  loadCombinations: Array<{
    name: string;
    G: number;
    Q1: number;
  }>;

  // Cross-section
  material: string;
  
  // Steel section
  profileType: string;
  profileName: string;
  steelGrade: string;
  carbonEmissionFactorSteel: string;
  inclWeight: boolean;
  hSup: number;
  useHSup: boolean;

  // RC section
  bUser: number;
  optimizeB: boolean;
  hUser: number;
  optimizeH: boolean;
  concreteGrade: string;
  steelGradeRc: string;
  phiInfinity: number;
  rebarInput: string;
  rebarPercentage: number;
  phiBar: string;
  cG: number;
  maxBarsPerLayer: number;
  rebarDicts: Array<{
    n: number;
    z: number;
    phi: string;
  }>;
  cMin: number;
  transRebar: string;
  inclWeightRc: boolean;

  // Timber section
  bUserTimber: number;
  hUserTimber: number;
  bearing: number;
  timberGrade: string;
  carbonEmissionFactorTimber: string;
  inclWeightTimber: boolean;
  kCrit: number;
  kDef: number;
  kH: number;
  kMod: number;
  kSys: number;
  kV: number;
  kC90K: number;

  // Design criteria
  deflectionCriteria: number;
}

export default function BeamPage() {
  const [formData, setFormData] = useState<BeamFormData>({
    // Static model and loads defaults
    span: 5.0,
    leftSupport: 'Hinged',
    rightSupport: 'Roll',
    loadCases: [
      { name: 'G', category: 'Permanent loads', psi_0: 1, psi_1: 1, psi_2: 1 },
      { name: 'Q1', category: 'Imposed loads category A Residential areas', psi_0: 0.7, psi_1: 0.5, psi_2: 0.3 }
    ],
    surfaceLoadsWidth: 5.0,
    surfaceLoads: [
      { loadCase: 'G', load: -5.0 },
      { loadCase: 'Q1', load: -3.0 }
    ],
    pointLoads: [],
    gammaG: 1.35,
    gammaQ: 1.50,
    loadCombinations: [
      { name: 'ULS', G: 1.35, Q1: 1.50 },
      { name: 'SLS_char', G: 1.00, Q1: 1.00 },
      { name: 'SLS_frequent', G: 1.00, Q1: 0.5 },
      { name: 'SLS_qp', G: 1.00, Q1: 0.3 }
    ],

    // Cross-section defaults
    material: 'structural steel',
    
    // Steel section defaults
    profileType: 'IPE',
    profileName: 'IPE300',
    steelGrade: 'S355',
    carbonEmissionFactorSteel: '0.1',
    inclWeight: true,
    hSup: 0,
    useHSup: false,

    // RC section defaults
    bUser: 30,
    optimizeB: true,
    hUser: 50,
    optimizeH: true,
    concreteGrade: 'C25_30',
    steelGradeRc: 'B500B',
    phiInfinity: 2,
    rebarInput: 'steel percentage',
    rebarPercentage: 1.0,
    phiBar: '12',
    cG: 20,
    maxBarsPerLayer: 0,
    rebarDicts: [{ n: 2, z: 50.0, phi: '20' }],
    cMin: 25,
    transRebar: '8',
    inclWeightRc: true,

    // Timber section defaults
    bUserTimber: 30,
    hUserTimber: 50,
    bearing: 5,
    timberGrade: 'C24',
    carbonEmissionFactorTimber: '0.1',
    inclWeightTimber: true,
    kCrit: 1.00,
    kDef: 0.60,
    kH: 1.00,
    kMod: 0.70,
    kSys: 1.10,
    kV: 1.00,
    kC90K: 3.82,

    // Design criteria defaults
    deflectionCriteria: 200,
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(640); // Default to 1/3 of typical screen width

  // Set default sidebar width to 1/3 of screen width on desktop
  useEffect(() => {
    const updateSidebarWidth = () => {
      if (typeof window !== 'undefined') {
        const screenWidth = window.innerWidth;
        // Use 1/3 of screen width on desktop (min 400px, max 800px)
        const newWidth = Math.max(400, Math.min(800, Math.floor(screenWidth / 3)));
        setSidebarWidth(newWidth);
      }
    };

    updateSidebarWidth();
    window.addEventListener('resize', updateSidebarWidth);
    
    return () => window.removeEventListener('resize', updateSidebarWidth);
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <div className="fixed top-0 left-0 right-0 z-50">
        <Header />
      </div>
      
      <div className="flex-1 flex pt-[53px]">
        <BeamSidebar 
          formData={formData}
          setFormData={setFormData}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          width={sidebarWidth}
          setWidth={setSidebarWidth}
        />
        
        <div 
          className="flex-1 transition-all duration-300 overflow-hidden"
          style={{
            marginLeft: sidebarCollapsed ? '64px' : `${sidebarWidth}px`
          }}
        >
          <div className="p-6 h-full overflow-auto">
            <BeamViewers formData={formData} />
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer 
        className="bg-slate-100 border-t border-slate-200 px-6 py-3"
        style={{
          marginLeft: sidebarCollapsed ? '64px' : `${sidebarWidth}px`
        }}
      >
        <p className="text-sm text-slate-600 text-center">
          Beam Design Tool - Structural analysis, cross-section design, and load verification
        </p>
      </footer>
    </div>
  );
}