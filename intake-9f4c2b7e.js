(function () {
 var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
 var STORE = 'mst_regs_session';

 var gate = document.getElementById('gate');
 var gateSetup = document.getElementById('gate-setup');
 var gateUnlock = document.getElementById('gate-unlock');
 var listEl = document.getElementById('list');
 var rowsEl = document.getElementById('rows');
 var cards = rowsEl;
 var qEl = document.getElementById('q');
 var qClear = document.getElementById('q-clear');
 var chipsEl = document.getElementById('chips');
 var rangesEl = document.getElementById('ranges');
 var detailEl = document.getElementById('detail');
 var dName = document.getElementById('d-name');
 var dSub = document.getElementById('d-sub');
 var dBody = document.getElementById('d-body');
 var list = listEl;
 var cards = rowsEl;
 var state = document.getElementById('state');
 var count = document.getElementById('count');
 var msgSetup = document.getElementById('msg-setup');
 var msgUnlock = document.getElementById('msg-unlock');
 var msgGate = document.getElementById('msg-gate');

 var salt = '';
 var busy = false;

 function el(tag, cls, text) {
 var n = document.createElement(tag);
 if (cls) n.className = cls;
 if (text !== undefined && text !== null) n.textContent = String(text);
 return n;
 }

 function getSession() {
 try { return window.localStorage.getItem(STORE) || ''; } catch (e) { return ''; }
 }
 function setSession(t) {
 try { if (t) window.localStorage.setItem(STORE, t); else window.localStorage.removeItem(STORE); } catch (e) {}
 }

 var cbN = 0;
 function parseBody(t) {
 var s = String(t || '').trim();
 if (!s) return null;
 var i = s.indexOf('(');
 var j = s.lastIndexOf(')');
 if (i > -1 && j > i) s = s.slice(i + 1, j);
 try { return JSON.parse(s); } catch (e) { return null; }
 }

 function viaFetch(params) {
 var q = [];
 for (var k in params) { if (params.hasOwnProperty(k)) q.push(k + '=' + encodeURIComponent(params[k])); }
 var url = EP + '?' + q.join('&') + '&callback=cb&_=' + Date.now();
 return new Promise(function (resolve, reject) {
 if (!window.fetch) { reject(new Error('nofetch')); return; }
 var ctl = window.AbortController ? new AbortController() : null;
 var timer = setTimeout(function () { if (ctl) ctl.abort(); reject(new Error('timeout')); }, 30000);
 fetch(url, { cache: 'no-store', mode: 'cors', signal: ctl ? ctl.signal : undefined })
 .then(function (r) { return r.text(); })
 .then(function (t) {
 clearTimeout(timer);
 var obj = parseBody(t);
 if (obj) { resolve(obj); } else { reject(new Error('badbody')); }
 })
 .catch(function (e) { clearTimeout(timer); reject(e); });
 });
 }

 function viaJsonp(params) {
 return new Promise(function (resolve, reject) {
 var name = '__regs_cb_' + (++cbN) + '_' + Math.floor(Math.random() * 1e6);
 var s = document.createElement('script');
 var done = false;
 var timer = null;
 function finish(obj) {
 if (done) return;
 done = true;
 if (timer) clearTimeout(timer);
 try { delete window[name]; } catch (e) { window[name] = undefined; }
 if (s.parentNode) s.parentNode.removeChild(s);
 if (obj) resolve(obj); else reject(new Error('noanswer'));
 }
 window[name] = finish;
 var q = [];
 for (var k in params) { if (params.hasOwnProperty(k)) q.push(k + '=' + encodeURIComponent(params[k])); }
 s.src = EP + '?' + q.join('&') + '&callback=' + name + '&_=' + Date.now();
 s.onerror = function () { finish(null); };
 timer = setTimeout(function () { finish(null); }, 30000);
 document.body.appendChild(s);
 });
 }

 function call(params) {
 return viaFetch(params).catch(function () { return viaJsonp(params); });
 }

 function hex(buf) {
 var b = new Uint8Array(buf), out = '';
 for (var i = 0; i < b.length; i++) { out += (b[i] < 16 ? '0' : '') + b[i].toString(16); }
 return out;
 }

 function hashPass(pass) {
 var data = new TextEncoder().encode(salt + '|' + pass);
 if (!window.crypto || !window.crypto.subtle) {
 return Promise.reject(new Error('nohash'));
 }
 return window.crypto.subtle.digest('SHA-256', data).then(hex);
 }

 function show(el2) { el2.hidden = false; }
 function hide(el2) { el2.hidden = true; }

 function gateMsg(node, text) { node.textContent = text || ''; }

 function openList(session) {
 hide(gate);
 hide(detailEl);
 show(list);
 state.className = 'state';
 state.textContent = 'Loading…';
 cards.textContent = '';
 count.textContent = '';
 return call({ list: 1, s: session }).then(function (d) {
 if (!d || d.ok !== true) {
 if (d && d.error === 'auth') {
 setSession('');
 hide(list);
 show(gate);
 hide(gateSetup);
 show(gateUnlock);
 gateMsg(msgUnlock, 'That session has expired. Enter the passphrase again.');
 return;
 }
 state.className = 'state err';
 state.textContent = 'Could not load the registrations. Reload the page.';
 return;
 }
 render(d.rows);
 }).catch(function () {
 state.className = 'state err';
 state.textContent = 'Could not reach the registrations sheet. Reload the page.';
 });
 }

 function clean(v) {
 var s = (v === undefined || v === null) ? '' : String(v).trim();
 if (s === '' || s === '—') return '';
 return s;
 }
 function waDigits(phone) {
 var d = String(phone || '').replace(/[^0-9]/g, '');
 if (!d) return '';
 if (d.indexOf('00') === 0) d = d.slice(2);
 if (d.charAt(0) === '0') d = '20' + d.slice(1);
 if (d.length < 8) return '';
 return d;
 }
 function fmtDate(v) {
 var s = clean(v);
 if (!s) return '';
 var d = new Date(s);
 if (isNaN(d.getTime())) return s;
 var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 var hh = d.getHours(), mm = d.getMinutes();
 var ap = hh >= 12 ? 'pm' : 'am';
 var h12 = hh % 12; if (h12 === 0) { h12 = 12; }
 return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + h12 + ':' + (mm < 10 ? '0' + mm : mm) + ap;
 }

 var F = {
 ts: 0, name: 1, phone: 2, age: 3, city: 4, gender: 5, goal: 6, skill_target: 7, timeline: 8,
 trains_at: 9, equipment: 10, days_per_week: 11, training_days: 12, session_length: 13,
 time_of_day: 14, experience: 15, pullups: 16, pushups: 17, dips: 18, gym_numbers: 19,
 skills: 20, injuries: 21, injury_detail: 22, medical: 23, sleep: 24, wants_nutrition: 25, notes: 26
 };
 var LBL = {
 age: ['Age', 'العمر'],
 city: ['City or area', 'المدينة أو المنطقة'],
 gender: ['Gender', 'النوع'],
 goal: ['Main goal', 'هدفك الأساسي'],
 skill_target: ['Which skill', 'أي مهارة'],
 timeline: ['Timeline', 'المدة المستهدفة'],
 trains_at: ['How you train', 'بتمرن إزاي'],
 equipment: ['Equipment', 'الأدوات المتوفرة'],
 days_per_week: ['Days a week', 'أيام في الأسبوع'],
 training_days: ['Which days', 'أي أيام'],
 session_length: ['Session length', 'مدة التمرين'],
 time_of_day: ['Time of day', 'وقت التمرين'],
 experience: ['Experience', 'خبرتك في التمرين'],
 pullups: ['Max pull-ups', 'أقصى عدد عقلة'],
 pushups: ['Max push-ups', 'أقصى عدد ضغط'],
 dips: ['Max dips', 'أقصى عدد ديبس'],
 gym_numbers: ['Gym numbers', 'أرقامك في الجيم'],
 skills: ['Skills now', 'المهارات الحالية'],
 injuries: ['Injury or pain', 'إصابة أو ألم حاليًا'],
 injury_detail: ['Where and what', 'المكان ونوع الإصابة'],
 medical: ['Medical', 'حالة صحية أو دواء'],
 sleep: ['Sleep', 'ساعات النوم'],
 wants_nutrition: ['Nutrition plan', 'خطة تغذية'],
 notes: ['Anything else', 'أي شيء آخر']
 };

 function rowsFrom(d) {
 var items = (d || []).filter(function (r) {
 if (!r) return false;
 if (clean(r[1]).toLowerCase() === 'name' || clean(r[0]).toLowerCase() === 'timestamp') return false;
 return !!(clean(r[1]) || clean(r[2]));
 });
 items.sort(function (a, b) {
 var ta = new Date(clean(a[0])).getTime() || 0;
 var tb = new Date(clean(b[0])).getTime() || 0;
 return tb - ta;
 });
 return items;
 }

 function trainingType(r) {
 var t = clean(r[F.trains_at]);
 if (!t) return '';
 if (/^gym/i.test(t)) return 'Gym';
 if (/^calis/i.test(t)) return 'Calisthenics';
 if (/^both/i.test(t)) return 'Gym + Calisthenics';
 return t;
 }

 var CSTORE = 'mst_contacted';
 var allRows = [];
 var view = { q: '', type: 'all', range: 'all', uncontacted: false };

 function rowId(r) {
 var d = waDigits(r[F.phone]);
 return (d || clean(r[F.name]).toLowerCase()) + '|' + clean(r[F.ts]);
 }
 function loadContacted() {
 try { return JSON.parse(window.localStorage.getItem(CSTORE) || '{}') || {}; } catch (e) { return {}; }
 }
 function saveContacted(m) {
 try { window.localStorage.setItem(CSTORE, JSON.stringify(m)); } catch (e) {}
 }
 function isContacted(r) {
 var m = loadContacted();
 return !!m[rowId(r)];
 }
 function setContacted(r, on) {
 var m = loadContacted();
 if (on) { m[rowId(r)] = 1; } else { delete m[rowId(r)]; }
 saveContacted(m);
 }

 function rowEl(r) {
 var b = el('button', 'row');
 b.type = 'button';
 if (isContacted(r)) { b.className = 'row done'; }
 var main = el('div', 'row-main');
 var nm = el('div', 'row-name', clean(r[F.name]) || 'No name given');
 nm.setAttribute('dir', 'auto');
 main.appendChild(nm);
 var when = fmtDate(r[F.ts]) || 'Time not recorded';
 if (isContacted(r)) { when += ' · contacted'; }
 main.appendChild(el('div', 'row-when', when));
 b.appendChild(main);
 var t = trainingType(r);
 if (t) b.appendChild(el('span', 'row-tag', t));
 b.addEventListener('click', function () { openDetail(r); });
 return b;
 }

 function matches(r) {
 if (view.type !== 'all') {
 var t = trainingType(r);
 if (view.type === 'Both') { if (t !== 'Gym + Calisthenics') return false; }
 else if (t !== view.type) return false;
 }
 if (view.uncontacted && isContacted(r)) return false;
 if (view.range !== 'all') {
 var ts = new Date(clean(r[F.ts])).getTime();
 if (!ts) return false;
 var days = parseInt(view.range, 10);
 if (Date.now() - ts > days * 86400000) return false;
 }
 if (view.q) {
 var q = view.q.toLowerCase().replace(/\s+/g, '');
 var name = clean(r[F.name]).toLowerCase().replace(/\s+/g, '');
 var digits = waDigits(r[F.phone]);
 var raw = clean(r[F.phone]).replace(/[^0-9]/g, '');
 var qd = view.q.replace(/[^0-9]/g, '');
 if (name.indexOf(q) === -1) {
 if (!qd) return false;
 if (digits.indexOf(qd) === -1 && raw.indexOf(qd) === -1) return false;
 }
 }
 return true;
 }

 function paint() {
 rowsEl.textContent = '';
 var shown = allRows.filter(matches);
 var total = allRows.length;
 var week = allRows.filter(function (r) {
 var ts = new Date(clean(r[F.ts])).getTime();
 return ts && (Date.now() - ts) <= 7 * 86400000;
 }).length;

 count.textContent = '';
 count.appendChild(document.createTextNode(total === 1 ? '1 client' : total + ' clients'));
 if (week) {
 count.appendChild(document.createTextNode(' · '));
 var b = el('b', '', week + ' new this week');
 count.appendChild(b);
 }
 if (total !== shown.length) {
 count.appendChild(document.createTextNode(' · ' + shown.length + ' shown'));
 }

 state.className = 'state';
 state.textContent = '';
 if (!total) {
 state.textContent = 'No registrations yet. When someone fills the registration page, they show up here.';
 var ar0 = el('div', 'ar', 'لسه مفيش تسجيلات. أول ما حد يملا صفحة التسجيل، هيظهر هنا.');
 ar0.setAttribute('dir', 'rtl');
 ar0.setAttribute('lang', 'ar');
 state.appendChild(ar0);
 return;
 }
 if (!shown.length) {
 state.textContent = view.q
 ? 'No client matches that search.'
 : 'No client matches these filters.';
 var ar1 = el('div', 'ar', view.q ? 'مفيش عميل بالبحث ده.' : 'مفيش عميل بالفلاتر دي.');
 ar1.setAttribute('dir', 'rtl');
 ar1.setAttribute('lang', 'ar');
 state.appendChild(ar1);
 return;
 }
 shown.forEach(function (r) { rowsEl.appendChild(rowEl(r)); });
 }

 function render(d) {
 allRows = rowsFrom(d);
 paint();
 }

 function setChip(container, btn) {
 if (!container) return;
 var kids = container.querySelectorAll('.chip');
 for (var i = 0; i < kids.length; i++) { kids[i].className = kids[i].className.replace(' on', ''); }
 if (btn) { btn.className += ' on'; }
 }

 function section(title, arTitle, fields) {
 var present = fields.filter(function (f) { return clean(f[2]); });
 if (!present.length) return null;
 var box = el('section', 'sect');
 box.appendChild(el('h3', 'sect-t', title));
 box.appendChild(el('p', 'sect-ar ar', arTitle));
 present.forEach(function (f) {
 var line = el('div', 'line');
 var k = el('div', 'line-k');
 k.appendChild(document.createTextNode(f[0] + ' '));
 var ka = el('span', 'ar', f[1]);
 ka.setAttribute('dir', 'rtl');
 ka.setAttribute('lang', 'ar');
 k.appendChild(ka);
 line.appendChild(k);
 line.appendChild(el('div', 'line-v', clean(f[2])));
 box.appendChild(line);
 });
 return box;
 }

 function openDetail(r) {
 var name = clean(r[F.name]) || 'No name given';
 dName.textContent = name;
 dName.setAttribute('dir', 'auto');
 dSub.textContent = fmtDate(r[F.ts]) || '';
 dSub.setAttribute('dir', 'auto');
 dBody.textContent = '';

 var digits = waDigits(r[F.phone]);
 var phoneRaw = clean(r[F.phone]);
 if (phoneRaw) {
 var ph = el('div', 'phone-box');
 ph.appendChild(el('div', 'line-k', 'WhatsApp'));
 var val = el('div', 'phone-v', phoneRaw);
 val.setAttribute('dir', 'ltr');
 ph.appendChild(val);
 var copyBtn = el('button', 'copy', 'Copy number');
 copyBtn.type = 'button';
 copyBtn.addEventListener('click', function () {
 var txt = phoneRaw;
 function ok() { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy number'; }, 1600); }
 if (navigator.clipboard && navigator.clipboard.writeText) {
 navigator.clipboard.writeText(txt).then(ok, function () { legacyCopy(txt, ok); });
 } else { legacyCopy(txt, ok); }
 });
 ph.appendChild(copyBtn);
 if (digits) {
 var wa = el('a', 'wa', 'Open WhatsApp');
 wa.href = 'https://wa.me/' + digits;
 wa.target = '_blank';
 wa.rel = 'noopener noreferrer';
 ph.appendChild(wa);
 }
 dBody.appendChild(ph);
 }

 var markBtn = el('button', 'mark', isContacted(r) ? 'Contacted — tap to undo' : 'Mark as contacted');
 markBtn.type = 'button';
 if (isContacted(r)) { markBtn.className = 'mark on'; }
 markBtn.addEventListener('click', function () {
 var on = !isContacted(r);
 setContacted(r, on);
 markBtn.textContent = on ? 'Contacted — tap to undo' : 'Mark as contacted';
 markBtn.className = on ? 'mark on' : 'mark';
 paint();
 });
 dBody.appendChild(markBtn);

 var basics = section('Basic details', 'البيانات الأساسية', [
 ['Age', 'العمر', r[F.age]],
 ['City or area', 'المدينة أو المنطقة', r[F.city]],
 ['Gender', 'النوع', r[F.gender]]
 ]);
 var goal = section('Goal', 'الهدف', [
 ['Main goal', 'هدفك الأساسي', r[F.goal]],
 ['Which skill', 'أي مهارة', r[F.skill_target]],
 ['Timeline', 'المدة المستهدفة', r[F.timeline]]
 ]);
 var training = section('Training', 'التمرين', [
 ['How you train', 'بتمرن إزاي', r[F.trains_at]],
 ['Equipment', 'الأدوات المتوفرة', r[F.equipment]],
 ['Days a week', 'أيام في الأسبوع', r[F.days_per_week]],
 ['Which days', 'أي أيام', r[F.training_days]],
 ['Session length', 'مدة التمرين', r[F.session_length]],
 ['Time of day', 'وقت التمرين', r[F.time_of_day]],
 ['Experience', 'خبرتك في التمرين', r[F.experience]],
 ['Max pull-ups', 'أقصى عدد عقلة', r[F.pullups]],
 ['Max push-ups', 'أقصى عدد ضغط', r[F.pushups]],
 ['Max dips', 'أقصى عدد ديبس', r[F.dips]],
 ['Gym numbers', 'أرقامك في الجيم', r[F.gym_numbers]],
 ['Skills now', 'المهارات الحالية', r[F.skills]]
 ]);
 var health = section('Health', 'الصحة', [
 ['Injury or pain', 'إصابة أو ألم حاليًا', r[F.injuries]],
 ['Where and what', 'المكان ونوع الإصابة', r[F.injury_detail]],
 ['Medical', 'حالة صحية أو دواء', r[F.medical]],
 ['Sleep', 'ساعات النوم', r[F.sleep]]
 ]);
 var nutrition = section('Nutrition', 'التغذية', [
 ['Nutrition plan', 'خطة تغذية', r[F.wants_nutrition]]
 ]);
 var notes = section('Anything else', 'أي شيء آخر', [
 ['Notes', 'أي شيء آخر', r[F.notes]]
 ]);
 [basics, goal, training, health, nutrition, notes].forEach(function (s) { if (s) dBody.appendChild(s); });

 hide(listEl);
 show(detailEl);
 window.scrollTo(0, 0);
 }

 function legacyCopy(txt, ok) {
 try {
 var ta = document.createElement('textarea');
 ta.value = txt;
 ta.setAttribute('readonly', '');
 ta.style.position = 'fixed';
 ta.style.opacity = '0';
 document.body.appendChild(ta);
 ta.select();
 document.execCommand('copy');
 document.body.removeChild(ta);
 ok();
 } catch (e) {}
 }

 function closeDetail() {
 hide(detailEl);
 show(listEl);
 paint();
 window.scrollTo(0, 0);
 }

 function start() {
 show(gate);
 hide(gateSetup);
 hide(gateUnlock);
 gateMsg(msgGate, '');
 return call({ auth: 'state' }).then(function (d) {
 if (!d || d.ok !== true) throw new Error('state');
 salt = String(d.salt || '');
 var session = getSession();
 if (session) {
 hide(gate);
 show(list);
 return openList(session).then(function () {
 if (list.hidden) { /* expired: openList already showed the gate */ }
 });
 }
 if (d.hasPass) { show(gateUnlock); document.getElementById('pass').focus(); }
 else { show(gateSetup); }
 }).catch(function () {
 hide(gateSetup);
 hide(gateUnlock);
 gateMsg(msgGate, 'Could not reach the registrations page. Check the connection, then tap Try again.'); if (gateTry) show(gateTry);
 });
 }

 document.getElementById('btn-set').addEventListener('click', function () {
 if (busy) return;
 var p1 = document.getElementById('pass1').value;
 var p2 = document.getElementById('pass2').value;
 gateMsg(msgSetup, '');
 if (p1.length < 8) { gateMsg(msgSetup, 'Use at least 8 characters.'); return; }
 if (p1 !== p2) { gateMsg(msgSetup, 'The two entries do not match.'); return; }
 busy = true;
 var btn = this;
 btn.disabled = true;
 hashPass(p1).then(function (h) {
 return call({ auth: 'set', h: h });
 }).then(function (d) {
 if (!d || d.ok !== true) {
 if (d && d.error === 'already') { gateMsg(msgSetup, 'A passphrase is already set. Reload the page.'); return; }
 gateMsg(msgSetup, 'Could not save it. Try again.');
 return;
 }
 setSession(String(d.s || ''));
 document.getElementById('pass1').value = '';
 document.getElementById('pass2').value = '';
 return openList(String(d.s || ''));
 }).catch(function () {
 gateMsg(msgSetup, 'This browser cannot do the check. Open the page in Chrome or Safari.');
 }).then(function () {
 busy = false;
 btn.disabled = false;
 });
 });

 document.getElementById('btn-open').addEventListener('click', function () {
 if (busy) return;
 var pass = document.getElementById('pass').value;
 gateMsg(msgUnlock, '');
 if (!pass) { gateMsg(msgUnlock, 'Enter the passphrase.'); return; }
 busy = true;
 var btn = this;
 btn.disabled = true;
 hashPass(pass).then(function (h) {
 return call({ auth: 'check', h: h });
 }).then(function (d) {
 if (!d || d.ok !== true) {
 if (d && d.error === 'locked') { gateMsg(msgUnlock, 'Too many wrong tries. Wait an hour, then try again.'); return; }
 if (d && d.error === 'nopass') { gateMsg(msgUnlock, 'No passphrase is set. Reload the page.'); return; }
 gateMsg(msgUnlock, 'That is not the passphrase.');
 return;
 }
 setSession(String(d.s || ''));
 document.getElementById('pass').value = '';
 return openList(String(d.s || ''));
 }).catch(function () {
 gateMsg(msgUnlock, 'This browser cannot do the check. Open the page in Chrome or Safari.');
 }).then(function () {
 busy = false;
 btn.disabled = false;
 });
 });

 document.getElementById('pass').addEventListener('keydown', function (e) {
 if (e.key === 'Enter') { document.getElementById('btn-open').click(); }
 });

 function syncChips() {
 if (chipsEl) {
 var cs = chipsEl.querySelectorAll('.chip');
 for (var i = 0; i < cs.length; i++) {
 var b = cs[i];
 var on = b.getAttribute('data-mark') ? view.uncontacted : (view.type === b.getAttribute('data-type'));
 b.className = 'chip' + (b.getAttribute('data-mark') ? ' chip-mark' : '') + (on ? ' on' : '');
 }
 }
 if (rangesEl) {
 var rs = rangesEl.querySelectorAll('.chip');
 for (var k = 0; k < rs.length; k++) {
 var on2 = view.range === rs[k].getAttribute('data-range');
 rs[k].className = 'chip' + (on2 ? ' on' : '');
 }
 }
 }
 if (qEl) {
 qEl.addEventListener('input', function () {
 view.q = qEl.value.trim();
 if (qClear) { qClear.hidden = !view.q; }
 paint();
 });
 }
 if (qClear) {
 qClear.addEventListener('click', function () {
 qEl.value = '';
 view.q = '';
 qClear.hidden = true;
 paint();
 qEl.focus();
 });
 }
 if (chipsEl) {
 chipsEl.addEventListener('click', function (e) {
 var b = e.target;
 while (b && b !== chipsEl && !b.getAttribute('data-type') && !b.getAttribute('data-mark')) { b = b.parentNode; }
 if (!b || b === chipsEl) return;
 if (b.getAttribute('data-mark')) { view.uncontacted = !view.uncontacted; }
 else { view.type = b.getAttribute('data-type'); }
 syncChips();
 paint();
 });
 }
 if (rangesEl) {
 rangesEl.addEventListener('click', function (e) {
 var b = e.target;
 while (b && b !== rangesEl && !b.getAttribute('data-range')) { b = b.parentNode; }
 if (!b || b === rangesEl) return;
 view.range = b.getAttribute('data-range');
 syncChips();
 paint();
 });
 }
 var backBtn = document.getElementById('btn-back');
 if (backBtn) { backBtn.addEventListener('click', closeDetail); }
 var lockBtn = document.getElementById('btn-lock');
 if (lockBtn) { lockBtn.addEventListener('click', function () { setSession(''); hide(list); hide(detailEl); show(gate); hide(gateSetup); show(gateUnlock); document.getElementById('pass').value = ''; }); }
 var gateTry = document.getElementById('btn-try');
 if (gateTry) {
 gateTry.addEventListener('click', function () { hide(gateTry); start(); });
 }
 document.getElementById('pass2').addEventListener('keydown', function (e) {
 if (e.key === 'Enter') { document.getElementById('btn-set').click(); }
 });

 document.getElementById('btn-lock').addEventListener('click', function () {
 setSession('');
 hide(list);
 show(gate);
 hide(gateSetup);
 show(gateUnlock);
 gateMsg(msgUnlock, 'Locked on this device.');
 });

 start();
})();

