import pg from "pg";
import { createDatabaseConnector } from "@aws-amplifygen3/db-js";

const globalForDb = globalThis as unknown as {
  __ktbPgPool?: pg.Pool;
  __ktbPgPoolPromise?: Promise<pg.Pool>;
  __ktbPoolCreatedAt?: number;
};

// Cloud IAM tokens expire within ~1 hour; refresh pool cleanly every 30 minutes in cloud mode.
const POOL_MAX_AGE_MS = 30 * 60 * 1000;

export async function getPool(): Promise<pg.Pool> {
  const isCloud = Boolean(process.env.AMPLIFY_BACKEND_BRANCH_ARN);
  const now = Date.now();

  if (
    globalForDb.__ktbPgPool &&
    (!isCloud || now - (globalForDb.__ktbPoolCreatedAt ?? 0) < POOL_MAX_AGE_MS)
  ) {
    return globalForDb.__ktbPgPool;
  }

  if (globalForDb.__ktbPgPoolPromise) {
    return globalForDb.__ktbPgPoolPromise;
  }

  globalForDb.__ktbPgPoolPromise = (async () => {
    const connector = createDatabaseConnector();
    const config = await connector.pgConfig();
    const oldPool = globalForDb.__ktbPgPool;

    const pool = new pg.Pool({
      ...config,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    // Attach listener so idle errors never crash the Node process.
    pool.on("error", (err) => {
      console.error("[db] Unexpected idle client error:", err.message);
    });

    globalForDb.__ktbPgPool = pool;
    globalForDb.__ktbPoolCreatedAt = Date.now();

    if (oldPool) {
      oldPool.end().catch(() => {});
    }
    return pool;
  })().finally(() => {
    globalForDb.__ktbPgPoolPromise = undefined;
  });

  return globalForDb.__ktbPgPoolPromise;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  const pool = await getPool();
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
