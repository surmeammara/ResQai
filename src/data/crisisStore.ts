import { useState, useEffect } from 'react';
import { 
  RiskZone, 
  Incident, 
  SOSRequest, 
  RescueTeam, 
  Facility, 
  DisasterAlert, 
  EarlyWarning, 
  VerificationReport, 
  NotificationItem,
  RiskLevel,
  SOSStatus,
  RescueTeamStatus,
  DisasterFilterType
} from '../types/crisis';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import { 
  INITIAL_RISK_ZONES, 
  INITIAL_INCIDENTS, 
  INITIAL_SOS_REQUESTS, 
  INITIAL_RESCUE_TEAMS, 
  INITIAL_FACILITIES, 
  INITIAL_ALERTS, 
  INITIAL_EARLY_WARNINGS, 
  INITIAL_VERIFICATIONS, 
  INITIAL_NOTIFICATIONS,
  PRESET_TEST_LOCATIONS
} from './mockCrisisData';

export interface UserLocationState {
  lat: number;
  lng: number;
  address: string;
  isSimulated: boolean;
  locationName: string;
  permissionGranted: boolean;
}

export interface ProximityRiskResult {
  isInsideRiskZone: boolean;
  currentRiskLevel: RiskLevel;
  matchedZone: RiskZone | null;
  distanceKm: number;
  warningMessage: string;
  recommendedAction: string;
}

// Haversine formula to compute distance between two coordinates in kilometers
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

// Local storage keys (v2 for Maharashtra integration)
const STORAGE_PREFIX = 'crisis_core_v2_';

function getInitialState<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const saved = localStorage.getItem(STORAGE_PREFIX + key);
    return saved ? JSON.parse(saved) : defaultValue;
  } catch (e) {
    console.warn('Failed to load localStorage key:', key, e);
    return defaultValue;
  }
}

function saveState<T>(key: string, value: T) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn('Failed to save to localStorage:', key, e);
  }
}

// Store listeners for reactive subscriptions across components
type Listener = () => void;
const listeners = new Set<Listener>();
function notify() {
  listeners.forEach(l => l());
}

export interface OfficerAuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  officerName: string;
  email: string | null;
  uid: string | null;
  role: string | null;
  badgeId: string;
  station: string;
  authError: string | null;
}

export interface SOSTriageResult {
  emergencyType: string;
  severity: RiskLevel;
  peopleAffected: number;
  assistanceRequired: string;
  specialNeeds?: string | null;
  priorityScore: number;
  rationale: string;
  aiProvider: 'groq' | 'gemini' | 'heuristic';
}

export interface SOSDuplicateMatch {
  id: string;
  distanceKm: number;
  similarity: number;
  reason: string;
  emergencyType: string;
  status: string;
  description: string;
}

export interface SOSDuplicateCheck {
  isDuplicate: boolean;
  duplicateOfId: string | null;
  duplicateConfidence: number;
  matches: SOSDuplicateMatch[];
}

// Global Store State
let activeRole: 'citizen' | 'officer' = 'citizen';
let officerAuth: OfficerAuthState = {
  isAuthenticated: false,
  isLoading: false,
  officerName: 'Officer Desk',
  email: null,
  uid: null,
  role: null,
  badgeId: 'EOC-CMD',
  station: 'Maharashtra Disaster Operations Center',
  authError: null
};
let isSyncing = false;
let lastSyncedAt: string | null = null;
let authListenerInitialized = false;
let syncStarted = false;

let citizenTab: 'home' | 'alerts' | 'gis' | 'sos' | 'verify' | 'relief' = 'home';
let officerTab: 'dashboard' | 'requests' | 'gis' | 'rescue' | 'facilities' | 'verify' | 'relief' = 'dashboard';

let userLocation: UserLocationState = getInitialState('user_loc', {
  lat: PRESET_TEST_LOCATIONS[0].lat,
  lng: PRESET_TEST_LOCATIONS[0].lng,
  address: PRESET_TEST_LOCATIONS[0].address,
  isSimulated: true,
  locationName: PRESET_TEST_LOCATIONS[0].name,
  permissionGranted: true
});

let sosRequests: SOSRequest[] = getInitialState('sos_requests', INITIAL_SOS_REQUESTS);
let rescueTeams: RescueTeam[] = getInitialState('rescue_teams', INITIAL_RESCUE_TEAMS);
let riskZones: RiskZone[] = getInitialState('risk_zones', INITIAL_RISK_ZONES);
let incidents: Incident[] = getInitialState('incidents', INITIAL_INCIDENTS);
let facilities: Facility[] = getInitialState('facilities', INITIAL_FACILITIES);
let alerts: DisasterAlert[] = getInitialState('alerts', INITIAL_ALERTS);
let earlyWarnings: EarlyWarning[] = getInitialState('early_warnings', INITIAL_EARLY_WARNINGS);
let verifications: VerificationReport[] = getInitialState('verifications', INITIAL_VERIFICATIONS);
let notifications: NotificationItem[] = getInitialState('notifications', INITIAL_NOTIFICATIONS);

