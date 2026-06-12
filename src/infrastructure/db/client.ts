import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync } from 'expo-sqlite';

import * as schema from './schema';

export async function createDb() {
  const sqlite = await openDatabaseAsync('garden.db');
  await sqlite.execAsync('PRAGMA foreign_keys = ON;');
  return drizzle(sqlite, { schema });
}

export type Db = Awaited<ReturnType<typeof createDb>>;
