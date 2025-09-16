'use client';

import { useState } from 'react';
import { Header } from '@/components/Header';
import { StructuralConfigurator } from '@/components/viewer/StructuralConfigurator';
import { CompositeDecksConfigurator } from '@/components/viewer/CompositeDecksConfigurator';

interface FormData {
  buildingCode: string;
  country: string;
  span: string;
  width: string;
  staticSystem: string;
  categoryOfUse: string;
  subCategoryOfUse: string;
  liveLoad: string;
  permanentLoad: string;
  fireResistance: string;
}

export default function StructuralPage() {
  // Shared form state for both structural configuration and composite decks search
  const [formData, setFormData] = useState<FormData>({
    buildingCode: 'Eurocodes',
    country: 'France',
    span: '5.0',
    width: '1.0',
    staticSystem: 'single span',
    categoryOfUse: 'undefined',
    subCategoryOfUse: 'undefined',
    liveLoad: '',
    permanentLoad: '0.0',
    fireResistance: 'undefined',
  });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Header />
      
      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-slate-900">Structural Configuration</h1>
            <p className="text-slate-600 mt-2">
              Configure building parameters and load calculations for structural analysis
            </p>
          </div>
          
          <div className="space-y-8">
            <StructuralConfigurator 
              formData={formData}
              setFormData={setFormData}
            />
            
            {/* Composite Decks Database Section */}
            <div className="border-t border-slate-200 pt-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900">Composite Decks Database</h2>
                <p className="text-slate-600 mt-2">
                  Steel-concrete composite deck solutions based on structural parameters above
                </p>
              </div>
              <CompositeDecksConfigurator 
                formData={formData}
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="bg-slate-100 border-t border-slate-200 px-6 py-3">
        <p className="text-sm text-slate-600 text-center">
          Structural Configuration - Building parameters, load calculations, and composite decks database
        </p>
      </footer>
    </div>
  );
}