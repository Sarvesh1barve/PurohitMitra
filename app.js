import {
  state,
  openData,
  reloadData,
  change,
  uid,
  today,
  dateKey,
  parseDate,
  safeUrl,
  safetyCopies,
  readSafety,
  validate,
} from './data.js';
import {
  availability,
  availabilityLabels,
  formatDate,
  formatTime,
  rupees,
  statuses,
  sortBookings,
  searchBookings,
  clock,
  share,
  materialText,
  calendarFile,
  csv,
  download,
  normalizedPhone,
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
  heading,
  panel,
  toast,
  errorText,
  showDialog,
  formFooter,
  confirmDialog,
  temple,
} from './ui.js';
import {
  configureEditors,
  editBooking,
  viewBooking,
  removeBooking,
  cancelBooking,
  printMaterials,
  editPerson,
  viewPerson,
  archivePerson,
  addForPerson,
  editCategory,
  archiveCategory,
  addBlock,
  makeSeries,
  cancelSeries,
  editExpense,
} from './editors.js';
import {
  portable,
  encodeBackup,
  decodeBackup,
  isEncrypted,
  exportLocal,
  restoreBackup,
  prepareGoogle,
  connectGoogle,
  authorized,
  disconnect,
  driveFiles,
  driveUpload,
  driveRead,
} from './backup.js';
let route = 'home',
  selected = today(),
  month = parseDate(today()),
  searchQuery = '',
  personQuery = '',
  personArchived = false,
  categoryArchived = false,
  searchStatus = '',
  searchRange = 'all',
  reportPeriod = today().slice(0, 7),
  reportMode = 'monthly';
month.setDate(1);
let installPrompt = null,
  swRegistration = null,
  persistent = false,
  automaticBusy = false;
