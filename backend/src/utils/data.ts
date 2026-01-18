import { db } from '../db/db';
import { load } from '../db/schema';
import { desc, eq, sql } from 'drizzle-orm';

async function getLatestData(zone_id: number, count: number) {
  if (zone_id === -1) {
    return db
      .select({
        time: load.time,
        load: sql`sum (${load.load})`,
      })
      .from(load)
      .orderBy(desc(load.time))
      .groupBy(load.time)
      .limit(count);
  }

  return db
    .select({ time: load.time, load: load.load })
    .from(load)
    .where(eq(load.zone_id, zone_id))
    .orderBy(desc(load.time))
    .limit(count);
}

async function getLatestDataAllZones(count: number) {
  return db
    .select({
      time: load.time,
      load: sql`array_agg(${load.load} order by ${load.zone_id} asc)`,
    })
    .from(load)
    .orderBy(desc(load.time))
    .groupBy(load.time)
    .limit(count);
}

export { getLatestData, getLatestDataAllZones };
