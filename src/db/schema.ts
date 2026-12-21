import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('User'),
  role: text('role').notNull().default('citizen'), // 'citizen' | 'officer' | 'admin'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const sosRequests = pgTable('sos_requests', {
  id: text('id').primaryKey(),
  emergencyType: text('emergency_type').notNull(),
  peopleAffected: integer('people_affected').notNull().default(1),
  assistanceRequired: text('assistance_required').notNull().default('Rescue'),
  description: text('description').notNull(),
  locationLat: doublePrecision('location_lat').notNull(),
  locationLng: doublePrecision('location_lng').notNull(),
  locationAddress: text('location_address').notNull(),
  locationDistrict: text('location_district'),
  priority: text('priority').notNull().default('MODERATE'), // LOW | MODERATE | HIGH | CRITICAL
  aiPriorityScore: integer('ai_priority_score').notNull().default(50),
  aiPriorityRationale: text('ai_priority_rationale').notNull().default(''),
  aiSuggestedType: text('ai_suggested_type'),
  aiSuggestedSeverity: text('ai_suggested_severity'),
  aiProvider: text('ai_provider'), // 'groq' | 'gemini' | 'heuristic'
  isDuplicate: boolean('is_duplicate').notNull().default(false),
  duplicateOfId: text('duplicate_of_id'),
  duplicateConfidence: integer('duplicate_confidence').notNull().default(0),
  status: text('status').notNull().default('REQUEST RECEIVED'),
  reporterName: text('reporter_name').notNull().default('Resident Citizen'),
  phone: text('phone').notNull(),
  userId: text('user_id'),
  specialNeeds: text('special_needs'),
  assignedTeamId: text('assigned_team_id'),
  assignedTeamName: text('assigned_team_name'),
  assignedAt: text('assigned_at'),
  verifiedByOfficer: boolean('verified_by_officer').notNull().default(false),
  verifiedByUid: text('verified_by_uid'),
  verifiedAt: timestamp('verified_at'),
  claimedByUid: text('claimed_by_uid'),
  claimedByName: text('claimed_by_name'),
  claimedAt: timestamp('claimed_at'),
  timestamp: text('timestamp').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const rescueTeams = pgTable('rescue_teams', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  unitCode: text('unit_code').notNull(),
  type: text('type').notNull(),
  personnelCount: integer('personnel_count').notNull().default(4),
  equipmentJson: text('equipment_json').notNull().default('[]'),
  status: text('status').notNull().default('AVAILABLE'),
  locationLat: doublePrecision('location_lat').notNull(),
  locationLng: doublePrecision('location_lng').notNull(),
  locationAddress: text('location_address').notNull(),
  currentAssignmentId: text('current_assignment_id'),
  contactFreq: text('contact_freq').notNull().default('CH-01'),
  leaderName: text('leader_name').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const facilities = pgTable('facilities', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  locationLat: doublePrecision('location_lat').notNull(),
  locationLng: doublePrecision('location_lng').notNull(),
  locationAddress: text('location_address').notNull(),
  capacity: integer('capacity').notNull().default(100),
  currentOccupancy: integer('current_occupancy').notNull().default(0),
  availableBeds: integer('available_beds'),
  icuBedsAvailable: integer('icu_beds_available'),
  foodDaysRemaining: integer('food_days_remaining'),
  resourcesJson: text('resources_json').notNull().default('[]'),
  contactPhone: text('contact_phone').notNull(),
  status: text('status').notNull().default('Operational'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const disasterAlerts = pgTable('disaster_alerts', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  hazardType: text('hazard_type').notNull(),
  severity: text('severity').notNull().default('MODERATE'),
  region: text('region').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  radiusKm: doublePrecision('radius_km').notNull().default(5),
  issuedAt: text('issued_at').notNull(),
  expiresAt: text('expires_at').notNull(),
  headline: text('headline').notNull(),
  instructionsJson: text('instructions_json').notNull().default('[]'),
  source: text('source').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const verificationReports = pgTable('verification_reports', {
  id: text('id').primaryKey(),
  claimText: text('claim_text').notNull(),
  submittedAt: text('submitted_at').notNull(),
  status: text('status').notNull().default('UNVERIFIED'),
  confidenceScore: integer('confidence_score').notNull().default(70),
  factorAnalysisJson: text('factor_analysis_json').notNull().default('{}'),
  summary: text('summary').notNull(),
  detailedExplanation: text('detailed_explanation').notNull(),
  adviceToCitizens: text('advice_to_citizens').notNull(),
  attachedFile: text('attached_file'),
  createdByUid: text('created_by_uid'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const earlyWarnings = pgTable('early_warnings', {
  id: text('id').primaryKey(),
  predictedDisaster: text('predicted_disaster').notNull(),
  riskLevel: text('risk_level').notNull().default('LOW'), // LOW | MODERATE | HIGH | CRITICAL
  region: text('region').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  predictionBasis: text('prediction_basis').notNull(),
  confidenceScore: integer('confidence_score').notNull().default(70),
  sensorMetricsJson: text('sensor_metrics_json').notNull().default('{}'),
  thresholdTriggered: text('threshold_triggered').notNull().default('Normal conditions'),
  aiProvider: text('ai_provider').notNull().default('heuristic'), // 'groq' | 'gemini' | 'heuristic'
  dataSource: text('data_source').notNull().default('open-meteo'), // 'open-meteo' | 'fallback'
  forecastWindow: text('forecast_window').notNull().default('Next 24 hours'),
  recommendedActionsJson: text('recommended_actions_json').notNull().default('[]'),
  issuedAt: text('issued_at').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const reliefAllocations = pgTable('relief_allocations', {
  id: text('id').primaryKey(),
  itemName: text('item_name').notNull(),
  category: text('category').notNull(), // 'Food' | 'Water' | 'Medical' | 'Shelter Kit' | 'Clothing'
  quantity: integer('quantity').notNull().default(1),
  unit: text('unit').notNull().default('kits'),
  destinationZone: text('destination_zone').notNull(),
  facilityId: text('facility_id'),
  priority: text('priority').notNull().default('HIGH'), // LOW | MODERATE | HIGH | CRITICAL
  status: text('status').notNull().default('PLANNED'), // 'PLANNED' | 'DISPATCHED' | 'DELIVERED'
  notes: text('notes'),
  updatedByUid: text('updated_by_uid'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const volunteers = pgTable('volunteers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  district: text('district').notNull(),
  skills: text('skills').notNull(), // e.g., 'First Aid, Boat Driving'
  availability: text('availability').notNull().default('AVAILABLE'), // 'AVAILABLE' | 'ASSIGNED' | 'OFFLINE'
  assignedTask: text('assigned_task'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const donations = pgTable('donations', {
  id: text('id').primaryKey(),
  donorName: text('donor_name').notNull(),
  contact: text('contact').notNull(),
  category: text('category').notNull(), // 'Food' | 'Water' | 'Medical' | 'Clothing' | 'Funds'
  itemDescription: text('item_description').notNull(),
  quantity: integer('quantity').notNull().default(1),
  unit: text('unit').notNull().default('units'),
  district: text('district').notNull(),
  status: text('status').notNull().default('PLEDGED'), // 'PLEDGED' | 'MATCHED' | 'DELIVERED'
  matchedToZone: text('matched_to_zone'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const recoveryTasks = pgTable('recovery_tasks', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(), // 'Power' | 'Roads' | 'Water Supply' | 'Debris Clearing' | 'Shelter Rehab'
  district: text('district').notNull(),
  agency: text('agency').notNull().default('Municipal Response Unit'),
  progressPct: integer('progress_pct').notNull().default(0),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'IN PROGRESS' | 'COMPLETED'
  notes: text('notes'),
  updatedAt: timestamp('updated_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

