// Student examination interface:
// choose an open exam → type name → lobby until the teacher starts → one question at a time → submit.
import { state, save, whoami, student, question } from './store.js';
import { icon, logo, esc, modal, LETTERS, plural } from './ui.js';

const app = document.getElementById('app');
const ATTEMPT = 'thread-exam:attempt'; // this browser's attempt, so a refresh or crash loses nothing
const pcParam = new URLSearchParams(location.search).get('pc'); // the teacher's "Student view" link names a computer
let screen = '';
let att = null; // { studentId, examId, pcId, order, answers, current }
let me = null;
let timer = 0;

const examOf = (id = att?.examId) => state.exams.find((e) => e.id === id);
const pc = () => state.pcs.find((p) => p.id === att?.pcId);
const firstName = () => me.name.split(' ')[0];
const saveAttempt = () => (att ? localStorage.setItem(ATTEMPT, JSON.stringify(att)) : localStorage.removeItem(ATTEMPT));
const ids = () => att.order.filter(question);

function shell(name, inner, bar = '') {
  screen = name;
  clearInterval(timer);
  app.onclick = null;
  const where = att?.pcId ?? pcParam;
  app.innerHTML = `<header class="s-top">${logo(30)}<span class="s-brand">Thread Exam</span>${bar}
    ${where ? `<span class="s-pc">${icon('lab', 15)} ${esc(where)}</span>` : ''}</header>${inner}`;
}

// ---------- 1. choose an open examination ----------
function choose(note = '') {
  const open = state.exams.filter((e) => e.status === 'active');
  shell('choose', `<main class="s-center"><div class="s-card s-wide-card">
    <h1>Choose your examination</h1>
    <p class="s-lead">Click the examination your teacher has told you to take.</p>
    ${note ? `<div class="notice error" role="alert">${icon('alert')}<div>${note}</div></div>` : ''}
    ${open.length ? `<div class="s-exams">${open.map((e) => `<button type="button" class="s-exam-card" data-exam="${e.id}">
        <span class="grow"><span class="s-eyebrow">${esc(e.subject)} · ${esc(e.class)}</span><strong>${esc(e.title)}</strong>
          <span class="faint">${plural(e.questionIds.length, 'question')} · ${e.duration} minutes</span></span>
        <span class="s-exam-state${e.startedAt ? ' running' : ''}">${e.startedAt ? 'In progress' : 'Open'}</span>${icon('right', 20)}</button>`).join('')}</div>`
      : `<div class="s-empty"><span class="s-wait"><span class="pulse"></span></span><strong>No examination is open yet</strong>
          <span class="faint">This page updates by itself when your teacher opens one.</span></div>`}
  </div></main>`);
  app.onclick = (e) => { const b = e.target.closest('[data-exam]'); if (b) signIn(b.dataset.exam); };
}

