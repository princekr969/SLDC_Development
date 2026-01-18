import { db } from '../db/db';
import { load, zone, forecast } from '../db/schema';
import { DateTime } from 'luxon';
import { and, desc, eq, lte, gte, sql } from 'drizzle-orm';
import { date } from 'drizzle-orm/mysql-core';

/**
 * old input
 *
 * 21 6:00
 * hourback 20 6:15 to 21 6:00
 * dayback 19 6:15 to 20 6:00
 * weekback 13 6:15 to 14 6:00
 *
 * OUTPUT: 21 6:15 to 22 23:45
 *
 * ------------------
 * new input
 *
 * 21 00:15 to 21 6:00 / 21 00:15 to 21 18:00
 * 20 00:00 to 20 23:45
 * 15 00:00 to 15 23:45
 *
 */

// latest
/**
 * 
 */

async function mtlfModelInput(
  end: string,
  zone: string,
  predictionType: string,
): Promise<{ timestamp: string; load: number }[]> {
  const zoneId = zones.get(zone)!;
  let e = DateTime.fromISO(end).minus({ minutes: 10 });

  const no_of_days = (zone == "TPSODL" || zone == "TOTAL") ? 8 : 9;

  const tableSize = 24 * 4 * no_of_days;
  const table = Array(tableSize).fill(null);

  let i = 0;
  let j = 0;

  let start = e.minus({ days: no_of_days });

  const q = await db
    .select({
      time: load.time,
      load: sql`AVG(${load.load})`.as('load'),
    })
    .from(load)
    .where(and(eq(load.zone_id, zoneId!), lte(load.time, new Date(e.toString())), gte(load.time, new Date(start.toString()))))
    .groupBy(load.time)
    .orderBy(desc(load.time))
    .limit(tableSize);

  // q.forEach((item, index)=> console.log(index, item))

  while (i < tableSize) {
    if (j < q.length) {
      // console.log("LESGOO", j , q[j].time.toISOString() , e.toJSDate().toISOString())
      if (q[j].time.toISOString() === e.toJSDate().toISOString()) {
        table[i] = { timestamp: q[j].time.toISOString(), load: q[j].load };
        j++;
      } else {
        table[i] = { timestamp: e.toJSDate().toISOString(), load: null };
      }
    } else {
      table[i] = { timestamp: e.toJSDate().toISOString(), load: null };
    }
    e = e.minus({ minutes: 15 });
    i++;
  }
  // table.forEach((item, index)=> console.log(index, item))

  let firstValidLoad: number = -1;
  let lastValidLoad: number | null = null;
  for (let k = 0; k < table.length; k++) {
    if (Number.isNaN(table[k].load)) table[k].load = null;
    if (firstValidLoad == -1 && table[k].load !== null) firstValidLoad = table[k].load;
    if (table[k].load === null) {
      if (lastValidLoad !== null) {
        table[k].load = lastValidLoad;
      } else {
        table[k].load = null;
      }
    } else {
      lastValidLoad = table[k].load;
    }
  }

  if (table[0].load === null) {
    for (let k = 0; k < table.length; k++) {
      if (table[k].load !== null) break;
      if (firstValidLoad != -1) table[k].load = firstValidLoad;
    }
  }
  reverse(table, 0, tableSize - 1)
  //table.forEach((item, index)=> console.log(index, item))
  const aggregatedTable: { timestamp: string; load: number }[] = [];
  for (let k = 0; k < 24 * no_of_days; k++) {
    let sum = 0;
    let count = 0;
    for (let m = 0; m < 4; m++) {
      const index = k * 4 + m;
      const loadValue = table[index].load;

      if (loadValue !== null) {
        sum += loadValue;
        count++;
      }
    }

    const aggregatedLoad = count > 0 ? sum / count : 0;
    const timestamp = table[k * 4].timestamp;

    aggregatedTable.push({
      timestamp: timestamp,
      load: aggregatedLoad
    });
  }

  // reverse(aggregatedTable, 0, aggregatedTable.length - 1);

  return aggregatedTable;
}

