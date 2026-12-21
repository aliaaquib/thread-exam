import { state, save, examTotals, examEnd, question, subjects, classes, nextId, examStage, NEXT_STEP, advanceExam, labCounts } from '../store.js';
import { icon, esc, badge, examBadge, pageHead, modal, confirmDialog, toast, fmtDate, fmtTime, empty, option, plural, STATUS, LETTERS, dateInput, timeInput } from '../ui.js';
import { refreshSidebar } from '../app.js';

let root;
const f = { status: 'all', q: '' };
const ORDER = ['all', 'draft', 'scheduled', 'active', 'completed'];
const SORT = ['active', 'scheduled', 'draft', 'completed'];

export function render(el, params) {
  root = el;
  root.innerHTML = `
    ${pageHead('Examinations', 'Create, schedule and run examinations for your classes.', `<button class="btn btn-primary" data-action="new">${icon('plus')} New examination</button>`)}
    <section class="card">
      <div class="toolbar"><div class="seg" role="group" aria-label="Filter by status" data-seg></div>
        <label class="search">${icon('search')}<input class="input" type="search" placeholder="Search by title, subject or class" value="${esc(f.q)}" aria-label="Search examinations"></label></div>
      <div data-list></div>
    </section>`;
  root.querySelector('.search input').oninput = (e) => { f.q = e.target.value; draw(); };
  root.onclick = onClick;
  draw();
  if (params.has('new')) openForm();
  if (params.get('view')) openDetails(params.get('view'));
}

