// All app data lives here: one shared copy on the lab server (server.py), kept in sync by polling.

const Q = (subject, topic, difficulty, marks, text, options, answer) => ({ subject, topic, difficulty, marks, text, options, answer });

const QUESTIONS = [
  Q('Mathematics', 'Algebra', 'Easy', 1, 'Solve for x: 3x + 7 = 22', ['3', '5', '7', '15'], 1),
  Q('Mathematics', 'Algebra', 'Medium', 2, 'Expand and simplify (x + 4)(x − 2).', ['x² + 2x − 8', 'x² − 2x − 8', 'x² + 6x − 8', 'x² + 2x + 8'], 0),
  Q('Mathematics', 'Graphs', 'Easy', 1, 'What is the gradient of the line y = 4 − 2x?', ['4', '2', '−2', '−4'], 2),
  Q('Mathematics', 'Number', 'Medium', 2, 'Write 0.00052 in standard form.', ['5.2 × 10⁻⁴', '5.2 × 10⁴', '52 × 10⁻⁵', '0.52 × 10⁻³'], 0),
  Q('Mathematics', 'Geometry', 'Medium', 2, 'Each interior angle of a regular hexagon measures:', ['108°', '120°', '135°', '144°'], 1),
  Q('Mathematics', 'Percentages', 'Easy', 1, 'A coat costs £80 and is reduced by 15%. What is the sale price?', ['£65', '£68', '£72', '£12'], 1),
  Q('Mathematics', 'Algebra', 'Medium', 2, 'Which of these is a solution of x² − 5x + 6 = 0?', ['x = −2', 'x = 1', 'x = 3', 'x = 6'], 2),
  Q('Mathematics', 'Probability', 'Easy', 1, 'The probability of rain tomorrow is 0.35. What is the probability that it does not rain?', ['0.35', '0.55', '0.65', '0.75'], 2),
  Q('Mathematics', 'Geometry', 'Easy', 1, 'A right-angled triangle has shorter sides of 6 cm and 8 cm. How long is the hypotenuse?', ['10 cm', '12 cm', '14 cm', '48 cm'], 0),
  Q('Mathematics', 'Indices', 'Medium', 2, 'Simplify 2⁵ × 2³ ÷ 2⁴.', ['2²', '2⁴', '2⁶', '2¹²'], 1),
  Q('Computer Science', 'Data representation', 'Medium', 2, 'What is the denary value of the binary number 1011 0110?', ['172', '182', '186', '214'], 1),
  Q('Computer Science', 'Logic', 'Easy', 1, 'Which logic gate outputs 1 only when both of its inputs are 1?', ['OR', 'XOR', 'NOT', 'AND'], 3),
  Q('Computer Science', 'Data representation', 'Easy', 1, 'How many bits are there in one byte?', ['4', '8', '16', '1024'], 1),
  Q('Computer Science', 'Algorithms', 'Easy', 1, 'Which sorting algorithm repeatedly swaps adjacent items that are in the wrong order?', ['Merge sort', 'Insertion sort', 'Bubble sort', 'Binary sort'], 2),
  Q('Computer Science', 'Systems architecture', 'Medium', 2, 'What is the job of the program counter in the CPU?', ['Store the result of calculations', 'Hold the address of the next instruction', 'Decode the current instruction', 'Store data permanently'], 1),
  Q('Computer Science', 'Systems architecture', 'Easy', 1, 'Which of these is an example of secondary storage?', ['RAM', 'Cache', 'Solid state drive', 'Registers'], 2),
  Q('Computer Science', 'Algorithms', 'Hard', 3, 'A binary search is carried out on a sorted list of 64 items. What is the maximum number of comparisons needed?', ['6', '7', '32', '64'], 1),
  Q('Computer Science', 'Networks', 'Medium', 2, 'Which protocol is used to send email from a client to a mail server?', ['HTTP', 'FTP', 'SMTP', 'IMAP'], 2),
  Q('Computer Science', 'Data representation', 'Hard', 3, 'What is the hexadecimal equivalent of the denary number 200?', ['B8', 'C8', 'C2', 'D0'], 1),
  Q('Physics', 'Electricity', 'Easy', 1, 'What is the unit of electrical resistance?', ['Ampere', 'Volt', 'Ohm', 'Watt'], 2),
  Q('Physics', 'Motion', 'Easy', 1, 'A car travels 150 m in 10 s. What is its average speed?', ['1.5 m/s', '15 m/s', '150 m/s', '1500 m/s'], 1),
  Q('Physics', 'Waves', 'Medium', 2, 'Which type of electromagnetic wave has the shortest wavelength?', ['Radio waves', 'Visible light', 'X-rays', 'Gamma rays'], 3),
  Q('Physics', 'Forces', 'Medium', 2, 'A 2 kg object accelerates at 3 m/s². What resultant force acts on it?', ['1.5 N', '5 N', '6 N', '9 N'], 2),
  Q('Physics', 'Energy', 'Easy', 1, 'Which energy store increases when a spring is stretched?', ['Kinetic', 'Elastic potential', 'Thermal', 'Chemical'], 1),
  Q('Biology', 'Cells', 'Easy', 1, 'Which organelle is the site of aerobic respiration?', ['Nucleus', 'Ribosome', 'Mitochondrion', 'Cell membrane'], 2),
  Q('Biology', 'Organisation', 'Easy', 1, 'What is the main function of red blood cells?', ['Fight infection', 'Carry oxygen', 'Clot blood', 'Produce hormones'], 1),
  Q('Biology', 'Digestion', 'Medium', 2, 'Which enzyme breaks down starch into sugars?', ['Lipase', 'Protease', 'Amylase', 'Catalase'], 2),
  Q('Biology', 'Plants', 'Easy', 1, 'In which part of a plant cell does photosynthesis take place?', ['Chloroplast', 'Vacuole', 'Cell wall', 'Nucleus'], 0),
  Q('Biology', 'Genetics', 'Medium', 2, 'What does DNA stand for?', ['Deoxyribonucleic acid', 'Dinucleic acid', 'Deoxyribose nitrogen acid', 'Dual nucleic acid'], 0),
];

