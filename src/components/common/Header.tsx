import React, { useState } from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { 
  ShieldAlert, 
  MapPin, 
  Bell, 
  User, 
  Radio, 
  ExternalLink, 
  Check, 
  CheckCheck,
  ChevronDown,
  Navigation2,
  AlertTriangle,
  Compass,
  LogOut,
  Layers,
  Menu,
  X
} from 'lucide-react';
import { PRESET_TEST_LOCATIONS } from '../../data/mockCrisisData';

interface HeaderProps {
  onOpenGISModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenGISModal }) => {
  const {
    role,
    setRole,
    officerAuth,
    logoutOfficer,
    citizenTab,
    setCitizenTab,
    officerTab,
    setOfficerTab,
    userLocation,
    setPresetLocation,
    requestRealGPS,
    proximityRisk,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead
  } = useCrisisStore();

  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  const handleGPSClick = async () => {
    setIsGpsLoading(true);
    await requestRealGPS();
    setIsGpsLoading(false);
    setShowLocationPicker(false);
  };

  // Color badge for risk
  const getRiskColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return 'bg-[#D32F2F] text-white animate-pulse';
      case 'HIGH':
        return 'bg-[#F59E0B] text-slate-900 font-bold';
      case 'MODERATE':
        return 'bg-amber-100 text-amber-900 border border-amber-300';
      default:
        return 'bg-[#2E7D32] text-white';
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B1F3A] text-white border-b border-[#1E3A5F] shadow-lg">
      {/* Top Interface Switch Bar */}
      <div className="bg-[#071322] border-b border-[#142B47] px-4 py-1.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00A6A6] animate-pulse" />
          <span className="text-[#94A3B8] text-[11px] hidden sm:inline">
            DISASTER SAFETY & RESCUE SYSTEM • ACTIVE AREA: {userLocation.address?.toLowerCase().includes('maharashtra') || userLocation.locationName?.toLowerCase().includes('maharashtra') ? 'MAHARASHTRA, INDIA 🇮🇳' : 'METRO CITY'}
          </span>
          <span className="text-[#94A3B8] text-[11px] sm:hidden">
            {userLocation.address?.toLowerCase().includes('maharashtra') ? 'MAHARASHTRA 🇮🇳' : 'RESQAI ACTIVE'}
          </span>
        </div>

        {/* Central Dual Interface Toggle Switch */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-[#64748B] hidden md:inline">VIEW AS:</span>
          <div className="inline-flex p-0.5 rounded-lg bg-[#0B1F3A] border border-[#1E3A5F]">
            <button
              onClick={() => {
                setRole('citizen');
              }}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                role === 'citizen'
                  ? 'bg-[#1565C0] text-white shadow-md'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>👤 Regular Person</span>
            </button>

            <button
              onClick={() => {
                setRole('officer');
              }}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                role === 'officer'
                  ? 'bg-[#D32F2F] text-white shadow-md'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>🛡️ Rescue Officer</span>
              {officerAuth.isAuthenticated && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-6">
          <div 
            onClick={() => {
              if (role === 'citizen') setCitizenTab('home');
              else setOfficerTab('dashboard');
            }}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1565C0] to-[#00A6A6] p-0.5 shadow-md group-hover:shadow-[#00A6A6]/40 transition-shadow">
              <div className="w-full h-full bg-[#0B1F3A] rounded-[10px] flex items-center justify-center">
                <Radio className="w-5 h-5 text-[#00A6A6] group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-black tracking-tight text-white font-sans">
                  RESQ<span className="text-[#00A6A6]">AI</span>
                </h1>
                <span className="bg-[#00A6A6]/20 border border-[#00A6A6]/50 text-[#00E5E5] text-[9px] font-bold px-1.5 py-0.5 rounded font-mono">
                  EMERGENCY HELP
                </span>
              </div>
              <p className="text-[10px] text-[#94A3B8] tracking-wider uppercase">
                {role === 'citizen' ? 'Safety & Help for Everyone' : 'Rescue Command Center'}
              </p>
            </div>
          </div>

          {/* Citizen Navigation Links */}
          {role === 'citizen' && (
            <nav className="hidden md:flex items-center gap-1 ml-4">
              {[
                { id: 'home', label: 'Home' },
                { id: 'alerts', label: 'Warnings & Alerts' },
                { id: 'gis', label: 'Emergency Map' },
                { id: 'sos', label: 'SOS' },
                { id: 'verify', label: 'Check News' },
                { id: 'relief', label: 'Relief & Help' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (tab.id === 'gis') {
                      onOpenGISModal();
                    } else {
                      setCitizenTab(tab.id as any);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                    citizenTab === tab.id && tab.id !== 'gis'
                      ? 'bg-[#1565C0] text-white shadow-sm'
                      : tab.id === 'sos'
                      ? 'text-[#EF4444] hover:bg-[#D32F2F]/20 font-bold'
                      : 'text-[#CBD5E1] hover:text-white hover:bg-[#1E3A5F]'
                  }`}
                >
                  {tab.id === 'sos' ? '🚨 SOS' : tab.label}
                </button>
              ))}
            </nav>
          )}

          {/* Officer Navigation Links */}
          {role === 'officer' && officerAuth.isAuthenticated && (
            <nav className="hidden lg:flex items-center gap-1 ml-2 xl:ml-4 overflow-x-auto py-1">
              {[
                { id: 'dashboard', label: 'Overview' },
                { id: 'requests', label: 'Help Requests' },
                { id: 'gis', label: 'Live Map' },
                { id: 'facilities', label: 'Hospitals & Shelters' },
                { id: 'verify', label: 'Check Rumors' },
                { id: 'rescue', label: 'Rescue Teams' },
                { id: 'relief', label: 'Relief & Recovery' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setOfficerTab(tab.id as any);
                    const targetId = 
                      tab.id === 'requests' ? 'section-requests' :
                      tab.id === 'gis' ? 'section-gis' :
                      tab.id === 'facilities' ? 'section-facilities' :
                      tab.id === 'verify' ? 'section-verify' :
                      tab.id === 'rescue' ? 'section-rescue' :
                      tab.id === 'relief' ? 'section-relief' :
                      'section-dashboard';
                    const el = document.getElementById(targetId);
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wide whitespace-nowrap cursor-pointer ${
                    officerTab === tab.id
                      ? 'bg-[#D32F2F] text-white shadow-sm ring-1 ring-red-400'
                      : 'text-[#CBD5E1] hover:text-white hover:bg-[#1E3A5F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          )}
        </div>

        {/* Right Side: Location Status, Notifications, Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Direct 1-Click Live GPS Button */}
          <button
            onClick={handleGPSClick}
            disabled={isGpsLoading}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer ${
              !userLocation.isSimulated
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-1 ring-emerald-400'
                : 'bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322]'
            }`}
            title="Detect my exact current live GPS location"
          >
            <Navigation2 className={`w-3.5 h-3.5 shrink-0 ${isGpsLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">
              {isGpsLoading ? 'Getting Location...' : !userLocation.isSimulated ? 'Live GPS Active' : 'My Current Location'}
            </span>
            <span className="sm:hidden font-mono text-[10px]">
              {isGpsLoading ? '...' : 'GPS'}
            </span>
          </button>

          {/* Location Status Pill with Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLocationPicker(!showLocationPicker)}
              className="flex items-center gap-2 bg-[#102A4C] hover:bg-[#1E3A5F] border border-[#1E3A5F] rounded-xl px-2 sm:px-2.5 py-1.5 text-xs text-left transition-colors max-w-[130px] sm:max-w-[180px]"
            >
              <div className={`w-2 h-2 rounded-full shrink-0 ${!userLocation.isSimulated ? 'bg-emerald-400 animate-pulse' : 'bg-[#00A6A6] animate-ping'}`} />
              <MapPin className="w-3.5 h-3.5 text-[#00A6A6] shrink-0" />
              <div className="hidden sm:block min-w-0 truncate">
                <div className="text-[9px] text-[#94A3B8] font-mono leading-none">
                  {!userLocation.isSimulated ? 'LIVE GPS' : 'LOCATION'}
                </div>
                <div className="font-semibold text-white truncate max-w-[110px] leading-tight text-xs">
                  {userLocation.locationName}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
            </button>

            {/* Location Selector Dropdown */}
            {showLocationPicker && (
              <div className="absolute right-0 mt-2 w-88 max-h-[85vh] overflow-y-auto bg-[#0B1F3A] border border-[#1E3A5F] rounded-xl shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between pb-2 border-b border-[#1E3A5F]">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Location & Disaster Zones
                  </span>
                  <button
                    onClick={() => setShowLocationPicker(false)}
                    className="text-xs text-[#94A3B8] hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                {/* Prominent Real GPS Button AT TOP */}
                <div className="pt-2.5 pb-2 border-b border-[#1E3A5F]">
                  <button
                    onClick={handleGPSClick}
                    disabled={isGpsLoading}
                    className="w-full py-2.5 px-3 bg-gradient-to-r from-[#00A6A6] to-emerald-500 hover:from-[#008F8F] hover:to-emerald-600 text-[#071322] font-black text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <Navigation2 className={`w-4 h-4 ${isGpsLoading ? 'animate-spin' : ''}`} />
                    <span>{isGpsLoading ? 'Detecting your GPS location...' : '🎯 USE MY REAL CURRENT LOCATION'}</span>
                  </button>
                  <p className="text-[10px] text-[#94A3B8] text-center mt-1">
                    Detects your exact live coordinates and checks local disaster threats.
                  </p>
                </div>

                <div className="py-2 space-y-3">
                  {/* Maharashtra, India Category */}
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#00E5E5] px-1 pb-1 uppercase tracking-wider">
                      <span>🇮🇳</span>
                      <span>Or Pick A Disaster Area (Maharashtra):</span>
                    </div>

                    <div className="space-y-1.5">
                      {PRESET_TEST_LOCATIONS.filter(p => p.address.toLowerCase().includes('maharashtra')).map(preset => {
                        const originalIdx = PRESET_TEST_LOCATIONS.findIndex(x => x.name === preset.name);
                        return (
                          <button
                            key={preset.name}
                            onClick={() => {
                              setPresetLocation(originalIdx);
                              setShowLocationPicker(false);
                            }}
                            className={`w-full text-left p-2 rounded-lg text-xs border transition-colors flex items-center justify-between cursor-pointer ${
                              userLocation.locationName === preset.name
                                ? 'bg-[#1565C0]/40 border-[#00A6A6] text-white ring-1 ring-[#00A6A6]'
                                : 'bg-[#071322] border-[#1E3A5F] text-[#CBD5E1] hover:border-[#00A6A6]'
                            }`}
                          >
                            <div className="max-w-[210px]">
                              <div className="font-semibold text-white truncate">{preset.name}</div>
                              <div className="text-[10px] text-[#94A3B8] truncate">{preset.address}</div>
                            </div>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap ${getRiskColor(preset.simulatedRisk)}`}>
                              {preset.simulatedRisk}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Other Reference Regions */}
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#94A3B8] px-1 pb-1 uppercase tracking-wider">
                      <span>🌐</span>
                      <span>Other Reference Areas</span>
                    </div>

                    <div className="space-y-1.5">
                      {PRESET_TEST_LOCATIONS.filter(p => !p.address.toLowerCase().includes('maharashtra')).map(preset => {
                        const originalIdx = PRESET_TEST_LOCATIONS.findIndex(x => x.name === preset.name);
                        return (
                          <button
                            key={preset.name}
                            onClick={() => {
                              setPresetLocation(originalIdx);
                              setShowLocationPicker(false);
                            }}
                            className={`w-full text-left p-2 rounded-lg text-xs border transition-colors flex items-center justify-between cursor-pointer ${
                              userLocation.locationName === preset.name
                                ? 'bg-[#1565C0]/40 border-[#00A6A6] text-white ring-1 ring-[#00A6A6]'
                                : 'bg-[#071322] border-[#1E3A5F] text-[#CBD5E1] hover:border-[#64748B]'
                            }`}
                          >
                            <div className="max-w-[210px]">
                              <div className="font-semibold text-white truncate">{preset.name}</div>
                              <div className="text-[10px] text-[#94A3B8] truncate">{preset.address}</div>
                            </div>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap ${getRiskColor(preset.simulatedRisk)}`}>
                              {preset.simulatedRisk}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E3A5F] rounded-xl transition-colors"
              title="Alert Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-[#D32F2F] text-white rounded-full text-[10px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#0B1F3A] border border-[#1E3A5F] rounded-xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between pb-2 border-b border-[#1E3A5F]">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Emergency Notifications</span>
                    {unreadCount > 0 && (
                      <span className="bg-[#D32F2F]/20 text-[#EF4444] text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-[#D32F2F]/40">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#00A6A6] hover:underline flex items-center gap-1"
                    >
                      <CheckCheck className="w-3 h-3" /> Mark all read
                    </button>
                  )}
                </div>

                <div className="py-2 max-h-72 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-xs text-[#94A3B8]">
                      No active emergency notices
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div
                        key={notif.id}
                        onClick={() => {
                          markNotificationRead(notif.id);
                          if (notif.actionRoute && role === 'citizen') {
                            setCitizenTab(notif.actionRoute as any);
                          }
                          setShowNotifications(false);
                        }}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          notif.read
                            ? 'bg-[#071322]/50 border-[#1E3A5F]/50 text-[#94A3B8]'
                            : 'bg-[#102A4C] border-[#00A6A6]/40 text-white shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-white text-xs">{notif.title}</h4>
                          <span className="text-[10px] text-[#94A3B8] whitespace-nowrap">{notif.timestamp}</span>
                        </div>
                        <p className="text-[11px] mt-1 text-[#CBD5E1] line-clamp-2">{notif.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile / Officer Badge */}
          <div className="flex items-center gap-2 shrink-0">
            {role === 'officer' && officerAuth.isAuthenticated ? (
              <div 
                className="flex items-center gap-1.5 bg-[#D32F2F]/20 border border-[#D32F2F]/40 px-2 sm:px-2.5 py-1 rounded-xl text-xs max-w-[140px] sm:max-w-[190px] min-w-0 overflow-hidden shadow-sm"
                title={`Logged in: ${officerAuth.officerName} • Badge: ${officerAuth.badgeId}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                <span className="font-bold text-white text-xs truncate min-w-0 max-w-[80px] sm:max-w-[120px] inline-block">
                  {officerAuth.officerName}
                </span>
                <button
                  onClick={logoutOfficer}
                  className="text-xs text-[#EF4444] hover:text-white p-1 rounded hover:bg-[#D32F2F]/40 shrink-0 ml-auto transition-colors"
                  title="Logout from EOC Operations"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-[#102A4C] border border-[#1E3A5F] px-2.5 py-1.5 rounded-xl text-xs text-[#CBD5E1] shrink-0">
                <User className="w-4 h-4 text-[#00A6A6] shrink-0" />
                <span className="font-semibold hidden sm:inline">Citizen User</span>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E3A5F] rounded-lg shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#071322] border-b border-[#1E3A5F] px-4 py-3 space-y-2">
          {role === 'citizen' ? (
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'home', label: 'Home' },
                { id: 'alerts', label: 'Alerts' },
                { id: 'gis', label: 'GIS Map' },
                { id: 'sos', label: '🚨 SOS' },
                { id: 'verify', label: 'Check News' },
                { id: 'relief', label: 'Relief & Help' }
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'gis') {
                      onOpenGISModal();
                    } else {
                      setCitizenTab(item.id as any);
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`p-2 rounded-lg text-xs font-semibold text-center ${
                    citizenTab === item.id
                      ? 'bg-[#1565C0] text-white'
                      : 'bg-[#0B1F3A] text-[#CBD5E1]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'dashboard', label: '📊 Overview' },
                { id: 'requests', label: '🚨 Help Requests' },
                { id: 'gis', label: '🗺️ Live Map' },
                { id: 'facilities', label: '🏥 Hospitals & Shelters' },
                { id: 'verify', label: '🛡️ Check Rumors' },
                { id: 'rescue', label: '🚑 Rescue Teams' },
                { id: 'relief', label: '📦 Relief & Recovery' }
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => {
                    setOfficerTab(item.id as any);
                    setMobileMenuOpen(false);
                    const targetId = 
                      item.id === 'requests' ? 'section-requests' :
                      item.id === 'gis' ? 'section-gis' :
                      item.id === 'facilities' ? 'section-facilities' :
                      item.id === 'verify' ? 'section-verify' :
                      item.id === 'rescue' ? 'section-rescue' :
                      item.id === 'relief' ? 'section-relief' :
                      'section-dashboard';
                    setTimeout(() => {
                      const el = document.getElementById(targetId);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }, 50);
                  }}
                  className={`p-2 rounded-lg text-xs font-semibold text-center transition-all ${
                    officerTab === item.id
                      ? 'bg-[#D32F2F] text-white ring-1 ring-red-400'
                      : 'bg-[#0B1F3A] text-[#CBD5E1] hover:bg-[#1E3A5F]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
