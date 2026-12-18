(function () {
  var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
  var TOKEN = 'k7m2xq9v4t8p3r6w';

  var cards = document.getElementById('cards');
  var state = document.getElementById('state');
  var count = document.getElementById('count');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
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

  function fact(label, value, wide) {
    if (!value) return null;
    var f = el('div', 'fact' + (wide ? ' fact-wide' : ''));
    f.appendChild(el('div', 'fact-k', label));
    f.appendChild(el('div', 'fact-v', value));
    return f;
  }

  function card(r) {
    // row order: 0 Timestamp, 1 Name, 2 Phone, 3 Goal, 4 Height, 5 Weight, 6 Days, 7 Trains at, 8 Injuries, 9 Injury note
    var name = clean(r[1]) || 'No name given';
    var phone = clean(r[2]);
    var goal = clean(r[3]);
    var h = clean(r[4]);
    var w = clean(r[5]);
    var days = clean(r[6]);
    var place = clean(r[7]);
    var inj = clean(r[8]);
    var injNote = clean(r[9]);

    var c = el('div', 'card');

    var top = el('div', 'card-top');
    var nm = el('div', 'card-name', name);
    nm.setAttribute('dir', 'auto');
    top.appendChild(nm);
    if (goal) top.appendChild(el('div', 'card-goal', goal));
    else top.appendChild(el('div', 'card-goal none', 'Goal not set'));
    c.appendChild(top);

    var facts = el('div', 'facts');
    var hw = '';
    if (h && w) hw = h + ' cm · ' + w + ' kg';
    else if (h) hw = h + ' cm';
    else if (w) hw = w + ' kg';
    var parts = [fact('Height / weight', hw), fact('Days a week', days), fact('Trains at', place)];
    parts.forEach(function (p) { if (p) facts.appendChild(p); });
    var injText = inj;
    if (injNote) injText = inj ? (inj + ' — ' + injNote) : injNote;
    var injF = fact('Injuries', injText, true);
    if (injF) facts.appendChild(injF);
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
    var list = (rows || []).filter(function (r) {
      return r && (clean(r[1]) || clean(r[2]));
    });
    if (!list.length) {
      count.textContent = '';
      state.className = 'state';
      state.textContent = 'No registrations yet. When someone fills the registration page, they show up here.';
      var ar = el('div', 'ar', 'لسه مفيش تسجيلات. أول ما حد يملا صفحة التسجيل، هيظهر هنا.');
      ar.setAttribute('dir', 'rtl');
      ar.setAttribute('lang', 'ar');
      state.appendChild(ar);
      return;
    }
    state.className = 'state';
    state.textContent = '';
    state.style.display = 'none';
    count.innerHTML = '';
    count.appendChild(document.createTextNode('Showing '));
    count.appendChild(el('b', '', String(list.length)));
    count.appendChild(document.createTextNode(list.length === 1 ? ' registration' : ' registrations'));
    list.forEach(function (r) { cards.appendChild(card(r)); });
  }

  window.cb = function (data) {
    if (!data || data.ok !== true) {
      state.className = 'state err';
      state.textContent = 'Could not load the registrations. Reload the page.';
      return;
    }
    render(data.rows);
  };

  window.cbFail = function () {
    state.className = 'state err';
    state.textContent = 'Could not reach the registrations sheet. Reload the page.';
  };

  var s = document.createElement('script');
  s.src = EP + '?list=1&token=' + encodeURIComponent(TOKEN) + '&callback=cb&_=' + Date.now();
  s.onerror = window.cbFail;
  document.body.appendChild(s);

  setTimeout(function () {
    if (state.textContent === 'Loading…') window.cbFail();
  }, 15000);
})();
