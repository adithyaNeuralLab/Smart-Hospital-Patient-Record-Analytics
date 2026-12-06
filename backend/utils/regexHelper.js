/**
 * Escapes all RegExp metacharacters to prevent ReDoS and syntax errors
 * when building search filters from user input.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a safe case-insensitive RegExp from untrusted user input,
 * bounded to a maximum length.
 *
 * @param {unknown} input
 * @param {number} maxLength
 * @returns {RegExp|null}
 */
function buildSearchRegex(input, maxLength = 64) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim().slice(0, maxLength);
  if (!trimmed) return null;
  return new RegExp(escapeRegex(trimmed), 'i');
}

module.exports = {
  escapeRegex,
  buildSearchRegex,
};
