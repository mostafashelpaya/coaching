(function () {
    var BASE = 'https://wa.me/201004079223?text=';
    var placeAr = { Gym: 'جيم', Home: 'البيت', Outdoors: 'برة' };

    var height = document.getElementById('f-height');
    var weight = document.getElementById('f-weight');
    var name = document.getElementById('f-name');
    var days = document.getElementById('f-days');
    var place = document.getElementById('f-place');
    var food = document.getElementById('f-food');
    var injuryNote = document.getElementById('f-injury-note');
    var send = document.getElementById('send');
    var note = document.getElementById('form-note');
    var state = { goal: '', injuries: '' };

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

    function missing() {
        var gaps = [];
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
        if (state.goal) { n++; }
        if (height.value) { n++; }
        if (weight.value) { n++; }
        if (days.value) { n++; }
        if (place.value) { n++; }
        if (state.injuries) { n++; }
        return n;
    }

    function message() {
        var lines = ['السلام عليكم كوتش مصطفى، عايز أبدأ معاك.'];
        if (name.value.trim()) { lines.push('الاسم: ' + name.value.trim()); }
        lines.push('الهدف: ' + state.goal);
        lines.push('الطول: ' + height.value + ' سم');
        lines.push('الوزن: ' + weight.value + ' كجم');
        lines.push('أيام التمرين في الأسبوع: ' + days.value);
        lines.push('بتمرن في: ' + (placeAr[place.value] || place.value));
        if (state.injuries === 'Yes') {
            lines.push('إصابات أو وجع: أيوه' + (injuryNote.value.trim() ? ' - ' + injuryNote.value.trim() : ''));
        } else {
            lines.push('إصابات أو وجع: لا');
        }
        if (food.value.trim()) { lines.push('أكل مش باكله: ' + food.value.trim()); }
        return lines.join('\n');
    }

    function carried() {
        var p = new URLSearchParams();
        if (name.value.trim()) { p.set('name', name.value.trim()); }
        p.set('goal', state.goal);
        p.set('height', height.value);
        p.set('weight', weight.value);
        p.set('days', days.value);
        p.set('place', place.value);
        p.set('injuries', state.injuries);
        if (injuryNote.value.trim()) { p.set('note', injuryNote.value.trim()); }
        if (food.value.trim()) { p.set('food', food.value.trim()); }
        return p.toString();
    }

    function refresh() {
        var gaps = missing();
        note.classList.toggle('warn', gaps.length > 0 && answered() > 0);
        if (gaps.length) {
            send.setAttribute('aria-disabled', 'true');
            send.style.opacity = '0.55';
            note.textContent = answered() === 0
                ? 'Answer what you can. The button continues to the registration page.'
                : (gaps.length === 1 ? 'Still needed: ' + gaps[0] + '.' : 'Still needed: ' + gaps.join(', ') + '.');
        } else {
            send.removeAttribute('aria-disabled');
            send.style.opacity = '1';
            note.textContent = 'Ready. This continues to the registration page.';
        }
        send.setAttribute('href', gaps.length ? '#' : 'register.html#' + carried());
    }

    [height, weight, days, place, name, food, injuryNote].forEach(function (el) {
        el.addEventListener('input', refresh);
        el.addEventListener('change', refresh);
    });

    send.addEventListener('click', function (event) {
        if (send.getAttribute('aria-disabled') === 'true') { event.preventDefault(); }
    });

    refresh();
})();

if (location.hash === '#shot') { document.body.classList.add('shot'); }
