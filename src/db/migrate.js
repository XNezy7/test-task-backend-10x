const knex = require('./knex');

/**
 * Run pending migrations.
 * Called automatically on application startup.
 */
async function runMigrations() {
  await knex.migrate.latest();
}

module.exports = {
  runMigrations
};

