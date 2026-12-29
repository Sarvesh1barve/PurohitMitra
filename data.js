import { tr, html, locale, language, setLanguage, labels, categoryLabel } from './i18n.js';
/* Versioned local storage. The original V2 `state` record is never changed. */
export const VERSION = 3;
export const uid = () => crypto.randomUUID();
export const today = () => dateKey(new Date());
export function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const parseDate = (d) => new Date(`${d}T12:00:00`);
export const validDate = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  d.slice(0, 4) >= '1900' &&
  d.slice(0, 4) <= '2200' &&
  dateKey(parseDate(d)) === d;
export const validTime = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const starters = [
  ['सत्यनारायण पूजा', 'satyanarayan satyanarayana', 120],
  ['वास्तुशांती', 'vastushanti vastu', 180],
  ['गृहप्रवेश', 'grihapravesh housewarming', 120],
  ['विवाह', 'vivah wedding marriage', 240],
  ['उपनयन / मुंज', 'munj upanayan', 180],
  ['अभिषेक', 'abhishek rudra', 60],
  ['श्राद्ध', 'shraddha shradh', 90],
  ['ग्रहशांती', 'grahshanti navagraha', 120],
  ['गणेश पूजा', 'ganesh ganapati', 60],
  ['नामकरण', 'namkaran naming', 60],
  ['लक्ष्मीपूजन', 'lakshmi laxmi', 60],
];
export function category(name, aliases = '', duration = 60) {
  return {
    id: uid(),
    name,
    aliases,
    duration,
    amount: 0,
    buffer: null,
    notes: '',
    materials: [],
    archived: false,
  };
}
export function emptyState() {
  return {
    version: VERSION,
    revision: 0,
    bookings: [],
    people: [],
    categories: starters.map((x) => category(...x)),
    blocks: [],
    expenses: [],
    series: [],
    panchNotes: [],
    settings: {
      name: '',
      city: '',
      workStart: '06:00',
      workEnd: '21:00',
      buffer: 30,
      hideMoney: false,
      setupDone: false,
      driveClient: '',
      driveSchedule: 'manual',
      language: 'mr',
    },
    lastExport: null,
    lastDrive: null,
    driveSeen: [],
    updatedAt: new Date().toISOString(),
  };
}
const fail = () => {
  throw Error(tr('बॅकअपमधील माहिती अपूर्ण किंवा अवैध आहे. मूळ फाईल तपासा.'));
};
const str = (x, max = 2000) => typeof x === 'string' && x.length <= max;
const num = (x, max = 1e9) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max;
const arr = (x, max = 50000) => Array.isArray(x) && x.length <= max;
const id = (x) => str(x, 150) && x.length > 0;
const textFields = (x, keys) => keys.every((k) => str(x[k]));
const moneyKeys = ['amount', 'paid', 'travelExpense', 'materialExpense', 'assistantExpense'];
export function safeUrl(value) {
  if (!value) return '';
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
  } catch {
    return '';
  }
}
function unique(list) {
  return new Set(list.map((x) => x.id)).size === list.length;
}
export function validate(x) {
  if (
    !x ||
    x.version !== VERSION ||
    ![
      'bookings',
      'people',
      'categories',
      'blocks',
      'expenses',
      'series',
      'panchNotes',
      'driveSeen',
    ].every((k) => arr(x[k])) ||
    !x.settings
  )
    fail();
  for (const list of [
    x.bookings,
    x.people,
    x.categories,
    x.blocks,
    x.expenses,
    x.series,
    x.panchNotes,
  ])
    if (!unique(list) || !list.every((v) => v && id(v.id))) fail();
  const settings = x.settings;
  if (
    !textFields(settings, ['name', 'city', 'driveClient']) ||
    !validTime(settings.workStart) ||
    !validTime(settings.workEnd) ||
    settings.workStart >= settings.workEnd ||
    !num(settings.buffer, 360) ||
    typeof settings.hideMoney !== 'boolean' ||
    typeof settings.setupDone !== 'boolean' ||
    !['manual', 'monthly'].includes(settings.driveSchedule) ||
    (settings.language !== undefined && !['mr', 'en'].includes(settings.language))
  )
    fail();
  if (settings.driveClient && !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(settings.driveClient))
    fail();
  for (const b of x.bookings) {
    if (
      !validDate(b.date) ||
      !textFields(b, [
        'category',
        'categoryId',
        'person',
        'personId',
        'phone',
        'alternatePhone',
        'place',
        'map',
        'notes',
        'reminder',
        'seriesId',
      ]) ||
      !b.category.trim() ||
      !b.person.trim() ||
      !['tentative', 'confirmed', 'completed', 'cancelled'].includes(b.status) ||
      !['guruji', 'yajman', 'both'].includes(b.responsibility) ||
      !moneyKeys.every((k) => num(b[k])) ||
      !(b.buffer === null || num(b.buffer, 360)) ||
      !arr(b.materials, 1000)
    )
      fail();
    if (
      (b.start !== '' && !validTime(b.start)) ||
      (b.end !== '' && !validTime(b.end)) ||
      (b.start && b.end && b.start >= b.end)
    )
      fail();
    if (
      !b.materials.every((m) => m && id(m.id) && str(m.text) && typeof m.done === 'boolean') ||
      !unique(b.materials) ||
      (b.map && !safeUrl(b.map))
    )
      fail();
  }
  for (const p of x.people)
    if (
      !textFields(p, [
        'name',
        'family',
        'phone',
        'alternatePhone',
        'address',
        'map',
        'gotra',
        'kuldaivat',
        'notes',
      ]) ||
      !p.name.trim() ||
      typeof p.archived !== 'boolean' ||
      (p.map && !safeUrl(p.map))
    )
      fail();
  for (const c of x.categories)
    if (
      !textFields(c, ['name', 'aliases', 'notes']) ||
      !c.name.trim() ||
      !num(c.duration, 1440) ||
      c.duration < 1 ||
      !num(c.amount) ||
      !(c.buffer === null || num(c.buffer, 360)) ||
      !arr(c.materials, 1000) ||
      !c.materials.every((v) => str(v)) ||
      typeof c.archived !== 'boolean'
    )
      fail();
  for (const b of x.blocks)
    if (
      !validDate(b.date) ||
      !validTime(b.start) ||
      !validTime(b.end) ||
      b.end <= b.start ||
      !str(b.reason)
    )
      fail();
  for (const e of x.expenses)
    if (
      !validDate(e.date) ||
      !str(e.name) ||
      !num(e.amount) ||
      !['travel', 'materials', 'assistant', 'other'].includes(e.category)
    )
      fail();
  for (const s of x.series)
    if (
      !str(s.name) ||
      !validDate(s.start) ||
      !['daily', 'weekly', 'monthly', 'yearly'].includes(s.mode) ||
      !num(s.count, 366)
    )
      fail();
  for (const n of x.panchNotes) if (!validDate(n.date) || !str(n.text, 10000)) fail();
  for (const m of x.driveSeen) if (!str(m.id, 150) || !str(m.modifiedTime, 100)) fail();
  for (const k of ['lastExport', 'lastDrive'])
    if (x[k] !== null && (!str(x[k], 100) || !Number.isFinite(Date.parse(x[k])))) fail();
  return x;
}
function legacyNumber(v) {
  if (v === '' || v == null) return 0;
  const n = Number(v);
  if (!num(n)) fail();
  return n;
}
function legacyText(v) {
  if (v == null) return '';
  if (typeof v !== 'string' && typeof v !== 'number') fail();
  return String(v);
}
export function migrate(raw) {
  if (!raw || ![undefined, 1, 2, 3].includes(raw.version)) fail();
  if (raw.version === 3) {
    validate(raw);
    const pick = (v, keys) => Object.fromEntries(keys.map((k) => [k, structuredClone(v[k])]));
    const clean = pick(raw, [
      'version',
      'bookings',
      'people',
      'categories',
      'blocks',
      'expenses',
      'series',
      'panchNotes',
      'settings',
      'lastExport',
      'lastDrive',
      'driveSeen',
    ]);
    clean.revision = 0;
    clean.updatedAt = new Date().toISOString();
    const shapes = {
      bookings: [
        'id',
        'date',
        'category',
        'categoryId',
        'person',
        'personId',
        'phone',
        'alternatePhone',
        'place',
        'map',
        'start',
        'end',
        'status',
        'amount',
        'paid',
        'travelExpense',
        'materialExpense',
        'assistantExpense',
        'notes',
        'reminder',
        'responsibility',
        'buffer',
        'seriesId',
      ],
      people: [
        'id',
        'name',
        'family',
        'phone',
        'alternatePhone',
        'address',
        'map',
        'gotra',
        'kuldaivat',
        'notes',
        'archived',
      ],
      categories: [
        'id',
        'name',
        'aliases',
        'duration',
        'amount',
        'buffer',
        'notes',
        'materials',
        'archived',
      ],
      blocks: ['id', 'date', 'start', 'end', 'reason'],
      expenses: ['id', 'date', 'name', 'amount', 'category'],
      series: ['id', 'name', 'start', 'mode', 'count'],
      panchNotes: ['id', 'date', 'text'],
      driveSeen: ['id', 'modifiedTime'],
    };
    for (const [name, keys] of Object.entries(shapes))
      clean[name] = raw[name].map((v) => {
        const item = pick(v, keys);
        if (name === 'bookings')
          item.materials = v.materials.map((m) => pick(m, ['id', 'text', 'done']));
        return item;
      });
    clean.settings = pick(raw.settings, [
      'name',
      'city',
      'workStart',
      'workEnd',
      'buffer',
      'hideMoney',
      'setupDone',
      'driveClient',
      'driveSchedule',
      'language',
    ]);
    return validate(clean);
  }
  if (!arr(raw.bookings) || !arr(raw.categories) || !raw.categories.every((c) => str(c))) fail();
  const x = emptyState(),
    old = raw.settings || {};
  for (const k of ['name', 'city', 'workStart', 'workEnd'])
    if (old[k] != null) x.settings[k] = legacyText(old[k]);
  if (old.buffer != null) x.settings.buffer = legacyNumber(old.buffer);
  if (old.driveClient && /^[\w.-]+\.apps\.googleusercontent\.com$/.test(old.driveClient))
    x.settings.driveClient = old.driveClient;
  x.settings.setupDone = true;
  x.categories = raw.categories.map((name) => {
    const c = category(name),
      t = raw.templates?.[name] || {};
    c.duration = Number(t.duration) || 60;
    c.amount = legacyNumber(t.amount);
    c.materials =
      typeof t.material === 'string'
        ? t.material
            .split(/[,\n]/)
            .map((v) => v.trim())
            .filter(Boolean)
        : [];
    c.aliases = starters.find((v) => v[0] === name)?.[1] || '';
    return c;
  });
  x.bookings = raw.bookings.map((b) => {
    if (!b || !id(b.id) || !validDate(b.date) || !str(b.category) || !str(b.person)) fail();
    let c = x.categories.find((v) => v.name === b.category);
    if (!c) {
      c = category(b.category);
      x.categories.push(c);
    }
    let p = x.people.find((v) => v.name === b.person && v.phone === legacyText(b.phone));
    if (!p) {
      p = {
        id: uid(),
        name: b.person,
        family: '',
        phone: legacyText(b.phone),
        alternatePhone: '',
        address: legacyText(b.place),
        map: safeUrl(b.map),
        gotra: '',
        kuldaivat: '',
        notes: '',
        archived: false,
      };
      x.people.push(p);
    }
    return {
      id: b.id,
      date: b.date,
      category: b.category,
      categoryId: c.id,
      person: b.person,
      personId: p.id,
      phone: p.phone,
      alternatePhone: legacyText(b.alternatePhone),
      place: legacyText(b.place),
      map: safeUrl(b.map),
      start: legacyText(b.start),
      end: legacyText(b.end),
      status: b.status || 'tentative',
      amount: legacyNumber(b.amount),
      paid: legacyNumber(b.paid),
      travelExpense: 0,
      materialExpense: 0,
      assistantExpense: 0,
      notes: legacyText(b.notes),
      reminder: '',
      responsibility: 'both',
      materials: [],
      buffer: null,
      seriesId: '',
    };
  });
  // Preserve editable V2 people if they were ever entered by another V2 build.
  if (Array.isArray(raw.people))
    for (const p of raw.people) {
      if (!p || !p.name) continue;
      if (!x.people.some((v) => v.name === p.name && v.phone === legacyText(p.phone)))
        x.people.push({
          id: legacyText(p.id) || uid(),
          name: legacyText(p.name),
          family: legacyText(p.family),
          phone: legacyText(p.phone),
          alternatePhone: legacyText(p.alternatePhone),
          address: legacyText(p.address || p.place),
          map: safeUrl(p.map),
          gotra: legacyText(p.gotra),
          kuldaivat: legacyText(p.kuldaivat),
          notes: legacyText(p.notes),
          archived: !!p.archived,
        });
    }
  x.blocks = (raw.blocks || []).map((b) => ({ ...b, reason: legacyText(b.reason) }));
  x.expenses = (raw.expenses || []).map((e) => ({
    id: e.id,
    date: e.date,
    name: legacyText(e.name),
    amount: legacyNumber(e.amount),
    category: 'other',
  }));
  x.lastExport = raw.lastExport || null;
  x.lastDrive = raw.lastDrive || null;
  return validate(x);
}
let db;
export let state;
const channel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('purohit-mitra-data-v3') : null;
channel?.addEventListener('message', () => window.dispatchEvent(new Event('data-external-change')));
function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function completed(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || Error(tr('साठवण प्रक्रिया थांबली.')));
  });
}
export async function openData() {
  const req = indexedDB.open('purohit-mitra', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('data');
  db = await request(req);
  db.onversionchange = () => db.close();
  const tx = db.transaction('data', 'readonly');
  const store = tx.objectStore('data');
  const [current, legacy] = await Promise.all([
    request(store.get('state-v3')),
    request(store.get('state')),
  ]);
  if (current) {
    state = validate(current);
    return { migrated: false };
  }
  const candidate = legacy ? migrate(legacy) : emptyState();
  const write = db.transaction('data', 'readwrite'),
    done = completed(write),
    s = write.objectStore('data');
  // Another tab may have completed migration since our first read.
  const r = s.get('state-v3');
  r.onsuccess = () => {
    if (r.result) state = validate(r.result);
    else {
      state = candidate;
      s.put(candidate, 'state-v3');
    }
  };
  await done;
  return { migrated: !!legacy };
}
export async function reloadData() {
  state = validate(await request(db.transaction('data').objectStore('data').get('state-v3')));
}
let saving = false;
export async function change(fn, { restore = false } = {}) {
  if (saving) throw Error(tr('माहिती जतन होत आहे. क्षणभर थांबा.'));
  saving = true;
  try {
    const baseline = state,
      next = structuredClone(baseline);
    fn(next);
    validate(next);
    const tx = db.transaction('data', 'readwrite'),
      store = tx.objectStore('data');
    let conflict = false;
    const done = completed(tx);
    const r = store.get('state-v3');
    r.onsuccess = () => {
      if ((r.result?.revision || 0) !== (baseline.revision || 0)) {
        conflict = true;
        tx.abort();
        return;
      }
      if (restore) store.put(baseline, `safety-${Date.now()}-${uid()}`);
      next.revision = (baseline.revision || 0) + 1;
      next.updatedAt = new Date().toISOString();
      store.put(next, 'state-v3');
    };
    try {
      await done;
    } catch (e) {
      if (conflict) {
        await reloadData();
        throw Error(tr('दुसऱ्या टॅबमध्ये माहिती बदलली. नवीन माहिती उघडली आहे; पुन्हा जतन करा.'));
      }
      throw e;
    }
    state = next;
    channel?.postMessage('changed');
  } finally {
    saving = false;
  }
}
export async function safetyCopies() {
  const s = db.transaction('data').objectStore('data');
  const keys = await request(s.getAllKeys());
  return keys.filter((k) => String(k).startsWith('safety-'));
}
export async function readSafety(key) {
  return request(db.transaction('data').objectStore('data').get(key));
}
