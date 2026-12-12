/**
 * The API names a refused field by its place in the request ("lines.0",
 * "sections.2.text"); some forms call it something shorter ("line1",
 * "2.text"). withFieldNames() renames it so the message lands under the
 * right box.
 *
 *   withFieldNames(apiClient.put(...), (f) => f.replace(/^sections\./, ''))
 */
export async function withFieldNames(request, rename) {
  try {
    return await request;
  } catch (err) {
    if (err?.field) err.field = rename(err.field);
    throw err;
  }
}

/** "lines.0" → "line1", "heading.1" → "line2": two-line headings. */
export const lineField = (prefix) => (field) =>
  field.replace(new RegExp(`^${prefix}\\.(\\d)$`), (_, i) => `line${Number(i) + 1}`);