function draw() {
  const counts = Object.fromEntries(ORDER.map((s) => [s, s === 'all' ? state.exams.length : state.exams.filter((e) => e.status === s).length]));
  root.querySelector('[data-seg]').innerHTML = ORDER.map((s) => `<button type="button" data-action="filter" data-status="${s}" aria-pressed="${f.status === s}">
    ${s === 'all' ? 'All' : STATUS[s]}<span class="count">${counts[s]}</span></button>`).join('');
  const q = f.q.trim().toLowerCase();
  const list = state.exams
    .filter((e) => (f.status === 'all' || e.status === f.status) && `${e.title} ${e.subject} ${e.class}`.toLowerCase().includes(q))
    .sort((a, b) => SORT.indexOf(a.status) - SORT.indexOf(b.status) || a.start.localeCompare(b.start) * (a.status === 'completed' ? -1 : 1));
  const host = root.querySelector('[data-list]');
  if (!list.length) {
    host.innerHTML = state.exams.length
      ? empty('search', 'No examinations match', 'Try a different search or status.')
      : empty('exams', 'No examinations yet', 'Create your first examination to get started.', `<button class="btn btn-primary" data-action="new">${icon('plus')} New examination</button>`);
    return;
  }
  host.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Examination</th><th>Schedule</th><th class="right">Duration</th><th class="right">Questions</th><th class="right">Marks</th><th>Status</th><th><span class="sr">Actions</span></th></tr></thead>
    <tbody>${list.map((e) => {
      const t = examTotals(e);
      return `<tr class="clickable" data-id="${e.id}">
        <td><div class="cell-title"><strong>${esc(e.title)}</strong><span class="faint">${esc(e.subject)} · ${esc(e.class)}</span></div></td>
        <td class="nowrap"><div class="cell-title"><span>${fmtDate(e.start)}</span><span class="faint num">${fmtTime(e.start)} – ${fmtTime(examEnd(e))}</span></div></td>
        <td class="right num">${e.duration} min</td><td class="right num">${t.count}</td><td class="right num">${t.marks}</td>
        <td>${examBadge(e)}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-icon" data-action="view" title="View details" aria-label="View ${esc(e.title)}">${icon('eye')}</button>
          <button class="btn btn-ghost btn-icon" data-action="edit" title="Edit" aria-label="Edit ${esc(e.title)}">${icon('edit')}</button>
          <button class="btn btn-ghost btn-icon danger" data-action="delete" title="Delete" aria-label="Delete ${esc(e.title)}">${icon('trash')}</button>
        </div></td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function onClick(e) {
  const a = e.target.closest('[data-action]');
  const id = e.target.closest('[data-id]')?.dataset.id;
  if (!a) return id && openDetails(id);
  ({
    new: () => openForm(),
    filter: () => { f.status = a.dataset.status; draw(); },
    view: () => openDetails(id),
    edit: () => openForm(id),
    delete: () => remove(id),
  })[a.dataset.action]?.();
}

function openForm(id) {
  const ex = state.exams.find((x) => x.id === id);
  const start = ex ? new Date(ex.start) : (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; })();
  const selected = new Set(ex?.questionIds ?? []);
  const statuses = ex && ['active', 'completed'].includes(ex.status) ? Object.keys(STATUS) : ['draft', 'scheduled'];
  const status = ex?.status ?? 'scheduled';
  modal({
    title: ex ? 'Edit examination' : 'New examination', size: 'lg',
    subtitle: ex ? esc(ex.title) : 'Set the details, then pick questions from your question bank.',
    submit: ex ? 'Save changes' : 'Create examination',
    body: `
      <div class="field"><label for="ex-title">Title</label><input id="ex-title" class="input" name="title" required maxlength="120" value="${esc(ex?.title ?? '')}" placeholder="e.g. Algebra — End of Unit Test" autocomplete="off"></div>
      <div class="grid-2">
        <div class="field"><label for="ex-subject">Subject</label><select id="ex-subject" class="input" name="subject">${subjects().map((s) => option(s, ex?.subject)).join('')}</select></div>
        <div class="field"><label for="ex-class">Class</label><select id="ex-class" class="input" name="class">${classes().map((c) => option(c, ex?.class)).join('')}</select></div>
      </div>
      <div class="grid-3">
        <div class="field"><label for="ex-date">Date</label><input id="ex-date" class="input" type="date" name="date" required value="${dateInput(start)}"></div>
        <div class="field"><label for="ex-time">Start time</label><input id="ex-time" class="input" type="time" name="time" required value="${timeInput(start)}"></div>
        <div class="field"><label for="ex-dur">Duration (minutes)</label><input id="ex-dur" class="input" type="number" name="duration" required min="5" max="300" step="5" value="${ex?.duration ?? state.settings.duration}"></div>
      </div>
      <div class="field"><span class="label">Status</span><div class="seg seg-radio">${statuses.map((s) => `<label><input type="radio" class="sr" name="status" value="${s}"${s === status ? ' checked' : ''}>${STATUS[s]}</label>`).join('')}</div>
        <span class="hint">Drafts are hidden from students. Scheduled examinations can be started from their details page.</span></div>
      <div class="field"><div class="label-row"><span class="label">Questions</span><span class="faint small num" data-sum></span></div>
        <div class="picker" data-picker></div></div>`,
    onMount(d, form) {
      const picker = form.querySelector('[data-picker]'), sum = form.querySelector('[data-sum]');
      const updateSum = () => {
        const qs = [...selected].map(question).filter(Boolean);
        sum.textContent = `${qs.length} selected · ${plural(qs.reduce((s, q) => s + q.marks, 0), 'mark')}`;
      };
      const drawPicker = () => {
        const subject = form.elements.subject.value;
        const qs = state.questions.filter((q) => q.subject === subject || selected.has(q.id));
        picker.innerHTML = qs.length ? qs.map((q) => `<label class="pick"><input type="checkbox" value="${q.id}"${selected.has(q.id) ? ' checked' : ''}>
            <span class="grow"><span>${esc(q.text)}</span><span class="faint small">${esc(q.subject)} · ${esc(q.topic)} · ${q.difficulty}</span></span>
            <span class="faint small nowrap">${plural(q.marks, 'mark')}</span></label>`).join('')
          : empty('questions', `No ${esc(subject)} questions yet`, 'Add some in the Question Bank first.');
        updateSum();
      };
      form.elements.subject.onchange = drawPicker;
      picker.onchange = (e) => { e.target.checked ? selected.add(e.target.value) : selected.delete(e.target.value); updateSum(); };
      drawPicker();
    },
    onSubmit(fd) {
      const data = {
        title: fd.get('title').trim(), subject: fd.get('subject'), class: fd.get('class'), duration: +fd.get('duration'),
        start: new Date(`${fd.get('date')}T${fd.get('time')}`).toISOString(), status: fd.get('status'), questionIds: [...selected],
      };
      if (!data.title) return toast('Give the examination a title.', 'error'), false;
      if (data.status !== 'draft' && !selected.size) return toast('Pick at least one question, or save it as a draft.', 'error'), false;
      if (ex) Object.assign(ex, data);
      else state.exams.push({ id: nextId('EX', state.exams), ...data });
      save(); draw(); refreshSidebar();
      toast(ex ? 'Examination updated' : 'Examination created');
    },
  });
}

function openDetails(id) {
  const ex = state.exams.find((x) => x.id === id);
  if (!ex) return toast('That examination no longer exists.', 'error');
  const t = examTotals(ex);
  const subs = state.results.filter((r) => r.examId === id).length;
  const stage = examStage(ex);
  const [step, stepLabel] = NEXT_STEP[stage];
  const lab = labCounts(ex);
  const meta = [
    ['Class', esc(ex.class)], ['Subject', esc(ex.subject)],
    ['Starts', `${fmtDate(ex.start)}, ${fmtTime(ex.start)}`], ['Ends', `${fmtDate(examEnd(ex))}, ${fmtTime(examEnd(ex))}`],
    ['Duration', `${ex.duration} minutes`], ['Questions', t.count], ['Total marks', t.marks], stage === 'lobby' ? ['In lobby', lab.lobby] : ['Submissions', subs],
  ];
  const qs = ex.questionIds.map(question).filter(Boolean);
  modal({
    title: ex.title, size: 'lg',
    subtitle: `${examBadge(ex)}<span class="faint">${esc(ex.id)}</span>`,
    submit: `${step === 'start' ? icon('play', 14) : step === 'end' ? icon('stop', 14) : ''} ${stepLabel}${step === 'start' ? ` · ${lab.lobby} ready` : ''}`,
    danger: step === 'end', cancel: 'Close',
    foot: `<button type="button" class="btn" data-act="edit">${icon('edit')} Edit</button><button type="button" class="btn btn-ghost danger" data-act="delete">${icon('trash')} Delete</button>`,
    body: `<dl class="meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join('')}</dl>
      <div><div class="label-row"><span class="label">Questions</span><span class="faint small">Correct answers shown in green</span></div>
      ${qs.length ? `<ol class="q-review">${qs.map((q) => `<li><div class="grow"><span>${esc(q.text)}</span>
          <span class="answer"><span class="letter on">${LETTERS[q.answer]}</span>${esc(q.options[q.answer])}</span></div>
          <span class="faint small nowrap">${plural(q.marks, 'mark')}</span></li>`).join('')}</ol>`
        : empty('questions', 'No questions yet', 'Edit the examination to add questions.')}</div>`,
    onMount(d) {
      d.querySelector('.modal-foot .left').onclick = (e) => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (!act) return;
        d.close();
        act === 'edit' ? openForm(id) : remove(id);
      };
    },
    onSubmit() {
      if (!step) { location.hash = `#/results?exam=${id}`; return; }
      if ((step === 'open' || step === 'start') && !qs.length) return toast('Add questions to this examination first.', 'error'), false;
      advanceExam(ex, step);
      save(); draw(); refreshSidebar();
      toast({ schedule: 'Examination scheduled', open: 'Lobby open — students can now join', start: 'Examination started on every computer', end: 'Examination ended' }[step]);
    },
  });
}

async function remove(id) {
  const ex = state.exams.find((x) => x.id === id);
  if (!ex) return;
  const n = state.results.filter((r) => r.examId === id).length;
  const ok = await confirmDialog({
    title: 'Delete examination?',
    message: `<strong>${esc(ex.title)}</strong> will be permanently deleted${n ? `, together with ${plural(n, 'student submission')}` : ''}. This cannot be undone.`,
  });
  if (!ok) return;
  state.exams = state.exams.filter((x) => x.id !== id);
  state.results = state.results.filter((r) => r.examId !== id);
  save(); draw(); refreshSidebar();
  toast('Examination deleted');
}
