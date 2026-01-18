import { db } from '../db/db';
import { district, load, loadMinute, zone, scadaWeatherMinute, scadaWeather } from '../db/schema';
import { and, eq, gte, lte } from 'drizzle-orm';
import https from 'https';
import axios, { AxiosInstance } from 'axios';
import 'dotenv/config';
import { DateTime } from 'luxon';

// const MODE: 'MOCK' | 'REAL' = 'MOCK';
const MODE: 'MOCK' | 'REAL' = 'REAL';

const CREATE_BLOCK_OFFSET = 3;

type LoadUnit = {
  DateTime: string;
  TPCODL: number;
  TPWODL: number;
  TPNODL: number;
  TPSODL: number;
  OdishaDemand: number;
  Frequency: number;
  VedantaDrawal: number;
  Solar: number;
  CHANDAKA_Wind_Speed: number,
  CHANDAKA_Wind_Dir: number,
  CHANDAKA_Humidity: number,
  CHANDAKA_Rainfall: number,
  CHANDAKA_Air_Temp: number,
  CHANDAKA_Precipitation: number,
  BUDHIPADAR_Wind_Speed: number,
  BUDHIPADAR_Wind_Dir: number,
  BUDHIPADAR_Humidity: number,
  BUDHIPADAR_Rainfall: number,
  BUDHIPADAR_Air_Temp: number,
  BUDHIPADAR_Precipitation: number,
  PODAGADA_Wind_Speed: number,
  PODAGADA_Wind_Dir: number,
  PODAGADA_Humidity: number,
  PODAGADA_Rainfall: number,
  PODAGADA_Air_Temp: number,
  PODAGADA_Precipitation: number,
  BARIPADA_Wind_Speed: number,
  BARIPADA_Wind_Dir: number,
  BARIPADA_Humidity: number,
  BARIPADA_Rainfall: number,
  BARIPADA_Air_Temp: number,
  BARIPADA_Precipitation: number,
  // copy of OdishaDemand not in original reponse
  TOTAL: number;
};

let zones: Map<string, number> = new Map();
let districts: Map<string, number> = new Map();
let axiosInstance: AxiosInstance;
const scadaURL = process.env.SCADA_URL || '';
const mockURL = process.env.MOCK_URL || '';
const minuteSet = new Set<string>();

if (MODE === ('MOCK' as 'MOCK' | 'REAL') && mockURL === '') {
  throw new Error('MOCK URL missing');
}

if (MODE === ('REAL' as 'MOCK' | 'REAL') && scadaURL === '') {
  throw new Error('SCADA URL missing');
}

// from mock server
function fetchDataMock() {
  fetch(mockURL, {
    mode: 'cors',
  })
    .then((res) => res.json())
    .then((res) => {
      const limit: number = new Date(
        res.data[res.data.length - 1].DateTime,
      ).getMinutes();
      fillRawData(res.data);
    })
    .catch((err) => console.error(err));
}

// from real server
function fetchDataReal() {
  axiosInstance
    .get(scadaURL)
    .then((res) => res.data)
    .then((res) => res.api_result)
    .then((res) => {
      for (let i = 0; i < res.length; i++) {
        res[i]['TOTAL'] = res[i].OdishaDemand;

        if (minuteSet.has(res[0].DateTime)) {
          continue;
        }
      }
      fillRawData(res);
    })
    .catch((err) => console.error(err));
}

async function createBlock(start: DateTime) {
  for (let z of zones.keys()) {
    let sum = 0;
    let j = 0;
    const q = await db
      .select()
      .from(loadMinute)
      .where(
        and(
          eq(loadMinute.zone_id, zones.get(z)!),
          gte(loadMinute.time, start.toJSDate()),
          lte(loadMinute.time, start.plus({ minutes: 14 }).toJSDate()),
        ),
      )
      .catch((err) => console.error('Block creation error', err));

    if (!q || q.length === 0) {
      console.error(
        `No minute values found for zone ${z} and time ${start.toString()}`,
      );
      break;
    }

    for (let i = 0; i < q.length; i++) {
      sum += q[i].load!;
      j++;
    }

    db.insert(load)
      .values({
        time: start.plus({ minutes: 14 }).toJSDate(),
        zone_id: zones.get(z),
        load: Math.ceil(sum / q.length),
      })
      .then(() =>
        console.log('Block created', start.plus({ minutes: 14 }).toString(), z),
      )
      .catch((err) => console.error('Block creation error', err));
  }
}

