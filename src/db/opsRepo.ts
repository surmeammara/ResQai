import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  donations,
  earlyWarnings,
  recoveryTasks,
  reliefAllocations,
  volunteers,
} from './schema.ts';
import { INITIAL_EARLY_WARNINGS } from '../data/mockCrisisData.ts';
import type {
  DonationRecord,
  EarlyWarning,
  RecoveryTask,
  ReliefAllocation,
  RiskLevel,
  VolunteerRecord,
} from '../types/crisis.ts';

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToEarlyWarning(r: typeof earlyWarnings.$inferSelect): EarlyWarning {
  return {
    id: r.id,
    predictedDisaster: r.predictedDisaster,
    riskLevel: r.riskLevel as RiskLevel,
    region: r.region,
    coordinates: { lat: r.lat, lng: r.lng },
    predictionBasis: r.predictionBasis,
    confidenceScore: r.confidenceScore,
    sensorMetrics: safeJson(r.sensorMetricsJson, {}),
    thresholdTriggered: r.thresholdTriggered,
    aiProvider: r.aiProvider as EarlyWarning['aiProvider'],
    dataSource: r.dataSource as EarlyWarning['dataSource'],
    forecastWindow: r.forecastWindow,
    issuedAt: r.issuedAt,
    recommendedActions: safeJson<string[]>(r.recommendedActionsJson, []),
  };
}

function rowToRelief(r: typeof reliefAllocations.$inferSelect): ReliefAllocation {
  return {
    id: r.id,
    itemName: r.itemName,
    category: r.category as ReliefAllocation['category'],
    quantity: r.quantity,
    unit: r.unit,
    destinationZone: r.destinationZone,
    facilityId: r.facilityId ?? undefined,
    priority: r.priority as RiskLevel,
    status: r.status as ReliefAllocation['status'],
    notes: r.notes ?? undefined,
    updatedAt: r.updatedAt ? r.updatedAt.toISOString() : undefined,
  };
}

function rowToVolunteer(r: typeof volunteers.$inferSelect): VolunteerRecord {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    district: r.district,
    skills: r.skills,
    availability: r.availability as VolunteerRecord['availability'],
    assignedTask: r.assignedTask ?? undefined,
  };
}

function rowToDonation(r: typeof donations.$inferSelect): DonationRecord {
  return {
    id: r.id,
    donorName: r.donorName,
    contact: r.contact,
    category: r.category as DonationRecord['category'],
    itemDescription: r.itemDescription,
    quantity: r.quantity,
    unit: r.unit,
    district: r.district,
    status: r.status as DonationRecord['status'],
    matchedToZone: r.matchedToZone ?? undefined,
  };
}

function rowToRecovery(r: typeof recoveryTasks.$inferSelect): RecoveryTask {
  return {
    id: r.id,
    title: r.title,
    category: r.category as RecoveryTask['category'],
    district: r.district,
    agency: r.agency,
    progressPct: r.progressPct,
    status: r.status as RecoveryTask['status'],
    notes: r.notes ?? undefined,
    updatedAt: r.updatedAt ? r.updatedAt.toISOString() : undefined,
  };
}

