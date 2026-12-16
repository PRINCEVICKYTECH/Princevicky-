const $ = s => document.querySelector(s);
const staff = new URLSearchParams(location.search).get('role') === 'staff';
const role = staff ? 'Staff' : 'Student';
$('#yr').textContent = new Date().getFullYear();

// Greeting by time of day
const h = new Date().getHours();
$('#greet').textContent = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + ', ' + role;
if (staff) {
  $('#sub').textContent = 'Sign in to open your staff portal'; $('#roleBox').hidden = false;
  $('#adm').innerHTML = 'Are you a student or parent? <a href="login.html">Student login</a>';
}

// Remember username
try { const r = localStorage.getItem('rememberedUser'); if (r) { $('#user').value = r; $('#remember').checked = true; } } catch (e) {}

// Show / hide password
$('#eye').addEventListener('click', () => {
  const p = $('#pass'), show = p.type === 'password';
  p.type = show ? 'text' : 'password';
  $('#eye').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  $('#eye').style.color = show ? '#18c98a' : '';
});

// Forgot password: accounts have no email yet, so the school office resets it
$('#forgot').addEventListener('click', e => {
  e.preventDefault();
  const u = $('#user').value.trim();
  location.href = 'mailto:tacags.official@gmail.com?subject=' + encodeURIComponent('Password reset request') +
    '&body=' + encodeURIComponent('Please reset the portal password for username: ' + (u || '[your username]'));
});

/* Sign in.
   1. Accounts created by the school office (Auth.find) use their own password, role and first-login rule.
   2. Any other username falls back to demo mode (password demo123). Remove this fallback when the backend is live. */
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const user = $('#user').value.trim(), pass = $('#pass').value;
  $('#userErr').textContent = user ? '' : 'Enter your username or admission number.';
  $('#passErr').textContent = pass ? '' : 'Enter your password.';
  $('#formErr').textContent = '';
  if (!user || !pass) return;
  const bad = 'Incorrect username or password. Check both and try again.';
  const cr = Auth.find(user);
  let sr, must = false, name = user;
  if (cr) {
    if ((cr.role === 'Staff') !== staff) { $('#formErr').innerHTML = staff ? 'This is a student account. Use the <a href="login.html" style="color:#18c98a">student login</a>.' : 'This is a staff account. Use the <a href="login.html?role=staff" style="color:#18c98a">staff login</a>.'; return; }
    if (pass !== cr.pw) { $('#formErr').textContent = bad; return; }
    sr = cr.sr; must = !!cr.must; name = cr.u;
  } else {
    let ok = 'demo123'; try { ok = JSON.parse(localStorage.getItem(staff ? 'tacags_staffpw' : 'tacags_pw')) || ok; } catch (err) {}
    if (pass !== ok) { $('#formErr').textContent = bad; return; }
    sr = staff ? $('#srole').value : undefined;
  }
  try {
    if ($('#remember').checked) localStorage.setItem('rememberedUser', user); else localStorage.removeItem('rememberedUser');
    localStorage.setItem('user', JSON.stringify({ n: name, r: role, sr, must }));
  } catch (err) {}
  const base = staff ? 'staff/' : 'dashboard/';
  location.href = base + (must ? 'password.html?first=1' : 'home.html');
});
