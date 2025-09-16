// D3.js visualization components for beam structural analysis
// Specialized drawing functions for static model, cross-sections, and force diagrams

import * as d3 from 'd3';
import { D3Viewer } from './d3-integration';

export interface BeamStaticModelData {
  nodes: Array<{
    id: number;
    x: number;
    y: number;
    support_type: string | null;
    reactions?: { [key: string]: number };
  }>;
  elements: Array<{
    id: number;
    start_node: number;
    end_node: number;
    length: number;
    element_type: string;
    properties?: { [key: string]: string | number | boolean };
  }>;
  loads: Array<{
    id: number;
    load_type: string;
    position: number;
    magnitude: number;
    end_position?: number;
    load_case: string;
  }>;
  span: number;
  load_case: string;
}

export interface BeamSectionData {
  section_type: string;
  profile_type?: string;
  profile_name?: string;
  geometry: { [key: string]: number };
  properties: { [key: string]: string | number | boolean };
  reinforcement?: Array<{
    n_bars: number;
    diameter: number;
    z_position: number;
    area: number;
  }>;
}

export interface BeamDesignData {
  ratios: { [combination: string]: {
    x: number[];
    y: number[];
    max_ratio: number;
    max_position: number;
  }};
  forces: { [key: string]: { [key: string]: number }};
  capacities: { [key: string]: { [key: string]: number }};
  status: { [combination: string]: {
    ratio: number;
    status: string;
    margin: number;
  }};
}

export interface BeamResultsData {
  combinations: string[];
  diagrams: { [combination: string]: {
    [diagram_type: string]: {
      x: number[];
      y: number[];
      unit: string;
    };
  }};
}

export class BeamD3Visualizer extends D3Viewer {
  private loadCaseColors: { [key: string]: string } = {
    'G': '#2563eb',      // Blue for permanent loads
    'Q1': '#dc2626',     // Red for variable loads
    'Q2': '#ea580c',     // Orange for additional variable loads
    'W': '#10b981',      // Green for wind loads
    'S': '#8b5cf6'       // Purple for snow loads
  };

  private supportSymbolSize = 20;
  private loadArrowScale = 0.1;

  /**
   * Draw beam static model with supports and loads
   */
  drawStaticModel(data: BeamStaticModelData): void {
    if (!this.svg || !this.mainGroup) return;

    // Clear existing content
    this.curvesGroup?.selectAll('*').remove();

    // Set up scales
    const span = data.span;
    const padding = span * 0.2;
    const xScale = d3.scaleLinear()
      .domain([0, span])
      .range([this.config.margin.left + padding, this.width - this.config.margin.right - padding]);

    const yScale = d3.scaleLinear()
      .domain([-2, 2])
      .range([this.height - this.config.margin.bottom - 50, this.config.margin.top + 50]);

    // Draw beam element
    this.drawBeamElement(data.elements[0], data.nodes, xScale, yScale);

    // Draw supports
    data.nodes.forEach(node => {
      this.drawSupport(node, xScale, yScale);
    });

    // Draw loads for current load case
    const currentLoads = data.loads.filter(load => load.load_case === data.load_case);
    currentLoads.forEach(load => {
      this.drawLoad(load, xScale, yScale);
    });

    // Add labels
    this.addStaticModelLabels(xScale, yScale, span);
  }

