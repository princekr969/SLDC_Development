import { Client } from 'pg';
import 'dotenv/config'
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

async function run() {
  const client = new Client({
    connectionString: String(process.env.DB_URL)
  });

  const db = drizzle(client);

  await client.connect();

  await migrate(db, { migrationsFolder: 'src/db/drizzle' });

  await client.end();
}

run()
  .then(() => console.log('Migrations ran successfully'))
  .catch((e) => console.error(e));
