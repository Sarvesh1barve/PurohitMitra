import { tr, html, locale, language, setLanguage, labels, categoryLabel } from './i18n.js';
import { state, dateKey, parseDate, validDate, uid } from './data.js';
export const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const clock = (n) =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
export const formatDate = (s, options = { dateStyle: 'long' }) =>
  new Intl.DateTimeFormat(locale(), options).format(typeof s === 'string' ? parseDate(s) : s);
export const formatTime = (t) =>
  t
    ? new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(
        new Date(`2000-01-01T${t}:00`),
      )
    : tr('वेळ ठरायची आहे');
export const rupees = (v) =>
  new Intl.NumberFormat(locale(), {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(v);
export const statuses = labels({
  tentative: tr('तात्पुरते'),
  confirmed: tr('निश्चित'),
  completed: tr('पूर्ण'),
  cancelled: tr('रद्द'),
});
export const sortBookings = (bs) =>
  [...bs].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || (a.start || '99:99').localeCompare(b.start || '99:99'),
  );
export const normalizedPhone = (p) =>
  String(p)
    .replace(/\D/g, '')
    .replace(/^91(?=\d{10}$)/, '');
export function availability(date, source = state) {
  const lo = minutes(source.settings.workStart),
    hi = minutes(source.settings.workEnd);
  const bookings = source.bookings.filter((b) => b.date === date && b.status !== 'cancelled');
  const unknown = bookings.filter((b) => !b.start || !b.end);
  const occupied = [
    ...bookings
      .filter((b) => b.start && b.end)
      .map((b) => {
        const pad = b.buffer ?? source.settings.buffer;
        return [minutes(b.start) - pad, minutes(b.end) + pad];
      }),
    ...source.blocks.filter((b) => b.date === date).map((b) => [minutes(b.start), minutes(b.end)]),
  ].sort((a, b) => a[0] - b[0]);
  const slots = [];
  let cursor = lo;
  for (const [start, end] of occupied) {
    if (end <= cursor || start >= hi) continue;
    if (start > cursor) slots.push([cursor, Math.min(start, hi)]);
    cursor = Math.max(cursor, Math.min(end, hi));
  }
  if (cursor < hi) slots.push([cursor, hi]);
  const total = slots.reduce((n, [a, b]) => n + b - a, 0);
  const kind = unknown.length
    ? 'unknown'
    : total === 0
      ? bookings.length
        ? 'full'
        : 'blocked'
      : total === hi - lo
        ? 'free'
        : 'partial';
  return { slots, unknown, kind, tentative: bookings.some((b) => b.status === 'tentative'), total };
}
export const availabilityLabels = labels({
  free: tr('उपलब्ध'),
  partial: tr('काही वेळ उपलब्ध'),
  full: tr('वेळ भरलेली'),
  blocked: tr('वैयक्तिक वेळ राखीव'),
  unknown: tr('वेळेची खात्री करा'),
});
export function warnings(b, source = state) {
  if (b.status === 'cancelled') return [];
  const out = [];
  if (!b.start || !b.end) {
    out.push(tr('वेळ ठरलेली नाही. या दिवसाची उपलब्धता स्वतः खात्री करून सांगा.'));
    return out;
  }
  const start = minutes(b.start),
    end = minutes(b.end),
    pad = b.buffer ?? source.settings.buffer;
  if (b.start < source.settings.workStart || b.end > source.settings.workEnd)
    out.push(tr('हे कार्य ठरवलेल्या कामाच्या वेळेबाहेर आहे.'));
  const others = source.bookings.filter(
    (x) => x.id !== b.id && x.date === b.date && x.status !== 'cancelled',
  );
  if (others.some((x) => !x.start || !x.end))
    out.push(tr('या दिवशी आणखी एका कार्याची वेळ ठरायची आहे.'));
  if (
    others.some(
      (x) =>
        x.start &&
        x.end &&
        start < minutes(x.end) + Math.max(pad, x.buffer ?? source.settings.buffer) &&
        end + Math.max(pad, x.buffer ?? source.settings.buffer) > minutes(x.start),
    )
  )
    out.push(tr('दुसऱ्या कार्याशी किंवा प्रवासाच्या वेळेशी संघर्ष आहे.'));
  if (
    source.blocks.some((x) => x.date === b.date && start < minutes(x.end) && end > minutes(x.start))
  )
    out.push(tr('या वेळेत वैयक्तिक वेळ राखून ठेवली आहे.'));
  return out;
}
export function recurringDates(start, mode, count) {
  if (
    !validDate(start) ||
    !['daily', 'weekly', 'monthly', 'yearly'].includes(mode) ||
    count < 1 ||
    count > 366
  )
    throw Error(tr('पुनरावृत्तीचे तपशील तपासा.'));
  const base = parseDate(start),
    dates = [];
  for (let i = 0; i < count; i++) {
    const d = parseDate(start);
    if (mode === 'daily' || mode === 'weekly')
      d.setDate(d.getDate() + i * (mode === 'weekly' ? 7 : 1));
    else {
      d.setDate(1);
      d.setMonth(d.getMonth() + i * (mode === 'yearly' ? 12 : 1));
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(base.getDate(), last));
    }
    const key = dateKey(d);
    if (!validDate(key)) throw Error(tr('तारीख समर्थित मर्यादेबाहेर आहे.'));
    dates.push(key);
  }
  return dates;
}
export function searchBookings(query, source = state) {
  const q = query.normalize('NFKC').trim().toLocaleLowerCase();
  return source.bookings.filter((b) =>
    [
      b.category,
      b.person,
      b.phone,
      b.place,
      b.date,
      source.categories.find((c) => c.id === b.categoryId)?.aliases || '',
    ]
      .join(' ')
      .normalize('NFKC')
      .toLocaleLowerCase()
      .includes(q),
  );
}
export function materialText(b) {
  return html`${b.category} ${formatDate(b.date)} · ${b.person} साहित्याची यादी
  ${b.materials.map((m) => `${m.done ? '✓' : '□'} ${m.text}`).join('\n')} जबाबदारी:
  ${{ guruji: tr('गुरुजी'), yajman: tr('यजमान'), both: tr('दोघेही') }[b.responsibility]}
  ${b.notes || ''} परंपरेनुसार यादीत आवश्यक बदल करावेत.`;
}
export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function share(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}
const icsEscape = (t) =>
  String(t)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
