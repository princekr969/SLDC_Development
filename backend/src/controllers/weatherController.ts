import asyncHandler from 'express-async-handler';
import { Request, Response } from 'express';
import { db } from '../db/db';
import { load, forecast, district, weatherActual, weatherForecast, scadaWeather } from '../db/schema';
import { and, asc, count, eq, gte, isNotNull, lt, lte, sql } from 'drizzle-orm';
import { getLatestData, getLatestDataAllZones } from '../utils/data';
import expressAsyncHandler from 'express-async-handler';
import { DateTime } from 'luxon';
import 'dotenv/config';
import axios, { AxiosInstance } from 'axios';
import { url } from 'inspector';
const axiosInstance = axios.create();
const openmeteoForecastUrl = process.env.OPENMETEO_FORECAST_URL || '';

const getData = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const district_id: number = Number(req.query.district) || -2;
  const zone_id: number = Number(req.query.zone) || -2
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

  if ((await db.select().from(district).where(eq(district.id, district_id))).length === 0) {
    // district does not exist
    res.status(400);
    res.send({ error: 'Invalid district' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    q = await db
      .select({
        time: weatherActual.time,
        temperature: weatherActual.temperature,
        humidity: weatherActual.humidity,
        rain: weatherActual.rain,
        wind_speed: weatherActual.windSpeed,
        wind_direction: weatherActual.windDirection,
        precipitation: weatherActual.precipitation,
        surface_pressure: weatherActual.surfacePressure
      })
      .from(weatherActual)
      .where(
        and(
          eq(weatherActual.district_id, district_id),
          gte(weatherActual.time, startDate),
          lte(weatherActual.time, endDate),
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
      values: {
        temperature: null,
        humidity: null,
        rain: null,
        wind_speed: null,
        wind_direction: null,
        precipitation: null,
        surface_pressure: null
      },
    };
  }


  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (q[i].time.getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );
    a[index].values = {
      temperature: q[i].temperature,
      humidity: q[i].humidity,
      rain: q[i].rain,
      wind_speed: q[i].wind_speed,
      wind_direction: q[i].wind_direction,
      surface_pressure: q[i].surface_pressure,
      precipitation: q[i].precipitation
    };
  }

  res.send(a);
});

const latestData = asyncHandler(async (req: Request, res: Response) => {
  let zone: number = Number(req.query.zone) || -1;
  let count: number =
    (Number(req.query.count) || 1) > 0 ? Number(req.query.count) || 1 : 1;

  if (req.isAuthenticated) {
    // unauthorized return last 8 sum
    count = 8;
    zone = -1;
  } else {
    if (!req.user.sldcAdmin && zone !== -1 && zone !== req.user.zone) {
      res.status(401);
      res.send({ error: 'Unauthorized' });
      return;
    }
  }

  res.send(await getLatestData(zone, count));
});

const latestDataAllZones = asyncHandler(async (req: Request, res: Response) => {
  let count: number =
    (Number(req.query.count) || 1) > 0 ? Number(req.query.count) || 1 : 1;

  if (!req.isAuthenticated || !req.user.sldcAdmin) {
    count = 1;
  }

  const q = await getLatestDataAllZones(count);

  res.send(q);
});

