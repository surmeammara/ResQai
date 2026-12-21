import React, { useState } from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { EarthGlobe3D } from '../common/EarthGlobe3D';
import { GISMapViewer } from '../gis/GISMapViewer';
import { 
  AlertTriangle, 
  ShieldAlert, 
  LifeBuoy, 
  MapPin, 
  CheckCircle2, 
  Search, 
  ArrowRight, 
  Activity, 
  Compass, 
  CloudRain, 
  Radio, 
  Navigation,
  FileText,
  Clock,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Zap,
  Info
} from 'lucide-react';

interface CitizenHomeProps {
  onOpenGISModal: () => void;
  onOpenSOSModal: () => void;
}

export const CitizenHome: React.FC<CitizenHomeProps> = ({
  onOpenGISModal,
  onOpenSOSModal
}) => {
  const {
    riskZones,
    incidents,
    sosRequests,
    rescueTeams,
    facilities,
    alerts,
    earlyWarnings,
    verifications,
    userLocation,
    proximityRisk,
    setCitizenTab,
    requestRealGPS
  } = useCrisisStore();

  const [sosConfirmStep, setSosConfirmStep] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  const handleUseMyGPS = async () => {
    setIsGpsLoading(true);
    await requestRealGPS();
    setIsGpsLoading(false);
  };

  // Active early warning
  const primaryWarning = earlyWarnings[0];

  return (
    <div className="space-y-6 pb-16">
      {/* 0. Direct Live Location Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${!userLocation.isSimulated ? 'bg-emerald-100 text-emerald-700' : 'bg-[#00A6A6]/15 text-[#00A6A6]'}`}>
            <Navigation className={`w-5 h-5 ${isGpsLoading ? 'animate-spin' : ''}`} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                {!userLocation.isSimulated ? '🟢 YOUR REAL LIVE LOCATION (ACTIVE)' : '📍 ACTIVE LOCATION'}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.2 rounded ${proximityRisk.currentRiskLevel === 'CRITICAL' ? 'bg-red-100 text-[#D32F2F]' : proximityRisk.currentRiskLevel === 'HIGH' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-[#2E7D32]'}`}>
                {proximityRisk.currentRiskLevel} THREAT LEVEL
              </span>
            </div>
            <div className="text-sm font-extrabold text-[#172033] truncate mt-0.5">
              {userLocation.locationName}
            </div>
            <div className="text-[11px] text-[#667085] truncate font-mono">
              {userLocation.address} ({userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)})
            </div>
          </div>
        </div>

        <button
          onClick={handleUseMyGPS}
          disabled={isGpsLoading}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50 ${
            !userLocation.isSimulated
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-400'
              : 'bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322]'
          }`}
        >
          <Navigation className={`w-4 h-4 ${isGpsLoading ? 'animate-spin' : ''}`} />
          <span>{isGpsLoading ? 'GETTING GPS...' : !userLocation.isSimulated ? 'REFRESH MY LOCATION' : 'GET MY CURRENT LOCATION'}</span>
        </button>
      </div>

      {/* 1. Global / Sector Emergency Status Banner */}
      {proximityRisk.currentRiskLevel === 'CRITICAL' || proximityRisk.currentRiskLevel === 'HIGH' ? (
        <div className="bg-gradient-to-r from-[#D32F2F] to-[#B71C1C] text-white p-3.5 sm:p-4 rounded-2xl shadow-lg border border-red-400 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-white animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm tracking-wide uppercase">
                  {proximityRisk.currentRiskLevel} DANGER LEVEL AT YOUR LOCATION
                </span>
                <span className="bg-white/25 text-xs px-2 py-0.5 rounded font-bold">
                  OFFICIAL SAFETY ALERT
                </span>
              </div>
              <p className="text-xs text-red-100 mt-0.5">
                {proximityRisk.warningMessage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCitizenTab('alerts')}
              className="px-3.5 py-1.5 bg-white text-[#B71C1C] hover:bg-red-50 text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              See Safety Steps
            </button>
            <button
              onClick={onOpenGISModal}
              className="px-3 py-1.5 bg-black/25 hover:bg-black/35 text-white text-xs font-semibold rounded-lg border border-white/30 transition-colors cursor-pointer"
            >
              Open Map
            </button>
          </div>
        </div>
      ) : null}

      {/* 2. HERO SECTION: 3D Earth Globe + Live Situation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: 3D Disaster Globe */}
        <div className="lg:col-span-8 flex flex-col justify-between">
          <div className="relative">
            <EarthGlobe3D
              riskZones={riskZones}
              incidents={incidents}
              userLocation={userLocation}
              className="h-[380px] sm:h-[420px] lg:h-[460px]"
            />
          </div>

          {/* Quick Actions Bar directly below the Globe */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
            {/* SEND SOS */}
            <div className="relative">
              {!sosConfirmStep ? (
                <button
                  onClick={() => setSosConfirmStep(true)}
                  className="w-full h-full p-3.5 rounded-xl bg-gradient-to-r from-[#D32F2F] to-[#B71C1C] hover:from-[#C62828] hover:to-[#9A1212] text-white font-black text-xs sm:text-sm flex flex-col items-center justify-center gap-1 shadow-lg shadow-red-950/20 border border-red-500 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <LifeBuoy className="w-4 h-4 animate-spin" style={{ animationDuration: '8s' }} />
                    <span>SOS</span>
                  </div>
                  <span className="text-[10px] text-red-200 font-normal">Emergency SOS</span>
                </button>
              ) : (
                <div className="p-2 rounded-xl bg-[#0B1F3A] border-2 border-[#D32F2F] shadow-xl text-center space-y-1.5 animate-in fade-in">
                  <div className="text-[10px] text-white font-bold">SEND SOS?</div>
                  <div className="flex gap-1.5 justify-center">
                    <button
                      onClick={() => {
                        setSosConfirmStep(false);
                        onOpenSOSModal();
                      }}
                      className="px-2.5 py-1 bg-[#D32F2F] hover:bg-red-700 text-white text-[11px] font-bold rounded"
                    >
                      YES, SEND SOS
                    </button>
                    <button
                      onClick={() => setSosConfirmStep(false)}
                      className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-white text-[11px] rounded"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* LOCATION ALERTS */}
            <button
              onClick={() => setCitizenTab('alerts')}
              className="p-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#172033] font-bold text-xs sm:text-sm flex flex-col items-center justify-center gap-1 border border-slate-200 shadow-sm transition-all hover:border-[#1565C0] cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[#1565C0]">
                <MapPin className="w-4 h-4" />
                <span>SAFETY ALERTS</span>
              </div>
              <span className="text-[10px] text-[#667085] font-normal">Am I In Danger?</span>
            </button>

            {/* CHECK NEWS */}
            <button
              onClick={() => setCitizenTab('verify')}
              className="p-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#172033] font-bold text-xs sm:text-sm flex flex-col items-center justify-center gap-1 border border-slate-200 shadow-sm transition-all hover:border-[#00A6A6] cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[#00A6A6]">
                <ShieldCheck className="w-4 h-4" />
                <span>CHECK NEWS</span>
              </div>
              <span className="text-[10px] text-[#667085] font-normal">Verify News & Updates</span>
            </button>
          </div>
        </div>

        {/* Right: LIVE SITUATION Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00A6A6] animate-ping" />
                <h3 className="font-extrabold text-[#172033] text-sm tracking-wide">
                  LIVE STATUS
                </h3>
              </div>
              <span className="text-[10px] text-[#667085] bg-slate-100 px-2 py-0.5 rounded font-medium">
                UPDATED LIVE
              </span>
            </div>

            {/* Current Risk Badge */}
            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-[#667085] uppercase">Your Danger Level</div>
                <div className="text-lg font-black text-[#172033] flex items-center gap-1.5 mt-0.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    proximityRisk.currentRiskLevel === 'CRITICAL' ? 'bg-[#D32F2F]' :
                    proximityRisk.currentRiskLevel === 'HIGH' ? 'bg-[#F59E0B]' :
                    proximityRisk.currentRiskLevel === 'MODERATE' ? 'bg-amber-400' : 'bg-[#2E7D32]'
                  }`} />
                  {proximityRisk.currentRiskLevel === 'CRITICAL' ? 'VERY DANGEROUS' :
                   proximityRisk.currentRiskLevel === 'HIGH' ? 'HIGH DANGER' :
                   proximityRisk.currentRiskLevel === 'MODERATE' ? 'MODERATE DANGER' : 'SAFE'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-[#667085]">DISTANCE TO DANGER</div>
                <div className="text-xs font-bold text-[#1565C0]">
                  {proximityRisk.isInsideRiskZone ? 'INSIDE DANGER ZONE!' : `${proximityRisk.distanceKm} km away`}
                </div>
              </div>
            </div>

            {/* Metrics List */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#D32F2F]" />
                  <span className="text-xs font-medium text-[#172033]">Active Warnings</span>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 bg-red-100 text-[#D32F2F] rounded-md">
                  {alerts.length} Official Bulletins
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#F59E0B]" />
                  <span className="text-xs font-medium text-[#172033]">Nearby Emergencies</span>
                </div>
                <span className="text-xs font-bold text-[#172033]">
                  {incidents.length} Reported
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex items-center gap-2">
                  <LifeBuoy className="w-4 h-4 text-[#1565C0]" />
                  <span className="text-xs font-medium text-[#172033]">People Needing Help</span>
                </div>
                <span className="text-xs font-bold text-[#1565C0]">
                  {sosRequests.length} Active Calls
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#00A6A6]" />
                  <span className="text-xs font-medium text-[#172033]">Your Area</span>
                </div>
                <span className="text-xs font-semibold text-[#00A6A6] truncate max-w-[130px]">
                  {userLocation.locationName.split(' ')[0]} {userLocation.locationName.split(' ')[1] || ''}
                </span>
              </div>
            </div>
          </div>

          {/* Location Safety Guidance Quote */}
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="text-[11px] text-[#667085] leading-relaxed flex items-start gap-1.5">
              <Info className="w-4 h-4 text-[#1565C0] shrink-0 mt-0.5" />
              <span>{proximityRisk.recommendedAction}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Live Map Preview Panel */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#1565C0]" />
              <h3 className="font-extrabold text-[#172033] text-base">
                LIVE DANGER & RESCUE MAP
              </h3>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Interactive map showing danger zones, flood areas, emergency shelters, and rescue squads.
            </p>
          </div>

          <button
            onClick={onOpenGISModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-bold rounded-xl shadow-sm transition-all hover:scale-[1.02]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>OPEN FULL MAP</span>
          </button>
        </div>

        {/* Embedded Map Component */}
        <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner h-[320px]">
          <GISMapViewer
            riskZones={riskZones}
            incidents={incidents}
            sosRequests={sosRequests}
            rescueTeams={rescueTeams}
            facilities={facilities}
            userLocation={userLocation}
            onOpenFullScreen={onOpenGISModal}
            className="h-full border-none rounded-none"
          />
        </div>
      </div>

      {/* 4. AI PREDICTION & EARLY WARNING SECTION */}
      {primaryWarning && (
        <div className="bg-gradient-to-br from-[#0B1F3A] to-[#102A4C] text-white rounded-2xl p-5 sm:p-6 border border-[#1E3A5F] shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1E3A5F]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#00A6A6]/20 border border-[#00A6A6] flex items-center justify-center text-[#00A6A6]">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-sm sm:text-base tracking-wide text-white">
                    AI EARLY WARNING & DISASTER FORECAST
                  </h3>
                  <span className="bg-[#00A6A6]/20 text-[#00E5E5] text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-[#00A6A6]/40">
                    {primaryWarning.confidenceScore}% AI Confidence
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Early predictions from river sensors, rain gauges, and weather satellites.
                </p>
              </div>
            </div>

            <span className="text-[11px] text-[#94A3B8]">
              Expected Timing: <strong className="text-white">{primaryWarning.forecastWindow}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
            {/* Predicted Event */}
            <div className="bg-[#071322] p-4 rounded-xl border border-[#1E3A5F]">
              <div className="text-[11px] text-[#94A3B8] uppercase">Expected Danger</div>
              <div className="text-base font-bold text-white mt-1">
                {primaryWarning.predictedDisaster}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-[#94A3B8]">Danger Level:</span>
                <span className={`text-xs font-black px-2 py-0.5 rounded ${
                  primaryWarning.riskLevel === 'CRITICAL' ? 'bg-[#D32F2F] text-white' : 'bg-amber-400 text-slate-900'
                }`}>
                  {primaryWarning.riskLevel}
                </span>
              </div>
              <div className="text-xs text-[#CBD5E1] mt-2">
                Area affected: {primaryWarning.region}
              </div>
            </div>

            {/* Prediction Basis */}
            <div className="bg-[#071322] p-4 rounded-xl border border-[#1E3A5F] md:col-span-2 flex flex-col justify-between">
              <div>
                <div className="text-[11px] text-[#94A3B8] uppercase">Why This Warning Was Issued</div>
                <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                  {primaryWarning.predictionBasis}
                </p>
                {primaryWarning.sensorMetrics && (
                  <div className="flex flex-wrap gap-2 mt-3 text-xs font-mono">
                    {primaryWarning.sensorMetrics.rainfallMm && (
                      <span className="bg-[#102A4C] px-2.5 py-1 rounded border border-[#1E3A5F] text-[#00E5E5]">
                        Rain: {primaryWarning.sensorMetrics.rainfallMm} mm/hr
                      </span>
                    )}
                    {primaryWarning.sensorMetrics.riverLevelMeters && (
                      <span className="bg-[#102A4C] px-2.5 py-1 rounded border border-[#1E3A5F] text-amber-400">
                        River Height: {primaryWarning.sensorMetrics.riverLevelMeters} meters
                      </span>
                    )}
                    {primaryWarning.sensorMetrics.crestEstimateHours && (
                      <span className="bg-[#102A4C] px-2.5 py-1 rounded border border-[#1E3A5F] text-red-400">
                        Peak Water Level In: ~{primaryWarning.sensorMetrics.crestEstimateHours} hours
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-[#1E3A5F]">
                <div className="text-[11px] text-[#94A3B8] italic">
                  *AI estimates help you prepare early. Always follow local police and rescue workers.
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={onOpenGISModal}
                    className="px-3 py-1.5 bg-[#1565C0] hover:bg-[#1E88E5] text-white text-xs font-bold rounded-lg transition-colors"
                  >
                    Open Map
                  </button>
                  <button
                    onClick={() => setCitizenTab('alerts')}
                    className="px-3 py-1.5 bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322] text-xs font-bold rounded-lg transition-colors"
                  >
                    Read Warning Details
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Recent Verified Community Bulletins Ticker */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#2E7D32]" />
            <h3 className="font-extrabold text-[#172033] text-sm">
              RECENT FACT-CHECKED NEWS
            </h3>
          </div>
          <button
            onClick={() => setCitizenTab('verify')}
            className="text-xs font-semibold text-[#1565C0] hover:underline flex items-center gap-1"
          >
            Check News <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          {verifications.slice(0, 2).map(v => (
            <div
              key={v.id}
              onClick={() => setCitizenTab('verify')}
              className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${
                  v.status === 'CONTRADICTED' ? 'bg-red-100 text-[#D32F2F]' :
                  v.status === 'SUPPORTED' ? 'bg-emerald-100 text-[#2E7D32]' : 'bg-amber-100 text-amber-900'
                }`}>
                  {v.status === 'CONTRADICTED' ? '❌ FAKE / FALSE' :
                   v.status === 'SUPPORTED' ? '✅ VERIFIED TRUE' : '⚠️ NOT YET CONFIRMED'}
                </span>
                <span className="text-[10px] text-[#667085]">{v.submittedAt}</span>
              </div>
              <p className="text-xs font-semibold text-[#172033] mt-2 line-clamp-2">
                "{v.claimText}"
              </p>
              <p className="text-[11px] text-[#667085] mt-1 line-clamp-2 leading-relaxed">
                {v.summary}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
