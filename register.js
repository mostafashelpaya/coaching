(function () {
    var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
    var WA = 'https://wa.me/201004079223?text=';
    var placeAr = { Gym: 'جيم', Home: 'البيت', Outdoors: 'برة' };

    var form = document.getElementById('reg-form');
    var done = document.getElementById('done');
    var wa = document.getElementById('wa');
    var submit = document.getElementById('submit');
    var note = document.getElementById('form-note');

    var height = document.getElementById('f-height');
    var weight = document.getElementById('f-weight');
    var name = document.getElementById('f-name');
    var phone = document.getElementById('f-phone');
    var days = document.getElementById('f-days');
    var place = document.getElementById('f-place');
    var food = document.getElementById('f-food');
    var email = document.getElementById('f-email');
    var injuryNote = document.getElementById('f-injury-note');

    var state = { goal: '', injuries: '' };
    var sent = false;

    for (var h = 140; h <= 210; h++) {
        var o = document.createElement('option');
        o.value = String(h);
        o.textContent = h + ' cm';
        height.appendChild(o);
    }
    for (var w = 40; w <= 160; w++) {
        var o2 = document.createElement('option');
        o2.value = String(w);
        o2.textContent = w + ' kg';
        weight.appendChild(o2);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.pills'), function (group) {
        var key = group.getAttribute('data-group');
        Array.prototype.forEach.call(group.querySelectorAll('.pill'), function (pill) {
            pill.setAttribute('aria-pressed', 'false');
            pill.addEventListener('click', function () {
                Array.prototype.forEach.call(group.querySelectorAll('.pill'), function (other) {
                    other.setAttribute('aria-pressed', 'false');
                });
                pill.setAttribute('aria-pressed', 'true');
                state[key] = pill.getAttribute('data-value');
                if (key === 'injuries') {
                    injuryNote.hidden = state.injuries !== 'Yes';
                    if (injuryNote.hidden) { injuryNote.value = ''; }
                }
                refresh();
            });
        });
    });

    // Answers carried over from the page
    (function prefill() {
        if (!location.hash || location.hash.length < 2) { return; }
        var p;
        try { p = new URLSearchParams(location.hash.slice(1)); } catch (e) { return; }
        if (p.get('name')) { name.value = p.get('name'); }
        if (p.get('goal')) {
            var g = p.get('goal');
            state.goal = g;
            Array.prototype.forEach.call(document.querySelectorAll('.pill[data-value="' + g + '"]'), function (b) {
                b.setAttribute('aria-pressed', 'true');
            });
        }
        if (p.get('height')) { height.value = p.get('height'); }
        if (p.get('weight')) { weight.value = p.get('weight'); }
        if (p.get('days')) { days.value = p.get('days'); }
        if (p.get('place')) { place.value = p.get('place'); }
        if (p.get('injuries')) {
            state.injuries = p.get('injuries');
            Array.prototype.forEach.call(document.querySelectorAll('.pill[data-value="' + p.get('injuries') + '"]'), function (b) {
                b.setAttribute('aria-pressed', 'true');
            });
            if (state.injuries === 'Yes') { injuryNote.hidden = false; }
        }
        if (p.get('note')) { injuryNote.value = p.get('note'); }
        if (p.get('food')) { food.value = p.get('food'); }
    })();

    function digits(v) { return (v || '').replace(/[^0-9]/g, ''); }

    function missing() {
        var gaps = [];
        if (!name.value.trim()) { gaps.push('your name'); }
        if (digits(phone.value).length < 8) { gaps.push('your WhatsApp number'); }
        if (!state.goal) { gaps.push('your goal'); }
        if (!height.value) { gaps.push('your height'); }
        if (!weight.value) { gaps.push('your weight'); }
        if (!days.value) { gaps.push('training days'); }
        if (!place.value) { gaps.push('where you train'); }
        if (!state.injuries) { gaps.push('injuries'); }
        return gaps;
    }

    function answered() {
        var n = 0;
        if (name.value.trim()) { n++; }
        if (digits(phone.value).length >= 8) { n++; }
        if (state.goal) { n++; }
        if (height.value) { n++; }
        if (weight.value) { n++; }
        if (days.value) { n++; }
        if (place.value) { n++; }
        if (state.injuries) { n++; }
        return n;
    }

    function waMessage() {
        var lines = ['السلام عليكم كوتش مصطفى، عايز أبدأ معاك.'];
        if (name.value.trim()) { lines.push('الاسم: ' + name.value.trim()); }
        if (state.goal) { lines.push('الهدف: ' + state.goal); }
        if (height.value) { lines.push('الطول: ' + height.value + ' سم'); }
        if (weight.value) { lines.push('الوزن: ' + weight.value + ' كجم'); }
        if (days.value) { lines.push('أيام التمرين في الأسبوع: ' + days.value); }
        if (place.value) { lines.push('بتمرن في: ' + (placeAr[place.value] || place.value)); }
        if (state.injuries === 'Yes') {
            lines.push('إصابات أو وجع: أيوه' + (injuryNote.value.trim() ? ' - ' + injuryNote.value.trim() : ''));
        } else if (state.injuries === 'No') {
            lines.push('إصابات أو وجع: لا');
        }
        if (food.value.trim()) { lines.push('أكل مش باكله: ' + food.value.trim()); }
        return lines.join('\n');
    }

    function refresh() {
        if (sent) { return; }
        var gaps = missing();
        note.classList.toggle('warn', gaps.length > 0 && answered() > 0);
        if (gaps.length) {
            submit.setAttribute('aria-disabled', 'true');
            submit.style.opacity = '0.55';
            note.textContent = answered() === 0
                ? 'Answer all of them, then send. It takes a minute.'
                : (gaps.length === 1 ? 'Still needed: ' + gaps[0] + '.' : 'Still needed: ' + gaps.join(', ') + '.');
        } else {
            submit.removeAttribute('aria-disabled');
            submit.style.opacity = '1';
            note.textContent = 'Ready. This sends your answers to Coach Mostafa.';
        }
    }

    [height, weight, days, place, name, phone, food, email, injuryNote].forEach(function (el) {
        el.addEventListener('input', refresh);
        el.addEventListener('change', refresh);
    });

    function ref() {
        return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }

    function check(id) {
        return new Promise(function (resolve) {
            var cb = 'cb_' + id.replace(/[^a-zA-Z0-9_]/g, '');
            var s = document.createElement('script');
            var settled = false;
            window[cb] = function (data) {
                settled = true;
                try { delete window[cb]; } catch (e) { window[cb] = undefined; }
                if (s.parentNode) { s.parentNode.removeChild(s); }
                resolve(!!(data && data.ok));
            };
            s.onerror = function () {
                if (!settled) { resolve(false); }
            };
            s.src = EP + '?check=' + encodeURIComponent(id) + '&callback=' + cb + '&t=' + Date.now();
            document.head.appendChild(s);
            setTimeout(function () {
                if (!settled) {
                    settled = true;
                    if (s.parentNode) { s.parentNode.removeChild(s); }
                    resolve(false);
                }
            }, 8000);
        });
    }

    function payload(id) {
        return {
            name: name.value.trim(),
            phone: phone.value.trim(),
            goal: state.goal,
            height: height.value,
            weight: weight.value,
            days: days.value,
            place: place.value,
            injury: state.injuries,
            injuryNote: injuryNote.value.trim(),
            food: food.value.trim(),
            email: email.value.trim(),
            ref: id
        };
    }

    function succeed() {
        sent = true;
        wa.setAttribute('href', WA + encodeURIComponent(waMessage()));
        form.hidden = true;
        done.hidden = false;
        done.scrollIntoView({ block: 'center' });
    }

    function fail() {
        submit.removeAttribute('aria-disabled');
        submit.style.opacity = '1';
        note.classList.add('warn');
        note.innerHTML = 'That did not go through. ';
        var a = document.createElement('a');
        a.href = WA + encodeURIComponent(waMessage());
        a.textContent = 'Send the same answers on WhatsApp instead';
        note.appendChild(a);
        note.appendChild(document.createTextNode('.'));
    }

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        if (sent) { return; }
        if (missing().length) { refresh(); return; }

        var id = ref();
        submit.setAttribute('aria-disabled', 'true');
        submit.style.opacity = '0.55';
        note.classList.remove('warn');
        note.textContent = 'Sending…';

        var body = JSON.stringify(payload(id));

        try {
            fetch(EP, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: body
            }).catch(function () {});
        } catch (e) {
            try {
                var xhr = new XMLHttpRequest();
                xhr.open('POST', EP, true);
                xhr.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
                xhr.send(body);
            } catch (e2) {}
        }

        var tries = 0;
        (function poll() {
            tries++;
            check(id).then(function (ok) {
                if (ok) { succeed(); return; }
                if (tries < 6) { setTimeout(poll, 1500); return; }
                fail();
            });
        })();
    });

    refresh();
})();
