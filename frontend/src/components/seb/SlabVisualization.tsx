'use client';

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { SlabResults, SlabInputData } from '@/types/slab';

interface SlabVisualizationProps {
  results: SlabResults;
  inputData?: SlabInputData;
}

export function SlabVisualization({ results, inputData }: SlabVisualizationProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !inputData) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Dimensions
    const margin = { top: 20, right: 40, bottom: 40, left: 60 };
    const width = 800 - margin.left - margin.right;
    const height = 300 - margin.bottom - margin.top;

    // Slab dimensions in mm
    const slabThickness = inputData.epaisseur_dalle;
    const profileHeight = 58; // COFRAPLUS 60 profile height
    const concreteThickness = slabThickness - profileHeight;
    const scruedThickness = inputData.epaisseur_chape || 0;

    // Scales
    const xScale = d3.scaleLinear()
      .domain([0, 1000]) // 1m width for visualization
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([0, slabThickness + scruedThickness + 20])
      .range([height, 0]);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Define materials and colors
    const materials = {
      steel: { color: '#4a5568', stroke: '#2d3748', name: 'Steel Profile' },
      concrete: { color: '#e2e8f0', stroke: '#94a3b8', name: 'Concrete' },
      screed: { color: '#f1f5f9', stroke: '#cbd5e1', name: 'Screed' }
    };

    // Draw steel profile (simplified corrugated shape)
    const profilePath = d3.path();
    const waveWidth = 175; // mm
    const waveHeight = profileHeight;
    const numWaves = Math.floor(1000 / waveWidth);

    profilePath.moveTo(xScale(0), yScale(0));
    
    for (let i = 0; i <= numWaves; i++) {
      const x1 = i * waveWidth;
      const x2 = x1 + waveWidth / 2;
      const x3 = x1 + waveWidth;
      
      if (i < numWaves) {
        // Wave up
        profilePath.lineTo(xScale(x1 + 20), yScale(waveHeight));
        profilePath.lineTo(xScale(x2 - 20), yScale(waveHeight));
        profilePath.lineTo(xScale(x2 + 20), yScale(0));
        profilePath.lineTo(xScale(x3 - 20), yScale(0));
      }
    }
    
    profilePath.lineTo(xScale(1000), yScale(0));
    profilePath.closePath();

    g.append('path')
      .attr('d', profilePath.toString())
      .attr('fill', materials.steel.color)
      .attr('stroke', materials.steel.stroke)
      .attr('stroke-width', 2);

    // Draw concrete slab
    g.append('rect')
      .attr('x', xScale(0))
      .attr('y', yScale(slabThickness))
      .attr('width', xScale(1000) - xScale(0))
      .attr('height', yScale(profileHeight) - yScale(slabThickness))
      .attr('fill', materials.concrete.color)
      .attr('stroke', materials.concrete.stroke)
      .attr('stroke-width', 1);

    // Add concrete hatch pattern
    const defs = svg.append('defs');
    const pattern = defs.append('pattern')
      .attr('id', 'concrete-hatch')
      .attr('patternUnits', 'userSpaceOnUse')
      .attr('width', 8)
      .attr('height', 8);

    pattern.append('path')
      .attr('d', 'M0,8 L8,0')
      .attr('stroke', '#94a3b8')
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.3);

    g.select('rect')
      .attr('fill', 'url(#concrete-hatch)')
      .attr('fill-opacity', 0.8);

    // Draw screed if present
    if (scruedThickness > 0) {
      g.append('rect')
        .attr('x', xScale(0))
        .attr('y', yScale(slabThickness + scruedThickness))
        .attr('width', xScale(1000) - xScale(0))
        .attr('height', yScale(slabThickness) - yScale(slabThickness + scruedThickness))
        .attr('fill', materials.screed.color)
        .attr('stroke', materials.screed.stroke)
        .attr('stroke-width', 1);
    }

    // Add dimensions
    const dimensionOffset = 15;

    // Slab thickness dimension
    g.append('line')
      .attr('x1', xScale(1020))
      .attr('y1', yScale(0))
      .attr('x2', xScale(1020))
      .attr('y2', yScale(slabThickness + scruedThickness))
      .attr('stroke', '#64748b')
      .attr('stroke-width', 1);

    g.append('text')
      .attr('x', xScale(1030))
      .attr('y', yScale((slabThickness + scruedThickness) / 2))
      .attr('text-anchor', 'start')
      .attr('alignment-baseline', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#475569')
      .text(`${slabThickness + scruedThickness}mm`);

    // Profile height dimension
    g.append('line')
      .attr('x1', xScale(-20))
      .attr('y1', yScale(0))
      .attr('x2', xScale(-20))
      .attr('y2', yScale(profileHeight))
      .attr('stroke', '#64748b')
      .attr('stroke-width', 1);

    g.append('text')
      .attr('x', xScale(-25))
      .attr('y', yScale(profileHeight / 2))
      .attr('text-anchor', 'end')
      .attr('alignment-baseline', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#475569')
      .text(`${profileHeight}mm`);

    // Add axes
    const xAxis = d3.axisBottom(xScale)
      .tickFormat(d => `${d}mm`)
      .ticks(5);

    const yAxis = d3.axisLeft(yScale)
      .tickFormat(d => `${d}mm`)
      .ticks(5);

    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(xAxis)
      .attr('color', '#64748b');

    g.append('g')
      .call(yAxis)
      .attr('color', '#64748b');

    // Add labels
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 35)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#475569')
      .text('Width');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -45)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#475569')
      .text('Height');

    // Add material legend
    const legend = g.append('g')
      .attr('transform', `translate(${width - 150}, 20)`);

    const legendData = [
      { name: 'Steel Profile', color: materials.steel.color },
      { name: 'Concrete', color: materials.concrete.color },
      ...(scruedThickness > 0 ? [{ name: 'Screed', color: materials.screed.color }] : [])
    ];

    legendData.forEach((item, i) => {
      const legendItem = legend.append('g')
        .attr('transform', `translate(0, ${i * 20})`);

      legendItem.append('rect')
        .attr('width', 15)
        .attr('height', 15)
        .attr('fill', item.color)
        .attr('stroke', '#64748b')
        .attr('stroke-width', 1);

      legendItem.append('text')
        .attr('x', 20)
        .attr('y', 12)
        .attr('font-size', '12px')
        .attr('fill', '#475569')
        .text(item.name);
    });

    // Add performance indicators if available
    if (results.phase_mixte) {
      const performance = g.append('g')
        .attr('transform', `translate(20, 20)`);

      const performanceData = [
        { 
          label: 'Deflection', 
          value: `${results.phase_mixte.deformations.fleche.toFixed(1)}mm`,
          status: results.phase_mixte.verifications.fleche.ok
        },
        { 
          label: 'Frequency', 
          value: `${results.phase_mixte.deformations.frequence_propre.toFixed(1)}Hz`,
          status: results.phase_mixte.verifications.vibration.ok
        }
      ];

      performanceData.forEach((item, i) => {
        const perfItem = performance.append('g')
          .attr('transform', `translate(0, ${i * 20})`);

        perfItem.append('circle')
          .attr('cx', 5)
          .attr('cy', 5)
          .attr('r', 4)
          .attr('fill', item.status ? '#10b981' : '#ef4444');

        perfItem.append('text')
          .attr('x', 15)
          .attr('y', 9)
          .attr('font-size', '12px')
          .attr('fill', '#475569')
          .text(`${item.label}: ${item.value}`);
      });
    }

  }, [results, inputData]);

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        width="800"
        height="300"
        className="border border-slate-200 rounded-lg bg-white"
        viewBox="0 0 800 300"
        preserveAspectRatio="xMidYMid meet"
      />
    </div>
  );
}