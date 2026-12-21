import { and, desc, eq, isNull, ne, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  disasterAlerts,
  facilities,
  rescueTeams,
  sosRequests,
  verificationReports,
} from './schema.ts';
import {
  INITIAL_ALERTS,
  INITIAL_FACILITIES,
  INITIAL_RESCUE_TEAMS,
  INITIAL_SOS_REQUESTS,
  INITIAL_VERIFICATIONS,
} from '../data/mockCrisisData.ts';
import type {
  DisasterAlert,
  Facility,
  RescueTeam,
  RescueTeamStatus,
  RiskLevel,
  SOSRequest,
  SOSStatus,
  VerificationReport,
} from '../types/crisis.ts';

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

function textSimilarityScore(a: string, b: string): number {
  const normalize = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3),
    );
  const setA = normalize(a);
  const setB = normalize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let overlap = 0;
  for (const w of setA) {
    if (setB.has(w)) overlap++;
  }
  const union = setA.size + setB.size - overlap;
  return union > 0 ? overlap / union : 0;
}

function rowToSOS(row: typeof sosRequests.$inferSelect): SOSRequest {
  return {
    id: row.id,
    emergencyType: row.emergencyType,
    peopleAffected: row.peopleAffected,
    assistanceRequired: row.assistanceRequired,
    description: row.description,
    location: {
      lat: row.locationLat,
      lng: row.locationLng,
      address: row.locationAddress,
      district: row.locationDistrict ?? undefined,
    },
    priority: row.priority as RiskLevel,
    aiPriorityScore: row.aiPriorityScore,
    aiPriorityRationale: row.aiPriorityRationale,
    aiSuggestedType: row.aiSuggestedType ?? undefined,
    aiSuggestedSeverity: (row.aiSuggestedSeverity as RiskLevel) ?? undefined,
    aiProvider: (row.aiProvider as 'groq' | 'gemini' | 'heuristic') ?? undefined,
    isDuplicate: row.isDuplicate,
    duplicateOfId: row.duplicateOfId ?? undefined,
    duplicateConfidence: row.duplicateConfidence,
    status: row.status as SOSStatus,
    reporterName: row.reporterName,
    phone: row.phone,
    userId: row.userId ?? undefined,
    specialNeeds: row.specialNeeds ?? undefined,
    assignedTeamId: row.assignedTeamId ?? undefined,
    assignedTeamName: row.assignedTeamName ?? undefined,
    assignedAt: row.assignedAt ?? undefined,
    timestamp: row.timestamp,
    verifiedByOfficer: row.verifiedByOfficer,
    verifiedByUid: row.verifiedByUid ?? undefined,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : undefined,
    claimedByUid: row.claimedByUid ?? undefined,
    claimedByName: row.claimedByName ?? undefined,
    claimedAt: row.claimedAt ? row.claimedAt.toISOString() : undefined,
  };
}

function rowToTeam(row: typeof rescueTeams.$inferSelect): RescueTeam {
  return {
    id: row.id,
    name: row.name,
    unitCode: row.unitCode,
    type: row.type as RescueTeam['type'],
    personnelCount: row.personnelCount,
    equipment: safeJsonParse<string[]>(row.equipmentJson, []),
    status: row.status as RescueTeamStatus,
    currentLocation: {
      lat: row.locationLat,
      lng: row.locationLng,
      address: row.locationAddress,
    },
    currentAssignmentId: row.currentAssignmentId ?? undefined,
    contactFreq: row.contactFreq,
    leaderName: row.leaderName,
  };
}

function rowToFacility(row: typeof facilities.$inferSelect): Facility {
  return {
    id: row.id,
    name: row.name,
    type: row.type as Facility['type'],
    location: {
      lat: row.locationLat,
      lng: row.locationLng,
      address: row.locationAddress,
    },
    capacity: row.capacity,
    currentOccupancy: row.currentOccupancy,
    availableBeds: row.availableBeds ?? undefined,
    icuBedsAvailable: row.icuBedsAvailable ?? undefined,
    foodDaysRemaining: row.foodDaysRemaining ?? undefined,
    resources: safeJsonParse<string[]>(row.resourcesJson, []),
    contactPhone: row.contactPhone,
    status: row.status as Facility['status'],
  };
}

