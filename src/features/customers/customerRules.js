/**
 * Who counts as what, in one place so the list, the profile and (later) the
 * backend agree.
 */
export const NEW_WITHIN_DAYS = 30;
export const QUIET_AFTER_DAYS = 90;
/** Spent at least this much (after refunds) to be a top customer. Becomes a store setting in step 6. */
export const TOP_SPEND = 30_000;

/** money: only for people who may see sales figures (REPORTS). */
export const CUSTOMER_TABS = [
  { id: '', label: 'All' },
  { id: 'new', label: 'New', help: `Joined in the last ${NEW_WITHIN_DAYS} days` },
  { id: 'repeat', label: 'Repeat', help: 'Ordered 2 or more times' },
  {
    id: 'top',
    label: 'Top',
    help: `Spent ₹${TOP_SPEND.toLocaleString('en-IN')} or more`,
    money: true,
  },
  {
    id: 'quiet',
    label: 'Gone quiet',
    help: `Ordered before, but nothing in ${QUIET_AFTER_DAYS} days`,
  },
];

export const CUSTOMER_SORTS = [
  { id: 'recent', label: 'Latest order first' },
  { id: 'joined', label: 'Newest customers first' },
  { id: 'orders', label: 'Most orders' },
  { id: 'spent', label: 'Most spent', money: true },
];

/** Why cash on delivery was turned off for someone. */
export const COD_OFF_REASONS = [
  'Refused deliveries',
  'Gave a wrong address or phone',
  'Fake or prank orders',
  'Other',
];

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
