// Dreams are too big for localStorage, so they live in IndexedDB, with a fallback that at least lasts the session.
let db; const mem = {};
const open = () => db || (db = new Promise((ok, no) => { try { const r = indexedDB.open('while-you-slept', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }));
const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export async function get(k) { try { return await run('readonly', s => s.get(k)); } catch { return mem[k]; } }
export async function put(k, v) { mem[k] = v; try { await run('readwrite', s => s.put(v, k)); return true; } catch { return false; } }
export async function del(k) { delete mem[k]; try { await run('readwrite', s => s.delete(k)); } catch { /* memory copy is already gone */ } }
