/* TACAGS staff portal (Admin, Teacher, Bursar, Principal). Frontend demo: data lives in localStorage until the backend is connected. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const naira = n => '₦' + Number(n || 0).toLocaleString('en-NG');
const db = {
  get(k, d) { try { const v = localStorage.getItem('tacags_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tacags_' + k, JSON.stringify(v)); } catch (e) {} }
};
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); };

/* ---------- Auth ---------- */
let user = null; try { user = JSON.parse(localStorage.getItem('user')); } catch (e) {}
if (!user || user.r !== 'Staff') location.replace('../login.html?role=staff');
const ROLE = (user && user.sr) || 'Admin';
const PAGES = { home: 'Overview', profile: 'Edit Profile', students: 'Students', admissions: 'Admissions', classes: 'Classes', staff: 'Staff', attendance: 'Attendance', results: 'Results', fees: 'Fees', payments: 'Payments', announcements: 'Announcements', complaints: 'Complaints', password: 'Change Password' };
const ACCESS = {
  Admin: ['home', 'profile', 'students', 'admissions', 'classes', 'staff', 'attendance', 'results', 'fees', 'payments', 'announcements', 'complaints', 'password'],
  Teacher: ['home', 'profile', 'students', 'attendance', 'results', 'announcements', 'password'],
  Bursar: ['home', 'profile', 'students', 'fees', 'payments', 'password'],
  Principal: ['home', 'profile', 'students', 'classes', 'staff', 'attendance', 'results', 'announcements', 'complaints', 'password']
};
const can = { // who may change data, not just view it
  students: ROLE === 'Admin', staff: ROLE === 'Admin', fees: ['Admin', 'Bursar'].includes(ROLE), payments: ['Admin', 'Bursar'].includes(ROLE),
  attendance: ['Admin', 'Teacher'].includes(ROLE), scores: ['Admin', 'Teacher'].includes(ROLE), publish: ['Admin', 'Principal'].includes(ROLE),
  announce: ['Admin', 'Principal'].includes(ROLE), complaints: ['Admin', 'Principal'].includes(ROLE)
};

/* ---------- Reference data ---------- */
const CLASSES = ['JSS 1', 'JSS 2', 'JSS 3', 'SSS 1', 'SSS 2', 'SSS 3'], SESSIONS = ['2026/2027', '2025/2026'], TERMS = ['First Term', 'Second Term', 'Third Term'];
const CUR = { session: '2026/2027', term: 'First Term' };
const CORE = ['Mathematics', 'English Language', 'Civic Education', 'Agricultural Science', 'Economics', 'Geography'];
const DEPT_SUBJ = { Sciences: ['Physics', 'Chemistry', 'Biology'], Art: ['Yoruba', 'Literature in English', 'Christian Religious Studies'], Commercial: ['Marketing', 'Financial Accounting', 'Commerce'] };
const subjectsOf = c => CORE.concat(c.startsWith('SSS') ? Object.values(DEPT_SUBJ).flat() : []);
const deptOf = s => Object.keys(DEPT_SUBJ).find(k => DEPT_SUBJ[k].includes(s));
const grade = t => t >= 75 ? 'A1' : t >= 70 ? 'B2' : t >= 65 ? 'B3' : t >= 60 ? 'C4' : t >= 55 ? 'C5' : t >= 50 ? 'C6' : t >= 45 ? 'D7' : t >= 40 ? 'E8' : 'F9';

/* ---------- Seed sample data on first run (delete these arrays when real data arrives) ---------- */
(function seed() {
  if (!db.get('students', null)) {
    const sp = [['JSS 1', 'General'], ['JSS 1', 'General'], ['JSS 2', 'General'], ['JSS 2', 'General'], ['JSS 3', 'General'], ['JSS 3', 'General'], ['SSS 1', 'Sciences'], ['SSS 1', 'Art'], ['SSS 2', 'Sciences'], ['SSS 2', 'Commercial'], ['SSS 3', 'Sciences'], ['SSS 3', 'Art']];
    db.set('students', sp.map((x, i) => ({ adm: 'TACAGS/24/' + String(i + 1).padStart(4, '0'), name: 'Sample Student ' + String(i + 1).padStart(2, '0'), cls: x[0], dept: x[1], gender: i % 2 ? 'Female' : 'Male', guardian: 'Sample Parent ' + (i + 1), gphone: '0800000' + String(1000 + i), status: 'Active' })));
  }
  if (!db.get('staffList', null)) db.set('staffList', [
    { id: 's1', name: 'Sample Vice Principal', role: 'Admin', subjects: '', classes: '', phone: '08000000101', email: '' },
    { id: 's2', name: 'Sample Bursar', role: 'Bursar', subjects: '', classes: '', phone: '08000000102', email: '' },
    { id: 's3', name: 'Sample Maths Teacher', role: 'Teacher', subjects: 'Mathematics', classes: 'JSS 1, JSS 2, SSS 1', phone: '08000000103', email: '' },
    { id: 's4', name: 'Sample English Teacher', role: 'Teacher', subjects: 'English Language', classes: 'JSS 3, SSS 2, SSS 3', phone: '08000000104', email: '' }]);
  if (!db.get('fees', null)) db.set('fees', [
    { id: 'tuition', name: 'Tuition', amt: 25000, cls: 'All' }, { id: 'levy', name: 'Development levy', amt: 5000, cls: 'All' },
    { id: 'books', name: 'Textbooks and materials', amt: 8000, cls: 'All' }, { id: 'uniform', name: 'Uniform and PE kit', amt: 7500, cls: 'All' }]);
})();
const students = () => db.get('students', []), staffList = () => db.get('staffList', []), fees = () => db.get('fees', []);
const feesFor = c => fees().filter(f => f.cls === 'All' || f.cls === c);
(function migrate() { // older sample records get a surname and staff get a login username
  const a = students(); let c = false; a.forEach(s => { if (!s.surname) { const w = s.name.split(' '); s.surname = w[0]; s.first = w.slice(1).join(' '); c = true; } }); if (c) db.set('students', a);
  const b = staffList(); let d = false; b.forEach((s, i) => { if (!s.login) { s.login = 'TACAGS/STF/' + String(i + 1).padStart(3, '0'); const w = s.name.split(' '); s.surname = w[0]; s.first = w.slice(1).join(' '); d = true; } }); if (d) db.set('staffList', b);
})();
const nextStaffLogin = () => 'TACAGS/STF/' + String(Math.max(0, ...staffList().map(s => parseInt(String(s.login).split('/').pop(), 10) || 0)) + 1).padStart(3, '0');
const slipModal = (list, title = 'Login details') => modal(`<h3>${title}</h3><p class="ro-note">Give these details to each person. The temporary password must be changed at first sign-in and is not shown again. If it is lost, use Reset password.</p>${tbl(['Name', 'Username', 'Temporary password'], list.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.user)}</td><td><b>${esc(x.pw)}</b></td></tr>`))}`, true);
const today = () => new Date().toISOString().slice(0, 10);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ---------- UI helpers ---------- */
const head = (t, r = '') => `<div class="sec"><h2>${t}</h2>${r}</div>`;
const opts = (a, sel) => a.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
const tbl = (cols, rows) => `<div class="tw"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${cols.length}">Nothing here yet.</td></tr>`}</tbody></table></div>`;
const field = (id, l, v = '', t = 'text', extra = '') => `<div><label for="${id}">${l}</label><input id="${id}" type="${t}" value="${esc(v)}" ${extra}><div class="err" id="e_${id}"></div></div>`;
const modal = (html, printable = false) => { $('#mbody').innerHTML = html; $('#mprint').style.display = printable ? '' : 'none'; $('#modal').classList.add('on'); };
const closeModal = () => $('#modal').classList.remove('on');
$('#mclose').onclick = closeModal; $('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
$('#mprint').onclick = () => { const b = $('#mbody'); b.classList.add('printable'); print(); b.classList.remove('printable'); };
const csvOut = (name, rows) => { const t = rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name; a.click(); };
const csvIn = t => t.split(/\r?\n/).filter(l => l.trim()).map(l => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; });
const nextAdm = () => { const n = Math.max(0, ...students().map(s => parseInt(String(s.adm).split('/').pop(), 10) || 0)) + 1; return 'TACAGS/' + String(new Date().getFullYear()).slice(2) + '/' + String(n).padStart(4, '0'); };
const digits = s => String(s || '').replace(/\D/g, '').length;