async function createWeatherBlock(start: DateTime) {
  for (let districtName of districts.keys()) {
    let tempSum = 0;
    let humiditySum = 0;
    let rainSum = 0;
    let windSpeedSum = 0;
    let windDirectionSum = 0;
    let precipitationSum = 0;
    let surfacePressureSum = 0;
    let recordCount = 0;

    const records = await db
      .select()
      .from(scadaWeatherMinute)
      .where(
        and(
          eq(scadaWeatherMinute.district_id, districts.get(districtName)!),
          gte(scadaWeatherMinute.time, start.toJSDate()),
          lte(scadaWeatherMinute.time, start.plus({ minutes: 14 }).toJSDate()),
        ),
      )
      .catch((err) => console.error('Weather Block creation error', err));

    if (!records || records.length === 0) {
      console.error(
        `No minute weather values found for district ${districtName} between ${start.toString()} and ${start.plus({ minutes: 14 }).toString()}`
      );
      continue;
    }

    for (let r of records) {
      tempSum += r.temperature ?? 0;
      humiditySum += r.humidity ?? 0;
      rainSum += r.rain ?? 0;
      windSpeedSum += r.windSpeed ?? 0;
      windDirectionSum += r.windDirection ?? 0;
      precipitationSum += r.precipitation ?? 0;
      surfacePressureSum += r.surfacePressure ?? 0;
      recordCount++;
    }

    const averagedWeather = {
      time: start.plus({ minutes: 14 }).toJSDate(),
      district_id: districts.get(districtName),
      temperature: recordCount > 0 ? +(tempSum / recordCount).toFixed(2) : null,
      humidity: recordCount > 0 ? +(humiditySum / recordCount).toFixed(2) : null,
      rain: +(rainSum.toFixed(2)),
      windSpeed: recordCount > 0 ? +(windSpeedSum / recordCount).toFixed(2) : null,
      windDirection: recordCount > 0 ? +(windDirectionSum / recordCount).toFixed(2) : null,
      precipitation: recordCount > 0 ? +(precipitationSum / recordCount).toFixed(2) : null,
      surfacePressure: recordCount > 0 ? +(surfacePressureSum / recordCount).toFixed(2) : null,

    };

    try {
      await db
        .insert(scadaWeather)
        .values(averagedWeather);

      console.log(
        'Weather Block created for',
        districtName,
        'at',
        start.plus({ minutes: 14 }).toString()
      );
    } catch (err) {
      console.error('Weather Block insertion error', err);
    }
  }
}


// insert minute by minute data from scada to load_minute table
async function fillRawData(res: LoadUnit[]) {
  for (let i = 0; i < res.length; i++) {
    if (minuteSet.has(res[i].DateTime)) {
      continue;
    }

    const date = new Date(res[i].DateTime + ' GMT+0530');
    date.setSeconds(0);
    minuteSet.add(res[i].DateTime);

    // check timestamp already exist in load_minute table, if minuteSet is empty
    if (
      (await db.select().from(loadMinute).where(eq(loadMinute.time, date)))
        .length > 0
    ) {
      continue;
    }

    const weatherDataByDistrict: Record<string, {
      temperature: number | null;
      humidity: number | null;
      rain: number | null;
      windSpeed: number | null;
      windDirection: number | null;
      precipitation: number | null;
      surfacePressure: number | null;

    }> = {};

    for (const z of Object.keys(res[i])) {
      if (zones.has(z)) {
        try {
          db.insert(loadMinute)
            .values({
              time: date,
              zone_id: zones.get(z),
              load: parseFloat(res[i][z as keyof LoadUnit] as unknown as string),
            })
            .then(() => console.log('Minute value inserted', res[i].DateTime, z));
        } catch (err) {
          console.error('Minute value insertion error', err);
        }
      }
      else if (z.includes("_")) {
        const districtName = z.split('_')[0];
        const param = z.split('_').slice(1).join('_').toLowerCase();
        const value = parseFloat(res[i][z as keyof LoadUnit] as unknown as string);

        if (!weatherDataByDistrict[districtName]) {
          weatherDataByDistrict[districtName] = {
            temperature: null,
            humidity: null,
            rain: null,
            windSpeed: null,
            windDirection: null,
            surfacePressure: null,
            precipitation: null,
          };
        }

        switch (param) {
          case 'wind_speed':
            weatherDataByDistrict[districtName].windSpeed = value;
            break;
          case 'wind_dir':
            weatherDataByDistrict[districtName].windDirection = value;
            break;
          case 'humidity':
            weatherDataByDistrict[districtName].humidity = value;
            break;
          case 'rainfall':
            weatherDataByDistrict[districtName].rain = value;
            break;
          case 'air_temp':
            weatherDataByDistrict[districtName].temperature = value;
            break;
          case 'precipitation':
            weatherDataByDistrict[districtName].precipitation = value;
            break;
          case 'surface_pressure':
            weatherDataByDistrict[districtName].surfacePressure = value;
            break;
          default:
            console.warn(`Unknown weather param ${param}`);
        }
      }
    }
    for (const [districtName, weatherValues] of Object.entries(weatherDataByDistrict)) {
      try {
        db.insert(scadaWeatherMinute)
          .values({
            time: date,
            district_id: districts.get(districtName),
            temperature: weatherValues.temperature ?? null,
            humidity: weatherValues.humidity ?? null,
            rain: weatherValues.rain ?? null,
            windSpeed: weatherValues.windSpeed ?? null,
            windDirection: weatherValues.windDirection ?? null,
            precipitation: weatherValues.precipitation ?? null,
            surfacePressure: weatherValues.surfacePressure ?? null,
          })
          .then(() => console.log('Weather minute value inserted', res[i].DateTime, districtName));
      } catch (err) {
        console.error('Weather minute value insertion error', err);
      }
    }
  }
}

