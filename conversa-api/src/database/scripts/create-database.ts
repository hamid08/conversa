import 'dotenv/config';

import { ensureDatabaseExists } from '../ensure-database';

async function bootstrap(): Promise<void> {
  await ensureDatabaseExists();
}

bootstrap().catch((error: unknown) => {
  console.error('Database creation failed:', error);
  process.exit(1);
});