let opsSeedPromise: Promise<void> | null = null;
export async function ensureOpsSeeded(): Promise<void> {
  if (!opsSeedPromise) {
    opsSeedPromise = (async () => {
      const existingEW = await db.select({ id: earlyWarnings.id }).from(earlyWarnings).limit(1);
      if (existingEW.length === 0) {
        await db
          .insert(earlyWarnings)
          .values(
            INITIAL_EARLY_WARNINGS.map((w) => ({
              id: w.id,
              predictedDisaster: w.predictedDisaster,
              riskLevel: w.riskLevel,
              region: w.region,
              lat: w.coordinates.lat,
              lng: w.coordinates.lng,
              predictionBasis: w.predictionBasis,
              confidenceScore: w.confidenceScore,
              sensorMetricsJson: JSON.stringify(w.sensorMetrics || {}),
              thresholdTriggered: 'Baseline monitoring threshold',
              aiProvider: 'heuristic',
              dataSource: 'fallback',
              forecastWindow: w.forecastWindow,
              recommendedActionsJson: JSON.stringify(w.recommendedActions || []),
              issuedAt: w.issuedAt,
            })),
          )
          .onConflictDoNothing();
      }

      const existingRelief = await db.select({ id: reliefAllocations.id }).from(reliefAllocations).limit(1);
      if (existingRelief.length === 0) {
        await db
          .insert(reliefAllocations)
          .values([
            {
              id: 'REL-101',
              itemName: 'Emergency Drinking Water Cans (20L)',
              category: 'Water',
              quantity: 450,
              unit: 'cans',
              destinationZone: 'Chiplun Relief Camp',
              priority: 'CRITICAL',
              status: 'DISPATCHED',
              notes: 'Dispatched via NH-66 convoy',
            },
            {
              id: 'REL-102',
              itemName: 'Family Dry Ration Packs (7-day)',
              category: 'Food',
              quantity: 300,
              unit: 'packs',
              destinationZone: 'Kolhapur Panchganga Shelter',
              priority: 'HIGH',
              status: 'PLANNED',
              notes: 'Awaiting truck loading at Pune depot',
            },
            {
              id: 'REL-103',
              itemName: 'First-Aid & Trauma Medical Kits',
              category: 'Medical',
              quantity: 120,
              unit: 'kits',
              destinationZone: 'Mahad Civil Hospital',
              priority: 'HIGH',
              status: 'DELIVERED',
              notes: 'Signed received by Duty Medical Officer',
            },
          ])
          .onConflictDoNothing();
      }

      const existingVol = await db.select({ id: volunteers.id }).from(volunteers).limit(1);
      if (existingVol.length === 0) {
        await db
          .insert(volunteers)
          .values([
            {
              id: 'VOL-201',
              name: 'Rohan Deshmukh',
              phone: '+91 98230 11223',
              district: 'Pune',
              skills: 'First Aid, Crowd Coordination, Marathi/Hindi',
              availability: 'AVAILABLE',
            },
            {
              id: 'VOL-202',
              name: 'Snehal Patil',
              phone: '+91 97654 33445',
              district: 'Kolhapur',
              skills: 'Rescue Boat Support, Swimming, Logistics',
              availability: 'ASSIGNED',
              assignedTask: 'Panchganga Shelter Supply Desk',
            },
            {
              id: 'VOL-203',
              name: 'Dr. Amit Kulkarni',
              phone: '+91 98111 77889',
              district: 'Mumbai',
              skills: 'Emergency Medicine, Triage, Pediatric Care',
              availability: 'AVAILABLE',
            },
          ])
          .onConflictDoNothing();
      }

      const existingDon = await db.select({ id: donations.id }).from(donations).limit(1);
      if (existingDon.length === 0) {
        await db
          .insert(donations)
          .values([
            {
              id: 'DON-301',
              donorName: 'Sahyadri Community Trust',
              contact: '+91 98200 55667',
              category: 'Food',
              itemDescription: 'Cooked meal packs & biscuits',
              quantity: 500,
              unit: 'packs',
              district: 'Mumbai',
              status: 'MATCHED',
              matchedToZone: 'Mithi River Relief School',
            },
            {
              id: 'DON-302',
              donorName: 'Deccan Pharmacy Group',
              contact: '+91 98500 88990',
              category: 'Medical',
              itemDescription: 'ORS packets, chlorine tablets & bandages',
              quantity: 800,
              unit: 'units',
              district: 'Chiplun',
              status: 'PLEDGED',
            },
          ])
          .onConflictDoNothing();
      }

      const existingRec = await db.select({ id: recoveryTasks.id }).from(recoveryTasks).limit(1);
      if (existingRec.length === 0) {
        await db
          .insert(recoveryTasks)
          .values([
            {
              id: 'REC-401',
              title: 'Restore 11kV Substation Feeder Lines',
              category: 'Power',
              district: 'Chiplun',
              agency: 'MSEDCL Rapid Crew',
              progressPct: 65,
              status: 'IN PROGRESS',
              notes: '2 of 3 feeders energized; low-lying market pending drainage',
            },
            {
              id: 'REC-402',
              title: 'Clear Landslide Debris on Ghat Approach',
              category: 'Roads',
              district: 'Raigad',
              agency: 'PWD Highway Team',
              progressPct: 40,
              status: 'IN PROGRESS',
              notes: 'Single-lane emergency corridor open for ambulances',
            },
            {
              id: 'REC-403',
              title: 'Chlorination & Safe Drinking Water Testing',
              category: 'Water Supply',
              district: 'Kolhapur',
              agency: 'Municipal Health Lab',
              progressPct: 100,
              status: 'COMPLETED',
              notes: 'All 12 ward overhead tanks cleared for potable use',
            },
          ])
          .onConflictDoNothing();
      }
    })().catch((err) => {
      opsSeedPromise = null;
      throw err;
    });
  }
  await opsSeedPromise;
}