// Active selected SOS on citizen side for tracking
let activeCitizenSOSId: string | null = getInitialState('active_sos_id', sosRequests[0]?.id || null);

// Full-screen GIS selected marker focus
let focusedGisTarget: { type: string; id: string } | null = null;

// Global Disaster Filter: 'ALL' | 'Flood' | 'Earthquake' | 'Fire' | 'Other'
let activeDisasterFilter: DisasterFilterType = getInitialState('disaster_filter', 'ALL');

export function matchDisasterCategory(filter: DisasterFilterType, hazardOrEmergency: string, titleOrDesc: string = ''): boolean {
  if (filter === 'ALL') return true;
  const target = `${hazardOrEmergency || ''} ${titleOrDesc || ''}`.toLowerCase();
  
  if (filter === 'Flood') {
    return target.includes('flood') || target.includes('water') || target.includes('submerged') || target.includes('inundat') || target.includes('dam') || target.includes('river');
  }
  if (filter === 'Earthquake') {
    return target.includes('earthquake') || target.includes('quake') || target.includes('tremor') || target.includes('seismic') || target.includes('fissure') || target.includes('rubble') || target.includes('debris') || target.includes('masonry') || target.includes('shaking');
  }
  if (filter === 'Fire') {
    return target.includes('fire') || target.includes('wildfire') || target.includes('blaze') || target.includes('burn') || target.includes('smoke') || target.includes('flame');
  }
  if (filter === 'Other') {
    return target.includes('landslide') || target.includes('mud') || target.includes('storm') || target.includes('cyclone') || target.includes('hazmat') || target.includes('chemical') || target.includes('accident') || target.includes('medical') || target.includes('other');
  }
  return true;
}

