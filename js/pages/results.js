import { state, classes, resultRow, question } from '../store.js';
import { icon, esc, pageHead, modal, toast, empty, option, plural, fmtDur, fmtDateTime, avatar, pctClass, download, LETTERS } from '../ui.js';
import { writeSheet } from '../xlsx.js';

let root;
const f = { exam: '', cls: '', q: '', sort: 'submittedAt', dir: -1 };

export function render(el, params) {
  root = el;
  if (params.get('exam')) Object.assign(f, { exam: params.get('exam'), cls: '', q: '' });
  if (params.get('student')) Object.assign(f, { exam: '', cls: '', q: params.get('student') });
  const examsWithResults = state.exams.filter((e) => state.results.some((r) => r.examId === e.id));
  root.innerHTML = `
    ${pageHead('Results & Reports', 'Marked automatically the moment students submit.',
      `<button class="btn" data-action="xlsx">${icon('download')} Export to Excel</button><button class="btn" data-action="pdf">${icon('printer')} Export to PDF</button>`)}
    <div class="print-only print-title"></div>
    <div class="toolbar plain no-print">
      <select class="input auto" data-f="exam" aria-label="Examination"><option value="">All examinations</option>${examsWithResults.map((e) => option(e.id, f.exam, e.title)).join('')}</select>
      <select class="input auto" data-f="cls" aria-label="Class"><option value="">All classes</option>${classes().map((c) => option(c, f.cls)).join('')}</select>
      <label class="search">${icon('search')}<input class="input" type="search" placeholder="Search student name or ID" value="${esc(f.q)}" aria-label="Search students" data-f="q"></label>
    </div>
    <div data-body></div>`;
  root.oninput = (e) => { const k = e.target.dataset.f; if (k) { f[k] = e.target.value; draw(); } };
  root.onclick = (e) => {
    const a = e.target.closest('[data-action]');
    if (a?.dataset.action === 'xlsx') return exportXlsx();
    if (a?.dataset.action === 'pdf') return window.print();
    if (a?.dataset.action === 'sort') {
      const k = a.dataset.key;
      f.dir = f.sort === k ? -f.dir : (k === 'name' || k === 'exam' ? 1 : -1);
      f.sort = k;
      return draw();
    }
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (id) openReport(id);
  };
  draw();
  if (params.get('report')) openReport(params.get('report'));
}

function rows() {
  const q = f.q.trim().toLowerCase();
  const key = { name: (r) => r.student.name, exam: (r) => r.exam.title, percent: (r) => r.percent, timeSec: (r) => r.timeSec, submittedAt: (r) => r.submittedAt, correct: (r) => r.correct }[f.sort];
  return state.results.map(resultRow).filter(Boolean)
    .filter((r) => (!f.exam || r.examId === f.exam) && (!f.cls || r.student.class === f.cls) && `${r.student.name} ${r.student.id}`.toLowerCase().includes(q))
    .sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * f.dir; });
}

