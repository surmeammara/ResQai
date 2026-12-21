import { eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName: string) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    const configuredOfficerEmail = (process.env['INITIAL_ADMIN_EMAIL'] || '').trim().toLowerCase();
    const isConfiguredOfficer =
      Boolean(configuredOfficerEmail) && email.trim().toLowerCase() === configuredOfficerEmail;

    if (existing.length > 0) {
      const userRow = existing[0];
      const nextRole = isConfiguredOfficer ? 'officer' : userRow.role;
      const updated = await db
        .update(users)
        .set({
          email,
          displayName: displayName || userRow.displayName,
          role: nextRole,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    // Bootstrap role: grant 'officer' if email matches INITIAL_ADMIN_EMAIL
    // OR if zero officers/admins exist yet in the database.
    let initialRole = 'citizen';
    if (isConfiguredOfficer) {
      initialRole = 'officer';
    } else {
      const officers = await db
        .select({ id: users.id })
        .from(users)
        .where(inArray(users.role, ['officer', 'admin']))
        .limit(1);
      if (officers.length === 0) {
        initialRole = 'officer';
      }
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || email.split('@')[0] || 'User',
        role: initialRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || email.split('@')[0] || 'User',
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
