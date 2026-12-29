/* Translate application copy only. Interpolated names, notes, IDs and form values are untouched. */
import { english } from './translations-en.js';
let current = 'mr';
export const language = () => current;
export const locale = () => (current === 'en' ? 'en-IN' : 'mr-IN');
export function setLanguage(value) {
  current = value === 'en' ? 'en' : 'mr';
  if (typeof document !== 'undefined') document.documentElement.lang = current;
}
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patterns = Object.keys(english).sort((a, b) => b.length - a.length);
const matcher = patterns.length ? new RegExp(patterns.map(escape).join('|'), 'g') : null;
export function tr(value) {
  const source = String(value ?? '');
  if (current !== 'en') return source;
  if (Object.hasOwn(english, source)) return english[source];
  return matcher ? source.replace(matcher, (match) => english[match]) : source;
}
export function html(parts, ...values) {
  return parts
    .map((part, index) => tr(part) + (index < values.length ? String(values[index] ?? '') : ''))
    .join('');
}
export function labels(values) {
  return Object.defineProperties(
    {},
    Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        { enumerable: true, get: () => tr(value) },
      ]),
    ),
  );
}
const starterNames = new Set([
  'सत्यनारायण पूजा',
  'सत्यनारायण महापूजा',
  'वास्तुशांती',
  'गृहप्रवेश',
  'विवाह',
  'उपनयन / मुंज',
  'मुंज',
  'अभिषेक',
  'श्राद्ध',
  'ग्रहशांती',
  'गणेश पूजा',
  'नामकरण',
  'लक्ष्मीपूजन',
]);
export const categoryLabel = (value) => (starterNames.has(value) ? tr(value) : value);