const navItems = [
  ['home', 'मुख्यपृष्ठ', 'home'],
  ['calendar', 'दिनदर्शिका', 'calendar'],
  ['add', 'नवीन कार्य', 'plus'],
  ['people', 'यजमान', 'people'],
  ['more', 'अधिक', 'more'],
];
const names = {
  home: 'मुख्यपृष्ठ',
  calendar: 'दिनदर्शिका',
  people: 'यजमान',
  more: 'अधिक',
  search: 'कार्य शोधा',
  backup: 'बॅकअप आणि पुनर्संचयित',
  categories: 'पूजा प्रकार व साहित्य',
  reports: 'दक्षिणा आणि अहवाल',
  series: 'नियमित कार्ये',
  panch: 'पंचांग संदर्भ',
  settings: 'आपली सेटिंग्ज',
  help: 'मदत आणि गोपनीयता',
};
const routes = new Set(Object.keys(names));
const localStamp = (d) =>
  d
    ? new Date(d).toLocaleString('mr-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : 'अद्याप नाही';
const dueBackup = () => !state.lastExport || state.lastExport.slice(0, 7) !== today().slice(0, 7);
const navButton = ([key, label, name], mobile = false) =>
  `<button type="button" class="nav-item ${key === route || (key === 'more' && !['home', 'calendar', 'people', 'search'].includes(route)) ? 'active' : ''} ${key === 'add' ? 'nav-add' : ''}" data-action="${key === 'add' ? 'add-booking' : 'navigate'}" ${key === 'add' ? '' : `data-id="${key}"`} ${route === key ? 'aria-current="page"' : ''}>${icon(name)}<span>${label}</span>${!mobile && key === 'calendar' ? '<span class="nav-hint">→</span>' : ''}</button>`;
function renderShell() {
  $('#sidebar').innerHTML =
    `<a class="brand" href="#home"><img src="./brand.svg" alt="" width="46" height="46"><span><strong>पुरोहित मित्र</strong><small>PUROHIT MITRA</small></span></a><div class="sidebar-divider"></div><p class="nav-caption">आपले व्यवस्थापन</p><nav aria-label="मुख्य विभाग">${navItems.map((i) => navButton(i)).join('')}</nav><div class="sidebar-bottom"><div class="local-note">${icon('shield')}<div><strong>आपली माहिती सुरक्षित ठेवा</strong><p>माहिती याच साधनात राहते.<br>नियमित बॅकअप घ्यायला विसरू नका.</p></div></div>${action('मदत आणि मार्गदर्शन', 'navigate', { id: 'help', class: 'help-link', icon: 'help' })}<div class="sidebar-profile"><span class="avatar">${e((state.settings.name || 'गु').slice(0, 2))}</span><div><strong>${e(state.settings.name || 'गुरुजी')}</strong><small>${e(state.settings.city || 'आपली वैयक्तिक दैनंदिनी')}</small></div>${action('', 'navigate', { id: 'settings', class: 'icon-btn', icon: 'settings', label: 'सेटिंग्ज' })}</div></div>`;
  $('#mobile-nav').innerHTML = navItems.map((i) => navButton(i, true)).join('');
  $('#topbar').innerHTML =
    `<a class="mobile-brand" href="#home"><img src="./brand.svg" alt="" width="34" height="34"><strong>पुरोहित मित्र</strong></a><span class="topbar-greeting">आपल्या धार्मिक कार्यांचे डिजिटल व्यवस्थापन</span><div class="topbar-actions">${action('कार्य शोधा', 'navigate', { id: 'search', class: 'topbar-search', icon: 'search' })}<span class="connection ${navigator.onLine ? '' : 'offline'}"><span></span>${navigator.onLine ? 'ऑनलाइन' : 'ऑफलाइन'}</span><button class="avatar small" data-action="navigate" data-id="settings" aria-label="आपली सेटिंग्ज">${e((state.settings.name || 'गु').slice(0, 2))}</button></div>`;
}
function navigate(next, { focus = true } = {}) {
  if (!routes.has(next)) next = 'home';
  if (location.hash !== `#${next}`) {
    location.hash = next;
    return;
  }
  route = next;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (focus) $('#page-title')?.focus({ preventScroll: true });
}
function render() {
  renderShell();
  const pages = {
    home: renderHome,
    calendar: renderCalendar,
    people: renderPeople,
    more: renderMore,
    search: renderSearch,
    backup: renderBackup,
    categories: renderCategories,
    reports: renderReports,
    series: renderSeries,
    panch: renderPanch,
    settings: renderSettings,
    help: renderHelp,
  };
  $('#main').dataset.route = route;
  $('#main').innerHTML = (pages[route] || renderHome)();
  document.title = `${names[route]} · पुरोहित मित्र`;
  bindPage();
}
configureEditors(render);
function bookingRow(b, { date = false, money = false } = {}) {
  return `<article class="booking-row ${b.status}"><button type="button" class="booking-main" data-action="view-booking" data-id="${e(b.id)}"><div class="time-column">${date ? `<strong>${e(new Intl.DateTimeFormat('mr-IN', { day: 'numeric' }).format(parseDate(b.date)))}</strong><small>${e(new Intl.DateTimeFormat('mr-IN', { month: 'short' }).format(parseDate(b.date)))}</small>` : `<strong>${b.start ? e(formatTime(b.start)) : 'वेळ बाकी'}</strong><small>${b.end ? e(formatTime(b.end)) : ''}</small>`}</div><div class="booking-info"><div class="booking-title"><h3>${e(b.category)}</h3><span class="badge ${b.status}">${statuses[b.status]}</span></div><p>${e(b.person)}${b.place ? ' <span>·</span> ' + e(b.place) : ''}</p>${date ? `<small>${e(formatTime(b.start))}${b.end ? ' – ' + e(formatTime(b.end)) : ''}</small>` : ''}${money && !state.settings.hideMoney ? `<small>प्राप्त ${rupees(b.paid)} · बाकी ${rupees(Math.max(0, b.amount - b.paid))}</small>` : ''}</div>${icon('chevron')}</button>${b.phone ? `<a class="row-call" href="tel:${e(b.phone.replace(/[^+\d]/g, ''))}" aria-label="${e(b.person)} यांना फोन करा">${icon('phone')}</a>` : ''}</article>`;
}
function calendarGrid({ mini = false } = {}) {
  const current = mini ? parseDate(today()) : month,
    y = current.getFullYear(),
    m = current.getMonth();
  const days = new Date(y, m + 1, 0).getDate(),
    leading = new Date(y, m, 1).getDay(),
    date = mini ? today() : selected;
  let cells = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि']
    .map((s) => `<span class="weekday">${s}</span>`)
    .join('');
  for (let i = 0; i < leading; i++) cells += '<span class="blank-day" aria-hidden="true"></span>';
  for (let d = 1; d <= days; d++) {
    const key = dateKey(new Date(y, m, d)),
      av = availability(key),
      count = state.bookings.filter((b) => b.date === key && b.status !== 'cancelled').length;
    cells += `<button type="button" class="day ${av.kind} ${date === key ? 'selected' : ''} ${key === today() ? 'is-today' : ''}" data-action="select-date" data-id="${key}" ${date === key ? 'aria-pressed="true"' : 'aria-pressed="false"'} aria-label="${e(formatDate(key))}, ${availabilityLabels[av.kind]}${av.tentative ? ', तात्पुरते कार्य आहे' : ''}, ${count} कार्ये"><span>${new Intl.NumberFormat('mr-IN').format(d)}</span>${count ? `<span class="day-count">${mini ? '•' : count + ' कार्ये'}</span>` : !mini && av.kind === 'blocked' ? '<span class="day-count">राखीव</span>' : '<span class="day-dot"></span>'}${av.tentative ? '<span class="tentative-dot" aria-hidden="true"></span>' : ''}</button>`;
  }
  return `<div class="calendar-grid ${mini ? 'mini' : ''}">${cells}</div>`;
}
function renderHome() {
  const date = today(),
    todayBookings = sortBookings(
      state.bookings.filter((b) => b.date === date && b.status !== 'cancelled'),
    );
  const upcoming = sortBookings(
    state.bookings.filter((b) => b.date > date && b.status !== 'cancelled'),
  ).slice(0, 4);
  const tentative = sortBookings(
    state.bookings.filter((b) => b.date >= date && b.status === 'tentative'),
  ).slice(0, 3);
  const weekEnd = parseDate(date);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const week = state.bookings.filter(
    (b) => b.date >= date && b.date <= dateKey(weekEnd) && b.status !== 'cancelled',
  );
  const av = availability(date);
  return `${heading('आजचा आढावा', formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), action('नवीन कार्य', 'add-booking', { class: 'btn primary', icon: 'plus' }))}
    <section class="welcome-banner"><div class="welcome-copy"><span class="welcome-kicker"><span>✧</span> नियोजन सहज, मन निश्चिंत</span><h2>नमस्कार, ${e(state.settings.name || 'गुरुजी')}!</h2><p>प्रत्येक शुभकार्याला द्या<br>सुयोग्य नियोजनाची साथ.</p><div class="actions">${action('दिनदर्शिका पाहा', 'navigate', { id: 'calendar', class: 'btn cream', icon: 'calendar' })}<span class="hero-date">${icon('sun')}${e(state.settings.city || 'आपली वैयक्तिक दैनंदिनी')}</span></div></div>${temple}<div class="banner-flower" aria-hidden="true">✧</div></section>
    <div class="stats-grid"><div class="stat"><span class="stat-icon saffron">${icon('calendar')}</span><div><p>आजची कार्ये</p><strong>${new Intl.NumberFormat('mr-IN').format(todayBookings.length)}</strong><small>${todayBookings.filter((b) => b.status === 'confirmed').length} निश्चित</small></div></div><div class="stat"><span class="stat-icon green">${icon('clock')}</span><div><p>आजची उपलब्धता</p><strong class="stat-label">${availabilityLabels[av.kind]}</strong><small>${av.unknown.length ? 'स्वतः खात्री करावी' : av.slots.length + ' मोकळे कालखंड'}</small></div></div><div class="stat"><span class="stat-icon maroon">${icon('book')}</span><div><p>पुढील ७ दिवस</p><strong>${new Intl.NumberFormat('mr-IN').format(week.length)}</strong><small>नियोजित कार्ये</small></div></div></div>
    <div class="dashboard-grid"><div class="dashboard-main">${panel(`${icon('sun')} आजची कार्ये`, todayBookings.length ? `<div class="booking-list">${todayBookings.map((b) => bookingRow(b, { money: true })).join('')}</div>` : empty('आजची दैनंदिनी मोकळी आहे', 'नवीन कार्य नोंदवा किंवा दिनदर्शिकेत उपलब्ध वेळ पाहा.', action('पहिले कार्य नोंदवा', 'add-booking', { class: 'btn secondary', icon: 'plus' })), `<span class="count-pill">${todayBookings.length} कार्ये</span>`)}
    ${panel(`${icon('calendar')} पुढील कार्ये`, upcoming.length ? `<div class="booking-list">${upcoming.map((b) => bookingRow(b, { date: true })).join('')}</div>` : empty('पुढील कार्ये येथे दिसतील', 'यजमानाचा फोन आल्यावर काही क्षणांत कार्य नोंदवा.'), action('सर्व पाहा', 'navigate', { id: 'search', class: 'text-link', icon: 'arrow' }))}</div>
    <div class="dashboard-side">${panel(formatDate(date, { month: 'long', year: 'numeric' }), calendarGrid({ mini: true }) + `<div class="mini-calendar-footer"><span class="today-dot"></span> आजचा दिवस ${action('पूर्ण दिनदर्शिका', 'navigate', { id: 'calendar', class: 'text-link' })}</div>`)}
    ${panel(`${icon('phone')} पाठपुरावा करा`, tentative.length ? `<div class="followup-list">${tentative.map((b) => `<button class="followup-row" data-action="view-booking" data-id="${e(b.id)}"><span class="followup-dot"></span><span><strong>${e(b.person)}</strong><small>${e(b.category)} · ${e(formatDate(b.date, { day: 'numeric', month: 'short' }))}</small></span>${icon('chevron')}</button>`).join('')}</div>` : '<div class="quiet-state">सध्या पाठपुरावा करायची<br>तात्पुरती कार्ये नाहीत. <span>✓</span></div>')}
    <button class="backup-reminder ${dueBackup() ? 'due' : ''}" data-action="navigate" data-id="backup">${icon('backup')}<span><strong>${dueBackup() ? 'या महिन्याचा बॅकअप घ्या' : 'बॅकअपची आठवण'}</strong><small>${dueBackup() ? 'आपली दैनंदिनी जपून ठेवा.' : 'स्थानिक निर्यात: ' + localStamp(state.lastExport)}</small></span>${icon('chevron')}</button></div></div>`;
}
function renderCalendar() {
  const av = availability(selected),
    bs = sortBookings(state.bookings.filter((b) => b.date === selected)),
    blocks = state.blocks.filter((b) => b.date === selected);
  return `${heading('दिनदर्शिका', 'तारीख निवडा. कार्ये आणि उपलब्ध वेळ एकाच ठिकाणी पाहा.', action('नवीन कार्य', 'add-selected', { class: 'btn primary', icon: 'plus' }))}
  <div class="calendar-layout"><section class="panel month-panel"><div class="calendar-toolbar"><h2>${e(formatDate(month, { month: 'long', year: 'numeric' }))}</h2><div class="actions">${action('आज', 'calendar-today', { class: 'btn small-btn secondary' })}${action('', 'prev-month', { class: 'icon-btn prev', icon: 'chevron', label: 'मागील महिना' })}${action('', 'next-month', { class: 'icon-btn', icon: 'chevron', label: 'पुढील महिना' })}</div></div>${calendarGrid()}
    <div class="calendar-legend"><span><i class="free"></i>उपलब्ध</span><span><i class="partial"></i>काही वेळ उपलब्ध</span><span><i class="full"></i>वेळ भरलेली</span><span><i class="unknown"></i>वेळेची खात्री करा</span><span><i class="blocked"></i>राखीव</span><span><i class="tentative"></i>तात्पुरते कार्य</span></div><p class="hint calendar-hint">प्रवासाची वेळ धरून गणना. कार्याची वेळ अपूर्ण असल्यास खात्री करूनच उपलब्धता सांगा.</p></section>
    <section class="panel agenda-panel"><div class="panel-heading"><div><span class="eyebrow">निवडलेला दिवस</span><h2>${e(formatDate(selected, { day: 'numeric', month: 'long', weekday: 'short' }))}</h2></div><span class="count-pill">${bs.filter((b) => b.status !== 'cancelled').length} कार्ये</span></div>
      <div class="availability-box ${av.kind}"><div class="availability-title">${icon('clock')}<strong>${availabilityLabels[av.kind]}</strong></div><p>कामाची वेळ ${formatTime(state.settings.workStart)} – ${formatTime(state.settings.workEnd)} · प्रवास ${state.settings.buffer} मिनिटे</p>${av.unknown.length ? `<p class="warning-text">${av.unknown.length} कार्यांची वेळ ठरायची आहे. खालील कालखंड फक्त ज्ञात नोंदींवर आधारित आहेत; पूर्ण उपलब्धता मानू नका.</p>` : ''}
      ${av.slots.length ? `<div class="slot-list">${av.slots.map(([a, b]) => `<label class="slot"><input type="checkbox" name="slot" value="${clock(a)} – ${clock(b)}"><span>${formatTime(clock(a))} – ${formatTime(clock(b))}</span></label>`).join('')}</div>` : '<p>कामाच्या वेळेत मोकळा कालखंड नाही.</p>'}
      ${av.slots.length ? action('निवडलेली वेळ पाठवा', 'share-slots', { class: 'text-link', icon: 'share' }) : ''}</div>
      <div class="booking-list">${bs.length ? bs.map((b) => bookingRow(b)).join('') : empty('या दिवशी कार्य नाही', 'नवीन कार्यासाठी ही तारीख निवडली आहे.', action('कार्य नोंदवा', 'add-selected', { class: 'btn secondary', icon: 'plus' }))}</div>
      ${blocks.length ? `<div class="blocked-list">${blocks.map((b) => `<div><span>${icon('lock')}<strong>${formatTime(b.start)} – ${formatTime(b.end)}</strong><small>${e(b.reason || 'वैयक्तिक वेळ')}</small></span>${action('काढा', 'remove-block', { id: b.id, class: 'text-link' })}</div>`).join('')}</div>` : ''}
      <div class="panel-bottom">${action('वैयक्तिक वेळ राखा', 'add-block', { class: 'text-link', icon: 'lock' })}</div></section></div>`;
}
function renderSearch() {
  return `${heading('कार्य शोधा', 'जुनी आणि पुढील सर्व कार्ये. पूजा, नाव, फोन, ठिकाण किंवा YYYY-MM-DD तारीख शोधा.')}
    <section class="panel search-panel"><label class="search-field">${icon('search')}<span class="sr-only">कार्य शोधा</span><input type="search" id="booking-query" value="${e(searchQuery)}" placeholder="पूजा, यजमान, फोन किंवा ठिकाण…" autocomplete="off"></label><div class="filter-bar">${select('स्थिती', 'searchStatus', searchStatus, { '': 'सर्व स्थिती', ...statuses })}${select('कालावधी', 'searchRange', searchRange, { all: 'सर्व कार्ये', future: 'आजपासून पुढील', past: 'मागील कार्ये' })}</div><div id="search-results">${searchResults()}</div></section>`;
}
function searchResults() {
  let bs = searchBookings(searchQuery).filter(
    (b) =>
      (!searchStatus || b.status === searchStatus) &&
      (searchRange === 'all' || (searchRange === 'future' ? b.date >= today() : b.date < today())),
  );
  bs = sortBookings(bs);
  if (searchRange === 'past') bs.reverse();
  return `<div class="result-count">${bs.length} नोंदी सापडल्या</div>${bs.length ? `<div class="booking-list">${bs.map((b) => bookingRow(b, { date: true })).join('')}</div>` : empty('कार्य सापडले नाही', 'शोधातील शब्द किंवा निवडलेली स्थिती बदलून पाहा.', action('नवीन कार्य', 'add-booking', { icon: 'plus' }))}`;
}
function renderPeople() {
  return `${heading('यजमान', 'आपले परिचित, त्यांची माहिती आणि प्रत्येक कार्याचा इतिहास.', action('नवीन यजमान', 'add-person', { class: 'btn primary', icon: 'plus' }))}
    <div class="directory-toolbar"><label class="search-field">${icon('search')}<span class="sr-only">यजमान शोधा</span><input type="search" id="person-query" value="${e(personQuery)}" placeholder="नाव, कुटुंब, फोन किंवा पत्ता…"></label>${checkbox('संग्रहित नोंदी दाखवा', 'personArchived', personArchived)}</div><div id="people-results">${peopleResults()}</div>`;
}
function peopleResults() {
  const q = personQuery.trim().toLocaleLowerCase(),
    people = state.people
      .filter(
        (p) =>
          (personArchived || !p.archived) &&
          [p.name, p.family, p.phone, p.address].join(' ').toLocaleLowerCase().includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'mr'));
  if (!people.length)
    return `<section class="panel">${empty('आपल्या यजमानांची नोंदवही', 'यजमान जोडा. त्यांच्या पुढील आणि मागील कार्यांचा इतिहास येथे जतन राहील.', action('यजमान जोडा', 'add-person', { class: 'btn secondary', icon: 'people' }))}</section>`;
  return `<p class="result-count">${people.length} यजमान</p><div class="people-grid">${people
    .map((p) => {
      const count = state.bookings.filter((b) => b.personId === p.id).length,
        phone = normalizedPhone(p.phone);
      return `<article class="panel person-card"><button class="person-main" data-action="view-person" data-id="${e(p.id)}"><span class="person-avatar">${e(p.name.slice(0, 1))}</span><div><h2>${e(p.name)}</h2><p>${e(p.family || 'कुटुंबाचे नाव नोंदलेले नाही')}</p></div>${icon('chevron')}</button><div class="person-details"><p>${icon('phone')}${e(p.phone || 'संपर्क नोंदलेला नाही')}</p><p>${icon('pin')}${e(p.address || 'पत्ता नोंदलेला नाही')}</p></div><div class="person-footer"><span>${count} कार्ये${p.archived ? ' · संग्रहित' : ''}</span><div class="actions">${phone ? `<a href="tel:${e(p.phone.replace(/[^+\d]/g, ''))}" class="icon-btn" aria-label="${e(p.name)} यांना फोन करा">${icon('phone')}</a><a href="https://wa.me/${phone.length === 10 ? '91' : ''}${phone}" class="text-link" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}${action('पाहा', 'view-person', { id: p.id, class: 'text-link' })}</div></div></article>`;
    })
    .join('')}</div>`;
}
const moreCards = [
  ['backup', 'बॅकअप आणि पुनर्संचयित', 'दैनंदिनीची प्रत जतन करा. नवीन साधनावर परत आणा.', 'backup'],
  ['categories', 'पूजा प्रकार व साहित्य', 'कालावधी, तयारी आणि आपली साहित्य यादी.', 'book'],
  ['reports', 'दक्षिणा आणि अहवाल', 'प्राप्त रक्कम, बाकी आणि खर्चाचा हिशोब.', 'money'],
  ['series', 'नियमित कार्ये', 'दररोज, साप्ताहिक, मासिक किंवा वार्षिक नोंदी.', 'repeat'],
  ['panch', 'पंचांग संदर्भ', 'ऑनलाइन संदर्भ आणि आपल्या वैयक्तिक नोंदी.', 'sun'],
  ['settings', 'आपली सेटिंग्ज', 'गुरुजींची माहिती, कामाची वेळ आणि प्रवास.', 'settings'],
  ['help', 'मदत आणि गोपनीयता', 'अॅप इन्स्टॉल करणे, ऑफलाइन वापर आणि माहितीची काळजी.', 'help'],
];
function renderMore() {
  return `${heading('अधिक', 'आपल्या गरजेची साधने, एका सोप्या जागी.')}<div class="more-grid">${moreCards.map(([id, title, desc, name]) => `<button class="panel more-card" data-action="navigate" data-id="${id}"><span class="more-icon">${icon(name)}</span><div><h2>${title}</h2><p>${desc}</p>${id === 'backup' && dueBackup() ? '<span class="subtle-badge">या महिन्याचा बॅकअप बाकी</span>' : ''}</div>${icon('chevron')}</button>`).join('')}</div><div class="more-note">${icon('leaf')} खाती नाहीत. जाहिराती नाहीत. आपले काम, आपल्या पद्धतीने.</div>`;
}
function renderCategories() {
  const categories = state.categories.filter((c) => categoryArchived || !c.archived);
  return `${heading('पूजा प्रकार व साहित्य', 'आपल्या परंपरेनुसार यादी तयार करा. प्रत्येक कार्यातील प्रत स्वतंत्र असते.', action('नवीन पूजा प्रकार', 'add-category', { class: 'btn primary', icon: 'plus' }))}<div class="notice-box">${icon('book')}<p>सुरुवातीची पूजा नावे केवळ सोयीसाठी दिली आहेत. कोणतीही साहित्य यादी सर्व परंपरांसाठी अधिकृत नाही; स्वतः तपासून बदला.</p></div><div class="filter-bar">${checkbox('संग्रहित प्रकार दाखवा', 'categoryArchived', categoryArchived)}</div><div class="category-grid">${categories.map((c) => `<article class="panel category-card"><div class="category-title"><span class="category-icon">${icon('book')}</span><h2>${e(c.name)}</h2>${c.archived ? '<span class="badge cancelled">संग्रहित</span>' : ''}</div><p class="muted">${c.duration} मिनिटे${state.settings.hideMoney ? '' : ' · ' + rupees(c.amount)}</p><p class="hint">${c.materials.length ? c.materials.length + ' साहित्य वस्तू' : 'साहित्याची यादी अद्याप नाही'}</p>${c.notes ? `<p class="clamp">${e(c.notes)}</p>` : ''}<div class="actions wrap">${action('बदला', 'edit-category', { id: c.id, class: 'btn small-btn secondary', icon: 'edit' })}${c.materials.length ? action('यादी पाठवा', 'share-category', { id: c.id, class: 'text-link', icon: 'share' }) : ''}${action(c.archived ? 'सक्रिय करा' : 'संग्रहित करा', 'archive-category', { id: c.id, class: 'text-link' })}</div></article>`).join('')}</div>`;
}
function reportData() {
  const prefix = reportMode === 'yearly' ? reportPeriod.slice(0, 4) : reportPeriod;
  const bs = state.bookings.filter((b) => b.date.startsWith(prefix) && b.status !== 'cancelled');
  const expenses = state.expenses.filter((e) => e.date.startsWith(prefix));
  const sum = (k) => bs.reduce((n, b) => n + b[k], 0);
  const extra = expenses.reduce((n, e) => n + e.amount, 0),
    cost = sum('travelExpense') + sum('materialExpense') + sum('assistantExpense') + extra;
  return { bs, expenses, sum, cost, extra };
}
function renderReports() {
  const { bs, expenses, sum, cost } = reportData(),
    received = sum('paid'),
    outstanding = bs.reduce((n, b) => n + Math.max(0, b.amount - b.paid), 0);
  return `${heading('दक्षिणा आणि अहवाल', 'आपल्यासाठी खासगी रकमेचा आढावा.', action('CSV निर्यात', 'export-report', { icon: 'download' }) + action('नवीन खर्च', 'add-expense', { class: 'btn primary', icon: 'plus' }))}<div class="report-toolbar">${select('अहवाल', 'reportMode', reportMode, { monthly: 'मासिक', yearly: 'वार्षिक' })}${field(reportMode === 'yearly' ? 'वर्ष' : 'महिना', 'reportPeriod', reportMode === 'yearly' ? reportPeriod.slice(0, 4) : reportPeriod, reportMode === 'yearly' ? { type: 'number', min: 1900, max: 2200, step: 1 } : { type: 'month' })}</div>
    <div class="finance-stats"><div class="panel"><span>अपेक्षित दक्षिणा</span><strong>${rupees(sum('amount'))}</strong></div><div class="panel"><span>प्रत्यक्ष प्राप्त</span><strong class="green-text">${rupees(received)}</strong></div><div class="panel"><span>बाकी</span><strong class="maroon-text">${rupees(outstanding)}</strong></div><div class="panel"><span>एकूण खर्च</span><strong>${rupees(cost)}</strong></div></div>
    <div class="notice-box">${icon('money')}<p>नोंदवलेल्या कार्यांच्या तारखेनुसार रक्कम दाखवली आहे; पैसे प्रत्यक्ष मिळाल्याच्या तारखेनुसार नाही. तात्पुरती व पूर्ण कार्ये समाविष्ट; रद्द कार्ये वगळली आहेत. प्राप्त वजा खर्च: <strong>${rupees(received - cost)}</strong>. हे लेखा किंवा कर सॉफ्टवेअर नाही.</p></div>
    ${panel(
      'कार्यनिहाय दक्षिणा',
      bs.length
        ? `<div class="table-scroll"><table><thead><tr><th>कार्य / दिनांक</th><th>यजमान</th><th>अपेक्षित</th><th>प्राप्त</th><th>बाकी / स्थिती</th></tr></thead><tbody>${sortBookings(
            bs,
          )
            .map(
              (b) =>
                `<tr><td><button class="text-link" data-action="view-booking" data-id="${e(b.id)}">${e(b.category)}</button><small>${e(formatDate(b.date))}</small></td><td>${e(b.person)}</td><td>${rupees(b.amount)}</td><td>${rupees(b.paid)}</td><td>${rupees(Math.max(0, b.amount - b.paid))}<small>${b.amount === 0 ? 'दक्षिणा नाही' : b.paid === 0 ? 'अप्राप्त' : b.paid < b.amount ? 'अंशतः प्राप्त' : 'पूर्ण प्राप्त'}</small></td></tr>`,
            )
            .join('')}</tbody></table></div>`
        : empty('या कालावधीत नोंदी नाहीत', 'दुसरा महिना किंवा वर्ष निवडा.'),
    )}
    ${panel('खर्चाचे तपशील', `<div class="expense-summary"><span>प्रवास ${rupees(sum('travelExpense') + expenses.filter((e) => e.category === 'travel').reduce((n, e) => n + e.amount, 0))}</span><span>साहित्य ${rupees(sum('materialExpense') + expenses.filter((e) => e.category === 'materials').reduce((n, e) => n + e.amount, 0))}</span><span>सहाय्यक ${rupees(sum('assistantExpense') + expenses.filter((e) => e.category === 'assistant').reduce((n, e) => n + e.amount, 0))}</span><span>इतर ${rupees(expenses.filter((e) => e.category === 'other').reduce((n, e) => n + e.amount, 0))}</span></div><p class="hint padded">कार्यामधील खर्चही वरील एकूण रकमेत समाविष्ट आहे. स्वतंत्र खर्च खाली दिसतात.</p>${expenses.length ? expenses.map((x) => `<div class="expense-row"><span><strong>${e(x.name)}</strong><small>${e(formatDate(x.date))} · ${{ travel: 'प्रवास', materials: 'साहित्य', assistant: 'सहाय्यक', other: 'इतर' }[x.category]}</small></span><strong>${rupees(x.amount)}</strong>${action('हटवा', 'remove-expense', { id: x.id, class: 'text-link' })}</div>`).join('') : '<p class="muted padded">स्वतंत्र खर्च नोंदलेले नाहीत.</p>'}`)}`;
}
function renderSeries() {
  return `${heading('नियमित कार्ये', 'एखादे कार्य उघडा आणि ‘नियमित कार्य करा’ निवडा. प्रत्येक नोंद स्वतंत्र बदलता येते.')}<div class="notice-box">${icon('repeat')}<p>ग्रेगोरियन दिनदर्शिकेनुसार दररोज, साप्ताहिक, मासिक आणि वार्षिक पुनरावृत्ती. तिथीनुसार पुनरावृत्ती उपलब्ध नाही. एका कार्याचा बदल इतर नोंदींना लागू होत नाही.</p></div>${
    state.series.length
      ? state.series
          .map((s) => {
            const bs = sortBookings(state.bookings.filter((b) => b.seriesId === s.id)),
              future = bs.filter(
                (b) => b.date >= today() && b.status !== 'cancelled' && b.status !== 'completed',
              );
            return `<section class="panel series-panel"><div class="panel-heading"><div><h2>${e(s.name)}</h2><p class="hint">${{ daily: 'दररोज', weekly: 'दर आठवड्याला', monthly: 'दर महिन्याला', yearly: 'दर वर्षी' }[s.mode]} · ${bs.length} नोंदी · ${future.length} पुढील अपूर्ण</p></div>${action('पुढील कार्ये रद्द करा', 'cancel-series', { id: s.id, class: 'btn secondary' })}</div><details class="series-details"><summary>मालिकेतील सर्व कार्ये पाहा</summary><div class="booking-list">${bs.map((b) => bookingRow(b, { date: true })).join('')}</div></details></section>`;
          })
          .join('')
      : `<section class="panel">${empty('नियमित कार्यांची मालिका तयार करा', 'प्रथम कार्य नोंदवा. त्याच्या तपशिलातून ‘नियमित कार्य करा’ निवडल्यावर सर्व तारखांची पूर्वझलक दिसेल.', action('कार्य शोधा', 'navigate', { id: 'search', icon: 'search' }))}</section>`
  }`;
}
function renderPanch() {
  return `${heading('पंचांग संदर्भ', 'संदर्भ तपासा. आपल्या परंपरेनुसार वैयक्तिक नोंदी ठेवा.')}<div class="two-column"><section class="panel padded"><span class="more-icon">${icon('sun')}</span><h2>पंचांगाची खात्री करूनच नियोजन करा</h2><p>अचूक, पडताळलेली ऑफलाइन पंचांग गणना या अॅपमध्ये उपलब्ध नाही. येथे तिथी, नक्षत्र, सण किंवा मुहूर्त दाखवले जात नाहीत.</p><p>महाराष्ट्रीय अमान्त पंचांगासाठी आपले ठिकाण, वेळक्षेत्र व परंपरा संदर्भ संकेतस्थळावर स्वतः निवडा. सध्या नोंदवलेले शहर: <strong>${e(state.settings.city || 'नोंदलेले नाही')}</strong>.</p><a class="btn secondary" href="https://www.drikpanchang.com/" target="_blank" rel="noopener noreferrer">${icon('book')}दृक पंचांग — ऑनलाइन संदर्भ</a><p class="hint">इंटरनेट आवश्यक. बाहेरील संकेतस्थळाची अचूकता किंवा मजकुराचे हक्क या अॅपकडे नाहीत. कोणताही मुहूर्त अधिकृत शिफारस म्हणून दिलेला नाही.</p></section><section class="panel padded"><h2>आपली वैयक्तिक नोंद</h2><form id="panch-form">${field('दिनांक', 'date', selected, { type: 'date', required: true })}${field('नोंद / संदर्भ', 'text', state.panchNotes.find((n) => n.date === selected)?.text || '', { area: true, max: 10000, rows: 5 })}<p class="form-error" role="alert"></p><button class="btn primary" type="submit">${icon('check')}नोंद जतन करा</button></form></section></div>${
    state.panchNotes.length
      ? panel(
          'जतन केलेल्या नोंदी',
          state.panchNotes
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date))
            .map(
              (n) =>
                `<div class="panch-note"><strong>${e(formatDate(n.date))}</strong><p class="preline">${e(n.text)}</p><div class="actions">${action('बदला', 'edit-panch-note', { id: n.date, class: 'text-link' })}${action('हटवा', 'remove-panch-note', { id: n.id, class: 'text-link' })}</div></div>`,
            )
            .join(''),
        )
      : ''
  }`;
}
function settingsForm(setup = false) {
  const s = state.settings;
  return `<form id="settings-form"><div class="form-grid">${field('गुरुजींचे नाव', 'name', s.name, { placeholder: 'आपले नाव' })}${field('शहर / ठिकाण', 'city', s.city, { placeholder: 'उदा. पुणे' })}</div><h3 class="form-section">कामाची वेळ</h3><div class="form-grid">${field('सुरुवात', 'workStart', s.workStart, { type: 'time', required: true })}${field('समाप्ती', 'workEnd', s.workEnd, { type: 'time', required: true })}</div>${field('नेहमीचा प्रवासाचा वेळ (मिनिटे)', 'buffer', s.buffer, { type: 'number', max: 360, step: 1, required: true, hint: 'कार्याच्या आधी आणि नंतर हा वेळ उपलब्धतेत राखला जातो. प्रत्येक कार्यासाठी बदलता येतो.' })}${checkbox('मुख्यपृष्ठावर आर्थिक रक्कम लपवा', 'hideMoney', s.hideMoney)}<p class="hint">कार्यांच्या वेळा या साधनाच्या स्थानिक वेळेत आहेत: ${e(Intl.DateTimeFormat().resolvedOptions().timeZone)}. प्रवासानंतर वेळक्षेत्र बदलल्यास तारीख व वेळ तपासा. रात्रीचे कार्य दोन नोंदींमध्ये विभागा.</p><p class="form-error" role="alert"></p><div class="actions wrap">${setup ? action('आत्ता वगळा', 'skip-setup', { class: 'btn secondary' }) : ''}<button type="submit" class="btn primary">${icon('check')}${setup ? 'सुरुवात करूया' : 'सेटिंग्ज जतन करा'}</button></div></form>`;
}
function renderSettings() {
  return `${heading('आपली सेटिंग्ज', 'आपल्या कामाच्या पद्धतीनुसार दैनंदिनी तयार करा.')}<div class="two-column"><section class="panel padded">${settingsForm()}</section><div><section class="panel padded"><h2>या साधनावरील माहिती</h2><p>${icon('shield')} माहिती IndexedDB मध्ये स्थानिक जतन होते. स्थानिक डेटाबेस एन्क्रिप्ट केलेला नाही; अॅप लॉक उपलब्ध नाही.</p><p>${persistent ? 'या ब्राउझरने कायम साठवणुकीची विनंती मान्य केली आहे.' : 'कायम साठवणुकीची विनंती करता येते; निर्णय ब्राउझरचा असतो.'}</p>${action('कायम साठवणुकीची विनंती', 'request-storage', { icon: 'shield' })}<p class="hint">ब्राउझरचा डेटा साफ करणे, अॅप काढणे किंवा साधन हरवणे यामुळे माहिती जाऊ शकते. बॅकअप आवश्यक आहे.</p></section><section class="panel padded"><h2>अॅप इन्स्टॉल करा</h2><p>Android: ब्राउझर मेनू → अॅप इन्स्टॉल करा.<br>iPhone / iPad: Safari → Share → Add to Home Screen.</p>${installPrompt ? action('अॅप इन्स्टॉल करा', 'install', { class: 'btn primary', icon: 'download' }) : ''}${action('अद्यतन तपासा', 'check-update', { icon: 'repeat' })}<p class="hint">ऑफलाइन वापरासाठी प्रथम इंटरनेटवर अॅप पूर्ण उघडा. अॅपचे अद्यतन वैयक्तिक माहिती हटवत नाही.</p></section></div></div>`;
}
function renderBackup() {
  return `${heading('बॅकअप आणि पुनर्संचयित', 'आपली दैनंदिनी जपून ठेवा. Google जोडणे पूर्णपणे ऐच्छिक आहे.')}<div class="backup-dates"><div>${icon('download')}<span><small>शेवटची स्थानिक निर्यात विनंती</small><strong>${e(localStamp(state.lastExport))}</strong></span></div><div>${icon('backup')}<span><small>शेवटचा खात्री झालेला Drive अपलोड</small><strong>${e(localStamp(state.lastDrive))}</strong></span></div></div>
  <div class="two-column"><section class="panel padded"><div class="section-number">०१</div><h2>या साधनात बॅकअप घ्या</h2><p>आपल्या सर्व कार्ये, यजमान आणि सेटिंग्जची JSON फाईल डाउनलोड करा.</p>${action('बॅकअप डाउनलोड करा', 'local-export', { class: 'btn primary', icon: 'download' })}<p class="hint">डाउनलोड सुरू होणे म्हणजे फाईल जतन झाली किंवा Drive वर गेली याची खात्री नाही. Downloads मध्ये फाईल तपासा.</p><details class="disclosure"><summary>Google Drive मध्ये स्वतः जतन करा</summary><ol><li>बॅकअप फाईल डाउनलोड करा.</li><li>Google Drive उघडा → + → Upload.</li><li>Downloads मधील PurohitMitra फाईल निवडा.</li><li>अपलोड झाल्याची Drive मध्ये खात्री करा.</li></ol><a class="text-link" href="https://drive.google.com/" target="_blank" rel="noopener noreferrer">Google Drive उघडा ↗</a></details></section>
  <section class="panel padded"><div class="section-number">०२</div><h2>जुना बॅकअप परत आणा</h2><p>नवीन साधनावर अॅप उघडा आणि JSON फाईल निवडा. आधी माहितीची पूर्वझलक दिसेल. V1, V2 आणि V3 फाईल समर्थित.</p><label class="btn secondary file-button">${icon('backup')}बॅकअप फाईल निवडा<input type="file" id="import-file" accept=".json,application/json"></label><p class="hint">पुनर्संचयित करताना सध्याची माहिती बदलली जाईल. आपोआप एक स्थानिक सुरक्षा प्रत ठेवली जाते. अनेक साधनांचे बॅकअप आपोआप एकत्र केले जात नाहीत.</p>${action('स्थानिक सुरक्षा प्रती पाहा', 'safety-copies', { class: 'text-link', icon: 'shield' })}</section></div>
  <section class="panel padded drive-panel"><div class="panel-heading"><div><span class="eyebrow">ऐच्छिक सुविधा</span><h2>Google Drive बॅकअप</h2></div><span class="badge ${authorized() ? 'confirmed' : 'tentative'}">${authorized() ? 'या सत्रात जोडलेले' : 'जोडलेले नाही'}</span></div><p>फक्त या अॅपने तयार केलेल्या / परवानगी दिलेल्या फाईलसाठी <code>drive.file</code> परवानगी. प्रत्येक अपलोड स्वतंत्र दिनांकित प्रत; जुना बॅकअप बदलला किंवा हटवला जात नाही.</p>
    <form id="drive-settings-form"><div class="drive-settings-grid">${field('Google OAuth Client ID', 'driveClient', state.settings.driveClient, { placeholder: '….apps.googleusercontent.com', hint: 'Client ID सार्वजनिक असतो. येथे Client Secret देऊ नका.' })}${select('उघड्या अॅपमधील मासिक बॅकअप', 'driveSchedule', state.settings.driveSchedule, { manual: 'फक्त मी बटण दाबल्यावर', monthly: 'महिन्यातून एकदा, ऑनलाइन व जोडलेले असताना' })}</div><p class="hint">मासिक प्रयत्नासाठी फाईल पासवर्डशिवाय अपलोड होते. फक्त उघड्या अॅपमध्ये वैध Google जोडणी असेल तेव्हाच प्रयत्न. पासवर्ड संरक्षित प्रत हवी असल्यास स्वतः अपलोड करा. अॅप बंद असताना अपलोडचे आश्वासन नाही.</p><p class="form-error" role="alert"></p><button class="btn secondary" type="submit">सेटिंग्ज जतन करा</button></form>
    <div class="actions wrap drive-actions">${action('Google जोडणी तयार करा', 'prepare-google', { class: 'btn secondary', icon: 'backup' })}${action('Google शी जोडा', 'connect-google', { class: 'btn primary' })}${action('Drive वर नवीन बॅकअप', 'drive-upload', { icon: 'backup' })}${action('Drive मधील बॅकअप पाहा', 'drive-list', { icon: 'list' })}${authorized() ? action('जोडणी काढा', 'disconnect-google', { class: 'text-link' }) : ''}</div><p class="hint">प्रथम ‘जोडणी तयार करा’, नंतर ‘Google शी जोडा’. Client ID व बाहेरील OAuth सेटअप पूर्ण केल्याशिवाय सुविधा कार्यरत नाही. टोकन फक्त या सत्राच्या स्मृतीत राहते. जोडणी संपल्यावर पुन्हा जोडा. मनासारखा विद्यमान फोल्डर निवडणे उपलब्ध नाही; प्रती My Drive मध्ये तयार होतात.</p><details class="disclosure"><summary>Google Cloud सेटअप कसा करायचा?</summary><ol><li>Google Cloud मध्ये मोफत project तयार करून Google Drive API सुरू करा.</li><li>Google Auth Platform मध्ये Branding, Audience, Data Access भरा. External / Testing वापरत असल्यास स्वतःचा Google पत्ता Test user मध्ये जोडा.</li><li>Data Access मध्ये फक्त <code>https://www.googleapis.com/auth/drive.file</code> scope निवडा.</li><li>Clients → Web application तयार करा. Authorized JavaScript origins मध्ये <code>https://sarvesh1barve.github.io</code> द्या. स्थानिक वापरासाठी <code>http://localhost:8000</code> वेगळा जोडा. Origin मध्ये repository path नसतो.</li><li>वरील Client ID येथे जतन करा. Client Secret वापरू नका. सार्वजनिक वितरणासाठी Google च्या consent / domain / verification अटी तपासा.</li></ol><p>Testing मधील परवानग्यांना कालमर्यादा असू शकते. नवीन OAuth app किंवा domain मान्यता ही Google ची बाहेरील प्रक्रिया आहे. थेट Drive जोडता आला नाही तरी स्थानिक बॅकअप नेहमी वापरता येतो.</p></details></section>
    <div class="notice-box warning">${icon('lock')}<p>ऐच्छिक पासवर्ड फक्त बॅकअप फाईलला एन्क्रिप्ट करतो. तो विसरल्यास ती प्रत परत उघडता येणार नाही. अॅपचा स्थानिक डेटाबेस एन्क्रिप्ट केलेला नाही. साधनाचे स्क्रीन लॉक वापरा.</p></div>`;
}
function renderHelp() {
  return `${heading('मदत आणि गोपनीयता', 'सोपे नियोजन. आपल्या माहितीवर आपले नियंत्रण.')}<section class="panel help-content padded">
  <h2>पहिले कार्य कसे नोंदवायचे?</h2><p>‘नवीन कार्य’ निवडा → पूजेचे नाव, दिनांक, वेळ आणि यजमान भरा → जतन करा. वेळ ठरलेली नसेल तर रिकामी ठेवा व ‘तात्पुरते’ निवडा. दिनदर्शिकेत तारीख निवडून त्या दिवशी अनेक कार्ये नोंदवता येतात.</p>
  <h2>इन्स्टॉल आणि ऑफलाइन वापर</h2><p>Android वर Chrome मेनू → Install app / Add to Home screen. iPhone / iPad वर Safari → Share → Add to Home Screen. प्रथम इंटरनेटवर अॅप पूर्ण उघडा. service worker तयार झाल्यावर अॅपचा मुख्य भाग इंटरनेटशिवाय वापरता येतो. खासगी ब्राउझिंग आणि काही ब्राउझरमध्ये इन्स्टॉल / साठवण मर्यादित असू शकते.</p>
  <h2>माहिती कुठे राहते?</h2><p>या साधनाच्या या ब्राउझरमधील IndexedDB मध्ये. कोणतेही खाते, मध्यवर्ती डेटाबेस, जाहिराती किंवा analytics नाहीत. GitHub वर कार्यांची माहिती पाठवली जात नाही. वेगळ्या ब्राउझर, साधन किंवा संकेतस्थळाच्या origin वर जुनी माहिती आपोआप दिसणार नाही. इतर GitHub Pages अॅप्सचा origin समान असू शकतो; विश्वासार्ह साधन आणि ब्राउझर वापरा.</p>
  <h2>माहिती हरवू नये म्हणून</h2><p>दर महिन्याला व मोठ्या बदलानंतर JSON बॅकअप घ्या. Downloads आणि Google Drive मध्ये प्रत तपासा. ब्राउझरचा डेटा साफ करणे, अॅप uninstall करणे, साठवणुकीची जागा कमी होणे किंवा साधन हरवणे यामुळे स्थानिक माहिती जाऊ शकते. कायम साठवणुकीची परवानगी असली तरी बॅकअप घ्या.</p>
  <h2>नवीन साधनावर बॅकअप परत आणा</h2><p>नवीन साधनावर अॅप उघडा → अधिक → बॅकअप → फाईल निवडा. Drive मधून फाईल डाउनलोड करा किंवा तोच OAuth Client ID भरून Google जोडा आणि अॅपने तयार केलेली प्रत निवडा. पासवर्ड असल्यास द्या. नोंदींची पूर्वझलक तपासा, सध्याचा बॅकअप घ्या आणि बदल मान्य करा. माहिती आपोआप merge होत नाही.</p>
  <h2>शेअर, नकाशे आणि आठवणी</h2><p>Share sheet / WhatsApp वर संदेश तयार होतो; स्वतः तपासून पाठवावा लागतो. नकाशावर लिंक किंवा पत्ता आपण निवडल्यावरच जातो. .ics फाईल कॅलेंडरमध्ये उघडल्यावर स्थानिक वेळेचा कार्यक्रम जोडता येतो. वेळ अज्ञात असल्यास पूर्ण दिवसाची तात्पुरती नोंद मिळते. आठवणीचे वितरण कॅलेंडर अॅप आणि त्याच्या परवानग्यांवर अवलंबून आहे. अॅप बंद असताना स्वतःच्या सूचना किंवा WhatsApp संदेश पाठवले जात नाहीत.</p>
  <h2>Panchang आणि नियमित कार्ये</h2><p>पडताळलेली महाराष्ट्रीय अमान्त गणना उपलब्ध नाही. वैयक्तिक नोंदी आणि ऑनलाइन संदर्भ दिला आहे. तिथी, मुहूर्त किंवा सण बनवून दाखवले जात नाहीत. नियमित कार्ये फक्त ग्रेगोरियन तारखांनुसार तयार होतात. भविष्यातील पंचांगासाठी परवानाकृत गणना / ephemeris, ठिकाण व वेळक्षेत्र, अमान्त नियम आणि तज्ज्ञांची पडताळणी आवश्यक आहे.</p>
  <h2>अद्यतने आणि V2 माहिती</h2><p>नवीन आवृत्ती उपलब्ध झाल्यावर बॅनर दिसतो. उघडे फॉर्म जतन करूनच अद्यतन करा. जुना V2 IndexedDB record कधीही बदलला जात नाही. याच origin वर माहिती स्थलांतरित होते; फाईलमधून उघडलेल्या V2 किंवा वेगळ्या origin साठी आधी V2 JSON निर्यात करा. पुनर्संचयित करण्यापूर्वी स्थानिक सुरक्षा प्रत ठेवली जाते. ती याच ब्राउझरमध्ये असल्याने बाहेरील बॅकअपची जागा घेऊ शकत नाही.</p>
  <p class="muted">पुरोहित मित्र · आवृत्ती 3.0 · मोफत, स्थानिक, मराठी.</p><a href="https://github.com/Sarvesh1barve/PurohitMitra" target="_blank" rel="noopener noreferrer" class="text-link">प्रकल्पाचा स्रोत आणि सूचना ↗</a>
  </section>`;
}

function wireForm(id, handler) {
  const f = $(`#${id}`);
  if (!f) return;
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    if (!f.reportValidity()) return;
    const submit = ev.submitter;
    submit?.setAttribute('disabled', '');
    const err = f.querySelector('.form-error');
    if (err) err.textContent = '';
    try {
      await handler(f, new FormData(f));
    } catch (error) {
      if (err) err.textContent = errorText(error);
      else toast(errorText(error), true);
    } finally {
      submit?.removeAttribute('disabled');
    }
  };
}
async function saveSettings(f, fd) {
  const workStart = String(fd.get('workStart')),
    workEnd = String(fd.get('workEnd'));
  if (workStart >= workEnd) throw Error('कामाची समाप्ती सुरुवातीनंतर असावी.');
  await change((s) => {
    Object.assign(s.settings, {
      name: String(fd.get('name')).trim(),
      city: String(fd.get('city')).trim(),
      workStart,
      workEnd,
      buffer: Number(fd.get('buffer')),
      hideMoney: fd.has('hideMoney'),
      setupDone: true,
    });
  });
  if ($('#editor').open) $('#editor').close();
  render();
  toast('आपली माहिती जतन झाली.');
}
function bindPage() {
  const query = $('#booking-query');
  if (query)
    query.oninput = () => {
      searchQuery = query.value;
      $('#search-results').innerHTML = searchResults();
    };
  const status = $('[name="searchStatus"]');
  if (status)
    status.onchange = () => {
      searchStatus = status.value;
      $('#search-results').innerHTML = searchResults();
    };
  const range = $('[name="searchRange"]');
  if (range)
    range.onchange = () => {
      searchRange = range.value;
      $('#search-results').innerHTML = searchResults();
    };
  const pq = $('#person-query');
  if (pq)
    pq.oninput = () => {
      personQuery = pq.value;
      $('#people-results').innerHTML = peopleResults();
    };
  const archived = $('[name="personArchived"]');
  if (archived)
    archived.onchange = () => {
      personArchived = archived.checked;
      $('#people-results').innerHTML = peopleResults();
    };
  const ca = $('[name="categoryArchived"]');
  if (ca)
    ca.onchange = () => {
      categoryArchived = ca.checked;
      render();
    };
  const rm = $('[name="reportMode"]');
  if (rm)
    rm.onchange = () => {
      reportMode = rm.value;
      render();
    };
  const rp = $('[name="reportPeriod"]');
  if (rp)
    rp.onchange = () => {
      if (!rp.checkValidity() || !rp.value) return;
      reportPeriod = reportMode === 'yearly' ? rp.value + '-01' : rp.value;
      render();
    };
  wireForm('settings-form', saveSettings);
  wireForm('drive-settings-form', async (f, fd) => {
    const client = String(fd.get('driveClient')).trim();
    if (client && !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(client))
      throw Error('योग्य Web application OAuth Client ID द्या.');
    if (client !== state.settings.driveClient) disconnect();
    await change((s) => {
      s.settings.driveClient = client;
      s.settings.driveSchedule = String(fd.get('driveSchedule'));
    });
    render();
    toast('सेटिंग्ज जतन झाल्या. Google जोडणी स्वतंत्र करा.');
  });
  wireForm('panch-form', async (f, fd) => {
    const date = String(fd.get('date')),
      text = String(fd.get('text')).trim();
    if (!text) throw Error('नोंद लिहा.');
    await change((s) => {
      const note = s.panchNotes.find((n) => n.date === date);
      if (note) note.text = text;
      else s.panchNotes.push({ id: uid(), date, text });
    });
    selected = date;
    render();
    toast('वैयक्तिक नोंद जतन झाली.');
  });
  const dateInput = $('#panch-form [name="date"]');
  if (dateInput)
    dateInput.onchange = () => {
      const f = $('#panch-form');
      f.elements.text.value = state.panchNotes.find((n) => n.date === dateInput.value)?.text || '';
    };
  const input = $('#import-file');
  if (input)
    input.onchange = async () => {
      try {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 20 * 1024 * 1024) throw Error('फाईल २० MB पेक्षा लहान असावी.');
        await beginImport(await file.text(), file.name);
      } catch (err) {
        toast(errorText(err), true);
      } finally {
        input.value = '';
      }
    };
}
function firstSetup() {
  showDialog(
    'पुरोहित मित्रमध्ये आपले स्वागत',
    `<div class="setup-intro"><img src="./brand.svg" width="64" height="64" alt=""><p>आपल्या धार्मिक कार्यांचे डिजिटल व्यवस्थापन.<br>खाते तयार करण्याची गरज नाही.</p></div>${settingsForm(true)}<div class="setup-restore">जुनी दैनंदिनी आहे? ${action('बॅकअप परत आणा', 'setup-restore', { class: 'text-link' })}</div>`,
    { onSubmit: saveSettings },
  );
}
async function beginImport(text, name = 'बॅकअप') {
  let encrypted;
  try {
    encrypted = isEncrypted(text);
  } catch {
    throw Error('ही वैध JSON फाईल नाही.');
  }
  if (encrypted) {
    showDialog(
      'बॅकअपचा पासवर्ड',
      `<form><p>${e(name)}</p>${field('पासवर्ड', 'password', '', { type: 'password', required: true })}<p class="hint">हा पासवर्ड कुठेही जतन केला जाणार नाही. विसरलेला पासवर्ड परत मिळवता येत नाही.</p>${formFooter('पूर्वझलक पाहा')}</form>`,
      {
        onSubmit: async (f, fd) => {
          const candidate = await decodeBackup(text, String(fd.get('password')));
          previewRestore(candidate, name);
        },
      },
    );
  } else previewRestore(await decodeBackup(text), name);
}
function previewRestore(candidate, name) {
  const dates = candidate.bookings.map((b) => b.date).sort();
  showDialog(
    'माहिती बदलण्यापूर्वी तपासा',
    `<form><div class="notice-box warning">${icon('shield')}<p>या साधनातील सर्व वर्तमान नोंदी निवडलेल्या बॅकअपने बदलतील. माहिती एकत्र केली जाणार नाही.</p></div><p class="break-word"><strong>${e(name)}</strong></p><div class="restore-comparison"><div><h3>सध्याची माहिती</h3><p>${state.bookings.length} कार्ये<br>${state.people.length} यजमान<br>${state.categories.length} पूजा प्रकार</p></div><span>→</span><div><h3>निवडलेला बॅकअप</h3><p>${candidate.bookings.length} कार्ये<br>${candidate.people.length} यजमान<br>${candidate.categories.length} पूजा प्रकार<br>${candidate.blocks.length} राखीव वेळा · ${candidate.expenses.length} स्वतंत्र खर्च<br>${candidate.series.length} मालिका · ${candidate.panchNotes.length} वैयक्तिक नोंदी</p></div></div>${dates.length ? `<p>कार्यांच्या तारखा: ${e(formatDate(dates[0]))} ते ${e(formatDate(dates.at(-1)))}</p>` : ''}
    <p class="hint">बॅकअपची नोंदवलेली निर्यात तारीख: ${e(localStamp(candidate.lastExport))}. जुन्या स्वरूपातील बॅकअप वर्तमान आवृत्तीत रूपांतरित केला आहे. Google जोडणी आपोआप सक्रिय होणार नाही.</p>
    <div class="note-block"><h3>आधी सध्याचा बॅकअप घ्या</h3>${field('सध्याच्या प्रतीसाठी पासवर्ड (ऐच्छिक)', 'safetyPassword', '', { type: 'password', hint: 'किमान ८ अक्षरे. रिकामे ठेवल्यास साधी JSON फाईल.' })}<button class="btn secondary" type="button" id="export-before-restore">${icon('download')}सध्याची माहिती डाउनलोड करा</button><p id="restore-export-status" role="status"></p></div>
    <label class="check"><input type="checkbox" name="understood" required><span>पूर्वझलक तपासली. आवश्यक बॅकअप घेतला आहे. सध्याची सर्व माहिती बदलण्यास मी सहमत आहे.</span></label>${formFooter('होय, माहिती बदला')}</form>`,
    {
      wide: true,
      onOpen: (d) => {
        $('#export-before-restore').onclick = async (ev) => {
          const btn = ev.currentTarget;
          btn.disabled = true;
          try {
            await exportLocal(d.querySelector('[name="safetyPassword"]').value);
            $('#restore-export-status').textContent =
              'डाउनलोड सुरू झाला. फाईल जतन झाली आहे का ते तपासा.';
            d.querySelector('[name="safetyPassword"]').value = '';
          } catch (err) {
            toast(errorText(err), true);
          } finally {
            btn.disabled = false;
          }
        };
      },
      onSubmit: async (f, fd) => {
        if (!fd.has('understood')) return;
        await restoreBackup(candidate);
        disconnect();
        $('#editor').close();
        selected = today();
        month = parseDate(today());
        month.setDate(1);
        render();
        toast('बॅकअपमधील माहिती परत आणली. आधीची स्थानिक सुरक्षा प्रत जतन आहे.');
      },
    },
  );
}
function exportDialog(drive = false) {
  showDialog(
    drive ? 'Google Drive वर बॅकअप' : 'बॅकअप डाउनलोड करा',
    `<form><p>${drive ? 'My Drive मध्ये स्वतंत्र दिनांकित फाईल तयार होईल. जुने बॅकअप तिथेच राहतील.' : 'आपल्या संपूर्ण दैनंदिनीची JSON फाईल तयार होईल.'}</p>${field('पासवर्ड (ऐच्छिक)', 'password', '', { type: 'password', hint: 'रिकामे ठेवल्यास फाईल एन्क्रिप्ट केलेली नसेल.' })}${field('पासवर्ड पुन्हा लिहा', 'repeat', '', { type: 'password' })}<div class="notice-box warning">${icon('lock')}<p>पासवर्ड विसरल्यास संरक्षित प्रत पुन्हा उघडता येणार नाही. पासवर्ड फक्त या प्रक्रियेसाठी वापरला जातो. स्थानिक डेटाबेस एन्क्रिप्ट होत नाही.</p></div>${formFooter(drive ? 'नवीन प्रत अपलोड करा' : 'डाउनलोड करा')}</form>`,
    {
      onSubmit: async (f, fd) => {
        const password = String(fd.get('password'));
        if (password !== String(fd.get('repeat'))) throw Error('दोन्ही पासवर्ड सारखे असावेत.');
        let saved = true;
        if (drive)
          saved = await driveUpload(password, {
            confirmConflict: (file) =>
              confirmDialog(
                'Drive मधील नवीन प्रत तपासा',
                `${localStamp(file.modifiedTime)} रोजीची न पाहिलेली प्रत Drive मध्ये आहे. दुसऱ्या साधनातील माहिती असू शकते. ती आधी परत आणता येईल. तरीही या साधनाची स्वतंत्र प्रत तयार करायची? जुनी प्रत बदलली जाणार नाही.`,
                'स्वतंत्र प्रत तयार करा',
              ),
          });
        else await exportLocal(password);
        if (!saved) return;
        $('#editor').close();
        render();
        toast(
          drive
            ? 'Google Drive ने नवीन बॅकअप अपलोडची खात्री दिली.'
            : 'डाउनलोड सुरू झाला. Downloads मध्ये फाईल जतन झाल्याची खात्री करा.',
        );
      },
    },
  );
}
async function showDriveFiles() {
  const files = await driveFiles();
  showDialog(
    'Google Drive मधील बॅकअप',
    `<p class="hint">फक्त या OAuth अॅपला परवानगी असलेल्या सर्वात अलीकडील १०० फाईल दिसतात. मनाने अपलोड केलेली फाईल दिसत नसल्यास ती Drive मधून डाउनलोड करून ‘फाईल निवडा’ वापरा.</p>${files.length ? `<div class="compact-list">${files.map((f, i) => `<button class="list-row drive-file" data-drive-index="${i}"><span><strong>${e(f.name)}</strong><small>${e(localStamp(f.modifiedTime))} · ${Math.ceil(Number(f.size || 0) / 1024)} KB</small></span>${icon('chevron')}</button>`).join('')}</div>` : empty('Drive बॅकअप सापडला नाही', 'या अॅपमधून प्रथम बॅकअप घ्या किंवा स्थानिक फाईल निवडा.')}`,
    {
      wide: true,
      onOpen: (d) => {
        d.querySelectorAll('[data-drive-index]').forEach(
          (btn) =>
            (btn.onclick = async () => {
              btn.disabled = true;
              try {
                const f = files[Number(btn.dataset.driveIndex)];
                await beginImport(await driveRead(f), f.name);
              } catch (err) {
                toast(errorText(err), true);
              } finally {
                btn.disabled = false;
              }
            }),
        );
      },
    },
  );
}
async function showSafetyCopies() {
  const keys = (await safetyCopies()).reverse();
  showDialog(
    'स्थानिक सुरक्षा प्रती',
    `<p>प्रत्येक पुनर्संचयित करण्यापूर्वीची संपूर्ण स्थानिक प्रत. याही या साधनाच्या याच ब्राउझरमध्ये असतात; ब्राउझर डेटा साफ केल्यास जातील.</p>${keys.length ? keys.map((key, i) => `<button class="list-row" data-safety="${i}"><span><strong>${e(localStamp(new Date(Number(String(key).split('-')[1])).toISOString()))}</strong><small>पूर्वझलक पाहा आणि आवश्यक असल्यास परत आणा</small></span>${icon('chevron')}</button>`).join('') : empty('सुरक्षा प्रती नाहीत', 'पहिल्यांदा बॅकअप परत आणताना एक प्रत ठेवली जाईल.')}`,
    {
      onOpen: (d) => {
        d.querySelectorAll('[data-safety]').forEach(
          (btn) =>
            (btn.onclick = async () => {
              try {
                previewRestore(
                  validate(await readSafety(keys[Number(btn.dataset.safety)])),
                  'या साधनाची सुरक्षा प्रत',
                );
              } catch (err) {
                toast(errorText(err), true);
              }
            }),
        );
      },
    },
  );
}
async function shareSlots() {
  const slots = $$('input[name="slot"]:checked').map((i) => i.value);
  if (!slots.length) {
    toast('पाठवण्यासाठी किमान एक वेळ निवडा.');
    return;
  }
  const av = availability(selected);
  if (
    av.unknown.length &&
    !(await confirmDialog(
      'उपलब्धतेची स्वतः खात्री करा',
      'या दिवशी वेळ न ठरलेली कार्ये आहेत. निवडलेले कालखंड निश्चित उपलब्ध नाहीत. ‘खात्री करणे बाकी’ या सूचनेसह संदेश तयार करायचा?',
      'सूचनेसह संदेश तयार करा',
    ))
  )
    return;
  await share(
    `नमस्कार! ${formatDate(selected)} रोजी ${av.unknown.length ? 'संभाव्य वेळा (अंतिम खात्री करणे बाकी)' : 'सध्या उपलब्ध वेळा'}:\n${slots.join('\n')}\nकृपया अंतिम वेळ फोनवर निश्चित करा.\n${state.settings.name || 'गुरुजी'}`,
  );
}
async function simpleDelete(title, fn) {
  if (!(await confirmDialog(title, 'ही नोंद काढली जाईल.', 'होय, हटवा', true))) return;
  await change(fn);
  render();
  toast('नोंद हटवली.');
}
function exportReport() {
  const { bs, expenses } = reportData();
  const rows = [
    [
      'दिनांक',
      'नोंद प्रकार',
      'कार्य / नाव',
      'यजमान',
      'अपेक्षित',
      'प्राप्त',
      'बाकी',
      'प्रवास खर्च',
      'साहित्य खर्च',
      'सहाय्यक खर्च',
      'इतर खर्च',
      'स्थिती',
    ],
    ...sortBookings(bs).map((b) => [
      b.date,
      'कार्य',
      b.category,
      b.person,
      b.amount,
      b.paid,
      Math.max(0, b.amount - b.paid),
      b.travelExpense,
      b.materialExpense,
      b.assistantExpense,
      0,
      statuses[b.status],
    ]),
    ...expenses.map((x) => [
      x.date,
      'स्वतंत्र खर्च',
      x.name,
      '',
      0,
      0,
      0,
      x.category === 'travel' ? x.amount : 0,
      x.category === 'materials' ? x.amount : 0,
      x.category === 'assistant' ? x.amount : 0,
      x.category === 'other' ? x.amount : 0,
      '',
    ]),
  ];
  download(
    `PurohitMitra-report-${reportMode === 'yearly' ? reportPeriod.slice(0, 4) : reportPeriod}.csv`,
    csv(rows),
    'text/csv;charset=utf-8',
  );
  toast('CSV डाउनलोड सुरू झाला. अहवाल कार्याच्या तारखेनुसार आहे.');
}
document.addEventListener('click', async (ev) => {
  if (ev.target.closest('.skip-link')) {
    ev.preventDefault();
    $('#main').focus();
    return;
  }
  const btn = ev.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const { action: act, id } = btn.dataset;
  try {
    switch (act) {
      case 'navigate':
        navigate(id);
        break;
      case 'close-dialog':
        $('#editor').close();
        break;
      case 'add-booking':
        editBooking();
        break;
      case 'add-selected':
        editBooking(null, { date: selected });
        break;
      case 'view-booking':
        viewBooking(id);
        break;
      case 'edit-booking':
        editBooking(id);
        break;
      case 'duplicate-booking':
        editBooking(id, { duplicate: true });
        break;
      case 'delete-booking':
        await removeBooking(id);
        break;
      case 'cancel-booking':
        await cancelBooking(id);
        break;
      case 'select-date':
        selected = id;
        month = parseDate(id);
        month.setDate(1);
        navigate('calendar');
        break;
      case 'calendar-today':
        selected = today();
        month = parseDate(selected);
        month.setDate(1);
        render();
        break;
      case 'prev-month':
        if (month.getFullYear() === 1900 && month.getMonth() === 0) break;
        month.setMonth(month.getMonth() - 1);
        render();
        break;
      case 'next-month':
        if (month.getFullYear() === 2200 && month.getMonth() === 11) break;
        month.setMonth(month.getMonth() + 1);
        render();
        break;
      case 'add-block':
        addBlock(selected);
        break;
      case 'remove-block':
        await simpleDelete('राखीव वेळ काढायची?', (s) => {
          s.blocks = s.blocks.filter((b) => b.id !== id);
        });
        break;
      case 'share-slots':
        await shareSlots();
        break;
      case 'share-material':
        await share(materialText(state.bookings.find((b) => b.id === id)));
        break;
      case 'print-material':
        printMaterials(id);
        break;
      case 'ics':
        calendarFile(state.bookings.find((b) => b.id === id));
        toast('कॅलेंडर फाईल डाउनलोड सुरू झाला. आपल्या कॅलेंडरमध्ये उघडा.');
        break;
      case 'add-person':
        editPerson();
        break;
      case 'edit-person':
        editPerson(id);
        break;
      case 'view-person':
        viewPerson(id);
        break;
      case 'archive-person':
        await archivePerson(id);
        break;
      case 'add-for-person':
        addForPerson(id);
        break;
      case 'add-category':
        editCategory();
        break;
      case 'edit-category':
        editCategory(id);
        break;
      case 'archive-category':
        await archiveCategory(id);
        break;
      case 'share-category': {
        const c = state.categories.find((c) => c.id === id);
        await share(
          `${c.name}\n\nसाहित्य\n${c.materials.map((m) => '□ ' + m).join('\n')}\n\n${c.notes}\nपरंपरेनुसार यादी तपासून बदला.`,
        );
        break;
      }
      case 'make-series':
        makeSeries(id);
        break;
      case 'cancel-series':
        await cancelSeries(id);
        break;
      case 'add-expense':
        editExpense();
        break;
      case 'remove-expense':
        await simpleDelete('खर्चाची नोंद हटवायची?', (s) => {
          s.expenses = s.expenses.filter((x) => x.id !== id);
        });
        break;
      case 'export-report':
        exportReport();
        break;
      case 'edit-panch-note':
        selected = id;
        render();
        $('#panch-form [name="text"]').focus();
        break;
      case 'remove-panch-note':
        await simpleDelete('वैयक्तिक नोंद हटवायची?', (s) => {
          s.panchNotes = s.panchNotes.filter((x) => x.id !== id);
        });
        break;
      case 'request-storage':
        persistent = (await navigator.storage?.persist?.()) || false;
        render();
        toast(
          persistent
            ? 'ब्राउझरने कायम साठवण मान्य केली. बॅकअप तरीही आवश्यक.'
            : 'ब्राउझरने परवानगी दिली नाही किंवा सुविधा उपलब्ध नाही. नियमित बॅकअप घ्या.',
        );
        break;
      case 'skip-setup':
        await change((s) => {
          s.settings.setupDone = true;
        });
        $('#editor').close();
        render();
        break;
      case 'setup-restore':
        $('#editor').close();
        navigate('backup');
        break;
      case 'local-export':
        exportDialog();
        break;
      case 'safety-copies':
        await showSafetyCopies();
        break;
      case 'prepare-google':
        btn.disabled = true;
        await prepareGoogle();
        toast('जोडणी तयार आहे. आता ‘Google शी जोडा’ दाबा.');
        break;
      case 'connect-google':
        btn.disabled = true;
        await connectGoogle();
        render();
        toast('या सत्रासाठी Google जोडले. बॅकअप स्वतंत्रपणे घ्या.');
        break;
      case 'disconnect-google':
        disconnect();
        render();
        toast('Google जोडणी काढली.');
        break;
      case 'drive-upload':
        if (!authorized()) throw Error('प्रथम Google जोडणी तयार करून Google शी जोडा.');
        exportDialog(true);
        break;
      case 'drive-list':
        btn.disabled = true;
        await showDriveFiles();
        break;
      case 'install':
        if (installPrompt) {
          await installPrompt.prompt();
          installPrompt = null;
          render();
        }
        break;
      case 'check-update':
        if (!swRegistration)
          throw Error('या ब्राउझरमध्ये ऑफलाइन सुविधा तयार झाली नाही. HTTPS / localhost वापरा.');
        await swRegistration.update();
        toast(
          swRegistration.waiting
            ? 'नवीन आवृत्ती उपलब्ध. वरील बॅनर वापरा.'
            : 'अद्यतन तपासले. नवीन आवृत्ती सापडल्यास बॅनर दिसेल.',
        );
        break;
      case 'apply-update':
        if ($('#editor').open) throw Error('उघड्या फॉर्मची माहिती आधी जतन करा.');
        if (swRegistration?.waiting) {
          updating = true;
          swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        break;
    }
  } catch (err) {
    toast(errorText(err), true);
  } finally {
    btn.disabled = false;
  }
});
window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));
window.addEventListener('online', () => {
  if (state) renderShell();
  attemptMonthly();
});
window.addEventListener('offline', () => {
  if (state) renderShell();
  toast('इंटरनेट बंद आहे. कार्ये, यजमान आणि स्थानिक बॅकअप वापरता येतील.');
});
window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  installPrompt = ev;
  if (state && route === 'settings') render();
});
window.addEventListener('data-external-change', async () => {
  try {
    await reloadData();
    if (!$('#editor').open) render();
    toast('दुसऱ्या टॅबमधील माहिती अद्यतनित झाली. उघडा फॉर्म असल्यास पुन्हा तपासा.');
  } catch (err) {
    toast(errorText(err), true);
  }
});
let updating = false;
function updateBanner() {
  const el = $('#update-banner');
  el.hidden = false;
  el.innerHTML = `<span>नवीन आवृत्ती उपलब्ध. उघड्या फॉर्ममधील बदल आधी जतन करा.</span>${action('अद्यतन करा', 'apply-update', { class: 'btn small-btn primary', icon: 'repeat' })}`;
}
async function registerOffline() {
  if (!('serviceWorker' in navigator)) return;
  try {
    swRegistration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    if (swRegistration.waiting) updateBanner();
    swRegistration.addEventListener('updatefound', () => {
      const worker = swRegistration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed') {
          if (navigator.serviceWorker.controller) updateBanner();
          else toast('ऑफलाइन वापरासाठी अॅप तयार आहे.');
        }
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updating) location.reload();
    });
  } catch {
    toast('ऑफलाइन सुविधा तयार झाली नाही. इंटरनेट आणि ब्राउझर तपासा.', true);
  }
}
let monthlyAttempted = '';
async function attemptMonthly() {
  if (
    !state ||
    automaticBusy ||
    $('#editor').open ||
    !navigator.onLine ||
    !authorized() ||
    state.settings.driveSchedule !== 'monthly' ||
    state.lastDrive?.slice(0, 7) === today().slice(0, 7) ||
    monthlyAttempted === today().slice(0, 7)
  )
    return;
  automaticBusy = true;
  monthlyAttempted = today().slice(0, 7);
  try {
    const ok = await driveUpload('', { automatic: true });
    if (ok) {
      render();
      toast('या महिन्याचा Google Drive बॅकअप पूर्ण झाला.');
    }
  } catch (err) {
    toast('मासिक बॅकअप झाला नाही: ' + errorText(err), true);
  } finally {
    automaticBusy = false;
  }
}
async function start() {
  try {
    const { migrated } = await openData();
    persistent = (await navigator.storage?.persisted?.()) || false;
    route = routes.has(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
    render();
    if (migrated) toast('V2 माहिती सुरक्षितपणे उघडली. मूळ स्थानिक नोंद जतन आहे.');
    else if (!state.settings.setupDone) firstSetup();
    registerOffline();
    setInterval(() => {
      attemptMonthly();
      const badge = $('.drive-panel .badge');
      if (badge) {
        badge.textContent = authorized() ? 'या सत्रात जोडलेले' : 'जोडलेले नाही';
        badge.className = 'badge ' + (authorized() ? 'confirmed' : 'tentative');
      }
    }, 60000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) attemptMonthly();
    });
  } catch (err) {
    $('#main').innerHTML =
      `<section class="panel padded startup-error"><h1>दैनंदिनी उघडता आली नाही</h1><p>${e(errorText(err))}</p><p>जुनी स्थानिक माहिती हटवलेली नाही. ब्राउझरचा डेटा साफ करू नका. ब्राउझरची साठवण परवानगी तपासा आणि पुन्हा उघडा.</p><button class="btn primary" onclick="location.reload()">पुन्हा उघडा</button><p>माहितीचे स्वरूप अवैध असल्यास आपल्या V2 बॅकअपची प्रत सुरक्षित ठेवा आणि प्रकल्पाच्या GitHub वर मदत मागा. खाजगी बॅकअप सार्वजनिकपणे जोडू नका.</p></section>`;
  }
}
start();
