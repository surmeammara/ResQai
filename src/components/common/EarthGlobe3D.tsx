import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RiskZone, Incident } from '../../types/crisis';
import { RotateCw, Compass, AlertTriangle, Crosshair, ZoomIn, ZoomOut } from 'lucide-react';

interface EarthGlobe3DProps {
  riskZones: RiskZone[];
  incidents: Incident[];
  userLocation: { lat: number; lng: number; address: string };
  onSelectIncident?: (incident: Incident) => void;
  className?: string;
}

// Simplified continent vector coordinates [lat, lng] for realistic landmasses
const CONTINENT_POLYGONS: [number, number][][] = [
  // North America
  [
    [70, -165], [60, -140], [50, -125], [38, -123], [30, -115], [20, -105], [15, -90], [10, -78],
    [18, -70], [25, -80], [30, -84], [35, -75], [45, -65], [55, -55], [65, -60], [75, -95], [70, -165]
  ],
  // South America
  [
    [12, -75], [8, -60], [-5, -35], [-20, -40], [-35, -55], [-55, -68], [-45, -75], [-20, -70], [-5, -80], [5, -78], [12, -75]
  ],
  // Europe
  [
    [70, 25], [60, 30], [55, 10], [45, -5], [36, -6], [37, 15], [42, 28], [55, 38], [65, 40], [70, 25]
  ],
  // Africa
  [
    [35, -5], [37, 10], [30, 32], [12, 51], [0, 42], [-20, 35], [-34, 20], [-20, 12], [5, 5], [15, -17], [30, -10], [35, -5]
  ],
  // Asia
  [
    [75, 100], [60, 170], [40, 140], [30, 120], [10, 105], [15, 80], [25, 60], [40, 50], [55, 60], [65, 75], [75, 100]
  ],
  // Australia
  [
    [-12, 130], [-15, 145], [-25, 153], [-38, 145], [-35, 115], [-20, 115], [-12, 130]
  ],
  // Indian Subcontinent
  [
    [32, 72], [28, 77], [22, 88], [13, 80], [8, 77], [15, 74], [25, 68], [32, 72]
  ]
];

