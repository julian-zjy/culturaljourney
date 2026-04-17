import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { motion } from 'motion/react';

interface WorldMapProps {
  targetLat: number;
  targetLng: number;
  className?: string;
}

export function WorldMap({ targetLat, targetLng, className }: WorldMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [worldData, setWorldData] = useState<any>(null);

  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then((response) => response.json())
      .then((data) => {
        setWorldData(topojson.feature(data, data.objects.countries));
      });
  }, []);

  useEffect(() => {
    if (!worldData || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const width = 600;
    const height = 300;

    svg.selectAll('*').remove();

    const projection = d3.geoEqualEarth()
      .scale(120)
      .translate([width / 2, height / 2]);

    const path = d3.geoPath().projection(projection);

    // Draw countries
    svg.append('g')
      .selectAll('path')
      .data(worldData.features)
      .enter()
      .append('path')
      .attr('d', path as any)
      .attr('fill', '#18181b')
      .attr('stroke', '#27272a')
      .attr('stroke-width', 0.5);

    // Draw target point
    const [x, y] = projection([targetLng, targetLat]) || [0, 0];

    // Ripple effect
    const ripple = svg.append('circle')
      .attr('cx', x)
      .attr('cy', y)
      .attr('r', 0)
      .attr('fill', 'none')
      .attr('stroke', '#fb923c')
      .attr('stroke-width', 2)
      .attr('opacity', 0.8);

    ripple.transition()
      .duration(2000)
      .ease(d3.easeQuadOut)
      .attr('r', 30)
      .attr('opacity', 0)
      .on('end', function repeat() {
        d3.select(this)
          .attr('r', 0)
          .attr('opacity', 0.8)
          .transition()
          .duration(2000)
          .ease(d3.easeQuadOut)
          .attr('r', 30)
          .attr('opacity', 0)
          .on('end', repeat);
      });

    // Target dot
    svg.append('circle')
      .attr('cx', x)
      .attr('cy', y)
      .attr('r', 4)
      .attr('fill', '#fb923c')
      .attr('filter', 'drop-shadow(0 0 8px rgba(251, 146, 60, 0.8))');

  }, [worldData, targetLat, targetLng]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={className}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 600 300"
        className="w-full h-auto"
        style={{ filter: 'drop-shadow(0 0 20px rgba(0,0,0,0.5))' }}
      />
    </motion.div>
  );
}