const CLASSES = {
  'Year 10A': ['Amara Okafor', 'Ethan Clarke', 'Priya Sharma', 'Lucas Moreau', 'Zainab Hussain', 'Oliver Bennett', 'Mei Lin Chen', 'Daniel Kowalski', 'Aisha Rahman', 'Samuel Adeyemi'],
  'Year 10B': ['Hannah Williams', 'Yusuf Ali', "Grace O'Connor", 'Arjun Patel', 'Sofia Rossi', 'Noah Thompson', 'Fatima Malik', 'Leo Fischer', 'Chloe Martin', 'Ibrahim Sesay', 'Emily Nguyen', 'Jacob Evans'],
  'Year 11A': ['Maya Kapoor', 'Thomas Wright', 'Layla Ahmed', 'Benjamin Hughes', 'Nadia Petrova', 'Kwame Mensah', 'Isabella Costa', 'Ryan Murphy', 'Sara Haddad', 'Joseph Lee'],
  'Year 9B': ['Ava Robinson', 'Omar Farouk', 'Lily Zhang', 'Harry Walker', 'Ruby Singh', 'Adam Novak', 'Elif Yilmaz', 'Max Turner'],
};

const pad = (n, w = 2) => String(n).padStart(w, '0');

function at(days, h, m) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + (days < 0 ? -1 : 1)); // school days only
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

