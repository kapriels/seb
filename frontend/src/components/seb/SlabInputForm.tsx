'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Settings, Zap, Shield, Clock } from 'lucide-react';
import { SlabInputData } from '@/types/slab';

interface SlabInputFormProps {
  onDataChange: (data: SlabInputData) => void;
  onCalculate: () => void;
  isCalculating: boolean;
}

export function SlabInputForm({ onDataChange, onCalculate, isCalculating }: SlabInputFormProps) {
  const [formData, setFormData] = useState<SlabInputData>({
    // Profile
    type_profil: 'standard',
    epaisseur_profil: 0.75,
    
    // Geometry
    portee: 6.0,
    nombre_travees: 1,
    nombre_etais: 0,
    largeur_appui_extremite: 50,
    largeur_appui_intermediaire: 60,
    epaisseur_dalle: 140,
    epaisseur_chape: 0,
    
    // Loads
    charge_permanente: 150,
    charge_exploitation: 250,
    type_charge: 'uniforme',
    
    // Usage
    type_utilisation: 'bureau',
    
    // Concrete
    nuance_beton: 'C25/30',
    age_chargement: 28,
    humidite_relative: 50,
    
    // Reinforcement
    limite_elasticite_armature: 500,
    treillis_general: 'ST25C',
    enrobage_minimum: 25,
    diametre_renforts: 8,
    espacement_renforts: 200,
    
    // Calculation criteria
    resistance_feu: 60,
    coefficient_psi0: 0.7,
    coefficient_psi1: 0.5,
    coefficient_psi2: 0.3,
    
    // Advanced options
    calcul_sismique: false,
    calcul_fatigue: false,
    sequence_construction: 'standard',
    calcul_longue_duree: true,
    duree_vie: 50,
    analyse_post_elastique: false,
    
    // New optimization features
    enable_optimization: false,
    optimization_criteria: 'cost'
  });

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSeismic, setShowSeismic] = useState(false);
  const [showFatigue, setShowFatigue] = useState(false);

  // Update parent when form data changes
  useEffect(() => {
    onDataChange(formData);
  }, [formData, onDataChange]);

  const updateField = (field: keyof SlabInputData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSliderChange = (field: keyof SlabInputData) => (values: number[]) => {
    updateField(field, values[0]);
  };

  return (
    <div className="space-y-4">
      {/* Profile Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-900">Steel Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="type_profil" className="text-xs text-slate-600">Profile Type</Label>
            <Select value={formData.type_profil} onValueChange={(value) => updateField('type_profil', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="type_c">Type C</SelectItem>
                <SelectItem value="type_p">Type P</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label className="text-xs text-slate-600">Thickness: {formData.epaisseur_profil}mm</Label>
            <Slider
              value={[formData.epaisseur_profil]}
              onValueChange={handleSliderChange('epaisseur_profil')}
              min={0.75}
              max={1.25}
              step={0.13}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>0.75mm</span>
              <span>1.25mm</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Geometry Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-900">Geometry</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="portee" className="text-xs text-slate-600">Span (m)</Label>
              <Input
                id="portee"
                type="number"
                value={formData.portee}
                onChange={(e) => updateField('portee', parseFloat(e.target.value) || 0)}
                className="mt-1"
                min="1"
                max="15"
                step="0.1"
              />
            </div>
            <div>
              <Label className="text-xs text-slate-600">Slab Thickness: {formData.epaisseur_dalle}mm</Label>
              <Slider
                value={[formData.epaisseur_dalle]}
                onValueChange={handleSliderChange('epaisseur_dalle')}
                min={100}
                max={280}
                step={10}
                className="mt-2"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-slate-600">Number of Spans</Label>
              <Select value={formData.nombre_travees.toString()} onValueChange={(value) => updateField('nombre_travees', parseInt(value))}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map(n => (
                    <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-slate-600">Number of Props</Label>
              <Select value={formData.nombre_etais.toString()} onValueChange={(value) => updateField('nombre_etais', parseInt(value))}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[0, 1, 2, 3].map(n => (
                    <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loads Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-900">Loads</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="charge_permanente" className="text-xs text-slate-600">Permanent (daN/m²)</Label>
              <Input
                id="charge_permanente"
                type="number"
                value={formData.charge_permanente}
                onChange={(e) => updateField('charge_permanente', parseFloat(e.target.value) || 0)}
                className="mt-1"
                min="0"
                step="10"
              />
            </div>
            <div>
              <Label htmlFor="charge_exploitation" className="text-xs text-slate-600">Live Load (daN/m²)</Label>
              <Input
                id="charge_exploitation"
                type="number"
                value={formData.charge_exploitation}
                onChange={(e) => updateField('charge_exploitation', parseFloat(e.target.value) || 0)}
                className="mt-1"
                min="0"
                step="10"
              />
            </div>
          </div>
          
          <div>
            <Label className="text-xs text-slate-600">Usage Type</Label>
            <Select value={formData.type_utilisation} onValueChange={(value) => updateField('type_utilisation', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bureau">Office</SelectItem>
                <SelectItem value="habitation">Residential</SelectItem>
                <SelectItem value="parking">Parking</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="industriel">Industrial</SelectItem>
                <SelectItem value="stockage">Storage</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Concrete Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-900">Concrete</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs text-slate-600">Concrete Grade</Label>
            <Select value={formData.nuance_beton} onValueChange={(value) => updateField('nuance_beton', value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="C25/30">C25/30</SelectItem>
                <SelectItem value="C30/37">C30/37</SelectItem>
                <SelectItem value="C35/45">C35/45</SelectItem>
                <SelectItem value="C40/50">C40/50</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label className="text-xs text-slate-600">Fire Resistance: REI {formData.resistance_feu} min</Label>
            <Select value={formData.resistance_feu.toString()} onValueChange={(value) => updateField('resistance_feu', parseInt(value))}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="60">REI 60</SelectItem>
                <SelectItem value="90">REI 90</SelectItem>
                <SelectItem value="120">REI 120</SelectItem>
                <SelectItem value="180">REI 180</SelectItem>
                <SelectItem value="240">REI 240</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Options */}
      <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between p-0 h-auto">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              <span className="text-sm font-medium">Advanced Options</span>
            </div>
            {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </CollapsibleTrigger>
        
        <CollapsibleContent className="space-y-4 mt-4">
          {/* Post-elastic Analysis */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" />
                  <Label className="text-xs">Post-elastic Analysis</Label>
                </div>
                <Switch
                  checked={formData.analyse_post_elastique}
                  onCheckedChange={(checked) => updateField('analyse_post_elastique', checked)}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">Enable moment redistribution analysis</p>
            </CardContent>
          </Card>

          {/* Seismic Analysis */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-red-500" />
                  <Label className="text-xs">Seismic Analysis</Label>
                </div>
                <Switch
                  checked={formData.calcul_sismique}
                  onCheckedChange={(checked) => {
                    updateField('calcul_sismique', checked);
                    setShowSeismic(checked);
                  }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">Diaphragm function verification</p>
            </CardContent>
          </Card>

          {/* Fatigue Analysis */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <Label className="text-xs">Fatigue Analysis</Label>
                </div>
                <Switch
                  checked={formData.calcul_fatigue}
                  onCheckedChange={(checked) => {
                    updateField('calcul_fatigue', checked);
                    setShowFatigue(checked);
                  }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">Long-term cyclic loading verification</p>
            </CardContent>
          </Card>

          {/* Long-term Effects */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Long-term Effects</Label>
                <Switch
                  checked={formData.calcul_longue_duree}
                  onCheckedChange={(checked) => updateField('calcul_longue_duree', checked)}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">Creep and shrinkage analysis</p>
            </CardContent>
          </Card>
          
          {/* Design Optimization */}
          <Card className="border-emerald-200 bg-emerald-50/30">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-emerald-600" />
                  <Label className="text-xs font-medium text-emerald-800">Design Optimization</Label>
                </div>
                <Switch
                  checked={formData.enable_optimization}
                  onCheckedChange={(checked) => updateField('enable_optimization', checked)}
                />
              </div>
              
              {formData.enable_optimization && (
                <div className="space-y-3 mt-3 pt-3 border-t border-emerald-200">
                  <div>
                    <Label className="text-xs text-emerald-700">Optimization Criteria</Label>
                    <Select 
                      value={formData.optimization_criteria} 
                      onValueChange={(value) => updateField('optimization_criteria', value)}
                    >
                      <SelectTrigger className="mt-1 border-emerald-200 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cost">Cost Optimization</SelectItem>
                        <SelectItem value="weight">Weight Optimization</SelectItem>
                        <SelectItem value="deflection">Deflection Performance</SelectItem>
                        <SelectItem value="moment">Moment Capacity</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-emerald-600">
                    Get 5 optimized design recommendations with technical justifications
                  </p>
                </div>
              )}
              
              <p className="text-xs text-slate-500 mt-1">Automatic profile and configuration optimization</p>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Quick Calculate Button for Mobile */}
      <div className="lg:hidden pt-4 border-t border-slate-200">
        <Button 
          onClick={onCalculate}
          disabled={isCalculating || !formData.portee}
          className="w-full"
          size="sm"
        >
          {isCalculating ? 'Calculating...' : 'Calculate Slab'}
        </Button>
      </div>
    </div>
  );
}