// upsert 15 min block in an hour
async function checkBlocks(start: DateTime, end: DateTime) {
  const map: Map<number, number> = new Map<number, number>();
  let unitCount = 0;
  let count = 0;

  for (const key of zones.values()) {
    map.set(key, 0);
  }

  while (start.toUnixInteger() <= end.toUnixInteger()) {
    const values = await db
      .select({ load: loadMinute.load, zoneId: loadMinute.zone_id })
      .from(loadMinute)
      .where(eq(loadMinute.time, start.toUTC().toJSDate()));

    count++;

    if (values.length !== 0) {
      for (const v of values) {
        map.set(v.zoneId!, map.get(v.zoneId!)! + v.load!);
      }

      unitCount++;
    }

    if (count % 15 === 0) {
      const blockTime = start.toJSDate();

      if (
        (await db.select().from(load).where(eq(load.time, blockTime))).length >
        0
      ) {
        console.log(
          'Check: block present',
          start.setZone('Asia/Kolkata').toString(),
        );
      } else {
        for (const z of map.keys()) {
          await db.insert(load).values({
            time: blockTime,
            zone_id: z,
            load: Math.ceil(map.get(z)! / unitCount),
          });
        }

        console.log(
          'Check: inserted',
          start.setZone('Asia/Kolkata').toString(),
        );
      }

      unitCount = 0;

      for (const z of map.keys()) {
        map.set(z, 0);
      }
    }

    start = start.plus({ minutes: 1 });
  }
}

function run() {
  if (MODE === ('MOCK' as 'MOCK' | 'REAL')) fetchDataMock();
  if (MODE === ('REAL' as 'MOCK' | 'REAL')) fetchDataReal();

  let curTime = DateTime.now()
    .setZone('Asia/Kolkata')
    .set({ second: 0, millisecond: 0 });

  if (curTime.minute === 5) {
    checkBlocks(
      curTime.minus({ hours: 1, minutes: 4 }),
      curTime.minus({ minutes: 5 }),
    );
  }

  if (curTime.minute % 15 === CREATE_BLOCK_OFFSET) {
    const blockStartTime = curTime.minus({ minutes: 15 + CREATE_BLOCK_OFFSET - 1 });
    createBlock(blockStartTime);
    createWeatherBlock(blockStartTime);
  }

  setTimeout(run, 1000 * 60);
}

function initScadaService() {
  axiosInstance = axios.create({
    httpsAgent: new https.Agent({
      rejectUnauthorized: false,
    }),
  });

  setZones()
    .then()
    .finally(() => {
      run();
    });
}

async function setZones() {
  const list = await db.select().from(zone);
  const districtList = await db.select().from(district);
  for (const l of list) {
    zones.set(l.name, l.id);
  }
  for (const d of districtList) {
    districts.set(d.name, d.id);
  }
}

export { initScadaService };