function seed() {
  const questions = QUESTIONS.map((q, i) => ({ id: `Q-${pad(i + 1, 3)}`, ...q }));
  let n = 1001;
  const students = Object.entries(CLASSES).flatMap(([cls, names]) => names.map((name) => ({ id: `TS-${n++}`, name, class: cls })));

  const E = (id, title, subject, cls, start, duration, status, qs) =>
    ({ id, title, subject, class: cls, start, duration, status, startedAt: null, questionIds: qs.map((x) => `Q-${pad(x, 3)}`) });
  const exams = [E('EX-206', 'Number & Percentages Review', 'Mathematics', 'Year 11A', at(2, 9, 0), 30, 'scheduled', [4, 6, 8, 9, 10, 5])];

  const pcs = Array.from({ length: 26 }, (_, i) => ({ id: `PC-${pad(i + 1)}`, ip: `192.168.1.${101 + i}`, status: 'available', studentId: null, progress: 0 }));
  const results = [];

  return {
    settings: {
      school: 'Riverside Secondary School', teacher: 'Ms Daniels', lab: 'Computer Lab 2',
      address: '192.168.0.177', port: 4321, duration: 30, passMark: 50, shuffle: true, showScore: true,
    },
    questions, students, exams, results, pcs,
  };
}

// ---------- sync with the lab server ----------
// shortcut: the whole state is re-sent on change and polled every 1.5 s; fine for one lab of ~30 computers.
const KEYS = ['settings', 'questions', 'students', 'exams', 'results', 'pcs'];
let version = -1;
let synced = {}; // JSON of every item as the server last had it, to send only what changed
let pending = []; // patches not yet accepted by the server, retried so no answer is lost
let online = true;

function snapshot() {
  synced = Object.fromEntries(KEYS.map((k) => [k, k === 'settings' ? JSON.stringify(state.settings) : new Map(state[k].map((x) => [x.id, JSON.stringify(x)]))]));
}

async function api(path, body) {
  const res = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!res.ok && res.status !== 204) throw new Error(`Server replied ${res.status}`);
  return res.status === 204 ? null : res.json();
}

function setOnline(value) {
  if (online === value) return;
  online = value;
  dispatchEvent(new Event('connection'));
}
export const isOnline = () => online;

let first;
try {
  first = await api('/api/state');
} catch {
  document.body.innerHTML = `<main style="font:16px/1.6 system-ui;max-width:520px;margin:15vh auto;padding:0 24px"><h1 style="font-size:22px">Thread Exam server is not running</h1>
    <p>On the teacher's computer, open Terminal in the <code>thread-exam</code> folder and run:</p><pre style="background:#f1f3f6;padding:12px 14px;border-radius:8px">python3 server.py</pre><p>Then reload this page.</p></main>`;
  throw new Error('Thread Exam server not reachable');
}
export const state = first.data ?? seed();
export const whoami = await api('/api/whoami');
version = first.version;
if (!first.data) await api('/api/init', { data: state }); // very first run: the teacher's computer creates the sample school
snapshot();

/** Sends whatever changed since the last sync. Call after every change. */
export function save() {
  const patch = { sets: {}, upserts: {}, deletes: {} };
  let changed = false;
  for (const k of KEYS) {
    if (k === 'settings') {
      if (JSON.stringify(state.settings) !== synced.settings) { patch.sets.settings = state.settings; changed = true; }
      continue;
    }
    const now = new Map(state[k].map((x) => [x.id, JSON.stringify(x)]));
    const ups = state[k].filter((x) => synced[k].get(x.id) !== now.get(x.id));
    const dels = [...synced[k].keys()].filter((id) => !now.has(id));
    if (ups.length) { patch.upserts[k] = ups; changed = true; }
    if (dels.length) { patch.deletes[k] = dels; changed = true; }
  }
  snapshot();
  if (changed) { pending.push(patch); flush(); }
}

