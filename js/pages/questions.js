import { state, save, subjects, topics, nextId } from '../store.js';
import { icon, esc, pageHead, modal, confirmDialog, toast, empty, option, plural, importDialog, str, LETTERS } from '../ui.js';

let root;
const f = { q: '', subject: '', difficulty: '' };
const DIFFICULTY = ['Easy', 'Medium', 'Hard'];

export function render(el, params) {
  root = el;
  root.innerHTML = `
    ${pageHead('Question Bank', 'Multiple-choice questions you can reuse across examinations.',
      `<button class="btn" data-action="import">${icon('upload')} Import from Excel</button><button class="btn btn-primary" data-action="new">${icon('plus')} Add question</button>`)}
    <section class="card">
      <div class="toolbar">
        <label class="search">${icon('search')}<input class="input" type="search" placeholder="Search questions and answers" value="${esc(f.q)}" aria-label="Search questions" data-f="q"></label>
        <select class="input auto" data-f="subject" aria-label="Subject"><option value="">All subjects</option>${subjects().map((s) => option(s, f.subject)).join('')}</select>
        <select class="input auto" data-f="difficulty" aria-label="Difficulty"><option value="">Any difficulty</option>${DIFFICULTY.map((d) => option(d, f.difficulty)).join('')}</select>
        <span class="faint small toolbar-end" data-count></span>
      </div>
      <div data-list></div>
    </section>`;
  root.oninput = (e) => { const k = e.target.dataset.f; if (k) { f[k] = e.target.value; draw(); } };
  root.onclick = (e) => {
    const a = e.target.closest('[data-action]');
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (!a) return;
    ({ new: () => openForm(), import: openImport, edit: () => openForm(id), delete: () => remove(id), clear: () => { Object.assign(f, { q: '', subject: '', difficulty: '' }); render(root, new URLSearchParams()); } })[a.dataset.action]?.();
  };
  draw();
  if (params.has('new')) openForm();
  if (params.has('import')) openImport();
}

function draw() {
  const q = f.q.trim().toLowerCase();
  const list = state.questions.filter((x) => (!f.subject || x.subject === f.subject) && (!f.difficulty || x.difficulty === f.difficulty)
    && `${x.text} ${x.options.join(' ')} ${x.topic}`.toLowerCase().includes(q));
  root.querySelector('[data-count]').textContent = list.length === state.questions.length ? plural(list.length, 'question') : `${list.length} of ${state.questions.length} questions`;
  const usedIn = (id) => state.exams.filter((e) => e.questionIds.includes(id)).length;
  root.querySelector('[data-list]').innerHTML = list.length ? `<div class="q-list">${list.map((x) => `
    <article class="q-item" data-id="${x.id}">
      <div class="q-meta"><span class="tag">${esc(x.subject)}</span><span>${esc(x.topic)}</span><span class="sep">·</span>
        <span class="diff d-${x.difficulty.toLowerCase()}">${x.difficulty}</span><span class="sep">·</span><span>${plural(x.marks, 'mark')}</span>
        ${usedIn(x.id) ? `<span class="sep">·</span><span>Used in ${plural(usedIn(x.id), 'exam')}</span>` : ''}</div>
      <div class="row-actions">
        <button class="btn btn-ghost btn-icon" data-action="edit" title="Edit" aria-label="Edit question">${icon('edit')}</button>
        <button class="btn btn-ghost btn-icon danger" data-action="delete" title="Delete" aria-label="Delete question">${icon('trash')}</button></div>
      <p class="q-text">${esc(x.text)}</p>
      <ul class="q-opts">${x.options.map((o, i) => `<li class="${i === x.answer ? 'correct' : ''}"><span class="letter${i === x.answer ? ' on' : ''}">${LETTERS[i]}</span>${esc(o)}</li>`).join('')}</ul>
    </article>`).join('')}</div>`
    : state.questions.length
      ? empty('search', 'No questions match', 'Try another search or filter.', `<button class="btn" data-action="clear">Clear filters</button>`)
      : empty('questions', 'Your question bank is empty', 'Add a question or import a spreadsheet.', `<button class="btn btn-primary" data-action="new">${icon('plus')} Add question</button>`);
}

