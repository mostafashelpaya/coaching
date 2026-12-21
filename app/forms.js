/* Forms, the client report, and start-up. Loaded after views.js. */
(function () {
  'use strict';
  var W = window.__cw;
  if (!W) return;
  var esc = W.esc, clean = W.clean, egp = W.egp, fmt = W.fmt, app = W.app, VIEWS = W.VIEWS, go = W.go;
  var V = window.__cwViews;

  function overlay(inner) {
    var el = document.createElement('div');
    el.className = 'overlay';
    el.style.cssText = 'position:fixed;inset:0;z-index:50;overflow:auto;background:#0b0e13;padding:20px 18px 60px;';
    el.innerHTML = '<div style="max-width:620px;margin:0 auto">' + inner + '</div>';
    document.body.appendChild(el);
    return el;
  }

  function field(id, label, ar, value, type, attrs) {
    return '<div class="f"><label for="' + id + '">' + esc(label) + '<span class="ar" dir="rtl" lang="ar">' + esc(ar) + '</span></label>' +
      (type === 'textarea'
        ? '<textarea id="' + id + '" ' + (attrs || '') + '>' + esc(value || '') + '</textarea>'
        : '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '" ' + (attrs || '') + '>') +
      '</div>';
  }

  function openForm(kind, client) {
    var body = '', title = '', ar = '';
    var id = client ? client.id : '';
    if (kind === 'checkin') {
      title = 'Weekly check-in'; ar = 'متابعة الأسبوع';
      body = field('f-date', 'Date', 'التاريخ', W.today(), 'date') +
        field('f-weight', 'Weight in kg', 'الوزن بالكيلو', '', 'text', 'inputmode="decimal"') +
        field('f-photo', 'Photo link', 'لينك صورة', '', 'text', 'placeholder="https://"') +
        field('f-notes', 'How the week went', 'الأسبوع مشي إزاي', '', 'textarea') +
        '<div class="f"><label for="f-answered">Did he answer?<span class="ar" dir="rtl" lang="ar">رد ولا لأ</span></label>' +
        '<select id="f-answered"><option value="yes">Yes, he answered</option><option value="no">No answer yet</option></select></div>';
    } else if (kind === 'session') {
      title = 'Session log'; ar = 'سجل الشغل';
      body = field('f-date', 'Date', 'التاريخ', W.today(), 'date') +
        '<div class="f"><label for="f-kind">Kind<span class="ar" dir="rtl" lang="ar">النوع</span></label>' +
        '<select id="f-kind"><option>Session</option><option>Program</option><option>Check-in</option><option>Note</option><option>Call</option></select></div>' +
        field('f-title', 'What happened', 'حصل إيه', '', 'text') +
        field('f-detail', 'Detail', 'تفاصيل', '', 'textarea');
    } else if (kind === 'payment') {
      title = 'Payment'; ar = 'دفعة';
      body = field('f-date', 'Date', 'التاريخ', W.today(), 'date') +
        field('f-amount', 'Amount in EGP', 'المبلغ بالجنيه', '', 'text', 'inputmode="decimal"') +
        field('f-note', 'Note', 'ملاحظة', '', 'text');
    } else if (kind === 'program') {
      title = 'Program link'; ar = 'لينك برنامج';
      body = field('f-title', 'Program name', 'اسم البرنامج', '', 'text') +
        field('f-url', 'Link you sent him', 'اللينك اللي بعتّهوله', '', 'text', 'placeholder="https://"') +
        field('f-weeks', 'Weeks', 'عدد الأسابيع', '', 'text', 'inputmode="numeric"') +
        field('f-start', 'Start date', 'تاريخ البداية', W.today(), 'date');
    } else if (kind === 'edit' || kind === 'new') {
      title = kind === 'new' ? 'New client' : 'Edit client';
      ar = kind === 'new' ? 'عميل جديد' : 'تعديل بيانات العميل';
      var c = client || {};
      body = field('f-name', 'Name', 'الاسم', c.name, 'text') +
        field('f-phone', 'WhatsApp number', 'رقم الواتساب', c.phone, 'tel', 'inputmode="tel"') +
        field('f-goal', 'Goal', 'الهدف', c.goal, 'text') +
        '<div class="f2">' +
          field('f-height', 'Height cm', 'الطول', c.height, 'text', 'inputmode="numeric"') +
          field('f-startWeight', 'Weight kg', 'الوزن', c.startWeight, 'text', 'inputmode="decimal"') +
        '</div>' +
        field('f-days', 'Training days', 'أيام التمرين', c.days, 'text') +
        field('f-injuries', 'Injuries', 'إصابات', c.injuries, 'text') +
        field('f-foodLikes', 'Food he likes', 'أكل بيحبه', c.foodLikes, 'text') +
        field('f-foodDislikes', 'Food he avoids', 'أكل بيبعده', c.foodDislikes, 'text') +
        field('f-workHours', 'Work hours', 'مواعيد الشغل', c.workHours, 'text') +
        field('f-notes', 'Notes', 'ملاحظات', c.notes, 'textarea') +
        '<div class="f2">' +
          field('f-fee', 'Monthly fee', 'الاشتراك الشهري', c.fee, 'text', 'inputmode="decimal"') +
          field('f-due', 'Next payment due', 'ميعاد الدفعة الجاية', c.due, 'date') +
        '</div>' +
        field('f-started', 'Started', 'بدأ في', c.started || W.today(), 'date');
    }

    var el = overlay(
      '<button class="btn btn-sm" id="x-close" type="button">Close</button>' +
      V.h1(title, ar) +
      body +
      '<div class="acts"><button class="btn btn-solid" id="x-save" type="button">Save <span class="ar" dir="rtl" lang="ar">حفظ</span></button>' +
      '<button class="btn" id="x-cancel" type="button">Cancel</button></div>' +
      '<p class="err" id="x-err"></p>'
    );

    function val(fid) { var e = document.getElementById(fid); return e ? e.value : ''; }
    function close() { if (el.parentNode) el.parentNode.removeChild(el); }

    document.getElementById('x-close').addEventListener('click', close);
    document.getElementById('x-cancel').addEventListener('click', close);

    document.getElementById('x-save').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      var err = document.getElementById('x-err');
      err.textContent = '';
      var ops = [];
      if (kind === 'checkin') {
        if (!val('f-weight') && !val('f-notes')) { err.textContent = 'Add a weight or a note.'; btn.disabled = false; return; }
        ops.push(W.add('checkins', { clientId: id, date: val('f-date'), weight: val('f-weight'), photo: val('f-photo'), notes: val('f-notes'), answered: val('f-answered') }));
      } else if (kind === 'session') {
        if (!val('f-title')) { err.textContent = 'Write what happened.'; btn.disabled = false; return; }
        ops.push(W.add('sessions', { clientId: id, date: val('f-date'), kind: val('f-kind'), title: val('f-title'), detail: val('f-detail') }));
      } else if (kind === 'payment') {
        if (!val('f-amount')) { err.textContent = 'Add the amount.'; btn.disabled = false; return; }
        ops.push(W.add('payments', { clientId: id, date: val('f-date'), amount: val('f-amount'), note: val('f-note') }));
      } else if (kind === 'program') {
        if (!val('f-url')) { err.textContent = 'Paste the link.'; btn.disabled = false; return; }
        ops.push(W.add('programs', { clientId: id, title: val('f-title') || 'Program', url: val('f-url'), weeks: val('f-weeks'), start: val('f-start') }));
      } else {
        var props = {
          name: val('f-name'), phone: val('f-phone'), goal: val('f-goal'), height: val('f-height'),
          startWeight: val('f-startWeight'), days: val('f-days'), injuries: val('f-injuries'),
          foodLikes: val('f-foodLikes'), foodDislikes: val('f-foodDislikes'), workHours: val('f-workHours'),
          notes: val('f-notes'), fee: val('f-fee'), due: val('f-due'), started: val('f-started')
        };
        if (!props.name) { err.textContent = 'A client needs a name.'; btn.disabled = false; return; }
        if (kind === 'new') ops.push(W.add('clients', props));
        else ops.push(W.update('clients', id, props));
      }
      Promise.all(ops).then(function () {
        close();
        W.render();
      }).catch(function () {
        err.textContent = 'Could not save. Check the connection and try again.';
        btn.disabled = false;
      });
    });
  }

  /* ---------- new client ---------- */

  VIEWS.clientForm = function () {
    app.innerHTML = '<button class="btn btn-sm" type="button" data-go="clients">All clients</button>' +
      V.h1('New client', 'عميل جديد', 'Fill what you know now; the rest can wait.' +
      '<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">املا اللي تعرفه دلوقتي، والباقي بعدين.</span>') +
      '<div class="acts"><button class="btn btn-solid" type="button" id="start-new">Start <span class="ar" dir="rtl" lang="ar">ابدأ</span></button></div>';
    document.getElementById('start-new').addEventListener('click', function () { openForm('new', null); });
  };

  /* ---------- report ---------- */

  VIEWS.client = (function (orig) {
    return function (r) {
      if (r[2] === 'report') return report(r[1]);
      return orig(r);
    };
  })(VIEWS.client);

  function report(id) {
    var c = W.clientById(id);
    if (!c) { app.innerHTML = '<p class="err">That client is not in your book.</p>'; return; }
    var checkins = W.checkinsOf(id), sessions = W.sessionsOf(id), payments = W.paymentsOf(id), series = W.weightSeries(id);
    var last = checkins.length ? checkins[0] : null;
    var first = series.length ? series[0] : null;

    var html = '<button class="btn btn-sm" type="button" data-go="c/' + esc(id) + '">Back to the card</button>' +
      '<div class="acts"><button class="btn btn-solid" type="button" id="print">Save as PDF <span class="ar" dir="rtl" lang="ar">احفظه PDF</span></button></div>' +
      '<div class="report">' +
      '<h3>' + esc(clean(c.name)) + '</h3>' +
      '<p>' + esc(clean(c.goal)) + (clean(c.started) ? ' · since ' + esc(fmt(c.started)) : '') + '</p>' +
      '<h4>Where he is</h4>' +
      '<ul>' +
        (clean(c.height) ? '<li>Height ' + esc(c.height) + ' cm</li>' : '') +
        (first ? '<li>Started at ' + first.w + ' kg on ' + esc(fmt(first.date)) + '</li>' : '') +
        (last && clean(last.weight) ? '<li>Now ' + esc(last.weight) + ' kg, last check-in ' + esc(fmt(last.date)) + '</li>' : '') +
        (clean(c.days) ? '<li>Training ' + esc(c.days) + ' days a week</li>' : '') +
        (clean(c.injuries) ? '<li>Injuries: ' + esc(c.injuries) + '</li>' : '') +
      '</ul>' +
      (series.length >= 2 ? '<h4>Weight</h4>' + W.chart(series) : '') +
      '<h4>What we did</h4>' +
      (sessions.length
        ? '<ul>' + sessions.slice(0, 20).map(function (s) {
            return '<li>' + esc(fmt(s.date)) + ' — ' + esc(clean(s.title)) + (clean(s.detail) ? ': ' + esc(s.detail) : '') + '</li>';
          }).join('') + '</ul>'
        : '<p>Nothing logged yet.</p>') +
      '<h4>Check-ins</h4>' +
      (checkins.length
        ? '<ul>' + checkins.slice(0, 20).map(function (k) {
            return '<li>' + esc(fmt(k.date)) + (clean(k.weight) ? ' — ' + esc(k.weight) + ' kg' : '') + (clean(k.notes) ? ': ' + esc(k.notes) : '') + '</li>';
          }).join('') + '</ul>'
        : '<p>No check-ins yet.</p>') +
      '<h4>Money</h4>' +
      '<ul><li>Fee ' + esc(clean(c.fee) ? egp(c.fee) : '—') + '</li>' +
      '<li>Paid so far ' + esc(egp(W.paidBy(id))) + '</li>' +
      '<li>Owed now ' + esc(egp(W.owedBy(c))) + '</li></ul>' +
      '<p style="margin-top:22px">Written on ' + esc(fmt(W.today())) + ' by Coach Mostafa Shelpaya.</p>' +
      '</div>';

    app.innerHTML = html;
    document.getElementById('print').addEventListener('click', function () { window.print(); });
  }

  /* ---------- wiring ---------- */

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go]') : null;
    if (t) {
      var p = t.getAttribute('data-go');
      if (p === '' || p === null) go('');
      else go(p);
      return;
    }
    var f = e.target.closest ? e.target.closest('[data-form]') : null;
    if (f) {
      var r = W.route();
      var id = r[0] === 'c' ? r[1] : '';
      openForm(f.getAttribute('data-form'), W.clientById(id));
    }
  });

  document.getElementById('lock').addEventListener('click', function () {
    W.setSession('');
    W.state.session = '';
    W.state.ready = false;
    W.gate('Locked on this device.');
  });

  /* ---------- start ---------- */

  function start() {
    if (window.__CW_DEMO__) { W.state.session = 'demo'; W.boot(); return; }
    W.get({ auth: 'state' }).then(function (d) {
      if (!d || d.ok !== true) throw new Error('state');
      W.state.salt = String(d.salt || '');
      if (!d.hasPass) {
        app.innerHTML = '<p class="err">No passphrase is set for this page yet. Set one from the registrations screen first.</p>';
        return;
      }
      var s = W.getSession();
      if (!s) { W.gate(''); return; }
      W.state.session = s;
      W.boot();
    }).catch(function () {
      app.innerHTML = '<p class="err">Could not reach the page. Check the connection and reload.</p>';
    });
  }

  start();
})();