const getForecast = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  const district_id: number = Number(req.query.district) || -2;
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

  if ((await db.select().from(district).where(eq(district.id, district_id))).length === 0) {
    // district does not exist
    res.status(400);
    res.send({ error: 'Invalid district' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    q = await db.execute(
      sql.raw(`
        with FilteredRows as (
          select *
          from weather_forecast
          where weather_forecast.district_id=${district_id} and weather_forecast.time>='${start}' and weather_forecast.time<='${end}'
        ),
        RankedRows as (
          select *, ROW_NUMBER() over (partition by time order by prediction_time desc) as rn
          from FilteredRows
        )
        select time, temperature, humidity, rain, wind_speed, wind_direction,surface_pressure ,precipitation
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
      values: {
        temperature: null,
        humidity: null,
        rain: null,
        wind_speed: null,
        wind_direction: null,
        surface_pressure: null,
        precipitation: null
      },
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (new Date(q[i].time).getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );

    a[index].values = {
      temperature: q[i].temperature,
      humidity: q[i].humidity,
      rain: q[i].rain,
      wind_speed: q[i].wind_speed,
      wind_direction: q[i].wind_direction,
      surface_pressure: q[i].surface_pressure,
      precipitation: q[i].precipitation
    };
  }

  res.send(a);
});

const getDayAhead = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  const district_id: number = Number(req.query.district) || -2;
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

  if ((await db.select().from(district).where(eq(district.id, district_id))).length === 0) {
    // district does not exist
    res.status(400);
    res.send({ error: 'Invalid district' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    if (type === undefined) {
      q = await db.execute(
        sql.raw(`
        with FilteredRows as (
          select *
          from weather_forecast
          where weather_forecast.district_id=${district_id} and weather_forecast.time>='${start}' and weather_forecast.time<='${end}' and weather_forecast.prediction_type<>'hour_ahead'
        ),
        RankedRows as (
          select *, ROW_NUMBER() over (partition by time order by prediction_time desc) as rn
          from FilteredRows
        )
        select time, temperature, humidity, rain, wind_speed, wind_direction,surface_pressure ,precipitation
        from RankedRows
        where rn = 1
        order by time
      `),
      );

      q = q.rows;
    } else {
      q = await db
        .select({
          time: weatherForecast.time,
          temperature: weatherForecast.temperature,
          humidity: weatherForecast.humidity,
          rain: weatherForecast.rain,
          wind_speed: weatherForecast.windSpeed,
          wind_direction: weatherForecast.windDirection,
          surface_pressure: weatherForecast.surfacePressure,
          precipitation: weatherForecast.precipitation
        })
        .from(weatherForecast)
        .where(
          and(
            eq(weatherForecast.district_id, district_id),
            eq(weatherForecast.predictionType, type),
            gte(weatherForecast.time, startDate),
            lte(weatherForecast.time, endDate),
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
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 15) + 1,
  );
  const a = Array(n);

  for (let i = 0; i < n; i++) {
    a[i] = {
      time: new Date(startDate.getTime() + i * 15 * 60 * 1000),
      values: {
        temperature: null,
        humidity: null,
        rain: null,
        wind_speed: null,
        wind_direction: null,
        surface_pressure: null,
        precipitation: null
      },
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (new Date(q[i].time).getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );

    a[index].values = {
      temperature: q[i].temperature,
      humidity: q[i].humidity,
      rain: q[i].rain,
      wind_speed: q[i].wind_speed,
      wind_direction: q[i].wind_direction,
      surface_pressure: q[i].surface_pressure,
      precipitation: q[i].precipitation
    };
  }

  res.send(a);
});

const getHourAhead = asyncHandler(async (req: Request, res: Response) => {
  const start = req.query.start as string;
  const end = req.query.end as string;
  const zone_id: number = Number(req.query.zone) || -2;
  const district_id: number = Number(req.query.district) || -2;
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

  if ((await db.select().from(district).where(eq(district.id, district_id))).length === 0) {
    // district does not exist
    res.status(400);
    res.send({ error: 'Invalid district' });
    return;
  }

  if (req.user.sldcAdmin || req.user.zone === zone_id) {
    q = await db.execute(
      sql.raw(`
        with FilteredRows as (
          select *
          from weather_forecast
          where weather_forecast.district_id=${district_id} and weather_forecast.time>='${start}' and weather_forecast.time<='${end}' and weather_forecast.prediction_type='hour_ahead'
        ),
        RankedRows as (
          select *, ROW_NUMBER() over (partition by time order by prediction_time desc) as rn
          from FilteredRows
        )
        select time, temperature, humidity, rain, wind_speed, wind_direction,surface_pressure ,precipitation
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
      values: {
        temperature: null,
        humidity: null,
        rain: null,
        windspeed: null,
        wind_direction: null,
        surface_pressure: null,
        precipitation: null
      }
    };
  }

  for (let i = 0; i < q.length; i++) {
    const index = Math.floor(
      (new Date(q[i].time).getTime() - startDate.getTime()) / (1000 * 60 * 15),
    );

    a[index].values = {
      temperature: q[i].temperature,
      humidity: q[i].humidity,
      rain: q[i].rain,
      windspeed: q[i].windspeed,
      wind_direction: q[i].wind_direction,
      surface_pressure: q[i].surface_pressure,
      precipitation: q[i].precipatation
    }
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
  fillMissingData,
  missingDataGet
};