function rowToAlert(row: typeof disasterAlerts.$inferSelect): DisasterAlert {
  return {
    id: row.id,
    title: row.title,
    hazardType: row.hazardType as DisasterAlert['hazardType'],
    severity: row.severity as RiskLevel,
    region: row.region,
    coordinates: { lat: row.lat, lng: row.lng },
    radiusKm: row.radiusKm,
    issuedAt: row.issuedAt,
    expiresAt: row.expiresAt,
    headline: row.headline,
    instructions: safeJsonParse<string[]>(row.instructionsJson, []),
    source: row.source,
  };
}

function rowToVerification(row: typeof verificationReports.$inferSelect): VerificationReport {
  return {
    id: row.id,
    claimText: row.claimText,
    submittedAt: row.submittedAt,
    status: row.status as VerificationReport['status'],
    confidenceScore: row.confidenceScore,
    factorAnalysis: safeJsonParse(row.factorAnalysisJson, {
      sourceCredibility: '',
      locationConsistency: '',
      timestampConsistency: '',
      supportingEvidence: '',
      conflictingReports: '',
    }),
    summary: row.summary,
    detailedExplanation: row.detailedExplanation,
    adviceToCitizens: row.adviceToCitizens,
    attachedFile: row.attachedFile ?? undefined,
  };
}

