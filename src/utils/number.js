/**
 * Convert Wildberries numeric string (with spaces for thousands and comma as decimal)
 * into a JavaScript number.
 *
 * Examples:
 *  "11,2"   -> 11.2
 *  "1 039"  -> 1039
 *
 * @param {string} value
 * @returns {number}
 */
function parseWbNumber(value) {
  if (value === null || value === undefined) {
    return NaN;
  }
  const normalized = String(value).replace(/\s+/g, '').replace(',', '.');
  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? NaN : parsed;
}

module.exports = {
  parseWbNumber
};

