/**
 * Safely escapes a value for RFC-4180 CSV output and prevents spreadsheet formula injection.
 */
function escapeCsvCell(value) {
  let str = value == null ? '' : String(value);
  // Neutralize CSV formula injection (Excel/Sheets)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Triggers a browser download of a CSV file from an array of objects and column definitions.
 * @param {string} filename
 * @param {Array<{ key: string, label: string, format?: (row: any) => any }>} columns
 * @param {Array<any>} rows
 */
export function exportToCsv(filename, columns, rows) {
  if (!Array.isArray(rows) || rows.length === 0) return false;

  const header = columns.map((col) => escapeCsvCell(col.label)).join(',');
  const lines = rows.map((row) =>
    columns
      .map((col) => {
        const val = typeof col.format === 'function' ? col.format(row) : row?.[col.key];
        return escapeCsvCell(val);
      })
      .join(',')
  );

  const csvContent = [header, ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export function exportToJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.json') ? filename : `${filename}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
