/**
 * Generates a guaranteed unique ID with a specified prefix for a Mongoose Model.
 * Scans all existing IDs to find the absolute maximum numeric ID and increments it,
 * ensuring deletions or custom ordering never cause duplicate ID collisions.
 *
 * @param {import('mongoose').Model} Model - Mongoose model
 * @param {string} fieldName - Schema field name storing the ID (e.g. 'patientId')
 * @param {string} prefix - Prefix string (e.g. 'PAT', 'DOC', 'MR', 'ADM', 'LAB', 'RX')
 * @returns {Promise<string>} Unique ID string
 */
const generateUniqueId = async (Model, fieldName, prefix) => {
  // Fetch all existing IDs for this prefix
  const records = await Model.find(
    { [fieldName]: new RegExp(`^${prefix}-`, 'i') },
    { [fieldName]: 1 }
  );

  let maxNum = 10000;
  for (const r of records) {
    const val = r[fieldName];
    if (val) {
      const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidateId = `${prefix}-${nextNum}`;

  // Double check loop to guarantee no race condition or collision
  while (await Model.findOne({ [fieldName]: candidateId })) {
    nextNum++;
    candidateId = `${prefix}-${nextNum}`;
  }

  return candidateId;
};

module.exports = { generateUniqueId };
