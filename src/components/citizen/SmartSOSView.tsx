import React, { useState, useRef, useEffect } from 'react';
import { useCrisisStore, SOSTriageResult, SOSDuplicateCheck } from '../../data/crisisStore';
import { 
  LifeBuoy, 
  Phone, 
  PhoneCall,
  ArrowRight,
  Navigation,
  Copy,
  Check,
  AlertOctagon,
  AlertTriangle,
  Info,
  RotateCcw,
  Sparkles,
  Loader2
} from 'lucide-react';
import { SOSRequest, SOSStatus } from '../../types/crisis';

interface SmartSOSViewProps {
  onOpenGISModal: () => void;
}

const EMERGENCY_TYPES = [
  'Flood',
  'Fire',
  'Earthquake',
  'Medical Emergency',
  'Accident',
  'Trapped',
  'Other'
];

const ASSISTANCE_TYPES = [
  'Rescue',
  'Medical',
  'Evacuation',
  'Transport',
  'Other'
];

// Quick Emergency Hotlines Directory (Featuring Maharashtra & National Numbers)
const EMERGENCY_HOTLINES = [
  {
    id: 'call-112',
    name: 'National Emergency Helpline (112)',
    service: 'Police, Fire, Ambulance & Disaster Response across Maharashtra & India',
    phone: '112',
    displayPhone: '112 (Toll Free)',
    badge: 'Immediate Priority',
    badgeColor: 'bg-red-100 text-[#D32F2F] border-red-300',
    iconColor: 'bg-red-600 text-white'
  },
  {
    id: 'call-1916',
    name: 'Mumbai Disaster Management (BMC)',
    service: '24/7 Flood rescue, waterlogging, building collapse in Mumbai & MMR',
    phone: '1916',
    displayPhone: '1916 (BMC Helpline)',
    badge: 'Mumbai Disaster Cell',
    badgeColor: 'bg-blue-100 text-[#1565C0] border-blue-300',
    iconColor: 'bg-[#1565C0] text-white'
  },
  {
    id: 'call-108',
    name: 'Maharashtra Free Ambulance (108)',
    service: 'Emergency paramedic dispatch, medical trauma, heart, pregnancy & injury',
    phone: '108',
    displayPhone: '108 (EMS Ambulance)',
    badge: 'Free Ambulance',
    badgeColor: 'bg-emerald-100 text-[#2E7D32] border-emerald-300',
    iconColor: 'bg-[#2E7D32] text-white'
  },
  {
    id: 'call-1078',
    name: 'NDRF Disaster Rescue Control Room',
    service: 'National Disaster Response Force for boats, deep water extraction & floods',
    phone: '1078',
    displayPhone: '1078 / 011-24363260',
    badge: 'NDRF Rescue',
    badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    iconColor: 'bg-[#00A6A6] text-white'
  },
  {
    id: 'call-101',
    name: 'Fire Department & Rescue (101)',
    service: 'Fire extinguishing, gas leaks, water extraction, tree falls',
    phone: '101',
    displayPhone: '101 (Fire Brigade)',
    badge: 'Fire & Rescue',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    iconColor: 'bg-amber-600 text-white'
  },
  {
    id: 'call-911',
    name: 'International Emergency Dispatch (911)',
    service: 'Universal emergency dispatch for global users',
    phone: '911',
    displayPhone: '911 (Global Standard)',
    badge: 'International',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
    iconColor: 'bg-purple-600 text-white'
  }
];