let flushing = false;
async function flush() {
  if (flushing) return;
  flushing = true;
  while (pending.length) {
    try {
      await api('/api/patch', pending[0]);
      pending.shift();
      setOnline(true);
    } catch {
      setOnline(false);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  flushing = false;
}

async function poll() {
  // Never swap data under an open dialog (a form may hold objects from the old copy) or unsent changes.
  if (!pending.length && !document.querySelector('dialog[open]')) {
    try {
      const fresh = await api(`/api/state?v=${version}`);
      setOnline(true);
      if (fresh && !pending.length && !document.querySelector('dialog[open]')) {
        version = fresh.version;
        Object.assign(state, fresh.data);
        snapshot();
        dispatchEvent(new Event('remote-change'));
      }
    } catch { setOnline(false); }
  }
  setTimeout(poll, 1500);
}
setTimeout(poll, 1500);

export async function resetDemo() {
  Object.assign(state, seed());
  await api('/api/init', { data: state, force: true });
  snapshot();
}

// ---------- lookups ----------
const byId = (list, id) => list.find((x) => x.id === id);
export const question = (id) => byId(state.questions, id);
export const student = (id) => byId(state.students, id);
export const exam = (id) => byId(state.exams, id);
export const classes = () => [...new Set(state.students.map((s) => s.class))].sort();
export const subjects = () => [...new Set(state.questions.map((q) => q.subject))].sort();
export const topics = () => [...new Set(state.questions.map((q) => q.topic))].sort();

export const nextId = (prefix, list, width = 3) =>
  `${prefix}-${pad(Math.max(0, ...list.map((x) => parseInt(x.id.split('-').pop(), 10) || 0)) + 1, width)}`;

export function examTotals(e) {
  const qs = e.questionIds.map(question).filter(Boolean);
  return { count: qs.length, marks: qs.reduce((s, q) => s + q.marks, 0) };
}

export const examEnd = (e) => new Date(+new Date(e.start) + e.duration * 60000);

/** Marks an attempt. `answers` maps question id → chosen option index (0–3). */
export function score(e, answers) {
  let correct = 0, incorrect = 0, marks = 0, total = 0, count = 0;
  for (const id of e.questionIds) {
    const q = question(id);
    if (!q) continue;
    count++;
    total += q.marks;
    const a = answers[id];
    if (a == null) continue;
    if (a === q.answer) { correct++; marks += q.marks; } else incorrect++;
  }
  return { count, correct, incorrect, unanswered: count - correct - incorrect, marks, total, percent: total ? Math.round((marks / total) * 100) : 0 };
}

/** A result joined with its exam, student and score, or null if either was deleted. */
export function resultRow(r) {
  const e = exam(r.examId), s = student(r.studentId);
  return e && s ? { ...r, exam: e, student: s, ...score(e, r.answers) } : null;
}

// ---------- examination lifecycle ----------
// draft → scheduled → lobby (status "active", students join and wait) → running (teacher pressed Start) → completed
export const examStage = (e) => (e.status === 'active' ? (e.startedAt ? 'running' : 'lobby') : e.status);
export const NEXT_STEP = {
  draft: ['schedule', 'Schedule'], scheduled: ['open', 'Open lobby'], lobby: ['start', 'Start examination'],
  running: ['end', 'End examination'], completed: [null, 'View results'],
};

export function advanceExam(e, step) {
  if (step === 'schedule') e.status = 'scheduled';
  if (step === 'open') Object.assign(e, { status: 'active', startedAt: null });
  if (step === 'start') e.startedAt = e.start = new Date().toISOString(); // everyone's clock starts now
  if (step === 'end') {
    e.status = 'completed';
    // Students still waiting in the lobby never started: free their computers. Those mid-exam submit by themselves.
    state.pcs.forEach((p) => { if (p.examId === e.id && p.status === 'connected') Object.assign(p, { status: 'available', studentId: null, examId: null, progress: 0 }); });
  }
}

/** Students waiting in the lobby, sitting, and finished, for one exam. */
export function labCounts(e) {
  const pcs = state.pcs.filter((p) => p.examId === e.id);
  return { lobby: pcs.filter((p) => p.status === 'connected').length, sitting: pcs.filter((p) => p.status === 'in-exam').length, done: state.results.filter((r) => r.examId === e.id).length };
}
