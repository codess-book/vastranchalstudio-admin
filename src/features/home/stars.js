/**
 * "dressed in *tradition* and *ease*." -> [{ text: 'dressed in ' }, { em: 'tradition' }, …]
 * Words between stars show gold and italic on the website.
 */
export function splitStars(text = '') {
  return text
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) => (/^\*[^*]+\*$/.test(part) ? { em: part.slice(1, -1) } : { text: part }));
}
