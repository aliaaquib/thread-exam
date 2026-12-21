import { state, save, resetDemo } from '../store.js';
import { icon, esc, pageHead, toast, confirmDialog, str } from '../ui.js';
import { refreshSidebar } from '../app.js';

export function render(root) {
  const s = state.settings;
  const text = (name, label, hint = '', attrs = '') => `<div class="field"><label for="set-${name}">${label}</label>
    <input id="set-${name}" class="input" name="${name}" value="${esc(s[name])}" ${attrs}>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
  const toggle = (name, label, hint) => `<label class="toggle-row"><span><strong>${label}</strong><span class="hint">${hint}</span></span>
    <input type="checkbox" class="switch" name="${name}"${s[name] ? ' checked' : ''}></label>`;

  root.innerHTML = `
    ${pageHead('Settings', 'School details, lab network and examination defaults.')}
    <form class="settings" novalidate>
      <section class="card settings-row"><div class="settings-intro"><h2>School</h2><p class="faint">Shown in the sidebar and on printed reports.</p></div>
        <div class="card-body stack">${text('school', 'School name', '', 'required maxlength="80"')}<div class="grid-2">${text('teacher', 'Teacher name', '', 'required maxlength="60"')}${text('lab', 'Lab name', '', 'required maxlength="40"')}</div></div></section>
      <section class="card settings-row"><div class="settings-intro"><h2>Lab network</h2><p class="faint">The address of this computer on the school network. Students type it into their browser.</p></div>
        <div class="card-body stack"><div class="grid-2">${text('address', 'Server address', 'Usually starts with 192.168. or 10.', 'required spellcheck="false"')}
          ${text('port', 'Port', 'Between 1024 and 65535', 'type="number" required min="1024" max="65535"')}</div></div></section>
      <section class="card settings-row"><div class="settings-intro"><h2>Examinations</h2><p class="faint">Defaults for new examinations and the student view.</p></div>
        <div class="card-body stack"><div class="grid-2">${text('duration', 'Default duration (minutes)', '', 'type="number" required min="5" max="300"')}${text('passMark', 'Pass mark (%)', 'Used for pass rates and colour coding.', 'type="number" required min="1" max="100"')}</div>
          ${toggle('shuffle', 'Shuffle question order', 'Each student sees the questions in a different order.')}
          ${toggle('showScore', 'Show score to students', 'Students see their mark on the final screen after submitting.')}</div></section>
      <div class="settings-actions"><button class="btn btn-primary">${icon('check')} Save settings</button></div>
      <section class="card settings-row danger-zone"><div class="settings-intro"><h2>Demo data</h2><p class="faint">Restore the sample school, students, questions and results.</p></div>
        <div class="card-body"><button type="button" class="btn btn-ghost danger" data-reset>${icon('refresh')} Reset to sample data</button></div></section>
    </form>`;

  const form = root.querySelector('form');
  form.onsubmit = (e) => {
    e.preventDefault();
    const bad = [...form.elements].find((el) => el.willValidate && !el.checkValidity());
    if (bad) { bad.focus(); return toast(`Check “${bad.labels[0]?.textContent ?? bad.name}”: ${bad.validationMessage}`, 'error'); }
    const fd = new FormData(form);
    Object.assign(s, {
      school: str(fd.get('school')), teacher: str(fd.get('teacher')), lab: str(fd.get('lab')), address: str(fd.get('address')),
      port: +fd.get('port'), duration: +fd.get('duration'), passMark: +fd.get('passMark'), shuffle: fd.has('shuffle'), showScore: fd.has('showScore'),
    });
    save(); refreshSidebar();
    toast('Settings saved');
  };
  root.querySelector('[data-reset]').onclick = async () => {
    const ok = await confirmDialog({ title: 'Reset to sample data?', message: 'Every examination, question, student and result you have added or changed on this computer will be replaced with the sample data. This cannot be undone.', confirm: 'Reset everything' });
    if (!ok) return;
    resetDemo(); refreshSidebar(); render(root);
    toast('Sample data restored');
  };
}
