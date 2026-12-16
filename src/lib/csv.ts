const SPREADSHEET_FORMULA_PREFIX = /^[\s\uFEFF]*[=+\-@]/;

/** Neutralize spreadsheet formulas and escape one CSV cell. */
export function escapeCsvCell(value: unknown): string {
  let text = value == null ? "" : String(value);

  // Spreadsheet applications may ignore leading whitespace before a formula.
  if (SPREADSHEET_FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

/** Build a semicolon-delimited CSV document safe to open in spreadsheets. */
export function serializeCsv(rows: readonly (readonly unknown[])[]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(";")).join("\r\n");
}
