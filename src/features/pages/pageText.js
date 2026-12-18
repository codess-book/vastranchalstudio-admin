/**
 * How page text is written and shown. The storefront uses the same rules
 * (this file moves to a shared place at backend integration).
 *
 * Fill-ins: {returnDays} and the like are replaced with the store's current
 * settings, so a policy never disagrees with how the store works.
 *
 * Layout, one block per blank-line-separated chunk:
 *   plain lines         a paragraph
 *   "- " lines          a bullet list
 *   "! " line           a highlighted note
 *   lines with " | "    a table; the first row is the heading
 */

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

/** Every fill-in: its name, what it means, and its value from settings. */
export const FILL_INS = [
  { key: 'returnDays', label: 'Return days', value: (s) => String(s.returns.returnDays) },
  { key: 'refundDays', label: 'Refund working days', value: (s) => s.returns.refundDays },
  {
    key: 'freeShippingMin',
    label: 'Free delivery from',
    value: (s) => rupees(s.shipping.freeShippingMin),
  },
  { key: 'shippingFee', label: 'Delivery charge', value: (s) => rupees(s.shipping.shippingFee) },
  { key: 'codLimit', label: 'Largest COD order', value: (s) => rupees(s.shipping.codLimit) },
  { key: 'codFee', label: 'Cash on delivery charge', value: (s) => rupees(s.shipping.codFee ?? 0) },
  {
    key: 'dispatchHours',
    label: 'Sent within (hours)',
    value: (s) => String(s.shipping.dispatchHours),
  },
  { key: 'deliveryDays', label: 'Delivery working days', value: (s) => s.shipping.deliveryDays },
  { key: 'businessName', label: 'Business name', value: (s) => s.legal.businessName },
];

const byKey = new Map(FILL_INS.map((f) => [f.key, f]));

/** Replaces {fill-ins} with the store's values; unknown ones stay as typed. */
export function fillIn(text, settings) {
  if (!settings) return text;
  return text.replace(/\{(\w+)\}/g, (match, key) => byKey.get(key)?.value(settings) ?? match);
}

/** Fill-ins that are misspelled, like {returnday}: shown as a warning. */
export function unknownFillIns(text) {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !byKey.has(k));
}

/** Text → blocks: { p } | { list } | { note } | { table: { head, rows } }. */
export function parseBody(text) {
  return text
    .split(/\n\s*\n/)
    .map((chunk) =>
      chunk
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .filter((lines) => lines.length)
    .flatMap((lines) => {
      if (lines.every((l) => l.startsWith('- '))) return [{ list: lines.map((l) => l.slice(2)) }];
      if (lines.length === 1 && lines[0].startsWith('! ')) return [{ note: lines[0].slice(2) }];
      if (lines.length > 1 && lines.every((l) => l.includes(' | '))) {
        const [head, ...rows] = lines.map((l) => l.split(' | ').map((c) => c.trim()));
        return [{ table: { head, rows } }];
      }
      return [{ p: lines.join(' ') }];
    });
}

/** How to lay out page text: shown under the text boxes. */
export const LAYOUT_HINT =
  'A blank line starts a new paragraph. Start lines with “- ” for bullets, or “! ” for a highlighted note. Rows with “ | ” between columns make a table.';
