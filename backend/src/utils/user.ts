import { db } from '../db/db';
import { user } from '../db/schema';
import { eq } from 'drizzle-orm';

async function checkExistingUser(email: string): Promise<boolean> {
  const q = await db.select().from(user).where(eq(user.email, email));

  return q.length === 1;
}

async function insertUser(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  zoneId: number,
  isStaff: boolean,
  isSupervisor: boolean,
): Promise<void> {
  await db.insert(user).values({
    email: email,
    password: password,
    first_name: firstName,
    last_name: lastName,
    zone_id: zoneId,
    is_staff: isStaff,
    is_supervisor: isSupervisor,
  });
}

async function updateLastLogin(id: number): Promise<void> {
  await db.update(user).set({ last_login: new Date() }).where(eq(user.id, id));
}

async function getUserZoneId(id: number) {
  return (
    await db.select({ zone_id: user.zone_id }).from(user).where(eq(user.id, id))
  )[0].zone_id;
}

export { checkExistingUser, insertUser, updateLastLogin, getUserZoneId };
