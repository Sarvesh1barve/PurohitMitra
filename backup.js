import { tr, html, locale, language, setLanguage, labels, categoryLabel } from './i18n.js';
import { state, VERSION, migrate, validate, change } from './data.js';
import { download } from './domain.js';
const enc = new TextEncoder(),
  dec = new TextDecoder();
const MAX_BYTES = 20 * 1024 * 1024;
const base64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};
function un64(s, max = MAX_BYTES * 2) {
  if (typeof s !== 'string' || s.length > max || !/^[A-Za-z0-9+/]*={0,2}$/.test(s))
    throw Error(tr('अवैध संरक्षित फाईल.'));
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function key(password, salt) {
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
export function portable(source = state) {
  const {
    version,
    bookings,
    people,
    categories,
    blocks,
    expenses,
    series,
    panchNotes,
    settings,
    lastExport,
    lastDrive,
    updatedAt,
  } = source;
  return {
    format: 'purohit-mitra',
    version,
    exportedAt: new Date().toISOString(),
    bookings,
    people,
    categories,
    blocks,
    expenses,
    series,
    panchNotes,
    settings: {
      name: settings.name,
      city: settings.city,
      workStart: settings.workStart,
      workEnd: settings.workEnd,
      buffer: settings.buffer,
      hideMoney: settings.hideMoney,
      setupDone: settings.setupDone,
      driveClient: settings.driveClient,
      driveSchedule: settings.driveSchedule,
      language: settings.language || 'mr',
    },
    lastExport,
    lastDrive,
    updatedAt,
    driveSeen: [],
    revision: 0,
  };
}
export async function encodeBackup(password = '', source = state) {
  const plain = JSON.stringify(portable(source), null, 2);
  if (!password) return plain;
  if (password.length < 8) throw Error(tr('पासवर्ड किमान ८ अक्षरांचा असावा.'));
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await key(password, salt),
    enc.encode(plain),
  );
  return JSON.stringify({
    format: 'purohit-mitra-encrypted',
    version: 1,
    encrypted: true,
    iterations: 600000,
    salt: base64(salt),
    iv: base64(iv),
    data: base64(new Uint8Array(data)),
  });
}
export function isEncrypted(text) {
  const x = JSON.parse(text);
  return x?.encrypted === true;
}
export async function decodeBackup(text, password = '') {
  if (typeof text !== 'string' || enc.encode(text).length > MAX_BYTES)
    throw Error(tr('फाईल २० MB पेक्षा लहान असावी.'));
  let x;
  try {
    x = JSON.parse(text);
  } catch {
    throw Error(tr('ही वाचता येणारी JSON बॅकअप फाईल नाही.'));
  }
  if (x?.encrypted) {
    if (!password) throw Error(tr('हा बॅकअप उघडण्यासाठी पासवर्ड द्या.'));
    if (
      x.format &&
      (x.format !== 'purohit-mitra-encrypted' || x.version !== 1 || x.iterations !== 600000)
    )
      throw Error(tr('या संरक्षित बॅकअपची आवृत्ती समर्थित नाही.'));
    const salt = un64(x.salt, 64),
      iv = un64(x.iv, 64),
      data = un64(x.data);
    if (salt.length !== 16 || iv.length !== 12) throw Error(tr('अवैध संरक्षित फाईल.'));
    try {
      x = JSON.parse(
        dec.decode(
          await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(password, salt), data),
        ),
      );
    } catch {
      throw Error(tr('पासवर्ड चुकला आहे किंवा फाईल खराब झाली आहे. माहिती बदललेली नाही.'));
    }
  }
  if (![1, 2, VERSION].includes(x?.version))
    throw Error(tr('बॅकअपची आवृत्ती समर्थित नाही. V1, V2 किंवा V3 फाईल वापरा.'));
  const migrated = migrate(x);
  migrated.driveSeen = [];
  migrated.settings.driveSchedule = 'manual';
  migrated.settings.setupDone = true;
  return validate(migrated);
}
export async function exportLocal(password = '') {
  const timestamp = new Date().toISOString();
  const data = await encodeBackup(password, { ...state, lastExport: timestamp });
  download(`PurohitMitra-${timestamp.slice(0, 10)}${password ? '-protected' : ''}.json`, data);
  await change((s) => {
    s.lastExport = timestamp;
  });
}
export async function restoreBackup(candidate) {
  validate(candidate);
  await change(
    (s) => {
      const revision = s.revision;
      Object.assign(s, structuredClone(candidate));
      s.revision = revision;
    },
    { restore: true },
  );
}
let token = null,
  expires = 0,
  client = null,
  clientId = '',
  loading,
  pendingAuth = null;
