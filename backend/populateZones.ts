import { db } from './src/db/db';
import { zone } from './src/db/schema';

async function main() {
  await db
    .insert(zone)
    .values([
      { name: 'TPCODL' },
      { name: 'TPWODL' },
      { name: 'TPNODL' },
      { name: 'TPSODL' },
      { name: 'TOTAL' },
    ]);
}

main().then(() => process.exit(0));
