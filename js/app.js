// Teacher app shell: sidebar, hash router, live refresh when the student view changes data.
import { state, save, whoami, isOnline } from './store.js';
import { icon, logo, esc } from './ui.js';

if (!whoami.teacher) {
  // The server only trusts the teacher's own computer; send everyone else to the student page.
  location.replace('exam.html');
  throw new Error('Teacher dashboard opens only on the teacher computer');
}
// The server knows this computer's real network address: that is the one students need.
if (state.settings.address !== whoami.lan || state.settings.port !== whoami.port) {
  Object.assign(state.settings, { address: whoami.lan, port: whoami.port });
  save();
}
import * as overview from './pages/overview.js';
import * as exams from './pages/exams.js';
import * as questions from './pages/questions.js';
import * as students from './pages/students.js';
import * as lab from './pages/lab.js';
import * as results from './pages/results.js';
import * as settings from './pages/settings.js';

const ROUTES = {
  overview: ['Overview', overview],
  exams: ['Examinations', exams],
  questions: ['Question Bank', questions],
  students: ['Students', students],
  lab: ['Computer Lab', lab],
  results: ['Results & Reports', results],
  settings: ['Settings', settings],
};

const sidebar = document.getElementById('sidebar');
const host = document.getElementById('page');
const app = document.querySelector('.app');

function drawSidebar(current) {
  const live = state.exams.filter((e) => e.status === 'active').length;
  const link = (key) => `<a href="#/${key}"${key === current ? ' aria-current="page"' : ''}>${icon(key)}<span>${ROUTES[key][0]}</span>
    ${key === 'exams' && live ? `<span class="nav-live" title="${live} active">${live}</span>` : ''}</a>`;
  const { settings: s } = state;
  sidebar.innerHTML = `
    <div class="brand">${logo()}<div>Thread Exam<small>${esc(s.school)}</small></div></div>
    <nav class="nav">${['overview', 'exams', 'questions', 'students'].map(link).join('')}
      <div class="nav-label">Lab</div>${['lab', 'results'].map(link).join('')}
      <div class="nav-label">System</div>${link('settings')}</nav>
    <div class="sidebar-foot">
      <div class="server${isOnline() ? '' : ' offline'}"><span class="pulse"></span><div><strong>${isOnline() ? 'Server running' : 'Reconnecting…'}</strong><span class="mono">${esc(s.address)}:${esc(s.port)}</span></div></div>
      <a class="student-link" href="exam.html" target="_blank" rel="noopener">${icon('lab', 15)} Open student view ${icon('arrow', 14)}</a>
    </div>`;
}

function route() {
  const [path = '', qs = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const key = ROUTES[path] ? path : 'overview';
  const [title, page] = ROUTES[key];
  drawSidebar(key);
  document.title = `${title} · Thread Exam`;
  document.querySelector('.topbar-title').textContent = title;
  // A fresh element per page so no page inherits another page's listeners.
  const el = document.createElement('div');
  el.className = 'page';
  host.replaceChildren(el);
  page.render(el, new URLSearchParams(qs));
  if (qs) history.replaceState(null, '', `#/${key}`); // one-off actions like ?new=1 should not replay on refresh
  app.classList.remove('nav-open');
}

// Pages call this after changing data that the sidebar shows (e.g. active exam count).
export const refreshSidebar = () => drawSidebar(location.hash.replace(/^#\/?/, '').split('?')[0] || 'overview');

document.querySelector('[data-nav-open]').innerHTML = icon('menu', 18);
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-nav-open]')) app.classList.add('nav-open');
  if (e.target.closest('[data-nav-close]')) app.classList.remove('nav-open');
});
window.addEventListener('hashchange', route);
// Students' computers change the shared data: redraw live, unless the teacher is typing.
addEventListener('remote-change', () => {
  if (document.activeElement?.closest('input, select, textarea')) return refreshSidebar();
  const y = scrollY;
  route();
  scrollTo(0, y);
});
addEventListener('connection', refreshSidebar);
route();