export async function listEarlyWarnings(): Promise<EarlyWarning[]> {
  await ensureOpsSeeded();
  const rows = await db.select().from(earlyWarnings).orderBy(desc(earlyWarnings.updatedAt));
  return rows.map(rowToEarlyWarning);
}

export async function upsertEarlyWarnings(items: EarlyWarning[]): Promise<EarlyWarning[]> {
  for (const w of items) {
    await db
      .insert(earlyWarnings)
      .values({
        id: w.id,
        predictedDisaster: w.predictedDisaster,
        riskLevel: w.riskLevel,
        region: w.region,
        lat: w.coordinates.lat,
        lng: w.coordinates.lng,
        predictionBasis: w.predictionBasis,
        confidenceScore: w.confidenceScore,
        sensorMetricsJson: JSON.stringify(w.sensorMetrics || {}),
        thresholdTriggered: w.thresholdTriggered || 'Normal conditions',
        aiProvider: w.aiProvider || 'heuristic',
        dataSource: w.dataSource || 'open-meteo',
        forecastWindow: w.forecastWindow,
        recommendedActionsJson: JSON.stringify(w.recommendedActions || []),
        issuedAt: w.issuedAt,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: earlyWarnings.id,
        set: {
          predictedDisaster: w.predictedDisaster,
          riskLevel: w.riskLevel,
          predictionBasis: w.predictionBasis,
          confidenceScore: w.confidenceScore,
          sensorMetricsJson: JSON.stringify(w.sensorMetrics || {}),
          thresholdTriggered: w.thresholdTriggered || 'Normal conditions',
          aiProvider: w.aiProvider || 'heuristic',
          dataSource: w.dataSource || 'open-meteo',
          forecastWindow: w.forecastWindow,
          recommendedActionsJson: JSON.stringify(w.recommendedActions || []),
          issuedAt: w.issuedAt,
          updatedAt: new Date(),
        },
      });
  }
  return listEarlyWarnings();
}

export async function getOperationsBundle() {
  await ensureOpsSeeded();
  const [relRows, volRows, donRows, recRows] = await Promise.all([
    db.select().from(reliefAllocations).orderBy(desc(reliefAllocations.updatedAt)),
    db.select().from(volunteers).orderBy(desc(volunteers.updatedAt)),
    db.select().from(donations).orderBy(desc(donations.updatedAt)),
    db.select().from(recoveryTasks).orderBy(desc(recoveryTasks.updatedAt)),
  ]);
  return {
    reliefAllocations: relRows.map(rowToRelief),
    volunteers: volRows.map(rowToVolunteer),
    donations: donRows.map(rowToDonation),
    recoveryTasks: recRows.map(rowToRecovery),
  };
}

export async function createReliefRecord(
  input: Omit<ReliefAllocation, 'id' | 'updatedAt'>,
  uid: string,
): Promise<ReliefAllocation> {
  const id = `REL-${Math.floor(1000 + Math.random() * 9000)}`;
  const [row] = await db
    .insert(reliefAllocations)
    .values({
      id,
      itemName: input.itemName,
      category: input.category,
      quantity: input.quantity,
      unit: input.unit,
      destinationZone: input.destinationZone,
      facilityId: input.facilityId ?? null,
      priority: input.priority,
      status: input.status,
      notes: input.notes ?? null,
      updatedByUid: uid,
      updatedAt: new Date(),
    })
    .returning();
  return rowToRelief(row);
}

