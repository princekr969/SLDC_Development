import { db } from '../db/db';
import { district, weatherActual, weatherForecast } from '../db/schema';
import { DateTime } from 'luxon';
import axios, { AxiosInstance } from 'axios';
import https from 'https';
import 'dotenv/config';

let districts: { [key: number]: { latitude: number; longitude: number } } = {};
let axiosInstance: AxiosInstance;

const openmeteoUrl = process.env.OPENMETEO_URL || '';
const openmeteoForecastUrl = process.env.OPENMETEO_FORECAST_URL || '';

if (!openmeteoForecastUrl || !openmeteoUrl) {
  throw new Error('Missing Open-Meteo URL in environment variables.');
}

async function fetchCurrentData(currentTime: DateTime) {
  for (const [id, { latitude, longitude }] of Object.entries(districts)) {
    const Url = `${openmeteoUrl}&latitude=${latitude}&longitude=${longitude}`;

    try {
      const response = await axiosInstance.get(Url);
      const res = response.data.current;
      await db.insert(weatherActual).values({
        time: currentTime.toJSDate(),
        district_id: parseInt(id),
        temperature: res['temperature_2m'],
        humidity: res['relative_humidity_2m'],
        rain: res['rain'],
        windSpeed: res['wind_speed_80m'],
        windDirection: res['wind_direction_80m'],
        surfacePressure: res['surface_pressure'],
        precipitation: res['precipitation'],
      });

    } catch (err) {
      console.error(`Error fetching current data for district ${id}:`, err?.message || err);
    }
  }
}

async function fetchData(startTime: DateTime, predictionType: string) {
  const forecastDate = startTime.plus({ days: 1 }).toISODate();

  for (const [id, { latitude, longitude }] of Object.entries(districts)) {
    const Url = `${openmeteoForecastUrl}&latitude=${latitude}&longitude=${longitude}&start_date=${forecastDate}&end_date=${forecastDate}`;

    try {
      const response = await axiosInstance.get(Url);
      const res = response.data.minutely_15;

      const rowsToInsert = [];

      for (let i = 0; i < 96; i++) {
        rowsToInsert.push({
          time: DateTime.fromISO(res.time[i]).setZone('Asia/Kolkata').toJSDate(),
          district_id: parseInt(id),
          predictionTime: startTime.toJSDate(),
          predictionType: predictionType,
          temperature: res['temperature_2m'][i],
          humidity: res['relative_humidity_2m'][i],
          rain: res['rain'][i],
          windSpeed: res['wind_speed_80m'][i],
          windDirection: res['wind_direction_80m'][i],
          surfacePressure: res['surface_pressure'][i],
          precipitation: res['precipitation'][i],
        });
      }

      for (const entry of rowsToInsert) {
        await db.insert(weatherForecast).values(entry);
      }

    } catch (err) {
      console.error(`Error fetching forecast for district ${id}:`, err?.message || err);
    }
  }
}
async function fetchc(currentTime: DateTime) {
  for (const [id, { latitude, longitude }] of Object.entries(districts)) {
    const Url = `${openmeteoUrl}&latitude=${latitude}&longitude=${longitude}`;

    try {
      const response = await axiosInstance.get(Url);
      const res = response.data.current;
      console.log(latitude)
      console.log(longitude)
      console.log(res)
    } catch (err) {
      console.error(`Error fetching current data for district ${id}:`, err?.message || err);
    }
  }
}
function run() {
  const time = DateTime.now().setZone('Asia/Kolkata');

  if (time.minute === 0) {
    if (time.hour === 6) {
      fetchData(time, 'morning');
    } else if (time.hour === 18) {
      fetchData(time, 'evening');
    }
  }
  if (time.minute % 15 === 0) {
    const timeRounded = time.set({ second: 0, millisecond: 0 });
    fetchCurrentData(timeRounded);
  }

  setTimeout(run, 60 * 1000); // Retry every 1 min
  // const Url = `${openmeteoUrl}&latitude=${latitude}&longitude=${longitude}`;

  //   try {
  //     const response = await axiosInstance.get(Url);
  //     const res = response.data.current;



  //   } catch (err) {
  //     console.error(`Error fetching current data for district ${id}:`, err?.message || err);
  //   }
}

async function setDistricts() {
  const list = await db.select().from(district);
  for (const l of list) {
    districts[l.id] = { latitude: l.latitude, longitude: l.longitude };
  }
}

function initOpenMeteoService() {
  axiosInstance = axios.create({
    httpsAgent: new https.Agent({ rejectUnauthorized: false }),
  });

  setDistricts().finally(() => run());
}

export { initOpenMeteoService };
