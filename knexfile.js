require('dotenv').config();

/**
 * Shared Knex configuration for all environments.
 * DB credentials are fixed to postgres/postgres/postgres as per task.
 */
const sharedConfig = {
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'db',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'postgres'
  },
  migrations: {
    directory: './migrations',
    tableName: 'knex_migrations'
  },
  pool: {
    min: 2,
    max: 10
  }
};

module.exports = {
  development: sharedConfig,
  production: sharedConfig
};

