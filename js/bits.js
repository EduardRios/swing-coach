// Small pieces every screen uses.
export const $ = id => document.getElementById(id);
export function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.flat().filter(k => k != null && k !== false)); return e; }
// Puts new pieces in a box, without the ones that are not there.
export const fill = (e, ...kids) => e.replaceChildren(...kids.flat().filter(k => k != null && k !== false));
export function button(cls, text, onclick) { const b = el('button', cls, text); b.onclick = onclick; return b; }
// A row of choices where one is always on: [[value, label]]
export function pick(options, value, onPick, name) {
  const box = el('div', 'pick', options.map(([v, label]) => { const b = button('', label, () => { mark(v); onPick(v); }); b.dataset.v = v; return b; })), mark = v => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
  box.setAttribute('role', 'group'); if (name) box.setAttribute('aria-label', name); mark(value); return box;
}
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, at = {}, ...kids) { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; }
export const icon = (d, cls = '') => svg('svg', { viewBox: '0 0 24 24', class: `ic ${cls}`, 'aria-hidden': true }, svg('path', { d }));
export const I = { next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14', list: 'M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1', prev: 'M18 6l-9 6 9 6zM6 6v12', skip: 'M6 6l9 6-9 6zM18 6v12', end: 'M5 12.5l4.5 4.5L19 7.5', upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', cam: 'M4 7h11v10H4zM15 10l5-3v10l-5-3z', help: 'M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2M12 17.5v.1', again: 'M4 11a8 8 0 1 1 2.4 6.4M4 5v6h6', quiet: 'M4 9.5v5h4l5 4v-13l-5 4zM17 9.5l5 5M22 9.5l-5 5', sound: 'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', share: 'M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8', yes: 'M5 12.5l4.5 4.5L19 7.5', no: 'M6.5 6.5l11 11M17.5 6.5l-11 11', body: 'M12 7.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM12 9v6M7 11h10M12 15l-3 6M12 15l3 6', film: 'M4 6h11v12H4zM15 10l5-3v10l-5-3z', save: 'M12 4v11M8 11.5l4 4 4-4M5 20h14', plane: 'M4 12l16-7-6 15-3-6z' };
// The three marks. They differ in shape too, not only in colour.
export function mark(kind) { return el('i', `mk ${kind}`, kind === 'yes' ? '✓' : kind === 'no' ? '✕' : kind === 'maybe' ? '?' : ''); }
export const big = x => x.replace(/^./, c => c.toUpperCase()), small = x => x.replace(/^./, c => c.toLowerCase());
export function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 6500); }
// One dot per swing, oldest first.
export function dots(list) { const e = el('span', 'dots', list.map(x => el('i', x ? 'no' : 'yes'))); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `Oldest to newest: ${list.map(x => x ? 'mistake' : 'good').join(', ')}`); return e; }
export const dayOf = id => { const d = new Date(id), t = new Date(), y = new Date(); y.setDate(y.getDate() - 1); return d.toDateString() === t.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); };
export const clock = id => new Date(id).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// A panel that slides up from the bottom.
export function sheet(...kids) { const d = $('sheet'); d.replaceChildren(el('div', 'grab'), ...kids); d.onclick = e => { if (e.target === d) d.close(); }; if (!d.open) d.showModal(); return () => d.close(); }