export const EarthGlobe3D: React.FC<EarthGlobe3DProps> = ({
  riskZones,
  incidents,
  userLocation,
  onSelectIncident,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Rotation angles stored in refs to avoid causing infinite re-render loops in requestAnimationFrame
  const rotationRef = useRef({ lat: userLocation.lat * 0.7, lng: -userLocation.lng });
  const isAutoRotatingRef = useRef(true);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const zoomScaleRef = useRef(1);

  // State for UI buttons only
  const [isAutoRotating, setIsAutoRotating] = useState(true);
  const [hoveredMarker, setHoveredMarker] = useState<{ type: string; title: string; lat: number; lng: number; x: number; y: number; detail: string } | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  // Sync zoom ref
  useEffect(() => {
    zoomScaleRef.current = zoomScale;
  }, [zoomScale]);

  // Sync auto-rotation ref
  const toggleAutoRotate = () => {
    setIsAutoRotating(prev => {
      isAutoRotatingRef.current = !prev;
      return !prev;
    });
  };

  // Focus directly on the active crisis zone
  const focusOnCrisisZone = useCallback(() => {
    rotationRef.current = {
      lat: userLocation.lat * 0.7,
      lng: -userLocation.lng
    };
  }, [userLocation.lat, userLocation.lng]);

  useEffect(() => {
    focusOnCrisisZone();
  }, [focusOnCrisisZone]);

  // Main 3D Sphere Render Loop (Uses requestAnimationFrame without calling setState inside)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let pulseAngle = 0;

    const render = () => {
      pulseAngle += 0.05;

      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;
      const radius = (Math.min(width, height) * 0.38) * zoomScaleRef.current;

      ctx.clearRect(0, 0, width, height);

      // Auto rotation via ref update (Zero React re-render overhead!)
      if (isAutoRotatingRef.current && !isDraggingRef.current) {
        rotationRef.current.lng = (rotationRef.current.lng + 0.18) % 360;
      }

      const rotLatRad = (rotationRef.current.lat * Math.PI) / 180;
      const rotLngRad = (rotationRef.current.lng * Math.PI) / 180;

      // Project spherical (lat, lng) to 2D (x, y, isVisible)
      const project = (latDeg: number, lngDeg: number): { x: number; y: number; z: number; visible: boolean } => {
        const phi = (latDeg * Math.PI) / 180;
        const lambda = (lngDeg * Math.PI) / 180 + rotLngRad;

        // 3D Cartesian on unit sphere
        const x = Math.cos(phi) * Math.sin(lambda);
        const y = -Math.sin(phi);
        const z = Math.cos(phi) * Math.cos(lambda);

        // Tilt latitude
        const y2 = y * Math.cos(rotLatRad) - z * Math.sin(rotLatRad);
        const z2 = y * Math.sin(rotLatRad) + z * Math.cos(rotLatRad);

        return {
          x: cx + x * radius,
          y: cy + y2 * radius,
          z: z2,
          visible: z2 > -0.05
        };
      };

      // 1. Atmospheric Glow / Aura behind sphere
      const auraGrad = ctx.createRadialGradient(cx, cy, radius * 0.85, cx, cy, radius * 1.25);
      auraGrad.addColorStop(0, 'rgba(0, 166, 166, 0.22)');
      auraGrad.addColorStop(0.5, 'rgba(21, 101, 192, 0.12)');
      auraGrad.addColorStop(1, 'rgba(11, 31, 58, 0)');

      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // 2. Earth Globe Body (Deep oceanic sphere)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const oceanGrad = ctx.createRadialGradient(
        cx - radius * 0.35,
        cy - radius * 0.35,
        radius * 0.1,
        cx,
        cy,
        radius
      );
      oceanGrad.addColorStop(0, '#103055');
      oceanGrad.addColorStop(0.65, '#0B1F3A');
      oceanGrad.addColorStop(1, '#051121');

      ctx.fillStyle = oceanGrad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // 3. Graticule (Latitude & Longitude Grid Lines)
      ctx.strokeStyle = 'rgba(0, 166, 166, 0.12)';
      ctx.lineWidth = 1;

      // Latitude parallels (-60 to +60 in 30 deg steps)
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let first = true;
        for (let lng = -180; lng <= 180; lng += 10) {
          const pt = project(lat, lng);
          if (pt.visible) {
            if (first) {
              ctx.moveTo(pt.x, pt.y);
              first = false;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          } else {
            first = true;
          }
        }
        ctx.stroke();
      }

      // Longitude meridians (every 30 deg)
      for (let lng = -180; lng < 180; lng += 30) {
        ctx.beginPath();
        let first = true;
        for (let lat = -80; lat <= 80; lat += 5) {
          const pt = project(lat, lng);
          if (pt.visible) {
            if (first) {
              ctx.moveTo(pt.x, pt.y);
              first = false;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          } else {
            first = true;
          }
        }
        ctx.stroke();
      }

      // 4. Continent Landmasses
      ctx.fillStyle = 'rgba(21, 101, 192, 0.35)';
      ctx.strokeStyle = 'rgba(0, 166, 166, 0.4)';
      ctx.lineWidth = 1.2;

      CONTINENT_POLYGONS.forEach(polygon => {
        ctx.beginPath();
        let visibleCount = 0;
        let started = false;

        polygon.forEach(([lat, lng]) => {
          const pt = project(lat, lng);
          if (pt.visible) {
            visibleCount++;
            if (!started) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
        });

        if (visibleCount > 2) {
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      });

      // 5. Risk Zones Visualization (Glowing Translucent Danger Circles)
      riskZones.forEach(zone => {
        const pt = project(zone.center[0], zone.center[1]);
        if (pt.visible) {
          const pulse = (Math.sin(pulseAngle * 1.5) + 1) / 2;
          const zoneColor = zone.riskLevel === 'CRITICAL' ? '211, 47, 47' :
                            zone.riskLevel === 'HIGH' ? '245, 158, 11' : '0, 166, 166';

          // Outer radiating ring
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 16 + pulse * 10, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${zoneColor}, ${0.5 - pulse * 0.4})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Core zone fill
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${zoneColor}, 0.35)`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${zoneColor}, 0.8)`;
          ctx.stroke();
        }
      });

      // 6. User Location Marker with Radar Beacon
      const userPt = project(userLocation.lat, userLocation.lng);
      if (userPt.visible) {
        const radar = (pulseAngle % (Math.PI * 2)) / (Math.PI * 2);
        
        // Radiating radar pulse
        ctx.beginPath();
        ctx.arc(userPt.x, userPt.y, 6 + radar * 22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 166, 166, ${1 - radar})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Location center dot
        ctx.beginPath();
        ctx.arc(userPt.x, userPt.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#00A6A6';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Label: "LOC"
        ctx.fillStyle = '#E2E8F0';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('LOC', userPt.x + 7, userPt.y - 6);
      }

      // 7. Incident Pins & Markers
      incidents.forEach(inc => {
        const pt = project(inc.location.lat, inc.location.lng);
        if (pt.visible) {
          const isCritical = inc.severity === 'CRITICAL';
          const pinColor = isCritical ? '#D32F2F' : '#F59E0B';

          // Small triangular alert indicator
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(6, 3);
          ctx.lineTo(-6, 3);
          ctx.closePath();
          ctx.fillStyle = pinColor;
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Exclamation point inside
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 7px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', 0, 1);
          ctx.restore();
        }
      });

      // Sphere Rim / Edge Shading & Atmosphere Highlight
      const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.88, cx, cy, radius);
      rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
      rimGrad.addColorStop(0.85, 'rgba(11, 31, 58, 0.4)');
      rimGrad.addColorStop(1, 'rgba(0, 166, 166, 0.6)');

      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // Restore clip

      // Orbiting Satellite Trajectory Arc
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * 1.2, radius * 0.45, (pulseAngle * 0.05) % (Math.PI * 2), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 166, 166, 0.2)';
      ctx.setLineDash([4, 6]);
      ctx.stroke();

      // Satellite blip
      const satT = pulseAngle * 0.8;
      const satX = cx + Math.cos(satT) * radius * 1.2;
      const satY = cy + Math.sin(satT) * radius * 0.45;
      ctx.beginPath();
      ctx.arc(satX, satY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#00A6A6';
      ctx.fill();
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [riskZones, incidents, userLocation]);

  // Handle Drag to Rotate
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) {
      // Check hover on canvas
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const radius = (Math.min(canvas.width, canvas.height) * 0.38) * zoomScaleRef.current;

      const rotLatRad = (rotationRef.current.lat * Math.PI) / 180;
      const rotLngRad = (rotationRef.current.lng * Math.PI) / 180;

      let found = false;
      incidents.forEach(inc => {
        const phi = (inc.location.lat * Math.PI) / 180;
        const lambda = (inc.location.lng * Math.PI) / 180 + rotLngRad;
        const x = Math.cos(phi) * Math.sin(lambda);
        const y = -Math.sin(phi);
        const z = Math.cos(phi) * Math.cos(lambda);
        const y2 = y * Math.cos(rotLatRad) - z * Math.sin(rotLatRad);
        const z2 = y * Math.sin(rotLatRad) + z * Math.cos(rotLatRad);

        if (z2 > 0) {
          const ptX = cx + x * radius;
          const ptY = cy + y2 * radius;
          const dist = Math.hypot(mouseX - ptX, mouseY - ptY);
          if (dist < 15) {
            setHoveredMarker({
              type: 'Incident',
              title: inc.title,
              lat: inc.location.lat,
              lng: inc.location.lng,
              x: ptX,
              y: ptY,
              detail: `${inc.severity} Severity • ${inc.hazardType}`
            });
            found = true;
          }
        }
      });

      if (!found && hoveredMarker !== null) setHoveredMarker(null);
      return;
    }

    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;

    rotationRef.current = {
      lat: Math.max(-65, Math.min(65, rotationRef.current.lat - dy * 0.4)),
      lng: (rotationRef.current.lng + dx * 0.4) % 360
    };

    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Touch Support
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      isDraggingRef.current = true;
      dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartRef.current.x;
    const dy = e.touches[0].clientY - dragStartRef.current.y;

    rotationRef.current = {
      lat: Math.max(-65, Math.min(65, rotationRef.current.lat - dy * 0.4)),
      lng: (rotationRef.current.lng + dx * 0.4) % 360
    };

    dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = () => {
    isDraggingRef.current = false;
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-[360px] md:h-[420px] rounded-2xl overflow-hidden bg-gradient-to-b from-[#071322] via-[#0B1F3A] to-[#0A182B] border border-[#1E3A5F]/60 shadow-xl ${className}`}
    >
      {/* Background GIS Grid Pattern Overlay */}
      <div 
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(0, 166, 166, 0.15) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 166, 166, 0.15) 1px, transparent 1px)
          `,
          backgroundSize: '32px 32px'
        }}
      />

      {/* Top HUD Telemetry Banner */}
      <div className="absolute top-3 left-4 right-4 flex items-center justify-between pointer-events-none z-10 text-[11px] text-[#A0AEC0] font-mono">
        <div className="flex items-center gap-2 bg-[#0B1F3A]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#1E3A5F]">
          <span className="w-2 h-2 rounded-full bg-[#00A6A6] animate-ping" />
          <span className="text-white font-semibold tracking-wider">RESQAI SATELLITE HUD</span>
          <span className="text-[#64748B]">|</span>
          <span className="text-[#00A6A6]">EARTH INTEL v3.4</span>
        </div>

        <div className="hidden sm:flex items-center gap-3 bg-[#0B1F3A]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#1E3A5F]">
          <span>LAT: <strong className="text-white">{userLocation.lat.toFixed(2)}°N</strong></span>
          <span>LON: <strong className="text-white">{userLocation.lng.toFixed(2)}°W</strong></span>
          <span className="text-[#D32F2F] font-semibold flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> {riskZones.length} RISK ZONES
          </span>
        </div>
      </div>

      {/* Interactive 3D Canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={500}
        className="w-full h-full cursor-grab active:cursor-grabbing block"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />

      {/* Floating Marker Tooltip on Hover */}
      {hoveredMarker && (
        <div
          className="absolute z-20 pointer-events-none bg-[#0B1F3A]/95 text-white p-2.5 rounded-lg border border-[#00A6A6] shadow-2xl text-xs backdrop-blur-md max-w-xs transform -translate-x-1/2 -translate-y-full mb-3"
          style={{ left: hoveredMarker.x, top: hoveredMarker.y }}
        >
          <div className="font-bold text-[#00A6A6] flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5" />
            {hoveredMarker.title}
          </div>
          <div className="text-[11px] text-[#CBD5E1] mt-0.5">{hoveredMarker.detail}</div>
          <div className="text-[10px] text-[#94A3B8] font-mono mt-1">
            Coord: {hoveredMarker.lat.toFixed(4)}, {hoveredMarker.lng.toFixed(4)}
          </div>
        </div>
      )}

      {/* Bottom Control Bar */}
      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <button
            onClick={toggleAutoRotate}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              isAutoRotating 
                ? 'bg-[#00A6A6]/20 border-[#00A6A6] text-[#00E5E5]' 
                : 'bg-[#0B1F3A]/80 border-[#1E3A5F] text-[#94A3B8] hover:text-white'
            }`}
            title="Toggle Earth Auto-Rotation"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
            <span>{isAutoRotating ? 'Auto-Orbit ON' : 'Paused'}</span>
          </button>

          <button
            onClick={focusOnCrisisZone}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#0B1F3A]/80 border border-[#1E3A5F] text-[#94A3B8] hover:text-white hover:border-[#00A6A6] transition-colors"
            title="Recenter on Local Disaster Area"
          >
            <Compass className="w-3.5 h-3.5 text-[#00A6A6]" />
            <span>Focus Incident Area</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 bg-[#0B1F3A]/85 backdrop-blur-md px-2 py-1 rounded-md border border-[#1E3A5F]">
          <button
            onClick={() => setZoomScale(prev => Math.min(1.4, prev + 0.1))}
            className="p-1 text-[#94A3B8] hover:text-white transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-[#CBD5E1] px-1">{Math.round(zoomScale * 100)}%</span>
          <button
            onClick={() => setZoomScale(prev => Math.max(0.7, prev - 0.1))}
            className="p-1 text-[#94A3B8] hover:text-white transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
