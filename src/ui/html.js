/**
 * Tiny auto-escaping HTML templates.
 *
 *   html`<b>${name}</b>`          → name is escaped
 *   html`<ul>${items.map(...)}</ul>` → arrays are joined; nested html`` stays as markup
 *
 * Everything interpolated is treated as text unless it is itself an html`` result,
 * so data from JSON can never inject markup.
 */
class SafeHtml {
  constructor(value) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

function serialize(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(serialize).join('');
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += serialize(value) + strings[i + 1];
  });
  return new SafeHtml(out);
}

/** Replace an element's content with a template result. */
export function renderInto(element, template) {
  element.innerHTML = serialize(template);
}