export async function updateReliefStatus(
  id: string,
  status: ReliefAllocation['status'],
  uid: string,
): Promise<ReliefAllocation | null> {
  const [row] = await db
    .update(reliefAllocations)
    .set({ status, updatedByUid: uid, updatedAt: new Date() })
    .where(eq(reliefAllocations.id, id))
    .returning();
  return row ? rowToRelief(row) : null;
}

export async function createVolunteerRecord(input: {
  name: string;
  phone: string;
  district: string;
  skills: string;
}): Promise<VolunteerRecord> {
  const id = `VOL-${Math.floor(1000 + Math.random() * 9000)}`;
  const [row] = await db
    .insert(volunteers)
    .values({
      id,
      name: input.name,
      phone: input.phone,
      district: input.district,
      skills: input.skills,
      availability: 'AVAILABLE',
      updatedAt: new Date(),
    })
    .returning();
  return rowToVolunteer(row);
}

export async function updateVolunteerRecord(
  id: string,
  patch: { availability?: VolunteerRecord['availability']; assignedTask?: string },
): Promise<VolunteerRecord | null> {
  const [row] = await db
    .update(volunteers)
    .set({
      ...(patch.availability ? { availability: patch.availability } : {}),
      ...(patch.assignedTask !== undefined ? { assignedTask: patch.assignedTask || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(volunteers.id, id))
    .returning();
  return row ? rowToVolunteer(row) : null;
}

export async function createDonationRecord(input: {
  donorName: string;
  contact: string;
  category: DonationRecord['category'];
  itemDescription: string;
  quantity: number;
  unit: string;
  district: string;
}): Promise<DonationRecord> {
  const id = `DON-${Math.floor(1000 + Math.random() * 9000)}`;
  const [row] = await db
    .insert(donations)
    .values({
      id,
      donorName: input.donorName,
      contact: input.contact,
      category: input.category,
      itemDescription: input.itemDescription,
      quantity: input.quantity,
      unit: input.unit,
      district: input.district,
      status: 'PLEDGED',
      updatedAt: new Date(),
    })
    .returning();
  return rowToDonation(row);
}

export async function updateDonationRecord(
  id: string,
  patch: { status?: DonationRecord['status']; matchedToZone?: string },
): Promise<DonationRecord | null> {
  const [row] = await db
    .update(donations)
    .set({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.matchedToZone !== undefined ? { matchedToZone: patch.matchedToZone || null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(donations.id, id))
    .returning();
  return row ? rowToDonation(row) : null;
}

export async function createRecoveryRecord(
  input: Omit<RecoveryTask, 'id' | 'updatedAt'>,
): Promise<RecoveryTask> {
  const id = `REC-${Math.floor(1000 + Math.random() * 9000)}`;
  const progressPct = Math.max(0, Math.min(100, Math.round(input.progressPct)));
  const status: RecoveryTask['status'] =
    progressPct >= 100 ? 'COMPLETED' : progressPct > 0 ? 'IN PROGRESS' : 'PENDING';
  const [row] = await db
    .insert(recoveryTasks)
    .values({
      id,
      title: input.title,
      category: input.category,
      district: input.district,
      agency: input.agency,
      progressPct,
      status: input.status || status,
      notes: input.notes ?? null,
      updatedAt: new Date(),
    })
    .returning();
  return rowToRecovery(row);
}

export async function updateRecoveryRecord(
  id: string,
  patch: { progressPct?: number; status?: RecoveryTask['status']; notes?: string },
): Promise<RecoveryTask | null> {
  const clamped =
    typeof patch.progressPct === 'number'
      ? Math.max(0, Math.min(100, Math.round(patch.progressPct)))
      : undefined;
  const computedStatus =
    patch.status ??
    (clamped !== undefined
      ? clamped >= 100
        ? 'COMPLETED'
        : clamped > 0
          ? 'IN PROGRESS'
          : 'PENDING'
      : undefined);

  const [row] = await db
    .update(recoveryTasks)
    .set({
      ...(clamped !== undefined ? { progressPct: clamped } : {}),
      ...(computedStatus ? { status: computedStatus } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
      updatedAt: new Date(),
    })
    .where(eq(recoveryTasks.id, id))
    .returning();
  return row ? rowToRecovery(row) : null;
}
