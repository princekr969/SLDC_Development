import asyncHandler from 'express-async-handler';
import { Request, Response } from 'express';
import { db } from '../db/db';
import { load, zone, forecast, user } from '../db/schema';
import { and, asc, count, eq, gte, isNotNull, lt, lte, sql } from 'drizzle-orm';
import { getLatestData, getLatestDataAllZones } from '../utils/data';
import expressAsyncHandler from 'express-async-handler';
import { log } from 'console';
import { DateTime } from 'luxon';
import { DatabaseError } from 'pg';
import { cidr } from 'drizzle-orm/pg-core';

const getData = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  let q;

  const startDate = start ? new Date(start) : new Date();
  const endDate = end ? new Date(end) : new Date();

  if (startDate.getMinutes() % 15 !== 0) {
    startDate.setMinutes(
      startDate.getMinutes() + 15 - (startDate.getMinutes() % 15),
    );
  }

  if (endDate.getMinutes() % 15 !== 0) {
    endDate.setMinutes(endDate.getMinutes() - (endDate.getMinutes() % 15));
  }

  if (startDate > endDate) {
    res.status(400);
    res.send({ error: 'Invalid date range' });
    return;
  }

  if ((await db.select().from(zone).where(eq(zone.id, zone_id))).length === 0) {
    // zone does not exist
    res.status(400);
    res.send({ error: 'Invalid zone' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    q = await db
      .select({ time: load.time, load: load.load })
      .from(load)
      .where(
        and(
          eq(load.zone_id, zone_id),
          gte(load.time, startDate),
          lte(load.time, endDate),
        ),
      );
  } else {
    res.status(401);
    res.send({ error: 'Unauthorized' });
    return;
  }

  const n = Math.floor(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 15) + 1,
  );
  const a = Array(n);

  for (let i = 0; i < n; i++) {
    a[i] = {
      time: new Date(startDate.getTime() + i * 15 * 60 * 1000),
      load: null,
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (q[i].time.getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );
    a[index].load = q[i].load;
  }

  res.send(a);
});

const latestData = asyncHandler(async (req: Request, res: Response) => {
  let zone: number = Number(req.query.zone) || -1;

  const requested = Number(req.query.count);
  let count = Number.isInteger(requested) && requested > 0 ? requested : 1;

  if (!req.isAuthenticated) {
    count = 8;
    zone = -1;
  } else {
    if (!req.user.sldcAdmin && zone !== -1 && zone !== req.user.zone) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }
  }

  const data = await getLatestData(zone, count);
  res.status(200).json(data);
});

const latestDataAllZones = asyncHandler(async (req: Request, res: Response) => {
  const requested = Number(req.query.count);
  let count = Number.isInteger(requested) && requested > 0 ? requested : 1;

  if (!req.isAuthenticated || !req.user?.sldcAdmin) {
    count = 1;
  }

  const q = await getLatestDataAllZones(count);
  res.status(200).json(q );
});

const getForecast = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  let q;

  const startDate = start ? new Date(start) : new Date();
  const endDate = end ? new Date(end) : new Date();

  if (startDate.getMinutes() % 15 !== 0) {
    startDate.setMinutes(
      startDate.getMinutes() + 15 - (startDate.getMinutes() % 15),
    );
  }

  if (endDate.getMinutes() % 15 !== 0) {
    endDate.setMinutes(endDate.getMinutes() - (endDate.getMinutes() % 15));
  }

  if (startDate > endDate) {
    res.status(400);
    res.send({ error: 'Invalid date range' });
    return;
  }

  if ((await db.select().from(zone).where(eq(zone.id, zone_id))).length === 0) {
    // zone does not exist
    res.status(400);
    res.send({ error: 'Invalid zone' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    q = await db.execute(
      sql.raw(`
        with FilteredRows as (
          select *
          from forecast
          where forecast.zone_id=${zone_id} and forecast.time>='${start}' and forecast.time<='${end}'
        ),
        RankedRows as (
          select *, ROW_NUMBER() over (partition by time order by prediction_time desc) as rn
          from FilteredRows
        )
        select time, load
        from RankedRows
        where rn = 1
        order by time
      `),
    );
  } else {
    res.status(401);
    res.send({ error: 'Unauthorized' });
    return;
  }

  q = q.rows;

  const n = Math.floor(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 15) + 1,
  );
  const a = Array(n);

  for (let i = 0; i < n; i++) {
    a[i] = {
      time: new Date(startDate.getTime() + i * 15 * 60 * 1000),
      load: null,
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (new Date(q[i].time).getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );

    a[index].load = q[i].load;
  }

  res.send(a);
});