  private drawBeamElement(
    element: BeamStaticModelData['elements'][0],
    nodes: BeamStaticModelData['nodes'],
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>
  ): void {
    const startNode = nodes.find(n => n.id === element.start_node);
    const endNode = nodes.find(n => n.id === element.end_node);

    if (!startNode || !endNode) return;

    // Draw beam as thick line
    this.curvesGroup!
      .append('line')
      .attr('x1', xScale(startNode.x))
      .attr('y1', yScale(startNode.y))
      .attr('x2', xScale(endNode.x))
      .attr('y2', yScale(endNode.y))
      .attr('stroke', '#374151')
      .attr('stroke-width', 8)
      .attr('stroke-linecap', 'round');

    // Add beam centerline
    this.curvesGroup!
      .append('line')
      .attr('x1', xScale(startNode.x))
      .attr('y1', yScale(startNode.y))
      .attr('x2', xScale(endNode.x))
      .attr('y2', yScale(endNode.y))
      .attr('stroke', '#6b7280')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '5,5');
  }

  private drawSupport(
    node: BeamStaticModelData['nodes'][0],
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>
  ): void {
    const x = xScale(node.x);
    const y = yScale(node.y);
    const size = this.supportSymbolSize;

    const supportGroup = this.curvesGroup!
      .append('g')
      .attr('class', 'support-symbol');

    switch (node.support_type?.toLowerCase()) {
      case 'fixed':
        // Fixed support - hatched rectangle
        supportGroup.append('rect')
          .attr('x', x - size/4)
          .attr('y', y)
          .attr('width', size/2)
          .attr('height', size)
          .attr('fill', '#374151')
          .attr('stroke', '#1f2937')
          .attr('stroke-width', 2);

        // Hatch pattern
        for (let i = 0; i < 4; i++) {
          supportGroup.append('line')
            .attr('x1', x - size/4 + i * size/8)
            .attr('y1', y)
            .attr('x2', x - size/4 + i * size/8 + size/8)
            .attr('y2', y + size)
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 1);
        }
        break;

      case 'hinged':
        // Hinged support - triangle
        supportGroup.append('path')
          .attr('d', d3.symbol().type(d3.symbolTriangle).size(size * size))
          .attr('transform', `translate(${x}, ${y + size/2}) rotate(180)`)
          .attr('fill', '#374151')
          .attr('stroke', '#1f2937')
          .attr('stroke-width', 2);

        // Pin circle
        supportGroup.append('circle')
          .attr('cx', x)
          .attr('cy', y)
          .attr('r', 3)
          .attr('fill', '#ffffff')
          .attr('stroke', '#1f2937')
          .attr('stroke-width', 2);
        break;

      case 'roll':
        // Roller support - triangle with rollers
        supportGroup.append('path')
          .attr('d', d3.symbol().type(d3.symbolTriangle).size(size * size))
          .attr('transform', `translate(${x}, ${y + size/2}) rotate(180)`)
          .attr('fill', '#374151')
          .attr('stroke', '#1f2937')
          .attr('stroke-width', 2);

        // Rollers
        for (let i = -1; i <= 1; i++) {
          supportGroup.append('circle')
            .attr('cx', x + i * 8)
            .attr('cy', y + size - 4)
            .attr('r', 4)
            .attr('fill', '#6b7280')
            .attr('stroke', '#1f2937')
            .attr('stroke-width', 1);
        }
        break;
    }
  }

  private drawLoad(
    load: BeamStaticModelData['loads'][0],
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>
  ): void {
    const color = this.loadCaseColors[load.load_case] || '#6b7280';
    const isUpward = load.magnitude > 0;
    
    if (load.load_type === 'distributed') {
      this.drawDistributedLoad(load, xScale, yScale, color, isUpward);
    } else if (load.load_type === 'point') {
      this.drawPointLoad(load, xScale, yScale, color, isUpward);
    }
  }

  private drawDistributedLoad(
    load: BeamStaticModelData['loads'][0],
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>,
    color: string,
    isUpward: boolean
  ): void {
    const startX = xScale(load.position);
    const endX = xScale(load.end_position || load.position);
    const baseY = yScale(0);
    const arrowLength = Math.min(50, Math.abs(load.magnitude) * this.loadArrowScale);
    const arrowY = isUpward ? baseY - arrowLength - 10 : baseY + arrowLength + 10;

    // Load distribution rectangle
    const loadGroup = this.curvesGroup!.append('g').attr('class', 'distributed-load');

    loadGroup.append('rect')
      .attr('x', startX)
      .attr('y', isUpward ? arrowY : baseY)
      .attr('width', endX - startX)
      .attr('height', arrowLength)
      .attr('fill', color)
      .attr('fill-opacity', 0.3)
      .attr('stroke', color)
      .attr('stroke-width', 1);

    // Arrow pattern
    const numArrows = Math.max(3, Math.floor((endX - startX) / 30));
    for (let i = 0; i <= numArrows; i++) {
      const x = startX + (endX - startX) * (i / numArrows);
      this.drawArrow(x, baseY, x, arrowY, color, loadGroup);
    }

    // Load magnitude label
    loadGroup.append('text')
      .attr('x', (startX + endX) / 2)
      .attr('y', arrowY + (isUpward ? -5 : arrowLength + 15))
      .attr('text-anchor', 'middle')
      .attr('fill', color)
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .text(`${Math.abs(load.magnitude).toFixed(1)} kN/m`);
  }

  private drawPointLoad(
    load: BeamStaticModelData['loads'][0],
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>,
    color: string,
    isUpward: boolean
  ): void {
    const x = xScale(load.position);
    const baseY = yScale(0);
    const arrowLength = Math.min(60, Math.abs(load.magnitude) * this.loadArrowScale);
    const arrowY = isUpward ? baseY - arrowLength - 10 : baseY + arrowLength + 10;

    const loadGroup = this.curvesGroup!.append('g').attr('class', 'point-load');

    // Draw arrow
    this.drawArrow(x, baseY, x, arrowY, color, loadGroup, 3);

    // Load magnitude label
    loadGroup.append('text')
      .attr('x', x)
      .attr('y', arrowY + (isUpward ? -5 : 15))
      .attr('text-anchor', 'middle')
      .attr('fill', color)
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .text(`${Math.abs(load.magnitude).toFixed(1)} kN`);
  }

  private drawArrow(
    x1: number, y1: number, x2: number, y2: number,
    color: string,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    strokeWidth: number = 2
  ): void {
    // Arrow shaft
    parent.append('line')
      .attr('x1', x1)
      .attr('y1', y1)
      .attr('x2', x2)
      .attr('y2', y2)
      .attr('stroke', color)
      .attr('stroke-width', strokeWidth)
      .attr('marker-end', 'url(#arrowhead)');

    // Ensure arrowhead marker exists
    this.ensureArrowheadMarker(color);
  }

  private ensureArrowheadMarker(color: string): void {
    if (!this.svg!.select('defs').node()) {
      this.svg!.append('defs');
    }

    const defs = this.svg!.select('defs');
    const markerId = 'arrowhead';

    if (!defs.select(`#${markerId}`).node()) {
      defs.append('marker')
        .attr('id', markerId)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 8)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', color);
    }
  }

  private addStaticModelLabels(
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>,
    span: number
  ): void {
    // Span dimension
    const dimY = yScale(-1.5);
    
    this.curvesGroup!.append('line')
      .attr('x1', xScale(0))
      .attr('y1', dimY)
      .attr('x2', xScale(span))
      .attr('y2', dimY)
      .attr('stroke', '#6b7280')
      .attr('stroke-width', 1);

    // Dimension end marks
    [0, span].forEach(x => {
      this.curvesGroup!.append('line')
        .attr('x1', xScale(x))
        .attr('y1', dimY - 5)
        .attr('x2', xScale(x))
        .attr('y2', dimY + 5)
        .attr('stroke', '#6b7280')
        .attr('stroke-width', 1);
    });

    // Span label
    this.curvesGroup!.append('text')
      .attr('x', xScale(span / 2))
      .attr('y', dimY - 10)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .text(`L = ${span.toFixed(1)} m`);
  }

  /**
   * Draw cross-section geometry
   */
  drawCrossSection(data: BeamSectionData): void {
    if (!this.svg || !this.mainGroup) return;

    this.curvesGroup?.selectAll('*').remove();

    const sectionGroup = this.curvesGroup!.append('g').attr('class', 'cross-section');

    switch (data.section_type) {
      case 'steel':
        this.drawSteelSection(data, sectionGroup);
        break;
      case 'concrete':
        this.drawConcreteSection(data, sectionGroup);
        break;
      case 'timber':
        this.drawTimberSection(data, sectionGroup);
        break;
    }
  }

  private drawSteelSection(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>
  ): void {
    const { h, b, t_w, t_f, r } = data.geometry;
    const scale = Math.min(this.width, this.height) / Math.max(h, b) * 0.6;
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    // Transform dimensions to pixels
    const H = h * scale;
    const B = b * scale;
    const TW = t_w * scale;
    const TF = t_f * scale;
    const R = r * scale;

    // Draw I-beam profile
    const path = d3.path();
    
    // Top flange
    path.moveTo(centerX - B/2, centerY - H/2);
    path.lineTo(centerX + B/2, centerY - H/2);
    path.lineTo(centerX + B/2, centerY - H/2 + TF);
    path.lineTo(centerX + TW/2 + R, centerY - H/2 + TF);
    
    // Web connection with radius
    path.arcTo(centerX + TW/2, centerY - H/2 + TF, centerX + TW/2, centerY - H/2 + TF + R, R);
    path.lineTo(centerX + TW/2, centerY + H/2 - TF - R);
    path.arcTo(centerX + TW/2, centerY + H/2 - TF, centerX + TW/2 + R, centerY + H/2 - TF, R);
    
    // Bottom flange
    path.lineTo(centerX + B/2, centerY + H/2 - TF);
    path.lineTo(centerX + B/2, centerY + H/2);
    path.lineTo(centerX - B/2, centerY + H/2);
    path.lineTo(centerX - B/2, centerY + H/2 - TF);
    path.lineTo(centerX - TW/2 - R, centerY + H/2 - TF);
    
    // Other side
    path.arcTo(centerX - TW/2, centerY + H/2 - TF, centerX - TW/2, centerY + H/2 - TF - R, R);
    path.lineTo(centerX - TW/2, centerY - H/2 + TF + R);
    path.arcTo(centerX - TW/2, centerY - H/2 + TF, centerX - TW/2 - R, centerY - H/2 + TF, R);
    path.lineTo(centerX - B/2, centerY - H/2 + TF);
    path.closePath();

    parent.append('path')
      .attr('d', path.toString())
      .attr('fill', '#e5e7eb')
      .attr('stroke', '#374151')
      .attr('stroke-width', 2);

    // Add dimensions
    this.addSteelSectionDimensions(data, parent, centerX, centerY, scale);
  }

  private drawConcreteSection(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>
  ): void {
    const { b, h } = data.geometry;
    const scale = Math.min(this.width, this.height) / Math.max(h, b) * 0.6;
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    const B = b * scale;
    const H = h * scale;

    // Draw concrete section
    parent.append('rect')
      .attr('x', centerX - B/2)
      .attr('y', centerY - H/2)
      .attr('width', B)
      .attr('height', H)
      .attr('fill', '#f3f4f6')
      .attr('stroke', '#374151')
      .attr('stroke-width', 2);

    // Add hatching pattern for concrete
    this.addConcreteHatching(parent, centerX - B/2, centerY - H/2, B, H);

    // Draw reinforcement if available
    if (data.reinforcement) {
      this.drawReinforcement(data, parent, centerX, centerY, scale);
    }

    // Add dimensions
    this.addConcreteSectionDimensions(data, parent, centerX, centerY, scale);
  }

  private drawTimberSection(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>
  ): void {
    const { b, h } = data.geometry;
    const scale = Math.min(this.width, this.height) / Math.max(h, b) * 0.6;
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    const B = b * scale;
    const H = h * scale;

    // Draw timber section
    parent.append('rect')
      .attr('x', centerX - B/2)
      .attr('y', centerY - H/2)
      .attr('width', B)
      .attr('height', H)
      .attr('fill', '#fef3c7')
      .attr('stroke', '#92400e')
      .attr('stroke-width', 2);

    // Add wood grain pattern
    this.addWoodGrainPattern(parent, centerX - B/2, centerY - H/2, B, H);

    // Add dimensions
    this.addTimberSectionDimensions(data, parent, centerX, centerY, scale);
  }

  private addConcreteHatching(
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    x: number, y: number, width: number, height: number
  ): void {
    const spacing = 15;
    for (let i = -width; i < width + height; i += spacing) {
      parent.append('line')
        .attr('x1', x + i)
        .attr('y1', y)
        .attr('x2', x + i + height)
        .attr('y2', y + height)
        .attr('stroke', '#9ca3af')
        .attr('stroke-width', 1)
        .attr('opacity', 0.5)
        .attr('clip-path', `polygon(${x}px ${y}px, ${x + width}px ${y}px, ${x + width}px ${y + height}px, ${x}px ${y + height}px)`);
    }
  }

  private addWoodGrainPattern(
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    x: number, y: number, width: number, height: number
  ): void {
    const numLines = 5;
    for (let i = 1; i < numLines; i++) {
      const yPos = y + (height * i / numLines);
      parent.append('line')
        .attr('x1', x)
        .attr('y1', yPos)
        .attr('x2', x + width)
        .attr('y2', yPos)
        .attr('stroke', '#d97706')
        .attr('stroke-width', 1)
        .attr('opacity', 0.3);
    }
  }

  private drawReinforcement(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    centerX: number, centerY: number, scale: number
  ): void {
    if (!data.reinforcement) return;

    data.reinforcement.forEach(rebar => {
      const y = centerY + data.geometry.h * scale / 2 - rebar.z_position * scale;
      const spacing = data.geometry.b * scale / (rebar.n_bars + 1);

      for (let i = 1; i <= rebar.n_bars; i++) {
        const x = centerX - data.geometry.b * scale / 2 + i * spacing;
        parent.append('circle')
          .attr('cx', x)
          .attr('cy', y)
          .attr('r', rebar.diameter * scale / 2)
          .attr('fill', '#374151')
          .attr('stroke', '#1f2937')
          .attr('stroke-width', 1);
      }
    });
  }

  private addSteelSectionDimensions(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    centerX: number, centerY: number, scale: number
  ): void {
    const { h, b } = data.geometry;
    const H = h * scale;
    const B = b * scale;

    // Height dimension
    parent.append('text')
      .attr('x', centerX + B/2 + 30)
      .attr('y', centerY)
      .attr('text-anchor', 'start')
      .attr('alignment-baseline', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '12px')
      .text(`h = ${(h * 1000).toFixed(0)} mm`);

    // Width dimension
    parent.append('text')
      .attr('x', centerX)
      .attr('y', centerY - H/2 - 20)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '12px')
      .text(`b = ${(b * 1000).toFixed(0)} mm`);

    // Profile name
    parent.append('text')
      .attr('x', centerX)
      .attr('y', centerY + H/2 + 30)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .text(data.profile_name || 'Steel Section');
  }

  private addConcreteSectionDimensions(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    centerX: number, centerY: number, scale: number
  ): void {
    const { b, h } = data.geometry;
    const B = b * scale;
    const H = h * scale;

    // Height dimension
    parent.append('text')
      .attr('x', centerX + B/2 + 30)
      .attr('y', centerY)
      .attr('text-anchor', 'start')
      .attr('alignment-baseline', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '12px')
      .text(`h = ${(h * 100).toFixed(0)} cm`);

    // Width dimension
    parent.append('text')
      .attr('x', centerX)
      .attr('y', centerY - H/2 - 20)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '12px')
      .text(`b = ${(b * 100).toFixed(0)} cm`);

    // Section title
    parent.append('text')
      .attr('x', centerX)
      .attr('y', centerY + H/2 + 30)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .text('RC Section');
  }

  private addTimberSectionDimensions(
    data: BeamSectionData,
    parent: d3.Selection<SVGGElement, unknown, null, undefined>,
    centerX: number, centerY: number, scale: number
  ): void {
    const { b, h } = data.geometry;
    const B = b * scale;
    const H = h * scale;

    // Height dimension
    parent.append('text')
      .attr('x', centerX + B/2 + 30)
      .attr('y', centerY)
      .attr('text-anchor', 'start')
      .attr('alignment-baseline', 'middle')
      .attr('fill', '#92400e')
      .attr('font-size', '12px')
      .text(`h = ${(h * 100).toFixed(0)} cm`);

    // Width dimension
    parent.append('text')
      .attr('x', centerX)
      .attr('y', centerY - H/2 - 20)
      .attr('text-anchor', 'middle')
      .attr('fill', '#92400e')
      .attr('font-size', '12px')
      .text(`b = ${(b * 100).toFixed(0)} cm`);

    // Section title
    parent.append('text')
      .attr('x', centerX)
      .attr('y', centerY + H/2 + 30)
      .attr('text-anchor', 'middle')
      .attr('fill', '#92400e')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .text('Timber Section');
  }

  /**
   * Draw design check ratio curves
   */
  drawDesignCheck(data: BeamDesignData, combination: string = 'ULS'): void {
    if (!this.svg || !this.mainGroup || !data.ratios[combination]) return;

    this.curvesGroup?.selectAll('*').remove();

    const ratioData = data.ratios[combination];
    const margin = this.config.margin;

    // Set up scales
    const xScale = d3.scaleLinear()
      .domain(d3.extent(ratioData.x) as [number, number])
      .range([margin.left, this.width - margin.right]);

    const yExtent = d3.extent(ratioData.y) as [number, number];
    const yMax = Math.max(Math.abs(yExtent[0]), Math.abs(yExtent[1]), 1.2);
    const yScale = d3.scaleLinear()
      .domain([-yMax, yMax])
      .range([this.height - margin.bottom, margin.top]);

    // Draw axes
    this.drawAxes(xScale, yScale, 'Position (m)', 'Utilization Ratio');

    // Draw ratio curve
    const line = d3.line<number>()
      .x((_, i) => xScale(ratioData.x[i]))
      .y(d => yScale(d))
      .curve(d3.curveMonotoneX);

    const ratioStatus = data.status[combination];
    const curveColor = ratioStatus?.status === 'pass' ? '#059669' : '#dc2626';

    this.curvesGroup!
      .append('path')
      .datum(ratioData.y)
      .attr('d', line)
      .attr('fill', 'none')
      .attr('stroke', curveColor)
      .attr('stroke-width', 3);

    // Fill area for ratios > 1.0 (overstress)
    const area = d3.area<number>()
      .x((_, i) => xScale(ratioData.x[i]))
      .y0(yScale(1))
      .y1(d => yScale(d))
      .curve(d3.curveMonotoneX);

    this.curvesGroup!
      .append('path')
      .datum(ratioData.y.map(y => Math.max(y, 1)))
      .attr('d', area)
      .attr('fill', '#fca5a5')
      .attr('opacity', 0.3);

    // Draw unity line (ratio = 1.0)
    this.curvesGroup!
      .append('line')
      .attr('x1', xScale(ratioData.x[0]))
      .attr('y1', yScale(1))
      .attr('x2', xScale(ratioData.x[ratioData.x.length - 1]))
      .attr('y2', yScale(1))
      .attr('stroke', '#ef4444')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5');

    // Highlight maximum ratio point
    const maxIndex = ratioData.y.indexOf(ratioData.max_ratio);
    this.curvesGroup!
      .append('circle')
      .attr('cx', xScale(ratioData.x[maxIndex]))
      .attr('cy', yScale(ratioData.max_ratio))
      .attr('r', 6)
      .attr('fill', curveColor)
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2);

    // Add max ratio label
    this.curvesGroup!
      .append('text')
      .attr('x', xScale(ratioData.x[maxIndex]))
      .attr('y', yScale(ratioData.max_ratio) - 15)
      .attr('text-anchor', 'middle')
      .attr('fill', curveColor)
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .text(`${ratioData.max_ratio.toFixed(3)}`);
  }

  /**
   * Draw force diagrams (moment, shear, etc.)
   */
  drawForceResults(data: BeamResultsData, combination: string = 'ULS', diagramType: string = 'moment'): void {
    if (!this.svg || !this.mainGroup) return;
    if (!data.diagrams[combination] || !data.diagrams[combination][diagramType]) return;

    this.curvesGroup?.selectAll('*').remove();

    const diagramData = data.diagrams[combination][diagramType];
    const margin = this.config.margin;

    // Set up scales
    const xScale = d3.scaleLinear()
      .domain(d3.extent(diagramData.x) as [number, number])
      .range([margin.left, this.width - margin.right]);

    const yExtent = d3.extent(diagramData.y) as [number, number];
    const yMax = Math.max(Math.abs(yExtent[0]), Math.abs(yExtent[1]));
    const yScale = d3.scaleLinear()
      .domain([-yMax * 1.1, yMax * 1.1])
      .range([this.height - margin.bottom, margin.top]);

    // Draw axes
    const yAxisLabel = `${diagramType.charAt(0).toUpperCase() + diagramType.slice(1)} (${diagramData.unit})`;
    this.drawAxes(xScale, yScale, 'Position (m)', yAxisLabel);

    // Draw force diagram
    const line = d3.line<number>()
      .x((_, i) => xScale(diagramData.x[i]))
      .y(d => yScale(d))
      .curve(d3.curveLinear);

    // Fill area
    const area = d3.area<number>()
      .x((_, i) => xScale(diagramData.x[i]))
      .y0(yScale(0))
      .y1(d => yScale(d))
      .curve(d3.curveLinear);

    this.curvesGroup!
      .append('path')
      .datum(diagramData.y)
      .attr('d', area)
      .attr('fill', '#3b82f6')
      .attr('opacity', 0.3);

    this.curvesGroup!
      .append('path')
      .datum(diagramData.y)
      .attr('d', line)
      .attr('fill', 'none')
      .attr('stroke', '#1d4ed8')
      .attr('stroke-width', 2);

    // Add zero line
    this.curvesGroup!
      .append('line')
      .attr('x1', xScale(diagramData.x[0]))
      .attr('y1', yScale(0))
      .attr('x2', xScale(diagramData.x[diagramData.x.length - 1]))
      .attr('y2', yScale(0))
      .attr('stroke', '#374151')
      .attr('stroke-width', 1);

    // Highlight extreme values
    const maxValue = Math.max(...diagramData.y.map(Math.abs));
    diagramData.y.forEach((value, i) => {
      if (Math.abs(value) === maxValue) {
        this.curvesGroup!
          .append('circle')
          .attr('cx', xScale(diagramData.x[i]))
          .attr('cy', yScale(value))
          .attr('r', 4)
          .attr('fill', '#1d4ed8')
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 2);

        this.curvesGroup!
          .append('text')
          .attr('x', xScale(diagramData.x[i]))
          .attr('y', yScale(value) + (value > 0 ? -10 : 20))
          .attr('text-anchor', 'middle')
          .attr('fill', '#1d4ed8')
          .attr('font-size', '11px')
          .attr('font-weight', 'bold')
          .text(`${value.toFixed(1)}`);
      }
    });
  }

  private drawAxes(
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>,
    xLabel: string,
    yLabel: string
  ): void {
    // X axis
    this.curvesGroup!
      .append('g')
      .attr('transform', `translate(0, ${this.height - this.config.margin.bottom})`)
      .call(d3.axisBottom(xScale))
      .append('text')
      .attr('x', this.width / 2)
      .attr('y', 35)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '12px')
      .text(xLabel);

    // Y axis
    this.curvesGroup!
      .append('g')
      .attr('transform', `translate(${this.config.margin.left}, 0)`)
      .call(d3.axisLeft(yScale))
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -this.height / 2)
      .attr('y', -35)
      .attr('text-anchor', 'middle')
      .attr('fill', '#374151')
      .attr('font-size', '12px')
      .text(yLabel);
  }
}