function openForm(id) {
  const x = state.questions.find((q) => q.id === id);
  const last = state.questions.at(-1);
  const defaults = x ?? { text: '', options: ['', '', '', ''], answer: null, marks: 1, difficulty: 'Medium', subject: f.subject || last?.subject || '', topic: '' };
  modal({
    title: x ? 'Edit question' : 'Add question',
    subtitle: 'Write the question, fill in four answers and click the letter of the correct one.',
    submit: x ? 'Save changes' : 'Save question',
    secondary: x ? '' : 'Save and add another',
    body: `
      <div class="field"><label for="q-text">Question</label><textarea id="q-text" class="input" name="text" rows="3" required placeholder="e.g. What is the capital of France?">${esc(defaults.text)}</textarea></div>
      <fieldset class="field opts-edit"><legend class="label">Answers <span class="faint">· click a letter to mark the correct answer</span></legend>
        ${LETTERS.map((L, i) => `<div class="opt-row">
          <label class="letter-pick" title="Mark ${L} as correct"><input type="radio" class="sr" name="answer" value="${i}" required${defaults.answer === i ? ' checked' : ''} aria-label="${L} is correct">${L}</label>
          <input class="input" name="opt${i}" required placeholder="Answer ${L}" value="${esc(defaults.options[i])}" aria-label="Answer ${L}" autocomplete="off">
          <span class="correct-tag">${icon('check', 13)} Correct</span></div>`).join('')}
      </fieldset>
      <div class="grid-2">
        <div class="field"><label for="q-subject">Subject</label><input id="q-subject" class="input" name="subject" required list="dl-subjects" value="${esc(defaults.subject)}" placeholder="e.g. Mathematics" autocomplete="off"></div>
        <div class="field"><label for="q-topic">Topic</label><input id="q-topic" class="input" name="topic" required list="dl-topics" value="${esc(defaults.topic)}" placeholder="e.g. Algebra" autocomplete="off"></div>
      </div>
      <div class="grid-2">
        <div class="field"><span class="label">Difficulty</span><div class="seg seg-radio">${DIFFICULTY.map((d) => `<label><input type="radio" class="sr" name="difficulty" value="${d}"${d === defaults.difficulty ? ' checked' : ''}>${d}</label>`).join('')}</div></div>
        <div class="field"><label for="q-marks">Marks</label><input id="q-marks" class="input" type="number" name="marks" min="1" max="20" required value="${defaults.marks}"></div>
      </div>
      <datalist id="dl-subjects">${subjects().map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
      <datalist id="dl-topics">${topics().map((s) => `<option value="${esc(s)}">`).join('')}</datalist>`,
    onMount(d, form) {
      // Native "required" on a hidden radio cannot show its bubble, so explain it ourselves.
      form.querySelector('[value=primary]').addEventListener('click', () => {
        if (!form.querySelector('[name=answer]:checked')) toast('Click the letter of the correct answer.', 'error');
      });
      if (!x) form.elements.text.focus();
    },
    onSubmit(fd, intent, form) {
      const data = {
        text: str(fd.get('text')), options: LETTERS.map((_, i) => str(fd.get(`opt${i}`))), answer: +fd.get('answer'),
        marks: +fd.get('marks'), subject: str(fd.get('subject')), topic: str(fd.get('topic')), difficulty: fd.get('difficulty'),
      };
      if (new Set(data.options.map((o) => o.toLowerCase())).size < 4) return toast('Each answer must be different.', 'error'), false;
      if (x) Object.assign(x, data);
      else state.questions.push({ id: nextId('Q', state.questions), ...data });
      save(); draw();
      toast(x ? 'Question updated' : 'Question added');
      if (intent === 'secondary') {
        // Keep subject, topic, difficulty and marks: the next question is usually on the same theme.
        form.elements.text.value = '';
        LETTERS.forEach((_, i) => { form.elements[`opt${i}`].value = ''; });
        form.querySelectorAll('[name=answer]').forEach((r) => { r.checked = false; });
        form.elements.text.focus();
        return false;
      }
    },
  });
}

function openImport() {
  importDialog({
    title: 'Import questions', noun: 'questions',
    columns: ['Question', 'A', 'B', 'C', 'D', 'Answer', 'Marks', 'Subject', 'Topic', 'Difficulty'],
    sample: [
      ['What is 7 × 8?', '54', '56', '64', '48', 'B', 1, 'Mathematics', 'Number', 'Easy'],
      ['Which planet is closest to the Sun?', 'Venus', 'Earth', 'Mercury', 'Mars', 'C', 1, 'Physics', 'Space', 'Easy'],
    ],
    parse(rows) {
      const items = [], errors = [];
      for (const r of rows) {
        const text = str(r.question);
        const options = ['a', 'b', 'c', 'd'].map((k) => str(r[k] ?? r[`option${k}`]));
        const ans = str(r.answer ?? r.correct ?? r.correctanswer).toUpperCase();
        let answer = ans.length === 1 ? 'ABCD'.indexOf(ans) : -1;
        if (answer < 0 && /^[1-4]$/.test(ans)) answer = +ans - 1;
        if (answer < 0 && ans) answer = options.findIndex((o) => o.toUpperCase() === ans);
        if (!text) { errors.push(`Row ${r._row}: the question is empty`); continue; }
        if (options.some((o) => !o)) { errors.push(`Row ${r._row}: needs all four answers (A–D)`); continue; }
        if (answer < 0) { errors.push(`Row ${r._row}: Answer must be A, B, C or D`); continue; }
        items.push({
          text, options, answer, marks: Math.min(20, Math.max(1, Math.round(+r.marks || 1))),
          subject: str(r.subject) || 'General', topic: str(r.topic) || 'General',
          difficulty: DIFFICULTY.find((d) => d.toLowerCase() === str(r.difficulty).toLowerCase()) || 'Medium',
        });
      }
      return { items, errors };
    },
    onImport(items) {
      for (const q of items) state.questions.push({ id: nextId('Q', state.questions), ...q });
      save(); render(root, new URLSearchParams()); // re-render so new subjects appear in the filter
    },
  });
}

async function remove(id) {
  const x = state.questions.find((q) => q.id === id);
  if (!x) return;
  const exams = state.exams.filter((e) => e.questionIds.includes(id));
  // Past results are marked against the bank, so deleting a sat question would change students' scores.
  const sat = exams.filter((e) => e.status === 'active' || e.status === 'completed');
  if (sat.length) {
    return modal({ title: 'This question is in use', size: 'sm',
      body: `<p class="muted m0">Students have already answered it in <strong>${esc(sat[0].title)}</strong>${sat.length > 1 ? ` and ${plural(sat.length - 1, 'other examination')}` : ''}. Deleting it would change their results, so it can only be edited.</p>` });
  }
  const ok = await confirmDialog({
    title: 'Delete question?',
    message: `“${esc(x.text)}” will be removed from the bank${exams.length ? ` and from ${plural(exams.length, 'examination')} that use${exams.length === 1 ? 's' : ''} it` : ''}. This cannot be undone.`,
  });
  if (!ok) return;
  state.questions = state.questions.filter((q) => q.id !== id);
  exams.forEach((e) => { e.questionIds = e.questionIds.filter((q) => q !== id); });
  save(); draw();
  toast('Question deleted');
}