/* ---------- Views ---------- */
const views = {};

views.home = { r() {
  const st = students().filter(s => s.status === 'Active'), apps = Object.values(JSON.parse(localStorage.getItem('apps') || '{}'));
  const pub = db.get('published', []), cmp = db.get('complaints', []);
  const due = st.reduce((a, s) => a + outstanding(s).reduce((x, f) => x + f.amt, 0), 0), got = db.get('payments', []).filter(p => p.session === CUR.session && p.term === CUR.term).reduce((a, p) => a + p.total, 0);
  const k = (n, l, c = '') => `<div class="kpi ${c}"><b>${n}</b><small>${l}</small></div>`;
  const by = { Admin: [k(st.length, 'Active students'), k(apps.filter(a => a.status === 'Received').length, 'New applications', 'w'), k(staffList().length, 'Staff members', 'g'), k(cmp.filter(c => c.status !== 'Resolved').length, 'Open complaints', 'r')],
    Teacher: [k(st.length, 'Students in school'), k(CLASSES.length, 'Classes', 'g'), k(Object.keys(db.get('scores', {})).length, 'Score sheets saved', 'w')],
    Bursar: [k(naira(got), 'Collected this term', 'g'), k(naira(due), 'Outstanding', 'r'), k(db.get('payments', []).length, 'Payments recorded')],
    Principal: [k(st.length, 'Active students'), k(staffList().length, 'Staff members', 'g'), k(pub.length, 'Class results published', 'w'), k(cmp.filter(c => c.status !== 'Resolved').length, 'Open complaints', 'r')] }[ROLE];
  const links = ACCESS[ROLE].filter(p => !['home', 'password'].includes(p)).map(p => `<a class="btn ghost sm" href="${p}.html">${PAGES[p]}</a>`).join('');
  return head('Overview', `<span class="campus">${esc(ROLE)} · ${CUR.session} ${CUR.term}</span>`) + `<div class="kpis">${by.join('')}</div><div class="card"><h3>Go to</h3><div class="links">${links}</div></div><div class="note">Demo data. Records are saved in this browser only and will move to the database once the backend is connected.</div>`;
} };

