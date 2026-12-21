import { state, save, whoami, student, classes, resultRow, examStage, advanceExam, labCounts } from '../store.js';
import { icon, esc, pageHead, modal, confirmDialog, toast, badge, PC_STATUS, plural, pctClass } from '../ui.js';

let root, filter = '';

export function render(el) {
  root = el;
  root.onclick = onClick;
  draw();
}


function draw() {
  const { pcs, settings } = state;
  // A teacher PC on several networks (lab + school) has one address per network; list them all.
  const urls = [...new Set([settings.address, ...(whoami.lans ?? [])])].filter(Boolean).map((a) => `http://${a}:${settings.port}/exam.html`);
  const counts = Object.fromEntries(Object.keys(PC_STATUS).map((s) => [s, pcs.filter((p) => p.status === s).length]));
  const shown = pcs.filter((p) => !filter || p.status === filter);
  const open = state.exams.filter((e) => e.status === 'active');
  const examRow = (e) => {
    const lab = labCounts(e), lobby = examStage(e) === 'lobby';
    return `<div class="open-exam"><div class="grow"><strong>${esc(e.title)}</strong>
        <span class="faint small">${esc(e.class)} · ${lobby ? `lobby open · ${lab.lobby} waiting` : `running · ${lab.sitting} sitting · ${lab.done} submitted`}</span></div>
      ${lobby ? `<button class="btn btn-primary btn-sm" data-action="start" data-exam="${e.id}"${lab.lobby ? '' : ' disabled'}>${icon('play', 13)} Start · ${lab.lobby} ready</button>`
        : `<button class="btn btn-sm" data-action="end" data-exam="${e.id}">${icon('stop', 13)} End</button>`}</div>`;
  };

  root.innerHTML = `
    ${pageHead('Computer Lab', `${esc(settings.lab)} · ${plural(pcs.length, 'computer')} on your network`,
      `<button class="btn" data-action="reset-completed"${counts.completed ? '' : ' disabled'}>${icon('refresh')} Free completed</button>
       <a class="btn btn-primary" href="#/exams">${icon('exams')} Examinations</a>`)}
    <section class="card connect">
      <span class="connect-icon">${icon('wifi', 18)}</span>
      <div class="grow"><span class="faint small">${urls.length > 1
          ? 'Students open one of these addresses: the one whose first three numbers match the student computer\'s own address'
          : 'Students open this address on lab computers'}</span>
        ${urls.map((u) => `<div class="connect-url"><span class="mono">${esc(u)}</span><button class="btn btn-ghost btn-sm" data-action="copy" data-url="${esc(u)}">${icon('copy', 14)} Copy</button></div>`).join('')}</div>
      <div class="connect-exam">${open.length ? open.map(examRow).join('')
        : `<span class="faint small">Open examinations</span><strong>None open</strong><a class="link small" href="#/exams">Open a lobby from Examinations</a>`}</div>
    </section>
    <div class="lab-filters" role="group" aria-label="Filter computers">
      <button type="button" class="lab-filter" data-action="filter" data-status="" aria-pressed="${!filter}"><span class="label">All computers</span><span class="num">${pcs.length}</span></button>
      ${Object.entries(PC_STATUS).map(([s, label]) => `<button type="button" class="lab-filter" data-action="filter" data-status="${s}" aria-pressed="${filter === s}">
        <span class="label"><span class="dot s-${s}"></span>${label}</span><span class="num">${counts[s]}</span></button>`).join('')}
    </div>
    ${pcs.length ? '' : '<p class="faint">No computers yet. Each lab computer appears here, with its own address, as soon as a student joins from it.</p>'}
    <div class="lab-grid">${shown.map((p) => {
      const s = student(p.studentId);
      const total = state.exams.find((e) => e.id === p.examId)?.questionIds.length ?? 0;
      // The student's latest submission, so scores stay visible after the exam is ended.
      const res = p.status === 'completed' && state.results.filter((r) => r.studentId === p.studentId).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)).at(-1);
      const row = res && resultRow(res);
      return `<button type="button" class="pc s-${p.status}" data-action="pc" data-id="${p.id}">
        <span class="pc-top"><span class="pc-id">${p.id}</span>${badge(p.status)}</span>
        <span class="pc-who">${s ? `<strong>${esc(s.name)}</strong><span class="mono faint">${esc(s.id)}</span>` : `<span class="faint">No student</span><span class="mono faint">${p.ip}</span>`}</span>
        ${p.status === 'in-exam' ? `<span class="pc-progress"><span class="progress"><i style="width:${total ? (p.progress / total) * 100 : 0}%"></i></span><span class="faint small num">${p.progress}/${total} answered</span></span>` : ''}
        ${row ? `<span class="pc-progress"><span class="faint small">Submitted</span><span class="pct ${pctClass(row.percent, state.settings.passMark)} num">${row.percent}%</span></span>` : ''}
        ${p.status === 'connected' ? '<span class="faint small">Waiting in lobby</span>' : ''}
      </button>`;
    }).join('')}</div>
    <p class="legend faint small">Click a computer to assign a student, open its student view or release it.</p>`;
}

