/* ===== Helpers ===== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const naira = n => '₦' + Number(n).toLocaleString('en-NG');
const db = {
  get(k, d) { try { const v = localStorage.getItem('tacags_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tacags_' + k, JSON.stringify(v)); } catch (e) {} }
};
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }

/* ===== Auth guard (login.js saves "user" on sign-in) ===== */
let user = null; try { user = JSON.parse(localStorage.getItem('user')); } catch (e) {}
if (!user) location.replace('../login.html');
else if (user.r === 'Staff') location.replace('../staff/home.html');
else if (user.must && !/password\.html$/.test(location.pathname)) location.replace('password.html?first=1');

/* ===== DATA: sample records. Replace each block with a call to your backend (e.g. Supabase) ===== */
const DATA = {
  profile: { name: '[Student Name]', dob: '[Date of birth]', gender: '[Gender]', marital: 'Single', nationality: 'Nigeria', state: 'Ogun State', lga: 'Imeko Afon', cls: 'SSS 2', dept: 'Sciences', entry: 'Admitted', session: '2026/2027', term: 'First Term', email: '[student@email.com]', phone: '', address: '', guardian: '', gphone: '' },
  fees: [ // sample amounts, set the real ones here
    { id: 'tuition', name: 'Tuition', amt: 25000 }, { id: 'levy', name: 'Development levy', amt: 5000 },
    { id: 'books', name: 'Textbooks and materials', amt: 8000 }, { id: 'uniform', name: 'Uniform and PE kit', amt: 7500 }
  ],
  docs: ['Birth certificate', 'Passport photograph', 'Last school report', 'Transfer letter (if applicable)'],
  core: ['Mathematics', 'English Language', 'Civic Education', 'Agricultural Science', 'Economics', 'Geography'],
  deptSubjects: { Sciences: ['Physics', 'Chemistry', 'Biology'], Art: ['Yoruba', 'Literature in English', 'Christian Religious Studies'], Commercial: ['Marketing', 'Financial Accounting', 'Commerce'] },
  electives: ['Further Mathematics', 'Computer Studies', 'Technical Drawing', 'Home Economics'],
  results: { // key = session | term, rows = [subject, CA (max 40), Exam (max 60)]
    '2025/2026 | Third Term': [['Mathematics', 28, 41], ['English Language', 30, 44], ['Civic Education', 33, 47], ['Physics', 25, 38], ['Chemistry', 27, 36], ['Biology', 31, 45]],
    '2025/2026 | Second Term': [['Mathematics', 26, 38], ['English Language', 29, 42], ['Civic Education', 31, 46], ['Physics', 24, 35], ['Chemistry', 25, 33], ['Biology', 30, 43]]
  },
  inbox: [
    { id: 1, t: 'Welcome to the student portal', d: '2026-09-14', x: 'Use this portal to pay fees, register subjects and check results.' },
    { id: 2, t: 'Resumption notice', d: '2026-09-20', x: '[Add the resumption date and any instructions here.]' },
    { id: 3, t: 'Document upload reminder', d: '2026-10-01', x: 'Please upload your passport photograph and birth certificate.' }
  ]
};
const feeList = () => db.get('fees', DATA.fees).filter(f => !f.cls || f.cls === 'All' || f.cls === P.cls); // set by the bursar in the staff portal
const inboxAll = () => db.get('announcements', []).filter(a => a.to !== 'Staff only').map(a => ({ id: a.id, t: a.t, d: a.d, x: a.x })).reverse().concat(DATA.inbox);
const grade = t => t >= 75 ? ['A1', 'Excellent'] : t >= 70 ? ['B2', 'Very good'] : t >= 65 ? ['B3', 'Good'] : t >= 60 ? ['C4', 'Credit'] : t >= 55 ? ['C5', 'Credit'] : t >= 50 ? ['C6', 'Credit'] : t >= 45 ? ['D7', 'Pass'] : t >= 40 ? ['E8', 'Pass'] : ['F9', 'Fail'];
const rec = db.get('students', []).find(s => user && s.adm.toLowerCase() === String(user.n).toLowerCase());
const P = Object.assign({}, DATA.profile, rec ? { name: rec.name, cls: rec.cls, dept: rec.dept, gender: rec.gender || DATA.profile.gender, guardian: rec.guardian, gphone: rec.gphone } : {}, db.get('profile', {})), sessKey = P.session + ' | ' + P.term;

