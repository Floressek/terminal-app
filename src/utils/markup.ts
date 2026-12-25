const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const CHARS = new Map(Object.entries(ENTITIES).map(([char, entity]) => [entity, char]));

export const escapeHtml = (value: string | number | true) =>
  String(value).replace(/[&<>"']/g, (char) => ENTITIES[char as keyof typeof ENTITIES]);

/** HTML that is safe to show. Build it with html`...`, which escapes every value put into it. */
export class Markup {
  readonly html: string;

  constructor(source: string) {
    this.html = source;
  }
}

export type Output = string | Markup;

export type Part = Output | number | boolean | null | undefined | readonly Part[];

function render(value: Part): string {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof Markup) return value.html;
  if (typeof value === 'object') return value.map(render).join('');
  return escapeHtml(value);
}

export function html(strings: TemplateStringsArray, ...values: Part[]) {
  return new Markup(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));
}

export const join = (items: readonly Part[], separator = '\n') =>
  new Markup(items.map(render).join(render(separator)));

export function toText(value: Output) {
  if (typeof value === 'string') return value;
  return value.html
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => CHARS.get(entity) ?? entity);
}

export const title = (text: string) => html`<h3>${text}</h3>\n`;

export const link = (url: string, text: string) =>
  html`<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/** A command the visitor can click instead of typing it. */
export const cmd = (line: string, text = line) =>
  html`<button type="button" data-cmd="${line}">${text}</button>`;

/** Two columns that still read well in a pipe. `stack` puts them under each other on a phone. */
export const rows = (items: readonly (readonly [Part, Part])[], { stack = false } = {}) =>
  html`<div class="rows${stack && ' rows-stack'}">${items.map(([left, right]) => html`<div>${left}</div><div>  ${right}</div>\n`)}</div>`;