const getDayAhead = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  const type = req.query.type as string;
  let q;

  if (type !== undefined && type !== 'morning' && type !== 'evening') {
    res.status(400);
    res.send({ error: 'invalid type' });
    return;
  }

  const startDate = start ? new Date(start) : new Date();
  const endDate = end ? new Date(end) : new Date();
  if (startDate.getMinutes() % 15 !== 0) {
    startDate.setMinutes(
      startDate.getMinutes() + 15 - (startDate.getMinutes() % 15),
    );
  }

  if (endDate.getMinutes() % 15 !== 0) {
    endDate.setMinutes(endDate.getMinutes() - (endDate.getMinutes() % 15));
  }

  if (startDate > endDate) {
    res.status(400);
    res.send({ error: 'Invalid date range' });
    return;
  }
  console.log(end)
  if ((await db.select().from(zone).where(eq(zone.id, zone_id))).length === 0) {
    // zone does not exist
    res.status(400);
    res.send({ error: 'Invalid zone' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    if (type === undefined) {
      console.log(type)
      q = await db.execute(
        sql.raw(`
        with FilteredRows as (
        select *
        from forecast
        where forecast.zone_id = ${zone_id}
          and forecast.time >= '${start}'
          and forecast.time <= '${end}'
          and forecast.prediction_type IN ('morning','evening')
      ),
      RankedRows as (
        select *,
              ROW_NUMBER() over (
                partition by time
                order by prediction_time desc
              ) as rn
        from FilteredRows
      )
      select time, load
      from RankedRows
      where rn = 1
      order by time
      `),
      );

      q = q.rows;
    } else {
      q = await db
        .select()
        .from(forecast)
        .where(
          and(
            eq(forecast.zone_id, zone_id),
            eq(forecast.prediction_type, type),
            gte(forecast.time, startDate),
            lte(forecast.time, endDate),
          ),
        )
        .orderBy(asc(forecast.time));
    }
  } else {
    res.status(401);
    res.send({ error: 'Unauthorized' });
    return;
  }

  console.log(q)

  const n = Math.floor(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 15) + 1,
  );
  const a = Array(n);

  for (let i = 0; i < n; i++) {
    a[i] = {
      time: new Date(startDate.getTime() + i * 15 * 60 * 1000),
      load: null,
    };
  }

  
  for (let i = 0; i < q.length; i++) {
  const timeDiff = new Date(q[i].time).getTime() - startDate.getTime();
  const index = Math.floor(timeDiff / (1000 * 60 * 15));
  console.log({ dbTime: q[i].time, startDate, timeDiff, index });
  if (index >= 0 && index < n) a[index].load = q[i].load;
  else console.warn("Index out of range", index);
}

  res.send(a);
});

const getHourAhead = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  let q;

  const startDate = start ? new Date(start) : new Date();
  const endDate = end ? new Date(end) : new Date();

  if (startDate.getMinutes() % 15 !== 0) {
    startDate.setMinutes(
      startDate.getMinutes() + 15 - (startDate.getMinutes() % 15),
    );
  }

  if (endDate.getMinutes() % 15 !== 0) {
    endDate.setMinutes(endDate.getMinutes() - (endDate.getMinutes() % 15));
  }

  if (startDate > endDate) {
    res.status(400);
    res.send({ error: 'Invalid date range' });
    return;
  }

  if ((await db.select().from(zone).where(eq(zone.id, zone_id))).length === 0) {
    // zone does not exist
    res.status(400);
    res.send({ error: 'Invalid zone' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    q = await db.execute(
      sql.raw(`
        with FilteredRows as (
          select *
          from forecast
          where forecast.zone_id=${zone_id} and forecast.time>='${start}' and forecast.time<='${end}' and forecast.prediction_type='hour_ahead'
        ),
        RankedRows as (
          select *, ROW_NUMBER() over (partition by time order by prediction_time desc) as rn
          from FilteredRows
        )
        select time, load
        from RankedRows
        where rn = 1
        order by time
      `),
    );
  } else {
    res.status(401);
    res.send({ error: 'Unauthorized' });
    return;
  }

  q = q.rows;

  const n = Math.floor(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 15) + 1,
  );
  const a = Array(n);

  for (let i = 0; i < n; i++) {
    a[i] = {
      time: new Date(startDate.getTime() + i * 15 * 60 * 1000),
      load: null,
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (new Date(q[i].time).getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );

    a[index].load = q[i].load;
  }

  res.send(a);
});

