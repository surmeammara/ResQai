export type HazardType = 
  | 'Flood'
  | 'Flash Flood'
  | 'Landslide'
  | 'Wildfire'
  | 'Building Fire'
  | 'Earthquake'
  | 'Severe Storm'
  | 'Tsunami'
  | 'Industrial Hazmat'
  | 'Medical Emergency';

export type DisasterFilterType = 'ALL' | 'Flood' | 'Earthquake' | 'Fire' | 'Other';

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type SOSStatus = 
  | 'REQUEST RECEIVED'
  | 'UNDER REVIEW'
  | 'RESCUE ASSIGNED'
  | 'IN PROGRESS'
  | 'RESOLVED';

export type RescueTeamStatus = 
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'EN ROUTE'
  | 'ON SCENE'
  | 'COMPLETED';

export type VerificationStatus = 
  | 'SUPPORTED'
  | 'UNVERIFIED'
  | 'CONTRADICTED'
  | 'HIGH CONCERN';

export interface GeoLocation {
  lat: number;
  lng: number;
  address: string;
  district?: string;
}

export interface RiskZone {
  id: string;
  name: string;
  hazardType: HazardType;
  riskLevel: RiskLevel;
  center: [number, number]; // [lat, lng]
  radiusKm: number;
  description: string;
  affectedPopulation: number;
  waterLevelOrMetric?: string;
  evacuationStatus: 'Mandatory Evacuation' | 'Voluntary Advisory' | 'Shelter in Place' | 'Normal Monitoring';
}

export interface Incident {
  id: string;
  title: string;
  hazardType: HazardType;
  severity: RiskLevel;
  location: GeoLocation;
  description: string;
  reportedAt: string;
  status: 'ACTIVE' | 'CONTAINING' | 'RESOLVED';
  casualtiesReported: number;
  peopleEvacuated: number;
  roadsBlocked: string[];
}

export interface SOSRequest {
  id: string;
  emergencyType: string;
  peopleAffected: number;
  assistanceRequired: string; // 'Rescue' | 'Medical' | 'Evacuation' | 'Transport' | 'Other'
  description: string;
  location: GeoLocation;
  priority: RiskLevel;
  aiPriorityScore: number; // 0 - 100
  aiPriorityRationale: string;
  aiSuggestedType?: string;
  aiSuggestedSeverity?: RiskLevel;
  aiProvider?: 'groq' | 'gemini' | 'heuristic';
  isDuplicate?: boolean;
  duplicateOfId?: string;
  duplicateConfidence?: number;
  status: SOSStatus;
  reporterName: string;
  phone: string;
  userId?: string;
  specialNeeds?: string; // elderly, infants, trapped under debris
  assignedTeamId?: string;
  assignedTeamName?: string;
  assignedAt?: string;
  timestamp: string;
  verifiedByOfficer?: boolean;
  verifiedByUid?: string;
  verifiedAt?: string;
  claimedByUid?: string;
  claimedByName?: string;
  claimedAt?: string;
}

export interface RescueTeam {
  id: string;
  name: string;
  unitCode: string;
  type: 'Urban Search & Rescue' | 'Swiftwater Rescue / Boat' | 'Medical Evac' | 'Fire & Hazmat' | 'Aerial Drone Recon';
  personnelCount: number;
  equipment: string[];
  status: RescueTeamStatus;
  currentLocation: GeoLocation;
  currentAssignmentId?: string;
  contactFreq: string;
  leaderName: string;
}

export interface Facility {
  id: string;
  name: string;
  type: 'Hospital' | 'Shelter' | 'Emergency Supply Depot' | 'Command Post';
  location: GeoLocation;
  capacity: number;
  currentOccupancy: number;
  availableBeds?: number;
  icuBedsAvailable?: number;
  foodDaysRemaining?: number;
  resources: string[];
  contactPhone: string;
  status: 'Operational' | 'Near Capacity' | 'Critical Load';
}

export interface DisasterAlert {
  id: string;
  title: string;
  hazardType: HazardType;
  severity: RiskLevel;
  region: string;
  coordinates: { lat: number; lng: number };
  radiusKm: number;
  issuedAt: string;
  expiresAt: string;
  headline: string;
  instructions: string[];
  source: string;
}

export interface EarlyWarning {
  id: string;
  predictedDisaster: string;
  riskLevel: RiskLevel;
  region: string;
  coordinates: { lat: number; lng: number };
  predictionBasis: string;
  confidenceScore: number; // e.g. 88%
  sensorMetrics: {
    rainfallMm?: number;
    rainfall24hMm?: number;
    riverLevelMeters?: number;
    riverDischargeM3s?: number;
    soilSaturationPct?: number;
    windSpeedKmh?: number;
    temperatureC?: number;
    crestEstimateHours?: number;
  };
  thresholdTriggered?: string;
  aiProvider?: 'groq' | 'gemini' | 'heuristic';
  dataSource?: 'open-meteo' | 'fallback';
  forecastWindow: string;
  issuedAt: string;
  recommendedActions: string[];
}

export interface ReliefAllocation {
  id: string;
  itemName: string;
  category: 'Food' | 'Water' | 'Medical' | 'Shelter Kit' | 'Clothing';
  quantity: number;
  unit: string;
  destinationZone: string;
  facilityId?: string;
  priority: RiskLevel;
  status: 'PLANNED' | 'DISPATCHED' | 'DELIVERED';
  notes?: string;
  updatedAt?: string;
}

export interface VolunteerRecord {
  id: string;
  name: string;
  phone: string;
  district: string;
  skills: string;
  availability: 'AVAILABLE' | 'ASSIGNED' | 'OFFLINE';
  assignedTask?: string;
}

export interface DonationRecord {
  id: string;
  donorName: string;
  contact: string;
  category: 'Food' | 'Water' | 'Medical' | 'Clothing' | 'Funds';
  itemDescription: string;
  quantity: number;
  unit: string;
  district: string;
  status: 'PLEDGED' | 'MATCHED' | 'DELIVERED';
  matchedToZone?: string;
}

export interface RecoveryTask {
  id: string;
  title: string;
  category: 'Power' | 'Roads' | 'Water Supply' | 'Debris Clearing' | 'Shelter Rehab';
  district: string;
  agency: string;
  progressPct: number;
  status: 'PENDING' | 'IN PROGRESS' | 'COMPLETED';
  notes?: string;
  updatedAt?: string;
}

export interface VerificationReport {
  id: string;
  claimText: string;
  submittedAt: string;
  status: VerificationStatus;
  confidenceScore: number;
  factorAnalysis: {
    sourceCredibility: string;
    locationConsistency: string;
    timestampConsistency: string;
    supportingEvidence: string;
    conflictingReports: string;
  };
  summary: string;
  detailedExplanation: string;
  adviceToCitizens: string;
  attachedFile?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'alert' | 'sos_update' | 'warning' | 'rescue' | 'system';
  severity: 'low' | 'moderate' | 'high' | 'critical';
  timestamp: string;
  read: boolean;
  actionRoute?: 'alerts' | 'gis' | 'sos' | 'verify' | 'home' | 'relief';
}