export const crisisStore = {
  // Getters
  getRole: () => activeRole,
  getOfficerAuth: () => officerAuth,
  getCitizenTab: () => citizenTab,
  getOfficerTab: () => officerTab,
  getUserLocation: () => userLocation,
  getSOSRequests: () => sosRequests,
  getRescueTeams: () => rescueTeams,
  getRiskZones: () => riskZones,
  getIncidents: () => incidents,
  getFacilities: () => facilities,
  getAlerts: () => alerts,
  getEarlyWarnings: () => earlyWarnings,
  getVerifications: () => verifications,
  getNotifications: () => notifications,
  getActiveCitizenSOSId: () => activeCitizenSOSId,
  getFocusedGisTarget: () => focusedGisTarget,
  getActiveDisasterFilter: () => activeDisasterFilter,
  getIsSyncing: () => isSyncing,
  getLastSyncedAt: () => lastSyncedAt,

  // Filtered queries based on active disaster mode
  getFilteredRiskZones: () => riskZones.filter(z => matchDisasterCategory(activeDisasterFilter, z.hazardType, z.name + ' ' + z.description)),
  getFilteredIncidents: () => incidents.filter(i => matchDisasterCategory(activeDisasterFilter, i.hazardType, i.title + ' ' + i.description)),
  getFilteredAlerts: () => alerts.filter(a => matchDisasterCategory(activeDisasterFilter, a.hazardType, a.title + ' ' + a.headline)),
  getFilteredSOSRequests: () => sosRequests.filter(s => matchDisasterCategory(activeDisasterFilter, s.emergencyType, s.description + ' ' + s.assistanceRequired)),
  getFilteredEarlyWarnings: () => earlyWarnings.filter(w => matchDisasterCategory(activeDisasterFilter, w.predictedDisaster, w.predictedDisaster + ' ' + w.region)),

  // Setters & Actions
  setActiveDisasterFilter: (filter: DisasterFilterType) => {
    activeDisasterFilter = filter;
    saveState('disaster_filter', filter);
    notify();
  },

  setRole: (role: 'citizen' | 'officer') => {
    activeRole = role;
    notify();
  },

  setCitizenTab: (tab: 'home' | 'alerts' | 'gis' | 'sos' | 'verify' | 'relief') => {
    citizenTab = tab;
    notify();
  },

  setOfficerTab: (tab: 'dashboard' | 'requests' | 'gis' | 'rescue' | 'facilities' | 'verify' | 'relief') => {
    officerTab = tab;
    notify();
  },

  setFocusedGisTarget: (target: { type: string; id: string } | null) => {
    focusedGisTarget = target;
    notify();
  },

  // Shared PostgreSQL Sync
  syncFromServer: async (): Promise<boolean> => {
    if (typeof window === 'undefined' || isSyncing) return false;
    isSyncing = true;
    notify();
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) return false;
      const data = await res.json();
      if (Array.isArray(data.sosRequests)) {
        sosRequests = data.sosRequests;
        saveState('sos_requests', sosRequests);
        if (!activeCitizenSOSId && sosRequests.length > 0) {
          activeCitizenSOSId = sosRequests[0].id;
          saveState('active_sos_id', activeCitizenSOSId);
        }
      }
      if (Array.isArray(data.rescueTeams) && data.rescueTeams.length > 0) {
        rescueTeams = data.rescueTeams;
        saveState('rescue_teams', rescueTeams);
      }
      if (Array.isArray(data.facilities) && data.facilities.length > 0) {
        facilities = data.facilities;
        saveState('facilities', facilities);
      }
      if (Array.isArray(data.alerts) && data.alerts.length > 0) {
        alerts = data.alerts;
        saveState('alerts', alerts);
      }
      if (Array.isArray(data.verifications) && data.verifications.length > 0) {
        verifications = data.verifications;
        saveState('verifications', verifications);
      }
      try {
        const predRes = await fetch('/api/predictions');
        if (predRes.ok) {
          const predData = await predRes.json();
          if (Array.isArray(predData.earlyWarnings) && predData.earlyWarnings.length > 0) {
            earlyWarnings = predData.earlyWarnings;
            saveState('early_warnings', earlyWarnings);
          }
        }
      } catch {
        // Keep cached early warnings if predictions endpoint is briefly unavailable
      }
      lastSyncedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return true;
    } catch {
      return false;
    } finally {
      isSyncing = false;
      notify();
    }
  },

  refreshLivePredictions: async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/predictions/refresh', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not refresh live weather & river data.' };
      }
      if (Array.isArray(data.earlyWarnings) && data.earlyWarnings.length > 0) {
        earlyWarnings = data.earlyWarnings;
        saveState('early_warnings', earlyWarnings);
      }
      crisisStore.addNotification({
        title: 'Live Weather & River Risk Updated',
        message: `Refreshed ${earlyWarnings.length} Maharashtra river & rainfall monitoring zones.`,
        type: 'warning',
        severity: earlyWarnings.some(w => w.riskLevel === 'CRITICAL') ? 'critical' : 'low',
        actionRoute: 'alerts'
      });
      notify();
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Network error refreshing predictions.' };
    }
  },

  // Officer Auth (Firebase Google Auth + PostgreSQL role verification)
  verifySessionOfficer: async (): Promise<boolean> => {
    try {
      const res = await authFetch('/api/auth/me');
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        officerAuth = {
          ...officerAuth,
          isAuthenticated: false,
          isLoading: false,
          authError: data.error || 'Unable to verify officer access.'
        };
        notify();
        return false;
      }

      const role = String(data.user.role || 'citizen');
      if (role !== 'officer' && role !== 'admin') {
        officerAuth = {
          ...officerAuth,
          isAuthenticated: false,
          isLoading: false,
          uid: data.user.uid || null,
          email: data.user.email || null,
          role,
          authError: `Account ${data.user.email || ''} is registered as "${role}". Officer access is restricted.`
        };
        notify();
        return false;
      }

      officerAuth = {
        isAuthenticated: true,
        isLoading: false,
        officerName: data.user.displayName || data.user.email || 'Authorized Officer',
        email: data.user.email || null,
        uid: data.user.uid || null,
        role,
        badgeId: `EOC-${String(data.user.uid || 'CMD').slice(0, 6).toUpperCase()}`,
        station: 'Maharashtra Disaster Operations Center',
        authError: null
      };
      notify();
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication check failed.';
      officerAuth = {
        ...officerAuth,
        isAuthenticated: false,
        isLoading: false,
        authError: msg
      };
      notify();
      return false;
    }
  },

  loginOfficerWithGoogle: async (): Promise<boolean> => {
    officerAuth = { ...officerAuth, isLoading: true, authError: null };
    notify();
    try {
      await signInWithGoogle();
      return await crisisStore.verifySessionOfficer();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.';
      officerAuth = {
        ...officerAuth,
        isAuthenticated: false,
        isLoading: false,
        authError: message.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed before completing.'
          : message
      };
      notify();
      return false;
    }
  },

  logoutOfficer: async () => {
    try {
      await logOut();
    } catch {
      // ignore signOut errors during reset
    }
    officerAuth = {
      isAuthenticated: false,
      isLoading: false,
      officerName: 'Officer Desk',
      email: null,
      uid: null,
      role: null,
      badgeId: 'EOC-CMD',
      station: 'Maharashtra Disaster Operations Center',
      authError: null
    };
    activeRole = 'citizen';
    notify();
  },

  // Location Evaluation
  setUserLocation: (newLoc: Partial<UserLocationState>) => {
    userLocation = { ...userLocation, ...newLoc };
    saveState('user_loc', userLocation);
    notify();
  },

  setPresetLocation: (index: number) => {
    const preset = PRESET_TEST_LOCATIONS[index] || PRESET_TEST_LOCATIONS[0];
    userLocation = {
      lat: preset.lat,
      lng: preset.lng,
      address: preset.address,
      isSimulated: true,
      locationName: preset.name,
      permissionGranted: true
    };
    saveState('user_loc', userLocation);

    // Auto trigger notification if entering dangerous zone
    const risk = crisisStore.evaluateUserRisk();
    if (risk.currentRiskLevel === 'CRITICAL' || risk.currentRiskLevel === 'HIGH') {
      crisisStore.addNotification({
        title: `Warning: Entered ${risk.matchedZone?.name || 'Hazard Zone'}`,
        message: risk.warningMessage,
        type: 'alert',
        severity: risk.currentRiskLevel === 'CRITICAL' ? 'critical' : 'high',
        actionRoute: 'alerts'
      });
    }

    notify();
  },

  requestRealGPS: (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !navigator.geolocation) {
        crisisStore.addNotification({
          title: 'GPS Unavailable',
          message: 'Geolocation is not supported by your browser environment.',
          type: 'alert',
          severity: 'moderate'
        });
        resolve(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lng = Number(pos.coords.longitude.toFixed(4));

          let locationName = `GPS (${lat}, ${lng})`;
          let address = `Live Coordinates: ${lat}, ${lng}`;

          try {
            const res = await fetch(`/api/reverse-geocode?lat=${lat}&lng=${lng}`);
            if (res.ok) {
              const data = await res.json();
              if (data.locationName) locationName = data.locationName;
              if (data.address) address = data.address;
            }
          } catch (e) {
            console.warn('Reverse geocode fetch failed, using coordinates:', e);
          }

          userLocation = {
            lat,
            lng,
            address,
            isSimulated: false,
            locationName,
            permissionGranted: true
          };
          saveState('user_loc', userLocation);

          // Evaluate risk for real location
          const risk = crisisStore.evaluateUserRisk();
          crisisStore.addNotification({
            title: `📍 Current Location Detected`,
            message: `Updated to: ${locationName} (${lat}, ${lng}). Threat status: ${risk.currentRiskLevel}.`,
            type: 'system',
            severity: risk.currentRiskLevel === 'CRITICAL' ? 'critical' : risk.currentRiskLevel === 'HIGH' ? 'high' : 'low',
            actionRoute: 'alerts'
          });

          notify();
          resolve(true);
        },
        (err) => {
          console.warn('Geolocation denied or failed:', err);
          let errMsg = 'Location permission was denied or unavailable. Please click "Allow" when your browser prompts for location.';
          if (err.code === 2) {
            errMsg = 'Location position unavailable. Try checking your internet or GPS connection.';
          } else if (err.code === 3) {
            errMsg = 'Location request timed out. Please try again.';
          }
          crisisStore.addNotification({
            title: 'Location Access Notice',
            message: errMsg,
            type: 'alert',
            severity: 'moderate'
          });
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  },

  // Proximity Risk Analysis
  evaluateUserRisk: (): ProximityRiskResult => {
    const userLat = userLocation.lat;
    const userLng = userLocation.lng;

    let highestRisk: RiskLevel = 'LOW';
    let closestZone: RiskZone | null = null;
    let minDistance = 9999;
    let isInside = false;

    const riskWeight: Record<RiskLevel, number> = {
      'CRITICAL': 4,
      'HIGH': 3,
      'MODERATE': 2,
      'LOW': 1
    };

    for (const zone of riskZones) {
      const dist = calculateDistanceKm(userLat, userLng, zone.center[0], zone.center[1]);
      if (dist < minDistance) {
        minDistance = dist;
      }

      if (dist <= zone.radiusKm) {
        isInside = true;
        if (!closestZone || riskWeight[zone.riskLevel] > riskWeight[highestRisk]) {
          highestRisk = zone.riskLevel;
          closestZone = zone;
        }
      }
    }

    if (isInside && closestZone) {
      return {
        isInsideRiskZone: true,
        currentRiskLevel: highestRisk,
        matchedZone: closestZone,
        distanceKm: minDistance,
        warningMessage: `Your current location is WITHIN the ${closestZone.name}. Evacuation Status: ${closestZone.evacuationStatus}.`,
        recommendedAction: closestZone.evacuationStatus === 'Mandatory Evacuation'
          ? 'Evacuate immediately along designated high-ground corridors. Do not wait.'
          : 'Prepare go-bag, charge mobile devices, and monitor emergency bulletins.'
      };
    }

    // Check if near a risk zone (< 4km away)
    if (minDistance <= 4 && riskZones.length > 0) {
      const nearest = riskZones.reduce((prev, curr) => {
        const d1 = calculateDistanceKm(userLat, userLng, prev.center[0], prev.center[1]);
        const d2 = calculateDistanceKm(userLat, userLng, curr.center[0], curr.center[1]);
        return d2 < d1 ? curr : prev;
      });

      return {
        isInsideRiskZone: false,
        currentRiskLevel: nearest.riskLevel === 'CRITICAL' ? 'MODERATE' : 'LOW',
        matchedZone: nearest,
        distanceKm: minDistance,
        warningMessage: `You are ${minDistance} km from ${nearest.name} (${nearest.hazardType}).`,
        recommendedAction: 'Stay alert for expanding hazard boundaries and flood crest progression.'
      };
    }

    return {
      isInsideRiskZone: false,
      currentRiskLevel: 'LOW',
      matchedZone: null,
      distanceKm: minDistance,
      warningMessage: 'Your current location is outside active hazard and flood inundation zones.',
      recommendedAction: 'Maintain normal vigilance and keep emergency contacts ready.'
    };
  },

  // Smart SOS Management
  createSOSRequest: (req: Omit<SOSRequest, 'id' | 'timestamp' | 'status' | 'aiPriorityScore' | 'aiPriorityRationale' | 'priority'>) => {
    // Smart AI Prioritization heuristic
    let score = 50;
    const notes: string[] = [];

    if (req.peopleAffected >= 5) {
      score += 25;
      notes.push(`${req.peopleAffected} persons at risk (+25)`);
    } else if (req.peopleAffected >= 2) {
      score += 15;
      notes.push(`${req.peopleAffected} persons at risk (+15)`);
    }

    if (req.emergencyType === 'Flood' || req.emergencyType === 'Trapped') {
      score += 20;
      notes.push(`High acute entrapment risk: ${req.emergencyType} (+20)`);
    } else if (req.emergencyType === 'Medical') {
      score += 18;
      notes.push(`Urgent medical intervention needed (+18)`);
    }

    // Check proximity to critical risk zones
    const riskCheck = crisisStore.evaluateUserRisk();
    if (riskCheck.isInsideRiskZone && riskCheck.currentRiskLevel === 'CRITICAL') {
      score += 15;
      notes.push(`Located inside Critical Risk Zone (+15)`);
    }

    if (req.specialNeeds && req.specialNeeds.trim().length > 0) {
      score += 10;
      notes.push(`Special needs / vulnerable demographic flagged (+10)`);
    }

    score = Math.min(score, 99);

    let priority: RiskLevel = 'LOW';
    if (score >= 85) priority = 'CRITICAL';
    else if (score >= 70) priority = 'HIGH';
    else if (score >= 50) priority = 'MODERATE';

    const newId = `SOS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRequest: SOSRequest = {
      ...req,
      id: newId,
      timestamp: 'Just now',
      status: 'REQUEST RECEIVED',
      priority,
      aiPriorityScore: score,
      aiPriorityRationale: notes.join(' • ') || 'Standard emergency assessment protocol',
      verifiedByOfficer: false
    };

    sosRequests = [newRequest, ...sosRequests];
    activeCitizenSOSId = newId;
    saveState('sos_requests', sosRequests);
    saveState('active_sos_id', activeCitizenSOSId);

    // Add alert notification
    crisisStore.addNotification({
      title: `Emergency Request Logged: ${newId}`,
      message: `Priority: ${priority} (${score}/100). EOC dispatch has queued your distress signal.`,
      type: 'sos_update',
      severity: priority === 'CRITICAL' ? 'critical' : priority === 'HIGH' ? 'high' : 'moderate',
      actionRoute: 'sos'
    });

    notify();
    return newRequest;
  },

  submitSOSRequestAsync: async (
    req: Omit<SOSRequest, 'id' | 'timestamp' | 'status' | 'aiPriorityScore' | 'aiPriorityRationale' | 'priority'>
  ): Promise<{ sosRequest: SOSRequest; triage?: SOSTriageResult; duplicateCheck?: SOSDuplicateCheck; savedToServer: boolean }> => {
    try {
      const res = await fetch('/api/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req)
      });
      if (res.ok) {
        const data = await res.json();
        const serverReq: SOSRequest = data.sosRequest;
        sosRequests = [serverReq, ...sosRequests.filter(s => s.id !== serverReq.id)];
        activeCitizenSOSId = serverReq.id;
        saveState('sos_requests', sosRequests);
        saveState('active_sos_id', activeCitizenSOSId);

        crisisStore.addNotification({
          title: `Emergency Request Logged: ${serverReq.id}`,
          message: `Priority: ${serverReq.priority} (${serverReq.aiPriorityScore}/100)${serverReq.isDuplicate ? ' • Possible duplicate flagged for officer review.' : ''}`,
          type: 'sos_update',
          severity: serverReq.priority === 'CRITICAL' ? 'critical' : serverReq.priority === 'HIGH' ? 'high' : 'moderate',
          actionRoute: 'sos'
        });
        notify();
        return {
          sosRequest: serverReq,
          triage: data.triage,
          duplicateCheck: data.duplicateCheck,
          savedToServer: true
        };
      }
    } catch (e) {
      console.warn('POST /api/sos failed, saving locally as offline fallback:', e);
    }

    const fallbackReq = crisisStore.createSOSRequest(req);
    return { sosRequest: fallbackReq, savedToServer: false };
  },

  claimSOSRequest: async (id: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await authFetch(`/api/sos/${encodeURIComponent(id)}/claim`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (data.sosRequest) {
        sosRequests = sosRequests.map(item => item.id === id ? data.sosRequest : item);
        saveState('sos_requests', sosRequests);
        notify();
      }
      if (!res.ok) {
        const msg = data.error || 'Could not claim this request.';
        crisisStore.addNotification({
          title: `Claim Blocked: ${id}`,
          message: msg,
          type: 'alert',
          severity: 'moderate'
        });
        return { ok: false, error: msg };
      }
      crisisStore.addNotification({
        title: `Request Claimed: ${id}`,
        message: 'You now hold the active dispatch lock for this emergency.',
        type: 'sos_update',
        severity: 'low'
      });
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to claim request.';
      return { ok: false, error: msg };
    }
  },

  releaseSOSClaim: async (id: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await authFetch(`/api/sos/${encodeURIComponent(id)}/release`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not release claim.' };
      }
      if (data.sosRequest) {
        sosRequests = sosRequests.map(item => item.id === id ? data.sosRequest : item);
        saveState('sos_requests', sosRequests);
        notify();
      }
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unable to release claim.' };
    }
  },

  verifySOSRequest: async (
    id: string,
    opts?: { isDuplicate?: boolean; duplicateOfId?: string; status?: SOSStatus }
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await authFetch(`/api/sos/${encodeURIComponent(id)}/verify`, {
        method: 'POST',
        body: JSON.stringify(opts || {})
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || 'Could not verify SOS request.';
        crisisStore.addNotification({ title: `Verification Failed: ${id}`, message: msg, type: 'alert', severity: 'moderate' });
        return { ok: false, error: msg };
      }
      if (data.sosRequest) {
        sosRequests = sosRequests.map(item => item.id === id ? data.sosRequest : item);
        saveState('sos_requests', sosRequests);
      }
      crisisStore.addNotification({
        title: `Officer Verification Logged: ${id}`,
        message: opts?.isDuplicate ? 'Marked as duplicate report.' : 'Verified and cleared for team dispatch.',
        type: 'sos_update',
        severity: 'low'
      });
      notify();
      return { ok: true };
    } catch (err: unknown) {
      return { ok: false, error: err instanceof Error ? err.message : 'Verification failed.' };
    }
  },

  updateSOSStatus: async (id: string, newStatus: SOSStatus, notes?: string) => {
    if (officerAuth.isAuthenticated) {
      try {
        const res = await authFetch(`/api/sos/${encodeURIComponent(id)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          crisisStore.addNotification({
            title: `Status Update Rejected: ${id}`,
            message: data.error || 'Unauthorized or locked request.',
            type: 'alert',
            severity: 'high'
          });
          return;
        }
        if (data.sosRequest) {
          sosRequests = sosRequests.map(item => item.id === id ? data.sosRequest : item);
        }
      } catch (e) {
        console.warn('Status API update failed:', e);
        return;
      }
    } else {
      sosRequests = sosRequests.map(item => item.id === id ? { ...item, status: newStatus, verifiedByOfficer: true } : item);
    }

    saveState('sos_requests', sosRequests);

    crisisStore.addNotification({
      title: `SOS Status Updated: ${id}`,
      message: `Request status transitioned to: ${newStatus}${notes ? ` - ${notes}` : ''}`,
      type: 'sos_update',
      severity: newStatus === 'RESOLVED' ? 'low' : 'high',
      actionRoute: 'sos'
    });

    notify();
  },

  assignRescueTeamToSOS: async (sosId: string, teamId: string): Promise<{ ok: boolean; error?: string }> => {
    const targetTeam = rescueTeams.find(t => t.id === teamId);
    if (!targetTeam) return { ok: false, error: 'Selected rescue team not found.' };

    if (officerAuth.isAuthenticated) {
      try {
        const res = await authFetch(`/api/sos/${encodeURIComponent(sosId)}/assign`, {
          method: 'POST',
          body: JSON.stringify({ teamId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data.error || 'Unable to assign team.';
          crisisStore.addNotification({
            title: `Dispatch Blocked: ${sosId}`,
            message: msg,
            type: 'alert',
            severity: 'high'
          });
          return { ok: false, error: msg };
        }
        if (data.sosRequest) {
          sosRequests = sosRequests.map(req => req.id === sosId ? data.sosRequest : req);
        }
        if (data.team) {
          rescueTeams = rescueTeams.map(t => t.id === teamId ? data.team : t);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Dispatch request failed.';
        return { ok: false, error: msg };
      }
    } else {
      sosRequests = sosRequests.map(req => req.id === sosId ? {
        ...req,
        assignedTeamId: teamId,
        assignedTeamName: targetTeam.name,
        assignedAt: 'Just now',
        status: 'RESCUE ASSIGNED' as const,
        verifiedByOfficer: true
      } : req);
      rescueTeams = rescueTeams.map(t => t.id === teamId ? {
        ...t,
        status: 'EN ROUTE' as const,
        currentAssignmentId: sosId
      } : t);
    }

    saveState('sos_requests', sosRequests);
    saveState('rescue_teams', rescueTeams);

    crisisStore.addNotification({
      title: `Rescue Team Dispatched to ${sosId}`,
      message: `${targetTeam.name} is EN ROUTE to scene. Radio freq: ${targetTeam.contactFreq}.`,
      type: 'rescue',
      severity: 'high',
      actionRoute: 'sos'
    });

    notify();
    return { ok: true };
  },

  updateRescueTeamStatus: async (teamId: string, status: RescueTeamStatus) => {
    if (officerAuth.isAuthenticated) {
      try {
        const res = await authFetch(`/api/teams/${encodeURIComponent(teamId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          crisisStore.addNotification({
            title: 'Team Update Failed',
            message: data.error || 'Could not update rescue team status.',
            type: 'alert',
            severity: 'moderate'
          });
          return;
        }
        if (data.team) {
          rescueTeams = rescueTeams.map(t => t.id === teamId ? data.team : t);
        }
      } catch (e) {
        console.warn('Team status API failed:', e);
        return;
      }
    } else {
      rescueTeams = rescueTeams.map(t => t.id === teamId ? { ...t, status } : t);
    }

    saveState('rescue_teams', rescueTeams);
    notify();
  },

  // Verification Engine
  addVerificationReport: async (report: VerificationReport) => {
    verifications = [report, ...verifications.filter(v => v.id !== report.id)];
    saveState('verifications', verifications);

    if (officerAuth.isAuthenticated) {
      try {
        await authFetch('/api/verifications', {
          method: 'POST',
          body: JSON.stringify({ report })
        });
      } catch (e) {
        console.warn('Verification report DB save failed:', e);
      }
    }

    crisisStore.addNotification({
      title: `Fact-Check Completed: ${report.status}`,
      message: report.summary,
      type: 'system',
      severity: report.status === 'CONTRADICTED' || report.status === 'HIGH CONCERN' ? 'high' : 'low',
      actionRoute: 'verify'
    });

    notify();
  },

  // Notifications
  addNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const newItem: NotificationItem = {
      ...item,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: 'Just now',
      read: false
    };
    notifications = [newItem, ...notifications];
    saveState('notifications', notifications);
    notify();
  },

  markNotificationRead: (id: string) => {
    notifications = notifications.map(n => n.id === id ? { ...n, read: true } : n);
    saveState('notifications', notifications);
    notify();
  },

  markAllNotificationsRead: () => {
    notifications = notifications.map(n => ({ ...n, read: true }));
    saveState('notifications', notifications);
    notify();
  },

  // Subscribe hook
  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  // Reset local view cache & re-sync from shared database
  resetDemoData: () => {
    localStorage.clear();
    sosRequests = [...INITIAL_SOS_REQUESTS];
    rescueTeams = [...INITIAL_RESCUE_TEAMS];
    riskZones = [...INITIAL_RISK_ZONES];
    incidents = [...INITIAL_INCIDENTS];
    facilities = [...INITIAL_FACILITIES];
    alerts = [...INITIAL_ALERTS];
    earlyWarnings = [...INITIAL_EARLY_WARNINGS];
    verifications = [...INITIAL_VERIFICATIONS];
    notifications = [...INITIAL_NOTIFICATIONS];
    activeCitizenSOSId = sosRequests[0]?.id || null;
    userLocation = {
      lat: PRESET_TEST_LOCATIONS[0].lat,
      lng: PRESET_TEST_LOCATIONS[0].lng,
      address: PRESET_TEST_LOCATIONS[0].address,
      isSimulated: true,
      locationName: PRESET_TEST_LOCATIONS[0].name,
      permissionGranted: true
    };
    notify();
    void crisisStore.syncFromServer();
  }
};

// React hook for consuming crisisStore
export function useCrisisStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = crisisStore.subscribe(() => setTick(t => t + 1));

    if (typeof window !== 'undefined' && !authListenerInitialized) {
      authListenerInitialized = true;
      onAuthStateChanged(auth, (user) => {
        if (user) {
          void crisisStore.verifySessionOfficer();
        } else {
          officerAuth = {
            isAuthenticated: false,
            isLoading: false,
            officerName: 'Officer Desk',
            email: null,
            uid: null,
            role: null,
            badgeId: 'EOC-CMD',
            station: 'Maharashtra Disaster Operations Center',
            authError: null
          };
          notify();
        }
      });
    }

    if (typeof window !== 'undefined' && !syncStarted) {
      syncStarted = true;
      void crisisStore.syncFromServer();
      setInterval(() => {
        if (document.visibilityState === 'visible') {
          void crisisStore.syncFromServer();
        }
      }, 15000);
    }

    return () => {
      unsub();
    };
  }, []);

  return {
    role: crisisStore.getRole(),
    setRole: crisisStore.setRole,
    officerAuth: crisisStore.getOfficerAuth(),
    loginOfficerWithGoogle: crisisStore.loginOfficerWithGoogle,
    logoutOfficer: crisisStore.logoutOfficer,
    syncFromServer: crisisStore.syncFromServer,
    refreshLivePredictions: crisisStore.refreshLivePredictions,
    isSyncing: crisisStore.getIsSyncing(),
    lastSyncedAt: crisisStore.getLastSyncedAt(),
    citizenTab: crisisStore.getCitizenTab(),
    setCitizenTab: crisisStore.setCitizenTab,
    officerTab: crisisStore.getOfficerTab(),
    setOfficerTab: crisisStore.setOfficerTab,
    userLocation: crisisStore.getUserLocation(),
    setUserLocation: crisisStore.setUserLocation,
    setPresetLocation: crisisStore.setPresetLocation,
    requestRealGPS: crisisStore.requestRealGPS,
    proximityRisk: crisisStore.evaluateUserRisk(),
    sosRequests: crisisStore.getSOSRequests(),
    rescueTeams: crisisStore.getRescueTeams(),
    riskZones: crisisStore.getRiskZones(),
    incidents: crisisStore.getIncidents(),
    facilities: crisisStore.getFacilities(),
    alerts: crisisStore.getAlerts(),
    earlyWarnings: crisisStore.getEarlyWarnings(),
    verifications: crisisStore.getVerifications(),
    notifications: crisisStore.getNotifications(),
    unreadCount: crisisStore.getNotifications().filter(n => !n.read).length,
    activeCitizenSOSId: crisisStore.getActiveCitizenSOSId(),
    focusedGisTarget: crisisStore.getFocusedGisTarget(),
    // Global Disaster Switcher ('ALL' | 'Flood' | 'Earthquake' | 'Fire' | 'Other')
    activeDisasterFilter: crisisStore.getActiveDisasterFilter(),
    setActiveDisasterFilter: crisisStore.setActiveDisasterFilter,
    matchDisasterCategory,
    filteredRiskZones: crisisStore.getFilteredRiskZones(),
    filteredIncidents: crisisStore.getFilteredIncidents(),
    filteredAlerts: crisisStore.getFilteredAlerts(),
    filteredSOSRequests: crisisStore.getFilteredSOSRequests(),
    filteredEarlyWarnings: crisisStore.getFilteredEarlyWarnings(),

    createSOSRequest: crisisStore.createSOSRequest,
    submitSOSRequestAsync: crisisStore.submitSOSRequestAsync,
    claimSOSRequest: crisisStore.claimSOSRequest,
    releaseSOSClaim: crisisStore.releaseSOSClaim,
    verifySOSRequest: crisisStore.verifySOSRequest,
    updateSOSStatus: crisisStore.updateSOSStatus,
    assignRescueTeamToSOS: crisisStore.assignRescueTeamToSOS,
    updateRescueTeamStatus: crisisStore.updateRescueTeamStatus,
    addVerificationReport: crisisStore.addVerificationReport,
    addNotification: crisisStore.addNotification,
    markNotificationRead: crisisStore.markNotificationRead,
    markAllNotificationsRead: crisisStore.markAllNotificationsRead,
    resetDemoData: crisisStore.resetDemoData
  };
}
