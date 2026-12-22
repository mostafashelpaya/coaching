(function () {
    var EP = 'https://script.google.com/macros/s/AKfycbwGrE68OCtVH4y_fxwP_O2dC_PhKBIeTlWA1W6WgLYWWPOBCb6aixoKlKwhWRHygHCi/exec';
    var WA = 'https://wa.me/201004079223?text=';

    var KEYS = ['timestamp', 'name', 'phone', 'age', 'city', 'gender', 'goal', 'skill_target', 'timeline',
        'trains_at', 'equipment', 'days_per_week', 'training_days', 'session_length', 'time_of_day',
        'experience', 'pullups', 'pushups', 'dips', 'gym_numbers', 'skills', 'injuries', 'injury_detail',
        'medical', 'sleep', 'wants_nutrition', 'notes', 'package'];

    var LABELS = {
        name: 'Name', phone: 'WhatsApp', age: 'Age', city: 'City or area', gender: 'Gender',
        goal: 'Goal', skill_target: 'Skill', timeline: 'Timeline', trains_at: 'Where you train',
        equipment: 'Equipment', days_per_week: 'Days a week', training_days: 'Which days',
        session_length: 'Session length', time_of_day: 'Time of day', experience: 'Experience',
        pullups: 'Max pull-ups', pushups: 'Max push-ups', dips: 'Max dips', gym_numbers: 'Gym numbers',
        skills: 'Skills you have', injuries: 'Injury or pain', injury_detail: 'Where and what',
        medical: 'Medical', sleep: 'Sleep', wants_nutrition: 'Nutrition plan', notes: 'Notes', package: 'Package'
    };

    var form = document.getElementById('reg-form');
    var done = document.getElementById('done');
    var wa = document.getElementById('wa');
    var submit = document.getElementById('submit');
    var note = document.getElementById('form-note');
    var review = document.getElementById('review');
    var nameEl = document.getElementById('f-name');
    var phoneEl = document.getElementById('f-phone');

    var state = {};
    KEYS.forEach(function (k) { state[k] = ''; });
    var sent = false;

    // Answers carried over from the page
    (function prefill() {
        if (!location.hash || location.hash.length < 2) { return; }
        var p;
        try { p = new URLSearchParams(location.hash.slice(1)); } catch (e) { return; }
        KEYS.forEach(function (k) {
            var v = p.get(k);
            if (v) { state[k] = v; }
        });
        if (state.name) { nameEl.value = state.name; }
        if (state.phone) { phoneEl.value = state.phone; }
    })();

    function render() {
        var rows = [];
        KEYS.forEach(function (k) {
            if (k === 'timestamp' || k === 'name' || k === 'phone') { return; }
            var v = (state[k] || '').trim();
            if (!v) { return; }
            rows.push('<div class="review-row"><span class="review-k">' + LABELS[k] + '</span><span class="review-v">' + escapeHtml(v) + '</span></div>');
        });
        review.innerHTML = rows.length
            ? rows.join('')
            : '<p class="review-empty">You came here without answers. Fill the intake on the main page first.</p>';
    }

    function escapeHtml(s) {
        return s.replace(/[&<>"]/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
        });
    }

    function digits(v) { return (v || '').replace(/[^0-9]/g, ''); }

    function missing() {
        var gaps = [];
        if (!nameEl.value.trim()) { gaps.push('your name'); }
        if (digits(phoneEl.value).length < 8) { gaps.push('your WhatsApp number'); }
        if (!state.goal) { gaps.push('your goal'); }
        if (!state.age) { gaps.push('your age'); }
        if (!state.trains_at) { gaps.push('where you train'); }
        if (!state.days_per_week) { gaps.push('days a week'); }
        if (!state.experience) { gaps.push('your experience'); }
        if (!state.injuries) { gaps.push('injuries'); }
        return gaps;
    }

    function waMessage() {
        var lines = ['السلام عليكم كوتش مصطفى، عايز أبدأ معاك.'];
        ['name', 'age', 'city', 'goal', 'skill_target', 'trains_at', 'days_per_week', 'experience', 'injuries', 'injury_detail', 'notes'].forEach(function (k) {
            var v = (k === 'name' ? nameEl.value : state[k] || '').trim();
            if (v) { lines.push(LABELS[k] + ': ' + v); }
        });
        var ph = phoneEl.value.trim();
        if (ph) { lines.push('WhatsApp: ' + ph); }
        return lines.join('\n');
    }

    function refresh() {
        if (sent) { return; }
        var gaps = missing();
        note.classList.toggle('warn', gaps.length > 0);
        if (gaps.length) {
            submit.setAttribute('aria-disabled', 'true');
            note.textContent = gaps.length === 1 ? 'Still needed: ' + gaps[0] + '.' : 'Still needed: ' + gaps.join(', ') + '.';
        } else {
            submit.removeAttribute('aria-disabled');
            note.textContent = 'Ready. This sends your answers to Coach Mostafa.';
        }
    }

    [nameEl, phoneEl].forEach(function (el) {
        el.addEventListener('input', refresh);
        el.addEventListener('change', refresh);
    });

    function payload() {
        var out = {};
        KEYS.forEach(function (k) {
            if (k === 'timestamp') { out[k] = new Date().toISOString(); return; }
            if (k === 'name') { out[k] = nameEl.value.trim(); return; }
            if (k === 'phone') { out[k] = phoneEl.value.trim(); return; }
            out[k] = (state[k] || '').trim();
        });
        return out;
    }

    function succeed() {
        sent = true;
        wa.setAttribute('href', WA + encodeURIComponent(waMessage()));
        form.hidden = true;
        form.style.display = 'none';
        done.hidden = false;
        done.scrollIntoView({ block: 'center' });
    }

    function fail() {
        submit.removeAttribute('aria-disabled');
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

        submit.setAttribute('aria-disabled', 'true');
        note.classList.remove('warn');
        note.textContent = 'Sending…';

        var body = JSON.stringify(payload());
        var settled = false;

        function good() {
            if (settled) { return; }
            settled = true;
            succeed();
        }
        function bad() {
            if (settled) { return; }
            settled = true;
            fail();
        }

        try {
            fetch(EP, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: body
            }).then(good).catch(function () { bad(); });
        } catch (e) {
            try {
                var xhr = new XMLHttpRequest();
                xhr.open('POST', EP, true);
                xhr.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
                xhr.onload = good;
                xhr.onerror = bad;
                xhr.send(body);
            } catch (e2) {
                bad();
            }
        }

        setTimeout(function () {
            if (!settled) { bad(); }
        }, 20000);
    });

    render();
    refresh();
})();
