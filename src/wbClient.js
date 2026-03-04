const axios = require('axios');
const { loadConfig } = require('./config');

/**
 * Fetch box tariffs for a given date from Wildberries API.
 *
 * @param {string} date - Date in YYYY-MM-DD format.
 * @returns {Promise<any>} Raw response JSON.
 */
async function fetchBoxTariffs(date) {
  const config = loadConfig();

  if (!config.wbApiToken) {
    throw new Error('WB_API_TOKEN is not set. Please provide a valid Wildberries API token.');
  }

  const url = `${config.wbApiBaseUrl}${config.wbBoxTariffsPath}`;

  const response = await axios.get(url, {
    params: { date },
    headers: {
      // Wildberries docs describe HeaderApiKey auth; in practice token
      // is usually passed as Bearer token. Adjust here if needed.
      Authorization: `Bearer ${config.wbApiToken}`
    },
    timeout: 15000
  });

  return response.data;
}

module.exports = {
  fetchBoxTariffs
};

