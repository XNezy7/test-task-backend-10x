const knex = require('../db/knex');
const { fetchBoxTariffs } = require('../wbClient');
const { parseWbNumber } = require('../utils/number');

/**
 * @typedef {Object} BoxTariffRow
 * @property {string} tariff_date
 * @property {string|null} dt_next_box
 * @property {string|null} dt_till_max
 * @property {string} geo_name
 * @property {string} warehouse_name
 * @property {number} box_delivery_base
 * @property {number} box_delivery_coef_expr
 * @property {number} box_delivery_liter
 * @property {number} box_delivery_marketplace_base
 * @property {number} box_delivery_marketplace_coef_expr
 * @property {number} box_delivery_marketplace_liter
 * @property {number} box_storage_base
 * @property {number} box_storage_coef_expr
 * @property {number} box_storage_liter
 */

/**
 * Normalize WB API response into DB rows.
 *
 * @param {any} apiResponse
 * @param {string} date
 * @returns {BoxTariffRow[]}
 */
function mapApiResponseToRows(apiResponse, date) {
  const data = apiResponse?.response?.data;
  if (!data || !Array.isArray(data.warehouseList)) {
    return [];
  }

  const dtNextBox = data.dtNextBox || null;
  const dtTillMax = data.dtTillMax || null;

  return data.warehouseList.map((w) => ({
    tariff_date: date,
    dt_next_box: dtNextBox,
    dt_till_max: dtTillMax,
    geo_name: w.geoName,
    warehouse_name: w.warehouseName,
    box_delivery_base: parseWbNumber(w.boxDeliveryBase),
    box_delivery_coef_expr: parseWbNumber(w.boxDeliveryCoefExpr),
    box_delivery_liter: parseWbNumber(w.boxDeliveryLiter),
    box_delivery_marketplace_base: parseWbNumber(w.boxDeliveryMarketplaceBase),
    box_delivery_marketplace_coef_expr: parseWbNumber(w.boxDeliveryMarketplaceCoefExpr),
    box_delivery_marketplace_liter: parseWbNumber(w.boxDeliveryMarketplaceLiter),
    box_storage_base: parseWbNumber(w.boxStorageBase),
    box_storage_coef_expr: parseWbNumber(w.boxStorageCoefExpr),
    box_storage_liter: parseWbNumber(w.boxStorageLiter)
  }));
}

/**
 * Upsert box tariffs for a given date.
 *
 * Hourly updates for the same date will overwrite existing rows for that date.
 *
 * @param {string} date - YYYY-MM-DD
 */
async function refreshBoxTariffsForDate(date) {
  const apiResponse = await fetchBoxTariffs(date);
  const rows = mapApiResponseToRows(apiResponse, date);

  if (!rows.length) {
    console.warn(`[tariffService] No box tariffs received for date ${date}`);
    return;
  }

  await knex.transaction(async (trx) => {
    const query = trx('box_tariffs')
      .insert(rows)
      .onConflict(['tariff_date', 'geo_name', 'warehouse_name'])
      .merge([
        'dt_next_box',
        'dt_till_max',
        'box_delivery_base',
        'box_delivery_coef_expr',
        'box_delivery_liter',
        'box_delivery_marketplace_base',
        'box_delivery_marketplace_coef_expr',
        'box_delivery_marketplace_liter',
        'box_storage_base',
        'box_storage_coef_expr',
        'box_storage_liter',
        'updated_at'
      ]);

    await query;
  });

  console.log(`[tariffService] Stored ${rows.length} box tariff rows for ${date}`);
}

/**
 * Refresh tariffs for today (server date).
 */
async function refreshBoxTariffsForToday() {
  const today = new Date().toISOString().slice(0, 10);
  await refreshBoxTariffsForDate(today);
}

/**
 * Get latest available tariffs sorted by ascending coefficient.
 *
 * Here we interpret "коэффициент" as box_delivery_marketplace_coef_expr.
 *
 * @returns {Promise<BoxTariffRow[]>}
 */
async function getLatestTariffsSortedByCoefficient() {
  const subquery = knex('box_tariffs').max('tariff_date as max_date').first();
  const { max_date } = await subquery;

  if (!max_date) {
    return [];
  }

  const rows = await knex('box_tariffs')
    .where('tariff_date', max_date)
    .orderBy('box_delivery_marketplace_coef_expr', 'asc');

  return rows;
}

module.exports = {
  refreshBoxTariffsForToday,
  refreshBoxTariffsForDate,
  getLatestTariffsSortedByCoefficient
};

