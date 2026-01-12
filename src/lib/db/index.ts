import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL ||
  'postgres://budget:budget123@localhost:5432/online_booking';

const client = postgres(connectionString);

export const db = drizzle(client, { schema });