const zones: Map<string, number> = new Map();
async function dayAheadModelInput(
  end: string,
  zone: string,
  predictionType: string,
): Promise<{ timestamp: string; load: number }[]> {
  const zoneId = zones.get(zone)!;
  const offset = predictionType === 'morning' ? 25 : 73;
  let e = DateTime.fromISO(end).minus({ minutes: 15 });

  const tableSize = predictionType == 'evening' ? 744 : 696;
  const table = Array(tableSize).fill(null);

  // const table = Array(744).fill(null);
  let i = 0;
  let j = 0;

  // let start = DateTime.fromISO(end).toUTC().minus({hours: 5, minutes: 30});
  // console.log("before", start);
  let start = predictionType == 'evening' ? e.minus({ days: 7, hours: 18 }) : e.minus({ days: 7, hours: 6 });
  // console.log("after", start)
  // start.setDate(start.getDate()-7);
  // start.setHours(0,0,0,0);

  // console.log(new Date(e.toString()), start)

  const q = await db
    .select()
    .from(load)
    .where(and(eq(load.zone_id, zoneId!), lte(load.time, new Date(e.toString())), gte(load.time, new Date(start.toString()))))
    .orderBy(desc(load.time))
    .limit(tableSize);
  // console.log("Data from the db: ",q);
  // q.forEach((item, index) => console.log("\n", index, " ", item));

  while (i < tableSize) {
    if (j < q.length) {
      // console.log("LESGOO", j , q[j].time.toISOString() , e.toJSDate().toISOString())
      if (q[j].time.toISOString() === e.toJSDate().toISOString()) {
        table[i] = { timestamp: q[j].time.toISOString(), load: q[j].load };
        j++;
      } else {
        table[i] = { timestamp: e.toJSDate().toISOString(), load: null };
      }
    } else {
      table[i] = { timestamp: e.toJSDate().toISOString(), load: null };
    }
    e = e.minus({ minutes: 15 });
    i++;
  }
  // table.forEach((item, index)=> console.log(index, item))
  // reverse(table, 0, 95);         
  // reverse(table, 96, 191);
  // reverse(table, 192, 287);
  // reverse(table, 288, 383);
  // reverse(table, 384, 479);
  // reverse(table, 480, 575);
  // reverse(table, 576, 671);
  // reverse(table, 672, 743);
  let firstValidLoad: number = -1;
  let lastValidLoad: number | null = null;
  for (let k = 0; k < table.length; k++) {
    if (Number.isNaN(table[k].load)) table[k].load = null;
    if (firstValidLoad == -1 && table[k].load !== null) firstValidLoad = table[k].load;
    if (table[k].load === null) {
      if (lastValidLoad !== null) {
        table[k].load = lastValidLoad;
      } else {
        table[k].load = null;
      }
    } else {
      lastValidLoad = table[k].load;
    }
  }
  if (table[0].load === null) {
    for (let k = 0; k < table.length; k++) {
      if (table[k].load !== null) break;
      if (firstValidLoad != -1) table[k].load = firstValidLoad;
    }
  }
  // table.forEach((item, index)=> console.log(index, item))
  reverse(table, 0, tableSize - 1)

  // for (let k = 0; k < table.length; k++) {
  //   if (!table[k].load) {
  //     if (zoneId === 1) table[k].load = 1800;
  //     else if (zoneId === 2) table[k].load = 1600;
  //     else if (zoneId === 3) table[k].load = 1200;
  //     else if (zoneId === 4) table[k].load = 600;
  //     else if (zoneId === 5) table[k].load = 5500;
  //   }
  // }

  return table;
}