function onClick(e) {
  const a = e.target.closest('[data-action]');
  if (!a) return;
  const act = a.dataset.action;
  if (act === 'filter') { filter = a.dataset.status; draw(); }
  if (act === 'pc') openPc(a.dataset.id);
  if (act === 'copy') {
    const url = a.dataset.url;
    navigator.clipboard?.writeText(url).then(() => toast('Address copied'), () => toast(url));
  }
  if (act === 'start' || act === 'end') {
    const ex = state.exams.find((e) => e.id === a.dataset.exam);
    const go = () => { advanceExam(ex, act); save(); draw(); toast(act === 'start' ? 'Examination started on every computer' : 'Examination ended'); };
    if (act === 'start') return go();
    confirmDialog({ title: 'End the examination?', message: `Every student still working on <strong>${esc(ex.title)}</strong> will have their answers submitted now.`, confirm: 'End examination' })
      .then((ok) => ok && go());
  }
  if (act === 'reset-completed') {
    confirmDialog({ title: 'Free completed computers?', message: 'Computers whose students have submitted will be cleared and marked available. Results are kept.', confirm: 'Free computers', danger: false })
      .then((ok) => {
        if (!ok) return;
        state.pcs.forEach((p) => { if (p.status === 'completed') Object.assign(p, { status: 'available', studentId: null, progress: 0 }); });
        save(); draw(); toast('Completed computers are available again');
      });
  }
}

function openPc(id) {
  const pc = state.pcs.find((p) => p.id === id);
  const current = student(pc.studentId);
  const busy = new Set(state.pcs.filter((p) => p.studentId && p.id !== id).map((p) => p.studentId));
  const ex = state.exams.find((e) => e.id === pc.examId);
  const groups = classes().map((c) => `<optgroup label="${esc(c)}">${state.students.filter((s) => s.class === c).map((s) =>
    `<option value="${s.id}"${s.id === pc.studentId ? ' selected' : ''}${busy.has(s.id) ? ' disabled' : ''}>${esc(s.name)} · ${s.id}${busy.has(s.id) ? ' (on another PC)' : ''}</option>`).join('')}</optgroup>`).join('');
  const locked = pc.status === 'in-exam';
  modal({
    title: pc.id, size: 'sm',
    subtitle: `${badge(pc.status)}<span class="mono faint">${pc.ip}</span>`,
    submit: locked ? '' : current ? 'Save' : 'Assign student',
    foot: `<a class="btn" href="exam.html?pc=${pc.id}" target="_blank" rel="noopener">${icon('lab', 15)} Student view</a>${pc.status !== 'available' ? `<button type="button" class="btn btn-ghost danger" data-release>Release</button>` : ''}`,
    body: locked
      ? `<p class="muted m0"><strong>${esc(current?.name ?? 'A student')}</strong> is taking <strong>${esc(ex?.title ?? 'an examination')}</strong> on this computer (${pc.progress} answered). Release the computer only if the student has moved to another one — their unsent answers will be lost.</p>`
      : `<div class="field"><label for="pc-student">Student</label><select id="pc-student" class="input" name="student" required><option value="">Choose a student…</option>${groups}</select>
          <span class="hint">The student will be signed in here and wait for the examination to start.</span></div>`,
    onMount(d) {
      d.querySelector('[data-release]')?.addEventListener('click', async () => {
        d.close();
        if (locked && !(await confirmDialog({ title: `Release ${pc.id}?`, message: 'The examination on this computer will be stopped. Answers not yet submitted will be lost.', confirm: 'Release' }))) return;
        Object.assign(pc, { status: 'available', studentId: null, progress: 0 });
        save(); draw(); toast(`${pc.id} is available`);
      });
    },
    onSubmit(fd) {
      const sid = fd.get('student');
      if (sid !== pc.studentId) Object.assign(pc, { studentId: sid, status: 'connected', progress: 0, examId: state.exams.find((e) => e.status === 'active' && e.class === student(sid).class)?.id ?? null });
      save(); draw();
      toast(`${student(sid).name} assigned to ${pc.id}`);
    },
  });
}