// ---------- 2. sign in ----------
function signIn(examId, error = '', name = '') {
  const ex = examOf(examId);
  if (!ex || ex.status !== 'active') return choose('That examination is no longer open.');
  shell('signin', `<main class="s-center"><form class="s-card" novalidate>
    <button type="button" class="s-back" data-back>${icon('left', 16)} All examinations</button>
    <div><p class="s-eyebrow">${esc(ex.subject)} · ${esc(ex.class)}</p><h1>${esc(ex.title)}</h1></div>
    <p class="s-lead">Type your full name, then press <strong>Join</strong>.</p>
    <div class="field"><label for="s-name">Your full name</label><input id="s-name" class="input s-input" name="name" autocomplete="off" maxlength="60" value="${esc(name)}" required></div>
    ${error ? `<div class="notice error" role="alert">${icon('alert')}<div>${error}</div></div>` : ''}
    <button class="btn btn-primary btn-lg s-wide">Join ${icon('arrow', 18)}</button>
  </form></main>`);
  const form = app.querySelector('form');
  form.elements.name.select();
  form.querySelector('[data-back]').onclick = () => choose();
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim().replace(/\s+/g, ' ');
    if (name.split(' ').length < 2) return signIn(examId, 'Please type your first and last name.', name);
    // Same name in this class → the same student (so a class list, if the teacher has one, still links up),
    // unless that student is already sitting this exam on another computer: then it is a namesake.
    const busy = (s) => state.pcs.some((p) => p.studentId === s.id && p.examId === ex.id && (p.status === 'connected' || p.status === 'in-exam'));
    let s = state.students.find((x) => x.class === ex.class && x.name.toLowerCase() === name.toLowerCase() && !busy(x));
    if (!s) {
      s = { id: `S-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase(), name, class: ex.class };
      state.students.push(s);
      save();
    }
    me = s;
    if (state.results.some((r) => r.examId === ex.id && r.studentId === s.id)) return done(null, ex);
    join(ex);
  };
}

function join(ex) {
  // Which computer is this? The teacher's link may say; otherwise the server sees our network address.
  let p = state.pcs.find((x) => x.id === pcParam)
    ?? state.pcs.find((x) => x.ip === whoami.ip && !whoami.teacher)
    ?? state.pcs.find((x) => x.studentId === me.id);
  if (!p) {
    // A computer joining for the first time adds itself to the lab, named after the end of its address
    // (192.168.1.23 → PC-23) so it keeps the same name every exam.
    p = { id: `PC-${whoami.ip.split(/[.:]/).pop()}`, ip: whoami.ip, status: 'available', studentId: null, progress: 0 };
    state.pcs.push(p);
  }
  Object.assign(p, { studentId: me.id, examId: ex.id, status: 'connected', progress: 0 });
  save();
  const order = state.settings.shuffle ? [...ex.questionIds].sort(() => Math.random() - 0.5) : [...ex.questionIds];
  att = { studentId: me.id, examId: ex.id, pcId: p?.id ?? null, order, answers: {}, current: 0 };
  saveAttempt();
  lobby();
}

// ---------- 3. lobby: instructions, then wait for the teacher ----------
function lobby() {
  const ex = examOf();
  if (ex.startedAt) return begin();
  const qs = ids().map(question);
  const ready = state.pcs.filter((p) => p.examId === ex.id && p.status === 'connected').length;
  shell('lobby', `<main class="s-center"><div class="s-card s-wide-card">
    <p class="s-eyebrow">${esc(ex.subject)} · ${esc(ex.class)}</p>
    <h1>${esc(ex.title)}</h1>
    <div class="s-lobby"><span class="pulse"></span><div><strong>You're in, ${esc(firstName())}. Waiting for your teacher to start…</strong>
      <span>${plural(ready, 'student')} ready. The examination opens by itself — no need to click anything.</span></div></div>
    <div class="s-facts"><div><strong class="num">${qs.length}</strong><span>questions</span></div><div><strong class="num">${ex.duration}</strong><span>minutes</span></div><div><strong class="num">${qs.reduce((s, q) => s + q.marks, 0)}</strong><span>marks</span></div></div>
    <h2 class="s-h2">While you wait, read this</h2>
    <ol class="s-rules">
      <li>You will see <strong>one question at a time</strong>. Read it carefully.</li>
      <li>Click the answer you think is right. You can <strong>change it</strong> at any time.</li>
      <li>Use <strong>Next</strong> and <strong>Previous</strong> to move between questions, or click a question number.</li>
      <li>The clock at the top shows the time left. Your answers are sent <strong>automatically</strong> when time runs out.</li>
      <li>When you have finished, press <strong>Submit</strong>.</li>
    </ol>
    <div class="s-row"><button class="btn btn-ghost" data-out>${icon('logout')} Not you? Leave</button><span class="faint small">Signed in as ${esc(me.name)} · <span class="mono">${esc(me.id)}</span></span></div>
  </div></main>`);
  app.querySelector('[data-out]').onclick = leave;
}

function begin() {
  const p = pc();
  if (p) { Object.assign(p, { studentId: me.id, examId: att.examId, status: 'in-exam', progress: Object.keys(att.answers).length }); save(); }
  examScreen();
}

// ---------- 4. the examination ----------
const remaining = () => Math.max(0, Math.round((+new Date(examOf().startedAt) + examOf().duration * 60000 - Date.now()) / 1000));

function examScreen(focusKey) {
  const ex = examOf();
  const list = ids();
  const i = Math.min(att.current, list.length - 1);
  const q = question(list[i]);
  const answered = list.filter((id) => att.answers[id] != null).length;
  const last = i === list.length - 1;
  shell('exam', `<main class="s-exam">
    <section class="s-question" aria-labelledby="q-text">
      <div class="s-qhead"><span>Question <strong class="num">${i + 1}</strong> of <span class="num">${list.length}</span></span><span class="tag">${plural(q.marks, 'mark')}</span></div>
      <h1 id="q-text" class="s-qtext">${esc(q.text)}</h1>
      <div class="s-options" role="radiogroup" aria-labelledby="q-text">
        ${q.options.map((o, k) => `<button type="button" class="s-option" role="radio" aria-checked="${att.answers[q.id] === k}" data-pick="${k}">
          <span class="s-letter">${LETTERS[k]}</span><span class="grow">${esc(o)}</span><span class="s-tick">${icon('check', 18)}</span></button>`).join('')}
      </div>
      <div class="s-nav">
        <button class="btn btn-lg" data-go="${i - 1}"${i === 0 ? ' disabled' : ''}>${icon('left', 18)} Previous</button>
        ${last ? `<button class="btn btn-primary btn-lg" data-submit>Review and submit ${icon('check', 18)}</button>`
          : `<button class="btn btn-primary btn-lg" data-go="${i + 1}">Next ${icon('right', 18)}</button>`}
      </div>
    </section>
    <aside class="s-side" aria-label="All questions">
      <div class="s-side-head"><strong>Your progress</strong><span class="num">${answered} of ${list.length} answered</span></div>
      <div class="progress"><i style="width:${(answered / list.length) * 100}%"></i></div>
      <div class="s-grid">${list.map((id, k) => `<button type="button" class="s-num${att.answers[id] != null ? ' done' : ''}${k === i ? ' here' : ''}" data-go="${k}"
        aria-label="Question ${k + 1}, ${att.answers[id] != null ? 'answered' : 'not answered'}"${k === i ? ' aria-current="step"' : ''}>${k + 1}</button>`).join('')}</div>
      <div class="s-legend"><span><i class="done"></i>Answered</span><span><i></i>Not answered</span><span><i class="here"></i>Current</span></div>
      <button class="btn s-wide" data-submit>Submit examination</button>
    </aside>
  </main>`, `<span class="s-title">${esc(ex.title)}</span><span class="s-timer num" role="timer" aria-live="off"></span>`);

  app.onclick = (e) => {
    const pick = e.target.closest('[data-pick]'), go = e.target.closest('[data-go]');
    if (pick) choose_(+pick.dataset.pick);
    else if (go && !go.disabled) move(+go.dataset.go);
    else if (e.target.closest('[data-submit]')) confirmSubmit();
  };
  if (focusKey) app.querySelector(focusKey)?.focus();
  tick();
  timer = setInterval(tick, 1000);
}

function tick() {
  const left = remaining();
  const el = app.querySelector('.s-timer');
  if (el) {
    el.innerHTML = `${icon('clock', 17)} ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} <span>left</span>`;
    el.className = `s-timer num${left <= 60 ? ' urgent' : left <= 300 ? ' soon' : ''}`;
  }
  if (left <= 0) submit('time');
}

function choose_(k) {
  att.answers[ids()[att.current]] = k;
  saveAttempt();
  const p = pc();
  if (p) { p.progress = Object.keys(att.answers).length; save(); }
  examScreen(`[data-pick="${k}"]`);
}

function move(k) {
  att.current = Math.max(0, Math.min(k, ids().length - 1));
  saveAttempt();
  examScreen();
  app.querySelector('.s-question').scrollIntoView({ block: 'start' });
}

function confirmSubmit() {
  const list = ids();
  const blank = list.map((id, k) => (att.answers[id] == null ? k : -1)).filter((k) => k >= 0);
  modal({
    title: 'Submit your examination?', size: 'sm', submit: 'Yes, submit', cancel: 'Go back',
    body: `<p class="s-confirm">You have answered <strong>${list.length - blank.length} of ${list.length}</strong> questions.</p>
      ${blank.length ? `<div class="notice error">${icon('alert')}<div><strong>${plural(blank.length, 'question')} not answered</strong>
        <span>Click a number to go back to it:</span><div class="s-blank">${blank.map((k) => `<button type="button" class="s-num" data-jump="${k}">${k + 1}</button>`).join('')}</div></div></div>`
        : '<p class="muted">You cannot change your answers after submitting.</p>'}`,
    onMount(d) {
      d.onclick = (e) => { const j = e.target.closest('[data-jump]'); if (j) { d.close(); move(+j.dataset.jump); } };
    },
    onSubmit: () => submit('student'),
  });
}

function submit(reason) {
  if (!att) return;
  clearInterval(timer);
  document.querySelector('dialog[open]')?.close();
  const ex = examOf();
  const timeSec = Math.min(ex.duration * 60, Math.max(0, Math.round((Date.now() - new Date(ex.startedAt)) / 1000)));
  // A random id: many computers submit at once, so a counter could collide.
  const id = `R-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  if (!state.results.some((r) => r.examId === ex.id && r.studentId === me.id)) {
    state.results.push({ id, examId: ex.id, studentId: me.id, answers: att.answers, timeSec, submittedAt: new Date().toISOString(), pc: att.pcId });
  }
  const p = pc();
  if (p) Object.assign(p, { status: 'completed', progress: Object.keys(att.answers).length });
  save(); // queued and retried until the server has it
  att = null;
  saveAttempt();
  done(reason, ex, id);
}

// ---------- 5. done ----------
async function done(reason, ex, resultId) {
  shell('done', `<main class="s-center"><div class="s-card s-centered">
    <span class="s-done">${icon('check', 30)}</span>
    <h1>${reason ? 'Examination submitted' : 'Already submitted'}</h1>
    <p class="s-lead">${reason === 'time' ? 'Time is up, so your answers were sent automatically. ' : reason === 'closed' ? 'Your teacher has ended the examination, so your answers were sent. ' : ''}${reason ? `Well done, ${esc(firstName())}.` : `You have already handed in <strong>${esc(ex.title)}</strong>.`}</p>
    <div data-score></div>
    <p class="faint">Please stay in your seat and wait for your teacher.</p>
    <button class="btn btn-lg" data-out>Finish</button></div></main>`);
  app.querySelector('[data-out]').onclick = leave;
  if (!resultId || !state.settings.showScore) return;
  // Only the server knows the correct answers; wait briefly for the submission to arrive there.
  for (let tries = 0; tries < 10 && screen === 'done'; tries++) {
    const res = await fetch(`/api/score?id=${resultId}`).catch(() => null);
    if (res?.ok) {
      const s = await res.json();
      const box = app.querySelector('[data-score]');
      if (box) box.outerHTML = `<div class="s-score"><strong class="num">${s.percent}%</strong><span>${s.marks} out of ${s.total} marks · ${s.correct} correct</span></div>`;
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

function leave() {
  if (att) { // left from the lobby: free the computer
    const p = pc();
    if (p && p.status === 'connected' && p.studentId === me.id) { Object.assign(p, { status: 'available', studentId: null, examId: null }); save(); }
  }
  att = null; me = null;
  saveAttempt();
  choose();
}

// ---------- keyboard & live updates ----------
document.addEventListener('keydown', (e) => {
  if (screen !== 'exam' || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = 'ABCD'.indexOf(e.key.toUpperCase()), n = '1234'.indexOf(e.key);
  if (k >= 0 || n >= 0) choose_(k >= 0 ? k : n);
  else if (e.key === 'ArrowRight') move(att.current + 1);
  else if (e.key === 'ArrowLeft') move(att.current - 1);
});

// The teacher opened, started or ended something.
addEventListener('remote-change', () => {
  if (screen === 'choose') return choose();
  if (screen === 'lobby') {
    const ex = examOf();
    if (!ex || ex.status !== 'active') { att = null; saveAttempt(); return choose('Your teacher closed that examination.'); }
    return lobby(); // starts the exam if the teacher has pressed Start
  }
  if (screen === 'exam' && examOf()?.status !== 'active') submit('closed');
});

// Resume after a refresh or crash so no answers are lost.
(function start() {
  try { att = JSON.parse(localStorage.getItem(ATTEMPT)); } catch { att = null; }
  me = att && student(att.studentId);
  const ex = att && examOf();
  if (!me || !ex) { att = null; saveAttempt(); return choose(); }
  if (ex.status !== 'active') return ex.startedAt ? submit('closed') : leave();
  if (ex.startedAt && remaining() <= 0) return submit('time');
  lobby(); // goes straight into the exam if it has already started
})();