async function hourAheadModelInput(
  end: DateTime,
  zone: string,
): Promise<number[]> {
  const zoneId = zones.get(zone)!;
  const input = Array(192).fill(null);
  const start = end.minus({ days: 2 })
  end = end.minus({ minutes: 15 })

  const q = await db
    .select()
    .from(load)
    .where(and(eq(load.zone_id, zoneId), lte(load.time, end.toJSDate()), gte(load.time, start.toJSDate())))
    .orderBy(desc(load.time))
    .limit(192);

  let i = 0;
  let j = 0;

  while (i < 192) {
    if (j < q.length) {
      if (q[j].time.toISOString() === end.toJSDate().toISOString()) {
        input[i] = { timestamp: q[j].time.toISOString(), load: q[j].load };
        j++;
      } else {
        input[i] = { timestamp: end.toJSDate().toISOString(), load: null };
      }
    } else {
      input[i] = { timestamp: end.toJSDate().toISOString(), load: null };
    }
    end = end.minus({ minutes: 15 });
    i++;
  }

  let firstValidLoad: number = -1;
  let lastValidLoad: number | null = null;
  for (let k = 0; k < input.length; k++) {
    if (Number.isNaN(input[k].load)) input[k].load = null;
    if (firstValidLoad == -1 && input[k].load !== null) firstValidLoad = input[k].load;
    if (input[k].load === null) {
      if (lastValidLoad !== null) {
        input[k].load = lastValidLoad;
      } else {
        input[k].load = null;
      }
    } else {
      lastValidLoad = input[k].load;
    }
  }

  if (input[0].load === null) {
    for (let k = 0; k < input.length; k++) {
      if (input[k].load !== null) break;
      if (firstValidLoad != -1) input[k].load = firstValidLoad;
    }
  }
  input.forEach((item, index) => console.log(index, item))

  reverse(input, 0, 191);

  return input;
}

async function populateDB(
  data: number[],
  predictionTime: Date,
  startTime: DateTime,
  zone: string,
  predictionType: string,
): Promise<void> {
  const zoneId = zones.get(zone);
  // console.log(startTime, zone)
  for (let i = 0; i < data.length; i++) {
    // console.log(i+1, startTime.toJSDate(), zoneId, data[i])
    await db.insert(forecast).values({
      time: startTime.toJSDate(),
      zone_id: zoneId,
      load: data[i],
      prediction_time: predictionTime,
      prediction_type: predictionType,
    });

    startTime = predictionType.split("_")[0] == 'mtlf' ? startTime.plus({ hour: 1 }) : startTime.plus({ minutes: 15 });
  }
}

async function generateMTLFPredictions(
  zone: string,
  time: DateTime,
  predictionType: string,
) {
  // console.log("time", time)
  time = time.set({ second: 0, millisecond: 0 });
  // console.log("time", time)
  const input = await mtlfModelInput(
    time.toUTC().toString(),
    zone,
    predictionType,
  );
  // input.forEach((item, index)=> console.log(index, item))
  let data;
  const response = await fetch('http://prediction:8501/mtlf_model', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      zone_name: zone,
      data: input,
      type: 'WeekAhead'
    }),
  });

  if (!response.ok) {
    console.log(`Failed to fetch prediction: ${response.statusText}`);
    return;
  }

  const prediction = await response.json();

  if (!prediction || prediction.status === 'error') {
    console.log(`error while predicting ${zone}`);
    return;
  }

  data = prediction.data

  populateDB(
    data,
    time.toJSDate(),
    time.set({ hour: 0, minute: 0, millisecond: 0 }).plus({ day: 1 }),
    zone,
    predictionType,
  ).then(() =>
    console.log(`mid term forecast added ${time.toString()} ${zone}`),
  );
}

