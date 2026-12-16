// TACAGS public site: shared behaviour for every page (each block runs only if its elements exist)
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
$('#burger').onclick=()=>{const o=$('#nav').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o)};
$('#yr').textContent=new Date().getFullYear();
addEventListener('scroll',()=>$('#top').style.display=scrollY>400?'block':'none');$('#top').onclick=()=>scrollTo({top:0});
// data
const core=['Mathematics','English Language','Civic Education','Agricultural Science','Economics','Geography'];
const dep={Sciences:['Physics','Chemistry','Biology'],Art:['Yoruba','Literature in English','Christian Religious Studies'],Commercial:['Marketing','Financial Accounting','Commerce']};
if(document.querySelector('#depts')){$('#depts').innerHTML=Object.entries(dep).map(([k,v],i)=>`<div class="card ${i%2?'g':'b'}"><h3>${k}</h3><ol class="dep">${core.slice(0,3).concat(v,core.slice(3)).map(s=>`<li>${s}</li>`).join('')}</ol></div>`).join('');}
const news=[{t:'Admissions open for 2026/2027',d:'2026-10-01',x:'Parents can now submit inquiries online for JSS 1 to SSS 3.'},{t:'[Add a headline]',d:'',x:'[Sample news item. Replace with real news.]'},{t:'[Add a headline]',d:'',x:'[Sample news item. Replace with real news.]'}];
const card=n=>`<article class="card"><small>${n.d||'[Date]'}</small><h4>${n.t}</h4><p>${n.x}</p></article>`;
if(document.querySelector('#homeNews')){$('#homeNews').innerHTML=news.map(card).join('');}
// news page: articles live in news.html; this only handles the search box
if(document.querySelector('#nq')){const items=$$('#newsGrid .card'),none=$('#nNone');$('#nq').oninput=()=>{const q=$('#nq').value.toLowerCase().trim();let n=0;items.forEach(c=>{const m=c.textContent.toLowerCase().includes(q);c.hidden=!m;if(m)n++});none.hidden=n>0};}
const staff=[['Vice Principal','admin'],['Head of Sciences','teaching'],['Head of Arts','teaching'],['School Nurse','support'],['Mathematics Teacher','teaching'],['Bursar','admin'],['Librarian','support'],['English Teacher','teaching']];
const labels={all:'All',admin:'Administration',teaching:'Teaching staff',support:'Support staff'};
function chips(el,list,cb,lab){$(el).innerHTML=list.map((c,i)=>`<button class="${i?'':'on'}" data-c="${c}">${lab[c]||c}</button>`).join('');$(el).onclick=e=>{const b=e.target.closest('button');if(!b)return;$$(el+' button').forEach(x=>x.classList.toggle('on',x===b));cb(b.dataset.c)}}
if(document.querySelector('#stGrid')){var drawStaff=c=>$('#stGrid').innerHTML=staff.filter(s=>c==='all'||s[1]===c).map(s=>`<div class="card"><div class="av">Photo</div><h4>[Name]</h4><div>${s[0]}</div><small>${labels[s[1]]}</small></div>`).join('');}
if(document.querySelector('#stChips')){chips('#stChips',Object.keys(labels),drawStaff,labels);drawStaff('all');}
const mk=(el,a)=>$(el).innerHTML=a.map((x,i)=>`<div class="card ${i%2?'g':'b'}"><h4>${x}</h4><p>[Describe activities and schedule.]</p></div>`).join('');
if(document.querySelector('#clubs')){mk('#clubs',['Debate Club','Junior Engineers, Technicians and Scientists (JETS)','Press Club','Drama and Cultural Group','Scripture Union','Red Cross Society']);mk('#sports',['Football','Table Tennis','Track and Field']);}
const faq=[['When does the admission session open?','[Add details.]'],['Is boarding available?','[Add details.]'],['What documents are required?','[Add details.]']];
if(document.querySelector('#faq')){$('#faq').innerHTML=faq.map(f=>`<button aria-expanded="false">${f[0]}<span>+</span></button><div class="a">${f[1]}</div>`).join('');}
if(document.querySelector('#faq')){$('#faq').onclick=e=>{const b=e.target.closest('button');if(b){const o=b.classList.toggle('open');b.setAttribute('aria-expanded',o);b.lastChild.textContent=o?'−':'+'}};}
// gallery: cards live in gallery.html; this only handles filtering and the enlarge window
if(document.querySelector('#gGrid')){const ph=$$('#gGrid .ph');
$('#gChips').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#gChips button').forEach(x=>x.classList.toggle('on',x===b));ph.forEach(p=>p.hidden=b.dataset.c!=='all'&&p.dataset.cat!==b.dataset.c)};
$('#gGrid').onclick=e=>{const b=e.target.closest('.ph');if(!b)return;const im=b.querySelector('img');$('#lbT').textContent=b.dataset.title||'';$('#lbP').innerHTML=im?`<img src="${im.getAttribute('src')}" alt="${im.alt}">`:'Add the real photo for this slot.';$('#lb').classList.add('on');$('#lbX').focus()};}
if(document.querySelector('#lb')){const cl=()=>$('#lb').classList.remove('on');$('#lbX').onclick=cl;$('#lb').onclick=e=>{if(e.target.id==='lb')cl()};addEventListener('keydown',e=>{if(e.key==='Escape')cl()});}
// forms
function check(form){let ok=true;form.querySelectorAll('[required]').forEach(i=>{const er=i.parentNode.querySelector('.err');let m='';if(!i.value.trim())m='This field is required.';else if(i.type==='email'&&!/^\S+@\S+\.\S+$/.test(i.value))m='Enter a valid email address.';else if(i.type==='tel'&&i.value.replace(/\D/g,'').length<10)m='Enter a valid phone number.';er.textContent=m;if(m)ok=false});return ok}
if(document.querySelector('#appForm')){$('#appForm').onsubmit=e=>{e.preventDefault();if(!check(e.target))return;const id='TACAGS-'+String(Math.floor(1000+Math.random()*9000));const a=store.get('apps',{});a[id]={student:$('#sn').value,parent:$('#pn').value,phone:$('#ph').value,email:$('#em').value,msg:$('#ms').value,cls:$('#cl').value,session:$('#ss').value,status:'Received',date:new Date().toLocaleDateString()};store.set('apps',a);$('#appOut').innerHTML=`<div class="ok">Thank you. Your application number is <b>${id}</b>. Keep it to check your status.</div>`;e.target.reset();$('#ss').value='2026/2027'};}
if(document.querySelector('#stForm')){$('#stForm').onsubmit=e=>{e.preventDefault();const id=$('#aid').value.trim().toUpperCase(),a=store.get('apps',{})[id];$('#aid').parentNode.querySelector('.err').textContent='';$('#stOut').innerHTML=a?`<div class="ok"><b>${a.student}</b> – ${a.cls}, ${a.session}<br>Status: ${a.status} (${a.date})</div>`:'<div class="err" style="margin-top:12px">No application found for that number. Check it and try again.</div>'};}
if(document.querySelector('#ctForm')){$('#ctForm').onsubmit=e=>{e.preventDefault();if(!check(e.target))return;location.href=`mailto:tacags.official@gmail.com?subject=${encodeURIComponent('Message from '+$('#cn').value)}&body=${encodeURIComponent($('#cm').value+'\n\n'+$('#ce').value)}`;$('#ctOut').innerHTML='<div class="ok">Your email app should open with the message ready to send.</div>'};}