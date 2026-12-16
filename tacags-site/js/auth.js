/* Shared sign-in helpers. DEMO ONLY: passwords are kept in this browser in plain text.
   With the backend, Supabase Auth stores only a hash, and the "must change password" flag lives in the profile table. */
const Auth = (() => {
  const K = 'tacags_creds';
  const STYLE = 'surname-code'; // 'surname' = plain surname (simple but guessable) | 'surname-code' = surname + 4 digits (recommended)
  const all = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const save = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} };
  const key = u => String(u || '').trim().toLowerCase();
  const slug = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '') || 'tacags';
  const temp = surname => slug(surname) + (STYLE === 'surname' ? '' : String(Math.floor(1000 + Math.random() * 9000)));
  return {
    STYLE,
    find: u => all()[key(u)] || null,
    /* Create or reset an account: returns the temporary password. role = 'Student' or 'Staff'; sr = Admin/Teacher/Bursar/Principal */
    issue(u, surname, role, sr) { const o = all(), pw = temp(surname); o[key(u)] = { u, role, sr, pw, must: true }; save(o); return pw; },
    setPassword(u, pw) { const o = all(), c = o[key(u)]; if (c) { c.pw = pw; c.must = false; save(o); } },
    setRole(u, sr) { const o = all(), c = o[key(u)]; if (c) { c.sr = sr; save(o); } },
    remove(u) { const o = all(); delete o[key(u)]; save(o); }
  };
})();
