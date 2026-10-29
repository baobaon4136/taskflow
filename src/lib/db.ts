import sql from 'mssql';

const config: sql.config = {
  server: process.env.DB_SERVER || 'localhost',
  port: Number(process.env.DB_PORT || 1433),
  database: process.env.DB_NAME || 'TaskFlowDB',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

// Giữ 1 connection pool duy nhất kể cả khi hot-reload ở môi trường dev
const g = globalThis as unknown as { _pool?: Promise<sql.ConnectionPool> };

export function getPool(): Promise<sql.ConnectionPool> {
  if (!g._pool) {
    g._pool = new sql.ConnectionPool(config).connect().catch((e) => {
      g._pool = undefined;
      throw e;
    });
  }
  return g._pool;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const pool = await getPool();
  const req = pool.request();
  for (const [k, v] of Object.entries(params)) req.input(k, v as never);
  const res = await req.query(text);
  return res.recordset as T[];
}
