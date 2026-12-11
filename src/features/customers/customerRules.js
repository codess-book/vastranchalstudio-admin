/**
 * Who counts as what, in one place so the list, the profile and (later) the
 * backend agree.
 */
export const NEW_WITHIN_DAYS = 30;
export const QUIET_AFTER_DAYS = 90;

/**
 * The groups on the Customers page. Their names and help live in the wording
 * files (customers:tabs.<id>). money: only for people who may see sales (REPORTS).
 */
export const CUSTOMER_TABS = [
  { id: '' },
  { id: 'new' },
  { id: 'repeat' },
  // The amount is a store setting (Settings → Customers).
  { id: 'top', money: true },
  { id: 'quiet' },
];

/** Sort orders; names in customers:sorts.<id>. */
export const CUSTOMER_SORTS = [
  { id: 'recent' },
  { id: 'joined' },
  { id: 'orders' },
  { id: 'spent', money: true },
];

/** Why cash on delivery was turned off for someone. Stored as a code; words in customers:codReasons. */
export const COD_OFF_REASONS = ['refused', 'wrong_details', 'fake', 'other'];

/**
 * Turns a list into a CSV file the person can open in Excel or Google Sheets.
 * Cells that look like formulas are made plain text so a name like "=HYPERLINK(…)"
 * can't run when the file is opened.
 */
export function toCsv(rows) {
  const cell = (value) => {
    let text = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}`;
}
