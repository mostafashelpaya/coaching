(function () {
 var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
 var STORE = 'mst_regs_session';

 var gate = document.getElementById('gate');
 var gateSetup = document.getElementById('gate-setup');
 var gateUnlock = document.getElementById('gate-unlock');
 var list = document.getElementById('list');
 var cards = document.getElementById('cards');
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

 function fact(label, value, wide) {
 if (!value) return null;
 var f = el('div', 'fact' + (wide ? ' fact-wide' : ''));
 f.appendChild(el('div', 'fact-k', label));
 f.appendChild(el('div', 'fact-v', value));
 return f;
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

 function card(r) {
 var name = clean(r[1]) || 'No name given';
 var phone = clean(r[2]);
 var age = clean(r[3]);
 var city = clean(r[4]);
 var gender = clean(r[5]);
 var goal = clean(r[6]);
 var skill = clean(r[7]);
 var timeline = clean(r[8]);
 var trainsAt = clean(r[9]);
 var equipment = clean(r[10]);
 var days = clean(r[11]);
 var trainingDays = clean(r[12]);
 var session = clean(r[13]);
 var timeOfDay = clean(r[14]);
 var experience = clean(r[15]);
 var pullups = clean(r[16]);
 var pushups = clean(r[17]);
 var dips = clean(r[18]);
 var gymNumbers = clean(r[19]);
 var skills = clean(r[20]);
 var inj = clean(r[21]);
 var injNote = clean(r[22]);
 var medical = clean(r[23]);
 var sleep = clean(r[24]);
 var nutrition = clean(r[25]);
 var notes = clean(r[26]);

 var c = el('div', 'card');
 var top = el('div', 'card-top');
 var nm = el('div', 'card-name', name);
 nm.setAttribute('dir', 'auto');
 top.appendChild(nm);
 var goalText = goal;
 if (skill) { goalText = goal ? (goal + ' · ' + skill) : skill; }
 if (goalText) top.appendChild(el('div', 'card-goal', goalText));
 else top.appendChild(el('div', 'card-goal none', 'Goal not set'));
 c.appendChild(top);

 var facts = el('div', 'facts');
 var reps = [];
 if (pullups) reps.push(pullups + ' pull-ups');
 if (pushups) reps.push(pushups + ' push-ups');
 if (dips) reps.push(dips + ' dips');
 var where = [];
 if (trainsAt) where.push(trainsAt);
 if (equipment) where.push(equipment);
 var when = [];
 if (days) when.push(days + ' days a week');
 if (trainingDays) when.push(trainingDays);
 if (session) when.push(session);
 if (timeOfDay) when.push(timeOfDay);

 var parts = [
  fact('Age', age),
  fact('City', city),
  fact('Gender', gender),
  fact('Trains at', where.join(' · ')),
  fact('Days', when.join(' · ')),
  fact('Experience', experience),
  fact('Timeline', timeline),
  fact('Max reps', reps.join(' · ')),
  fact('Skills', skills),
  fact('Gym numbers', gymNumbers),
  fact('Sleep', sleep),
  fact('Nutrition plan', nutrition),
  fact('Medical', medical)
 ];
 parts.forEach(function (p) { if (p) facts.appendChild(p); });
 var injText = inj;
 if (injNote) injText = inj ? (inj + ' — ' + injNote) : injNote;
 var injF = fact('Injuries', injText, true);
 if (injF) facts.appendChild(injF);
 var notesF = fact('Notes', notes, true);
 if (notesF) facts.appendChild(notesF);
 if (facts.childNodes.length) c.appendChild(facts);

 var foot = el('div', 'card-foot');
 foot.appendChild(el('div', 'when', clean(r[0]) || 'Time not recorded'));
 var d = waDigits(phone);
 if (d) {
 var a = el('a', 'wa', 'WhatsApp');
 a.href = 'https://wa.me/' + d;
 a.target = '_blank';
 a.rel = 'noopener noreferrer';
 foot.appendChild(a);
 } else if (phone) {
 foot.appendChild(el('div', 'when', phone));
 }
 c.appendChild(foot);
 return c;
 }

 function render(rows) {
 cards.textContent = '';
 var items = (rows || []).filter(function (r) {
 if (!r) return false;
 if (clean(r[1]).toLowerCase() === 'name' || clean(r[0]).toLowerCase() === 'timestamp') return false;
 return !!(clean(r[1]) || clean(r[2]));
 });
 if (!items.length) {
 count.textContent = '';
 state.className = 'state';
 state.textContent = 'No registrations yet. When someone fills the registration page, they show up here.';
 var ar = el('div', 'ar', 'لسه مفيش تسجيلات. أول ما حد يملا صفحة التسجيل، هيظهر هنا.');
 ar.setAttribute('dir', 'rtl');
 ar.setAttribute('lang', 'ar');
 state.appendChild(ar);
 return;
 }
 state.textContent = '';
 count.textContent = '';
 count.appendChild(document.createTextNode('Showing '));
 count.appendChild(el('b', '', String(items.length)));
 count.appendChild(document.createTextNode(items.length === 1 ? ' registration' : ' registrations'));
 items.forEach(function (r) { cards.appendChild(card(r)); });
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

