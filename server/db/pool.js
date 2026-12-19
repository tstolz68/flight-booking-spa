import mysql from 'mysql2/promise';

// Connection settings come from environment variables (see .env.example).
export function dbConfig(env = process.env) {
  if (!env.DB_PASSWORD) {
    throw new Error('DB_PASSWORD is not set. Copy .env.example to .env and fill in your MySQL credentials.');
  }
  return {
    host: env.DB_HOST ?? '127.0.0.1',
    port: Number(env.DB_PORT ?? 3306),
    user: env.DB_USER ?? 'flight_app',
    password: env.DB_PASSWORD,
    database: env.DB_NAME ?? 'flight_booking',
    // MySQL 8+ logins (caching_sha2_password) need the server's RSA key over non-TLS
    // connections. Fetching it unverified is only safe on a trusted local machine.
    allowPublicKeyRetrieval: env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  };
}

export function createPool(config = dbConfig()) {
  return mysql.createPool({
    ...config,
    connectionLimit: 10,
    // Return DATE columns as "YYYY-MM-DD" strings instead of time-zone-shifted Date objects.
    dateStrings: ['DATE'],
  });
}
