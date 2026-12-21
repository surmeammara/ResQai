import React, { useState } from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { 
  MapPin, 
  AlertTriangle, 
  ShieldAlert, 
  ExternalLink, 
  Navigation, 
  CloudRain, 
  Clock, 
  Layers, 
  CheckCircle2, 
  AlertOctagon,
  RefreshCw,
  Compass,
  ArrowRight
} from 'lucide-react';
import { PRESET_TEST_LOCATIONS } from '../../data/mockCrisisData';

interface LocationAlertsViewProps {
  onOpenGISModal: () => void;
}

export const LocationAlertsView: React.FC<LocationAlertsViewProps> = ({ onOpenGISModal }) => {
  const {
    userLocation,
    proximityRisk,
    alerts,
    earlyWarnings,
    setPresetLocation,
    requestRealGPS,
    refreshLivePredictions
  } = useCrisisStore();

  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [isRefreshingPreds, setIsRefreshingPreds] = useState(false);
  const [predError, setPredError] = useState<string | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(alerts[0]?.id || null);

  const handleUseGps = async () => {
    setIsGpsLoading(true);
    await requestRealGPS();
    setIsGpsLoading(false);
  };

  const handleRefreshPredictions = async () => {
    setIsRefreshingPreds(true);
    setPredError(null);
    const res = await refreshLivePredictions();
    if (!res.ok) setPredError(res.error || 'Could not refresh live weather & river data.');
    setIsRefreshingPreds(false);
  };

  const selectedAlert = alerts.find(a => a.id === selectedAlertId) || alerts[0];

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Header Title */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D32F2F] animate-ping" />
            <h2 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight">
              SAFETY WARNINGS & LIVE DANGER ALERTS
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Check if you are in danger right now based on where you are and official flood/fire zones.
          </p>
        </div>

        <button
          onClick={onOpenGISModal}
          className="flex items-center gap-2 px-4 py-2 bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-bold rounded-xl shadow-sm transition-all"
        >
          <Compass className="w-4 h-4" />
          <span>OPEN EMERGENCY MAP</span>
        </button>
      </div>

      {/* 2. Geolocation Threat Detector Banner */}
      <div className={`p-5 rounded-2xl border shadow-sm transition-all ${
        proximityRisk.currentRiskLevel === 'CRITICAL' 
          ? 'bg-red-50 border-red-300' 
          : proximityRisk.currentRiskLevel === 'HIGH' 
          ? 'bg-amber-50 border-amber-300'
          : 'bg-emerald-50 border-emerald-300'
      }`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              proximityRisk.currentRiskLevel === 'CRITICAL' ? 'bg-[#D32F2F] text-white' :
              proximityRisk.currentRiskLevel === 'HIGH' ? 'bg-[#F59E0B] text-slate-900 font-bold' : 'bg-[#2E7D32] text-white'
            }`}>
              <AlertOctagon className="w-7 h-7" />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-black px-2.5 py-0.5 rounded uppercase tracking-wider ${
                  proximityRisk.currentRiskLevel === 'CRITICAL' ? 'bg-[#D32F2F] text-white' :
                  proximityRisk.currentRiskLevel === 'HIGH' ? 'bg-[#F59E0B] text-slate-900 font-bold' : 'bg-[#2E7D32] text-white'
                }`}>
                  {proximityRisk.currentRiskLevel === 'CRITICAL' ? 'VERY DANGEROUS AREA' :
                   proximityRisk.currentRiskLevel === 'HIGH' ? 'HIGH DANGER AREA' :
                   proximityRisk.currentRiskLevel === 'MODERATE' ? 'MODERATE DANGER' : 'SAFE AREA'}
                </span>
                <span className="text-xs text-[#667085]">
                  Location: {userLocation.address}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-black text-[#172033] mt-1.5">
                {proximityRisk.warningMessage}
              </h3>

              <p className="text-xs text-[#667085] mt-1 font-medium">
                <strong>What to do:</strong> {proximityRisk.recommendedAction}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              onClick={onOpenGISModal}
              className="px-4 py-2 bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#00A6A6]" />
              <span>See On Map</span>
            </button>
            <button
              onClick={() => setSelectedAlertId(alerts[0]?.id)}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-[#172033] text-xs font-bold rounded-xl border border-slate-300 shadow-sm transition-colors flex items-center justify-center gap-1.5"
            >
              <span>See Alert Details</span>
            </button>
          </div>
        </div>

        {/* Location Simulation Quick-Switch Bar */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#667085]">
            <MapPin className="w-3.5 h-3.5 text-[#1565C0]" />
            <span className="font-semibold">Test another neighborhood:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_TEST_LOCATIONS.map((preset, idx) => (
              <button
                key={preset.name}
                onClick={() => setPresetLocation(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                  userLocation.locationName === preset.name
                    ? 'bg-[#1565C0] text-white border-[#1565C0]'
                    : 'bg-white text-[#172033] border-slate-200 hover:border-slate-400'
                }`}
              >
                {preset.name.split(' ')[0]} ({preset.simulatedRisk === 'CRITICAL' ? 'High Risk' : preset.simulatedRisk})
              </button>
            ))}

            <button
              onClick={handleUseGps}
              disabled={isGpsLoading}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#00A6A6] text-[#071322] hover:bg-[#008F8F] transition-colors flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${isGpsLoading ? 'animate-spin' : ''}`} />
              <span>{isGpsLoading ? 'Finding you...' : 'Use My GPS'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Live Weather & River Prediction Engine */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CloudRain className="w-5 h-5 text-[#1565C0]" />
            <h3 className="font-extrabold text-[#172033] text-base">
              LIVE WEATHER & RIVER EARLY WARNINGS
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#667085] bg-slate-100 px-2 py-1 rounded">
              Open-Meteo Rainfall & River Feed
            </span>
            <button
              type="button"
              onClick={() => void handleRefreshPredictions()}
              disabled={isRefreshingPreds}
              className="px-3 py-1.5 rounded-lg bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingPreds ? 'animate-spin' : ''}`} />
              <span>{isRefreshingPreds ? 'Updating...' : 'Refresh Live Data'}</span>
            </button>
          </div>
        </div>

        {predError && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {predError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {earlyWarnings.map(ew => (
            <div
              key={ew.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between hover:border-[#1565C0] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                    ew.riskLevel === 'CRITICAL' ? 'bg-[#D32F2F] text-white' :
                    ew.riskLevel === 'HIGH' ? 'bg-[#F59E0B] text-slate-900 font-bold' :
                    ew.riskLevel === 'MODERATE' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-[#2E7D32]'
                  }`}>
                    {ew.riskLevel}
                  </span>
                  <span className="text-[11px] text-[#00A6A6] font-bold">
                    {ew.confidenceScore}% Confidence
                  </span>
                </div>

                <h4 className="font-bold text-sm text-[#172033] mt-2 leading-snug">
                  {ew.predictedDisaster}
                </h4>

                <div className="text-xs text-[#667085] mt-1 font-medium">
                  {ew.region}
                </div>

                <p className="text-xs text-[#667085] mt-2 leading-relaxed">
                  {ew.predictionBasis}
                </p>

                {ew.thresholdTriggered && (
                  <div className="mt-2 text-[11px] bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-2 py-1">
                    <strong>Rule:</strong> {ew.thresholdTriggered}
                  </div>
                )}

                {ew.sensorMetrics && (
                  <div className="mt-3 p-2 bg-white rounded-lg border border-slate-200 space-y-1 text-xs">
                    {ew.sensorMetrics.rainfallMm !== undefined && (
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Rainfall (now / 24h):</span>
                        <strong className="text-[#1565C0]">
                          {ew.sensorMetrics.rainfallMm} mm/h • {ew.sensorMetrics.rainfall24hMm ?? ew.sensorMetrics.rainfallMm} mm
                        </strong>
                      </div>
                    )}
                    {ew.sensorMetrics.riverDischargeM3s !== undefined && (
                      <div className="flex justify-between">
                        <span className="text-[#667085]">River Discharge:</span>
                        <strong className="text-[#D32F2F]">{ew.sensorMetrics.riverDischargeM3s} m³/s</strong>
                      </div>
                    )}
                    {ew.sensorMetrics.riverLevelMeters !== undefined && (
                      <div className="flex justify-between">
                        <span className="text-[#667085]">River Height:</span>
                        <strong className="text-[#D32F2F]">{ew.sensorMetrics.riverLevelMeters} m</strong>
                      </div>
                    )}
                    {ew.sensorMetrics.windSpeedKmh !== undefined && (
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Wind Speed:</span>
                        <strong className="text-slate-800">{ew.sensorMetrics.windSpeedKmh} km/h</strong>
                      </div>
                    )}
                    {ew.sensorMetrics.soilSaturationPct !== undefined && (
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Soil Saturation:</span>
                        <strong className="text-amber-600">{ew.sensorMetrics.soilSaturationPct}%</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-[10px] text-[#667085] font-mono">
                  {ew.issuedAt}{ew.aiProvider ? ` • ${ew.aiProvider}` : ''}
                </span>
                <button
                  onClick={onOpenGISModal}
                  className="text-xs font-bold text-[#1565C0] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  View on Map <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 bg-slate-100 rounded-xl text-xs text-[#667085] italic">
          *Thresholds evaluate live Open-Meteo rainfall, river discharge, wind, and soil readings across Maharashtra basins. Always follow official district administration directives.
        </div>
      </div>

      {/* 4. Active Official Disaster Alerts Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Alerts Selector List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="font-extrabold text-sm text-[#172033] uppercase tracking-wider flex items-center justify-between">
            <span>OFFICIAL EMERGENCY BULLETINS ({alerts.length})</span>
            <span className="text-xs text-[#667085] font-mono">BROADCAST SYSTEM</span>
          </div>

          {alerts.map(alt => (
            <div
              key={alt.id}
              onClick={() => setSelectedAlertId(alt.id)}
              className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                selectedAlertId === alt.id
                  ? 'bg-white border-[#1565C0] shadow-md ring-2 ring-[#1565C0]/20'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                  alt.severity === 'CRITICAL' ? 'bg-[#D32F2F] text-white' :
                  alt.severity === 'HIGH' ? 'bg-[#F59E0B] text-slate-900 font-bold' : 'bg-amber-100 text-amber-900'
                }`}>
                  {alt.severity}
                </span>
                <span className="text-[10px] text-[#667085] font-mono">{alt.issuedAt}</span>
              </div>

              <h4 className="font-bold text-sm text-[#172033] mt-2 line-clamp-2">
                {alt.title}
              </h4>

              <div className="text-xs text-[#667085] mt-1 font-mono">
                {alt.region}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Selected Alert Detail Viewer */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <span className={`text-xs font-black px-3 py-1 rounded-md uppercase tracking-wider ${
                selectedAlert.severity === 'CRITICAL' ? 'bg-[#D32F2F] text-white' :
                selectedAlert.severity === 'HIGH' ? 'bg-[#F59E0B] text-slate-900' : 'bg-amber-100 text-amber-900'
              }`}>
                {selectedAlert.severity} ALERT: {selectedAlert.hazardType}
              </span>
              <span className="text-xs font-mono text-[#667085]">
                Expires: {selectedAlert.expiresAt}
              </span>
            </div>

            <h3 className="text-lg font-black text-[#172033] mt-3">
              {selectedAlert.title}
            </h3>

            <div className="mt-2 text-xs font-mono text-[#1565C0] font-semibold">
              Region: {selectedAlert.region} (Radius ~{selectedAlert.radiusKm} km)
            </div>

            <p className="mt-3 text-sm text-[#172033] font-semibold bg-slate-50 p-3 rounded-xl border border-slate-200">
              {selectedAlert.headline}
            </p>

            <div className="mt-4">
              <h4 className="text-xs font-bold text-[#172033] uppercase tracking-wider">
                MANDATORY SAFETY INSTRUCTIONS:
              </h4>
              <ul className="mt-2 space-y-2">
                {selectedAlert.instructions.map((inst, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs text-[#667085]">
                    <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-[#667085] font-mono">
              Source: {selectedAlert.source}
            </span>
            <button
              onClick={onOpenGISModal}
              className="px-4 py-2 bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Plot on GIS Map</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