views.students = { r() {
  return head('Students', `<span class="campus" id="cnt"></span>`) + `<div class="card"><div class="row sp"><div class="row"><input id="q" placeholder="Search name or admission number" aria-label="Search students" style="max-width:280px"><select id="fc" aria-label="Filter by class" style="max-width:150px"><option value="">All classes</option>${opts(CLASSES)}</select></div>
  <div class="row">${can.students ? '<button class="btn sm" id="add">Onboard student</button><label class="btn sm ghost" style="margin:0">Import CSV<input type="file" id="imp" accept=".csv" hidden></label>' : ''}<button class="btn sm ghost" id="exp">Export CSV</button></div></div>
  ${can.students ? '<p class="ro-note" style="margin:10px 0 0">Each new student gets their admission number as username and a temporary password. CSV columns: surname, other names, class, department, gender, guardian, guardian phone (first row is a header).</p>' : ''}</div><div class="card" id="list"></div>`;
}, b() {
  const form = (s = {}) => modal(`<h3>${s.adm ? 'Edit student' : 'Onboard a new student'}</h3><form id="sf" novalidate><div class="fgrid">${field('f_sur', 'Surname', s.surname)}${field('f_first', 'Other names', s.first)}<div><label for="f_cls">Class</label><select id="f_cls">${opts(CLASSES, s.cls)}</select></div><div><label for="f_dept">Department</label><select id="f_dept">${opts(['General', 'Sciences', 'Art', 'Commercial'], s.dept)}</select></div><div><label for="f_gen">Gender</label><select id="f_gen">${opts(['Male', 'Female'], s.gender)}</select></div>${field('f_guardian', 'Parent or guardian', s.guardian)}${field('f_gphone', 'Guardian phone', s.gphone, 'tel')}<div><label for="f_status">Status</label><select id="f_status">${opts(['Active', 'Left'], s.status)}</select></div></div><div class="row" style="margin-top:14px"><button class="btn g" type="submit">${s.adm ? 'Save student' : 'Save and create login'}</button></div></form>`);
  const draw = () => { const q = $('#q').value.toLowerCase(), c = $('#fc').value, rows = students().filter(s => (!c || s.cls === c) && (s.name + s.adm).toLowerCase().includes(q));
    $('#cnt').textContent = rows.length + ' shown of ' + students().length;
    $('#list').innerHTML = tbl(['Username (admission no.)', 'Name', 'Class', 'Dept', 'Gender', 'Guardian', 'Status', ''], rows.map(s => `<tr><td>${esc(s.adm)}</td><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${esc(s.dept)}</td><td>${esc(s.gender)}</td><td>${esc(s.guardian)}<br><small>${esc(s.gphone)}</small></td><td><span class="tag ${s.status === 'Active' ? 'ok' : 'no'}">${esc(s.status)}</span></td><td>${can.students ? `<button class="btn sm ghost" data-e="${esc(s.adm)}">Edit</button><button class="btn sm ghost" data-r="${esc(s.adm)}">Reset password</button><button class="btn sm ghost" data-d="${esc(s.adm)}">Delete</button>` : ''}</td></tr>`)); };
  $('#q').oninput = draw; $('#fc').onchange = draw; draw();
  $('#list').onclick = e => { const ed = e.target.dataset.e, dl = e.target.dataset.d, rs = e.target.dataset.r;
    if (ed) { form(students().find(s => s.adm === ed)); $('#sf').dataset.adm = ed; bindForm(); }
    if (rs && confirm('Reset this student\'s password? The old password will stop working.')) { const s = students().find(x => x.adm === rs); slipModal([{ name: s.name, user: s.adm, pw: Auth.issue(s.adm, s.surname, 'Student') }], 'Password reset'); }
    if (dl && confirm('Delete this student record and login? This cannot be undone.')) { db.set('students', students().filter(s => s.adm !== dl)); Auth.remove(dl); draw(); toast('Student deleted'); } };
  function bindForm() { $('#sf').onsubmit = e => { e.preventDefault(); const v = { surname: $('#f_sur').value.trim(), first: $('#f_first').value.trim(), cls: $('#f_cls').value, dept: $('#f_dept').value, gender: $('#f_gen').value, guardian: $('#f_guardian').value.trim(), gphone: $('#f_gphone').value.trim(), status: $('#f_status').value };
    v.name = (v.surname + ' ' + v.first).trim();
    $('#e_f_sur').textContent = v.surname.length < 2 ? 'Enter the surname.' : ''; $('#e_f_first').textContent = v.first ? '' : 'Enter the other names.'; $('#e_f_gphone').textContent = v.gphone && digits(v.gphone) < 10 ? 'Enter a valid phone number.' : '';
    if (v.surname.length < 2 || !v.first || (v.gphone && digits(v.gphone) < 10)) return;
    const all = students(), adm = e.target.dataset.adm;
    if (adm) { const i = all.findIndex(s => s.adm === adm); all[i] = Object.assign(all[i], v); db.set('students', all); closeModal(); draw(); toast('Student saved'); return; }
    const n = nextAdm(); all.push(Object.assign({ adm: n }, v)); db.set('students', all); const pw = Auth.issue(n, v.surname, 'Student'); draw(); slipModal([{ name: v.name, user: n, pw }], 'Student onboarded'); }; }
  if (can.students) { $('#add').onclick = () => { form(); bindForm(); };
    $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const rows = csvIn(t).slice(1), all = students(), made = []; let bad = 0;
      rows.forEach(r => { const cls = CLASSES.find(c => c.toLowerCase().replace(/\s/g, '') === String(r[2] || '').toLowerCase().replace(/\s/g, '')); if (!r[0] || !r[1] || !cls) { bad++; return; }
        const adm = nextAdm(), name = (r[0] + ' ' + r[1]).trim(); all.push({ adm, surname: r[0], first: r[1], name, cls, dept: r[3] || 'General', gender: r[4] || '', guardian: r[5] || '', gphone: r[6] || '', status: 'Active' }); db.set('students', all); made.push({ name, user: adm, pw: Auth.issue(adm, r[0], 'Student') }); });
      draw(); e.target.value = ''; if (made.length) slipModal(made, `${made.length} student${made.length === 1 ? '' : 's'} onboarded` + (bad ? ` (${bad} invalid row${bad === 1 ? '' : 's'} skipped)` : '')); else toast('No valid rows found. Check the column order.'); }); }; }
  $('#exp').onclick = () => csvOut('tacags-students.csv', [['Admission no.', 'Surname', 'Other names', 'Class', 'Department', 'Gender', 'Guardian', 'Guardian phone', 'Status']].concat(students().map(s => [s.adm, s.surname, s.first, s.cls, s.dept, s.gender, s.guardian, s.gphone, s.status])));
} };

views.admissions = { r() {
  const apps = JSON.parse(localStorage.getItem('apps') || '{}'), ids = Object.keys(apps);
  return head('Admissions', `<span class="campus">${ids.length} application${ids.length === 1 ? '' : 's'}</span>`) + `<div class="note">Applications come from the public Admissions form. They appear here when that form is submitted on this same browser; with the backend they will arrive from every visitor.</div><div class="card">${tbl(['Number', 'Student', 'Class', 'Parent', 'Contact', 'Date', 'Status', ''], ids.reverse().map(i => { const a = apps[i]; return `<tr><td>${esc(i)}</td><td>${esc(a.student)}</td><td>${esc(a.cls)}</td><td>${esc(a.parent || '-')}</td><td>${esc(a.phone || '-')}<br><small>${esc(a.email || '')}</small></td><td>${esc(a.date)}</td><td><select data-s="${esc(i)}" aria-label="Status for ${esc(i)}">${opts(['Received', 'Under review', 'Admitted', 'Rejected'], a.status)}</select></td><td>${a.status === 'Admitted' && !a.adm ? `<button class="btn sm g" data-a="${esc(i)}">Create student record</button>` : a.adm ? esc(a.adm) : ''}</td></tr>`; }))}</div>`;
}, b() {
  const save = a => localStorage.setItem('apps', JSON.stringify(a));
  $$('[data-s]').forEach(s => s.onchange = () => { const a = JSON.parse(localStorage.getItem('apps')); a[s.dataset.s].status = s.value; save(a); toast('Status updated'); show(); });
  $$('[data-a]').forEach(b => b.onclick = () => { const a = JSON.parse(localStorage.getItem('apps')), x = a[b.dataset.a], all = students(), adm = nextAdm();
    const w = String(x.student).trim().split(/\s+/), sur = w[0], first = w.slice(1).join(' '); all.push({ adm, surname: sur, first, name: x.student, cls: CLASSES.includes(x.cls) ? x.cls : 'JSS 1', dept: 'General', gender: '', guardian: x.parent || '', gphone: x.phone || '', status: 'Active' }); db.set('students', all); x.adm = adm; save(a); show(); slipModal([{ name: x.student, user: adm, pw: Auth.issue(adm, sur, 'Student') }], 'Student onboarded'); });
} };

