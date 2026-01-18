import { db } from './src/db/db';
import fs from 'fs';
import csvParser from 'csv-parser';
import { load, zone } from './src/db/schema';
import { eq } from 'drizzle-orm';

// read file
function readCSV(path: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const res: any[] | PromiseLike<any[]> = [];

    fs.createReadStream(path)
      .pipe(csvParser())
      .on('data', data => res.push(data))
      .on('end', () => resolve(res));
  });
}

// string to Date
function getDate(dateString: string) {
  const dateTimeParts = dateString.split(' '),
    timeParts = dateTimeParts[1].split(':'),
    dateParts = dateTimeParts[0].split('-');

  return new Date(dateParts[2], parseInt(dateParts[1], 10) - 1, dateParts[0], timeParts[0], timeParts[1]);
}

// zone name to zone_id
async function getZoneId(region: string) {
  return (await db.select({ id: zone.id }).from(zone).where(eq(zone.name, region)))[0]?.id;
}

async function insertRecord(record: any) {
  for (const key in record) {
    if (key == 'timestamp') {
      continue;
    }

    await db.insert(load).values({ time: getDate(record.timestamp), zone_id: await getZoneId(key), load: record[key] });
  }
}

async function main() {
  const data = await readCSV('./sample_data/scada_test_input.csv');

  for (const record of data) {
    if (record.timestamp === '') {
      continue
    }

    await insertRecord(record);
  }
}

main()
  .then(() => process.exit(0));