/* Results published by the school (staff portal) replace the sample rows for the same term */
(function () { const pub = db.get('published', []), sc = db.get('scores', {}), me = String(user && user.n || '').toLowerCase(), real = {};
  Object.keys(sc).forEach(k => { const [s, t, c, j] = k.split('|'); if (!pub.includes([s, t, c].join('|'))) return; const a = Object.keys(sc[k]).find(x => x.toLowerCase() === me); if (a) (real[s + ' | ' + t] = real[s + ' | ' + t] || []).push([j, sc[k][a][0], sc[k][a][1]]); });
  Object.assign(DATA.results, real); })();

/* ===== Shared UI ===== */
const initials = () => (P.name.replace(/[\[\]]/g, '').split(' ').map(w => w[0]).join('').slice(0, 2) || user.n[0]).toUpperCase();
function paintMe() {
  const img = db.get('photo', null);
  $('#avImg').innerHTML = img ? `<img src="${img}" alt="Profile photo">` : esc(initials());
  $('#meMail').textContent = P.email; $('#meName').textContent = P.name; $('#meRole').textContent = user.r + ' · ' + user.n;
}
$('#avIn').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 200, 200); db.set('photo', c.toDataURL('image/jpeg', .8)); paintMe(); toast('Photo updated'); }; im.src = rd.result; }; rd.readAsDataURL(f); };
const modal = (html, printable = true) => { $('#mbody').innerHTML = html; $('#mprint').style.display = printable ? '' : 'none'; $('#modal').classList.add('on'); };
$('#mclose').onclick = () => $('#modal').classList.remove('on');
$('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').classList.remove('on'); };
addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').classList.remove('on'); });
const printEl = el => { el.classList.add('printable'); window.print(); el.classList.remove('printable'); };
$('#mprint').onclick = () => printEl($('#mbody'));
const head = (t, r = '') => `<div class="sec"><h2>${t}</h2>${r}</div>`;
const paid = () => db.get('paid:' + sessKey, []);
const unread = () => inboxAll().filter(m => !db.get('read', []).includes(m.id)).length;
function paintBadge() { const n = unread(); $('#badge').textContent = n; $('#badge').classList.toggle('on', n > 0); }

/* ===== Result table (used by Check Result and Report Card) ===== */
function resultTable(key) {
  const rows = DATA.results[key]; if (!rows) return '<p>No result has been released for this term yet.</p>';
  let sum = 0;
  const body = rows.map(([s, ca, ex]) => { const t = ca + ex, [g, r] = grade(t); sum += t; return `<tr><td>${esc(s)}</td><td class="r">${ca}</td><td class="r">${ex}</td><td class="r"><b>${t}</b></td><td>${g}</td><td>${r}</td></tr>`; }).join('');
  const avg = (sum / rows.length).toFixed(1);
  return `<div class="tw"><table><thead><tr><th>Subject</th><th class="r">CA (40)</th><th class="r">Exam (60)</th><th class="r">Total</th><th>Grade</th><th>Remark</th></tr></thead><tbody>${body}</tbody></table></div>
  <div class="stat"><div><b>${rows.length}</b><small>Subjects</small></div><div><b>${sum}</b><small>Total score</small></div><div><b>${avg}%</b><small>Average</small></div><div><b>${grade(+avg)[0]}</b><small>Overall grade</small></div></div>`;
}
const slip = key => `<div class="card"><h3>${esc(P.name)} · ${esc(P.cls)} · ${esc(key.replace('|', '·'))}</h3>${resultTable(key)}</div>`;