views.classes = { r() {
  return head('Classes') + `<div class="grid2">${CLASSES.map(c => { const st = students().filter(s => s.cls === c && s.status === 'Active'), tc = staffList().filter(t => t.classes.split(',').map(x => x.trim()).includes(c)).map(t => t.name);
    return `<div class="card"><h3>${c}</h3><p><b>${st.length}</b> student${st.length === 1 ? '' : 's'}</p><p class="ro-note">Teachers: ${tc.length ? esc(tc.join(', ')) : 'none assigned'}</p><button class="btn sm ghost" data-c="${c}">View students</button></div>`; }).join('')}</div>`;
}, b() { $$('[data-c]').forEach(b => b.onclick = () => modal(`<h3>${b.dataset.c}</h3>` + tbl(['Admission no.', 'Name', 'Dept'], students().filter(s => s.cls === b.dataset.c).map(s => `<tr><td>${esc(s.adm)}</td><td>${esc(s.name)}</td><td>${esc(s.dept)}</td></tr>`)), true)); } };

views.staff = { r() {
  return head('Staff', can.staff ? '<button class="btn sm" id="add">Onboard staff</button>' : '') + `<div class="card" id="list"></div>`;
}, b() {
  const draw = () => $('#list').innerHTML = tbl(['Username', 'Name', 'Portal role', 'Subjects', 'Classes', 'Phone', ''], staffList().map(s => `<tr><td>${esc(s.login)}</td><td>${esc(s.name)}</td><td><span class="pill">${esc(s.role)}</span></td><td>${esc(s.subjects || '-')}</td><td>${esc(s.classes || '-')}</td><td>${esc(s.phone || '-')}</td><td>${can.staff ? `<button class="btn sm ghost" data-e="${s.id}">Edit</button><button class="btn sm ghost" data-r="${s.id}">Reset password</button><button class="btn sm ghost" data-d="${s.id}">Delete</button>` : ''}</td></tr>`));
  const form = (s = {}) => { modal(`<h3>${s.id ? 'Edit staff' : 'Onboard a staff member'}</h3><form id="tf" novalidate><div class="fgrid">${field('t_sur', 'Surname', s.surname)}${field('t_first', 'Other names', s.first)}<div><label for="t_role">Portal role</label><select id="t_role">${opts(['Admin', 'Teacher', 'Bursar', 'Principal'], s.role || 'Teacher')}</select></div>${field('t_subj', 'Subjects (comma separated)', s.subjects)}${field('t_cls', 'Classes (comma separated)', s.classes)}${field('t_phone', 'Phone', s.phone, 'tel')}${field('t_mail', 'Email', s.email, 'email')}</div><div class="row" style="margin-top:14px"><button class="btn g" type="submit">${s.id ? 'Save staff' : 'Save and create login'}</button></div></form>`);
    $('#tf').onsubmit = e => { e.preventDefault(); const v = { surname: $('#t_sur').value.trim(), first: $('#t_first').value.trim(), role: $('#t_role').value, subjects: $('#t_subj').value.trim(), classes: $('#t_cls').value.trim(), phone: $('#t_phone').value.trim(), email: $('#t_mail').value.trim() }; v.name = (v.surname + ' ' + v.first).trim();
      $('#e_t_sur').textContent = v.surname.length < 2 ? 'Enter the surname.' : ''; $('#e_t_first').textContent = v.first ? '' : 'Enter the other names.'; $('#e_t_phone').textContent = v.phone && digits(v.phone) < 10 ? 'Enter a valid phone number.' : ''; if (v.surname.length < 2 || !v.first || (v.phone && digits(v.phone) < 10)) return;
      const all = staffList();
      if (s.id) { Object.assign(all.find(x => x.id === s.id), v); db.set('staffList', all); Auth.setRole(s.login, v.role); closeModal(); draw(); toast('Staff saved'); return; }
      const login = nextStaffLogin(); all.push(Object.assign({ id: uid('s'), login }, v)); db.set('staffList', all); const pw = Auth.issue(login, v.surname, 'Staff', v.role); draw(); slipModal([{ name: v.name, user: login, pw }], 'Staff onboarded'); }; };
  draw(); if (can.staff) { $('#add').onclick = () => form();
    $('#list').onclick = e => { const ed = e.target.dataset.e, dl = e.target.dataset.d, rs = e.target.dataset.r;
      if (ed) form(staffList().find(s => s.id === ed));
      if (rs && confirm('Reset this staff member\'s password? The old password will stop working.')) { const s = staffList().find(x => x.id === rs); slipModal([{ name: s.name, user: s.login, pw: Auth.issue(s.login, s.surname, 'Staff', s.role) }], 'Password reset'); }
      if (dl && confirm('Remove this staff record and login?')) { const s = staffList().find(x => x.id === dl); Auth.remove(s.login); db.set('staffList', staffList().filter(x => x.id !== dl)); draw(); } }; }
} };

views.attendance = { r() {
  return head('Attendance') + `<div class="card"><div class="row"><div><label for="ac" style="margin-top:0">Class</label><select id="ac">${opts(CLASSES)}</select></div><div><label for="ad" style="margin-top:0">Date</label><input type="date" id="ad" value="${today()}" max="${today()}"></div></div></div><div id="aout"></div>`;
}, b() {
  const draw = () => { const c = $('#ac').value, d = $('#ad').value, key = d + '|' + c, rec = db.get('attendance', {})[key] || {}, st = students().filter(s => s.cls === c && s.status === 'Active');
    const hist = Object.keys(db.get('attendance', {})).filter(k => k.endsWith('|' + c)).sort().reverse().slice(0, 5).map(k => { const v = Object.values(db.get('attendance', {})[k]), p = v.filter(x => x === 'P').length; return `<tr><td>${k.split('|')[0]}</td><td>${p} of ${v.length}</td><td>${v.length ? Math.round(p / v.length * 100) : 0}%</td></tr>`; });
    $('#aout').innerHTML = `<div class="card"><div class="row sp"><h3 style="margin:0">${c} · ${d}</h3>${can.attendance ? '<button class="btn sm ghost" id="allp">Mark all present</button>' : ''}</div>${tbl(['Student', 'Present', 'Absent', 'Late'], st.map(s => `<tr><td>${esc(s.name)}</td>${['P', 'A', 'L'].map(o => `<td><input type="radio" name="r_${esc(s.adm)}" value="${o}" aria-label="${o} for ${esc(s.name)}" ${rec[s.adm] === o ? 'checked' : ''} ${can.attendance ? '' : 'disabled'}></td>`).join('')}</tr>`))}${can.attendance && st.length ? '<div class="row" style="margin-top:14px"><button class="btn g" id="asv">Save attendance</button></div>' : ''}</div><div class="card"><h3>Recent days for ${c}</h3>${tbl(['Date', 'Present', 'Rate'], hist)}</div>`;
    if (can.attendance && $('#asv')) { $('#allp').onclick = () => $$('input[value=P]', $('#aout')).forEach(r => r.checked = true);
      $('#asv').onclick = () => { const out = {}; st.forEach(s => { const r = $(`input[name="r_${CSS.escape(s.adm)}"]:checked`); if (r) out[s.adm] = r.value; }); if (Object.keys(out).length < st.length) { toast('Mark every student before saving'); return; } const all = db.get('attendance', {}); all[key] = out; db.set('attendance', all); toast('Attendance saved'); draw(); }; } };
  $('#ac').onchange = draw; $('#ad').onchange = draw; draw();
} };

