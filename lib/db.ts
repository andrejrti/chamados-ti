import { neon } from '@neondatabase/serverless';

export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      'A variável de ambiente DATABASE_URL não está configurada.'
    );
  }

  return neon(databaseUrl);
}