async function generateDayAheadPredictions(
  zone: string,
  time: DateTime,
  predictionType: string,
) {
  // console.log("time", time)
  time = time.set({ minute: 0, second: 0, millisecond: 0 });
  // console.log("time", time)
  const input = await dayAheadModelInput(
    time.toUTC().toString(),
    zone,
    predictionType,
  );
  console.log("Input Sequence : ", input);
  input.forEach((item, index) => console.log("\n", index, " ", item))
  let data;
  // console.log(zone, time, predictionType)
  const response = await fetch('http://prediction:8501/model', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      zone_name: zone,
      type: predictionType,
      data: input,
    }),
  })

  console.log("resonse", response.ok)

  if (!response.ok) {
    console.log(`Failed to fetch prediction: ${response.statusText}`);
    return;
  }

  const prediction = await response.json();

  if (!prediction || prediction.status === 'error') {
    console.log(`error while predicting ${zone} ${predictionType}`);
    return;
  }


  // if (predictionType === 'morning') {
  //   data = prediction.data.slice(72);
  // } else {
  //   data = prediction.data.slice(24);
  // }

  data = prediction.data

  console.log("pred", data.length)

  populateDB(
    data,
    time.toJSDate(),
    time.set({ hour: 0 }).plus({ hours: 24 }),
    zone,
    predictionType,
  ).then(() =>
    console.log(`forecast added ${predictionType} ${time.toString()} ${zone}`),
  );
}

async function generateHourAheadPredictions(time: DateTime, zone: string) {
  time = time.set({ minute: 0, second: 0, millisecond: 0 });
  const input = await hourAheadModelInput(time, zone);
  // console.log("input")
  // input.forEach((item, index)=> console.log(index, item))
  const prediction = await fetch('http://prediction:8501/model', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      zone_name: zone,
      type: 'hourAhead',
      data: input,
    }),
  })
    .then((res) => res.json())
    .catch((e) => console.log(e));

  if (!prediction || prediction.status === 'error') {
    console.log(`error while predicting ${zone} 'hour ahead'`);
    return;
  }

  let output = prediction.data.slice(0, 12);
  // console.log(output)
  populateDB(
    output,
    time.toJSDate(),
    time,
    zone,
    'hour_ahead',
  ).then(() =>
    console.log(`forecast added hour ahead ${time.toString()} ${zone}`),
  );
}

function run() {
  let time = DateTime.now().setZone('Asia/Kolkata');
  // let date = DateTime.now().setZone('Asia/Kolkata').set({ year: 2025, month: 8, day: 6, hour: 23, minute: 55, second: 0, millisecond: 0 });

  if (time.hour === 6 && time.minute === 0) {
    for (const zone of zones.keys()) {
      generateDayAheadPredictions(zone, time, 'morning');
    }
    // generateDayAheadPredictions("TPSODL", date, 'morning');
  } else if (time.hour == 18 && time.minute == 0) {
    for (const zone of zones.keys()) {
      generateDayAheadPredictions(zone, time, 'evening');
    }
    // generateDayAheadPredictions("TPCODL", date, 'evening');
  }

  if (time.minute === 10) {
    for (const zone of zones.keys()) {
      generateHourAheadPredictions(time, zone);
    }
    // generateHourAheadPredictions(date,"TPCODL");
  }

  if (time.hour === 23 && time.minute === 55) {
    for (const zone of zones.keys()) {
      if (zone != 'TPWODL') generateMTLFPredictions(zone, time, 'mtlf_week_ahead');
    }
    // generateMTLFPredictions('TOTAL', date, 'mtlf_week_ahead');
  }
  // if (time.hour === 12 && time.minute === 25) {
  //   time = time.set({ day: 2, hour: 6, minute: 0, second: 0, millisecond: 0 });
  //   for (const zone of zones.keys()) {
  //     generateDayAheadPredictions(zone, time, 'morning');
  //   }
  //   // generateDayAheadPredictions("TPSODL", date, 'morning');
  // }
  setTimeout(run, 1000 * 60);
}

function initForecastService() {
  setZones().then(() => run());
}

async function setZones() {
  const q = await db.select().from(zone);

  for (const row of q) {
    zones.set(row.name, row.id);
  }
}

function reverse(a: any[], start: number, end: number): void {
  let l = start;
  let r = end;

  while (l < r) {
    let t = a[l];
    a[l] = a[r];
    a[r] = t;
    l++;
    r--;
  }
}

export { initForecastService };