function draw() {
  const list = rows();
  const pass = state.settings.passMark;
  const body = root.querySelector('[data-body]');
  const ex = state.exams.find((e) => e.id === f.exam);
  root.querySelector('.print-title').innerHTML = `<h1>${esc(ex?.title ?? 'All examinations')}</h1><p>${esc(state.settings.school)}${f.cls ? ` · ${esc(f.cls)}` : ''} · printed ${fmtDateTime(new Date())}</p>`;
  if (!list.length) {
    body.innerHTML = `<section class="card">${empty('results', 'No results to show', state.results.length ? 'Try another examination, class or search.' : 'Results appear here when students submit an examination.')}</section>`;
    return;
  }
  const pcts = list.map((r) => r.percent);
  const avg = Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length);
  const passed = pcts.filter((p) => p >= pass).length;
  const avgTime = list.reduce((s, r) => s + r.timeSec, 0) / list.length;
  const stat = (label, value, meta = '') => `<div class="card stat"><span class="stat-label">${label}</span><span class="stat-value num">${value}</span><span class="stat-meta">${meta}</span></div>`;

  const byClass = classes().map((c) => {
    const rs = list.filter((r) => r.student.class === c);
    return rs.length && { c, n: rs.length, avg: Math.round(rs.reduce((s, r) => s + r.percent, 0) / rs.length), pass: rs.filter((r) => r.percent >= pass).length };
  }).filter(Boolean);

  // Score distribution in five bands
  const bands = ['0–19', '20–39', '40–59', '60–79', '80–100'].map((label, i) => ({ label, n: pcts.filter((p) => Math.min(4, Math.floor(p / 20)) === i).length }));
  const bmax = Math.max(1, ...bands.map((b) => b.n));

  const th = (key, label, cls = '') => `<th class="${cls}"><button type="button" class="th-sort" data-action="sort" data-key="${key}" aria-sort="${f.sort === key ? (f.dir > 0 ? 'ascending' : 'descending') : 'none'}">${label}${f.sort === key ? `<span aria-hidden="true">${f.dir > 0 ? '↑' : '↓'}</span>` : ''}</button></th>`;

  body.innerHTML = `
    <h2 class="section-title">${ex ? 'Examination summary' : 'Summary'}<span class="faint">${ex ? esc(ex.title) : 'All examinations'}${f.cls ? ` · ${esc(f.cls)}` : ''}</span></h2>
    <div class="stats stats-5">
      ${stat('Submissions', list.length, ex ? `${esc(ex.class)}` : plural(new Set(list.map((r) => r.examId)).size, 'examination'))}
      ${stat('Average score', `${avg}%`, `Pass mark ${pass}%`)}
      ${stat('Highest', `${Math.max(...pcts)}%`, esc(list.find((r) => r.percent === Math.max(...pcts)).student.name))}
      ${stat('Pass rate', `${Math.round((passed / list.length) * 100)}%`, `${passed} of ${list.length} passed`)}
      ${stat('Average time', fmtDur(avgTime), ex ? `of ${ex.duration} min allowed` : 'per examination')}
    </div>
    <div class="grid-half">
      <section class="card"><div class="card-head"><div><h2>Class performance</h2><p class="faint small">Average score by class</p></div></div>
        <div class="card-body hbars">${byClass.map((b) => `<div class="hbar"><span class="hbar-label">${esc(b.c)}<span class="faint small">${plural(b.n, 'result')}</span></span>
          <span class="hbar-track"><i class="${pctClass(b.avg, pass)}" style="width:${b.avg}%"></i><b style="left:${pass}%" title="Pass mark"></b></span>
          <span class="num hbar-val">${b.avg}%</span></div>`).join('')}</div></section>
      <section class="card"><div class="card-head"><div><h2>Score distribution</h2><p class="faint small">Number of students in each band</p></div></div>
        <div class="card-body"><div class="bars short">${bands.map((b) => `<div class="bar" title="${b.label}%: ${plural(b.n, 'student')}"><em class="num">${b.n || ''}</em><i class="${b.n ? '' : 'zero'}" style="height:${(b.n / bmax) * 100}%"></i><span>${b.label}%</span></div>`).join('')}</div></div></section>
    </div>
    <section class="card">
      <div class="card-head"><h2>Student results</h2><span class="faint small">${plural(list.length, 'result')} · click a row for the full report</span></div>
      <div class="table-wrap"><table class="results-table">
        <thead><tr>${th('name', 'Student')}${th('exam', 'Examination')}<th class="right">Questions</th>${th('correct', 'Correct', 'right')}<th class="right">Incorrect</th><th class="right">Marks</th>${th('percent', 'Percentage', 'right')}${th('timeSec', 'Time', 'right')}</tr></thead>
        <tbody>${list.map((r) => `<tr class="clickable" data-id="${r.id}">
          <td><div class="who">${avatar(r.student.name)}<div class="cell-title"><strong>${esc(r.student.name)}</strong><span class="mono faint">${esc(r.student.id)}</span></div></div></td>
          <td><div class="cell-title"><span>${esc(r.exam.title)}</span><span class="faint small">${esc(r.student.class)}</span></div></td>
          <td class="right num">${r.count}</td><td class="right num good-text">${r.correct}</td><td class="right num">${r.incorrect}${r.unanswered ? `<span class="faint small"> +${r.unanswered} blank</span>` : ''}</td>
          <td class="right num nowrap">${r.marks} / ${r.total}</td>
          <td class="right"><span class="pct ${pctClass(r.percent, pass)} num">${r.percent}%</span></td>
          <td class="right num faint">${fmtDur(r.timeSec)}</td></tr>`).join('')}</tbody></table></div>
    </section>`;
}

