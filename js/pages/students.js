import { state, save, classes, nextId, resultRow } from '../store.js';
import { icon, esc, pageHead, modal, confirmDialog, toast, empty, option, plural, importDialog, str, avatar, pctClass } from '../ui.js';

let root;
const f = { q: '', cls: '' };

export function render(el, params) {
  root = el;
  root.innerHTML = `
    ${pageHead('Students', 'Your class lists. Students join an exam by typing their name; new names are added here automatically.',
      `<button class="btn" data-action="import">${icon('upload')} Import from Excel</button><button class="btn btn-primary" data-action="new">${icon('plus')} Add student</button>`)}
    <section class="card">
      <div class="toolbar">
        <label class="search">${icon('search')}<input class="input" type="search" placeholder="Search by name or ID" value="${esc(f.q)}" aria-label="Search students" data-f="q"></label>
        <select class="input auto" data-f="cls" aria-label="Class"><option value="">All classes</option>${classes().map((c) => option(c, f.cls)).join('')}</select>
        <span class="faint small toolbar-end" data-count></span>
      </div>
      <div data-list></div>
    </section>`;
  root.oninput = (e) => { const k = e.target.dataset.f; if (k) { f[k] = e.target.value; draw(); } };
  root.onclick = (e) => {
    const a = e.target.closest('[data-action]');
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (!a) return id && openForm(id);
    ({ new: () => openForm(), import: openImport, edit: () => openForm(id), delete: () => remove(id), report: () => { location.hash = `#/results?student=${id}`; } })[a.dataset.action]?.();
  };
  draw();
  if (params.has('new')) openForm();
}

function draw() {
  const q = f.q.trim().toLowerCase();
  const list = state.students.filter((s) => (!f.cls || s.class === f.cls) && `${s.name} ${s.id}`.toLowerCase().includes(q))
    .sort((a, b) => a.class.localeCompare(b.class) || a.name.localeCompare(b.name));
  root.querySelector('[data-count]').textContent = list.length === state.students.length ? plural(list.length, 'student') : `${list.length} of ${state.students.length} students`;
  const rows = state.results.map(resultRow).filter(Boolean);
  const pass = state.settings.passMark;
  root.querySelector('[data-list]').innerHTML = list.length ? `<div class="table-wrap"><table>
    <thead><tr><th>Student</th><th>Student ID</th><th>Class</th><th class="right">Exams taken</th><th class="right">Average</th><th><span class="sr">Actions</span></th></tr></thead>
    <tbody>${list.map((s) => {
      const mine = rows.filter((r) => r.studentId === s.id);
      const avg = mine.length ? Math.round(mine.reduce((t, r) => t + r.percent, 0) / mine.length) : null;
      return `<tr class="clickable" data-id="${s.id}">
        <td><div class="who">${avatar(s.name)}<strong>${esc(s.name)}</strong></div></td>
        <td><span class="mono">${esc(s.id)}</span></td><td>${esc(s.class)}</td>
        <td class="right num">${mine.length}</td>
        <td class="right">${avg == null ? '<span class="faint">—</span>' : `<span class="pct ${pctClass(avg, pass)} num">${avg}%</span>`}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-icon" data-action="report" title="View results" aria-label="Results for ${esc(s.name)}">${icon('results')}</button>
          <button class="btn btn-ghost btn-icon" data-action="edit" title="Edit" aria-label="Edit ${esc(s.name)}">${icon('edit')}</button>
          <button class="btn btn-ghost btn-icon danger" data-action="delete" title="Delete" aria-label="Delete ${esc(s.name)}">${icon('trash')}</button></div></td></tr>`;
    }).join('')}</tbody></table></div>`
    : state.students.length ? empty('search', 'No students match', 'Try another name, ID or class.')
      : empty('students', 'No students yet', 'Add students one by one or import a class list.', `<button class="btn btn-primary" data-action="new">${icon('plus')} Add student</button>`);
}

