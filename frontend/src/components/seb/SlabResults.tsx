'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Construction, 
  Building, 
  Flame,
  Zap,
  Shield,
  Clock,
  Calculator,
  Info,
  Settings
} from 'lucide-react';
import { SlabResults as SlabResultsType } from '@/types/slab';

interface SlabResultsProps {
  results: SlabResultsType;
}

export function SlabResults({ results }: SlabResultsProps) {
  const conformity = results.conformite;
  
  const getStatusIcon = (isOk: boolean) => {
    return isOk ? (
      <CheckCircle className="h-4 w-4 text-green-600" />
    ) : (
      <XCircle className="h-4 w-4 text-red-600" />
    );
  };

  const getStatusBadge = (isOk: boolean) => {
    return (
      <Badge variant={isOk ? "default" : "destructive"} className="text-xs">
        {isOk ? "OK" : "FAIL"}
      </Badge>
    );
  };

  const getRatioColor = (ratio: number) => {
    if (ratio <= 0.8) return "text-green-600";
    if (ratio <= 1.0) return "text-orange-600";
    return "text-red-600";
  };

  const formatNumber = (num: number | undefined, decimals: number = 2) => {
    if (num === undefined || num === null || isNaN(num)) {
      return '0.00';
    }
    return num.toFixed(decimals);
  };

  return (
    <div className="space-y-6">
      {/* Global Conformity Header */}
      <Card className={`${conformity.conforme ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {getStatusIcon(conformity.conforme)}
              <div>
                <h2 className="text-lg font-semibold">
                  {conformity.conforme ? 'Slab Design Compliant' : 'Design Non-Compliant'}
                </h2>
                <p className="text-sm text-slate-600">
                  Conformity Rate: {conformity.taux_conformite}% 
                  ({conformity.nombre_verifications} verifications)
                </p>
              </div>
            </div>
            <div className="text-right">
              {conformity.conforme ? (
                <Badge className="bg-green-600 text-white">PASS</Badge>
              ) : (
                <Badge variant="destructive">FAIL</Badge>
              )}
            </div>
          </div>
          
          {!conformity.conforme && (
            <div className="mt-4">
              <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div>
                    <strong>Non-Conformities:</strong>
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      {conformity.non_conformites.map((nc, index) => (
                        <li key={index} className="text-sm">{nc}</li>
                      ))}
                    </ul>
                  </div>
                </AlertDescription>
              </Alert>
            </div>
          )}
          
          <div className="mt-4">
            <Progress 
              value={conformity.taux_conformite} 
              className="h-2" 
            />
          </div>
        </CardContent>
      </Card>

      {/* Detailed Results Tabs */}
      <Tabs defaultValue="phases" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="phases" className="text-xs">Phases</TabsTrigger>
          <TabsTrigger value="verification" className="text-xs">Verification</TabsTrigger>
          <TabsTrigger value="advanced" className="text-xs">Advanced</TabsTrigger>
          <TabsTrigger value="optimization" className="text-xs">Optimization</TabsTrigger>
          <TabsTrigger value="quantities" className="text-xs">Quantities</TabsTrigger>
        </TabsList>

        {/* Construction & Mixed Phases */}
        <TabsContent value="phases" className="space-y-4">
          {/* Construction Phase */}
          {results.phase_construction && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Construction className="h-4 w-4" />
                  Construction Phase
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Loads */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Loads</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Fresh concrete:</span>
                        <span>{formatNumber(results.phase_construction.charges.poids_beton_frais)} kN/m²</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Steel profile:</span>
                        <span>{formatNumber(results.phase_construction.charges.poids_profil)} kg/m²</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>ULS load:</span>
                        <span>{formatNumber(results.phase_construction.charges.charge_elu)} kN/m²</span>
                      </div>
                    </div>
                  </div>

                  {/* Solicitations */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Solicitations</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Moment ULS:</span>
                        <span>{formatNumber(results.phase_construction.sollicitations.moment_elu)} kNm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Resistance:</span>
                        <div className="flex items-center gap-1">
                          <span>{formatNumber(results.phase_construction.sollicitations.moment_resistant)} kNm</span>
                          <span className="text-xs text-amber-600" title="Requires verification against official ArcelorMittal documentation">⚠️</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Verifications */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Verifications</h4>
                    <div className="space-y-2">
                      {Object.entries(results.phase_construction.verifications).map(([key, verification]) => (
                        <div key={key} className="flex items-center justify-between">
                          <span className="text-xs capitalize">{key.replace('_', ' ')}:</span>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs ${getRatioColor(verification.ratio)}`}>
                              {formatNumber(verification.ratio, 3)}
                            </span>
                            {getStatusBadge(verification.ok)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mixed Phase */}
          {results.phase_mixte && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building className="h-4 w-4" />
                  Mixed Phase (Service)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Loads */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Loads</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Permanent:</span>
                        <span>{formatNumber(results.phase_mixte.charges.permanentes)} kN/m²</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Live load:</span>
                        <span>{formatNumber(results.phase_mixte.charges.exploitation)} kN/m²</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>ULS:</span>
                        <span>{formatNumber(results.phase_mixte.charges.elu)} kN/m²</span>
                      </div>
                    </div>
                  </div>

                  {/* Solicitations */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Solicitations</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Moment ULS:</span>
                        <span>{formatNumber(results.phase_mixte.sollicitations.moment_elu)} kNm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Resistance:</span>
                        <div className="flex items-center gap-1">
                          <span>{formatNumber(results.phase_mixte.sollicitations.moment_resistant)} kNm</span>
                          <span className="text-xs text-amber-600" title="Requires verification against official ArcelorMittal documentation">⚠️</span>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span>Shear force:</span>
                        <span>{formatNumber(results.phase_mixte.sollicitations.effort_tranchant)} kN</span>
                      </div>
                    </div>
                  </div>

                  {/* Deflection & Vibration */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Serviceability</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Deflection:</span>
                        <span>{formatNumber(results.phase_mixte.deformations.fleche)} mm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Limit:</span>
                        <span>{formatNumber(results.phase_mixte.deformations.fleche_admissible)} mm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Frequency:</span>
                        <span>{formatNumber(results.phase_mixte.deformations.frequence_propre)} Hz</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Verification Summary */}
                <div className="border-t pt-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(results.phase_mixte.verifications).map(([key, verification]) => (
                      <div key={key} className="text-center">
                        <div className="flex items-center justify-center mb-1">
                          {getStatusIcon(verification.ok)}
                        </div>
                        <p className="text-xs font-medium capitalize">{key.replace('_', ' ')}</p>
                        <p className={`text-xs ${getRatioColor(verification.ratio)}`}>
                          {formatNumber(verification.ratio, 3)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Verification Tab */}
        <TabsContent value="verification" className="space-y-4">
          {/* Fire Resistance */}
          {results.resistance_feu && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Flame className="h-4 w-4" />
                  Fire Resistance - {results.resistance_feu.classe_rei}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.entries(results.resistance_feu.verifications).map(([key, verification]) => (
                    <div key={key} className="space-y-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(verification.ok)}
                        <h4 className="font-medium text-sm capitalize">{key.replace('_', ' ')}</h4>
                      </div>
                      <div className="text-xs space-y-1">
                        {key === 'epaisseur' && (
                          <>
                            <div className="flex justify-between">
                              <span>Required:</span>
                              <span>{verification.requise}mm</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Available:</span>
                              <span>{verification.disponible}mm</span>
                            </div>
                          </>
                        )}
                        {key === 'enrobage' && (
                          <>
                            <div className="flex justify-between">
                              <span>Required:</span>
                              <span>{verification.requis}mm</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Available:</span>
                              <span>{verification.disponible}mm</span>
                            </div>
                          </>
                        )}
                        {key === 'resistance' && (
                          <>
                            <div className="flex justify-between">
                              <span>Fire moment:</span>
                              <span>{formatNumber(verification.moment_feu)} kNm</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Resistance:</span>
                              <span>{formatNumber(verification.moment_resistant)} kNm</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Ratio:</span>
                              <span className={getRatioColor(verification.ratio)}>
                                {formatNumber(verification.ratio, 3)}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Support Verifications */}
          {results.appuis && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Info className="h-4 w-4" />
                  Support Verifications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* End Support */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(results.appuis.appui_extremite.ok)}
                      <h4 className="font-medium text-sm">End Support</h4>
                    </div>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Reaction:</span>
                        <span>{formatNumber(results.appuis.appui_extremite.reaction)} kN</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Resistance:</span>
                        <span>{formatNumber(results.appuis.appui_extremite.resistance)} kN</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Ratio:</span>
                        <span className={getRatioColor(results.appuis.appui_extremite.ratio)}>
                          {formatNumber(results.appuis.appui_extremite.ratio, 3)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Intermediate Support */}
                  {results.appuis.appui_intermediaire && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(results.appuis.appui_intermediaire.ok)}
                        <h4 className="font-medium text-sm">Intermediate Support</h4>
                      </div>
                      <div className="text-xs space-y-1">
                        <div className="flex justify-between">
                          <span>Moment:</span>
                          <span>{formatNumber(results.appuis.appui_intermediaire.moment)} kNm</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Resistance:</span>
                          <span>{formatNumber(results.appuis.appui_intermediaire.moment_resistant)} kNm</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Ratio:</span>
                          <span className={getRatioColor(results.appuis.appui_intermediaire.ratio)}>
                            {formatNumber(results.appuis.appui_intermediaire.ratio, 3)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Advanced Analysis Tab */}
        <TabsContent value="advanced" className="space-y-4">
          {/* Post-elastic Analysis */}
          {results.analyse_post_elastique && (
            <Card className="border-amber-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Zap className="h-4 w-4 text-amber-600" />
                  Post-elastic Analysis - Plastic Redistribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                {results.analyse_post_elastique.redistribution_appliquee ? (
                  <div className="space-y-4">
                    {/* Redistribution Factor */}
                    <div className="bg-amber-50 p-3 rounded border border-amber-200">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm text-amber-800">Redistribution Applied</span>
                        <Badge className="bg-amber-600 text-white">
                          {(results.analyse_post_elastique.facteur_redistribution * 100).toFixed(0)}% Factor
                        </Badge>
                      </div>
                      <p className="text-xs text-amber-700 mt-1">
                        EN 1994-1-1 plastic redistribution analysis
                      </p>
                    </div>
                    
                    {/* Redistributed Moments */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-slate-900">Redistributed Moments</h4>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span>Sagging (span):</span>
                            <span>{formatNumber(results.analyse_post_elastique.moments_redistributed?.sagging_travee || 0)} kNm</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Hogging (support):</span>
                            <span>{formatNumber(results.analyse_post_elastique.moments_redistributed?.hogging_appui || 0)} kNm</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-slate-900">Plastic Capacity</h4>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span>Mp positive:</span>
                            <span>{formatNumber(results.analyse_post_elastique.capacite_plastique?.Mp_positif || 0)} kNm</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Mp negative:</span>
                            <span>{formatNumber(results.analyse_post_elastique.capacite_plastique?.Mp_negatif || 0)} kNm</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Rotation capacity:</span>
                            <span>{formatNumber(results.analyse_post_elastique.capacite_rotation || 0, 4)} rad</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Verifications */}
                    {results.analyse_post_elastique.verifications && (
                      <div className="space-y-3">
                        <h4 className="font-medium text-sm text-slate-900">Plastic Verifications</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="flex items-center justify-between p-2 bg-slate-50 rounded">
                            <span className="text-xs">Sagging check:</span>
                            {getStatusIcon(results.analyse_post_elastique.verifications.sagging_ok)}
                          </div>
                          <div className="flex items-center justify-between p-2 bg-slate-50 rounded">
                            <span className="text-xs">Hogging check:</span>
                            {getStatusIcon(results.analyse_post_elastique.verifications.hogging_ok)}
                          </div>
                          <div className="flex items-center justify-between p-2 bg-slate-50 rounded">
                            <span className="text-xs">Rotation check:</span>
                            {getStatusIcon(results.analyse_post_elastique.verifications.rotation_ok)}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Conclusion */}
                    <div className="border-t pt-4">
                      <div className="flex items-start gap-2">
                        <Info className="h-4 w-4 mt-0.5 text-blue-500 flex-shrink-0" />
                        <div>
                          <span className="font-medium text-sm">Conclusion: </span>
                          <span className="text-sm text-slate-700">{results.analyse_post_elastique.conclusion}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Zap className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-600 font-medium">
                      {results.analyse_post_elastique.raison || "Post-elastic analysis not applicable"}
                    </p>
                    {results.analyse_post_elastique.analyse_elastique_seule && (
                      <p className="text-xs text-slate-500 mt-1">
                        Standard elastic analysis performed for single span configuration
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Seismic Verification */}
          {results.verification_sismique && results.verification_sismique.effectue && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="h-4 w-4" />
                  Seismic Verification
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Seismic class:</span>
                      <span className="capitalize">{results.verification_sismique.classe_sismique.replace('_', ' ')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ground acceleration:</span>
                      <span>{results.verification_sismique.acceleration_sol} m/s²</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Behavior coefficient:</span>
                      <span>{results.verification_sismique.coefficient_comportement}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Seismic force:</span>
                      <span>{formatNumber(results.verification_sismique.force_sismique)} kN/m²</span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Compliant:</span>
                      {getStatusIcon(results.verification_sismique.conforme)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Long-term Effects */}
          {results.effets_longue_duree && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4" />
                  Long-term Effects ({results.effets_longue_duree.duree_consideree})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Creep coefficient:</span>
                      <span>{results.effets_longue_duree.coefficient_fluage}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Effective modulus:</span>
                      <span>{results.effets_longue_duree.module_effectif.toLocaleString()} MPa</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total shrinkage:</span>
                      <span>{formatNumber(results.effets_longue_duree.retrait_total)} µm/m</span>
                    </div>
                  </div>
                  
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Instantaneous:</span>
                      <span>{formatNumber(results.effets_longue_duree.fleches.instantanee)} mm</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Creep:</span>
                      <span>{formatNumber(results.effets_longue_duree.fleches.fluage)} mm</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shrinkage:</span>
                      <span>{formatNumber(results.effets_longue_duree.fleches.retrait)} mm</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Total deflection:</span>
                      <span>{formatNumber(results.effets_longue_duree.fleches.totale)} mm</span>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">Long-term OK:</span>
                    {getStatusIcon(results.effets_longue_duree.verification.ok)}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Optimization Tab */}
        <TabsContent value="optimization" className="space-y-4">
          {results.optimisation ? (
            <Card className="border-emerald-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Settings className="h-4 w-4 text-emerald-600" />
                  Design Optimization Results
                </CardTitle>
                <p className="text-sm text-slate-600">
                  {results.optimisation.nombre_solutions} optimal solutions based on {results.optimisation.critere_optimisation} criteria
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {results.optimisation.solutions_optimales.map((solution, index) => (
                  <Card key={index} className="border-slate-200">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            Solution #{index + 1}
                          </Badge>
                          <Badge 
                            variant={index === 0 ? "default" : "secondary"} 
                            className={`text-xs ${index === 0 ? 'bg-emerald-600' : ''}`}
                          >
                            Score: {solution.score_optimisation.toFixed(1)}
                          </Badge>
                        </div>
                        {index === 0 && (
                          <Badge className="bg-amber-500 text-white text-xs">RECOMMENDED</Badge>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Configuration */}
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm text-slate-900">Configuration</h4>
                          <div className="text-xs space-y-1">
                            <div className="flex justify-between">
                              <span>Profile:</span>
                              <span>{solution.configuration.type_profil} {solution.configuration.epaisseur_profil}mm</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Span:</span>
                              <span>{solution.configuration.portee}m</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Slab thickness:</span>
                              <span>{solution.configuration.epaisseur_dalle}mm</span>
                            </div>
                          </div>
                        </div>

                        {/* Performance */}
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm text-slate-900">Performance</h4>
                          <div className="text-xs space-y-1">
                            <div className="flex justify-between">
                              <span>Cost:</span>
                              <span>{solution.performance.cout_estime.toFixed(0)} €/m²</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Steel weight:</span>
                              <span>{solution.performance.poids_acier.toFixed(1)} kg/m²</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Deflection ratio:</span>
                              <span className={getRatioColor(solution.performance.ratio_fleche)}>
                                {(solution.performance.ratio_fleche * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Moment ratio:</span>
                              <span className={getRatioColor(solution.performance.ratio_moment)}>
                                {(solution.performance.ratio_moment * 100).toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Advantages */}
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm text-slate-900">Advantages</h4>
                          <div className="space-y-1">
                            {solution.avantages.map((advantage, idx) => (
                              <div key={idx} className="flex items-center gap-1">
                                <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                                <span className="text-xs text-slate-700">{advantage}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      {/* Technical Justification */}
                      {solution.justification.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-200">
                          <h4 className="font-medium text-sm text-slate-900 mb-2">Technical Justification</h4>
                          <ul className="text-xs text-slate-600 space-y-1">
                            {solution.justification.map((justif, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <Info className="h-3 w-3 mt-0.5 text-blue-500 flex-shrink-0" />
                                {justif}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-slate-200">
              <CardContent className="p-6 text-center">
                <Settings className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                <h3 className="text-sm font-medium text-slate-900 mb-2">Optimization Not Requested</h3>
                <p className="text-xs text-slate-500">
                  Enable "Design Optimization" in the advanced options to get optimized design recommendations.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Quantities Tab */}
        <TabsContent value="quantities" className="space-y-4">
          {results.quantitatifs && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calculator className="h-4 w-4" />
                  Material Quantities ({results.quantitatifs.unite})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Volumes */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Volumes</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Concrete:</span>
                        <span>{formatNumber(results.quantitatifs.volumes.beton, 3)} m³</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Screed:</span>
                        <span>{formatNumber(results.quantitatifs.volumes.chape, 3)} m³</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>Total:</span>
                        <span>{formatNumber(results.quantitatifs.volumes.total, 3)} m³</span>
                      </div>
                    </div>
                  </div>

                  {/* Weights */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Steel Weights</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Steel profile:</span>
                        <span>{formatNumber(results.quantitatifs.poids.profil_acier)} kg</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Reinforcement:</span>
                        <span>{formatNumber(results.quantitatifs.poids.armatures)} kg</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>Total steel:</span>
                        <span>{formatNumber(results.quantitatifs.poids.total_acier)} kg</span>
                      </div>
                    </div>
                  </div>

                  {/* Costs */}
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-slate-900">Estimated Costs (€)</h4>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span>Concrete:</span>
                        <span>{formatNumber(results.quantitatifs.couts_estimes.beton)} €</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Profile:</span>
                        <span>{formatNumber(results.quantitatifs.couts_estimes.profil)} €</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Reinforcement:</span>
                        <span>{formatNumber(results.quantitatifs.couts_estimes.armatures)} €</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>Total:</span>
                        <span>{formatNumber(results.quantitatifs.couts_estimes.total)} €</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Verification Notice */}
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-amber-800 text-sm">Verification Required</h4>
              <p className="text-xs text-amber-700 mt-1">
                The following values are marked with ⚠️ and require verification against official ArcelorMittal COFRAPLUS 60 documentation:
              </p>
              <ul className="text-xs text-amber-700 mt-2 space-y-1 list-disc list-inside">
                <li>Profile moment resistance (Mt_Rd) values</li>
                <li>Profile shear resistance (VRd) values</li>
                <li>Profile weight per square meter</li>
              </ul>
              <p className="text-xs text-amber-700 mt-2 font-medium">
                Do not use for actual structural design without proper verification.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}