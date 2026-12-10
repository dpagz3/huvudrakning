import { newState, parseBackup } from './state.js';

const open = () => new Promise((yes, no) => {
  const r = indexedDB.open('huvudrakning', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => yes(r.result);
  r.onerror = r.onblocked = () => no(r.error);
});
const run = (db, mode, f) => new Promise((yes, no) => {
  const t = db.transaction('kv', mode), q = f(t.objectStore('kv'));
  t.oncomplete = () => yes(q.result);
  t.onerror = t.onabort = () => no(t.error);
});

/** Öppnar lagringen. Går det inte fungerar appen ändå, men canSave är false. */
export async function openStore() {
  try {
    const db = await open();
    const raw = await run(db, 'readonly', s => s.get('state'));
    let state = raw ? parseBackup(raw) : newState();
    if (!state) { // Oläsliga data sparas undan i stället för att skrivas över.
      await run(db, 'readwrite', s => s.put(raw, 'unreadable-' + Date.now()));
      state = newState();
    }
    navigator.storage?.persist?.().catch(() => {});
    const store = { state, canSave: true };
    store.save = s => run(db, 'readwrite', o => o.put(JSON.stringify(s), 'state')).catch(() => { store.canSave = false; });
    return store;
  } catch {
    return { state: newState(), canSave: false, save: async () => {} };
  }
}
