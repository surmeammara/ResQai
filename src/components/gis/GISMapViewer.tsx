import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Facility,
  Incident,
  RescueTeam,
  RiskZone,
  SOSRequest,
} from '../../types/crisis';
import {
  Crosshair,
  Layers,
  Maximize2,
  Navigation,
  Route,
  X,
} from 'lucide-react';

interface GISMapViewerProps {
  riskZones: RiskZone[];
  incidents: Incident[];
  sosRequests: SOSRequest[];
  rescueTeams: RescueTeam[];
  facilities: Facility[];
  userLocation: { lat: number; lng: number; address: string; locationName: string };
  initialFocus?: { type: string; id: string } | null;
  onOpenFullScreen?: () => void;
  isFullScreenMode?: boolean;
  className?: string;
  onSelectSOS?: (sosId: string) => void;
}

type MapTileMode = 'street' | 'satellite' | 'terrain';

interface ComputedRoute {
  fromLabel: string;
  toLabel: string;
  distanceKm: number;
  durationMin: number;
  source: 'osrm' | 'estimate';
  coordinates: Array<[number, number]>;
}

const REGION_PRESETS: Array<{ id: string; label: string; lat: number; lng: number; zoom: number }> = [
  { id: 'mh', label: 'Maharashtra', lat: 18.85, lng: 74.6, zoom: 7 },
  { id: 'mumbai', label: 'Mumbai', lat: 19.076, lng: 72.8777, zoom: 11 },
  { id: 'pune', label: 'Pune', lat: 18.5204, lng: 73.8567, zoom: 12 },
  { id: 'chiplun', label: 'Chiplun', lat: 17.5323, lng: 73.5186, zoom: 12 },
  { id: 'kolhapur', label: 'Kolhapur', lat: 16.705, lng: 74.2433, zoom: 12 },
  { id: 'nashik', label: 'Nashik', lat: 19.9975, lng: 73.7898, zoom: 12 },
  { id: 'raigad', label: 'Raigad', lat: 18.0827, lng: 73.4217, zoom: 11 },
];

