import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
const { Pool } = pg;
import * as schema from './schema.ts';

// Create a function to build the connection pool.
export const createPool = () => {
  return new Pool({
    host: process.env.SQL_HOST,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    connectionTimeoutMillis: 30000, // 30 seconds for serverless SQL cold-start
    max: 25,
    idleTimeoutMillis: 60000, // Keep connections warm longer
    allowExitOnIdle: true,
    keepAlive: true,
  });
};

// Start connection pool
const pool = createPool();

// Prevent unhandled errors from crashing the Node.js server
pool.on('error', (err) => {
  console.error('Unexpected error on idle SQL pool client:', err);
});

// Export client with schemas attached
export const db = drizzle(pool, { schema });
export { schema };
export type DBType = typeof db;

// Resilient database operations query runner
export async function withRetry<T>(fn: () => Promise<T>, retries = 4, delay = 1000): Promise<T> {
  let lastError: any;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const causeMsg = err && err.cause ? String(err.cause.message || err.cause).toLowerCase() : '';
      const originalMsg = err && err.originalError ? String(err.originalError.message || err.originalError).toLowerCase() : '';
      const errMsg = `${String(err.message || err).toLowerCase()} ${causeMsg} ${originalMsg}`;
      const isConnectionError = errMsg.includes('connection') || 
                                errMsg.includes('timeout') || 
                                errMsg.includes('terminate') ||
                                errMsg.includes('pool') ||
                                errMsg.includes('read') ||
                                errMsg.includes('write') ||
                                errMsg.includes('closed') ||
                                errMsg.includes('broken') ||
                                errMsg.includes('drop');
      if (isConnectionError && i < retries) {
        console.log(`[Database Connection] Staging retry limit check (Attempt ${i + 1}/${retries + 1}), re-establishing session in ${delay * (i + 1)}ms:`, err.message || err);
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

// Monkey-patch Pool query and connect to automatically use withRetry
const originalQuery = pool.query;
pool.query = function (this: any, ...args: any[]) {
  return withRetry(() => originalQuery.apply(this, args as any));
} as any;

const originalConnect = pool.connect;
pool.connect = async function (this: any, ...args: any[]) {
  return withRetry(async () => {
    const client = await originalConnect.apply(this, args as any);
    if (client && !(client as any)._patchedQuery) {
      const originalClientQuery = client.query;
      client.query = function (this: any, ...cArgs: any[]) {
        return withRetry(() => originalClientQuery.apply(this, cArgs as any));
      } as any;
      (client as any)._patchedQuery = true;
    }
    return client;
  });
} as any;