// Lazily seeds initial Maharashtra operational records on first API read if tables are empty.
let seedPromise: Promise<void> | null = null;
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingTeams = await db.select({ id: rescueTeams.id }).from(rescueTeams).limit(1);
      if (existingTeams.length === 0) {
        await db
          .insert(rescueTeams)
          .values(
            INITIAL_RESCUE_TEAMS.map((t) => ({
              id: t.id,
              name: t.name,
              unitCode: t.unitCode,
              type: t.type,
              personnelCount: t.personnelCount,
              equipmentJson: JSON.stringify(t.equipment),
              status: t.status,
              locationLat: t.currentLocation.lat,
              locationLng: t.currentLocation.lng,
              locationAddress: t.currentLocation.address,
              currentAssignmentId: t.currentAssignmentId ?? null,
              contactFreq: t.contactFreq,
              leaderName: t.leaderName,
            })),
          )
          .onConflictDoNothing();
      }

      const existingFacilities = await db.select({ id: facilities.id }).from(facilities).limit(1);
      if (existingFacilities.length === 0) {
        await db
          .insert(facilities)
          .values(
            INITIAL_FACILITIES.map((f) => ({
              id: f.id,
              name: f.name,
              type: f.type,
              locationLat: f.location.lat,
              locationLng: f.location.lng,
              locationAddress: f.location.address,
              capacity: f.capacity,
              currentOccupancy: f.currentOccupancy,
              availableBeds: f.availableBeds ?? null,
              icuBedsAvailable: f.icuBedsAvailable ?? null,
              foodDaysRemaining: f.foodDaysRemaining ?? null,
              resourcesJson: JSON.stringify(f.resources),
              contactPhone: f.contactPhone,
              status: f.status,
            })),
          )
          .onConflictDoNothing();
      }

      const existingAlerts = await db.select({ id: disasterAlerts.id }).from(disasterAlerts).limit(1);
      if (existingAlerts.length === 0) {
        await db
          .insert(disasterAlerts)
          .values(
            INITIAL_ALERTS.map((a) => ({
              id: a.id,
              title: a.title,
              hazardType: a.hazardType,
              severity: a.severity,
              region: a.region,
              lat: a.coordinates.lat,
              lng: a.coordinates.lng,
              radiusKm: a.radiusKm,
              issuedAt: a.issuedAt,
              expiresAt: a.expiresAt,
              headline: a.headline,
              instructionsJson: JSON.stringify(a.instructions),
              source: a.source,
            })),
          )
          .onConflictDoNothing();
      }

      const existingSOS = await db.select({ id: sosRequests.id }).from(sosRequests).limit(1);
      if (existingSOS.length === 0) {
        await db
          .insert(sosRequests)
          .values(
            INITIAL_SOS_REQUESTS.map((s) => ({
              id: s.id,
              emergencyType: s.emergencyType,
              peopleAffected: s.peopleAffected,
              assistanceRequired: s.assistanceRequired,
              description: s.description,
              locationLat: s.location.lat,
              locationLng: s.location.lng,
              locationAddress: s.location.address,
              locationDistrict: s.location.district ?? null,
              priority: s.priority,
              aiPriorityScore: s.aiPriorityScore,
              aiPriorityRationale: s.aiPriorityRationale,
              aiSuggestedType: s.emergencyType,
              aiSuggestedSeverity: s.priority,
              aiProvider: 'heuristic',
              isDuplicate: false,
              duplicateConfidence: 0,
              status: s.status,
              reporterName: s.reporterName,
              phone: s.phone,
              userId: s.userId ?? null,
              specialNeeds: s.specialNeeds ?? null,
              assignedTeamId: s.assignedTeamId ?? null,
              assignedTeamName: s.assignedTeamName ?? null,
              assignedAt: s.assignedAt ?? null,
              verifiedByOfficer: Boolean(s.verifiedByOfficer),
              timestamp: s.timestamp,
            })),
          )
          .onConflictDoNothing();
      }

      const existingVerifs = await db
        .select({ id: verificationReports.id })
        .from(verificationReports)
        .limit(1);
      if (existingVerifs.length === 0) {
        await db
          .insert(verificationReports)
          .values(
            INITIAL_VERIFICATIONS.map((v) => ({
              id: v.id,
              claimText: v.claimText,
              submittedAt: v.submittedAt,
              status: v.status,
              confidenceScore: v.confidenceScore,
              factorAnalysisJson: JSON.stringify(v.factorAnalysis),
              summary: v.summary,
              detailedExplanation: v.detailedExplanation,
              adviceToCitizens: v.adviceToCitizens,
              attachedFile: v.attachedFile ?? null,
            })),
          )
          .onConflictDoNothing();
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

export async function getBootstrapData() {
  try {
    await ensureSeeded();
    const [sosRows, teamRows, facilityRows, alertRows, verifRows] = await Promise.all([
      db.select().from(sosRequests).orderBy(desc(sosRequests.aiPriorityScore), desc(sosRequests.createdAt)),
      db.select().from(rescueTeams),
      db.select().from(facilities),
      db.select().from(disasterAlerts).orderBy(desc(disasterAlerts.createdAt)),
      db.select().from(verificationReports).orderBy(desc(verificationReports.createdAt)),
    ]);

    return {
      sosRequests: sosRows.map(rowToSOS),
      rescueTeams: teamRows.map(rowToTeam),
      facilities: facilityRows.map(rowToFacility),
      alerts: alertRows.map(rowToAlert),
      verifications: verifRows.map(rowToVerification),
    };
  } catch (error) {
    console.error('Database bootstrap query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listSOSRequests(): Promise<SOSRequest[]> {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(sosRequests)
      .orderBy(desc(sosRequests.aiPriorityScore), desc(sosRequests.createdAt));
    return rows.map(rowToSOS);
  } catch (error) {
    console.error('Database listSOSRequests failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export interface DuplicateMatch {
  id: string;
  distanceKm: number;
  similarity: number;
  reason: string;
  emergencyType: string;
  status: string;
  description: string;
}

export async function detectDuplicateSOS(input: {
  lat?: number;
  lng?: number;
  phone?: string;
  description: string;
  emergencyType?: string;
  excludeId?: string;
}): Promise<{
  isDuplicate: boolean;
  duplicateOfId: string | null;
  duplicateConfidence: number;
  matches: DuplicateMatch[];
}> {
  try {
    await ensureSeeded();
    const activeRows = await db
      .select()
      .from(sosRequests)
      .where(ne(sosRequests.status, 'RESOLVED'))
      .orderBy(desc(sosRequests.createdAt))
      .limit(100);

    const normalizedPhone = (input.phone || '').replace(/\D/g, '').slice(-10);
    const matches: DuplicateMatch[] = [];

    for (const row of activeRows) {
      if (input.excludeId && row.id === input.excludeId) continue;

      const rowPhone = (row.phone || '').replace(/\D/g, '').slice(-10);
      const samePhone = normalizedPhone.length >= 8 && normalizedPhone === rowPhone;

      const hasCoords =
        typeof input.lat === 'number' &&
        typeof input.lng === 'number' &&
        Number.isFinite(input.lat) &&
        Number.isFinite(input.lng);
      const distKm = hasCoords
        ? haversineKm(input.lat!, input.lng!, row.locationLat, row.locationLng)
        : 999;

      const similarity = textSimilarityScore(input.description, row.description);
      const sameType =
        Boolean(input.emergencyType) &&
        row.emergencyType.toLowerCase() === input.emergencyType!.toLowerCase();

      const reasons: string[] = [];
      let score = 0;

      if (samePhone) {
        score += 55;
        reasons.push('Same phone number');
      }
      if (distKm <= 0.35) {
        score += 45;
        reasons.push(`Within ${distKm} km`);
      } else if (distKm <= 0.9 && sameType) {
        score += 30;
        reasons.push(`${distKm} km away (${row.emergencyType})`);
      }
      if (similarity >= 0.45) {
        score += 40;
        reasons.push(`High text similarity (${Math.round(similarity * 100)}%)`);
      } else if (similarity >= 0.28 && sameType) {
        score += 20;
        reasons.push(`Similar description (${Math.round(similarity * 100)}%)`);
      }

      if (score >= 55) {
        matches.push({
          id: row.id,
          distanceKm: distKm,
          similarity: Math.round(similarity * 100),
          reason: reasons.join(', '),
          emergencyType: row.emergencyType,
          status: row.status,
          description: row.description.slice(0, 140),
        });
      }
    }

    matches.sort((a, b) => b.similarity - a.similarity || a.distanceKm - b.distanceKm);
    const top = matches[0];
    if (!top) {
      return { isDuplicate: false, duplicateOfId: null, duplicateConfidence: 0, matches: [] };
    }

    const confidence = Math.min(98, Math.max(60, 55 + Math.round(top.similarity * 0.4) + (top.distanceKm <= 0.35 ? 15 : 0)));
    return {
      isDuplicate: true,
      duplicateOfId: top.id,
      duplicateConfidence: confidence,
      matches: matches.slice(0, 3),
    };
  } catch (error) {
    console.error('Database detectDuplicateSOS failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createSOSRecord(data: {
  emergencyType: string;
  peopleAffected: number;
  assistanceRequired: string;
  description: string;
  locationLat: number;
  locationLng: number;
  locationAddress: string;
  locationDistrict?: string;
  priority: RiskLevel;
  aiPriorityScore: number;
  aiPriorityRationale: string;
  aiSuggestedType: string;
  aiSuggestedSeverity: RiskLevel;
  aiProvider: 'groq' | 'gemini' | 'heuristic';
  isDuplicate: boolean;
  duplicateOfId: string | null;
  duplicateConfidence: number;
  reporterName: string;
  phone: string;
  userId?: string;
  specialNeeds?: string;
}): Promise<SOSRequest> {
  try {
    await ensureSeeded();
    const id = `SOS-2026-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const inserted = await db
      .insert(sosRequests)
      .values({
        id,
        emergencyType: data.emergencyType,
        peopleAffected: Math.max(1, Math.min(10000, Math.round(data.peopleAffected || 1))),
        assistanceRequired: data.assistanceRequired,
        description: data.description,
        locationLat: data.locationLat,
        locationLng: data.locationLng,
        locationAddress: data.locationAddress,
        locationDistrict: data.locationDistrict ?? null,
        priority: data.priority,
        aiPriorityScore: Math.max(0, Math.min(100, Math.round(data.aiPriorityScore))),
        aiPriorityRationale: data.aiPriorityRationale,
        aiSuggestedType: data.aiSuggestedType,
        aiSuggestedSeverity: data.aiSuggestedSeverity,
        aiProvider: data.aiProvider,
        isDuplicate: data.isDuplicate,
        duplicateOfId: data.duplicateOfId,
        duplicateConfidence: data.duplicateConfidence,
        status: 'REQUEST RECEIVED',
        reporterName: data.reporterName || 'Resident Citizen',
        phone: data.phone,
        userId: data.userId ?? null,
        specialNeeds: data.specialNeeds ?? null,
        verifiedByOfficer: false,
        timestamp: nowTime,
      })
      .returning();

    return rowToSOS(inserted[0]);
  } catch (error) {
    console.error('Database createSOSRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

// Atomic claim locking: prevents two officers from dispatching duplicate teams to the same SOS.
export async function claimSOSRecord(sosId: string, uid: string, officerName: string) {
  try {
    const updated = await db
      .update(sosRequests)
      .set({
        claimedByUid: uid,
        claimedByName: officerName,
        claimedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(sosRequests.id, sosId),
          or(isNull(sosRequests.claimedByUid), eq(sosRequests.claimedByUid, uid)),
        ),
      )
      .returning();

    if (updated.length > 0) {
      return { ok: true as const, request: rowToSOS(updated[0]) };
    }

    const existing = await db.select().from(sosRequests).where(eq(sosRequests.id, sosId)).limit(1);
    if (existing.length === 0) {
      return { ok: false as const, code: 404 as const, error: 'SOS request not found.' };
    }
    return {
      ok: false as const,
      code: 409 as const,
      error: `Already claimed by ${existing[0].claimedByName || 'another officer'}.`,
      request: rowToSOS(existing[0]),
    };
  } catch (error) {
    console.error('Database claimSOSRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function releaseSOSClaim(sosId: string, uid: string) {
  try {
    const updated = await db
      .update(sosRequests)
      .set({
        claimedByUid: null,
        claimedByName: null,
        claimedAt: null,
        updatedAt: new Date(),
      })
      .where(and(eq(sosRequests.id, sosId), eq(sosRequests.claimedByUid, uid)))
      .returning();

    if (updated.length === 0) {
      return null;
    }
    return rowToSOS(updated[0]);
  } catch (error) {
    console.error('Database releaseSOSClaim failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function verifySOSRecord(
  sosId: string,
  uid: string,
  options: { isDuplicate?: boolean; duplicateOfId?: string | null; status?: SOSStatus },
) {
  try {
    const existing = await db.select().from(sosRequests).where(eq(sosRequests.id, sosId)).limit(1);
    if (existing.length === 0) return null;

    const current = existing[0];
    const nextStatus: SOSStatus =
      options.status || (current.status === 'REQUEST RECEIVED' ? 'UNDER REVIEW' : (current.status as SOSStatus));

    const updated = await db
      .update(sosRequests)
      .set({
        verifiedByOfficer: true,
        verifiedByUid: uid,
        verifiedAt: new Date(),
        isDuplicate: typeof options.isDuplicate === 'boolean' ? options.isDuplicate : current.isDuplicate,
        duplicateOfId:
          options.duplicateOfId !== undefined ? options.duplicateOfId : current.duplicateOfId,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(sosRequests.id, sosId))
      .returning();

    return rowToSOS(updated[0]);
  } catch (error) {
    console.error('Database verifySOSRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateSOSStatusRecord(sosId: string, status: SOSStatus) {
  try {
    const updated = await db
      .update(sosRequests)
      .set({
        status,
        verifiedByOfficer: true,
        updatedAt: new Date(),
      })
      .where(eq(sosRequests.id, sosId))
      .returning();

    return updated[0] ? rowToSOS(updated[0]) : null;
  } catch (error) {
    console.error('Database updateSOSStatusRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function assignTeamToSOSRecord(sosId: string, teamId: string, officerUid: string) {
  try {
    const teamRows = await db.select().from(rescueTeams).where(eq(rescueTeams.id, teamId)).limit(1);
    if (teamRows.length === 0) {
      return { ok: false as const, code: 404 as const, error: 'Rescue team not found.' };
    }
    const team = teamRows[0];

    const sosRows = await db.select().from(sosRequests).where(eq(sosRequests.id, sosId)).limit(1);
    if (sosRows.length === 0) {
      return { ok: false as const, code: 404 as const, error: 'SOS request not found.' };
    }
    const sos = sosRows[0];
    if (sos.claimedByUid && sos.claimedByUid !== officerUid) {
      return {
        ok: false as const,
        code: 409 as const,
        error: `Locked by ${sos.claimedByName || 'another officer'}. Release lock before dispatching.`,
      };
    }

    const assignedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const [updatedSOS] = await db
      .update(sosRequests)
      .set({
        assignedTeamId: team.id,
        assignedTeamName: team.name,
        assignedAt,
        status: 'RESCUE ASSIGNED',
        verifiedByOfficer: true,
        verifiedByUid: sos.verifiedByUid ?? officerUid,
        verifiedAt: sos.verifiedAt ?? new Date(),
        updatedAt: new Date(),
      })
      .where(eq(sosRequests.id, sosId))
      .returning();

    const [updatedTeam] = await db
      .update(rescueTeams)
      .set({
        status: 'EN ROUTE',
        currentAssignmentId: sosId,
        updatedAt: new Date(),
      })
      .where(eq(rescueTeams.id, teamId))
      .returning();

    return {
      ok: true as const,
      request: rowToSOS(updatedSOS),
      team: rowToTeam(updatedTeam),
    };
  } catch (error) {
    console.error('Database assignTeamToSOSRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateTeamStatusRecord(teamId: string, status: RescueTeamStatus) {
  try {
    const updated = await db
      .update(rescueTeams)
      .set({
        status,
        currentAssignmentId: status === 'AVAILABLE' ? null : undefined,
        updatedAt: new Date(),
      })
      .where(eq(rescueTeams.id, teamId))
      .returning();
    return updated[0] ? rowToTeam(updated[0]) : null;
  } catch (error) {
    console.error('Database updateTeamStatusRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createVerificationRecord(report: VerificationReport, createdByUid?: string) {
  try {
    const inserted = await db
      .insert(verificationReports)
      .values({
        id: report.id,
        claimText: report.claimText,
        submittedAt: report.submittedAt,
        status: report.status,
        confidenceScore: report.confidenceScore,
        factorAnalysisJson: JSON.stringify(report.factorAnalysis),
        summary: report.summary,
        detailedExplanation: report.detailedExplanation,
        adviceToCitizens: report.adviceToCitizens,
        attachedFile: report.attachedFile ?? null,
        createdByUid: createdByUid ?? null,
      })
      .returning();
    return rowToVerification(inserted[0]);
  } catch (error) {
    console.error('Database createVerificationRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createAlertRecord(alert: DisasterAlert) {
  try {
    const inserted = await db
      .insert(disasterAlerts)
      .values({
        id: alert.id,
        title: alert.title,
        hazardType: alert.hazardType,
        severity: alert.severity,
        region: alert.region,
        lat: alert.coordinates.lat,
        lng: alert.coordinates.lng,
        radiusKm: alert.radiusKm,
        issuedAt: alert.issuedAt,
        expiresAt: alert.expiresAt,
        headline: alert.headline,
        instructionsJson: JSON.stringify(alert.instructions),
        source: alert.source,
      })
      .returning();
    return rowToAlert(inserted[0]);
  } catch (error) {
    console.error('Database createAlertRecord failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