const getMidTermData = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  const type = req.query.type as string;
  let q;

  if (type !== undefined && type !== 'mtlf_week_ahead' && type !== 'mtlf_month_ahead') {
    res.status(400);
    res.send({ error: 'invalid type' });
    return;
  }

  const startDate = start ? new Date(start) : new Date();
  const endDate = end ? new Date(end) : new Date();

  if (startDate > endDate) {
    res.status(400);
    res.send({ error: 'Invalid date range' });
    return;
  }

  if ((await db.select().from(zone).where(eq(zone.id, zone_id))).length === 0) {
    // zone does not exist
    res.status(400);
    res.send({ error: 'Invalid zone' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    if (type === undefined) {
      q = await db.execute(
        sql.raw(`
        with FilteredRows as (
          select *
          from forecast
          where forecast.zone_id=${zone_id} and forecast.time>='${start}' and forecast.time<='${end}' and forecast.prediction_type='${type}'
        ),
        RankedRows as (
          select *, ROW_NUMBER() over (partition by time order by prediction_time desc) as rn
          from FilteredRows
        )
        select time, load
        from RankedRows
        where rn = 1
        order by time
      `),
      );

      q = q.rows;
    } else {
      q = await db
        .select({ time: forecast.time, load: forecast.load })
        .from(forecast)
        .where(
          and(
            eq(forecast.zone_id, zone_id),
            eq(forecast.prediction_type, type),
            gte(forecast.time, startDate),
            lte(forecast.time, endDate),
          ),
        )
        .orderBy(asc(forecast.time));
    }
  } else {
    res.status(401);
    res.send({ error: 'Unauthorized' });
    return;
  }

  const n = Math.floor(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60) + 1,
  );
  const a = Array(n);

  for (let i = 0; i < n; i++) {
    a[i] = {
      time: new Date(startDate.getTime() + i * 60 * 60 * 1000),
      load: null,
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (new Date(q[i].time).getTime() - startDate.getTime()) / (1000 * 60 * 60),
    );

    a[index].load = q[i].load;
  }

  res.send(a);
});

const fillMissingData = asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.split('=')[1] || '';
  const data = req.body.data;
  let inserted = 0;
  let updated = 0;

  for (let i = 0; i < data.length; i++) {
    const t = new Date(data[i].timestamp);

    for (const key of Object.keys(data[i])) {
      if (key === 'timestamp') {
        continue;
      }

      const q = await db
        .select()
        .from(load)
        .where(and(eq(load.time, t), eq(load.zone_id, parseInt(key))));

      try {
        if (q.length === 0) {
          await db.insert(load).values({
            time: t,
            zone_id: parseInt(key),
            load: parseFloat(data[i][key]),
          });
          inserted++;
        } else {
          await db
            .update(load)
            .set({
              load: parseFloat(data[i][key]),
            })
            .where(eq(load.id, q[0].id));
          updated++;
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  res.send({
    inserted: inserted,
    updated: updated,
  });
});

const missingDataGet = expressAsyncHandler(async (req: Request, res: Response) => {
  const year = Number(req.query.year);
  const month = Number(req.query.month);
  const total = 96 * 5;

  if (!year || !month) {
    res.status(400).send({
      error: 'invalid query',
    });

    return;
  }

  let cur = DateTime.fromObject(
    { year, month, day: 1 },
    { zone: 'Asia/Kolkata' },
  );
  const today = DateTime.now().setZone('Asia/Kolkata');
  const data: { date: DateTime; count: number }[] = [];
  let c = 31;

  if (year >= today.month && month > today.month) {
    res.send(data);
    return;
  }

  if (year == today.year && month == today.month) {
    c = today.day;
  }

  while (cur.month == month && c-- > 0) {
    const res = (
      await db
        .select({ count: count() })
        .from(load)
        .where(
          and(
            gte(load.time, cur.toUTC().toJSDate()),
            lt(load.time, cur.plus({ hours: 24 }).toUTC().toJSDate()),
            isNotNull(load.load),
          ),
        )
    )[0];

    if (res.count != total) {
      data.push({
        date: cur,
        count: total - res.count,
      });
    }
    cur = cur.plus({ day: 1 });
  }

  res.send(data);
});

export {
  getData,
  latestData,
  latestDataAllZones,
  getForecast,
  getDayAhead,
  getHourAhead,
  getMidTermData,
  fillMissingData,
  missingDataGet,
};
