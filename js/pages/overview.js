import { state, classes, resultRow, examEnd, examStage, labCounts } from '../store.js';
import { icon, esc, badge, examBadge, pageHead, fmtDate, fmtTime, ago, avatar, plural, pctClass, empty } from '../ui.js';

export function render(root) {
  const { exams, students, results, settings, pcs } = state;
  const count = (s) => exams.filter((e) => e.status === s).length;
  const rows = results.map(resultRow).filter(Boolean).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const hour = new Date().getHours();
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  const live = exams.filter((e) => e.status === 'active').map((e) => {
    const size = students.filter((s) => s.class === e.class).length;
    const lab = labCounts(e);
    const lobby = examStage(e) === 'lobby';
    return `<a class="card live" href="#/lab">
      <span class="pulse"></span>
      <div class="live-text"><span><strong>${esc(e.title)}</strong> ${lobby ? 'lobby is open' : 'is in progress'}</span>
        <span class="faint">${esc(e.class)} · ${lobby ? 'students are joining — start it from the lab' : `started ${fmtTime(e.startedAt)} · ends ${fmtTime(examEnd(e))} · ${lab.sitting} sitting now`}</span></div>
      <div class="live-progress"><div class="progress"><i style="width:${size ? ((lobby ? lab.lobby : lab.done) / size) * 100 : 0}%"></i></div>
        <span class="num">${lobby ? `${lab.lobby} of ${size} in the lobby` : `${lab.done} of ${size} submitted`}</span></div>
      <span class="btn btn-sm">Open lab ${icon('arrow', 14)}</span></a>`;
  }).join('');

  const stat = (ic, label, value, meta, href) => `<a class="card stat" href="${href}">
    <span class="stat-label"><span class="stat-icon">${icon(ic, 15)}</span>${label}</span>
    <span class="stat-value num">${value}</span><span class="stat-meta">${meta}</span></a>`;

  // Submissions per day, last 14 days
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
  const perDay = days.map((d) => rows.filter((r) => new Date(r.submittedAt).toDateString() === d.toDateString()));
  const max = Math.max(1, ...perDay.map((r) => r.length));
  const recent = perDay.flat();
  const avg = recent.length ? Math.round(recent.reduce((s, r) => s + r.percent, 0) / recent.length) : 0;
  const bars = perDay.map((r, i) => `<div class="bar" title="${fmtDate(days[i])}: ${plural(r.length, 'submission')}">
      <i class="${r.length ? '' : 'zero'}" style="height:${(r.length / max) * 100}%"></i>
      <span class="${i === 13 ? 'today' : ''}">${i === 13 ? 'Today' : days[i].getDate()}</span></div>`).join('');

  const actions = [
    ['plus', 'New examination', 'Set questions, timing and class', '#/exams?new=1'],
    ['questions', 'Add a question', 'Write a multiple-choice question', '#/questions?new=1'],
    ['upload', 'Import questions', 'From an Excel spreadsheet', '#/questions?import=1'],
    ['students', 'Add a student', 'Or import a class list', '#/students?new=1'],
    ['results', 'View reports', 'Scores and class performance', '#/results'],
  ].map(([ic, t, s, href]) => `<a href="${href}"><span class="action-icon">${icon(ic, 16)}</span><span><strong>${t}</strong><span class="faint">${s}</span></span>${icon('right', 15)}</a>`).join('');

  // Nearest in time first: what is running now, then what just happened or is about to.
  const recentExams = [...exams].sort((a, b) => Math.abs(new Date(a.start) - Date.now()) - Math.abs(new Date(b.start) - Date.now())).slice(0, 5).map((e) => `
    <a class="list-row" href="#/exams?view=${e.id}"><div class="grow"><strong>${esc(e.title)}</strong>
      <span class="faint">${esc(e.class)} · ${fmtDate(e.start)}, ${fmtTime(e.start)}</span></div>${examBadge(e)}</a>`).join('');

  const recentSubs = rows.slice(0, 6).map((r) => `
    <a class="list-row" href="#/results?report=${r.id}">${avatar(r.student.name)}<div class="grow"><strong>${esc(r.student.name)}</strong>
      <span class="faint">${esc(r.exam.title)}</span></div>
      <div class="right"><span class="pct ${pctClass(r.percent, settings.passMark)} num">${r.percent}%</span><span class="faint small">${ago(r.submittedAt)}</span></div></a>`).join('');

  root.innerHTML = `
    ${pageHead(`Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, ${esc(settings.teacher)}`, `${today} · ${esc(settings.lab)}`,
      `<a class="btn" href="#/lab">${icon('lab')} Computer lab</a><a class="btn btn-primary" href="#/exams?new=1">${icon('plus')} New examination</a>`)}
    ${live}
    <div class="stats">
      ${stat('students', 'Total students', students.length, `Across ${classes().length} classes`, '#/students')}
      ${stat('exams', 'Total examinations', exams.length, `${count('scheduled')} scheduled · ${count('draft')} draft`, '#/exams')}
      ${stat('play', 'Active examinations', count('active'), count('active') ? 'Running now' : 'None running', '#/lab')}
      ${stat('check', 'Completed examinations', count('completed'), `${plural(results.length, 'submission')} in total`, '#/results')}
    </div>
    <div class="grid-main">
      <section class="card">
        <div class="card-head"><div><h2>Examination activity</h2><p class="faint small">Submissions per day, last 14 days</p></div>
          <div class="head-stats"><div><span class="num">${recent.length}</span><span class="faint small">submissions</span></div><div><span class="num">${avg}%</span><span class="faint small">average score</span></div></div></div>
        <div class="card-body"><div class="bars">${bars}</div></div>
      </section>
      <section class="card"><div class="card-head"><h2>Quick actions</h2></div><nav class="action-list">${actions}</nav></section>
    </div>
    <div class="grid-half">
      <section class="card"><div class="card-head"><h2>Recent examinations</h2><a class="link" href="#/exams">View all</a></div><div class="list">${recentExams || empty('exams', 'No examinations yet')}</div></section>
      <section class="card"><div class="card-head"><h2>Recent submissions</h2><a class="link" href="#/results">View all</a></div><div class="list">${recentSubs || empty('results', 'No submissions yet')}</div></section>
    </div>`;
}