export const SmartSOSView: React.FC<SmartSOSViewProps> = ({ onOpenGISModal }) => {
  const {
    userLocation,
    submitSOSRequestAsync,
    sosRequests,
    activeCitizenSOSId,
    requestRealGPS
  } = useCrisisStore();

  // Persistent citizen user ID for session
  const [citizenUserId] = useState('CITIZEN-USR-' + Math.floor(1000 + Math.random() * 9000));

  // Form states
  const [emergencyType, setEmergencyType] = useState('Flood');
  const [peopleAffected, setPeopleAffected] = useState(2);
  const [assistanceRequired, setAssistanceRequired] = useState('Rescue');
  const [description, setDescription] = useState('');
  const [specialNeeds, setSpecialNeeds] = useState('');
  const [reporterPhone, setReporterPhone] = useState('+91 98200 00112');
  const [customAddress, setCustomAddress] = useState(userLocation.address);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  // AI triage & duplicate check state
  const [isTriaging, setIsTriaging] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triagePreview, setTriagePreview] = useState<SOSTriageResult | null>(null);
  const [duplicatePreview, setDuplicatePreview] = useState<SOSDuplicateCheck | null>(null);
  const [savedToServerFlag, setSavedToServerFlag] = useState<boolean | null>(null);

  const handleDetectGPS = async () => {
    setIsGpsLoading(true);
    const ok = await requestRealGPS();
    if (ok) {
      setCustomAddress(userLocation.address);
    }
    setIsGpsLoading(false);
  };

  // Safety trigger states: Press-and-hold interaction
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 100%
  const [isHolding, setIsHolding] = useState(false);
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Two-step confirmation modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Active submitted SOS request
  const [submittedRequest, setSubmittedRequest] = useState<SOSRequest | null>(
    sosRequests.find(s => s.id === activeCitizenSOSId) || null
  );

  // Phone copy feedback state
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);

  // Update customAddress if userLocation changes
  useEffect(() => {
    if (!customAddress) {
      setCustomAddress(userLocation.address);
    }
  }, [userLocation.address, customAddress]);

  // Handle Press-and-Hold (2000ms duration)
  const startHold = () => {
    if (isSubmitting) return;
    setIsHolding(true);
    setHoldProgress(0);

    const startTime = Date.now();
    const duration = 1800; // 1.8 seconds

    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.round((elapsed / duration) * 100));
      setHoldProgress(progress);

      if (progress >= 100) {
        clearInterval(holdIntervalRef.current!);
        setIsHolding(false);
        triggerSOSDispatch();
      }
    }, 25);
  };

  const cancelHold = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
    }
    setIsHolding(false);
    setHoldProgress(0);
  };

  // Analyze free-text report via server AI triage + duplicate check
  const handleRunAITriage = async () => {
    if (!description.trim()) {
      setTriageError('Type what is happening first so AI can analyze urgency and duplicates.');
      return;
    }
    setIsTriaging(true);
    setTriageError(null);

    try {
      const res = await fetch('/api/sos/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description.trim(),
          emergencyTypeHint: emergencyType,
          peopleAffectedHint: Number(peopleAffected),
          specialNeedsHint: specialNeeds.trim() || undefined,
          lat: userLocation.lat,
          lng: userLocation.lng,
          phone: reporterPhone.trim(),
          locationAddress: customAddress || userLocation.address
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTriageError(data.error || 'Could not run AI triage right now.');
        return;
      }

      if (data.triage) {
        const t = data.triage as SOSTriageResult;
        setTriagePreview(t);
        if (EMERGENCY_TYPES.includes(t.emergencyType)) {
          setEmergencyType(t.emergencyType);
        } else if (t.emergencyType === 'Medical') {
          setEmergencyType('Medical Emergency');
        }
        if (ASSISTANCE_TYPES.includes(t.assistanceRequired)) {
          setAssistanceRequired(t.assistanceRequired);
        }
        if (t.peopleAffected >= 1) {
          setPeopleAffected(Math.min(6, Math.max(1, Math.round(t.peopleAffected))));
        }
        if (t.specialNeeds && !specialNeeds.trim()) {
          setSpecialNeeds(t.specialNeeds);
        }
      }
      if (data.duplicateCheck) {
        setDuplicatePreview(data.duplicateCheck as SOSDuplicateCheck);
      }
    } catch {
      setTriageError('Network error while checking report. You can still send SOS directly.');
    } finally {
      setIsTriaging(false);
    }
  };

  // Submit SOS request to PostgreSQL (with automatic server triage & duplicate detection)
  const triggerSOSDispatch = async () => {
    setIsSubmitting(true);
    setShowConfirmModal(false);

    try {
      const result = await submitSOSRequestAsync({
        emergencyType,
        peopleAffected: Number(peopleAffected),
        assistanceRequired,
        description: description.trim() || `Urgent ${assistanceRequired} required for ${emergencyType} emergency.`,
        specialNeeds: specialNeeds.trim() || undefined,
        reporterName: 'Resident Citizen',
        phone: reporterPhone.trim() || '+91 98200 00112',
        userId: citizenUserId,
        location: {
          lat: userLocation.lat,
          lng: userLocation.lng,
          address: customAddress || userLocation.address || 'Detected GPS Location',
          district: userLocation.locationName
        }
      });

      setSubmittedRequest(result.sosRequest);
      setSavedToServerFlag(result.savedToServer);
      if (result.triage) setTriagePreview(result.triage);
      if (result.duplicateCheck) setDuplicatePreview(result.duplicateCheck);
    } finally {
      setIsSubmitting(false);
      setHoldProgress(0);
    }
  };

  const handleCopyPhone = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPhoneId(id);
    setTimeout(() => setCopiedPhoneId(null), 2000);
  };

  const getStatusStepIndex = (status: SOSStatus) => {
    switch (status) {
      case 'REQUEST RECEIVED': return 0;
      case 'UNDER REVIEW': return 1;
      case 'RESCUE ASSIGNED': return 2;
      case 'IN PROGRESS': return 3;
      case 'RESOLVED': return 4;
      default: return 0;
    }
  };

  const STATUS_STEPS: SOSStatus[] = [
    'REQUEST RECEIVED',
    'UNDER REVIEW',
    'RESCUE ASSIGNED',
    'IN PROGRESS',
    'RESOLVED'
  ];

  return (
    <div className="space-y-8 pb-20">
      {/* Top Page Header */}
      <div className="pb-4 border-b border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D32F2F] to-[#B71C1C] text-white flex items-center justify-center shadow-md">
              <span className="text-xl">🆘</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-[#172033] tracking-tight">
                  SOS
                </h1>
                <span className="bg-red-100 text-[#D32F2F] border border-red-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  IMMEDIATE RESCUE
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#667085] mt-0.5">
                Two ways to get help: <strong>1. Press the Red SOS Button</strong> to dispatch rescue teams to your GPS location, or <strong>2. Call Emergency Hotlines</strong> directly on your phone.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#quick-calls"
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#172033] text-xs font-bold rounded-xl border border-slate-300 transition-colors flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#1565C0]" />
              <span>Emergency Hotlines</span>
            </a>
          </div>
        </div>
      </div>

      {/* ================================================== */}
      {/* 1. SOS REQUEST SECTION */}
      {/* ================================================== */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#D32F2F] animate-ping" />
          <h2 className="text-lg sm:text-xl font-black text-[#172033] uppercase tracking-wide">
            1. SEND SOS REQUEST
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Form & Safety Trigger */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border-2 border-red-200 shadow-sm space-y-5">
            {/* Safety Confirmation / Large SOS Hero Trigger Button */}
            <div className="bg-gradient-to-br from-red-50 to-slate-50 p-5 rounded-2xl border border-red-200 text-center space-y-3 relative overflow-hidden">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#D32F2F] uppercase tracking-wider block">
                  SAFETY BUTTON (PREVENTS ACCIDENTAL TOUCHES)
                </span>
                <p className="text-xs text-[#667085]">
                  Press and hold the red button for 2 seconds to call help, or tap it once to open the confirm window.
                </p>
              </div>

              {/* The Large, Highly Visible 🔴 SEND SOS Button with Press-and-Hold / Confirmation */}
              <div className="relative inline-flex items-center justify-center my-2">
                {/* Circular Progress SVG Ring for Press & Hold */}
                <svg className="w-36 h-36 transform -rotate-90 pointer-events-none" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    stroke="#F1F5F9"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    stroke="#D32F2F"
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 52}
                    strokeDashoffset={2 * Math.PI * 52 * (1 - holdProgress / 100)}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-75"
                  />
                </svg>

                {/* Main Circular Button */}
                <button
                  type="button"
                  onMouseDown={startHold}
                  onMouseUp={cancelHold}
                  onMouseLeave={cancelHold}
                  onTouchStart={startHold}
                  onTouchEnd={cancelHold}
                  onClick={() => {
                    // If tapped without holding, open confirmation modal safely!
                    if (holdProgress < 95) {
                      setShowConfirmModal(true);
                    }
                  }}
                  disabled={isSubmitting}
                  className={`absolute w-28 h-28 rounded-full bg-gradient-to-br from-[#D32F2F] via-[#B71C1C] to-[#8E0000] text-white font-black text-sm uppercase tracking-wider flex flex-col items-center justify-center shadow-xl shadow-red-950/40 border-4 border-white transition-all cursor-pointer select-none active:scale-95 ${
                    isHolding ? 'scale-105 ring-4 ring-[#D32F2F]/40' : 'hover:scale-105'
                  }`}
                >
                  <span className="text-2xl leading-none">🔴</span>
                  <span className="font-black text-xs sm:text-sm mt-1">SEND SOS</span>
                  <span className="text-[9px] text-red-200 font-mono">
                    {isHolding ? `${Math.round(holdProgress)}%` : 'HOLD 2s'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="px-3 py-1 bg-white hover:bg-slate-100 text-[#D32F2F] text-xs font-bold rounded-lg border border-red-200 transition-colors shadow-sm"
                >
                  Tap to Confirm Instead
                </button>
                <span className="text-[11px] text-[#667085]">• Hold or tap with confirmation</span>
              </div>
            </div>

            {/* Emergency Parameters Configuration */}
            <div className="space-y-4 pt-1">
              {/* 1. Emergency Type */}
              <div>
                <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-1.5">
                  1. What kind of emergency is it?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {EMERGENCY_TYPES.map(type => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setEmergencyType(type)}
                      className={`p-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                        emergencyType === type
                          ? 'bg-[#D32F2F] text-white border-[#D32F2F] shadow-sm'
                          : 'bg-slate-50 text-[#172033] border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Assistance Required & People Affected */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-1.5">
                    2. What help do you need?
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ASSISTANCE_TYPES.map(asst => (
                      <button
                        type="button"
                        key={asst}
                        onClick={() => setAssistanceRequired(asst)}
                        className={`p-2 rounded-xl text-xs font-bold border transition-all text-center ${
                          assistanceRequired === asst
                            ? 'bg-[#1565C0] text-white border-[#1565C0] shadow-sm'
                            : 'bg-slate-50 text-[#172033] border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {asst}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-1.5">
                    3. How many people need help?
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5, '6+'].map((cnt, i) => {
                      const val = i === 5 ? 6 : Number(cnt);
                      return (
                        <button
                          type="button"
                          key={i}
                          onClick={() => setPeopleAffected(val)}
                          className={`flex-1 py-2.5 rounded-xl text-xs font-black border transition-all ${
                            peopleAffected === val
                              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-sm'
                              : 'bg-slate-50 text-[#172033] border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {cnt}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[11px] text-[#667085] mt-1.5">
                    Selected: <strong>{peopleAffected} person{peopleAffected > 1 ? 's' : ''}</strong> needing rescue
                  </div>
                </div>
              </div>

              {/* 3. Free-text Description + AI Auto-Triage */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider">
                    4. What is happening? (Describe for AI Triage):
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleRunAITriage()}
                    disabled={isTriaging || !description.trim()}
                    className="px-3 py-1 bg-[#0B1F3A] hover:bg-[#1565C0] text-white text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isTriaging ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#00E5E5]" />
                    )}
                    <span>{isTriaging ? 'Analyzing...' : 'AI Auto-Triage'}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="e.g. Water is entering the house. 4 people including elderly grandmother stuck on the 2nd floor. Road outside is blocked."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#D32F2F] focus:outline-none text-[#172033] placeholder-slate-400"
                />

                {triageError && (
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                    {triageError}
                  </div>
                )}

                {triagePreview && (
                  <div className="p-3 rounded-xl bg-slate-900 text-white text-xs space-y-1.5 border border-[#00A6A6]/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#00E5E5] flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Triage Suggestion
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        triagePreview.severity === 'CRITICAL' ? 'bg-[#D32F2F] text-white' :
                        triagePreview.severity === 'HIGH' ? 'bg-amber-400 text-slate-900' : 'bg-emerald-500 text-white'
                      }`}>
                        {triagePreview.severity} • {triagePreview.priorityScore}/100
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-200">
                      Detected: <strong>{triagePreview.emergencyType}</strong> • <strong>{triagePreview.peopleAffected}</strong> people • Help: <strong>{triagePreview.assistanceRequired}</strong>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      {triagePreview.rationale}
                    </div>
                  </div>
                )}

                {duplicatePreview?.isDuplicate && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Possible Duplicate Report ({duplicatePreview.duplicateConfidence}% match)</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      Matches active call <strong className="font-mono">{duplicatePreview.duplicateOfId}</strong>
                      {duplicatePreview.matches[0]?.reason ? ` (${duplicatePreview.matches[0].reason})` : ''}. You can still send this SOS—officers will verify before dispatch.
                    </p>
                  </div>
                )}
              </div>

              {/* 4. Special Needs */}
              <div>
                <label className="block text-xs font-bold text-[#172033] uppercase tracking-wider mb-1">
                  5. Anyone elderly, baby, sick, or injured? (Optional):
                </label>
                <input
                  type="text"
                  value={specialNeeds}
                  onChange={e => setSpecialNeeds(e.target.value)}
                  placeholder="e.g. Baby needs milk, elderly person in wheelchair, need insulin"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#D32F2F] focus:outline-none text-[#172033]"
                />
              </div>

              {/* 5. Location Details */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-[#172033] uppercase tracking-wider flex flex-wrap items-center justify-between gap-2">
                  <span>YOUR RESCUE LOCATION</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDetectGPS}
                      disabled={isGpsLoading}
                      className="px-2.5 py-1 bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322] font-black text-[11px] rounded-lg transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Navigation className={`w-3 h-3 ${isGpsLoading ? 'animate-spin' : ''}`} />
                      <span>{isGpsLoading ? 'Detecting...' : !userLocation.isSimulated ? 'Refresh GPS' : '🎯 Use My Current Location'}</span>
                    </button>
                    <span className="text-[10px] text-emerald-600 font-bold">
                      {!userLocation.isSimulated ? '🟢 REAL GPS' : 'SIMULATED'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[#667085] block text-[10px]">CALLER PHONE:</span>
                    <input
                      type="tel"
                      value={reporterPhone}
                      onChange={e => setReporterPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="w-full text-xs font-mono font-bold text-[#1565C0] focus:outline-none bg-transparent"
                    />
                  </div>

                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="text-[#667085] block text-[10px]">GPS COORDINATES:</span>
                    <strong className="text-[#2E7D32] font-mono">
                      {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                    </strong>
                  </div>

                  <div className="p-2 bg-white rounded-lg border border-slate-200 sm:col-span-2">
                    <span className="text-[#667085] block text-[10px]">YOUR RESCUE ADDRESS:</span>
                    <input
                      type="text"
                      value={customAddress}
                      onChange={e => setCustomAddress(e.target.value)}
                      placeholder="Street, Landmark, or House Number"
                      className="w-full text-xs font-semibold text-[#172033] focus:outline-none bg-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Dispatch Response Card (REQUEST SENT) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="font-extrabold text-sm text-[#172033] uppercase tracking-wider flex items-center justify-between">
              <span>RESCUE TEAM STATUS</span>
              <span className="text-xs text-[#2E7D32]">CONNECTED</span>
            </div>

            {submittedRequest ? (
              <div className="bg-white rounded-2xl p-5 sm:p-6 border-2 border-emerald-300 shadow-lg space-y-4 animate-in fade-in">
                {/* The "REQUEST SENT" Header with Simple Details */}
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-[#2E7D32] animate-ping" />
                      <h3 className="font-black text-sm sm:text-base text-[#2E7D32] tracking-wide">
                        HELP REQUEST SENT!
                      </h3>
                    </div>
                    <span className="bg-[#2E7D32] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      RESCUERS NOTIFIED
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs pt-1 text-slate-800">
                    <div className="flex justify-between border-b border-emerald-100 pb-1">
                      <span className="text-slate-500">Call ID:</span>
                      <strong className="text-[#1565C0] font-black font-mono">{submittedRequest.id}</strong>
                    </div>

                    <div className="flex justify-between border-b border-emerald-100 pb-1">
                      <span className="text-slate-500">Your Location:</span>
                      <strong className="text-slate-900 text-right truncate max-w-[200px]">
                        GPS ({submittedRequest.location.lat.toFixed(4)}, {submittedRequest.location.lng.toFixed(4)})
                      </strong>
                    </div>

                    <div className="flex justify-between border-b border-emerald-100 pb-1">
                      <span className="text-slate-500">Urgency Level:</span>
                      <strong className="text-[#D32F2F] font-black">
                        {submittedRequest.priority} URGENCY ({submittedRequest.aiPriorityScore}/100)
                      </strong>
                    </div>

                    <div className="flex justify-between border-b border-emerald-100 pb-1">
                      <span className="text-slate-500">Status:</span>
                      <strong className="text-[#2E7D32] font-black">{submittedRequest.status}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-500">Time:</span>
                      <span className="text-slate-700">
                        {submittedRequest.timestamp}
                        {savedToServerFlag === false && ' (Saved offline)'}
                      </span>
                    </div>
                  </div>
                  {submittedRequest.isDuplicate && (
                    <div className="mt-2 p-2 rounded-lg bg-amber-100 border border-amber-300 text-[11px] text-amber-950 font-medium">
                      Flagged as a possible duplicate of <strong className="font-mono">{submittedRequest.duplicateOfId}</strong> ({submittedRequest.duplicateConfidence}% match). Officers will review before dispatch.
                    </div>
                  )}
                </div>

                {/* Dispatch Lifecycle Progress Tracker */}
                <div>
                  <div className="text-xs font-bold text-[#667085] uppercase tracking-wider mb-3">
                    RESCUE PROGRESS STEPS:
                  </div>

                  <div className="relative pl-6 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {STATUS_STEPS.map((step, idx) => {
                      const currentIndex = getStatusStepIndex(submittedRequest.status);
                      const isCompleted = idx <= currentIndex;
                      const isCurrent = idx === currentIndex;

                      const stepSimpleName = 
                        step === 'REQUEST RECEIVED' ? '1. Help Call Received' :
                        step === 'UNDER REVIEW' ? '2. Finding Nearest Team' :
                        step === 'RESCUE ASSIGNED' ? '3. Team On The Way' :
                        step === 'IN PROGRESS' ? '4. Rescuers Arrived' : '5. Safely Rescued';

                      return (
                        <div key={step} className="relative flex items-start gap-2.5">
                          <div className={`absolute -left-6 top-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            isCompleted
                              ? 'bg-[#2E7D32] border-[#2E7D32] text-white'
                              : 'bg-white border-slate-300 text-transparent'
                          }`}>
                            {isCompleted && <span className="text-[8px] font-bold">✓</span>}
                          </div>

                          <div>
                            <div className={`text-xs font-bold uppercase tracking-wider ${
                              isCurrent ? 'text-[#1565C0]' : isCompleted ? 'text-[#2E7D32]' : 'text-slate-400'
                            }`}>
                              {stepSimpleName}
                            </div>
                            {isCurrent && (
                              <div className="text-[11px] text-[#667085] mt-0.5">
                                {step === 'REQUEST RECEIVED' && 'We received your call. Officers are reviewing your location.'}
                                {step === 'UNDER REVIEW' && 'Finding the closest rescue boat, fire truck, or ambulance.'}
                                {step === 'RESCUE ASSIGNED' && `Rescue squad (${submittedRequest.assignedTeamName || 'Fast Response Team'}) is rushing to you.`}
                                {step === 'IN PROGRESS' && 'Rescuers are at your location now helping you.'}
                                {step === 'RESOLVED' && 'You have been safely helped.'}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Assigned Squad Info */}
                {submittedRequest.assignedTeamName && (
                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs space-y-1">
                    <div className="font-bold text-[#1565C0] flex items-center gap-1.5">
                      <Navigation className="w-4 h-4 text-[#1565C0]" />
                      <span>YOUR RESCUE SQUAD:</span>
                    </div>
                    <div className="text-slate-900 font-bold">
                      {submittedRequest.assignedTeamName}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Radio Channel: VHF 155.475 MHz
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={onOpenGISModal}
                    className="w-full py-2.5 bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Track Rescue Team On Map</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      setSubmittedRequest(null);
                      setHoldProgress(0);
                    }}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Create Another SOS Request</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-[#667085] space-y-2">
                <div className="w-12 h-12 rounded-full bg-red-50 text-[#D32F2F] flex items-center justify-center mx-auto">
                  <LifeBuoy className="w-6 h-6 animate-pulse" />
                </div>
                <div className="font-bold text-[#172033]">No Active Distress Signal</div>
                <p className="text-[11px] text-[#667085]">
                  Select your emergency parameters and press & hold <strong>🔴 SEND SOS</strong> to dispatch assistance.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Safety Confirmation Modal (Step 2 fallback) */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-[#0B1F3A] border-2 border-red-500 rounded-3xl p-6 text-white shadow-2xl space-y-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-red-600/20 border-2 border-red-500 text-red-400 flex items-center justify-center mx-auto animate-pulse">
                <AlertOctagon className="w-7 h-7" />
              </div>
              <h3 className="font-black text-lg text-white">
                CONFIRM EMERGENCY SOS DISPATCH
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                Are you sure you want to broadcast an emergency distress signal to the Operations Center?
              </p>
            </div>

            <div className="p-3 bg-[#071322] rounded-xl border border-[#1E3A5F] text-xs font-mono space-y-1">
              <div>Type: <strong className="text-red-400">{emergencyType}</strong></div>
              <div>Assistance: <strong className="text-white">{assistanceRequired}</strong></div>
              <div>People At Risk: <strong className="text-amber-400">{peopleAffected}</strong></div>
              <div className="truncate">GPS: <strong className="text-[#00E5E5]">{userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</strong></div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={triggerSOSDispatch}
                className="flex-1 py-2.5 bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-red-950/40 transition-colors"
              >
                CONFIRM DISPATCH
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================== */}
      {/* 2. QUICK EMERGENCY CALLS SECTION */}
      {/* ================================================== */}
      <section id="quick-calls" className="space-y-4 pt-4 border-t-2 border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#1565C0] text-white flex items-center justify-center shadow-sm">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#172033] uppercase tracking-wide">
                2. QUICK EMERGENCY CALLS
              </h2>
              <p className="text-xs text-[#667085]">
                Direct one-tap telephone links to civil defense emergency hotlines, medical triage, and flood rescue units.
              </p>
            </div>
          </div>

          <span className="text-xs font-mono font-bold text-[#1565C0] bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
            24/7 TOLL-FREE EMERGENCY ACCESS
          </span>
        </div>

        {/* Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {EMERGENCY_HOTLINES.map(hotline => {
            const isCopied = copiedPhoneId === hotline.id;

            return (
              <div
                key={hotline.id}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-[#1565C0] transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${hotline.badgeColor}`}>
                      {hotline.badge}
                    </span>

                    <button
                      onClick={() => handleCopyPhone(hotline.id, hotline.phone)}
                      className="text-[11px] text-[#667085] hover:text-[#1565C0] flex items-center gap-1 transition-colors"
                      title="Copy phone number"
                    >
                      {isCopied ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <Check className="w-3 h-3" /> Copied
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Copy className="w-3 h-3" /> Copy
                        </span>
                      )}
                    </button>
                  </div>

                  <h3 className="font-extrabold text-sm sm:text-base text-[#172033] mt-2 group-hover:text-[#1565C0] transition-colors">
                    {hotline.name}
                  </h3>

                  <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                    {hotline.service}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="font-mono text-sm font-black text-[#172033]">
                    {hotline.displayPhone}
                  </div>

                  <a
                    href={`tel:${hotline.phone}`}
                    className="px-3.5 py-2 bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-bold rounded-xl shadow-md shadow-red-950/10 flex items-center gap-1.5 transition-all hover:scale-105"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>CALL NOW</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Emergency Caller Instructions Callout */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-[#172033] space-y-2">
          <div className="font-bold text-[#1565C0] flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            <span>CRITICAL INSTRUCTIONS FOR EMERGENCY CALLERS:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[#667085] pt-1">
            <div className="bg-white p-2.5 rounded-xl border border-blue-100">
              <strong className="text-slate-900 block mb-0.5">1. State Coordinates & Location</strong>
              Read your GPS latitude and longitude ({userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}) and nearest visible landmark.
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-blue-100">
              <strong className="text-slate-900 block mb-0.5">2. Report Exact Casualties</strong>
              State clearly how many adults, children, or elderly individuals are trapped or in need of medical intervention.
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-blue-100">
              <strong className="text-slate-900 block mb-0.5">3. Keep Phone Line Open</strong>
              Stay in safe high-ground cover and do not make non-essential calls so dispatchers can call back.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
