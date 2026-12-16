// Stand-in for every firebase/* module when the app runs with `npm run demo`
// (see vite.config.js). Same calls, but the "database" is this browser's
// localStorage, seeded with made-up games. Nothing can reach the real
// project, and the real build never includes this file. Two tabs stay in sync
// through the storage event, like two devices at the table.
import { seed } from './seed.js';

const KEY = 'fiveCrowns_demoDb';
const listeners = new Set();
const DELETE = { __delete: true };
const NOW = { __now: true };

function read() {
  const raw = localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  const fresh = seed();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}
function write(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
  listeners.forEach((fn) => fn());
}
window.addEventListener('storage', (e) => e.key === KEY && listeners.forEach((fn) => fn()));

// ?offline in the demo URL acts like a dead connection: the cache is empty
// and nothing can be saved, the way Firestore behaves with no Wi-Fi.
const offline = () => new URLSearchParams(window.location.search).has('offline');
function requireNetwork() {
  if (offline()) throw Object.assign(new Error('Failed to get document because the client is offline.'), { code: 'unavailable' });
}

const stamp = (ms) => ({ toMillis: () => ms, toDate: () => new Date(ms) });
const pack = (fields, before = {}) => {
  const out = { ...before };
  for (const [k, v] of Object.entries(fields)) {
    if (v === DELETE) delete out[k];
    else if (v === NOW) out[k] = { ms: Date.now() };
    else out[k] = v?.toMillis ? { ms: v.toMillis() } : v;
  }
  return out;
};
const unpack = (d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v && typeof v === 'object' && 'ms' in v ? stamp(v.ms) : v]));

export const initializeApp = () => ({});
export const initializeAppCheck = () => {};
export class ReCaptchaEnterpriseProvider {}
export const getFirestore = () => ({});
export const connectFirestoreEmulator = () => {};
export const serverTimestamp = () => NOW;
export const deleteField = () => DELETE;

export const collection = (_db, name) => ({ name });
export const doc = (_db, name, id) => ({ name, id });

function snapDoc({ name, id }) {
  const data = offline() ? undefined : read()[name]?.[id];
  return { id, exists: () => Boolean(data), data: () => data && unpack(data), metadata: { fromCache: offline() } };
}
function snapQuery({ name }) {
  return { docs: offline() ? [] : Object.keys(read()[name] ?? {}).map((id) => snapDoc({ name, id })), metadata: { fromCache: offline() } };
}
const snap = (ref) => (ref.id ? snapDoc(ref) : snapQuery(ref));

export async function setDoc(ref, fields, { merge = false } = {}) {
  requireNetwork();
  const data = read();
  data[ref.name] ??= {};
  data[ref.name][ref.id] = pack(fields, merge ? data[ref.name][ref.id] : {});
  write(data);
}
export function onSnapshot(ref, ...args) {
  const onNext = args.find((a) => typeof a === 'function');
  const fire = () => onNext(snap(ref));
  listeners.add(fire);
  const id = setTimeout(fire, 60);
  return () => {
    clearTimeout(id);
    listeners.delete(fire);
  };
}
export async function runTransaction(_db, fn) {
  requireNetwork();
  const data = read();
  let changed = false;
  const put = (ref, value) => {
    changed = true;
    data[ref.name] ??= {};
    if (value) data[ref.name][ref.id] = value;
    else delete data[ref.name][ref.id];
  };
  await fn({
    get: async (ref) => snapDoc(ref),
    set: (ref, fields) => put(ref, pack(fields)),
    update: (ref, fields) => put(ref, pack(fields, data[ref.name][ref.id])),
    delete: (ref) => put(ref, null),
  });
  if (changed) write(data);
}

// Photos: kept as data URLs on the fake storage ref.
const PHOTOS = 'fiveCrowns_demoPhotos';
const photos = () => JSON.parse(localStorage.getItem(PHOTOS) ?? '{}');
export const getStorage = () => ({});
export const ref = (_storage, path) => ({ path });
export async function uploadBytes({ path }, blob) {
  const url = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
  localStorage.setItem(PHOTOS, JSON.stringify({ ...photos(), [path]: url }));
}
export const getDownloadURL = async ({ path }) => photos()[path];
export async function deleteObject({ path }) {
  const all = photos();
  delete all[path];
  localStorage.setItem(PHOTOS, JSON.stringify(all));
}