function fold(line) {
  const result = [];
  let current = '',
    bytes = 0;
  for (const char of line) {
    const n = new TextEncoder().encode(char).length;
    if (bytes + n > 73) {
      result.push(current);
      current = ' ';
      bytes = 1;
    }
    current += char;
    bytes += n;
  }
  result.push(current);
  return result.join('\r\n');
}
export function calendarFile(b) {
  const dt = (date, time) => date.replaceAll('-', '') + 'T' + time.replace(':', '') + '00';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Purohit Mitra//Marathi//MR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${b.id}@purohit-mitra`,
    `DTSTAMP:${new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d+Z/, 'Z')}`,
  ];
  if (b.start && b.end) lines.push(`DTSTART:${dt(b.date, b.start)}`, `DTEND:${dt(b.date, b.end)}`);
  else {
    const next = parseDate(b.date);
    next.setDate(next.getDate() + 1);
    lines.push(
      `DTSTART;VALUE=DATE:${b.date.replaceAll('-', '')}`,
      `DTEND;VALUE=DATE:${dateKey(next).replaceAll('-', '')}`,
    );
  }
  lines.push(
    `SUMMARY:${icsEscape(b.category + ' · ' + b.person)}`,
    `LOCATION:${icsEscape(b.place)}`,
    `DESCRIPTION:${icsEscape([b.phone, b.notes, b.reminder, !b.start || !b.end ? tr('वेळ निश्चित करणे बाकी') : ''].filter(Boolean).join('\n'))}`,
    `STATUS:${b.status === 'cancelled' ? 'CANCELLED' : b.status === 'tentative' || !b.start || !b.end ? 'TENTATIVE' : 'CONFIRMED'}`,
  );
  if (b.start && b.end && b.reminder)
    lines.push(
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(b.reminder)}`,
      'END:VALARM',
    );
  lines.push('END:VEVENT', 'END:VCALENDAR');
  download(
    `Pooja-${b.date}.ics`,
    lines.map(fold).join('\r\n') + '\r\n',
    'text/calendar;charset=utf-8',
  );
}
export function csv(rows) {
  const quote = (v) =>
    '"' +
    String(v ?? '')
      .replace(/^[\s]*[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return '\ufeff' + rows.map((row) => row.map(quote).join(',')).join('\r\n');
}
export function blankBooking(date) {
  return {
    id: uid(),
    date,
    category: '',
    categoryId: '',
    person: '',
    personId: '',
    phone: '',
    alternatePhone: '',
    place: '',
    map: '',
    start: '',
    end: '',
    status: 'confirmed',
    amount: 0,
    paid: 0,
    travelExpense: 0,
    materialExpense: 0,
    assistantExpense: 0,
    responsibility: 'both',
    materials: [],
    buffer: null,
    notes: '',
    reminder: '',
    seriesId: '',
  };
}
