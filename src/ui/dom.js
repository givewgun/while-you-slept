// Tiny DOM helpers, and the one that turns {P12|Name} into something you can press.
export function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const k in props || {}) { const v = props[k]; if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
  add(e, kids); return e;
}
function add(e, kids) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(e, k); else e.append(k); } }
export function rich(text) { // names in a line of history become links
  const f = document.createDocumentFragment(); let last = 0; for (const m of text.matchAll(/\{([A-Z])(\d+)\|([^}]*)\}/g)) { f.append(text.slice(last, m.index)); f.append(ref(m[1] + m[2], m[3])); last = m.index + m[0].length; } f.append(text.slice(last)); return f;
}
// not a <button>: a browser lays one of those out as a solid block, so the comma after a name falls on to the next line
export const ref = (id, name, cls = '') => h('span.ref.r' + id[0] + cls, { 'data-ref': id, role: 'button', tabindex: '0' }, name);
globalThis.document?.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('span.ref')) { e.preventDefault(); e.stopPropagation(); e.target.click(); } }, true);
