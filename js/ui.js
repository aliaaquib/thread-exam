// Shared UI building blocks: icons, badges, modal, confirm, toast, formatting, import dialog.
import { readSheet, writeSheet } from './xlsx.js';

const ICONS = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  exams: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  questions: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  students: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  lab: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  results: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  settings: '<path d="M20 7h-9M14 17H4"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  edit: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="M7 4.5v15a.5.5 0 0 0 .77.42l11.5-7.5a.5.5 0 0 0 0-.84L7.77 4.08A.5.5 0 0 0 7 4.5Z"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14 0M1.5 9a16 16 0 0 1 21 0M8.5 16.1a6 6 0 0 1 7 0M12 20h.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};

export const icon = (name, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;

export const logo = (size = 28) =>
  `<span class="logo" style="width:${size}px;height:${size}px"><svg width="${size * 0.6}" height="${size * 0.6}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 6h14M12 6v13"/><path d="M8.5 19c2-1.6 5-1.6 7 0" opacity=".55"/></svg></span>`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const STATUS = { draft: 'Draft', scheduled: 'Scheduled', active: 'Active', completed: 'Completed' };
export const PC_STATUS = { available: 'Available', connected: 'In lobby', 'in-exam': 'In exam', completed: 'Completed' };
export const badge = (status, label = STATUS[status] ?? PC_STATUS[status]) => `<span class="badge s-${status}">${esc(label)}</span>`;

/** An active exam is first open for joining (lobby), then running once the teacher starts it. */
export const examBadge = (e) => (e.status === 'active' && !e.startedAt ? badge('lobby', 'Lobby open') : badge(e.status));

export const LETTERS = ['A', 'B', 'C', 'D'];

const TINTS = 5;
export function avatar(name, size = '') {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const tint = [...name].reduce((h, c) => h + c.charCodeAt(0), 0) % TINTS;
  return `<span class="avatar t${tint} ${size}" aria-hidden="true">${esc(initials)}</span>`;
}

export const pageHead = (title, sub, actions = '') =>
  `<header class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`;

export const empty = (iconName, title, text = '', action = '') =>
  `<div class="empty"><span class="empty-icon">${icon(iconName, 20)}</span><strong>${title}</strong>${text ? `<p>${text}</p>` : ''}${action}</div>`;

export const option = (value, current, label = value) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;

export const pctClass = (p, pass) => (p >= 80 ? 'good' : p >= pass ? 'ok' : 'low');

// ---------- formatting ----------
const dfmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const tfmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
export const fmtDate = (d) => dfmt.format(new Date(d));
export const fmtTime = (d) => tfmt.format(new Date(d));
export const fmtDateTime = (d) => `${fmtDate(d)}, ${fmtTime(d)}`;
export const fmtDur = (sec) => `${Math.floor(sec / 60)}m ${String(Math.round(sec % 60)).padStart(2, '0')}s`;
export function ago(d) {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  return days === 1 ? 'yesterday' : `${days}d ago`;
}
const p2 = (n) => String(n).padStart(2, '0');
export const dateInput = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const timeInput = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;

// ---------- modal ----------
/**
 * Opens a native <dialog> wrapping a form. onSubmit(formData, intent, form) runs on submit;
 * return false to keep the dialog open. intent is "primary" or "secondary".
 */
export function modal({ title, subtitle = '', body, submit, secondary, danger = false, size = '', cancel = 'Cancel', foot = '', onSubmit, onMount, onClose }) {
  const d = document.createElement('dialog');
  d.className = `modal ${size}`;
  d.innerHTML = `<form class="modal-card" tabindex="-1" autofocus>
    <div class="modal-head"><div><h2>${esc(title)}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
      <button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Close">${icon('x')}</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot">${foot ? `<div class="left">${foot}</div>` : ''}
      <button type="button" class="btn" data-close>${submit ? cancel : 'Close'}</button>
      ${secondary ? `<button class="btn" value="secondary">${secondary}</button>` : ''}
      ${submit ? `<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="primary">${submit}</button>` : ''}
    </div></form>`;
  document.body.append(d);
  const form = d.querySelector('form');
  d.addEventListener('close', () => { d.remove(); onClose?.(); });
  // Backdrop click closes read-only dialogs only, so typed work is never lost by a stray click.
  d.addEventListener('click', (e) => { if (e.target.closest('[data-close]') || (!submit && e.target === d)) d.close(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (onSubmit?.(new FormData(form), e.submitter?.value || 'primary', form) !== false) d.close();
  });
  d.showModal();
  onMount?.(d, form);
  return { el: d, form, close: () => d.close() };
}

export const confirmDialog = ({ title, message, confirm = 'Delete', danger = true }) =>
  new Promise((resolve) => {
    let ok = false;
    modal({ title, size: 'sm', submit: confirm, danger, body: `<p class="muted m0">${message}</p>`, onSubmit: () => { ok = true; }, onClose: () => resolve(ok) });
  });

// ---------- toast ----------
let box;
export function toast(message, kind = 'ok') {
  if (!box) {
    box = Object.assign(document.createElement('div'), { className: 'toasts', popover: 'manual' });
    document.body.append(box);
  }
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.setAttribute('role', 'status');
  t.innerHTML = `${icon(kind === 'error' ? 'alert' : 'check', 15)}<span>${esc(message)}</span>`;
  box.append(t);
  // Re-open so the toasts sit above any dialog that opened after them.
  if (box.matches(':popover-open')) box.hidePopover();
  box.showPopover();
  setTimeout(() => {
    t.remove();
    if (!box.children.length && box.matches(':popover-open')) box.hidePopover();
  }, 3200);
}

// ---------- files ----------
export function download(blob, filename) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Excel/CSV import with template download, preview and per-row errors. parse(rows) → { items, errors }. */
export function importDialog({ title, noun, columns, sample, parse, onImport }) {
  let items = [];
  modal({
    title, submit: 'Import',
    subtitle: 'Upload an Excel file (.xlsx) or a CSV. The first row must hold the column names.',
    body: `<div class="import-cols"><span class="label">Columns</span><div class="chips">${columns.map((c) => `<span class="tag">${esc(c)}</span>`).join('')}</div>
        <button type="button" class="link" data-template>${icon('download', 14)} Download template</button></div>
      <label class="drop"><input type="file" class="sr" name="file" accept=".xlsx,.csv">${icon('upload', 20)}
        <strong>Choose a file</strong><span class="faint">or drag it here · .xlsx or .csv</span></label>
      <div data-preview></div>`,
    onMount(d, form) {
      const submit = form.querySelector('[value=primary]');
      const drop = form.querySelector('.drop'), preview = form.querySelector('[data-preview]');
      submit.disabled = true;
      form.querySelector('[data-template]').onclick = () => download(writeSheet([columns, ...sample], noun), `${noun.replace(/\s+/g, '-')}-template.xlsx`);
      const handle = async (file) => {
        if (!file) return;
        try {
          const parsed = parse(await readSheet(file));
          items = parsed.items;
          const { errors } = parsed;
          preview.innerHTML = `<div class="notice ${items.length ? 'ok' : 'error'}">${icon(items.length ? 'check' : 'alert')}
            <div><strong>${items.length ? `${plural(items.length, noun.replace(/s$/, ''))} ready to import` : 'Nothing to import'}</strong>
            <span class="faint">${esc(file.name)}</span>
            ${errors.length ? `<ul>${errors.slice(0, 5).map((e) => `<li>${esc(e)}</li>`).join('')}${errors.length > 5 ? `<li>…and ${errors.length - 5} more</li>` : ''}</ul>` : ''}</div></div>`;
        } catch (err) {
          items = [];
          preview.innerHTML = `<div class="notice error">${icon('alert')}<div><strong>Could not read this file</strong><span class="faint">${esc(err.message)}</span></div></div>`;
        }
        submit.disabled = !items.length;
      };
      form.elements.file.onchange = (e) => handle(e.target.files[0]);
      drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
      drop.ondragleave = () => drop.classList.remove('over');
      drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); handle(e.dataTransfer.files[0]); };
    },
    onSubmit() {
      onImport(items);
      toast(`${plural(items.length, noun.replace(/s$/, ''))} imported`);
    },
  });
}

export const str = (v) => String(v ?? '').trim();
