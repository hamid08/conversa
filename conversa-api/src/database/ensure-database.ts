import { Client } from 'pg';

export async function ensureDatabaseExists(): Promise<void> {
  const databaseName = process.env.DATABASE_NAME;

  if (!databaseName) {
    throw new Error('DATABASE_NAME is not defined');
  }

  const client = new Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: 'postgres',
  });

  await client.connect();

  try {
    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );

    if (result.rowCount === 0) {
      const safeDatabaseName = `"${databaseName.replace(/"/g, '""')}"`;

      await client.query(`CREATE DATABASE ${safeDatabaseName}`);

      console.log(`Database "${databaseName}" created.`);
    } else {
      console.log(`Database "${databaseName}" already exists.`);
    }
  } finally {
    await client.end();
  }
}