const TILE_URLS: Record<MapTileMode, { url: string; attribution: string; maxZoom: number }> = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 18,
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap contributors',
    maxZoom: 17,
  },
};

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function makeBadgeIcon(color: string, label: string, size = 28): L.DivIcon {
  return L.divIcon({
    className: 'resqai-leaflet-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;font-family:system-ui,sans-serif;">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function riskColor(level: string): string {
  switch (level) {
    case 'CRITICAL':
      return '#D32F2F';
    case 'HIGH':
      return '#F59E0B';
    case 'MODERATE':
      return '#EAB308';
    default:
      return '#2E7D32';
  }
}

export const GISMapViewer: React.FC<GISMapViewerProps> = ({
  riskZones,
  incidents,
  sosRequests,
  rescueTeams,
  facilities,
  userLocation,
  initialFocus,
  onOpenFullScreen,
  isFullScreenMode = false,
  className = '',
  onSelectSOS,
}) => {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const [tileMode, setTileMode] = useState<MapTileMode>('street');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [layers, setLayers] = useState({
    riskZones: true,
    incidents: true,
    sosRequests: true,
    rescueTeams: true,
    hospitals: true,
    shelters: true,
    routes: true,
  });

  const [selectedEntity, setSelectedEntity] = useState<{
    type: 'zone' | 'incident' | 'sos' | 'team' | 'facility' | 'user';
    title: string;
    subtitle: string;
    badge?: string;
    badgeColor?: string;
    meta: Array<{ label: string; value: string }>;
    raw?: SOSRequest;
  } | null>(null);

  const [routeTargetSOSId, setRouteTargetSOSId] = useState<string>('');
  const [routeTeamId, setRouteTeamId] = useState<string>('');
  const [activeRoute, setActiveRoute] = useState<ComputedRoute | null>(null);
  const [isRouting, setIsRouting] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lng)
        ? [userLocation.lat, userLocation.lng]
        : [18.85, 74.6];

    const map = L.map(mapElRef.current, {
      center: initialCenter,
      zoom: isFullScreenMode ? 8 : 7,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const spec = TILE_URLS.street;
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: spec.maxZoom,
    }).addTo(map);

    overlayLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayLayerRef.current = null;
      routeLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const spec = TILE_URLS[tileMode];
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: spec.maxZoom,
    }).addTo(map);
  }, [tileMode]);

  // Focus initial entity when passed
  useEffect(() => {
    if (!initialFocus || !mapRef.current) return;
    if (initialFocus.type === 'sos') {
      const target = sosRequests.find((s) => s.id === initialFocus.id);
      if (target) {
        mapRef.current.setView([target.location.lat, target.location.lng], 13, { animate: true });
      }
    }
  }, [initialFocus, sosRequests]);

  // Compute and draw a rescue route between a rescue team and an SOS location
  const computeRoute = async (sos: SOSRequest, preferredTeam?: RescueTeam) => {
    let team = preferredTeam;
    if (!team && sos.assignedTeamId) {
      team = rescueTeams.find((t) => t.id === sos.assignedTeamId);
    }
    if (!team && rescueTeams.length > 0) {
      team = rescueTeams.reduce((best, curr) => {
        const dBest = haversineKm(best.currentLocation.lat, best.currentLocation.lng, sos.location.lat, sos.location.lng);
        const dCurr = haversineKm(curr.currentLocation.lat, curr.currentLocation.lng, sos.location.lat, sos.location.lng);
        return dCurr < dBest ? curr : best;
      });
    }
    if (!team) return;

    setIsRouting(true);
    setRouteTargetSOSId(sos.id);
    setRouteTeamId(team.id);

    try {
      const qs = new URLSearchParams({
        fromLat: String(team.currentLocation.lat),
        fromLng: String(team.currentLocation.lng),
        toLat: String(sos.location.lat),
        toLng: String(sos.location.lng),
      });
      const res = await fetch(`/api/route?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const route: ComputedRoute = {
          fromLabel: team.name,
          toLabel: `${sos.id} (${sos.emergencyType})`,
          distanceKm: data.distanceKm,
          durationMin: data.durationMin,
          source: data.source === 'osrm' ? 'osrm' : 'estimate',
          coordinates: Array.isArray(data.coordinates) ? data.coordinates : [],
        };
        setActiveRoute(route);
        if (mapRef.current && route.coordinates.length >= 2) {
          const bounds = L.latLngBounds(route.coordinates);
          mapRef.current.fitBounds(bounds, { padding: [48, 48] });
        }
      }
    } catch {
      const dist = haversineKm(team.currentLocation.lat, team.currentLocation.lng, sos.location.lat, sos.location.lng);
      setActiveRoute({
        fromLabel: team.name,
        toLabel: `${sos.id} (${sos.emergencyType})`,
        distanceKm: dist,
        durationMin: Math.max(2, Math.round((dist / 35) * 60)),
        source: 'estimate',
        coordinates: [
          [team.currentLocation.lat, team.currentLocation.lng],
          [sos.location.lat, sos.location.lng],
        ],
      });
    } finally {
      setIsRouting(false);
    }
  };

  // Render overlays
  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (layers.riskZones) {
      riskZones.forEach((zone) => {
        const color = riskColor(zone.riskLevel);
        const circle = L.circle([zone.center[0], zone.center[1]], {
          radius: Math.max(800, zone.radiusKm * 1000),
          color,
          fillColor: color,
          fillOpacity: 0.16,
          weight: 2,
          dashArray: zone.riskLevel === 'CRITICAL' ? undefined : '6 4',
        });
        circle.on('click', () => {
          setSelectedEntity({
            type: 'zone',
            title: zone.name,
            subtitle: zone.description,
            badge: `${zone.riskLevel} ZONE`,
            badgeColor: color,
            meta: [
              { label: 'Hazard', value: zone.hazardType },
              { label: 'Evacuation', value: zone.evacuationStatus },
              { label: 'Affected', value: zone.affectedPopulation.toLocaleString() },
              { label: 'Metric', value: zone.waterLevelOrMetric || 'Monitored' },
            ],
          });
        });
        circle.addTo(group);
      });
    }

    if (layers.incidents) {
      incidents.forEach((inc) => {
        const marker = L.marker([inc.location.lat, inc.location.lng], {
          icon: makeBadgeIcon('#F59E0B', '!', 26),
        });
        marker.on('click', () => {
          setSelectedEntity({
            type: 'incident',
            title: inc.title,
            subtitle: inc.description,
            badge: inc.severity,
            badgeColor: riskColor(inc.severity),
            meta: [
              { label: 'Status', value: inc.status },
              { label: 'Location', value: inc.location.address },
              { label: 'Evacuated', value: String(inc.peopleEvacuated) },
              { label: 'Reported', value: inc.reportedAt },
            ],
          });
        });
        marker.addTo(group);
      });
    }

    if (layers.hospitals || layers.shelters) {
      facilities.forEach((fac) => {
        const isHosp = fac.type === 'Hospital';
        if (isHosp && !layers.hospitals) return;
        if (!isHosp && !layers.shelters) return;
        const marker = L.marker([fac.location.lat, fac.location.lng], {
          icon: makeBadgeIcon(isHosp ? '#2E7D32' : '#1565C0', isHosp ? 'H' : 'S', 26),
        });
        marker.on('click', () => {
          setSelectedEntity({
            type: 'facility',
            title: fac.name,
            subtitle: fac.location.address,
            badge: fac.type.toUpperCase(),
            badgeColor: isHosp ? '#2E7D32' : '#1565C0',
            meta: [
              { label: 'Occupancy', value: `${fac.currentOccupancy} / ${fac.capacity}` },
              { label: 'Status', value: fac.status },
              { label: 'Phone', value: fac.contactPhone },
              ...(fac.icuBedsAvailable !== undefined
                ? [{ label: 'ICU Beds', value: String(fac.icuBedsAvailable) }]
                : []),
            ],
          });
        });
        marker.addTo(group);
      });
    }

    if (layers.rescueTeams) {
      rescueTeams.forEach((team) => {
        const marker = L.marker([team.currentLocation.lat, team.currentLocation.lng], {
          icon: makeBadgeIcon('#00A6A6', 'T', 28),
        });
        marker.on('click', () => {
          setSelectedEntity({
            type: 'team',
            title: team.name,
            subtitle: `${team.type} • Leader: ${team.leaderName}`,
            badge: team.status,
            badgeColor: team.status === 'AVAILABLE' ? '#2E7D32' : '#00A6A6',
            meta: [
              { label: 'Unit', value: team.unitCode },
              { label: 'Personnel', value: String(team.personnelCount) },
              { label: 'Radio', value: team.contactFreq },
              { label: 'Assignment', value: team.currentAssignmentId || 'Standby' },
            ],
          });
        });
        marker.addTo(group);
      });
    }

    if (layers.sosRequests) {
      sosRequests.forEach((req) => {
        const marker = L.marker([req.location.lat, req.location.lng], {
          icon: makeBadgeIcon('#D32F2F', 'SOS', 34),
          zIndexOffset: 500,
        });
        marker.on('click', () => {
          setSelectedEntity({
            type: 'sos',
            title: `${req.id} • ${req.emergencyType}`,
            subtitle: req.description,
            badge: `${req.priority} (${req.aiPriorityScore}/100)`,
            badgeColor: riskColor(req.priority),
            meta: [
              { label: 'Status', value: req.status },
              { label: 'People', value: String(req.peopleAffected) },
              { label: 'Location', value: req.location.address },
              { label: 'Assigned Team', value: req.assignedTeamName || 'Unassigned' },
            ],
            raw: req,
          });
          if (onSelectSOS) onSelectSOS(req.id);
        });
        marker.addTo(group);
      });
    }

    // Current user marker
    if (Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lng)) {
      const userMarker = L.marker([userLocation.lat, userLocation.lng], {
        icon: makeBadgeIcon('#0B1F3A', 'YOU', 32),
        zIndexOffset: 700,
      });
      userMarker.on('click', () => {
        setSelectedEntity({
          type: 'user',
          title: userLocation.locationName || 'Your Location',
          subtitle: userLocation.address,
          badge: 'USER GPS',
          badgeColor: '#0B1F3A',
          meta: [
            { label: 'Latitude', value: userLocation.lat.toFixed(4) },
            { label: 'Longitude', value: userLocation.lng.toFixed(4) },
          ],
        });
      });
      userMarker.addTo(group);
    }
  }, [layers, riskZones, incidents, sosRequests, rescueTeams, facilities, userLocation, onSelectSOS]);

  // Draw active rescue route + subtle lines for assigned SOS calls
  useEffect(() => {
    const rGroup = routeLayerRef.current;
    if (!rGroup) return;
    rGroup.clearLayers();
    if (!layers.routes) return;

    sosRequests.forEach((req) => {
      if (!req.assignedTeamId) return;
      const team = rescueTeams.find((t) => t.id === req.assignedTeamId);
      if (!team) return;
      L.polyline(
        [
          [team.currentLocation.lat, team.currentLocation.lng],
          [req.location.lat, req.location.lng],
        ],
        {
          color: '#00A6A6',
          weight: 2,
          opacity: 0.65,
          dashArray: '6 6',
        },
      ).addTo(rGroup);
    });

    if (activeRoute && activeRoute.coordinates.length >= 2) {
      L.polyline(activeRoute.coordinates, {
        color: '#1565C0',
        weight: 5,
        opacity: 0.9,
      }).addTo(rGroup);
    }
  }, [activeRoute, layers.routes, sosRequests, rescueTeams]);

  const jumpTo = (lat: number, lng: number, zoom: number) => {
    if (mapRef.current) {
      mapRef.current.setView([lat, lng], zoom, { animate: true });
    }
  };

  return (
    <div className={`relative w-full h-full bg-slate-100 rounded-xl overflow-hidden flex flex-col ${className}`}>
      {/* Top Map Toolbar */}
      <div className="bg-[#0B1F3A] text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs z-[401] border-b border-[#1E3A5F]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {REGION_PRESETS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => jumpTo(r.lat, r.lng, r.zoom)}
              className="px-2 py-1 rounded bg-[#102A4C] hover:bg-[#1565C0] text-[11px] font-semibold transition-colors cursor-pointer"
            >
              {r.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => jumpTo(userLocation.lat, userLocation.lng, 13)}
            className="px-2 py-1 rounded bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Crosshair className="w-3 h-3" />
            <span>My GPS</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(['street', 'satellite', 'terrain'] as MapTileMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTileMode(mode)}
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer ${
                tileMode === mode ? 'bg-white text-[#0B1F3A]' : 'bg-[#102A4C] text-[#CBD5E1] hover:bg-[#1E3A5F]'
              }`}
            >
              {mode}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowLayerMenu((v) => !v)}
            className="px-2 py-1 rounded bg-[#102A4C] hover:bg-[#1E3A5F] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#00E5E5]" />
            <span>Layers</span>
          </button>

          {onOpenFullScreen && !isFullScreenMode && (
            <button
              type="button"
              onClick={onOpenFullScreen}
              className="px-2 py-1 rounded bg-[#1565C0] hover:bg-[#1E88E5] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="Open full-screen map"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Rescue Route Planner Bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] z-[401]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-[#0B1F3A] flex items-center gap-1">
            <Route className="w-3.5 h-3.5 text-[#1565C0]" />
            Rescue Route:
          </span>
          <select
            value={routeTeamId}
            onChange={(e) => setRouteTeamId(e.target.value)}
            className="px-2 py-1 rounded border border-slate-300 bg-white text-[#172033]"
          >
            <option value="">Nearest Team</option>
            {rescueTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={routeTargetSOSId}
            onChange={(e) => setRouteTargetSOSId(e.target.value)}
            className="px-2 py-1 rounded border border-slate-300 bg-white text-[#172033]"
          >
            <option value="">Select SOS Call</option>
            {sosRequests.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} — {s.emergencyType} ({s.priority})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={isRouting || !routeTargetSOSId}
            onClick={() => {
              const target = sosRequests.find((s) => s.id === routeTargetSOSId);
              const team = rescueTeams.find((t) => t.id === routeTeamId);
              if (target) void computeRoute(target, team);
            }}
            className="px-2.5 py-1 rounded bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold cursor-pointer disabled:opacity-50"
          >
            {isRouting ? 'Calculating...' : 'Draw Route'}
          </button>
          {activeRoute && (
            <button
              type="button"
              onClick={() => setActiveRoute(null)}
              className="px-2 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {activeRoute && (
          <div className="flex items-center gap-2 font-bold text-[#1565C0]">
            <span>
              {activeRoute.distanceKm} km • ~{activeRoute.durationMin} min ETA
            </span>
            <span className="text-[10px] font-mono text-slate-500 uppercase">
              ({activeRoute.source === 'osrm' ? 'Road Route' : 'Direct Est.'})
            </span>
          </div>
        )}
      </div>

      {/* Map Canvas Container */}
      <div className="relative flex-1 min-h-[280px]">
        <div ref={mapElRef} className="absolute inset-0 w-full h-full z-0" />

        {/* Layer Menu Overlay */}
        {showLayerMenu && (
          <div className="absolute top-3 right-3 z-[450] bg-white border border-slate-200 rounded-xl shadow-xl p-3 text-xs space-y-1.5 w-48">
            <div className="flex items-center justify-between font-bold text-[#172033] pb-1 border-b border-slate-100">
              <span>Map Layers</span>
              <button
                type="button"
                onClick={() => setShowLayerMenu(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {(
              [
                ['riskZones', 'Risk Zones'],
                ['sosRequests', 'SOS Calls (Red)'],
                ['rescueTeams', 'Rescue Teams (Teal)'],
                ['incidents', 'Incidents (Amber)'],
                ['hospitals', 'Hospitals (Green)'],
                ['shelters', 'Shelters (Blue)'],
                ['routes', 'Rescue Routes'],
              ] as Array<[keyof typeof layers, string]>
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={layers[key]}
                  onChange={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        )}

        {/* Selected Entity Detail Card */}
        {selectedEntity && (
          <div className="absolute bottom-3 left-3 z-[450] bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-xl p-3.5 w-80 max-w-[92%] text-xs space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                {selectedEntity.badge && (
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[10px] font-black text-white uppercase"
                    style={{ backgroundColor: selectedEntity.badgeColor || '#1565C0' }}
                  >
                    {selectedEntity.badge}
                  </span>
                )}
                <h4 className="font-bold text-[#172033] text-sm leading-snug">
                  {selectedEntity.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntity(null)}
                className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 leading-relaxed line-clamp-3">{selectedEntity.subtitle}</p>
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100">
              {selectedEntity.meta.map((m) => (
                <div key={m.label} className="bg-slate-50 rounded p-1.5">
                  <div className="text-[10px] text-slate-500">{m.label}</div>
                  <div className="font-bold text-slate-800 truncate">{m.value}</div>
                </div>
              ))}
            </div>
            {selectedEntity.type === 'sos' && selectedEntity.raw && (
              <button
                type="button"
                onClick={() => void computeRoute(selectedEntity.raw!)}
                className="w-full py-1.5 bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Plan Rescue Route</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
