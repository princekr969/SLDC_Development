import asyncHandler from 'express-async-handler';
import { Request, Response } from 'express';
import { db } from '../db/db';
import { zone, district } from '../db/schema';
import { eq, asc } from 'drizzle-orm';

const getZones = asyncHandler(async (req: Request, res: Response) => {
  const q = await db
    .select({ zone_id: zone.id, zone_name: zone.name })
    .from(zone);

  const zones: { [key: number]: { zone_name: string; districts: { [key: number]: string } } } = {};

  for (const row of q) {
    const r = await db
      .select({ district_id: district.id, district_name: district.name, district_zone_id: district.zone_id })
      .from(district)
      .where(eq(district.zone_id, Number(row.zone_id)))
      .orderBy(asc(district.name));

    const districts: { [key: number]: string } = {};
    r.forEach((d) => {
      districts[d.district_id] = d.district_name;
    });

    zones[row.zone_id] = {
      zone_name: row.zone_name,
      districts: districts,
    };
  }
  res.json(zones);
});

export { getZones };
