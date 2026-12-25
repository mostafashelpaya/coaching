/* Views for the coach workspace. Loaded after app.js. */
(function () {
  'use strict';
  var W = window.__cw;
  if (!W) return;
  var esc = W.esc, clean = W.clean, num = W.num, egp = W.egp, fmt = W.fmt, initials = W.initials;
  var app = W.app, VIEWS = W.VIEWS, go = W.go;

  function h1(en, ar, sub) {
    return '<h1 class="app-h1">' + esc(en) + '</h1>' +
      (ar ? '<p class="app-h1-ar ar" dir="rtl" lang="ar">' + esc(ar) + '</p>' : '') +
      (sub ? '<p class="app-sub">' + sub + '</p>' : '');
  }

  function secHead(en, ar, act, label) {
    return '<div class="sec-head"><div>' +
      (label ? '<span class="sec-label">' + esc(label) + '</span>' : '') +
      '<span class="sec-h">' + esc(en) + '</span>' +
      '<span class="sec-h-ar ar" dir="rtl" lang="ar">' + esc(ar) + '</span></div>' +
      (act ? '<div class="sec-act">' + act + '</div>' : '') + '</div>';
  }

  var TABS = [
    { key: 'today', en: 'Today', ar: 'النهاردة', path: '' },
    { key: 'clients', en: 'Clients', ar: 'العملاء', path: 'clients' },
    { key: 'money', en: 'Money', ar: 'الفلوس', path: 'money' }
  ];

  function renderTabs(active) {
    var box = document.getElementById('tabs');
    if (!box) return;
    box.innerHTML = TABS.map(function (t) {
      return '<button class="cw-tab" type="button" data-go="' + t.path + '"' +
        (t.key === active ? ' aria-current="page"' : '') + '>' + esc(t.en) + '</button>';
    }).join('');
  }

  function clientRow(c, right, detail) {
    var rs = W.runState(c);
    var url = W.programUrlOf(c);
    return '<div class="row-wrap">' +
      '<button class="row" type="button" data-go="c/' + esc(c.id) + '">' +
      '<span class="avatar">' + esc(initials(c.name)) + '</span>' +
      '<span class="row-body"><span class="row-t">' + esc(clean(c.name) || 'No name') +
        '<span class="sdot ' + rs.key + '" aria-hidden="true"></span></span>' +
      (clean(c.goal) ? '<span class="row-t-ar">' + esc(c.goal) + '</span>' : '') +
      (rs.text ? '<span class="row-s ' + rs.key + '">' + esc(rs.text) + '</span>' : '') +
      (rs.key === 'red' && rs.ar ? '<span class="row-s-ar" dir="rtl" lang="ar">' + esc(rs.ar) + '</span>' : '') +
      (rs.note ? '<span class="row-note">' + esc(rs.note) + '</span>' : '') +
      (detail ? '<span class="row-d">' + detail + '</span>' : '') + '</span>' +
      (right ? '<span class="row-v">' + right + '</span>' : '') +
      '</button>' +
      (url ? '<a class="row-prog" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="Open his program page">&#8599;</a>' : '') +
    '</div>';
  }

  /* ---------- today ---------- */

  VIEWS.today = function () {
    var clients = W.list('clients');
    var due = W.dueClients();
    var owed = W.totalOwed();
    var sessions = W.list('sessions').sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }).slice(0, 6);
    var upcoming = clients.filter(function (c) { return clean(c.nextAt) !== ''; })
      .sort(function (a, b) { return String(a.nextAt).localeCompare(String(b.nextAt)); }).slice(0, 4);

    renderTabs('today');
    var html = '';

    html += '<div class="stats">' +
      W.statBox(String(clients.length), 'clients') +
      W.statBox(String(due.length), 'due', due.length > 0) +
      W.statBox('Free', 'not charging yet') +
    '</div>';

    html += '<div class="acts">' +
      '<button class="btn btn-solid" type="button" data-go="new">New client <span class="ar" dir="rtl" lang="ar">عميل جديد</span></button>' +
      '<button class="btn" type="button" data-go="clients">All clients <span class="ar" dir="rtl" lang="ar">كل العملاء</span></button>' +
      '<button class="btn" type="button" data-go="money">Money <span class="ar" dir="rtl" lang="ar">الفلوس</span></button>' +
    '</div>';

    // Who trains today and who has already told him. The day comes from the
    // client's own training days, so a rest day shows nothing to chase. Nothing
    // reported sorts first: those are the ones worth a nudge.
    var now = W.cairoParts(0);
    var training = clients.filter(function (c) { return W.trainDaysOf(c).indexOf(now.dow) >= 0; })
      .map(function (c) { return { c: c, rs: W.runState(c) }; })
      .sort(function (a, b) {
        var rank = { red: 0, grey: 1, blue: 2 };
        return (rank[a.rs.key] - rank[b.rs.key]) || String(a.c.name || '').localeCompare(String(b.c.name || ''));
      });
    var reported = training.filter(function (x) { return x.rs.key === 'blue'; }).length;

    html += '<section class="sec half">' + secHead("Today's training", 'تمرين النهاردة', null,
      training.length ? (reported + ' of ' + training.length + ' reported') : '');
    if (!training.length) {
      html += '<p class="p">Nobody trains today.' +
        '<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">محدش بيتمرن النهاردة.</span></p>';
    } else {
      html += training.map(function (x) {
        var last = W.lastCheckin(x.c.id);
        var d = last ? W.daysSince(last.date) : null;
        var detail = last ? ('Check-in: ' + esc(fmt(last.date)) + (d !== null ? ' · ' + d + ' days ago' : '')) : 'Check-in: none recorded yet';
        return clientRow(x.c, '', detail);
      }).join('');
    }
    html += '</section>';

    html += '<section class="sec half">' + secHead('Due a check-in', 'مستنيين متابعة');
    if (!due.length) {
      html += '<p class="p">Nobody is overdue. Everyone has a check-in in the last week.' +
        '<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">مفيش حد متأخر. كل العملاء عندهم متابعة في آخر أسبوع.</span></p>';
    } else {
      html += due.map(function (c) {
        var last = W.lastCheckin(c.id);
        var d = last ? W.daysSince(last.date) : null;
        var detail = last ? ('Check-in: ' + esc(fmt(last.date)) + (d !== null ? ' · ' + d + ' days ago' : '')) : 'Check-in: none recorded yet';
        return clientRow(c, '<small>' + (d !== null ? d + 'd' : '—') + '</small>', detail);
      }).join('');
    }
    html += '</section>';

    if (owed > 0) {
      var late = clients.filter(function (c) { return W.owedBy(c) > 0; });
      html += '<section class="sec half">' + secHead('Money owed', 'فلوس مستحقة', '<button class="btn btn-sm" type="button" data-go="money">Open</button>');
      html += late.map(function (c) {
        var d = W.daysSince(c.due);
        return clientRow(c, '<span class="v-late">' + esc(egp(W.owedBy(c))) + '</span>',
          'Due ' + esc(fmt(c.due)) + (d !== null && d > 0 ? ' · ' + d + ' days late' : ''));
      }).join('');
      html += '</section>';
    }

    if (upcoming.length) {
      html += '<section class="sec half">' + secHead('Next sessions', 'الجلسات الجاية');
      html += upcoming.map(function (c) {
        return clientRow(c, '<small>' + esc(String(c.nextAt).slice(11, 16) || '') + '</small>', esc(fmt(String(c.nextAt).slice(0, 10))));
      }).join('');
      html += '</section>';
    }

    html += '<section class="sec half">' + secHead('Latest work', 'آخر الشغل');
    if (!sessions.length) {
      html += '<p class="p">Nothing logged yet.<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">لسه مفيش شغل متسجل.</span></p>';
    } else {
      html += sessions.map(function (s) {
        var c = W.clientById(s.clientId);
        return '<button class="row" type="button" data-go="c/' + esc(s.clientId) + '">' +
          '<span class="row-body"><span class="row-t">' + esc(clean(s.title) || 'Session') + '</span>' +
          '<span class="row-d">' + esc(c ? c.name : '') + ' · ' + esc(clean(s.kind)) + ' · ' + esc(fmt(s.date)) + '</span></span></button>';
      }).join('');
    }
    html += '</section>';

    app.innerHTML = html;
  };

  /* ---------- clients ---------- */

  VIEWS.clients = function (r) {
    var query = (r && r[1]) ? decodeURIComponent(r[1]) : '';
    var q = String(query || '').toLowerCase();
    var clients = W.list('clients').slice().sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); });
    var shown = q ? clients.filter(function (c) {
      var hay = [c.name, c.goal, c.phone, c.notes, c.injuries, c.foodLikes, c.foodDislikes].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    }) : clients;

    renderTabs('clients');
    var html = '<input class="search" id="q" type="search" placeholder="Search clients · دوّر على عميل" value="' + esc(query || '') + '" autocomplete="off">' +
      '<div class="acts"><button class="btn btn-solid" type="button" data-go="new">New client <span class="ar" dir="rtl" lang="ar">عميل جديد</span></button></div>' +
      '<section class="sec">' + secHead('The book', 'دفتر العملاء', null, clients.length + ' clients');

    if (!shown.length) {
      html += '<p class="p">' + (q ? 'Nothing matches that search.' : 'No clients yet. Add the first one.') + '</p>';
    } else {
      html += shown.map(function (c) {
        var last = W.lastCheckin(c.id);
        var detail = last ? ('Check-in: ' + esc(fmt(last.date)) + ' · ' + W.daysSince(last.date) + ' days ago') : 'Check-in: none recorded yet';
        var right = W.owedBy(c) > 0 ? '<span class="v-late">' + esc(egp(W.owedBy(c))) + '</span>' : '';
        return clientRow(c, right, detail);
      }).join('');
    }
    html += '</section>';
    app.innerHTML = html;

    var box = document.getElementById('q');
    box.addEventListener('input', function () {
      var v = box.value;
      clearTimeout(box._t);
      box._t = setTimeout(function () {
        var pos = box.selectionStart;
        location.hash = '#/clients' + (v ? '/' + encodeURIComponent(v) : '');
        var again = document.getElementById('q');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
      }, 260);
    });
  };

  /* ---------- one client ---------- */

  VIEWS.client = function (r) {
    var id = r[1];
    var c = W.clientById(id);
    if (!c) { app.innerHTML = '<p class="err">That client is not in your book.</p>'; return; }

    var checkins = W.checkinsOf(id);
    var sessions = W.sessionsOf(id);
    var payments = W.paymentsOf(id);
    var programs = W.programsOf(id);
    var series = W.weightSeries(id);
    var last = checkins.length ? checkins[0] : null;
    var paid = W.paidBy(id);
    var owed = W.owedBy(c);

    renderTabs('clients');
    var html = '<button class="btn btn-sm" type="button" data-go="clients" style="margin-top:22px">All clients</button>' +
      '<h1 class="app-h1" style="margin-top:18px">' + esc(clean(c.name) || 'Client') + '</h1>' +
      '<p class="app-h1-ar ar" dir="rtl" lang="ar">' + esc(clean(c.goal) || 'عميل') + '</p>';

    html += '<div class="acts">' +
      '<button class="btn btn-solid" type="button" data-form="checkin">Check-in <span class="ar" dir="rtl" lang="ar">متابعة</span></button>' +
      '<button class="btn" type="button" data-form="session">Session <span class="ar" dir="rtl" lang="ar">جلسة</span></button>' +
      '<button class="btn" type="button" data-form="program">Program link <span class="ar" dir="rtl" lang="ar">لينك برنامج</span></button>' +
      '<button class="btn" type="button" data-go="c/' + esc(id) + '/report">Report <span class="ar" dir="rtl" lang="ar">تقرير</span></button>' +
      '<button class="btn" type="button" data-form="edit">Edit <span class="ar" dir="rtl" lang="ar">تعديل</span></button>' +
    '</div>';

    html += '<section class="sec half">' + secHead('The intake', 'بيانات العميل') +
      '<div class="panel">' + W.kv([
        ['Goal <span class="ar" dir="rtl" lang="ar">الهدف</span>', esc(clean(c.goal))],
        ['Phone <span class="ar" dir="rtl" lang="ar">الموبايل</span>', clean(c.phone) ? '<a href="tel:' + esc(c.phone) + '">' + esc(c.phone) + '</a>' : ''],
        ['Height <span class="ar" dir="rtl" lang="ar">الطول</span>', clean(c.height) ? esc(c.height) + ' cm' : ''],
        ['Weight now <span class="ar" dir="rtl" lang="ar">الوزن دلوقتي</span>', last && clean(last.weight) ? esc(last.weight) + ' kg' : (clean(c.startWeight) ? esc(c.startWeight) + ' kg' : '')],
        ['Training days <span class="ar" dir="rtl" lang="ar">أيام التمرين</span>', esc(clean(c.days))],
        ['Injuries <span class="ar" dir="rtl" lang="ar">إصابات</span>', esc(clean(c.injuries))],
        ['Food he likes <span class="ar" dir="rtl" lang="ar">أكل بيحبه</span>', esc(clean(c.foodLikes))],
        ['Food he avoids <span class="ar" dir="rtl" lang="ar">أكل بيبعده</span>', esc(clean(c.foodDislikes))],
        ['Work hours <span class="ar" dir="rtl" lang="ar">مواعيد الشغل</span>', esc(clean(c.workHours))],
        ['Started <span class="ar" dir="rtl" lang="ar">بدأ</span>', esc(fmt(c.started))],
        ['Next session <span class="ar" dir="rtl" lang="ar">الجلسة الجاية</span>', clean(c.nextAt) ? esc(String(c.nextAt).replace('T', ' · ')) : '']
      ]) + (clean(c.notes) ? '<p class="p">' + esc(c.notes) + '</p>' : '') + '</div></section>';

    html += '<section class="sec half">' + secHead('Programs', 'البرامج', '<button class="btn btn-sm" type="button" data-form="program">Add</button>');
    if (!programs.length) {
      html += '<p class="p">No program link on his card yet. Paste the link you sent him and it stays here.' +
        '<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">مفيش لينك برنامج على كارت العميل. حط اللينك اللي بعتّهوله وهيفضل هنا.</span></p>';
    } else {
      html += programs.map(function (p) {
        return '<div class="row">' +
          '<span class="row-body"><span class="row-t">' + esc(clean(p.title) || 'Program') + '</span>' +
          '<span class="row-d">' + esc(clean(p.weeks) ? p.weeks + ' weeks' : '') + (clean(p.start) ? ' · from ' + esc(fmt(p.start)) : '') + '</span></span>' +
          '<span class="row-v">' + (clean(p.url) ? '<a class="btn btn-sm" href="' + esc(p.url) + '" target="_blank" rel="noopener">Open</a>' : '') + '</span>' +
        '</div>';
      }).join('');
    }
    html += '</section>';

    html += '<section class="sec half">' + secHead('Weight', 'الوزن', '<button class="btn btn-sm" type="button" data-form="checkin">Add</button>');
    if (series.length >= 2) html += W.chart(series);
    else html += '<p class="p">Two check-ins with a weight and the line appears here.' +
      '<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">متابعتين فيهم الوزن والخط هيظهر هنا.</span></p>';
    if (checkins.length) {
      html += checkins.slice(0, 8).map(function (k) {
        return '<div class="row">' +
          '<span class="row-body"><span class="row-t">' + esc(fmt(k.date)) + (clean(k.weight) ? ' · ' + esc(k.weight) + ' kg' : '') + '</span>' +
          (clean(k.notes) ? '<span class="row-d">' + esc(k.notes) + '</span>' : '') +
          (clean(k.photo) ? '<span class="row-d"><a href="' + esc(k.photo) + '" target="_blank" rel="noopener">Photo</a></span>' : '') +
          '</span>' +
          '<span class="row-v">' + (clean(k.answered) === 'no' ? '<span class="v-late">no answer</span>' : '') + '</span>' +
        '</div>';
      }).join('');
    }
    html += '</section>';

    html += '<section class="sec half">' + secHead('Session log', 'سجل الشغل', '<button class="btn btn-sm" type="button" data-form="session">Add</button>');
    if (!sessions.length) {
      html += '<p class="p">Nothing logged yet.<span class="ar" dir="rtl" lang="ar" style="display:block;margin-top:4px">لسه مفيش شغل متسجل.</span></p>';
    } else {
      html += sessions.map(function (s) {
        return '<div class="row">' +
          '<span class="row-body"><span class="row-t">' + esc(clean(s.title) || 'Session') + '</span>' +
          '<span class="row-d">' + esc(fmt(s.date)) + (clean(s.kind) ? ' · ' + esc(s.kind) : '') + (clean(s.detail) ? ' · ' + esc(s.detail) : '') + '</span></span>' +
        '</div>';
      }).join('');
    }
    html += '</section>';

    var pageRuns = W.runsOf(id).filter(function (r) { return r.kind !== 'open' && r.date; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 4);
    if (pageRuns.length) {
      html += '<section class="sec half">' + secHead('Sessions from his page', 'سيشنات من صفحته');
      html += pageRuns.map(function (r) {
        var bits = [];
        if (r.week) bits.push('week ' + r.week + (r.day ? ' ' + r.day : ''));
        if (clean(r.summary)) bits.push(r.summary);
        return '<div class="row"><span class="row-body"><span class="row-t">' + esc(fmt(r.date)) + '</span>' +
          '<span class="row-d">' + esc(bits.join(' · ')) + '</span></span></div>';
      }).join('');
      html += '</section>';
    }

    html += '<section class="sec">' + secHead('Money', 'الفلوس');
    html += '<p class="p">Not charging yet. Nothing is owed on this client.</p>' +
      '<p class="p ar" dir="rtl" lang="ar">لسه مش بتاخد فلوس. مفيش أي مبلغ مستحق على العميل ده.</p>';
    if (payments.length) {
      html += payments.map(function (p) {
        return '<div class="row"><span class="row-body"><span class="row-t">' + esc(egp(p.amount)) + '</span>' +
          '<span class="row-d">' + esc(fmt(p.date)) + (clean(p.note) ? ' · ' + esc(p.note) : '') + '</span></span></div>';
      }).join('');
    }
    html += '</section>';

    app.innerHTML = html;
    wireForms(c);
  };

  /* ---------- money ---------- */

  VIEWS.money = function () {
    renderTabs('money');
    var clients = W.list('clients');
    var html = '<section class="sec">' + secHead('Money', 'الفلوس') +
      '<div class="panel">' +
      '<p class="p">Not charging yet. You are working free until you have the client records and you have learned from them first, so nothing here is owed and nothing is paid.</p>' +
      '<p class="p ar" dir="rtl" lang="ar">لسه مش بتاخد فلوس. إنت شغال فري لحد ما تجمع داتا العملاء وتتعلم منهم الأول، فمفيش حاجة مستحقة ومفيش حاجة مدفوعة.</p>' +
      '</div>' +
      '<p class="quiet">' + clients.length + ' clients · none charged</p>' +
    '</section>';
    app.innerHTML = html;
  };

  window.__cwViews = { h1: h1, secHead: secHead, clientRow: clientRow };
  function wireForms() {}
  W.wireForms = wireForms;
})();
