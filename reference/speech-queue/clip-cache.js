/* Optional IndexedDB clip cache for SpeechQueue.
 *
 *   const cache = createClipCache();
 *   const queue = new SpeechQueue({ synthesize, cache });
 *
 * Clips live in one store and their sizes/timestamps in a small index beside
 * them, so trimming never has to pull megabytes of audio back into memory.
 */

const DEFAULT_DB = 'speech-queue-clips';
const CLIPS = 'clips';
const META = 'meta';

function openDb(name) {
  return new Promise(resolve => {
    let request;
    try { request = indexedDB.open(name, 2); } catch { resolve(null); return; }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CLIPS)) db.createObjectStore(CLIPS, { keyPath: 'key' });
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  }).catch(() => null);
}

function request(db, storeName, mode, method, arg) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, mode);
      const req = tx.objectStore(storeName)[method](arg);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.onabort = () => reject(tx.error);
    } catch (err) { reject(err); }
  });
}

export function createClipCache({
  dbName = DEFAULT_DB,
  maxBytes = 80 * 1024 * 1024,
  maxAgeMs = 30 * 24 * 60 * 60 * 1000,
  writeGapMs = 120,
} = {}) {
  let dbPromise = null;
  let chain = Promise.resolve();
  let pending = 0;

  async function trim(db) {
    let metas;
    try { metas = await request(db, META, 'readonly', 'getAll'); } catch { return; }
    if (!Array.isArray(metas) || !metas.length) return;
    const now = Date.now();
    let total = metas.reduce((sum, meta) => sum + (meta.bytes || 0), 0);
    const doomed = metas.filter(meta => !meta.usedAt || now - meta.usedAt > maxAgeMs);
    if (total > maxBytes || doomed.length) {
      const live = metas.filter(meta => !doomed.includes(meta))
        .sort((a, b) => (a.usedAt || 0) - (b.usedAt || 0));
      for (const meta of live) {
        if (total <= maxBytes) break;
        doomed.push(meta);
        total -= meta.bytes || 0;
      }
    }
    if (!doomed.length) return;
    try {
      const tx = db.transaction([CLIPS, META], 'readwrite');
      for (const meta of doomed) {
        tx.objectStore(CLIPS).delete(meta.key);
        tx.objectStore(META).delete(meta.key);
      }
    } catch {}
  }

  return {
    async get(key) {
      const db = await (dbPromise || (dbPromise = openDb(dbName)));
      if (!db) return null;
      try {
        const meta = await request(db, META, 'readonly', 'get', key);
        if (!meta) return null;
        if (meta.usedAt && Date.now() - meta.usedAt > maxAgeMs) return null;
        const record = await request(db, CLIPS, 'readonly', 'get', key);
        if (!record?.blob) return null;
        // Only the tiny metadata row is rewritten when a clip is reused.
        Promise.resolve(request(db, META, 'readwrite', 'put', { ...meta, usedAt: Date.now() })).catch(() => {});
        return { blob: record.blob };
      } catch {
        return null;
      }
    },

    set(key, blob) {
      if (!key || !blob?.size) return Promise.resolve();
      if (pending >= 8) return Promise.resolve();
      pending++;
      chain = chain.then(async () => {
        const db = await (dbPromise || (dbPromise = openDb(dbName)));
        if (!db) return;
        try {
          const tx = db.transaction([CLIPS, META], 'readwrite');
          tx.objectStore(CLIPS).put({ key, blob });
          tx.objectStore(META).put({ key, bytes: blob.size, usedAt: Date.now() });
          await new Promise((resolve, reject) => {
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
          await trim(db);
        } catch {}
        await new Promise(resolve => setTimeout(resolve, writeGapMs));
      }).catch(() => {}).finally(() => { pending--; });
      return chain;
    },

    async clear() {
      const db = await (dbPromise || (dbPromise = openDb(dbName)));
      if (!db) return;
      try {
        const tx = db.transaction([CLIPS, META], 'readwrite');
        tx.objectStore(CLIPS).clear();
        tx.objectStore(META).clear();
      } catch {}
    },
  };
}