views.results = { r() {
  return head('Results') + `<div class="card"><div class="fgrid"><div><label for="rs" style="margin-top:0">Session</label><select id="rs">${opts(SESSIONS, CUR.session)}</select></div><div><label for="rt" style="margin-top:0">Term</label><select id="rt">${opts(TERMS, CUR.term)}</select></div><div><label for="rc">Class</label><select id="rc">${opts(CLASSES)}</select></div><div><label for="rj">Subject</label><select id="rj"></select></div></div></div><div id="rout"></div>`;
}, b() {
  const pubKey = () => [$('#rs').value, $('#rt').value, $('#rc').value].join('|'), isPub = () => db.get('published', []).includes(pubKey());
  const fillSubj = () => { const keep = $('#rj').value, l = subjectsOf($('#rc').value); $('#rj').innerHTML = opts(l, l.includes(keep) ? keep : l[0]); };
  const draw = () => { const cls = $('#rc').value, sub = $('#rj').value, key = pubKey() + '|' + sub, dp = deptOf(sub), st = students().filter(s => s.cls === cls && s.status === 'Active' && (!dp || s.dept === dp)), sc = db.get('scores', {})[key] || {}, locked = isPub() || !can.scores;
    const prog = subjectsOf(cls).map(j => { const d = deptOf(j), n = students().filter(s => s.cls === cls && s.status === 'Active' && (!d || s.dept === d)).length, k = db.get('scores', {})[pubKey() + '|' + j]; return `<tr><td>${esc(j)}</td><td>${k ? Object.keys(k).length : 0} of ${n}</td></tr>`; });
    $('#rout').innerHTML = `<div class="card"><div class="row sp"><h3 style="margin:0">${esc(sub)} · ${cls}</h3><span class="tag ${isPub() ? 'ok' : 'wait'}">${isPub() ? 'Published' : 'Draft'}</span></div>
    ${locked && isPub() ? '<p class="ro-note">Published results are locked. Unpublish to make changes.</p>' : ''}
    ${tbl(['Student', 'CA (max 40)', 'Exam (max 60)', 'Total', 'Grade'], st.map(s => { const v = sc[s.adm] || ['', '']; return `<tr data-adm="${esc(s.adm)}"><td>${esc(s.name)}</td><td><input class="sc ca" type="number" min="0" max="40" value="${v[0]}" ${locked ? 'disabled' : ''} aria-label="CA for ${esc(s.name)}"></td><td><input class="sc ex" type="number" min="0" max="60" value="${v[1]}" ${locked ? 'disabled' : ''} aria-label="Exam for ${esc(s.name)}"></td><td class="tot"></td><td class="gr"></td></tr>`; }))}
    <div class="row" style="margin-top:14px">${!locked && st.length ? '<button class="btn g" id="rsv">Save scores</button>' : ''}${can.publish ? `<button class="btn ${isPub() ? 'ghost' : ''}" id="rpb">${isPub() ? 'Unpublish this class and term' : 'Publish this class and term'}</button>` : ''}</div></div>
    <div class="card"><h3>Entry progress for ${cls}</h3>${tbl(['Subject', 'Scores entered'], prog)}</div>`;
    const calc = tr => { const a = tr.querySelector('.ca').value, b = tr.querySelector('.ex').value; tr.querySelector('.tot').textContent = a === '' && b === '' ? '' : (+a || 0) + (+b || 0); tr.querySelector('.gr').textContent = a === '' && b === '' ? '' : grade((+a || 0) + (+b || 0)); };
    $$('#rout tr[data-adm]').forEach(tr => { calc(tr); tr.oninput = () => calc(tr); });
    if ($('#rsv')) $('#rsv').onclick = () => { const out = {}; let bad = false; $$('#rout tr[data-adm]').forEach(tr => { const a = tr.querySelector('.ca'), b = tr.querySelector('.ex'); const okA = a.value === '' || (+a.value >= 0 && +a.value <= 40), okB = b.value === '' || (+b.value >= 0 && +b.value <= 60); a.style.borderColor = okA ? '' : '#c0392b'; b.style.borderColor = okB ? '' : '#c0392b'; if (!okA || !okB) bad = true; else if (a.value !== '' || b.value !== '') out[tr.dataset.adm] = [a.value === '' ? 0 : +a.value, b.value === '' ? 0 : +b.value]; });
      if (bad) { toast('CA must be 0 to 40 and exam 0 to 60'); return; } const all = db.get('scores', {}); all[key] = out; db.set('scores', all); toast('Scores saved'); draw(); };
    if ($('#rpb')) $('#rpb').onclick = () => { let p = db.get('published', []); if (isPub()) p = p.filter(x => x !== pubKey()); else { if (!Object.keys(db.get('scores', {})).some(k => k.startsWith(pubKey() + '|'))) { toast('No scores have been saved for this class and term'); return; } p.push(pubKey()); } db.set('published', p); toast(isPub() ? 'Results published. Students can now see them.' : 'Results unpublished'); draw(); };
  };
  $('#rc').onchange = () => { fillSubj(); draw(); }; ['#rs', '#rt', '#rj'].forEach(s => $(s).onchange = draw); fillSubj(); draw();
} };