function openForm(id) {
  const s = state.students.find((x) => x.id === id);
  modal({
    title: s ? 'Edit student' : 'Add student', size: 'sm',
    submit: s ? 'Save changes' : 'Add student', secondary: s ? '' : 'Add and add another',
    body: `
      <div class="field"><label for="st-name">Full name</label><input id="st-name" class="input" name="name" required maxlength="80" value="${esc(s?.name ?? '')}" placeholder="e.g. Amara Okafor" autocomplete="off"></div>
      <div class="field"><label for="st-id">Student ID</label><input id="st-id" class="input mono-input" name="id" required maxlength="20" value="${esc(s?.id ?? nextId('TS', state.students, 4))}"${s ? ' readonly' : ''} autocomplete="off">
        <span class="hint">${s ? 'IDs cannot be changed because results are linked to them.' : 'Students type this to sign in. Suggested automatically — change it to match your school’s IDs.'}</span></div>
      <div class="field"><label for="st-class">Class / group</label><input id="st-class" class="input" name="class" required list="dl-classes" value="${esc(s?.class ?? f.cls ?? '')}" placeholder="e.g. Year 10A" autocomplete="off"></div>
      <datalist id="dl-classes">${classes().map((c) => `<option value="${esc(c)}">`).join('')}</datalist>`,
    onMount(d, form) { form.elements.name.focus(); },
    onSubmit(fd, intent, form) {
      const data = { name: str(fd.get('name')), class: str(fd.get('class')) };
      if (s) Object.assign(s, data);
      else {
        const newId = str(fd.get('id')).toUpperCase();
        if (state.students.some((x) => x.id.toUpperCase() === newId)) return toast(`Student ID ${newId} is already in use.`, 'error'), false;
        state.students.push({ id: newId, ...data });
      }
      save(); draw();
      toast(s ? 'Student updated' : `${data.name} added`);
      if (intent === 'secondary') {
        form.elements.name.value = '';
        form.elements.id.value = nextId('TS', state.students, 4);
        form.elements.name.focus();
        return false;
      }
      if (!s) render(root, new URLSearchParams()); // a new class may need to appear in the filter
    },
  });
}

function openImport() {
  importDialog({
    title: 'Import students', noun: 'students',
    columns: ['Name', 'Student ID', 'Class'],
    sample: [['Amara Okafor', 'TS-2001', 'Year 10A'], ['Ethan Clarke', 'TS-2002', 'Year 10A']],
    parse(rows) {
      const items = [], errors = [];
      const taken = new Set(state.students.map((s) => s.id.toUpperCase()));
      for (const r of rows) {
        const name = str(r.name ?? r.studentname ?? r.fullname);
        const id = str(r.studentid ?? r.id).toUpperCase();
        const cls = str(r.class ?? r.group ?? r.classgroup ?? r.form);
        if (!name || !id || !cls) { errors.push(`Row ${r._row}: needs a name, student ID and class`); continue; }
        if (taken.has(id)) { errors.push(`Row ${r._row}: ID ${id} already exists`); continue; }
        taken.add(id);
        items.push({ id, name, class: cls });
      }
      return { items, errors };
    },
    onImport(items) {
      state.students.push(...items);
      save(); render(root, new URLSearchParams());
    },
  });
}

async function remove(id) {
  const s = state.students.find((x) => x.id === id);
  if (!s) return;
  const n = state.results.filter((r) => r.studentId === id).length;
  const ok = await confirmDialog({
    title: 'Delete student?',
    message: `<strong>${esc(s.name)}</strong> (${esc(s.id)}) will be removed${n ? `, together with ${plural(n, 'examination result')}` : ''}. This cannot be undone.`,
  });
  if (!ok) return;
  state.students = state.students.filter((x) => x.id !== id);
  state.results = state.results.filter((r) => r.studentId !== id);
  state.pcs.forEach((p) => { if (p.studentId === id) Object.assign(p, { studentId: null, status: 'available', progress: 0 }); });
  save(); draw();
  toast('Student deleted');
}
