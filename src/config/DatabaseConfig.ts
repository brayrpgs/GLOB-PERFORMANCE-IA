import pg from 'pg';

const { Pool } = pg;

// Connection Pool Config
const pool = new Pool({
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.POSTGRES_DB,
});

// Test connection
pool.connect()
  .then(client => {
    console.log('Connected to PostgreSQL');
    client.release();
  })
  .catch(err => console.error('Connection error:', err.stack));

export default pool;