views.fees = { r() {
  return head('Fees', can.fees ? '<button class="btn sm" id="add">Add fee item</button>' : '') + `<div class="note">Amounts are per term. Changes show up on the student Make Payment page.</div><div class="card" id="list"></div>`;
}, b() {
  const draw = () => $('#list').innerHTML = tbl(['Item', 'Amount', 'Applies to', ''], fees().map(f => `<tr><td>${esc(f.name)}</td><td>${naira(f.amt)}</td><td>${esc(f.cls)}</td><td>${can.fees ? `<button class="btn sm ghost" data-e="${f.id}">Edit</button><button class="btn sm ghost" data-d="${f.id}">Delete</button>` : ''}</td></tr>`));
  const form = (f = {}) => { modal(`<h3>${f.id ? 'Edit fee item' : 'Add fee item'}</h3><form id="ff" novalidate><div class="fgrid">${field('x_name', 'Item name', f.name)}${field('x_amt', 'Amount (₦)', f.amt, 'number', 'min="0"')}<div><label for="x_cls">Applies to</label><select id="x_cls">${opts(['All'].concat(CLASSES), f.cls)}</select></div></div><div class="row" style="margin-top:14px"><button class="btn g" type="submit">Save</button></div></form>`);
    $('#ff').onsubmit = e => { e.preventDefault(); const v = { name: $('#x_name').value.trim(), amt: +$('#x_amt').value, cls: $('#x_cls').value }; $('#e_x_name').textContent = v.name ? '' : 'Enter an item name.'; $('#e_x_amt').textContent = v.amt > 0 ? '' : 'Enter an amount above zero.'; if (!v.name || !(v.amt > 0)) return;
      const all = fees(); if (f.id) Object.assign(all.find(x => x.id === f.id), v); else all.push(Object.assign({ id: uid('f') }, v)); db.set('fees', all); closeModal(); draw(); toast('Fee saved'); }; };
  draw(); if (can.fees) { $('#add').onclick = () => form(); $('#list').onclick = e => { const ed = e.target.dataset.e, dl = e.target.dataset.d; if (ed) form(fees().find(f => f.id === ed)); if (dl && confirm('Delete this fee item?')) { db.set('fees', fees().filter(f => f.id !== dl)); draw(); } }; }
} };

/* Fee items a student still owes this term (payments are matched by fee item id) */
function outstanding(s) { const paidIds = db.get('payments', []).filter(p => p.adm === s.adm && p.session === CUR.session && p.term === CUR.term).flatMap(p => p.items.map(i => i.id)); return feesFor(s.cls).filter(f => !paidIds.includes(f.id)); }

views.payments = { r() {
  return head('Payments', `<span class="campus">${CUR.session} · ${CUR.term}</span>`) + `<div class="tabs" id="pt"><button class="on" data-t="rec">Record payment</button><button data-t="led">Ledger</button><button data-t="out">Outstanding</button></div><div id="pout"></div>`;
}, b() {
  const tabs = {
    rec() { return `<form class="card" id="pf" style="max-width:560px" novalidate><label for="ps" style="margin-top:0">Student</label><select id="ps"><option value="">Select a student</option>${students().filter(s => s.status === 'Active').map(s => `<option value="${esc(s.adm)}">${esc(s.name)} (${esc(s.cls)})</option>`).join('')}</select><div id="pitems"></div><label for="pm">Method</label><select id="pm">${opts(['Bank transfer', 'Cash', 'POS'])}</select><label for="pr">Reference (optional)</label><input id="pr"><div class="err" id="pe"></div><button class="btn g" type="submit" style="margin-top:14px">Record payment</button></form>`; },
    led() { const pay = db.get('payments', []).slice().reverse(); return `<div class="card"><input id="pq" placeholder="Search by student or receipt number" aria-label="Search payments" style="max-width:320px;margin-bottom:12px"><div id="plist">${ledger(pay)}</div></div>`; },
    out() { const rows = students().filter(s => s.status === 'Active').map(s => ({ s, o: outstanding(s) })).filter(x => x.o.length), tot = rows.reduce((a, x) => a + x.o.reduce((y, f) => y + f.amt, 0), 0);
      return `<div class="kpis"><div class="kpi r"><b>${naira(tot)}</b><small>Total outstanding</small></div><div class="kpi w"><b>${rows.length}</b><small>Students owing</small></div></div><div class="card"><div class="row sp"><h3 style="margin:0">Outstanding fees</h3><button class="btn sm ghost" id="oex">Export CSV</button></div>${tbl(['Student', 'Class', 'Owing', 'Amount', 'Guardian phone'], rows.map(x => `<tr><td>${esc(x.s.name)}</td><td>${esc(x.s.cls)}</td><td>${esc(x.o.map(f => f.name).join(', '))}</td><td>${naira(x.o.reduce((a, f) => a + f.amt, 0))}</td><td>${esc(x.s.gphone)}</td></tr>`))}</div>`; } };
  const ledger = pay => tbl(['Receipt', 'Date', 'Student', 'Items', 'Amount', 'Method', ''], pay.map(p => `<tr><td>${p.id}</td><td>${p.date}</td><td>${esc(p.name)}</td><td>${esc(p.items.map(i => i.name).join(', '))}</td><td>${naira(p.total)}</td><td>${esc(p.method)}</td><td><button class="btn sm ghost" data-v="${p.id}">View</button></td></tr>`));
  const receipt = p => modal(`<h3>Payment receipt</h3><p><b>TACAGS</b>, Idi Ayin, Imeko Afon L.G.A, Ogun State<br>Receipt no. ${p.id} · ${p.date}</p><p>Student: ${esc(p.name)} (${esc(p.adm)})<br>${esc(p.session)} · ${esc(p.term)} · ${esc(p.method)}${p.ref ? ' · Ref ' + esc(p.ref) : ''}</p><table>${p.items.map(i => `<tr><td>${esc(i.name)}</td><td class="r">${naira(i.amt)}</td></tr>`).join('')}<tfoot><tr><td>Total paid</td><td class="r">${naira(p.total)}</td></tr></tfoot></table><p class="ro-note">Received by ${esc(p.by)}</p>`, true);
  const show2 = t => { $$('#pt button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#pout').innerHTML = tabs[t](); $$('[data-v]').forEach(b => b.onclick = () => receipt(db.get('payments', []).find(p => p.id === b.dataset.v)));
    if (t === 'rec') { $('#ps').onchange = () => { const s = students().find(x => x.adm === $('#ps').value); $('#pitems').innerHTML = s ? (outstanding(s).length ? '<label>Items being paid</label>' + outstanding(s).map(f => `<label class="chk"><input type="checkbox" class="pi" value="${f.id}" checked>${esc(f.name)} (${naira(f.amt)})</label>`).join('') : '<p class="tag ok" style="margin-top:12px">Nothing outstanding for this student.</p>') : ''; };
      $('#pf').onsubmit = e => { e.preventDefault(); const s = students().find(x => x.adm === $('#ps').value), pick = $$('.pi:checked').map(c => c.value); if (!s || !pick.length) { $('#pe').textContent = 'Choose a student and at least one item.'; return; }
        const items = outstanding(s).filter(f => pick.includes(f.id)).map(f => ({ id: f.id, name: f.name, amt: f.amt })), all = db.get('payments', []);
        const p = { id: 'RCT-' + String(Date.now()).slice(-7), date: new Date().toLocaleDateString(), adm: s.adm, name: s.name, session: CUR.session, term: CUR.term, items, total: items.reduce((a, i) => a + i.amt, 0), method: $('#pm').value, ref: $('#pr').value.trim(), by: user.n };
        all.push(p); db.set('payments', all); toast('Payment recorded'); receipt(p); show2('rec'); }; }
    if (t === 'led') $('#pq').oninput = () => { const q = $('#pq').value.toLowerCase(); $('#plist').innerHTML = ledger(db.get('payments', []).slice().reverse().filter(p => (p.name + p.id).toLowerCase().includes(q))); $$('[data-v]').forEach(b => b.onclick = () => receipt(db.get('payments', []).find(p => p.id === b.dataset.v))); };
    if (t === 'out') $('#oex').onclick = () => csvOut('outstanding-fees.csv', [['Student', 'Class', 'Owing', 'Amount', 'Guardian phone']].concat(students().filter(s => s.status === 'Active').map(s => [s, outstanding(s)]).filter(x => x[1].length).map(x => [x[0].name, x[0].cls, x[1].map(f => f.name).join('; '), x[1].reduce((a, f) => a + f.amt, 0), x[0].gphone]))); };
  $('#pt').onclick = e => { if (e.target.dataset.t) show2(e.target.dataset.t); };
  show2(can.payments ? 'rec' : 'led'); if (!can.payments) $('#pt button[data-t=rec]').style.display = 'none';
} };

