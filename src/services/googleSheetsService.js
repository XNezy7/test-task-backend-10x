const { google } = require('googleapis');
const { loadConfig } = require('../config');

/**
 * Build Google Sheets API client using service account credentials.
 * Credentials are expected via GOOGLE_APPLICATION_CREDENTIALS
 * or GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY env vars.
 *
 * @returns {Promise<import('googleapis').sheets_v4.Sheets>}
 */
async function getSheetsClient() {
  const scopes = ['https://www.googleapis.com/auth/spreadsheets'];

  const authOptions = {};

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    authOptions.keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  } else if (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    const privateKey = process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n');
    authOptions.credentials = {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: privateKey
    };
  } else {
    throw new Error(
      'Google credentials are not configured. Provide GOOGLE_APPLICATION_CREDENTIALS or GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY.'
    );
  }

  const auth = new google.auth.GoogleAuth({
    scopes,
    ...authOptions
  });

  const authClient = await auth.getClient();
  return google.sheets({ version: 'v4', auth: authClient });
}

/**
 * Convert DB rows into a 2D array for Google Sheets.
 *
 * @param {any[]} tariffs
 * @returns {string[][]}
 */
function buildSheetValues(tariffs) {
  const header = [
    'tariff_date',
    'geo_name',
    'warehouse_name',
    'box_delivery_base',
    'box_delivery_coef_expr',
    'box_delivery_liter',
    'box_delivery_marketplace_base',
    'box_delivery_marketplace_coef_expr',
    'box_delivery_marketplace_liter',
    'box_storage_base',
    'box_storage_coef_expr',
    'box_storage_liter'
  ];

  const rows = tariffs.map((t) => [
    t.tariff_date,
    t.geo_name,
    t.warehouse_name,
    String(t.box_delivery_base),
    String(t.box_delivery_coef_expr),
    String(t.box_delivery_liter),
    String(t.box_delivery_marketplace_base),
    String(t.box_delivery_marketplace_coef_expr),
    String(t.box_delivery_marketplace_liter),
    String(t.box_storage_base),
    String(t.box_storage_coef_expr),
    String(t.box_storage_liter)
  ]);

  return [header, ...rows];
}

/**
 * Update multiple Google Sheets with latest tariffs.
 *
 * @param {any[]} tariffs
 */
async function updateGoogleSheets(tariffs) {
  const config = loadConfig();

  if (!config.googleSheetIds.length) {
    console.warn('[googleSheetsService] No GOOGLE_SHEETS_IDS configured, skipping sync.');
    return;
  }

  if (!tariffs.length) {
    console.warn('[googleSheetsService] No tariffs data available, skipping sync.');
    return;
  }

  const sheets = await getSheetsClient();
  const values = buildSheetValues(tariffs);

  const range = `${config.googleSheetTabName}!A1`;

  for (const sheetId of config.googleSheetIds) {
    console.log(`[googleSheetsService] Updating Google Sheet ${sheetId} (${config.googleSheetTabName})`);

    await sheets.spreadsheets.values.clear({
      spreadsheetId: sheetId,
      range: `${config.googleSheetTabName}!A:Z`
    });

    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range,
      valueInputOption: 'RAW',
      requestBody: {
        values
      }
    });
  }
}

module.exports = {
  updateGoogleSheets
};

