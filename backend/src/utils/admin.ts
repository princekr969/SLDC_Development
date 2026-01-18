import { db } from '../db/db';
import { admin } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function checkAdmin(id: number): Promise<boolean> {
  const q = await db.select().from(admin).where(eq(admin.id, id));

  return q.length === 1;
}
