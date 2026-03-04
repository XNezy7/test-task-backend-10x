require('dotenv').config();

/**
 * @typedef {Object} AppConfig
 * @property {string} wbApiBaseUrl
 * @property {string} wbBoxTariffsPath
 * @property {string} wbApiToken
 * @property {string[]} googleSheetIds
 * @property {string} googleSheetTabName
 * @property {string} syncCron
 */

/**
 * Load application configuration from environment variables.
 * Sensitive values should be provided via real .env (not committed).
 *
 * @returns {AppConfig}
 */
function loadConfig() {
  const wbApiBaseUrl = process.env.WB_API_BASE_URL || 'https://common-api.wildberries.ru';
  const wbBoxTariffsPath = process.env.WB_TARIFFS_BOX_PATH || '/api/v1/tariffs/box';
  const wbApiToken = process.env.WB_API_TOKEN || '';

  const googleSheetIdsRaw = process.env.GOOGLE_SHEETS_IDS || '';
  const googleSheetIds = googleSheetIdsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const googleSheetTabName = process.env.GOOGLE_SHEETS_TAB || 'stocks_coefs';

  const syncCron = process.env.SYNC_CRON || '0 * * * *'; // every hour at minute 0

  return {
    wbApiBaseUrl,
    wbBoxTariffsPath,
    wbApiToken,
    googleSheetIds,
    googleSheetTabName,
    syncCron
  };
}

module.exports = {
  loadConfig
};

