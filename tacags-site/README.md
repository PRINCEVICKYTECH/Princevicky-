# TACAGS website

Open `index.html` with Live Server (VS Code). Every page is its own file.

## Folders
- Public site: index, about, academics, admissions, staff, students, news, gallery, contact (css/site.css, js/site.js)
- login.html (css/login.css, js/login.js). Demo password for everyone: demo123
- dashboard/  student portal (home, profile, password, documents, payment, receipts, report, subjects, result, boarding, complaints, inbox)
- staff/      staff portal (home, students, admissions, classes, staff, attendance, results, fees, payments, announcements, complaints, password)
  css/dashboard.css + css/staff.css, js/dashboard.js + js/staff.js

## Staff roles (choose on login.html?role=staff)
- Admin: students (add, edit, import/export CSV), admissions, staff, fees, payments, announcements, complaints
- Teacher: attendance, enter scores
- Bursar: fees, record payments, outstanding list
- Principal: publish results, announcements, complaints, view staff and classes

## Trying the whole flow in one browser
1. Staff login as Admin: students and sample data are created on first visit.
2. Teacher: enter scores for a class. Principal: publish them.
3. Student login with the admission number of that student (e.g. TACAGS/24/0001): Check Result shows the published scores.
Announcements, fees and complaints also flow between the staff and student portals.

All data is saved in the browser (localStorage) until the backend is connected.

## Accounts and first login
- Only the Admin can onboard students and staff (Students and Staff pages). Each person gets a username (admission number or TACAGS/STF/###) and a temporary password shown once on a printable slip.
- Temporary password style is set in js/auth.js (STYLE): 'surname-code' (surname + 4 digits, recommended) or 'surname' (plain surname).
- On first sign-in the person is sent to choose their own password before anything else opens.
- Admin can Reset password for anyone who forgets theirs.
- Staff role comes from what the Admin assigned, not from the login dropdown (the dropdown only applies to demo mode).