/* ===== Views ===== */
const views = {
  home: { t: 'Home', r() {
    const st = feeList().every(f => paid().includes(f.id)) ? 'School fees paid' : 'Fees outstanding';
    const f = [['Student name', P.name], ['Admission number', user.n], ['Birth date', P.dob], ['Class', P.cls], ['Gender', P.gender], ['Department', P.dept], ['Marital status', P.marital], ['Entry type', P.entry], ['Nationality', P.nationality], ['Academic session', P.session], ['State', P.state], ['Current term', P.term], ['Local government', P.lga], ['Academic status', st], ['Email', P.email], ['Phone', P.phone || '-'], ['Parent or guardian', P.guardian || '-'], ['Guardian phone', P.gphone || '-'], ['Home address', P.address || '-']];
    return head('Student Home', '<span class="campus">Idi Ayin Campus</span>') + `<div class="fgrid">${f.map(([l, v]) => `<div><label>${l}</label><div class="ro">${esc(v)}</div></div>`).join('')}</div>`;
  } },

  profile: { t: 'Edit Profile', r() {
    const v = x => String(x || '').startsWith('[') ? '' : x || '';
    const f = (id, l, val, ph = '', t = 'text') => `<div><label for="${id}">${l}</label><input id="${id}" type="${t}" value="${esc(v(val))}" placeholder="${ph}"><div class="err" id="e_${id}"></div></div>`;
    const ro = (l, x) => `<div><label>${l}</label><div class="ro">${esc(x)}</div></div>`;
    const g = v(P.gender);
    return head('Edit Profile') + `<form id="pf" novalidate>
    <div class="card"><h3>Photo</h3><div class="row"><label class="btn ghost sm" style="margin:0">Choose photo<input type="file" id="pfPhoto" accept="image/*" hidden></label><button type="button" class="btn ghost sm" id="pfRm">Remove photo</button><span class="note" style="margin:0">Photos are resized to 200 px.</span></div></div>
    <div class="card"><h3>Personal details</h3><div class="fgrid">${f('name', 'Full name', P.name)}${f('dob', 'Birth date', P.dob, 'e.g. 6 Dec 2008')}
    <div><label for="gender">Gender</label><select id="gender"><option value="">Select</option>${['Male', 'Female'].map(o => `<option ${g === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
    ${f('nationality', 'Nationality', P.nationality)}${f('state', 'State of origin', P.state)}${f('lga', 'Local government', P.lga)}</div></div>
    <div class="card"><h3>Contact</h3><div class="fgrid">${f('email', 'Email', P.email, 'name@example.com', 'email')}${f('phone', 'Phone', P.phone, '080...', 'tel')}${f('guardian', 'Parent or guardian name', P.guardian)}${f('gphone', 'Guardian phone', P.gphone, '080...', 'tel')}</div>${f('address', 'Home address', P.address)}</div>
    <div class="card"><h3>School records</h3><div class="fgrid">${ro('Admission number', user.n)}${ro('Class', P.cls)}${ro('Department', P.dept)}${ro('Academic session', P.session)}</div><p class="note" style="margin:12px 0 0">These can only be changed by the school office.</p></div>
    <div class="row"><button class="btn g" type="submit">Save changes</button><button class="btn ghost" type="button" id="pfReset">Discard changes</button></div></form>`;
  }, b() {
    const ids = ['name', 'dob', 'nationality', 'state', 'lga', 'email', 'phone', 'guardian', 'gphone', 'address'];
    $('#pfPhoto').onchange = e => { $('#avIn').files = e.target.files; $('#avIn').dispatchEvent(new Event('change')); };
    $('#pfRm').onclick = () => { db.set('photo', null); paintMe(); toast('Photo removed'); };
    $('#pfReset').onclick = () => show();
    $('#pf').onsubmit = e => {
      e.preventDefault(); const val = {}; ids.forEach(i => val[i] = $('#' + i).value.trim()); val.gender = $('#gender').value;
      const ph = x => !x || x.replace(/\D/g, '').length >= 10;
      const m = { name: val.name.length < 3 ? 'Enter your full name.' : '', email: val.email && !/^\S+@\S+\.\S+$/.test(val.email) ? 'Enter a valid email address.' : '', phone: ph(val.phone) ? '' : 'Enter a valid phone number.', gphone: ph(val.gphone) ? '' : 'Enter a valid phone number.' };
      ids.forEach(i => { const el = $('#e_' + i); if (el) el.textContent = m[i] || ''; });
      if (Object.values(m).some(Boolean)) { toast('Fix the highlighted fields'); return; }
      db.set('profile', val); Object.assign(P, val); paintMe(); toast('Profile saved');
    };
  } },

  password: { t: 'Change Password', r() {
    const first = !!user.must;
    return head(first ? 'Choose your password' : 'Change Password') + (first ? '<div class="note">This is your first sign-in. Choose a password that only you know before you continue.</div>' : '') + `<form class="card" id="pwf" style="max-width:460px" novalidate>${first ? '' : '<label for="p0" style="margin-top:0">Current password</label><input id="p0" type="password" autocomplete="current-password"><div class="err" id="e0"></div>'}
    <label for="p1" ${first ? 'style="margin-top:0"' : ''}>New password (at least 8 characters)</label><input id="p1" type="password" autocomplete="new-password"><div class="err" id="e1"></div>
    <label for="p2">Confirm new password</label><input id="p2" type="password" autocomplete="new-password"><div class="err" id="e2"></div>
    <button class="btn" type="submit" style="margin-top:14px">${first ? 'Save password and continue' : 'Update password'}</button></form>`;
  }, b() {
    $('#pwf').onsubmit = e => { e.preventDefault(); const first = !!user.must, cr = Auth.find(user.n), cur = cr ? cr.pw : db.get('pw', 'demo123'), a = first ? '' : $('#p0').value, n = $('#p1').value, c = $('#p2').value;
      const m = [!first && a !== cur ? 'Current password is incorrect.' : '', n.length < 8 ? 'Use at least 8 characters.' : n === cur || n.toLowerCase() === String(user.n).toLowerCase() ? 'Choose a different password from your temporary password and username.' : '', c !== n ? 'Passwords do not match.' : ''];
      m.forEach((x, i) => { const el = $('#e' + i); if (el) el.textContent = x; }); if (m.some(Boolean)) return;
      if (cr) Auth.setPassword(user.n, n); else db.set('pw', n);
      if (first) { user.must = false; try { localStorage.setItem('user', JSON.stringify(user)); } catch (err) {} toast('Password saved. Welcome!'); setTimeout(() => { location.href = 'home.html'; }, 700); return; }
      e.target.reset(); toast('Password updated'); };
  } },

  documents: { t: 'My Documents', r() {
    const up = db.get('docs', {});
    return head('My Documents') + `<div class="note">Demo mode records file names only. Real file storage needs a backend such as Supabase Storage.</div><div class="card tw"><table><thead><tr><th>Document</th><th>Status</th><th>File</th><th></th></tr></thead><tbody>${DATA.docs.map((d, i) => { const u = up[i]; return `<tr><td>${esc(d)}</td><td><span class="tag ${u ? 'ok' : 'wait'}">${u ? 'Uploaded' : 'Missing'}</span></td><td>${u ? esc(u.name) + ' (' + u.date + ')' : '-'}</td><td><label class="btn sm ghost" style="margin:0;display:inline-block">${u ? 'Replace' : 'Upload'}<input type="file" data-i="${i}" hidden></label> ${u ? `<button class="btn sm ghost" data-del="${i}">Remove</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  }, b() {
    $$('input[type=file]', $('#view')).forEach(i => i.onchange = () => { const f = i.files[0]; if (!f) return; if (f.size > 5 * 1048576) return toast('File is larger than 5 MB'); const u = db.get('docs', {}); u[i.dataset.i] = { name: f.name, date: new Date().toLocaleDateString() }; db.set('docs', u); show(); toast('Document recorded'); });
    $$('[data-del]').forEach(b => b.onclick = () => { const u = db.get('docs', {}); delete u[b.dataset.del]; db.set('docs', u); show(); });
  } },

  payment: { t: 'Make Payment', r() {
    const pd = paid();
    return head('Make Payment', `<span class="campus">${esc(P.session)} · ${esc(P.term)}</span>`) + `<div class="note">Sample fee amounts. Online payment is simulated; connect Paystack or Flutterwave in <code>payNow()</code> for real payments.</div>
    <div class="card"><div class="tw"><table><thead><tr><th></th><th>Item</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>${feeList().map(f => `<tr><td><input type="checkbox" class="fee" value="${f.id}" aria-label="Select ${esc(f.name)}" ${pd.includes(f.id) ? 'checked disabled' : ''}></td><td>${esc(f.name)}</td><td class="r">${naira(f.amt)}</td><td><span class="tag ${pd.includes(f.id) ? 'ok' : 'wait'}">${pd.includes(f.id) ? 'Paid' : 'Unpaid'}</span></td></tr>`).join('')}</tbody><tfoot><tr><td></td><td>Selected total</td><td class="r" id="tot">${naira(0)}</td><td></td></tr></tfoot></table></div>
    <div class="row sp" style="margin-top:14px"><span id="tmsg" class="err"></span><button class="btn g" id="payb" disabled>Pay selected</button></div></div>`;
  }, b() {
    const calc = () => { const s = $$('.fee:not(:disabled):checked').map(c => feeList().find(f => f.id === c.value)); const t = s.reduce((a, f) => a + f.amt, 0); $('#tot').textContent = naira(t); $('#payb').disabled = !s.length; return s; };
    $$('.fee').forEach(c => c.onchange = calc);
    $('#payb').onclick = () => { const s = calc(); modal(`<h3>Confirm payment</h3><p>You are paying <b>${naira(s.reduce((a, f) => a + f.amt, 0))}</b> for ${s.map(f => esc(f.name)).join(', ')}.</p><div class="row"><button class="btn g" id="cf">Confirm and pay</button></div>`, false); $('#cf').onclick = () => payNow(s); };
  } },

  receipts: { t: 'Receipts', r() {
    const rc = db.get('receipts', []);
    return head('Receipts') + (rc.length ? `<div class="card tw"><table><thead><tr><th>Receipt no.</th><th>Date</th><th>Items</th><th class="r">Amount</th><th></th></tr></thead><tbody>${rc.slice().reverse().map(r => `<tr><td>${r.no}</td><td>${r.date}</td><td>${esc(r.items.map(i => i.name).join(', '))}</td><td class="r">${naira(r.total)}</td><td><button class="btn sm ghost" data-rc="${r.no}">View</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="card">No receipts yet. Receipts appear here after you make a payment.</div>');
  }, b() { $$('[data-rc]').forEach(x => x.onclick = () => { const r = db.get('receipts', []).find(v => v.no === x.dataset.rc);
    modal(`<h3>Payment receipt</h3><p><b>TACAGS</b>, Idi Ayin, Imeko Afon L.G.A, Ogun State<br>Receipt no. ${r.no} · ${r.date}</p><p>Student: ${esc(P.name)} (${esc(user.n)})<br>${esc(P.cls)} · ${esc(r.sess)}</p><table>${r.items.map(i => `<tr><td>${esc(i.name)}</td><td class="r">${naira(i.amt)}</td></tr>`).join('')}<tfoot><tr><td>Total paid</td><td class="r">${naira(r.total)}</td></tr></tfoot></table>`); }); } },

  report: { t: 'Report Card', r() {
    return head('Report Card', '<button class="btn sm ghost noprint" id="prt">Print all</button>') + (Object.keys(DATA.results).map(slip).join('') || '<div class="card">No results yet.</div>');
  }, b() { $('#prt').onclick = () => printEl($('#view')); } },

  subjects: { t: 'Subject Registration', r() {
    const req = DATA.core.concat(DATA.deptSubjects[P.dept] || []), s = db.get('subjects:' + sessKey, null);
    return head('Subject Registration', `<span class="campus">${esc(P.dept)} · ${esc(P.session)}</span>`) + `<form class="card" id="sf"><h3>Compulsory subjects</h3>${req.map(x => `<label class="chk"><input type="checkbox" checked disabled>${esc(x)}</label>`).join('')}<h3 style="margin-top:18px">Electives (choose up to 2)</h3>${DATA.electives.map(x => `<label class="chk"><input type="checkbox" class="el" value="${esc(x)}" ${s && s.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}<div class="err" id="se"></div><div class="row sp" style="margin-top:12px"><span>${s ? '<span class="tag ok">Registered</span>' : '<span class="tag wait">Not yet registered</span>'}</span><button class="btn" type="submit">${s ? 'Update registration' : 'Register subjects'}</button></div></form>`;
  }, b() { $('#sf').onsubmit = e => { e.preventDefault(); const ch = $$('.el:checked').map(c => c.value); if (ch.length > 2) { $('#se').textContent = 'Choose no more than 2 electives.'; return; } db.set('subjects:' + sessKey, ch); toast('Subjects registered'); show(); }; } },

  result: { t: 'Check Result', r() {
    return head('Check Result') + `<div class="card noprint"><label for="rk" style="margin-top:0">Session and term</label><div class="row"><select id="rk" style="max-width:300px">${Object.keys(DATA.results).map(k => `<option>${k}</option>`).join('')}<option value="${sessKey}">${sessKey}</option></select><button class="btn" id="rgo">View result</button><button class="btn ghost" id="rpr">Print</button></div></div><div id="rout"></div>`;
  }, b() {
    const go = () => { const k = $('#rk').value; const out = $('#rout'); out.innerHTML = DATA.results[k] ? (db.get('paid:' + k, []).length || k !== sessKey ? slip(k) : '') : '<div class="card">No result has been released for this term yet.</div>'; };
    $('#rgo').onclick = go; $('#rpr').onclick = () => printEl($('#rout')); go();
  } },

  boarding: { t: 'Boarding', r() {
    const b = db.get('boarding', null);
    return head('Boarding and Accommodation') + (b ? `<div class="card"><h3>Your request</h3><p>Type: <b>${esc(b.type)}</b><br>Note: ${esc(b.note || '-')}<br>Sent: ${b.date}</p><span class="tag wait">Pending review</span> <button class="btn sm ghost" id="bc">Cancel request</button></div>` : `<form class="card" id="bf" style="max-width:520px"><label for="bt" style="margin-top:0">I am applying as a</label><select id="bt"><option>Boarding student</option><option>Day student</option></select><label for="bn">Note (optional)</label><textarea id="bn" rows="3"></textarea><button class="btn" type="submit" style="margin-top:14px">Send request</button></form>`);
  }, b() { const f = $('#bf'); if (f) f.onsubmit = e => { e.preventDefault(); db.set('boarding', { type: $('#bt').value, note: $('#bn').value, date: new Date().toLocaleDateString() }); toast('Request sent'); show(); }; const c = $('#bc'); if (c) c.onclick = () => { db.set('boarding', null); show(); }; } },

  complaints: { t: 'Complaints', r() {
    const c = db.get('complaints', []);
    return head('Complaints') + `<form class="card" id="cf2" novalidate><label for="cc" style="margin-top:0">Category</label><select id="cc"><option>Fees and payment</option><option>Results</option><option>Teaching</option><option>Boarding</option><option>Other</option></select><label for="cm">Describe the issue</label><textarea id="cm" rows="4"></textarea><div class="err" id="ce"></div><button class="btn" type="submit">Submit complaint</button></form><div class="card"><h3>Your complaints</h3>${c.length ? c.slice().reverse().map(x => `<div class="msg"><b>${esc(x.cat)}</b> <span class="tag ${x.status === 'Resolved' ? 'ok' : 'wait'}">${esc(x.status || 'Open')}</span><br>${esc(x.text)}${x.reply ? '<br><b>School reply:</b> ' + esc(x.reply) : ''}<br><small>${x.date}</small></div>`).join('') : '<p>You have not sent any complaints.</p>'}</div>`;
  }, b() { $('#cf2').onsubmit = e => { e.preventDefault(); const t = $('#cm').value.trim(); if (t.length < 10) { $('#ce').textContent = 'Write at least 10 characters so we can understand the issue.'; return; } const c = db.get('complaints', []); c.push({ id: Date.now(), adm: user.n, name: P.name, cat: $('#cc').value, text: t, date: new Date().toLocaleDateString() }); db.set('complaints', c); toast('Complaint submitted'); show(); }; } },

  inbox: { t: 'Inbox', r() {
    const rd = db.get('read', []);
    const h = head('Inbox') + `<div class="card">${inboxAll().map(m => `<div class="msg ${rd.includes(m.id) ? '' : 'new'}"><b>${esc(m.t)}</b><br>${esc(m.x)}<br><small>${m.d}</small></div>`).join('')}</div>`;
    db.set('read', inboxAll().map(m => m.id)); setTimeout(paintBadge, 0); return h;
  } }
};

/* Replace this with a real payment call (Paystack or Flutterwave), then record the receipt on success */
function payNow(items) {
  const pd = paid().concat(items.map(f => f.id)); db.set('paid:' + sessKey, pd);
  const rc = db.get('receipts', []), no = 'RCT-' + String(Date.now()).slice(-7);
  rc.push({ no, date: new Date().toLocaleDateString(), sess: sessKey, items: items.map(f => ({ name: f.name, amt: f.amt })), total: items.reduce((a, f) => a + f.amt, 0) });
  db.set('receipts', rc); $('#modal').classList.remove('on'); toast('Payment successful. Receipt ' + no); location.href = 'receipts.html';
}

/* ===== Router ===== */
$('#nav').innerHTML = ['home', 'profile', 'password', 'documents', 'payment', 'receipts', 'report', 'subjects', 'result', 'boarding', 'complaints'].filter(k => !(user && user.must) || k === 'password').map(k => `<a href="${k}.html" data-k="${k}">${views[k].t}</a>`).join('');
function show() {
  const k = document.body.dataset.page, v = views[k];
  $('#view').innerHTML = v.r(); if (v.b) v.b();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === k));
  document.title = v.t + ' | TACAGS Portal'; closeMenu(); paintBadge();
}
const closeMenu = () => { $('#side').classList.remove('open'); $('#scrim').classList.remove('on'); $('#menu').setAttribute('aria-expanded', 'false'); };
$('#menu').onclick = () => { const o = $('#side').classList.toggle('open'); $('#scrim').classList.toggle('on', o); $('#menu').setAttribute('aria-expanded', o); };
$('#scrim').onclick = closeMenu;
$('#logout').onclick = () => { try { localStorage.removeItem('user'); } catch (e) {} location.href = '../login.html'; };
$('#yr').textContent = new Date().getFullYear();
if (user) { paintMe(); show(); }