function exportXlsx() {
  const list = rows();
  if (!list.length) return toast('There are no results to export.', 'error');
  const ex = state.exams.find((e) => e.id === f.exam);
  const sheet = [
    ['Student name', 'Student ID', 'Class', 'Examination', 'Total questions', 'Correct', 'Incorrect', 'Unanswered', 'Marks obtained', 'Total marks', 'Percentage', 'Result', 'Completion time (min)', 'Submitted', 'Computer'],
    ...list.map((r) => [r.student.name, r.student.id, r.student.class, r.exam.title, r.count, r.correct, r.incorrect, r.unanswered, r.marks, r.total, r.percent,
      r.percent >= state.settings.passMark ? 'Pass' : 'Below pass mark', Math.round(r.timeSec / 6) / 10, fmtDateTime(r.submittedAt), r.pc ?? '']),
  ];
  const name = (ex?.title ?? 'All results').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-');
  download(writeSheet(sheet, 'Results'), `${name}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  toast(`Exported ${plural(list.length, 'result')} to Excel`);
}

function openReport(id) {
  const r = resultRow(state.results.find((x) => x.id === id) ?? {});
  if (!r) return toast('That result no longer exists.', 'error');
  const pass = state.settings.passMark;
  const qs = r.exam.questionIds.map(question).filter(Boolean);
  const others = state.results.map(resultRow).filter((x) => x && x.examId === r.examId);
  const rank = others.filter((x) => x.percent > r.percent).length + 1;
  modal({
    title: 'Student report', size: 'lg', cancel: 'Close',
    submit: `${icon('printer', 14)} Print report`,
    body: `
      <div class="report-head">${avatar(r.student.name, 'lg')}<div class="grow"><strong class="report-name">${esc(r.student.name)}</strong>
        <span class="faint"><span class="mono">${esc(r.student.id)}</span> · ${esc(r.student.class)}</span>
        <span class="faint small">${esc(r.exam.title)} · ${fmtDateTime(r.submittedAt)}${r.pc ? ` · ${r.pc}` : ''}</span></div>
        <div class="score-big ${pctClass(r.percent, pass)}"><span class="num">${r.percent}%</span><span>${r.percent >= pass ? 'Pass' : 'Below pass mark'}</span></div></div>
      <dl class="meta cols-3">${[['Marks', `${r.marks} / ${r.total}`], ['Correct', r.correct], ['Incorrect', r.incorrect], ['Unanswered', r.unanswered], ['Time taken', fmtDur(r.timeSec)], ['Position', `${rank} of ${others.length}`]]
        .map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>
      <div><span class="label">Question by question</span>
      <ol class="q-review">${qs.map((q) => {
        const a = r.answers[q.id], ok = a === q.answer;
        return `<li class="${a == null ? 'is-blank' : ok ? 'is-right' : 'is-wrong'}"><span class="mark">${icon(a == null ? 'alert' : ok ? 'check' : 'x', 14)}</span><div class="grow"><span>${esc(q.text)}</span>
          <span class="answer">${a == null ? '<span class="faint">Not answered</span>' : `<span class="letter ${ok ? 'on' : 'bad'}">${LETTERS[a]}</span>${esc(q.options[a])}`}
          ${ok ? '' : `<span class="faint">· correct: <span class="letter on">${LETTERS[q.answer]}</span>${esc(q.options[q.answer])}</span>`}</span></div>
          <span class="faint small nowrap num">${ok ? q.marks : 0}/${q.marks}</span></li>`;
      }).join('')}</ol></div>`,
    onSubmit() {
      document.body.classList.add('printing-dialog');
      window.print();
      document.body.classList.remove('printing-dialog');
      return false;
    },
  });
}
