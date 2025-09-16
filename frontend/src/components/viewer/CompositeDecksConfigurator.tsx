"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { 
  Database, 
  ChevronDown, 
  ChevronRight,
  Download,
  Search,
  Info
} from 'lucide-react'
import { 
  CompositeDecksDatabase, 
  CompositeDecksFilters
} from '@/types/composite-decks'
import {
  filterCompositeDecks,
  getFilteredResultsStats,
  formatThickness,
  formatLoadKN,
  formatSpan,
  formatFireResistance
} from '@/lib/composite-decks-utils'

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

interface CompositeDecksConfiguratorProps {
  formData: FormData;
}

export function CompositeDecksConfigurator({ formData }: CompositeDecksConfiguratorProps) {
  // State
  const [database, setDatabase] = useState<CompositeDecksDatabase | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Convert formData to CompositeDecksFilters
  const filters = useMemo((): CompositeDecksFilters => {
    // Map static system
    let staticSystem: CompositeDecksFilters['static_system'] = 'both';
    if (formData.staticSystem === 'single span') {
      staticSystem = 'single_span';
    } else if (formData.staticSystem === 'continuous') {
      staticSystem = 'multiple_spans';
    }

    // Map fire resistance
    let fireResistance: CompositeDecksFilters['fire_resistance_user'] = 'all';
    if (formData.fireResistance && formData.fireResistance !== 'undefined') {
      fireResistance = formData.fireResistance as CompositeDecksFilters['fire_resistance_user'];
    }

    return {
      L_user: parseFloat(formData.span) || 0,
      q_user: parseFloat(formData.liveLoad) || 0,
      fire_resistance_user: fireResistance,
      static_system: staticSystem
    };
  }, [formData.span, formData.liveLoad, formData.fireResistance, formData.staticSystem]);

  // Load composite decks database
  useEffect(() => {
    const loadDatabase = async () => {
      try {
        setLoading(true)
        const response = await fetch('/data/floor_database.json')
        if (!response.ok) throw new Error('Failed to load floor database')
        
        const data: CompositeDecksDatabase = await response.json()
        setDatabase(data)
        
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load composite decks database')
      } finally {
        setLoading(false)
      }
    }

    loadDatabase()
  }, [])

  // Filter results based on current filters
  const filteredResults = useMemo(() => {
    if (!database) return []
    return filterCompositeDecks(database, filters)
  }, [database, filters])

  // Statistics about filtered results
  const stats = useMemo(() => {
    return getFilteredResultsStats(filteredResults)
  }, [filteredResults])

  // Toggle row expansion
  const toggleRowExpansion = (productReference: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev)
      if (newSet.has(productReference)) {
        newSet.delete(productReference)
      } else {
        newSet.add(productReference)
      }
      return newSet
    })
  }

  // Export results to CSV
  const exportToCSV = () => {
    if (filteredResults.length === 0) return

    const headers = ['Product Reference', 'Thickness (mm)', 'Fire Resistance', 'Weight (N/m²)', 'Matching Configurations']
    const rows = filteredResults.map(result => [
      result.productReference,
      formatThickness(result.product.thickness),
      formatFireResistance(result.product.fire_resistance),
      result.product.theoretical_floor_weight_N_m2.toString(),
      result.matchingConfigurations.length.toString()
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'composite-decks-products.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-900"></div>
            <span>Loading composite decks database...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="pt-6">
          <div className="text-destructive">
            <strong>Error:</strong> {error}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Current Parameters Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Current Search Parameters
          </CardTitle>
          <CardDescription>
            Results are automatically filtered based on the structural parameters defined above
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-muted-foreground">Span</span>
              <span className="text-lg font-semibold">{formData.span || '0'} m</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-muted-foreground">Live Load</span>
              <span className="text-lg font-semibold">{formData.liveLoad || '0'} kN/m²</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-muted-foreground">Static System</span>
              <span className="text-lg font-semibold capitalize">{formData.staticSystem}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-muted-foreground">Fire Resistance</span>
              <span className="text-lg font-semibold">{formData.fireResistance === 'undefined' ? 'Any' : formData.fireResistance}</span>
            </div>
          </div>
          {(!formData.span || !formData.liveLoad || parseFloat(formData.liveLoad) === 0) && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <p className="text-sm text-amber-800">
                <strong>Note:</strong> Configure span and live load in the structural parameters above to see relevant composite deck options.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Summary */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Search Results
              </CardTitle>
              <CardDescription>
                Composite deck products matching your requirements
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {stats.totalProducts} products
              </Badge>
              <Badge variant="outline">
                {stats.totalMatchingConfigurations} configurations
              </Badge>
              {filteredResults.length > 0 && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={exportToCSV}
                  className="flex items-center gap-1"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Export CSV</span>
                  <span className="sm:hidden">Export</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredResults.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="h-8 w-8 mx-auto mb-2" />
              <p>No composite deck products match your current criteria.</p>
              <p className="text-sm">Try adjusting your requirements or resetting filters.</p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead className="min-w-[200px]">Product Reference</TableHead>
                    <TableHead className="min-w-[100px]">Thickness</TableHead>
                    <TableHead className="min-w-[120px]">Fire Resistance</TableHead>
                    <TableHead className="min-w-[100px]">Weight</TableHead>
                    <TableHead className="min-w-[120px]">Matching Configs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResults.map((result) => (
                    <React.Fragment key={result.productReference}>
                      <TableRow 
                        className="cursor-pointer hover:bg-muted/50" 
                        onClick={() => toggleRowExpansion(result.productReference)}
                      >
                        <TableCell>
                          {expandedRows.has(result.productReference) ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {result.productReference}
                        </TableCell>
                        <TableCell>
                          {formatThickness(result.product.thickness)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            R{result.product.fire_resistance.R}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {result.product.theoretical_floor_weight_N_m2} N/m²
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {result.matchingConfigurations.length} config{result.matchingConfigurations.length !== 1 ? 's' : ''}
                          </Badge>
                        </TableCell>
                      </TableRow>
                      {expandedRows.has(result.productReference) && (
                        <TableRow>
                          <TableCell colSpan={6} className="bg-muted/20 p-4">
                            <div className="space-y-3">
                              <h4 className="font-semibold">Matching Span/Load Configurations:</h4>
                              <div className="grid gap-2">
                                {result.matchingConfigurations.map((config, index) => (
                                  <div 
                                    key={index} 
                                    className="flex items-center gap-4 text-sm bg-background p-3 rounded border"
                                  >
                                    <div>
                                      <strong>Span:</strong> {formatSpan(config.span_m)}
                                    </div>
                                    {config.single_span_capacity_N_m2 && (
                                      <div>
                                        <strong>Single Span:</strong> {formatLoadKN(config.single_span_capacity_N_m2)}
                                      </div>
                                    )}
                                    {config.multiple_spans_capacity_N_m2 && (
                                      <div>
                                        <strong>Multiple Spans:</strong> {formatLoadKN(config.multiple_spans_capacity_N_m2)}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                                <div>
                                  <strong>Concrete Volume:</strong> {result.product.concrete_volume_m3_m2} m³/m²
                                </div>
                                <div>
                                  <strong>Acoustic Performance:</strong> Rw = {result.product.acoustic_performance.Rw_dB} dB
                                </div>
                                <div>
                                  <strong>Fire Classification:</strong> {formatFireResistance(result.product.fire_resistance)}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}