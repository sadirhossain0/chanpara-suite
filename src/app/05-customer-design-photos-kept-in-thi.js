/* ================= customer design photos (kept in this browser's file store) ================= */
const FILES = {
  db: null, cache: new Map(),
  open() { return new Promise(res => { try { const r = indexedDB.open('chanpara-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('designs', { keyPath: 'id' }); r.onsuccess = () => { this.db = r.result; res(); }; r.onerror = () => res(); r.onblocked = () => res(); } catch (e) { res(); } }); },
  loadAll() { return new Promise(res => { if (!this.db) return res(); try { const q = this.db.transaction('designs').objectStore('designs').getAll(); q.onsuccess = () => { (q.result || []).forEach(d => this.cache.set(d.id, d)); res(); }; q.onerror = () => res(); } catch (e) { res(); } }); },
  put(d) { this.cache.set(d.id, d); try { this.db && this.db.transaction('designs', 'readwrite').objectStore('designs').put(d); } catch (e) {} },
  get(id) { if (String(id).startsWith('art:')) { const k = id.slice(4); return { id, art: k, caption: { sofa: 'Sofa design', dining: 'Dining set design', door: 'Door carving sketch', khat: 'Headboard carving' }[k] || 'Design' }; } return this.cache.get(id); }
};
function designThumb(id, cls = 'dz') {
  const d = FILES.get(id); if (!d) return '';
  const inner = d.art ? `<span class="dart" style="background-image:url('${woodTex('aam', 'plank', 240, 180)}')">${ART.item(d.art)}</span>` : `<img src="${d.data}" alt="${esc(d.caption || 'Customer design')}">`;
  return `<figure class="${cls}" data-design="${esc(id)}">${inner}${d.caption ? `<figcaption>${esc(d.caption)}</figcaption>` : ''}</figure>`;
}