export const authorized = () => !!token && Date.now() < expires;
export function disconnect() {
  if (token && window.google?.accounts?.oauth2)
    window.google.accounts.oauth2.revoke(token, () => {});
  token = null;
  expires = 0;
  client = null;
}
export async function prepareGoogle() {
  if (!state.settings.driveClient)
    throw Error(tr('आधी Google OAuth Client ID जतन करा. मदतीमधील सूचना पहा.'));
  if (!navigator.onLine) throw Error(tr('Google Drive साठी इंटरनेट आवश्यक आहे.'));
  if (!window.google?.accounts?.oauth2) {
    if (!loading)
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        const timer = setTimeout(() => {
          loading = null;
          script.remove();
          reject(Error(tr('Google प्रतिसाद मिळाला नाही. पुन्हा प्रयत्न करा.')));
        }, 20000);
        script.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        script.onerror = () => {
          clearTimeout(timer);
          loading = null;
          script.remove();
          reject(Error(tr('Google जोडणी अयशस्वी. इंटरनेट तपासा.')));
        };
        document.head.append(script);
      });
    await loading;
  }
  if (!client || clientId !== state.settings.driveClient) {
    token = null;
    clientId = state.settings.driveClient;
    client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: (r) => {
        if (!pendingAuth) return;
        if (r.error || !r.access_token) {
          pendingAuth.reject(Error(tr('Google परवानगी मिळाली नाही. पुन्हा जोडा.')));
          pendingAuth = null;
          return;
        }
        if (
          !window.google.accounts.oauth2.hasGrantedAllScopes(
            r,
            'https://www.googleapis.com/auth/drive.file',
          )
        ) {
          pendingAuth.reject(Error(tr('फक्त या अॅपच्या फाईलसाठी Drive परवानगी आवश्यक आहे.')));
          pendingAuth = null;
          return;
        }
        token = r.access_token;
        expires = Date.now() + (Number(r.expires_in) - 60) * 1000;
        pendingAuth.resolve();
        pendingAuth = null;
      },
      error_callback: () => {
        pendingAuth?.reject(Error(tr('Google खिडकी बंद झाली किंवा अडवली गेली. पुन्हा जोडा.')));
        pendingAuth = null;
      },
    });
  }
}
export function connectGoogle() {
  if (!client) throw Error(tr('प्रथम Google जोडणी तयार करा.'));
  return new Promise((resolve, reject) => {
    if (pendingAuth) {
      reject(Error(tr('Google जोडणी सुरू आहे. Google ची खिडकी तपासा.')));
      return;
    }
    pendingAuth = { resolve, reject };
    client.requestAccessToken({ prompt: 'select_account' });
  });
}
async function api(path, options = {}) {
  if (!authorized()) throw Error(tr('Google जोडणी संपली आहे. पुन्हा Google जोडा.'));
  const r = await fetch(`https://www.googleapis.com/${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
    signal: AbortSignal.timeout(45000),
  });
  if (!r.ok) {
    if (r.status === 401) {
      token = null;
      expires = 0;
    }
    throw Error(
      r.status === 401
        ? tr('Google जोडणी संपली. पुन्हा जोडा.')
        : html`Google Drive विनंती अयशस्वी (${r.status}). पुन्हा प्रयत्न करा.`,
    );
  }
  return r;
}
export async function driveFiles() {
  const q =
    "trashed = false and (appProperties has { key='purohitMitra' and value='3' } or name='PurohitMitra_Backup.json')";
  const r = await api(
    `drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,size),nextPageToken&orderBy=modifiedTime%20desc&pageSize=100`,
  );
  return (await r.json()).files || [];
}
export function remoteConflict(files) {
  return (
    files.length > 0 &&
    !state.driveSeen.some((m) => m.id === files[0].id && m.modifiedTime === files[0].modifiedTime)
  );
}
export async function driveUpload(password = '', { confirmConflict, automatic = false } = {}) {
  const files = await driveFiles();
  if (remoteConflict(files)) {
    if (automatic) throw Error(tr('Drive मध्ये न पाहिलेला बॅकअप आहे. स्वतः तपासून बॅकअप घ्या.'));
    if (!(await confirmConflict?.(files[0]))) return false;
  }
  const timestamp = new Date().toISOString(),
    payload = await encodeBackup(password),
    boundary = `mitra_${crypto.randomUUID()}`;
  if (enc.encode(payload).length > 4 * 1024 * 1024)
    throw Error(tr('हा बॅकअप मोठा आहे. स्थानिक फाईल डाउनलोड करून Drive मध्ये स्वतः जतन करा.'));
  const meta = {
    name: `PurohitMitra-${timestamp.replace(/[:.]/g, '-')}.json`,
    mimeType: 'application/json',
    appProperties: { purohitMitra: '3' },
  };
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${payload}\r\n--${boundary}--`;
  const r = await api('upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime', {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  const created = await r.json();
  if (!created.id || !created.modifiedTime)
    throw Error(tr('Drive ने अपलोडची खात्री दिली नाही. Drive स्वतः तपासा.'));
  await change((s) => {
    s.lastDrive = new Date().toISOString();
    s.driveSeen = [
      { id: created.id, modifiedTime: created.modifiedTime },
      ...files.map((f) => ({ id: f.id, modifiedTime: f.modifiedTime })),
    ].slice(0, 100);
  });
  return true;
}
export async function driveRead(file) {
  if (!/^[\w-]+$/.test(file.id)) throw Error(tr('अवैध Drive फाईल.'));
  if (Number(file.size) > MAX_BYTES) throw Error(tr('फाईल २० MB पेक्षा लहान असावी.'));
  const r = await api(`drive/v3/files/${file.id}?alt=media`);
  return r.text();
}
