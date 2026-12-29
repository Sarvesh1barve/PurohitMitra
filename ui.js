import { tr, html, locale, language, setLanguage, labels, categoryLabel } from './i18n.js';
export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
export const e = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const paths = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  calendar:
    'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Zm2 10h2m3 0h2m3 0h1M7 17h2m3 0h2',
  plus: 'M12 5v14M5 12h14',
  people:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  search: 'm21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  chevron: 'm9 5 7 7-7 7',
  clock: 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  phone:
    'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3.2a2 2 0 0 1-.6 1.7L7.7 9.9a16 16 0 0 0 6.4 6.4l1.3-1.3a2 2 0 0 1 1.7-.6l3.2.5a2 2 0 0 1 1.7 2Z',
  check: 'm5 12 4 4L19 6',
  shield: 'M12 3 3 7v5c0 6 9 10 9 10s9-4 9-10V7Zm-5 9 3 3 7-7',
  backup: 'M7 18H5a4 4 0 0 1-.5-8A7 7 0 0 1 18 8a5 5 0 0 1 1 10h-2m-5 3V11m-4 4 4-4 4 4',
  download: 'M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4',
  settings:
    'm12 3 2 3h4l1 4 3 2-3 2-1 4h-4l-2 3-2-3H6l-1-4-3-2 3-2 1-4h4Zm3 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  money: 'M3 5h18v14H3Zm5 7h.01M16 12h.01m-2 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h.01M3 12h.01M3 18h.01',
  repeat: 'm17 2 4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3',
  book: 'M4 3h6a3 3 0 0 1 3 3v15a3 3 0 0 0-3-3H4Zm9 3a3 3 0 0 1 3-3h5v15h-5a3 3 0 0 0-3 3',
  help: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m.1 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  close: 'm6 6 12 12M6 18 18 6',
  share:
    'M18 8a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0 14a3 3 0 1 0-3-3 3 3 0 0 0 3 3ZM6 15a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm3-4.5 6-4m-6 7 6 4',
  sun: 'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  edit: 'm16 3 5 5-12 12-6 1 1-6Zm-2 2 5 5',
  lock: 'M5 10h14v11H5Zm3 0V6a4 4 0 0 1 8 0v4m-4 5v2',
  print: 'M6 9V3h12v6M6 18H3v-8h18v8h-3M6 14h12v8H6Zm11-2h.01',
  leaf: 'M20 3C5 2 2 10 6 16s15 3 14-13ZM5 21 16 8',
  wifi: 'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-10 4a5 5 0 0 1 6 0m-3 4h.01',
};
export const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.book}"/></svg>`;
export const action = (label, name, options = {}) =>
  `<button type="button" class="${options.class || 'btn secondary'}" data-action="${name}"${options.id ? ` data-id="${e(options.id)}"` : ''}${options.label ? ` aria-label="${e(tr(options.label))}"` : ''}>${options.icon ? icon(options.icon) : ''}${e(tr(label))}</button>`;
export const field = (label, name, value = '', options = {}) =>
  `<label class="field ${options.class || ''}"><span>${e(tr(label))}${options.required ? ' <span class="required">*</span>' : ''}</span>${options.area ? `<textarea name="${e(name)}" rows="${options.rows || 3}" maxlength="${options.max || 2000}" ${options.required ? 'required' : ''}>${e(value)}</textarea>` : `<input name="${e(name)}" type="${options.type || 'text'}" value="${e(value)}" ${options.required ? 'required' : ''} ${options.type === 'number' ? `min="${options.min ?? 0}" max="${options.max ?? 1000000000}" step="${options.step || 'any'}"` : ''} ${options.type === 'text' || !options.type ? `maxlength="${options.max || 2000}"` : ''} ${options.placeholder ? `placeholder="${e(options.placeholder)}"` : ''} ${options.list ? `list="${e(options.list)}"` : ''} ${options.autocomplete ? `autocomplete="${options.autocomplete}"` : ''} ${options.type === 'date' ? 'min="1900-01-01" max="2200-12-31"' : ''}>`}${options.hint ? `<small>${e(options.hint)}</small>` : ''}</label>`;
export const select = (label, name, value, options) =>
  `<label class="field"><span>${e(tr(label))}</span><select name="${name}">${Object.entries(options)
    .map(
      ([k, v]) =>
        `<option value="${e(k)}" ${String(value) === k ? 'selected' : ''}>${e(v)}</option>`,
    )
    .join('')}</select></label>`;
export const checkbox = (label, name, checked = false) =>
  `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}><span>${e(tr(label))}</span></label>`;
export const empty = (title, description, button = '') =>
  `<div class="empty"><div class="empty-symbol">${icon('leaf')}</div><h3>${e(title)}</h3><p>${e(tr(description))}</p>${button}</div>`;
