import React from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { DisasterFilterType } from '../../types/crisis';
import { 
  Waves, 
  Activity, 
  Flame, 
  AlertTriangle, 
  Layers, 
  ShieldCheck,
  ChevronRight,
  Info
} from 'lucide-react';

interface DisasterSwitcherBarProps {
  className?: string;
  variant?: 'banner' | 'compact' | 'minimal';
  showGuidance?: boolean;
}

export const DisasterSwitcherBar: React.FC<DisasterSwitcherBarProps> = ({
  className = '',
  variant = 'banner',
  showGuidance = true
}) => {
  const {
    activeDisasterFilter,
    setActiveDisasterFilter,
    incidents,
    riskZones,
    sosRequests,
    matchDisasterCategory
  } = useCrisisStore();

  const disasterOptions: {
    id: DisasterFilterType;
    label: string;
    subLabel: string;
    marathi: string;
    icon: any;
    color: string;
    activeBg: string;
    activeBorder: string;
    badgeBg: string;
  }[] = [
    {
      id: 'ALL',
      label: 'All Disasters',
      subLabel: 'Show Everything',
      marathi: 'सर्व आपत्ती',
      icon: Layers,
      color: 'text-[#00A6A6]',
      activeBg: 'bg-[#00A6A6] text-[#071322]',
      activeBorder: 'border-[#00E5E5]',
      badgeBg: 'bg-[#008F8F]/40 text-[#071322]'
    },
    {
      id: 'Flood',
      label: 'Flood',
      subLabel: 'Water & Rain Overflow',
      marathi: 'पूर',
      icon: Waves,
      color: 'text-blue-500',
      activeBg: 'bg-blue-600 text-white shadow-blue-500/30',
      activeBorder: 'border-blue-400',
      badgeBg: 'bg-blue-700/50 text-white'
    },
    {
      id: 'Earthquake',
      label: 'Earthquake',
      subLabel: 'Tremors & Shaking',
      marathi: 'भूकंप',
      icon: Activity,
      color: 'text-amber-500',
      activeBg: 'bg-amber-600 text-white shadow-amber-500/30',
      activeBorder: 'border-amber-400',
      badgeBg: 'bg-amber-700/50 text-white'
    },
    {
      id: 'Fire',
      label: 'Fire',
      subLabel: 'Flames & Toxic Smoke',
      marathi: 'आग',
      icon: Flame,
      color: 'text-red-500',
      activeBg: 'bg-red-600 text-white shadow-red-500/30',
      activeBorder: 'border-red-400',
      badgeBg: 'bg-red-700/50 text-white'
    },
    {
      id: 'Other',
      label: 'Other Hazards',
      subLabel: 'Landslides & Storms',
      marathi: 'इतर आपत्ती',
      icon: AlertTriangle,
      color: 'text-purple-500',
      activeBg: 'bg-purple-600 text-white shadow-purple-500/30',
      activeBorder: 'border-purple-400',
      badgeBg: 'bg-purple-700/50 text-white'
    }
  ];

  // Helper to count how many items exist for each disaster
  const getCount = (id: DisasterFilterType) => {
    if (id === 'ALL') {
      return incidents.length + riskZones.length;
    }
    const incCount = incidents.filter(i => matchDisasterCategory(id, i.hazardType, i.title)).length;
    const zoneCount = riskZones.filter(z => matchDisasterCategory(id, z.hazardType, z.name)).length;
    return incCount + zoneCount;
  };

  if (variant === 'minimal') {
    return (
      <div className={`flex items-center gap-1.5 overflow-x-auto scrollbar-thin py-1 ${className}`}>
        {disasterOptions.map(opt => {
          const Icon = opt.icon;
          const isSelected = activeDisasterFilter === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setActiveDisasterFilter(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                isSelected
                  ? `${opt.activeBg} shadow-sm font-black`
                  : 'bg-[#0B1F3A] text-slate-300 hover:text-white hover:bg-[#1E3A5F] border border-[#1E3A5F]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{opt.label}</span>
              <span className={`text-[10px] px-1 py-0.2 rounded-full ${isSelected ? 'bg-black/20' : 'bg-slate-700/60'}`}>
                {getCount(opt.id)}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Switcher Card Header */}
      <div className="bg-[#0B1F3A] text-white p-3 sm:p-4 rounded-2xl border border-[#1E3A5F] shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00A6A6] animate-pulse" />
            <span className="text-xs font-black tracking-wide uppercase text-white">
              SELECT DISASTER TYPE • आपत्ती प्रकार निवडा
            </span>
            <span className="text-[11px] text-[#94A3B8] hidden sm:inline">
              (Switch to view Flood, Earthquake, Fire or Other)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[#00E5E5] bg-[#00A6A6]/20 border border-[#00A6A6]/40 px-2 py-0.5 rounded">
              Active: {activeDisasterFilter.toUpperCase()}
            </span>
            {activeDisasterFilter !== 'ALL' && (
              <button
                onClick={() => setActiveDisasterFilter('ALL')}
                className="text-[11px] text-[#94A3B8] hover:text-white underline cursor-pointer"
              >
                Reset to All
              </button>
            )}
          </div>
        </div>

        {/* 5 Main Interactive Switch Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-2.5">
          {disasterOptions.map(opt => {
            const Icon = opt.icon;
            const isSelected = activeDisasterFilter === opt.id;
            const count = getCount(opt.id);

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveDisasterFilter(opt.id)}
                className={`p-2.5 sm:p-3 rounded-xl border-2 transition-all flex flex-col justify-between text-left group cursor-pointer relative overflow-hidden ${
                  isSelected
                    ? `${opt.activeBg} ${opt.activeBorder} shadow-lg scale-[1.02] ring-2 ring-white/20`
                    : 'bg-[#071322] text-slate-200 border-[#1E3A5F] hover:border-[#38BDF8]/50 hover:bg-[#0B1F3A]'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-black/20 text-white' : 'bg-[#102A4C] ' + opt.color
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-black/25 text-white' : 'bg-[#1E3A5F] text-[#94A3B8]'
                  }`}>
                    {count}
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-xs sm:text-sm font-black tracking-tight leading-tight ${
                      isSelected ? 'text-white' : 'text-white group-hover:text-[#00E5E5]'
                    }`}>
                      {opt.label}
                    </span>
                  </div>
                  <div className={`text-[10px] mt-0.5 leading-tight ${
                    isSelected ? 'text-white/80' : 'text-[#94A3B8]'
                  }`}>
                    <span className="font-semibold text-[11px]">{opt.marathi}</span> • {opt.subLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dynamic Context Guidance Strip */}
        {showGuidance && (
          <div className="mt-3 pt-3 border-t border-[#1E3A5F]/70 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base">
                {activeDisasterFilter === 'Flood' ? '🌊' :
                 activeDisasterFilter === 'Earthquake' ? '🌋' :
                 activeDisasterFilter === 'Fire' ? '🔥' :
                 activeDisasterFilter === 'Other' ? '⚠️' : '🌐'}
              </span>
              <div className="text-xs text-slate-300">
                {activeDisasterFilter === 'Flood' && (
                  <span>
                    <strong className="text-white">FLOOD SAFETY RULE:</strong> Move to higher ground immediately. Never drive or step into running flood water.
                  </span>
                )}
                {activeDisasterFilter === 'Earthquake' && (
                  <span>
                    <strong className="text-white">EARTHQUAKE SAFETY RULE:</strong> <strong>DROP, COVER, AND HOLD ON</strong> under sturdy furniture. Turn off LPG gas cylinder!
                  </span>
                )}
                {activeDisasterFilter === 'Fire' && (
                  <span>
                    <strong className="text-white">FIRE SAFETY RULE:</strong> <strong>STAY LOW UNDER SMOKE</strong>. Cover face with wet cloth. Never use elevators.
                  </span>
                )}
                {activeDisasterFilter === 'Other' && (
                  <span>
                    <strong className="text-white">LANDSLIDE & STORM SAFETY:</strong> Listen for rumbling hillside sounds. Move away from steep slopes and ravines.
                  </span>
                )}
                {activeDisasterFilter === 'ALL' && (
                  <span>
                    <strong className="text-white">ALL ACTIVE DISASTERS:</strong> Showing live floods, earthquakes, fire alerts, and landslides across Maharashtra & active areas.
                  </span>
                )}
              </div>
            </div>

            <span className="text-[10px] text-[#00E5E5] bg-[#00A6A6]/20 px-2 py-0.5 rounded font-mono">
              Filters Map, Warnings & SOS
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
