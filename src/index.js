const cron = require('node-cron');
const { loadConfig } = require('./config');
const { runMigrations } = require('./db/migrate');
const { refreshBoxTariffsForToday, getLatestTariffsSortedByCoefficient } = require('./services/tariffService');
const { updateGoogleSheets } = require('./services/googleSheetsService');

async function runJob() {
  try {
    console.log('[app] Starting scheduled job...');
    await refreshBoxTariffsForToday();
    const tariffs = await getLatestTariffsSortedByCoefficient();
    await updateGoogleSheets(tariffs);
    console.log('[app] Job finished successfully.');
  } catch (err) {
    console.error('[app] Job failed:', err.message);
  }
}

async function bootstrap() {
  const config = loadConfig();

  console.log('[app] Running DB migrations (if needed)...');
  await runMigrations();
  console.log('[app] Migrations completed.');

  // Initial run on startup
  await runJob();

  // Schedule hourly job
  cron.schedule(config.syncCron, runJob);
  console.log(`[app] Scheduled sync with cron expression "${config.syncCron}"`);
}

bootstrap().catch((err) => {
  console.error('[app] Fatal error during bootstrap:', err);
  process.exit(1);
});

