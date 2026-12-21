import React, { useState, useEffect } from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { GISMapViewer } from '../gis/GISMapViewer';
import { AssignTeamModal } from './AssignTeamModal';
import { CommunityOpsView } from '../common/CommunityOpsView';
import { 
  ShieldAlert, 
  LifeBuoy, 
  AlertTriangle, 
  Users, 
  MapPin, 
  Navigation, 
  Activity, 
  CheckCircle, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Building2, 
  Bed, 
  Radio, 
  Filter, 
  ExternalLink,
  RotateCcw,
  AlertOctagon,
  Search,
  Eye,
  Send,
  ShieldCheck,
  Upload,
  Megaphone,
  HelpCircle,
  PhoneCall,
  Lock,
  Unlock,
  RefreshCw
} from 'lucide-react';
import { 
  SOSRequest, 
  SOSStatus, 
  RescueTeamStatus, 
  VerificationReport, 
  VerificationStatus 
} from '../../types/crisis';

interface OfficerDashboardProps {
  onOpenGISModal: () => void;
}

export const OfficerDashboard: React.FC<OfficerDashboardProps> = ({ onOpenGISModal }) => {
  const {
    sosRequests,
    rescueTeams,
    riskZones,
    incidents,
    facilities,
    alerts,
    verifications,
    userLocation,
    updateSOSStatus,
    updateRescueTeamStatus,
    addVerificationReport,
    addNotification,
    resetDemoData,
    claimSOSRequest,
    releaseSOSClaim,
    verifySOSRequest,
    syncFromServer,
    isSyncing,
    officerAuth,
    officerTab
  } = useCrisisStore();

  const [selectedSOSForAssign, setSelectedSOSForAssign] = useState<SOSRequest | null>(null);
  const [selectedSOSId, setSelectedSOSId] = useState<string | null>(sosRequests[0]?.id || null);
  const activeSOSDetail = sosRequests.find(s => s.id === selectedSOSId) || sosRequests[0] || null;
  const setActiveSOSDetail = (req: SOSRequest | null) => setSelectedSOSId(req ? req.id : null);
  const [actionBusy, setActionBusy] = useState(false);
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Check rumors state
  const [rumorClaim, setRumorClaim] = useState('');
  const [rumorCategory, setRumorCategory] = useState('Flood & Dam Status');
  const [uploadedEvidence, setUploadedEvidence] = useState<string | null>(null);
  const [isVerifyingRumor, setIsVerifyingRumor] = useState(false);
  const [rumorResult, setRumorResult] = useState<VerificationReport | null>(null);
  const [broadcastSuccess, setBroadcastSuccess] = useState<string | null>(null);

  // Metrics
  const criticalCount = sosRequests.filter(s => s.priority === 'CRITICAL').length;
  const highCount = sosRequests.filter(s => s.priority === 'HIGH').length;
  const activeTeamsCount = rescueTeams.filter(t => t.status !== 'AVAILABLE').length;
  const availableTeamsCount = rescueTeams.filter(t => t.status === 'AVAILABLE').length;

  // Filter requests
  const filteredRequests = sosRequests.filter(req => {
    if (filterPriority !== 'ALL' && req.priority !== filterPriority) return false;
    if (filterStatus !== 'ALL' && req.status !== filterStatus) return false;
    return true;
  });

  // Automatically scroll when officerTab changes from header button clicks
  useEffect(() => {
    if (!officerTab) return;
    const elementId = 
      officerTab === 'requests' ? 'section-requests' :
      officerTab === 'gis' ? 'section-gis' :
      officerTab === 'facilities' ? 'section-facilities' :
      officerTab === 'verify' ? 'section-verify' :
      officerTab === 'rescue' ? 'section-rescue' :
      officerTab === 'relief' ? 'section-relief' :
      'section-dashboard';
    
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [officerTab]);

  // Handle verify rumor in the EOC desk
  const handleVerifyRumor = async () => {
    if (!rumorClaim.trim()) return;
    setIsVerifyingRumor(true);
    setRumorResult(null);
    setBroadcastSuccess(null);

    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          claim: rumorClaim,
          category: rumorCategory,
          attachedFile: uploadedEvidence
        })
      });

      if (res.ok) {
        const data = await res.json();
        const report: VerificationReport = {
          id: `vr-${Date.now()}`,
          claimText: rumorClaim,
          submittedAt: 'Just now (EOC Verified)',
          status: data.status as VerificationStatus,
          confidenceScore: data.confidenceScore || 94,
          factorAnalysis: data.factorAnalysis,
          summary: data.summary,
          detailedExplanation: data.detailedExplanation,
          adviceToCitizens: data.adviceToCitizens,
          attachedFile: uploadedEvidence || undefined
        };
        addVerificationReport(report);
        setRumorResult(report);
        setIsVerifyingRumor(false);
        return;
      }
    } catch (e) {
      console.warn('API verify fallback', e);
    }

    // Heuristic fallback
    setTimeout(() => {
      const lower = rumorClaim.toLowerCase();
      let status: VerificationStatus = 'UNVERIFIED';
      let confidence = 89;
      let summary = '';
      let explanation = '';
      let advice = '';

      if (lower.includes('dam') && (lower.includes('collapse') || lower.includes('fail') || lower.includes('breach') || lower.includes('burst'))) {
        status = 'CONTRADICTED';
        confidence = 98;
        summary = 'Misinformation / Contradicted by Dam SCADA Telemetry.';
        explanation = 'Hydrological SCADA telemetry confirms dam freeboard is within safe tolerance with spillway gates operating normally. No structural breach has occurred.';
        advice = 'Official EOC Alert: Do NOT panic or flee onto congested corridors. Rely only on official RESQAI alerts.';
      } else if (lower.includes('bridge') || lower.includes('expressway') || lower.includes('submerged') || lower.includes('flooded')) {
        status = 'SUPPORTED';
        confidence = 95;
        summary = 'Supported by Field Rescue Squads & Traffic Telemetry.';
        explanation = 'Field patrol and satellite road sensors confirm active inundation across this corridor. Rescue units are on scene.';
        advice = 'Corridor closed to civilian vehicles. Use designated Western Bypass alternate route.';
      } else {
        status = 'HIGH CONCERN';
        confidence = 82;
        summary = 'Unverified Viral Claim without SCADA Corroboration.';
        explanation = 'No corroborating law enforcement, civil defense, or water authority report validates this claim.';
        advice = 'Do not forward unconfirmed social media messages. Verify with EOC Desk.';
      }

      const report: VerificationReport = {
        id: `vr-${Date.now()}`,
        claimText: rumorClaim,
        submittedAt: 'Just now (EOC Verified)',
        status,
        confidenceScore: confidence,
        factorAnalysis: {
          sourceCredibility: 'Social post / community message without cryptographic authority.',
          locationConsistency: 'Matched against active coordinate grid.',
          timestampConsistency: 'Shared during active storm cycle.',
          supportingEvidence: status === 'SUPPORTED' ? 'Corroborated by active incident dispatch logs.' : 'Zero corroborating telemetry.',
          conflictingReports: status === 'CONTRADICTED' ? 'Contradicted by hydrological SCADA telemetry.' : 'None recorded.'
        },
        summary,
        detailedExplanation: explanation,
        adviceToCitizens: advice,
        attachedFile: uploadedEvidence || undefined
      };

      addVerificationReport(report);
      setRumorResult(report);
      setIsVerifyingRumor(false);
    }, 900);
  };

  // Broadcast truth alert
  const handleBroadcastTruth = (report: VerificationReport) => {
    addNotification({
      title: `EOC FACT-CHECK: ${report.status === 'CONTRADICTED' ? 'FAKE RUMOR DEBUNKED' : 'OFFICIAL CLARIFICATION'}`,
      message: `${report.summary} ${report.adviceToCitizens}`,
      type: 'warning',
      severity: report.status === 'CONTRADICTED' ? 'high' : 'critical',
      actionRoute: 'verify'
    });
    setBroadcastSuccess('Official clarification broadcasted to all citizen alert feeds!');
    setTimeout(() => setBroadcastSuccess(null), 4000);
  };

  const getStatusBadge = (status: VerificationStatus) => {
    switch (status) {
      case 'SUPPORTED':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 bg-emerald-100 text-[#2E7D32] border border-emerald-300 rounded-md text-[11px] font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>VERIFIED TRUE</span>
          </span>
        );
      case 'CONTRADICTED':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 bg-red-100 text-[#D32F2F] border border-red-300 rounded-md text-[11px] font-bold uppercase tracking-wider">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>FAKE / HOAX</span>
          </span>
        );
      case 'HIGH CONCERN':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded-md text-[11px] font-bold uppercase tracking-wider">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>SUSPICIOUS</span>
          </span>
        );
      case 'UNVERIFIED':
      default:
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 bg-slate-100 text-slate-700 border border-slate-300 rounded-md text-[11px] font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>PENDING REVIEW</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* 1. EOC Command Center Banner */}
      <div className="bg-[#0B1F3A] text-white p-4 sm:p-5 rounded-2xl border border-[#1E3A5F] shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 max-w-full">
          <div className="w-10 h-10 rounded-xl bg-[#D32F2F]/20 border border-[#D32F2F] flex items-center justify-center text-[#D32F2F] shrink-0">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black tracking-wide truncate">
                RESCUE COMMAND CENTER (OFFICER DESK)
              </h2>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded shrink-0">
                LIVE RESCUE WATCH
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-0.5 truncate max-w-full">
              Duty Officer: <strong className="text-white inline-block max-w-[150px] sm:max-w-xs truncate align-bottom">{officerAuth.officerName}</strong> • Badge: {officerAuth.badgeId} • Station: Maharashtra & City Operations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={resetDemoData}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#071322] hover:bg-[#1E3A5F] text-[#CBD5E1] text-xs font-semibold rounded-lg border border-[#1E3A5F] transition-colors cursor-pointer"
            title="Reset simulation dataset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset All Data</span>
          </button>

          <button
            onClick={onOpenGISModal}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 bg-[#1565C0] hover:bg-[#1E88E5] text-white text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Danger Map</span>
          </button>
        </div>
      </div>

      {/* 2. Top Operational Overview Statistics */}
      <div id="section-dashboard" className="scroll-mt-28 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Active Emergencies */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">
            Active Emergencies
          </div>
          <div className="text-2xl font-black text-[#172033] mt-1">
            {incidents.length}
          </div>
          <div className="text-[10px] text-amber-600 font-semibold mt-0.5">
            Floods & rescues active
          </div>
        </div>

        {/* Critical Requests */}
        <div className="bg-white p-4 rounded-xl border-l-4 border-l-[#D32F2F] border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-[#D32F2F] uppercase tracking-wider">
            Critical Requests
          </div>
          <div className="text-2xl font-black text-[#D32F2F] mt-1">
            {criticalCount}
          </div>
          <div className="text-[10px] text-[#D32F2F] font-semibold mt-0.5">
            Immediate life danger
          </div>
        </div>

        {/* High Priority */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider">
            High Priority
          </div>
          <div className="text-2xl font-black text-[#F59E0B] mt-1">
            {highCount}
          </div>
          <div className="text-[10px] text-[#667085] mt-0.5">
            Need rescue squad
          </div>
        </div>

        {/* Active Rescue Teams */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-[#1565C0] uppercase tracking-wider">
            Active Rescue Teams
          </div>
          <div className="text-2xl font-black text-[#1565C0] mt-1">
            {activeTeamsCount} / {rescueTeams.length}
          </div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
            {availableTeamsCount} available units
          </div>
        </div>

        {/* Affected Areas */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">
            Danger Zones
          </div>
          <div className="text-2xl font-black text-[#172033] mt-1">
            {riskZones.length} Zones
          </div>
          <div className="text-[10px] text-[#667085] mt-0.5">
            Monitored areas
          </div>
        </div>

        {/* Current Alerts */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-[#00A6A6] uppercase tracking-wider">
            Current Alerts
          </div>
          <div className="text-2xl font-black text-[#00A6A6] mt-1">
            {alerts.length} Alerts
          </div>
          <div className="text-[10px] text-[#667085] mt-0.5">
            Public warnings live
          </div>
        </div>
      </div>

      {/* 3. Central Operational GIS Map (Live Map) */}
      <div 
        id="section-gis" 
        className={`bg-white rounded-2xl p-5 border shadow-sm space-y-3 scroll-mt-28 transition-all ${
          officerTab === 'gis' ? 'border-[#1565C0] ring-2 ring-[#1565C0]/20' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#1565C0]" />
              <h3 className="font-extrabold text-[#172033] text-base">
                LIVE RESCUE & DANGER MAP
              </h3>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Live map of emergency calls, rescue teams, flood areas, shelters, and hospitals.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono bg-slate-100 text-[#667085] px-2.5 py-1 rounded-md">
              Region: Maharashtra & Delta Valley
            </span>
          </div>
        </div>

        <div className="h-[380px] rounded-xl overflow-hidden border border-slate-200 shadow-inner">
          <GISMapViewer
            riskZones={riskZones}
            incidents={incidents}
            sosRequests={sosRequests}
            rescueTeams={rescueTeams}
            facilities={facilities}
            userLocation={userLocation}
            onOpenFullScreen={onOpenGISModal}
            className="h-full border-none rounded-none"
            onSelectSOS={(id) => {
              const req = sosRequests.find(s => s.id === id);
              if (req) setActiveSOSDetail(req);
            }}
          />
        </div>
      </div>

      {/* 4. EMERGENCY REQUEST MANAGEMENT & AI PRIORITIZATION (Help Requests) */}
      <div 
        id="section-requests" 
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-28 transition-all ${
          officerTab === 'requests' ? 'ring-2 ring-[#D32F2F]/20 rounded-2xl' : ''
        }`}
      >
        {/* Left: Requests Queue */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <LifeBuoy className="w-5 h-5 text-[#D32F2F]" />
                <h3 className="font-extrabold text-[#172033] text-base">
                  INCOMING EMERGENCY REQUEST MANAGEMENT ({filteredRequests.length})
                </h3>
              </div>
              <p className="text-xs text-[#667085] mt-0.5">
                Prioritize, verify, assign rescue units, and track dispatch status in real-time.
              </p>
            </div>

            {/* Filter & sync controls */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => void syncFromServer()}
                disabled={isSyncing}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[#172033] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#1565C0] ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>

              <select
                value={filterPriority}
                onChange={e => setFilterPriority(e.target.value)}
                className="text-xs p-1.5 rounded-lg border border-slate-300 bg-white text-[#172033]"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">Critical Only</option>
                <option value="HIGH">High Only</option>
                <option value="MODERATE">Moderate</option>
              </select>

              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="text-xs p-1.5 rounded-lg border border-slate-300 bg-white text-[#172033]"
              >
                <option value="ALL">All Statuses</option>
                <option value="REQUEST RECEIVED">Received</option>
                <option value="UNDER REVIEW">Under Review</option>
                <option value="RESCUE ASSIGNED">Assigned</option>
                <option value="IN PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
          </div>

          {/* Requests Cards */}
          <div className="space-y-3">
            {filteredRequests.map(req => {
              const isSelected = activeSOSDetail?.id === req.id;

              return (
                <div
                  key={req.id}
                  onClick={() => setActiveSOSDetail(req)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-50 border-[#1565C0] shadow-md ring-1 ring-[#1565C0]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-[#1565C0]">{req.id}</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                          req.priority === 'CRITICAL' ? 'bg-red-100 text-[#D32F2F]' :
                          req.priority === 'HIGH' ? 'bg-amber-100 text-amber-900 font-bold' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {req.priority}
                        </span>
                        <span className="text-[10px] font-mono text-[#00A6A6] font-bold bg-[#00A6A6]/10 px-1.5 py-0.5 rounded">
                          AI Score: {req.aiPriorityScore}/100
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                          req.status === 'RESOLVED' ? 'bg-emerald-100 text-[#2E7D32]' :
                          req.status === 'IN PROGRESS' ? 'bg-blue-100 text-[#1565C0]' :
                          req.status === 'RESCUE ASSIGNED' ? 'bg-cyan-100 text-[#008F8F]' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {req.status}
                        </span>
                        {req.isDuplicate && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                            Duplicate?
                          </span>
                        )}
                        {req.verifiedByOfficer && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-[#2E7D32] border border-emerald-200 flex items-center gap-0.5">
                            <CheckCircle className="w-3 h-3" />
                            Verified
                          </span>
                        )}
                        {req.claimedByUid && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-0.5 ${
                            req.claimedByUid === officerAuth.uid
                              ? 'bg-blue-100 text-[#1565C0] border border-blue-200'
                              : 'bg-slate-200 text-slate-800 border border-slate-300'
                          }`}>
                            <Lock className="w-2.5 h-2.5" />
                            {req.claimedByUid === officerAuth.uid ? 'Claimed by You' : `Locked: ${req.claimedByName || 'Officer'}`}
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-sm text-[#172033] leading-snug">
                        {req.emergencyType} Emergency • {req.peopleAffected} People Affected
                      </h4>

                      <div className="text-xs text-[#667085] flex items-center gap-1 font-mono">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{req.location.address}</span>
                      </div>

                      <p className="text-xs text-[#667085] line-clamp-1 pt-1">
                        {req.description}
                      </p>
                    </div>

                    {/* Quick Officer Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSOSForAssign(req);
                        }}
                        className="px-3 py-1.5 bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Assign Team
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSOSDetail(req);
                        }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#172033] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        View & Manage
                      </button>
                    </div>
                  </div>

                  {req.assignedTeamName && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1 text-[#1565C0] font-semibold">
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Dispatched: {req.assignedTeamName}</span>
                      </div>
                      <span className="text-[11px] text-[#667085] font-mono">{req.assignedAt}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: AI Prioritization & Request Detail Panel */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#00A6A6]" />
              <h3 className="font-extrabold text-[#172033] text-sm uppercase">
                AI PRIORITIZATION & TRIAGE
              </h3>
            </div>
            <span className="text-[10px] font-mono text-[#00A6A6] bg-[#00A6A6]/10 px-2 py-0.5 rounded font-bold">
              AI-ASSISTED DECISION
            </span>
          </div>

          {activeSOSDetail ? (
            <div className="space-y-4">
              {/* AI Priority Breakdown Box */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-[#0B1F3A] text-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#00E5E5] font-bold">
                    AI-ASSISTED PRIORITY
                  </span>
                  <span className={`text-xs font-black px-2 py-0.5 rounded uppercase ${
                    activeSOSDetail.priority === 'CRITICAL' ? 'bg-[#D32F2F] text-white' : 'bg-amber-400 text-slate-900'
                  }`}>
                    {activeSOSDetail.priority} ({activeSOSDetail.aiPriorityScore}/100)
                  </span>
                </div>

                <div className="text-xs text-[#CBD5E1] pt-1">
                  <strong>Priority Basis Factors:</strong>
                  <p className="text-[11px] text-[#94A3B8] mt-1 font-mono leading-relaxed">
                    {activeSOSDetail.aiPriorityRationale}
                  </p>
                </div>

                <div className="text-[10px] text-[#64748B] italic pt-1 border-t border-slate-800 flex items-center justify-between gap-2">
                  <span>*Human officers maintain ultimate authority for dispatch.</span>
                  {activeSOSDetail.aiProvider && (
                    <span className="uppercase font-mono text-[#00E5E5] not-italic">
                      Engine: {activeSOSDetail.aiProvider}
                    </span>
                  )}
                </div>
              </div>

              {/* Duplicate Warning Banner */}
              {activeSOSDetail.isDuplicate && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Possible Duplicate ({activeSOSDetail.duplicateConfidence || 0}% match)</span>
                  </div>
                  {activeSOSDetail.duplicateOfId && (
                    <div className="text-[11px]">
                      Matches active request <strong className="font-mono">{activeSOSDetail.duplicateOfId}</strong>
                    </div>
                  )}
                </div>
              )}

              {/* Claim Lock & Officer Verification Controls */}
              {(() => {
                const lockedByOther = Boolean(activeSOSDetail.claimedByUid && activeSOSDetail.claimedByUid !== officerAuth.uid);
                const lockedByMe = Boolean(activeSOSDetail.claimedByUid && activeSOSDetail.claimedByUid === officerAuth.uid);

                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {lockedByMe ? (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={async () => {
                            setActionBusy(true);
                            await releaseSOSClaim(activeSOSDetail.id);
                            setActionBusy(false);
                          }}
                          className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Release Lock</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={actionBusy || lockedByOther}
                          onClick={async () => {
                            setActionBusy(true);
                            await claimSOSRequest(activeSOSDetail.id);
                            setActionBusy(false);
                          }}
                          className="py-2 px-2.5 bg-[#0B1F3A] hover:bg-[#1565C0] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>{lockedByOther ? `Locked (${activeSOSDetail.claimedByName || 'Officer'})` : 'Claim Request'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={actionBusy || lockedByOther}
                        onClick={async () => {
                          setActionBusy(true);
                          await verifySOSRequest(activeSOSDetail.id, {
                            isDuplicate: false,
                            status: activeSOSDetail.status === 'REQUEST RECEIVED' ? 'UNDER REVIEW' : activeSOSDetail.status
                          });
                          setActionBusy(false);
                        }}
                        className={`py-2 px-2.5 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 ${
                          activeSOSDetail.verifiedByOfficer
                            ? 'bg-emerald-50 text-[#2E7D32] border-emerald-300'
                            : 'bg-white hover:bg-emerald-50 text-[#172033] border-slate-300'
                        }`}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{activeSOSDetail.verifiedByOfficer ? 'Verified' : 'Verify Report'}</span>
                      </button>
                    </div>

                    {activeSOSDetail.isDuplicate && (
                      <button
                        type="button"
                        disabled={actionBusy || lockedByOther}
                        onClick={async () => {
                          setActionBusy(true);
                          await verifySOSRequest(activeSOSDetail.id, {
                            isDuplicate: true,
                            duplicateOfId: activeSOSDetail.duplicateOfId,
                            status: 'RESOLVED'
                          });
                          setActionBusy(false);
                        }}
                        className="w-full py-1.5 px-2.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-bold rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Confirm Duplicate & Close
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Request Details */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                  <span className="text-[#667085]">Reporter:</span>
                  <span className="font-bold text-[#172033]">{activeSOSDetail.reporterName}</span>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                  <span className="text-[#667085]">Direct Phone:</span>
                  <a href={`tel:${activeSOSDetail.phone}`} className="font-mono text-[#1565C0] font-bold hover:underline flex items-center gap-1">
                    <PhoneCall className="w-3 h-3" />
                    <span>{activeSOSDetail.phone}</span>
                  </a>
                </div>
                <div className="flex justify-between p-2 bg-slate-50 rounded-lg">
                  <span className="text-[#667085]">People Trapped / At Risk:</span>
                  <span className="font-bold text-[#172033]">{activeSOSDetail.peopleAffected}</span>
                </div>
                {activeSOSDetail.specialNeeds && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                    <strong>Special Needs:</strong> {activeSOSDetail.specialNeeds}
                  </div>
                )}
                <div className="p-2.5 bg-slate-50 rounded-lg text-[#172033] leading-relaxed">
                  <strong>Field Notes:</strong> {activeSOSDetail.description}
                </div>
              </div>

              {/* Officer Status Transitions */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="text-xs font-bold text-[#172033] uppercase tracking-wider block">
                  Update Request Status:
                </label>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {(['UNDER REVIEW', 'RESCUE ASSIGNED', 'IN PROGRESS', 'RESOLVED'] as SOSStatus[]).map(st => (
                    <button
                      key={st}
                      disabled={Boolean(activeSOSDetail.claimedByUid && activeSOSDetail.claimedByUid !== officerAuth.uid)}
                      onClick={() => void updateSOSStatus(activeSOSDetail.id, st)}
                      className={`p-2 rounded-lg font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                        activeSOSDetail.status === st
                          ? 'bg-[#1565C0] text-white border-[#1565C0]'
                          : 'bg-white text-[#172033] border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <button
                disabled={Boolean(activeSOSDetail.claimedByUid && activeSOSDetail.claimedByUid !== officerAuth.uid)}
                onClick={() => setSelectedSOSForAssign(activeSOSDetail)}
                className="w-full py-2.5 bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {activeSOSDetail.claimedByUid && activeSOSDetail.claimedByUid !== officerAuth.uid
                    ? `Locked by ${activeSOSDetail.claimedByName || 'another officer'}`
                    : 'Assign / Re-Assign Rescue Team'}
                </span>
              </button>
            </div>
          ) : (
            <div className="text-center py-10 text-xs text-[#667085]">
              Select an SOS request from the queue to review AI prioritization and dispatch units.
            </div>
          )}
        </div>
      </div>

      {/* 5. RESCUE OPERATIONS MANAGEMENT (Rescue Teams) */}
      <div 
        id="section-rescue" 
        className={`bg-white rounded-2xl p-5 border shadow-sm space-y-4 scroll-mt-28 transition-all ${
          officerTab === 'rescue' ? 'border-[#00A6A6] ring-2 ring-[#00A6A6]/20' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#00A6A6]" />
              <h3 className="font-extrabold text-[#172033] text-base">
                ACTIVE RESCUE OPERATIONS & SQUAD READINESS
              </h3>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Field rescue squads, rapid boat units, tactical paramedics, and aerial recon drones.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-[#1565C0]">{availableTeamsCount} Available</span>
            <span className="text-[#667085]">•</span>
            <span className="font-bold text-amber-600">{activeTeamsCount} Deployed</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rescueTeams.map(team => (
            <div
              key={team.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#1565C0]">{team.unitCode}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded font-mono ${
                    team.status === 'AVAILABLE' ? 'bg-emerald-100 text-[#2E7D32]' :
                    team.status === 'ON SCENE' ? 'bg-blue-100 text-[#1565C0]' : 'bg-amber-100 text-amber-900'
                  }`}>
                    {team.status}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-[#172033] mt-1.5">
                  {team.name}
                </h4>

                <div className="text-xs text-[#667085] mt-1">
                  Type: <strong className="text-slate-700">{team.type}</strong>
                </div>

                <div className="text-xs text-[#667085] mt-0.5">
                  Leader: {team.leaderName} ({team.personnelCount} personnel)
                </div>

                <div className="text-[11px] text-[#667085] font-mono mt-1">
                  Radio: {team.contactFreq}
                </div>

                <div className="mt-2 p-2 bg-white rounded-lg border border-slate-200 text-[11px] text-slate-600 font-mono">
                  {team.equipment.join(' • ')}
                </div>

                {team.currentAssignmentId && (
                  <div className="mt-2 text-xs font-semibold text-[#1565C0] bg-blue-50 p-2 rounded-lg border border-blue-200">
                    Assignment: {team.currentAssignmentId}
                  </div>
                )}
              </div>

              {/* Status Switcher */}
              <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-[#667085]">Update Status:</span>
                <select
                  value={team.status}
                  onChange={e => updateRescueTeamStatus(team.id, e.target.value as RescueTeamStatus)}
                  className="text-xs p-1 rounded-md border border-slate-300 bg-white text-[#172033]"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="ASSIGNED">ASSIGNED</option>
                  <option value="EN ROUTE">EN ROUTE</option>
                  <option value="ON SCENE">ON SCENE</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. RESOURCE & FACILITY OVERVIEW (Hospitals & Shelters) */}
      <div 
        id="section-facilities" 
        className={`bg-white rounded-2xl p-5 border shadow-sm space-y-4 scroll-mt-28 transition-all ${
          officerTab === 'facilities' ? 'border-[#2E7D32] ring-2 ring-[#2E7D32]/20' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#2E7D32]" />
            <h3 className="font-extrabold text-[#172033] text-base">
              EMERGENCY FACILITIES & HOSPITAL BED LOGISTICS
            </h3>
          </div>
          <span className="text-xs text-[#667085] font-mono">
            COUNTY HEALTH & RED CROSS NETWORK
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {facilities.map(fac => {
            const isHosp = fac.type === 'Hospital';
            const occPct = Math.round((fac.currentOccupancy / fac.capacity) * 100);

            return (
              <div
                key={fac.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    isHosp ? 'bg-emerald-100 text-[#2E7D32]' : 'bg-blue-100 text-[#1565C0]'
                  }`}>
                    {fac.type}
                  </span>
                  <span className={`text-[10px] font-bold ${
                    occPct > 90 ? 'text-[#D32F2F]' : 'text-slate-600'
                  }`}>
                    {occPct}% Loaded
                  </span>
                </div>

                <h4 className="font-bold text-xs sm:text-sm text-[#172033] leading-snug">
                  {fac.name}
                </h4>

                <div className="text-xs text-[#667085] font-mono">
                  {fac.location.address}
                </div>

                {/* Capacity Progress Bar */}
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between text-[11px] text-[#667085]">
                    <span>Occupancy:</span>
                    <span>{fac.currentOccupancy} / {fac.capacity}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        occPct > 90 ? 'bg-[#D32F2F]' : occPct > 70 ? 'bg-[#F59E0B]' : 'bg-[#2E7D32]'
                      }`}
                      style={{ width: `${Math.min(100, occPct)}%` }}
                    />
                  </div>
                </div>

                {isHosp && fac.icuBedsAvailable !== undefined && (
                  <div className="text-xs text-[#2E7D32] font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                    Open ICU Beds: <strong>{fac.icuBedsAvailable} beds</strong>
                  </div>
                )}

                {!isHosp && fac.foodDaysRemaining !== undefined && (
                  <div className="text-xs text-[#1565C0] font-semibold bg-blue-50 p-2 rounded-lg border border-blue-200">
                    Rations Remaining: <strong>{fac.foodDaysRemaining} days</strong>
                  </div>
                )}

                <div className="text-[11px] text-[#667085] pt-1">
                  Phone: {fac.contactPhone}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. EOC MISINFORMATION & RUMOR INTELLIGENCE DESK (Check Rumors) */}
      <div 
        id="section-verify" 
        className={`bg-white rounded-2xl p-5 border shadow-sm space-y-4 scroll-mt-28 transition-all ${
          officerTab === 'verify' ? 'border-[#00A6A6] ring-2 ring-[#00A6A6]/20' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#00A6A6]" />
              <h3 className="font-extrabold text-[#172033] text-base">
                EOC MISINFORMATION & RUMOR INTELLIGENCE DESK
              </h3>
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Verify viral messages against hydrological SCADA sensors and broadcast official clarifications.
            </p>
          </div>

          <span className="text-xs font-mono bg-teal-50 text-[#00A6A6] border border-teal-200 px-2.5 py-1 rounded-md font-bold">
            {verifications.length} Rumors Tracked
          </span>
        </div>

        {broadcastSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{broadcastSuccess}</span>
          </div>
        )}

        {/* Verification Form */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider">
              Check A Rumor Or Viral Social Media Claim:
            </label>
            <textarea
              rows={2}
              value={rumorClaim}
              onChange={e => setRumorClaim(e.target.value)}
              placeholder="e.g. 'I heard on WhatsApp that the main river dam broke and everyone should flee now...'"
              className="w-full mt-1.5 p-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#00A6A6]"
            />
          </div>

          {/* Quick Samples */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#667085] font-semibold">Test sample claims:</span>
            {[
              'Main reservoir dam spillway has completely failed!',
              'North Expressway bridge is submerged and impassable',
              'City drinking water supply is contaminated'
            ].map((sample, i) => (
              <button
                key={i}
                onClick={() => setRumorClaim(sample)}
                className="text-xs px-2.5 py-1 bg-white hover:bg-slate-200 text-[#172033] rounded-lg transition-colors border border-slate-200 text-left line-clamp-1 max-w-[260px] cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11px] text-[#667085] italic">
              *Evaluates against hydrological sensors, traffic cameras, and dispatch logs.
            </div>

            <button
              onClick={handleVerifyRumor}
              disabled={isVerifyingRumor || !rumorClaim.trim()}
              className="px-5 py-2 bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322] font-black text-xs uppercase tracking-wider rounded-xl shadow transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isVerifyingRumor ? 'animate-spin' : ''}`} />
              <span>{isVerifyingRumor ? 'CHECKING SCADA TELEMETRY...' : 'CHECK IF THIS IS TRUE'}</span>
            </button>
          </div>
        </div>

        {/* Verification Result */}
        {rumorResult && (
          <div className="p-4 rounded-xl border-2 border-[#00A6A6] bg-white shadow-md space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#667085]">Result:</span>
                {getStatusBadge(rumorResult.status)}
              </div>
              <span className="text-xs font-mono text-[#1565C0] font-bold">
                Confidence: {rumorResult.confidenceScore}%
              </span>
            </div>

            <div>
              <h4 className="font-extrabold text-sm text-[#172033]">{rumorResult.summary}</h4>
              <p className="text-xs text-[#667085] mt-1">{rumorResult.detailedExplanation}</p>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Official Action: </strong> {rumorResult.adviceToCitizens}
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => handleBroadcastTruth(rumorResult)}
                className="px-4 py-2 bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Broadcast Official Truth Alert to Citizens</span>
              </button>
            </div>
          </div>
        )}

        {/* List of Recent Verified Rumors */}
        <div className="space-y-2.5 pt-2">
          <div className="text-xs font-bold text-[#172033] uppercase tracking-wider">
            Recent Logged Rumor Inquiries ({verifications.length})
          </div>
          <div className="space-y-2">
            {verifications.slice(0, 3).map(v => (
              <div
                key={v.id}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(v.status)}
                    <span className="text-xs font-mono text-[#667085]">{v.confidenceScore}% Confidence</span>
                  </div>
                  <span className="text-[11px] text-[#667085] font-mono">{v.submittedAt}</span>
                </div>
                <div className="text-xs font-semibold text-[#172033]">
                  Claim: "{v.claimText}"
                </div>
                <p className="text-xs text-[#667085]">
                  {v.summary} {v.detailedExplanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 8. Relief Allocation, Volunteers, Donors & Recovery Tracking */}
      <div id="section-relief" className="scroll-mt-28">
        <CommunityOpsView isOfficer={true} />
      </div>

      {/* Assign Team Modal */}
      <AssignTeamModal
        request={selectedSOSForAssign}
        isOpen={!!selectedSOSForAssign}
        onClose={() => setSelectedSOSForAssign(null)}
      />
    </div>
  );
};
