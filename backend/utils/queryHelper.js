const mongoose = require('mongoose');

/**
 * Safely parses page and limit query parameters with bounded caps.
 */
function parsePagination(query, defaultLimit = 10, maxLimit = 100) {
  const rawPage = parseInt(query.page, 10);
  const rawLimit = parseInt(query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

/**
 * Picks only explicitly whitelisted fields from an untrusted input object
 * to prevent mass-assignment vulnerabilities.
 */
function pickAllowedFields(source, allowedFields) {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const key of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

/**
 * Checks whether a value is a valid MongoDB ObjectId string.
 */
function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

/**
 * Safely extracts a trimmed string filter value if it's a valid non-'All' string.
 */
function getStringFilter(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === 'All') return null;
  return trimmed;
}

module.exports = {
  parsePagination,
  pickAllowedFields,
  isValidObjectId,
  getStringFilter,
};
