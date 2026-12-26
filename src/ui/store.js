// IndexedDB: saved sounds, songs, and imported amp/cab files.
const db = new Promise((resolve, reject) => {
  const r = indexedDB.open('studio-guitare', 1);
  r.onupgradeneeded = () => ['presets', 'songs', 'files'].forEach(s => r.result.createObjectStore(s, {keyPath: 'id'}));
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function run(store, mode, fn) {
  const tx = (await db).transaction(store, mode), req = fn(tx.objectStore(store));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
export const put = (store, value) => run(store, 'readwrite', s => s.put(value));
export const get = (store, id) => run(store, 'readonly', s => s.get(id));
export const all = store => run(store, 'readonly', s => s.getAll());
export const del = (store, id) => run(store, 'readwrite', s => s.delete(id));