views.announcements = { r() {
  const l = db.get('announcements', []).slice().reverse();
  return head('Announcements') + (can.announce ? `<form class="card" id="nf" style="max-width:620px" novalidate><h3>Post a notice</h3><label for="nt" style="margin-top:0">Title</label><input id="nt"><label for="nx">Message</label><textarea id="nx" rows="4"></textarea><label for="na">Send to</label><select id="na">${opts(['Students and parents', 'Staff only'])}</select><div class="err" id="ne"></div><button class="btn g" type="submit" style="margin-top:12px">Post notice</button></form>` : '') + `<div class="card"><h3>Posted notices</h3>${l.length ? l.map(a => `<div class="msg"><b>${esc(a.t)}</b> <span class="pill">${esc(a.to)}</span><br>${esc(a.x)}<br><small>${a.d} · ${esc(a.by)}</small>${can.announce ? ` <button class="btn sm ghost" data-d="${a.id}">Delete</button>` : ''}</div>`).join('') : '<p>No notices yet.</p>'}</div>`;
}, b() {
  if (!can.announce) return;
  $('#nf').onsubmit = e => { e.preventDefault(); const t = $('#nt').value.trim(), x = $('#nx').value.trim(); if (!t || x.length < 5) { $('#ne').textContent = 'Add a title and a message of at least 5 characters.'; return; }
    const all = db.get('announcements', []); all.push({ id: uid('n'), t, x, to: $('#na').value, d: new Date().toISOString().slice(0, 10), by: ROLE + ' (' + user.n + ')' }); db.set('announcements', all); toast('Notice posted'); show(); };
  $$('[data-d]').forEach(b => b.onclick = () => { if (confirm('Delete this notice?')) { db.set('announcements', db.get('announcements', []).filter(a => a.id !== b.dataset.d)); show(); } });
} };

views.complaints = { r() {
  const l = db.get('complaints', []).slice().reverse();
  return head('Complaints', `<span class="campus">${l.filter(c => c.status !== 'Resolved').length} open</span>`) + `<div class="note">Complaints come from the student dashboard. They appear here when sent from this same browser; with the backend they will arrive from every student.</div><div class="card">${tbl(['Date', 'Student', 'Category', 'Complaint', 'Status', ''], l.map((c, i) => `<tr><td>${esc(c.date)}</td><td>${esc(c.name || c.adm || 'Student')}</td><td>${esc(c.cat)}</td><td style="white-space:normal;min-width:240px">${esc(c.text)}${c.reply ? '<br><small><b>Reply:</b> ' + esc(c.reply) + '</small>' : ''}</td><td><span class="tag ${c.status === 'Resolved' ? 'ok' : 'wait'}">${esc(c.status || 'Open')}</span></td><td>${can.complaints && c.status !== 'Resolved' ? `<button class="btn sm ghost" data-r="${db.get('complaints', []).length - 1 - i}">Reply and resolve</button>` : ''}</td></tr>`))}</div>`;
}, b() { $$('[data-r]').forEach(b => b.onclick = () => { const i = +b.dataset.r, c = db.get('complaints', [])[i];
  modal(`<h3>Reply to complaint</h3><p>${esc(c.text)}</p><form id="cf" novalidate><label for="cr" style="margin-top:0">Reply</label><textarea id="cr" rows="3"></textarea><div class="err" id="ce"></div><button class="btn g" type="submit" style="margin-top:12px">Send reply and mark resolved</button></form>`);
  $('#cf').onsubmit = e => { e.preventDefault(); const r = $('#cr').value.trim(); if (r.length < 5) { $('#ce').textContent = 'Write a short reply.'; return; } const all = db.get('complaints', []); all[i].reply = r; all[i].status = 'Resolved'; db.set('complaints', all); closeModal(); toast('Complaint resolved'); show(); }; }); } };

