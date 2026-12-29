import {
  state,
  change,
  uid,
  today,
  category as makeCategory,
  safeUrl,
  validTime,
  validDate,
} from './data.js';
import {
  minutes,
  clock,
  formatDate,
  formatTime,
  rupees,
  statuses,
  sortBookings,
  warnings,
  normalizedPhone,
  blankBooking,
  materialText,
  calendarFile,
  share,
  recurringDates,
} from './domain.js';
import {
  $,
  $$,
  e,
  icon,
  action,
  field,
  select,
  checkbox,
  empty,
  panel,
  showDialog,
  formFooter,
  confirmDialog,
  toast,
} from './ui.js';
let refresh = () => {};
export function configureEditors(fn) {
  refresh = fn;
}
const number = (fd, key) => Number(fd.get(key) || 0);
const close = () => $('#editor').close();
const text = (fd, k) => String(fd.get(k) || '').trim();
function mapValue(fd, k = 'map') {
  const s = text(fd, k);
  if (s && !safeUrl(s)) throw Error('नकाशाची सुरक्षित https:// लिंक द्या.');
  return s;
}
export async function removeBooking(id) {
  const b = state.bookings.find((b) => b.id === id);
  if (!b) return;
  if (
    !(await confirmDialog(
      'कार्य कायमचे हटवायचे?',
      `${b.category} · ${formatDate(b.date)} · ${b.person}. कार्य ठेवायचे असल्यास स्थिती ‘रद्द’ करा. हटवलेली नोंद फक्त बॅकअपमधून परत मिळू शकते.`,
      'कायमचे हटवा',
      true,
    ))
  )
    return;
  await change((s) => {
    s.bookings = s.bookings.filter((b) => b.id !== id);
  });
  close();
  refresh();
  toast('कार्य हटवले.');
}
export async function cancelBooking(id) {
  if (
    !(await confirmDialog(
      'हे कार्य रद्द करायचे?',
      'यजमान आणि कार्याचा इतिहास जतन राहील. फक्त ही नोंद रद्द होईल.',
      'कार्य रद्द करा',
      true,
    ))
  )
    return;
  await change((s) => {
    s.bookings.find((b) => b.id === id).status = 'cancelled';
  });
  close();
  refresh();
  toast('कार्य रद्द केले.');
}
export function editBooking(
  id = null,
  { date = today(), duplicate = false, start = '', end = '' } = {},
) {
  const original = id ? state.bookings.find((b) => b.id === id) : null;
  const b = original ? structuredClone(original) : blankBooking(date);
  if (!original) {
    b.start = start;
    b.end = end;
  }
  if (duplicate) {
    b.id = uid();
    b.seriesId = '';
    b.status = 'tentative';
    b.paid = 0;
    b.travelExpense = 0;
    b.materialExpense = 0;
    b.assistantExpense = 0;
    b.materials = b.materials.map((m) => ({ ...m, id: uid(), done: false }));
  }
  const editing = !!original && !duplicate;
  const people = [...state.people.filter((p) => !p.archived)].sort((a, b) =>
    a.name.localeCompare(b.name, 'mr'),
  );
  showDialog(
    editing ? 'कार्याची माहिती बदला' : duplicate ? 'कार्याची प्रत तयार करा' : 'नवीन धार्मिक कार्य',
    `<form id="booking-form">
    <div class="form-intro"><span class="step-label">१</span><div><h3>कार्याचे मुख्य तपशील</h3><p>आवश्यक माहिती भरा. उरलेले नंतरही भरता येईल.</p></div></div>
    ${field('पूजा / कार्याचे नाव', 'category', b.category, { required: true, list: 'category-options', placeholder: 'उदा. सत्यनारायण पूजा' })}
    <datalist id="category-options">${state.categories
      .filter((c) => !c.archived || c.id === b.categoryId)
      .map((c) => `<option value="${e(c.name)}">${e(c.aliases)}</option>`)
      .join('')}</datalist>
    <small class="hint">यादीत नसलेले नाव लिहिल्यास नवीन पूजा प्रकार तयार होईल.</small>
    <div class="form-grid">${field('दिनांक', 'date', b.date, { type: 'date', required: true })}${select('कार्याची स्थिती', 'status', b.status, statuses)}</div>
    <div class="form-grid three">${field('सुरुवात', 'start', b.start, { type: 'time' })}${field('कालावधी (मिनिटे)', 'duration', b.start && b.end ? minutes(b.end) - minutes(b.start) : '', { type: 'number', min: 1, max: 1439, step: 1 })}${field('समाप्ती', 'end', b.end, { type: 'time' })}</div>
    <p class="hint">वेळ ठरली नसेल तर सुरुवात आणि समाप्ती रिकामी ठेवा. अशा दिवशी उपलब्धतेची खात्री करावी लागेल.</p>
    <div class="form-intro"><span class="step-label">२</span><div><h3>यजमान आणि ठिकाण</h3></div></div>
    ${select('नोंदवहीतील यजमान निवडा (ऐच्छिक)', 'personId', b.personId, { '': 'नवीन / स्वतः माहिती भरा', ...Object.fromEntries(people.map((p) => [p.id, `${p.name}${p.family ? ' · ' + p.family : ''}${p.phone ? ' · ' + p.phone : ' · फोन नाही'}`])) })}
    <div class="form-grid">${field('यजमानाचे नाव', 'person', b.person, { required: true, autocomplete: 'name' })}${field('मोबाइल नंबर', 'phone', b.phone, { type: 'tel', autocomplete: 'tel', placeholder: '१० अंकी मोबाइल नंबर' })}</div>
    ${field('ठिकाण / पत्ता', 'place', b.place, { placeholder: 'घर, परिसर, शहर' })}
    ${checkbox('नवीन यजमान नोंदवहीत जतन करा', 'savePerson', !b.personId)}
    <details class="disclosure" ${editing ? 'open' : ''}><summary>अधिक तपशील <span>दक्षिणा, साहित्य, सूचना</span></summary><div class="disclosure-body">
      <div class="form-grid">${field('पर्यायी संपर्क', 'alternatePhone', b.alternatePhone, { type: 'tel' })}${field('Google Maps लिंक', 'map', b.map, { type: 'url', placeholder: 'https://…' })}</div>
      <h3 class="form-section">दक्षिणा</h3><div class="form-grid">${field('अपेक्षित दक्षिणा ₹', 'amount', b.amount, { type: 'number' })}${field('प्राप्त / आगाऊ रक्कम ₹', 'paid', b.paid, { type: 'number' })}</div>
      <h3 class="form-section">या कार्याचा खर्च</h3><div class="form-grid three">${field('प्रवास ₹', 'travelExpense', b.travelExpense, { type: 'number' })}${field('साहित्य ₹', 'materialExpense', b.materialExpense, { type: 'number' })}${field('सहाय्यक ₹', 'assistantExpense', b.assistantExpense, { type: 'number' })}</div>
      ${select('साहित्याची जबाबदारी', 'responsibility', b.responsibility, { guruji: 'गुरुजी', yajman: 'यजमान', both: 'दोघेही' })}
      ${field('साहित्य (प्रत्येक ओळीत एक वस्तू)', 'materials', b.materials.map((m) => m.text).join('\n'), { area: true, rows: 5, max: 20000, hint: 'पूजा प्रकारातील यादी येथे बदलता येते. परंपरेनुसार तपासा.' })}
      ${field('सूचना / तयारी', 'notes', b.notes, { area: true })}
      <div class="form-grid">${field('प्रवासासाठी वेळ (मिनिटे)', 'buffer', b.buffer ?? '', { type: 'number', max: 360, step: 1, hint: `रिकामे ठेवल्यास नेहमीचे ${state.settings.buffer} मिनिटे.` })}${field('आठवणीची सूचना', 'reminder', b.reminder, { hint: 'कॅलेंडर फाईलमध्ये ३० मिनिटे आधीची आठवण. वितरण त्या अॅपवर अवलंबून.' })}</div>
    </div></details>
    ${formFooter(editing ? 'बदल जतन करा' : 'कार्य जतन करा')}
  </form>`,
    {
      wide: true,
      onOpen: (d) => {
        const f = d.querySelector('form'),
          els = f.elements;
        const duration = () => {
          if (validTime(els.start.value) && Number(els.duration.value) > 0) {
            const end = minutes(els.start.value) + Number(els.duration.value);
            els.end.value = end < 1440 ? clock(end) : '';
          }
        };
        els.start.onchange = duration;
        els.duration.oninput = duration;
        els.end.onchange = () => {
          if (els.start.value && els.end.value > els.start.value)
            els.duration.value = minutes(els.end.value) - minutes(els.start.value);
        };
        els.personId.onchange = () => {
          const p = state.people.find((p) => p.id === els.personId.value);
          if (!p) return;
          els.person.value = p.name;
          els.phone.value = p.phone;
          els.alternatePhone.value = p.alternatePhone;
          els.place.value = p.address;
          els.map.value = p.map;
          els.savePerson.checked = false;
        };
        els.category.onchange = () => {
          const c = state.categories.find((c) => c.name === els.category.value && !c.archived);
          if (!c) return;
          els.duration.value = c.duration;
          els.amount.value = c.amount;
          els.buffer.value = c.buffer ?? '';
          els.notes.value = c.notes;
          els.materials.value = c.materials.join('\n');
          duration();
        };
      },
      onSubmit: async (f, fd) => {
        const next = { ...b };
        for (const key of [
          'category',
          'date',
          'status',
          'start',
          'end',
          'person',
          'personId',
          'phone',
          'alternatePhone',
          'place',
          'notes',
          'reminder',
          'responsibility',
        ])
          next[key] = text(fd, key);
        next.map = mapValue(fd);
        for (const key of [
          'amount',
          'paid',
          'travelExpense',
          'materialExpense',
          'assistantExpense',
        ])
          next[key] = number(fd, key);
        next.buffer = text(fd, 'buffer') === '' ? null : number(fd, 'buffer');
        next.materials = text(fd, 'materials')
          .split('\n')
          .map((v) => v.trim())
          .filter(Boolean)
          .map((v) => {
            const old = b.materials.find((m) => m.text === v);
            return { id: uid(), text: v, done: old?.done || false };
          });
        if (!next.category || !next.person || !validDate(next.date))
          throw Error('पूजा, यजमान आणि दिनांक तपासा.');
        if (
          (next.start || next.end) &&
          (!validTime(next.start) || !validTime(next.end) || next.end <= next.start)
        )
          throw Error(
            'सुरुवात आणि नंतरची समाप्ती वेळ द्या. मध्यरात्रीनंतरचे कार्य दोन नोंदींमध्ये विभागा.',
          );
        let c = state.categories.find((c) => c.name === next.category);
        const newCategory = !c;
        if (!c) c = makeCategory(next.category);
        next.categoryId = c.id;
        let person = null;
        if (!next.personId && fd.has('savePerson')) {
          const same = state.people.filter(
            (p) =>
              !p.archived &&
              (p.name === next.person ||
                (next.phone && normalizedPhone(next.phone) === normalizedPhone(p.phone))),
          );
          if (
            same.length &&
            !(await confirmDialog(
              'सारखी यजमान नोंद आहे',
              'हे नाव किंवा नंबर नोंदवहीत आधीच आहे. वेगळी व्यक्ती असल्यास नवीन नोंद ठेवा. आधीचीच व्यक्ती असल्यास मागे जाऊन यजमान निवडा.',
              'वेगळी नोंद तयार करा',
            ))
          )
            return;
          person = {
            id: uid(),
            name: next.person,
            family: '',
            phone: next.phone,
            alternatePhone: next.alternatePhone,
            address: next.place,
            map: next.map,
            gotra: '',
            kuldaivat: '',
            notes: '',
            archived: false,
          };
          next.personId = person.id;
        }
        const warn = warnings(next).filter((v) => !v.startsWith('वेळ ठरलेली नाही'));
        if (
          warn.length &&
          !(await confirmDialog(
            'वेळ पुन्हा तपासा',
            warn.join('\n') + '\nतपासणी करूनही हे कार्य जतन करायचे आहे का?',
            'होय, तरीही जतन करा',
          ))
        )
          return;
        await change((s) => {
          if (newCategory) s.categories.push(c);
          if (person) s.people.push(person);
          const i = s.bookings.findIndex((v) => v.id === next.id);
          if (i >= 0) s.bookings[i] = next;
          else s.bookings.push(next);
        });
        close();
        refresh();
        toast('कार्य जतन झाले.');
      },
    },
  );
}
export function viewBooking(id) {
  const b = state.bookings.find((b) => b.id === id);
  if (!b) return;
  const phone = normalizedPhone(b.phone),
    whats = phone.length === 10 ? '91' + phone : phone;
  const map =
    safeUrl(b.map) ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.place)}`;
  const payment =
    b.amount === 0
      ? 'दक्षिणा नाही'
      : b.paid === 0
        ? 'अप्राप्त'
        : b.paid < b.amount
          ? 'अंशतः प्राप्त'
          : 'पूर्ण प्राप्त';
  showDialog(
    b.category,
    `<div class="booking-detail">
    <div class="detail-top"><span class="badge ${b.status}">${statuses[b.status]}</span><span class="muted">${e(formatDate(b.date))}</span></div>
    <h3 class="detail-person">${e(b.person)}</h3>
    <p class="detail-line">${icon('clock')}${e(formatTime(b.start))}${b.end ? ' – ' + e(formatTime(b.end)) : ''}</p>
    ${b.place ? `<p class="detail-line">${icon('pin')}${e(b.place)}</p>` : ''}
    ${b.phone ? `<p class="detail-line">${icon('phone')}<a href="tel:${e(b.phone.replace(/[^+\d]/g, ''))}">${e(b.phone)}</a></p>` : ''}
    ${b.alternatePhone ? `<p>पर्यायी: <a href="tel:${e(b.alternatePhone.replace(/[^+\d]/g, ''))}">${e(b.alternatePhone)}</a></p>` : ''}
    <div class="actions wrap">${phone ? `<a class="btn secondary" href="tel:${e(b.phone.replace(/[^+\d]/g, ''))}">${icon('phone')}फोन करा</a><a class="btn secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/${whats}?text=${encodeURIComponent(`नमस्कार ${b.person}, ${formatDate(b.date)} रोजी ${b.category} ${b.start ? formatTime(b.start) : '(वेळ ठरायची आहे)'}. कृपया तपशील कळवा.`)}">WhatsApp</a>` : ''}${b.place || b.map ? `<a class="btn secondary" href="${e(map)}" target="_blank" rel="noopener noreferrer">${icon('pin')}नकाशा</a>` : ''}${action('कॅलेंडरमध्ये जोडा', 'ics', { id: b.id, icon: 'calendar' })}</div>
    <div class="detail-money"><div><span>अपेक्षित</span><strong>${rupees(b.amount)}</strong></div><div><span>प्राप्त</span><strong>${rupees(b.paid)}</strong></div><div><span>बाकी</span><strong>${rupees(Math.max(0, b.amount - b.paid))}</strong></div></div>
    <p class="hint">${payment}${b.paid > b.amount ? ' · अपेक्षेपेक्षा अधिक प्राप्त रक्कम वेगळी तपासा.' : ''} · खर्च: प्रवास ${rupees(b.travelExpense)}, साहित्य ${rupees(b.materialExpense)}, सहाय्यक ${rupees(b.assistantExpense)}</p>
    ${b.notes ? `<section class="note-block"><h3>सूचना</h3><p class="preline">${e(b.notes)}</p></section>` : ''}
    ${b.reminder ? `<p class="hint">आठवण: ${e(b.reminder)}. .ics फाईल आपल्या कॅलेंडरमध्ये उघडा.</p>` : ''}
    <div class="panel-heading"><h3>साहित्याची यादी</h3><span class="muted">${b.materials.filter((m) => m.done).length} / ${b.materials.length} पूर्ण</span></div>
    ${b.materials.length ? `<div class="checklist">${b.materials.map((m) => `<label class="check material-item"><input type="checkbox" data-material="${e(m.id)}" ${m.done ? 'checked' : ''}><span>${e(m.text)}</span></label>`).join('')}</div><div class="actions wrap">${action('यादी पाठवा', 'share-material', { id: b.id, icon: 'share' })}${action('प्रिंट / PDF', 'print-material', { id: b.id, icon: 'print' })}</div>` : '<p class="muted">या कार्यात साहित्याची यादी नाही. ‘बदला’ मधून जोडा.</p>'}
    <p class="hint">साहित्य: ${{ guruji: 'गुरुजी', yajman: 'यजमान', both: 'दोघेही' }[b.responsibility]}. ही यादी परंपरेनुसार संपादित करावी.</p>
    <div class="form-footer wrap">${action('बदला', 'edit-booking', { id: b.id, class: 'btn primary', icon: 'edit' })}${action('प्रत तयार करा', 'duplicate-booking', { id: b.id })}${action('नियमित कार्य करा', 'make-series', { id: b.id, icon: 'repeat' })}${b.status !== 'cancelled' ? action('रद्द करा', 'cancel-booking', { id: b.id }) : ''}${action('हटवा', 'delete-booking', { id: b.id, class: 'btn text-danger' })}</div>
  </div>`,
    {
      wide: true,
      onOpen: (d) => {
        d.querySelectorAll('[data-material]').forEach(
          (input) =>
            (input.onchange = async () => {
              input.disabled = true;
              try {
                await change((s) => {
                  s.bookings
                    .find((x) => x.id === id)
                    .materials.find((m) => m.id === input.dataset.material).done = input.checked;
                });
                refresh();
              } catch (err) {
                input.checked = !input.checked;
                toast(err.message, true);
              } finally {
                input.disabled = false;
              }
            }),
        );
      },
    },
  );
}
export function printMaterials(id) {
  const b = state.bookings.find((b) => b.id === id);
  if (!b) return;
  $('#print-content').innerHTML = `<h1>पुरोहित मित्र</h1><pre>${e(materialText(b))}</pre>`;
  window.print();
}
export function editPerson(id = null) {
  const old = state.people.find((p) => p.id === id);
  const p = old || {
    id: uid(),
    name: '',
    family: '',
    phone: '',
    alternatePhone: '',
    address: '',
    map: '',
    gotra: '',
    kuldaivat: '',
    notes: '',
    archived: false,
  };
  showDialog(
    old ? 'यजमानाची माहिती बदला' : 'नवीन यजमान',
    `<form>
    <div class="form-grid">${field('यजमानाचे नाव', 'name', p.name, { required: true })}${field('कुटुंबाचे नाव', 'family', p.family)}</div>
    <div class="form-grid">${field('मोबाइल नंबर', 'phone', p.phone, { type: 'tel' })}${field('पर्यायी नंबर', 'alternatePhone', p.alternatePhone, { type: 'tel' })}</div>
    ${field('पत्ता', 'address', p.address, { area: true })}${field('Google Maps लिंक', 'map', p.map, { type: 'url' })}
    <details class="disclosure"><summary>वैयक्तिक तपशील <span>ऐच्छिक</span></summary><div class="disclosure-body"><div class="form-grid">${field('गोत्र', 'gotra', p.gotra)}${field('कुलदैवत', 'kuldaivat', p.kuldaivat)}</div>${field('सूचना', 'notes', p.notes, { area: true })}</div></details>
    <p class="hint">नाव किंवा फोन सारखा असल्यास सूचना मिळेल. जुन्या कार्यातील पत्ता आणि संपर्क बदलणार नाही.</p>${formFooter()}
  </form>`,
    {
      wide: true,
      onSubmit: async (f, fd) => {
        const next = { ...p };
        for (const k of [
          'name',
          'family',
          'phone',
          'alternatePhone',
          'address',
          'gotra',
          'kuldaivat',
          'notes',
        ])
          next[k] = text(fd, k);
        next.map = mapValue(fd);
        if (!next.name) throw Error('यजमानाचे नाव द्या.');
        const dupe = state.people.some(
          (x) =>
            x.id !== p.id &&
            !x.archived &&
            (x.name === next.name ||
              (next.phone && normalizedPhone(next.phone) === normalizedPhone(x.phone))),
        );
        if (
          dupe &&
          !(await confirmDialog(
            'सारखे नाव किंवा नंबर आहे',
            'ही वेगळी व्यक्ती असल्याची खात्री करून नोंद जतन करा.',
            'स्वतंत्र नोंद जतन करा',
          ))
        )
          return;
        await change((s) => {
          const i = s.people.findIndex((v) => v.id === p.id);
          if (i < 0) s.people.push(next);
          else s.people[i] = next;
        });
        close();
        refresh();
        toast('यजमानाची माहिती जतन झाली.');
      },
    },
  );
}
export function viewPerson(id) {
  const p = state.people.find((p) => p.id === id);
  if (!p) return;
  const bs = sortBookings(state.bookings.filter((b) => b.personId === id)),
    upcoming = bs.filter((b) => b.date >= today() && b.status !== 'cancelled'),
    history = bs.filter((b) => b.date < today() || b.status === 'cancelled').reverse();
  showDialog(
    p.name,
    `<p>${e([p.family, p.phone, p.address].filter(Boolean).join(' · '))}</p>${p.gotra ? `<p>गोत्र: ${e(p.gotra)}</p>` : ''}${p.kuldaivat ? `<p>कुलदैवत: ${e(p.kuldaivat)}</p>` : ''}${p.notes ? `<p class="preline">${e(p.notes)}</p>` : ''}
    <div class="actions wrap">${action('माहिती बदला', 'edit-person', { id })}${!p.archived ? action('नवीन कार्य', 'add-for-person', { id, icon: 'plus' }) : ''}${action(p.archived ? 'पुन्हा सक्रिय करा' : 'संग्रहित करा', 'archive-person', { id })}</div>
    <h3 class="form-section">पुढील कार्ये (${upcoming.length})</h3>${personBookings(upcoming)}
    <h3 class="form-section">कार्य इतिहास (${history.length})</h3>${personBookings(history)}
    <p class="hint">संग्रहित केल्यावरही कार्याचा इतिहास आणि त्या वेळचे संपर्क तपशील जतन राहतात.</p>`,
    { wide: true },
  );
}
const personBookings = (bs) =>
  bs.length
    ? `<div class="compact-list">${bs.map((b) => `<button class="list-row" data-action="view-booking" data-id="${e(b.id)}"><span><strong>${e(b.category)}</strong><small>${e(formatDate(b.date))} · ${e(formatTime(b.start))}</small></span><span class="badge ${b.status}">${statuses[b.status]}</span>${icon('chevron')}</button>`).join('')}</div>`
    : '<p class="muted">नोंदी नाहीत.</p>';
export async function archivePerson(id) {
  const p = state.people.find((p) => p.id === id);
  if (!p) return;
  if (
    !p.archived &&
    !(await confirmDialog(
      'यजमान संग्रहित करायचा?',
      'जुन्या कार्यांचा इतिहास जतन राहील. यजमान पुन्हा सक्रिय करता येईल.',
      'संग्रहित करा',
    ))
  )
    return;
  await change((s) => {
    s.people.find((p) => p.id === id).archived = !p.archived;
  });
  close();
  refresh();
  toast('यजमान नोंद अद्ययावत झाली.');
}
export function addForPerson(id) {
  editBooking();
  const p = state.people.find((p) => p.id === id),
    f = $('#booking-form');
  if (p && f) {
    f.elements.personId.value = id;
    f.elements.personId.dispatchEvent(new Event('change'));
  }
}
export function editCategory(id = null) {
  const c = state.categories.find((c) => c.id === id) || makeCategory('');
  showDialog(
    id ? 'पूजा प्रकार बदला' : 'नवीन पूजा प्रकार',
    `<form>
    ${field('पूजेचे नाव', 'name', c.name, { required: true })}${field('शोधासाठी इंग्रजी नावे', 'aliases', c.aliases, { hint: 'उदा. satyanarayan satyanarayana. पूर्ण लिप्यंतरण उपलब्ध नाही.' })}
    <div class="form-grid">${field('नेहमीचा कालावधी (मिनिटे)', 'duration', c.duration, { type: 'number', min: 1, max: 1440, step: 1, required: true })}${field('अपेक्षित दक्षिणा ₹', 'amount', c.amount, { type: 'number' })}</div>
    ${field('प्रवासासाठी मिनिटे', 'buffer', c.buffer ?? '', { type: 'number', max: 360, step: 1, hint: 'रिकामे ठेवल्यास सेटिंग्जमधील वेळ वापरली जाईल.' })}
    ${field('तयारीच्या सूचना', 'notes', c.notes, { area: true })}${field('साहित्य (प्रत्येक ओळीत एक वस्तू)', 'materials', c.materials.join('\n'), { area: true, rows: 6, max: 20000, hint: 'परंपरा व कार्यानुसार स्वतःची यादी तयार करा. प्रत्येक कार्याची प्रत स्वतंत्र बदलता येते.' })}${formFooter()}
  </form>`,
    {
      wide: true,
      onSubmit: async (f, fd) => {
        const next = {
          ...c,
          name: text(fd, 'name'),
          aliases: text(fd, 'aliases'),
          duration: number(fd, 'duration'),
          amount: number(fd, 'amount'),
          buffer: text(fd, 'buffer') === '' ? null : number(fd, 'buffer'),
          notes: text(fd, 'notes'),
          materials: text(fd, 'materials')
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean),
        };
        if (!next.name) throw Error('पूजेचे नाव द्या.');
        if (state.categories.some((v) => v.id !== c.id && v.name === next.name))
          throw Error('या नावाचा पूजा प्रकार आधीच आहे.');
        await change((s) => {
          const i = s.categories.findIndex((v) => v.id === c.id);
          if (i < 0) s.categories.push(next);
          else s.categories[i] = next;
        });
        close();
        refresh();
        toast('पूजा प्रकार जतन झाला.');
      },
    },
  );
}
export async function archiveCategory(id) {
  const c = state.categories.find((c) => c.id === id);
  if (!c) return;
  if (
    !c.archived &&
    !(await confirmDialog(
      'पूजा प्रकार संग्रहित करायचा?',
      'जुन्या कार्याचे नाव व साहित्य बदलणार नाही. हा प्रकार पुन्हा सक्रिय करता येईल.',
      'संग्रहित करा',
    ))
  )
    return;
  await change((s) => {
    s.categories.find((c) => c.id === id).archived = !c.archived;
  });
  refresh();
}
export function addBlock(date) {
  showDialog(
    'वैयक्तिक वेळ राखून ठेवा',
    `<form>${field('दिनांक', 'date', date, { type: 'date', required: true })}<div class="form-grid">${field('सुरुवात', 'start', '12:00', { type: 'time', required: true })}${field('समाप्ती', 'end', '13:00', { type: 'time', required: true })}</div>${field('कारण (ऐच्छिक)', 'reason', '', { placeholder: 'उदा. विश्रांती, कौटुंबिक वेळ' })}<p class="hint">कारण किंवा कार्याचे तपशील उपलब्ध वेळेच्या संदेशात पाठवले जाणार नाहीत.</p>${formFooter('वेळ राखून ठेवा')}</form>`,
    {
      onSubmit: async (f, fd) => {
        const block = {
          id: uid(),
          date: text(fd, 'date'),
          start: text(fd, 'start'),
          end: text(fd, 'end'),
          reason: text(fd, 'reason'),
        };
        if (block.end <= block.start) throw Error('समाप्ती सुरुवातीनंतर असावी.');
        const overlap = state.bookings.some(
          (b) =>
            b.date === block.date &&
            b.status !== 'cancelled' &&
            b.start &&
            block.start < b.end &&
            block.end > b.start,
        );
        if (
          overlap &&
          !(await confirmDialog(
            'या वेळेत कार्य आहे',
            'वैयक्तिक वेळ आणि कार्य एकमेकांवर येतात. तरीही वेळ राखायची?',
            'वेळ राखा',
          ))
        )
          return;
        await change((s) => {
          s.blocks.push(block);
        });
        close();
        refresh();
        toast('वैयक्तिक वेळ राखून ठेवली.');
      },
    },
  );
}
export function makeSeries(id) {
  const b = state.bookings.find((b) => b.id === id);
  if (!b) return;
  showDialog(
    'नियमित कार्य तयार करा',
    `<form><p><strong>${e(b.category)}</strong> · ${e(b.person)}</p><p class="hint">या नोंदीची प्रत तयार होईल. नवीन कार्ये ‘तात्पुरते’, प्राप्त रक्कम आणि खर्च शून्य ठेवले जातील.</p>
    ${field('पहिल्या नवीन कार्याचा दिनांक', 'start', today(), { type: 'date', required: true })}<div class="form-grid">${select('पुनरावृत्ती', 'mode', 'weekly', { daily: 'दररोज', weekly: 'दर आठवड्याला', monthly: 'दर महिन्याला', yearly: 'दर वर्षी' })}${field('नवीन कार्यांची संख्या', 'count', 12, { type: 'number', min: 1, max: 366, step: 1, required: true })}</div>
    <div class="note-block"><h3>तारखांची पूर्वझलक</h3><div id="recurrence-preview" class="date-preview"></div></div><p class="hint">या ग्रेगोरियन तारखा आहेत. महिन्यात ती तारीख नसल्यास महिन्याचा शेवटचा दिवस वापरला जातो. हिंदू तिथीनुसार पुनरावृत्ती उपलब्ध नाही.</p>${formFooter('मालिका तयार करा')}</form>`,
    {
      wide: true,
      onOpen: (d) => {
        const f = d.querySelector('form');
        const preview = () => {
          try {
            const dates = recurringDates(
              f.elements.start.value,
              f.elements.mode.value,
              Number(f.elements.count.value),
            );
            $('#recurrence-preview').innerHTML = dates
              .map((d) => `<span>${e(formatDate(d))}</span>`)
              .join('');
          } catch {
            $('#recurrence-preview').textContent = 'वैध दिनांक आणि १ ते ३६६ संख्या द्या.';
          }
        };
        f.oninput = preview;
        preview();
      },
      onSubmit: async (f, fd) => {
        const dates = recurringDates(text(fd, 'start'), text(fd, 'mode'), number(fd, 'count'));
        const seriesId = uid();
        const entries = dates.map((date) => ({
          ...structuredClone(b),
          id: uid(),
          date,
          seriesId,
          status: 'tentative',
          paid: 0,
          travelExpense: 0,
          materialExpense: 0,
          assistantExpense: 0,
          materials: b.materials.map((m) => ({ ...m, id: uid(), done: false })),
        }));
        const conflicts = entries.filter((x) => warnings(x).length > 0).length;
        const duplicates = entries.filter((x) =>
          state.bookings.some(
            (v) =>
              v.date === x.date &&
              v.category === x.category &&
              v.person === x.person &&
              v.start === x.start &&
              v.status !== 'cancelled',
          ),
        ).length;
        if (
          (conflicts || duplicates) &&
          !(await confirmDialog(
            'मालिकेतील तारखा तपासा',
            `${conflicts} कार्यांसाठी वेळेची सूचना आहे. ${duplicates} तारखांवर सारखी नोंद आधीच आहे. सर्व तारखा पूर्वझलकमध्ये तपासल्या आहेत का?`,
            'तरीही मालिका तयार करा',
          ))
        )
          return;
        await change((s) => {
          s.series.push({
            id: seriesId,
            name: b.category + ' · ' + b.person,
            start: dates[0],
            mode: text(fd, 'mode'),
            count: dates.length,
          });
          s.bookings.push(...entries);
        });
        close();
        refresh();
        toast(`${entries.length} तात्पुरती कार्ये तयार झाली.`);
      },
    },
  );
}
export async function cancelSeries(id) {
  const future = state.bookings.filter(
    (b) =>
      b.seriesId === id &&
      b.date >= today() &&
      b.status !== 'completed' &&
      b.status !== 'cancelled',
  );
  if (!future.length) {
    toast('रद्द करण्यासाठी पुढील कार्ये नाहीत.');
    return;
  }
  if (
    !(await confirmDialog(
      'मालिकेतील पुढील कार्ये रद्द करायची?',
      `${future.length} कार्ये रद्द होतील. मागील आणि पूर्ण झालेल्या नोंदी बदलणार नाहीत. एकच कार्य बदलण्यासाठी त्या कार्यावर जा.`,
      'पुढील कार्ये रद्द करा',
      true,
    ))
  )
    return;
  const ids = new Set(future.map((b) => b.id));
  await change((s) => {
    for (const b of s.bookings) if (ids.has(b.id)) b.status = 'cancelled';
  });
  refresh();
  toast('मालिकेतील पुढील कार्ये रद्द झाली.');
}
export function editExpense() {
  showDialog(
    'नवीन खर्च',
    `<form>${field('दिनांक', 'date', today(), { type: 'date', required: true })}${field('खर्चाचे नाव', 'name', '', { required: true })}${select('खर्चाचा प्रकार', 'category', 'other', { travel: 'प्रवास', materials: 'साहित्य', assistant: 'सहाय्यक', other: 'इतर' })}${field('रक्कम ₹', 'amount', '', { type: 'number', required: true })}<p class="hint">कार्यामध्ये नोंदवलेला खर्च येथे पुन्हा भरू नका.</p>${formFooter()}</form>`,
    {
      onSubmit: async (f, fd) => {
        const expense = {
          id: uid(),
          date: text(fd, 'date'),
          name: text(fd, 'name'),
          category: text(fd, 'category'),
          amount: number(fd, 'amount'),
        };
        if (!expense.name) throw Error('खर्चाचे नाव द्या.');
        await change((s) => {
          s.expenses.push(expense);
        });
        close();
        refresh();
        toast('खर्च जतन झाला.');
      },
    },
  );
}
