/* Coach workspace — a static page over his own Google Sheet.
   Data: Apps Script endpoint (app=load / app=save), behind the same passphrase
   as the registrations screen. No secret is stored in this file. */
(function () {
  'use strict';

  var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
  var SKEY = 'mst_coach_session';
  var LISTS = ['clients', 'checkins', 'sessions', 'payments', 'programs', 'runs'];

  var app = document.getElementById('app');
  var lockBtn = document.getElementById('lock');

  var state = { lists: {}, salt: '', session: '', ready: false, route: [], loading: false };

  /* ---------- tiny helpers ---------- */

  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clean(v) { var s = (v === undefined || v === null) ? '' : String(v).trim(); return s === '—' ? '' : s; }
  function num(v) { var n = Number(String(v === undefined ? '' : v).replace(/[^0-9.-]/g, '')); return isFinite(n) ? n : 0; }
  function egp(v) { return num(v).toLocaleString('en-US') + ' EGP'; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function parseDate(s) {
    if (!s) return null;
    var p = String(s).slice(0, 10).split('-').map(Number);
    if (p.length < 3 || !p[0]) return null;
    return new Date(p[0], p[1] - 1, p[2]);
  }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MON_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function fmt(s) { var d = parseDate(s); return d ? d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() : ''; }
  function fmtAr(s) { var d = parseDate(s); return d ? d.getDate() + ' ' + MON_AR[d.getMonth()] : ''; }
  function daysSince(s) {
    var d = parseDate(s); if (!d) return null;
    var now = new Date();
    var a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((a - d) / 86400000);
  }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
  }
  function byDateDesc(a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }

  /* ---------- transport ---------- */

  var cbN = 0;
  function get(params) {
    if (window.__CW_DEMO__ && params && params.app === 'load') {
      return Promise.resolve({ ok: true, lists: window.__CW_DEMO__.lists });
    }
    if (window.__CW_DEMO__ && params && params.auth === 'state') {
      return Promise.resolve({ ok: true, hasPass: true, salt: 'demo' });
    }
    return new Promise(function (resolve, reject) {
      var name = '__cw_' + (++cbN) + '_' + Math.floor(Math.random() * 1e6);
      var s = document.createElement('script');
      var done = false;
      function finish(obj) {
        if (done) return;
        done = true;
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
        if (obj) resolve(obj); else reject(new Error('no answer'));
      }
      window[name] = finish;
      var q = [];
      for (var k in params) if (params.hasOwnProperty(k)) q.push(k + '=' + encodeURIComponent(params[k]));
      s.src = EP + '?' + q.join('&') + '&callback=' + name + '&_=' + Date.now();
      s.onerror = function () { finish(null); };
      setTimeout(function () { finish(null); }, 20000);
      document.body.appendChild(s);
    });
  }

  function post(body) {
    if (window.__CW_DEMO__) return Promise.resolve();
    return fetch(EP, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });
  }

  function hex(buf) {
    var b = new Uint8Array(buf), out = '';
    for (var i = 0; i < b.length; i++) out += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return out;
  }
  function hashPass(pass) {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error('nohash'));
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(state.salt + '|' + pass)).then(hex);
  }

  function getSession() { try { return localStorage.getItem(SKEY) || ''; } catch (e) { return ''; } }
  function setSession(t) { try { if (t) localStorage.setItem(SKEY, t); else localStorage.removeItem(SKEY); } catch (e) {} }

  /* ---------- data ---------- */

  function list(name) { return (state.lists[name] || []).slice(); }

  function load() {
    return get({ app: 'load', s: state.session }).then(function (d) {
      if (!d || d.ok !== true) {
        if (d && d.error === 'auth') { setSession(''); state.session = ''; throw new Error('auth'); }
        throw new Error('load');
      }
      state.lists = d.lists || {};
      LISTS.forEach(function (k) { if (!Array.isArray(state.lists[k])) state.lists[k] = []; });
      state.ready = true;
    });
  }

  function save(ops) {
    if (!ops.length) return Promise.resolve();
    return post({ app: 'save', s: state.session, ops: ops }).then(function () { return load(); });
  }

  function newId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function add(listName, props) {
    var id = newId('r');
    var node = Object.assign({ id: id }, props);
    state.lists[listName] = (state.lists[listName] || []).concat([node]);
    return save([{ op: 'add', list: listName, id: id, props: props }]).then(function () { return id; });
  }
  function update(listName, id, props) {
    state.lists[listName] = (state.lists[listName] || []).map(function (x) {
      return x.id === id ? Object.assign({}, x, props) : x;
    });
    return save([{ op: 'update', list: listName, id: id, props: props }]);
  }
  function remove(listName, id) {
    state.lists[listName] = (state.lists[listName] || []).filter(function (x) { return x.id !== id; });
    return save([{ op: 'remove', list: listName, id: id }]);
  }

  /* ---------- gate ---------- */

  function gate(msg) {
    app.innerHTML =
      '<section class="gate">' +
        '<h1>Locked</h1>' +
        '<p class="h-ar ar" dir="rtl" lang="ar">الصفحة مقفولة</p>' +
        '<p>This is your workspace. Enter the passphrase you set for it to open your clients.' +
          '<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:6px">دي مساحة شغلك. اكتب كلمة السر اللي عملتها عشان تفتح عملاءك.</span></p>' +
        '<label for="pw">Passphrase <span class="ar" dir="rtl" lang="ar">كلمة السر</span></label>' +
        '<input id="pw" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false">' +
        '<button class="go" id="go" type="button">Open</button>' +
        '<p class="msg" id="gmsg">' + esc(msg || '') + '</p>' +
      '</section>';
    lockBtn.hidden = true;
    var pw = document.getElementById('pw');
    var btn = document.getElementById('go');
    var out = document.getElementById('gmsg');
    pw.focus();
    function submit() {
      var v = pw.value;
      if (!v) { out.textContent = 'Enter the passphrase.'; return; }
      btn.disabled = true;
      hashPass(v).then(function (h) {
        return get({ auth: 'check', h: h });
      }).then(function (d) {
        if (!d || d.ok !== true) {
          if (d && d.error === 'locked') out.textContent = 'Too many wrong tries. Wait an hour, then try again.';
          else if (d && d.error === 'nopass') out.textContent = 'No passphrase is set for this page yet.';
          else out.textContent = 'That is not the passphrase.';
          btn.disabled = false;
          return;
        }
        setSession(String(d.s || ''));
        state.session = String(d.s || '');
        return boot();
      }).catch(function () {
        out.textContent = 'This browser cannot do the check. Open the page in Chrome or Safari.';
        btn.disabled = false;
      });
    }
    btn.addEventListener('click', submit);
    pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  function boot() {
    app.innerHTML = '<p class="quiet">Opening your records…</p>';
    return load().then(function () {
      lockBtn.hidden = false;
      render();
    }).catch(function (e) {
      if (e && e.message === 'auth') { gate('That session has expired. Enter the passphrase again.'); return; }
      app.innerHTML = '<p class="err">Could not reach your records. Check the connection and reload.</p>';
    });
  }

  /* ---------- router ---------- */

  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    return h.split('/').filter(function (x) { return x !== ''; });
  }

  function go(path) { location.hash = '#/' + path; }

  window.addEventListener('hashchange', function () { if (state.ready) render(); });

  /* ---------- derived ---------- */

  function clientById(id) {
    return list('clients').filter(function (c) { return c.id === id; })[0];
  }
  function checkinsOf(id) { return list('checkins').filter(function (x) { return x.clientId === id; }).sort(byDateDesc); }
  function sessionsOf(id) { return list('sessions').filter(function (x) { return x.clientId === id; }).sort(byDateDesc); }
  function paymentsOf(id) { return list('payments').filter(function (x) { return x.clientId === id; }).sort(byDateDesc); }
  function programsOf(id) { return list('programs').filter(function (x) { return x.clientId === id; }); }

  function lastCheckin(id) { var c = checkinsOf(id); return c.length ? c[0] : null; }

  function owedBy(c) {
    var due = parseDate(c.due);
    if (!due) return 0;
    var late = daysSince(c.due);
    return late !== null && late > 0 ? num(c.fee) : 0;
  }
  function totalOwed() { return list('clients').reduce(function (s, c) { return s + owedBy(c); }, 0); }
  function paidBy(id) { return paymentsOf(id).reduce(function (s, p) { return s + num(p.amount); }, 0); }

  function checkinDue(c) {
    var last = lastCheckin(c.id);
    if (!last) return true;
    var d = daysSince(last.date);
    return d === null ? true : d >= 7;
  }
  function dueClients() { return list('clients').filter(checkinDue); }

  function weightSeries(id) {
    return checkinsOf(id).filter(function (x) { return clean(x.weight) !== ''; })
      .map(function (x) { return { date: x.date, w: num(x.weight) }; })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  }

  /* ---------- pieces ---------- */

  function kv(rows) {
    return '<div class="kv">' + rows.filter(function (r) { return clean(r[1]) !== ''; }).map(function (r) {
      return '<div class="kv-row"><div class="kv-k">' + r[0] + '</div><div class="kv-v">' + r[1] + '</div></div>';
    }).join('') + '</div>';
  }

  function chart(points) {
    if (points.length < 2) return '';
    var W = 320, H = 90, pad = 8;
    var ws = points.map(function (p) { return p.w; });
    var min = Math.min.apply(null, ws), max = Math.max.apply(null, ws);
    if (min === max) { min = min - 1; max = max + 1; }
    var step = (W - pad * 2) / (points.length - 1);
    var d = points.map(function (p, i) {
      var x = pad + i * step;
      var y = H - pad - ((p.w - min) / (max - min)) * (H - pad * 2);
      return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ');
    var last = points[points.length - 1];
    var first = points[0];
    var diff = (last.w - first.w);
    var diffTxt = (diff > 0 ? '+' : '') + diff.toFixed(1) + ' kg';
    return '<div class="chart">' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Weight over time">' +
        '<path d="' + d + '" fill="none" stroke="#12b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>' +
      '<div class="chart-cap"><span>' + esc(fmt(first.date)) + ' · ' + first.w + ' kg</span>' +
      '<span>' + esc(fmt(last.date)) + ' · ' + last.w + ' kg (' + diffTxt + ')</span></div>' +
    '</div>';
  }

  function statBox(n, k, alert) {
    return '<div class="stat' + (alert ? ' alert' : '') + '"><span class="stat-n">' + esc(n) + '</span><span class="stat-k">' + esc(k) + '</span></div>';
  }

  /* ---------- render (views appended below) ---------- */

  var VIEWS = {};

  function render() {
    // A quiet cross-fade between screens: fast, never blocks a tap.
    if (app.dataset.painted === '1' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      app.classList.add('leaving');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { paint(); });
      });
      return;
    }
    paint();
  }

  function paint() {
    var r = route();
    var fn = VIEWS.today;
    if (r.length === 0) fn = VIEWS.today;
    else if (r[0] === 'clients') fn = VIEWS.clients;
    else if (r[0] === 'c' && r[1] && r[2]) fn = VIEWS.form;
    else if (r[0] === 'c' && r[1]) fn = VIEWS.client;
    else if (r[0] === 'new') fn = VIEWS.form;
    else if (r[0] === 'money') fn = VIEWS.money;
    else fn = VIEWS.today;
    if (!fn) return;
    fn(r);
    app.classList.remove('leaving');
    app.dataset.painted = '1';
  }

  /* ---------- session reports from the client pages ---------- */

  function cairoParts(offsetDays) {
    var d = new Date(Date.now() + (offsetDays || 0) * 86400000);
    var key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    var wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', weekday: 'short' }).format(d);
    var hr = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(d);
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { key: key, dow: map[wd], hour: Number(hr) };
  }

  function keyDaysAgo(fromKey, toKey) {
    var a = Date.parse(fromKey + 'T00:00:00Z'), b = Date.parse(toKey + 'T00:00:00Z');
    if (!isFinite(a) || !isFinite(b)) return 999;
    return Math.round((b - a) / 86400000);
  }

  function runsOf(id) {
    return list('runs').filter(function (r) { return r && r.clientId === id && r.date; });
  }

  // The last day a finish report actually arrived from his page. Page opens
  // are not reports, so they never count here.
  function lastReport(id) {
    var rs = runsOf(id).filter(function (r) { return r.kind !== 'open' && r.date; });
    rs.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    return rs.length ? String(rs[0].date) : '';
  }

  function trainDaysOf(c) {
    var raw = String(c.trainDays || '').replace(/\s/g, '');
    if (raw) {
      var out = raw.split(',').map(Number).filter(function (n) { return n >= 0 && n <= 6; });
      if (out.length) return out;
    }
    var n = Number(c.days || 0);
    if (n >= 6) return [0, 1, 2, 3, 4, 6];
    if (n === 5) return [1, 2, 3, 4, 5];
    if (n === 4) return [1, 2, 4, 5];
    if (n === 3) return [1, 3, 5];
    if (n === 2) return [2, 5];
    return [0, 1, 2, 3, 4, 5, 6];
  }

  // One source for a client's program link: the programs list. The client record
  // used to carry its own copy, which is how Mahmoud's card showed the old page.
  function programUrlOf(c) {
    var ps = list('programs').filter(function (p) { return p && p.clientId === c.id && clean(p.url); });
    return ps.length ? String(ps[0].url) : '';
  }

  // The day the colour is about: today once it is judged (a training day after
  // 21:00 Cairo), otherwise the most recent training day that has ended.
  function judgedDay(days, now) {
    if (days.indexOf(now.dow) >= 0 && now.hour >= 21) return now.key;
    for (var back = 1; back <= 7; back++) {
      var p = cairoParts(-back);
      if (days.indexOf(p.dow) >= 0) return p.key;
    }
    return '';
  }

  // Blue: he reported that session. Red: the day went by with nothing reported
  // and his page has reported something in the last week, so the pipe works.
  // Red only ever means "no report arrived" - it does not say a session did or
  // did not happen. Opening his page is tracked separately and never colours it.
  // Grey: no data at all, or nothing due yet.
  // The red state says only what the app actually knows: no finish report came
  // in for that day. The date sits next to it so it is never mistaken for today.
  function noReport(day, openedThatDay) {
    var isToday = day === cairoParts(0).key;
    var note = '';
    if (openedThatDay) {
      note = isToday
        ? 'His page was opened today, nothing logged · صفحته اتفتحت النهاردة ومفيش حاجة متسجلة'
        : 'His page was opened that day, nothing logged · صفحته اتفتحت ومفيش حاجة متسجلة';
    }
    return {
      key: 'red',
      text: 'No session reported · ' + (fmt(day) || day),
      ar: 'مفيش سيشن متسجلة',
      note: note
    };
  }

  function runState(c) {
    var runs = runsOf(c.id);
    var done = {}, opened = {}, lastDone = '';
    runs.forEach(function (r) {
      if (r.kind === 'open') { opened[r.date] = 1; return; }
      done[r.date] = 1;
      if (String(r.date) > lastDone) lastDone = String(r.date);
    });
    var now = cairoParts(0);
    var today = now.key;
    var days = trainDaysOf(c);
    var live = lastDone !== '' && keyDaysAgo(lastDone, today) <= 7;

    if (done[today]) return { key: 'blue', text: 'Session: done today', ar: 'عمل السيشن النهاردة' };
    if (!lastDone && !opened[today]) return { key: 'grey', text: 'Session: no reports yet', ar: 'مفيش تقارير لسه' };
    if (!live) return { key: 'grey', text: 'Session: no data · last ' + (fmt(lastDone) || lastDone), ar: 'مفيش بيانات' };
    var day = judgedDay(days, now);
    if (!day) return { key: 'grey', text: 'No schedule', ar: '' };
    if (done[day]) return { key: 'blue', text: 'Session: done ' + (fmt(day) || day), ar: 'آخر سيشن' };
    if (day === today) return noReport(today, opened[today]);
    return noReport(day, opened[day]);
  }

  window.__cw = {
    state: state, list: list, clientById: clientById, checkinsOf: checkinsOf, sessionsOf: sessionsOf,
    paymentsOf: paymentsOf, programsOf: programsOf, lastCheckin: lastCheckin, owedBy: owedBy,
    totalOwed: totalOwed, paidBy: paidBy, checkinDue: checkinDue, dueClients: dueClients,
    weightSeries: weightSeries, add: add, update: update, remove: remove, load: load, save: save,
    esc: esc, clean: clean, num: num, egp: egp, today: today, fmt: fmt, fmtAr: fmtAr,
    daysSince: daysSince, initials: initials, kv: kv, chart: chart, statBox: statBox,
    go: go, render: render, app: app, gate: gate, boot: boot, LISTS: LISTS, EP: EP,
    runsOf: runsOf, lastReport: lastReport, runState: runState, programUrlOf: programUrlOf, cairoParts: cairoParts, trainDaysOf: trainDaysOf,
    VIEWS: VIEWS, route: route, newId: newId, setSession: setSession, getSession: getSession, hashPass: hashPass, get: get, post: post
  };
})();
