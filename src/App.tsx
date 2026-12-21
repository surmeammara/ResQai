import React, { useState } from 'react';
import { useCrisisStore } from './data/crisisStore';
import { Header } from './components/common/Header';
import { CitizenHome } from './components/citizen/CitizenHome';
import { LocationAlertsView } from './components/citizen/LocationAlertsView';
import { InformationVerificationView } from './components/citizen/InformationVerificationView';
import { SmartSOSView } from './components/citizen/SmartSOSView';
import { GISMapModal } from './components/gis/GISMapModal';
import { GISMapViewer } from './components/gis/GISMapViewer';
import { OfficerLogin } from './components/officer/OfficerLogin';
import { OfficerDashboard } from './components/officer/OfficerDashboard';
import { FloatingAIChatbot } from './components/chatbot/FloatingAIChatbot';
import { CommunityOpsView } from './components/common/CommunityOpsView';

export default function App() {
  const {
    role,
    citizenTab,
    officerTab,
    officerAuth,
    riskZones,
    incidents,
    sosRequests,
    rescueTeams,
    facilities,
    userLocation,
    setCitizenTab,
    filteredRiskZones,
    filteredIncidents,
    filteredSOSRequests
  } = useCrisisStore();

  const [isGISModalOpen, setIsGISModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172033] flex flex-col font-sans selection:bg-[#00A6A6] selection:text-white">
      {/* 1. System Header with Interface Switch */}
      <Header onOpenGISModal={() => setIsGISModalOpen(true)} />

      {/* 2. Main Body Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {role === 'citizen' ? (
          <div>
            {citizenTab === 'home' && (
              <CitizenHome
                onOpenGISModal={() => setIsGISModalOpen(true)}
                onOpenSOSModal={() => setCitizenTab('sos')}
              />
            )}

            {citizenTab === 'alerts' && (
              <LocationAlertsView onOpenGISModal={() => setIsGISModalOpen(true)} />
            )}

            {citizenTab === 'gis' && (
              <div className="space-y-4 pb-16">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-[#172033]">
                      LIVE EMERGENCY MAP
                    </h2>
                    <p className="text-xs text-[#667085]">
                      See danger zones, shelters, and rescue teams nearby
                    </p>
                  </div>
                  <span className="text-xs text-[#667085] font-medium bg-slate-100 px-2 py-1 rounded">
                    Full City Overview
                  </span>
                </div>
                <div className="h-[75vh] rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                  <GISMapViewer
                    riskZones={filteredRiskZones}
                    incidents={filteredIncidents}
                    sosRequests={filteredSOSRequests}
                    rescueTeams={rescueTeams}
                    facilities={facilities}
                    userLocation={userLocation}
                    isFullScreenMode={true}
                    className="h-full border-none rounded-none"
                  />
                </div>
              </div>
            )}

            {citizenTab === 'sos' && (
              <SmartSOSView onOpenGISModal={() => setIsGISModalOpen(true)} />
            )}

            {citizenTab === 'verify' && (
              <InformationVerificationView />
            )}

            {citizenTab === 'relief' && (
              <CommunityOpsView isOfficer={false} />
            )}
          </div>
        ) : (
          /* Emergency Officer / Admin Interface */
          <div>
            {!officerAuth.isAuthenticated ? (
              <OfficerLogin />
            ) : (
              <OfficerDashboard onOpenGISModal={() => setIsGISModalOpen(true)} />
            )}
          </div>
        )}
      </main>

      {/* 3. Floating Multilingual AI Chatbot (✦ AI ASSIST) */}
      <FloatingAIChatbot
        onOpenSOS={() => setCitizenTab('sos')}
        onOpenGIS={() => setIsGISModalOpen(true)}
      />

      {/* 4. Full-Screen GIS Situational Map Modal */}
      <GISMapModal
        isOpen={isGISModalOpen}
        onClose={() => setIsGISModalOpen(false)}
        onSelectSOS={() => {
          setIsGISModalOpen(false);
          setCitizenTab('sos');
        }}
      />

      {/* 5. Clean, Simple Footer */}
      <footer className="bg-[#0B1F3A] text-[#94A3B8] border-t border-[#1E3A5F] py-4 px-6 text-xs text-center">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00A6A6]" />
            <span className="text-white font-bold">ResqAi</span>
            <span>— Simple Emergency & Disaster Help System</span>
          </div>
          <div>
            <span>Live Help • Stay Safe During Storms, Floods & Crises</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
