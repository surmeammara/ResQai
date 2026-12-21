import React from 'react';
import { GISMapViewer } from './GISMapViewer';
import { useCrisisStore } from '../../data/crisisStore';
import { X, ShieldAlert, Crosshair, MapPin } from 'lucide-react';

interface GISMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSOS?: (sosId: string) => void;
}

export const GISMapModal: React.FC<GISMapModalProps> = ({
  isOpen,
  onClose,
  onSelectSOS
}) => {
  const {
    filteredRiskZones,
    filteredIncidents,
    filteredSOSRequests,
    rescueTeams,
    facilities,
    userLocation
  } = useCrisisStore();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full h-[96vh] max-w-7xl bg-[#071322] border border-[#1E3A5F] rounded-2xl flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#0B1F3A] border-b border-[#1E3A5F] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 z-20">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00A6A6]/20 border border-[#00A6A6] flex items-center justify-center text-[#00A6A6]">
              <Crosshair className="w-5 h-5 animate-spin" style={{ animationDuration: '20s' }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-white font-bold text-base tracking-wide">
                  LIVE EMERGENCY DANGER MAP
                </h2>
                <span className="bg-[#D32F2F]/20 text-[#EF4444] border border-[#D32F2F]/40 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  LIVE DANGER RADAR
                </span>
              </div>
              <p className="text-xs text-[#94A3B8]">
                Active Area: {userLocation.locationName} • Live disaster danger, rescue teams & shelters
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-2 text-[#94A3B8] hover:text-white hover:bg-[#1E3A5F] rounded-lg transition-colors cursor-pointer"
              title="Close Full Screen GIS"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Fullscreen Map Viewer */}
        <div className="flex-1 w-full h-full relative">
          <GISMapViewer
            riskZones={filteredRiskZones}
            incidents={filteredIncidents}
            sosRequests={filteredSOSRequests}
            rescueTeams={rescueTeams}
            facilities={facilities}
            userLocation={userLocation}
            isFullScreenMode={true}
            className="w-full h-full rounded-none border-none"
            onSelectSOS={onSelectSOS}
          />
        </div>
      </div>
    </div>
  );
};