views.password = { r() {
  const first = !!user.must;
  return head(first ? 'Choose your password' : 'Change Password') + (first ? '<div class="note">This is your first sign-in. Choose a password that only you know before you continue.</div>' : '') + `<form class="card" id="pwf" style="max-width:460px" novalidate>${first ? '' : '<label for="p0" style="margin-top:0">Current password</label><input id="p0" type="password" autocomplete="current-password"><div class="err" id="e0"></div>'}<label for="p1" ${first ? 'style="margin-top:0"' : ''}>New password (at least 8 characters)</label><input id="p1" type="password" autocomplete="new-password"><div class="err" id="e1"></div><label for="p2">Confirm new password</label><input id="p2" type="password" autocomplete="new-password"><div class="err" id="e2"></div><button class="btn" type="submit" style="margin-top:14px">${first ? 'Save password and continue' : 'Update password'}</button></form>`;
}, b() { $('#pwf').onsubmit = e => { e.preventDefault(); const first = !!user.must, cr = Auth.find(user.n), cur = cr ? cr.pw : db.get('staffpw', 'demo123'), a = first ? '' : $('#p0').value, n = $('#p1').value, c = $('#p2').value;
  const m = [!first && a !== cur ? 'Current password is incorrect.' : '', n.length < 8 ? 'Use at least 8 characters.' : n === cur || n.toLowerCase() === String(user.n).toLowerCase() ? 'Choose a different password from your temporary password and username.' : '', c !== n ? 'Passwords do not match.' : ''];
  m.forEach((x, i) => { const el = $('#e' + i); if (el) el.textContent = x; }); if (m.some(Boolean)) return;
  if (cr) Auth.setPassword(user.n, n); else db.set('staffpw', n);
  if (first) { user.must = false; try { localStorage.setItem('user', JSON.stringify(user)); } catch (err) {} toast('Password saved. Welcome!'); setTimeout(() => { location.href = 'home.html'; }, 700); return; }
  e.target.reset(); toast('Password updated'); }; } };

views.profile = { r() {
  const p = db.get('sprofile:' + user.n.toLowerCase(), {}), rec = myRecord() || {};
  const ro = (l, x) => `<div><label>${l}</label><div class="ro">${esc(x || '-')}</div></div>`, g = p.gender || '';
  return head('Edit Profile') + `<form id="pf" novalidate>
  <div class="card"><h3>Photo</h3><div class="row"><label class="btn ghost sm" style="margin:0">Choose photo<input type="file" id="pfPhoto" accept="image/*" hidden></label><button type="button" class="btn ghost sm" id="pfRm">Remove photo</button><span class="ro-note">Photos are resized to 200 px.</span></div></div>
  <div class="card"><h3>Personal details</h3><div class="fgrid"><div><label for="gender">Gender</label><select id="gender"><option value="">Select</option>${['Male', 'Female'].map(o => `<option ${g === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>${field('dob', 'Birth date', p.dob)}${field('qual', 'Qualification', p.qual)}</div></div>
  <div class="card"><h3>Contact</h3><div class="fgrid">${field('phone', 'Phone', p.phone || rec.phone, 'tel')}${field('email', 'Email', p.email || rec.email, 'email')}</div>${field('address', 'Home address', p.address)}</div>
  <div class="card"><h3>School record</h3><div class="fgrid">${ro('Full name', rec.name || user.n)}${ro('Username', user.n)}${ro('Portal role', ROLE)}${ro('Subjects', rec.subjects)}${ro('Classes', rec.classes)}</div><p class="note" style="margin:12px 0 0">Your name, role, subjects and classes are set by the school administrator.</p></div>
  <div class="row"><button class="btn g" type="submit">Save changes</button><button class="btn ghost" type="button" id="pfReset">Discard changes</button></div></form>`;
}, b() {
  const k = 'sprofile:' + user.n.toLowerCase();
  $('#pfPhoto').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 200, 200); const p = db.get(k, {}); p.photo = c.toDataURL('image/jpeg', .8); db.set(k, p); paintMe(); toast('Photo updated'); }; im.src = rd.result; }; rd.readAsDataURL(f); };
  $('#pfRm').onclick = () => { const p = db.get(k, {}); delete p.photo; db.set(k, p); paintMe(); toast('Photo removed'); };
  $('#pfReset').onclick = () => show();
  $('#pf').onsubmit = e => { e.preventDefault(); const v = { gender: $('#gender').value, dob: $('#dob').value.trim(), qual: $('#qual').value.trim(), phone: $('#phone').value.trim(), email: $('#email').value.trim(), address: $('#address').value.trim() };
    const m = { email: v.email && !/^\S+@\S+\.\S+$/.test(v.email) ? 'Enter a valid email address.' : '', phone: v.phone && digits(v.phone) < 10 ? 'Enter a valid phone number.' : '' };
    ['dob', 'qual', 'email', 'phone', 'address'].forEach(i => { $('#e_' + i).textContent = m[i] || ''; }); if (m.email || m.phone) { toast('Fix the highlighted fields'); return; }
    db.set(k, Object.assign(db.get(k, {}), v)); const rec = myRecord(); if (rec) { const all = staffList(); Object.assign(all.find(s => s.id === rec.id), { phone: v.phone, email: v.email }); db.set('staffList', all); }
    paintMe(); toast('Profile saved'); }; } };

/* ---------- Shell ---------- */
const page = document.body.dataset.page;
if (user && user.r === 'Staff' && !ACCESS[ROLE].includes(page)) location.replace('home.html');
const myRecord = () => staffList().find(s => s.login && user && s.login.toLowerCase() === String(user.n).toLowerCase());
function paintMe() { const p = db.get('sprofile:' + user.n.toLowerCase(), {}), rec = myRecord() || {};
  $('#avImg').innerHTML = p.photo ? `<img src="${p.photo}" alt="Profile photo">` : esc((user.n[0] || 'S').toUpperCase()); $('#meName').textContent = rec.name || user.n; $('#meRole').textContent = ROLE; $('#meMail').textContent = p.email || rec.email || 'Staff portal'; }
if (user && user.r === 'Staff' && user.must && page !== 'password') location.replace('password.html?first=1');
function show() { const v = views[page]; $('#view').innerHTML = v.r(); if (v.b) v.b(); document.title = PAGES[page] + ' | TACAGS Staff'; }
const closeMenu = () => { $('#side').classList.remove('open'); $('#scrim').classList.remove('on'); $('#menu').setAttribute('aria-expanded', 'false'); };
$('#menu').onclick = () => { const o = $('#side').classList.toggle('open'); $('#scrim').classList.toggle('on', o); $('#menu').setAttribute('aria-expanded', o); };
$('#scrim').onclick = closeMenu;
$('#logout').onclick = () => { try { localStorage.removeItem('user'); } catch (e) {} location.href = '../login.html?role=staff'; };
$('#yr').textContent = new Date().getFullYear();
if (user && user.r === 'Staff') {
  $('#nav').innerHTML = ACCESS[ROLE].filter(k => !user.must || k === 'password').map(k => `<a href="${k}.html" class="${k === page ? 'on' : ''}">${PAGES[k]}</a>`).join('');
  paintMe(); show();
}