export const heading = (title, sub = '', buttons = '') =>
  html`<div class="page-heading">
    <div>
      <div class="eyebrow">पुरोहित मित्र <span>/</span> आपली दैनंदिनी</div>
      <h1 tabindex="-1" id="page-title">${e(title)}</h1>
      ${sub ? `<p>${e(tr(sub))}</p>` : ''}
    </div>
    ${buttons ? `<div class="actions">${buttons}</div>` : ''}
  </div>`;
export const panel = (title, body, extra = '') =>
  `<section class="panel"><div class="panel-heading"><h2>${title}</h2>${extra}</div>${body}</section>`;
let toastTimer;
export function toast(message, error = false) {
  const n = $('#toast');
  n.textContent = message;
  n.className = `toast visible ${error ? 'error' : ''}`;
  n.setAttribute('role', error ? 'alert' : 'status');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => n.classList.remove('visible'), error ? 10000 : 5000);
}
export function errorText(err) {
  if (err?.name === 'QuotaExceededError')
    return tr('या साधनातील जागा अपुरी आहे. आधी बॅकअप घ्या आणि जागा मोकळी करा.');
  if (err?.name === 'AbortError' || err?.name === 'TimeoutError')
    return tr('विनंती पूर्ण झाली नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.');
  return err?.message || tr('प्रक्रिया पूर्ण झाली नाही. पुन्हा प्रयत्न करा.');
}
export function showDialog(title, body, { wide = false, onSubmit = null, onOpen = null } = {}) {
  const d = $('#editor');
  d.className = wide ? 'wide' : '';
  d.innerHTML = html`<div class="dialog-heading">
      <h2 id="dialog-title">${e(title)}</h2>
      <button type="button" class="icon-btn" data-action="close-dialog" aria-label="बंद करा">
        ${icon('close')}
      </button>
    </div>
    <div class="dialog-body">${body}</div>`;
  d.onclose = () => {
    if (!d.open) d.innerHTML = '';
  };
  const form = d.querySelector('form');
  if (form && onSubmit)
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      const submit = ev.submitter;
      submit?.setAttribute('disabled', '');
      const errors = form.querySelector('.form-error');
      if (errors) errors.textContent = '';
      try {
        await onSubmit(form, new FormData(form));
      } catch (err) {
        if (errors) errors.textContent = errorText(err);
        else toast(errorText(err), true);
      } finally {
        submit?.removeAttribute('disabled');
      }
    };
  if (!d.open) d.showModal();
  else d.querySelector('input:not([type="hidden"]),button,select')?.focus();
  onOpen?.(d);
}
export const formFooter = (label = tr('जतन करा')) =>
  `<p class="form-error" role="alert"></p><div class="form-footer">${action(tr('बंद करा'), 'close-dialog', { class: 'btn secondary' })}<button class="btn primary" type="submit">${icon('check')}${e(tr(label))}</button></div>`;
export function confirmDialog(title, text, label = tr('होय, पुढे जा'), danger = false) {
  return new Promise((resolve) => {
    const d = $('#confirmation');
    d.innerHTML = html`<div class="dialog-heading"><h2 id="confirm-title">${e(title)}</h2></div>
      <div class="dialog-body">
        <p class="confirm-text">${e(text)}</p>
        <div class="actions end">
          <button class="btn secondary" id="confirm-no">नको</button
          ><button class="btn ${danger ? 'danger' : 'primary'}" id="confirm-yes">
            ${e(tr(label))}
          </button>
        </div>
      </div>`;
    d.oncancel = (ev) => {
      ev.preventDefault();
      d.close();
      resolve(false);
    };
    $('#confirm-no').onclick = () => {
      d.close();
      resolve(false);
    };
    $('#confirm-yes').onclick = () => {
      d.close();
      resolve(true);
    };
    d.showModal();
    $('#confirm-no').focus();
  });
}
export const temple = `<svg class="temple-art" viewBox="0 0 360 230" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.2"><circle cx="192" cy="95" r="75" opacity=".35"/><circle cx="192" cy="95" r="88" opacity=".16"/><path d="M34 210h302M49 202h272M65 195h240M116 195V98h127v97M130 195v-83h99v83M161 195v-47c0-27 37-27 37 0v47M122 99l58-60 58 60Zm13-14h90m-78-13h65m-54-12h43m-32-12h20M179 39V18m0 0 24 7-24 8M88 195v-55h28m-28 0-14-13 14-13 15 13-15 13M244 140h28v55m0-55-14-13 14-13 15 13-15 13M139 124h12v26h-12Zm71 0h12v26h-12ZM30 184c15-15 15-30 15-45 19 11 23 28 16 45m240 0c-10-19-6-36 7-50 7 18 10 34 3 50M8 210h338"/><path d="M104 43h9m-4-4v8M279 61h9m-4-4v8M59 88h6m-3-3v6M247 21h6m-3-3v6" opacity=".6"/></g></svg>`;
