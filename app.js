(function () {
    var form = document.getElementById('intake-form');
    if (!form) { return; }
    var send = document.getElementById('send');
    var note = document.getElementById('form-note');

    var KEYS = ['timestamp', 'name', 'phone', 'age', 'city', 'gender', 'goal', 'skill_target', 'timeline',
        'trains_at', 'equipment', 'days_per_week', 'training_days', 'session_length', 'time_of_day',
        'experience', 'pullups', 'pushups', 'dips', 'gym_numbers', 'skills', 'injuries', 'injury_detail',
        'medical', 'sleep', 'wants_nutrition', 'notes', 'package'];

    var REQUIRED = {
        name: 'your name', phone: 'your WhatsApp number', age: 'your age', goal: 'your goal',
        trains_at: 'where you train', days_per_week: 'days a week', experience: 'your experience',
        injuries: 'injuries'
    };

    var state = {};
    KEYS.forEach(function (k) { state[k] = ''; });

    function group(key) { return form.querySelector('.pills[data-key="' + key + '"]'); }
    function fieldOf(key) {
        var el = form.querySelector('[data-key="' + key + '"]');
        return el ? el.closest('.field') : null;
    }

    function sync(key) {
        var el = form.querySelector('input[data-key="' + key + '"]');
        if (el) { state[key] = el.value.trim(); }
    }

    // Tap-only choice questions
    Array.prototype.forEach.call(form.querySelectorAll('.pills[data-key]'), function (pills) {
        var key = pills.getAttribute('data-key');
        var multi = pills.getAttribute('data-multi') === '1';
        Array.prototype.forEach.call(pills.querySelectorAll('.pill'), function (pill) {
            pill.setAttribute('aria-pressed', 'false');
            pill.setAttribute('aria-checked', 'false');
            pill.addEventListener('click', function () {
                if (multi) {
                    var on = pill.getAttribute('aria-pressed') === 'true';
                    pill.setAttribute('aria-pressed', on ? 'false' : 'true');
                    pill.setAttribute('aria-checked', on ? 'false' : 'true');
                } else {
                    Array.prototype.forEach.call(pills.querySelectorAll('.pill'), function (other) {
                        other.setAttribute('aria-pressed', 'false');
                        other.setAttribute('aria-checked', 'false');
                    });
                    pill.setAttribute('aria-pressed', 'true');
                    pill.setAttribute('aria-checked', 'true');
                }
                var values = [];
                Array.prototype.forEach.call(pills.querySelectorAll('.pill[aria-pressed="true"]'), function (on) {
                    values.push(on.getAttribute('data-value'));
                });
                state[key] = values.join(', ');
                if (key === 'goal') { conditional(); }
                if (key === 'injuries') { conditional(); }
                if (key === 'trains_at') { conditional(); }
                refresh();
            });
        });
    });

    // Text and number answers
    Array.prototype.forEach.call(form.querySelectorAll('input[data-key]'), function (el) {
        var key = el.getAttribute('data-key');
        ['input', 'change', 'blur'].forEach(function (evt) {
            el.addEventListener(evt, function () { sync(key); refresh(); });
        });
    });

    function clearBranch(el) {
        var group = el.querySelector('.pills[data-key]');
        if (group) {
            var key = group.getAttribute('data-key');
            state[key] = '';
            Array.prototype.forEach.call(group.querySelectorAll('.pill'), function (p) {
                p.setAttribute('aria-pressed', 'false');
                p.setAttribute('aria-checked', 'false');
            });
        }
        var input = el.querySelector('input[data-key]');
        if (input) {
            input.value = '';
            state[input.getAttribute('data-key')] = '';
        }
    }

    function branch() {
        var t = state.trains_at || '';
        var showGym = t === 'Gym (weights)' || t === 'Both';
        var showCal = t === 'Calisthenics' || t === 'Both';
        Array.prototype.forEach.call(form.querySelectorAll('[data-branch]'), function (el) {
            var want = el.getAttribute('data-branch') === 'gym' ? showGym : showCal;
            if (el.hidden === !want) { return; }
            el.hidden = !want;
            if (!want) { clearBranch(el); }
        });
    }

    function conditional() {
        branch();
        var skill = fieldOf('skill_target');
        if (skill) {
            var want = state.goal === 'Learn a skill';
            skill.hidden = !want;
            if (!want) {
                state.skill_target = '';
                Array.prototype.forEach.call(skill.querySelectorAll('.pill'), function (p) {
                    p.setAttribute('aria-pressed', 'false');
                    p.setAttribute('aria-checked', 'false');
                });
            }
        }
        var injury = fieldOf('injury_detail');
        if (injury) {
            var hurt = state.injuries === 'Yes';
            injury.hidden = !hurt;
            var input = injury.querySelector('input');
            if (!hurt) {
                if (input) { input.value = ''; }
                state.injury_detail = '';
            }
        }
    }

    function gaps() {
        var out = [];
        Object.keys(REQUIRED).forEach(function (k) {
            var v = state[k] || '';
            if (!v.trim()) { out.push(REQUIRED[k]); }
        });
        return out;
    }

    function answered() {
        var n = 0;
        KEYS.forEach(function (k) { if ((state[k] || '').trim()) { n++; } });
        return n;
    }

    function carried() {
        var p = new URLSearchParams();
        KEYS.forEach(function (k) {
            if (k === 'timestamp') { return; }
            var v = (state[k] || '').trim();
            if (v) { p.set(k, v); }
        });
        return p.toString();
    }

    function refresh() {
        var g = gaps();
        var any = answered();
        note.classList.toggle('warn', g.length > 0 && any > 0);
        if (g.length) {
            send.setAttribute('aria-disabled', 'true');
            if (!any) {
                note.textContent = 'The starred questions are needed. Everything else is optional.';
            } else if (g.length === 1) {
                note.textContent = 'Still needed: ' + g[0] + '.';
            } else {
                note.textContent = 'Still needed: ' + g.slice(0, -1).join(', ') + ' and ' + g[g.length - 1] + '.';
            }
        } else {
            send.removeAttribute('aria-disabled');
            note.textContent = 'Ready. This continues to the registration page.';
        }
        send.setAttribute('href', g.length ? '#' : 'register.html#' + carried());
    }

    send.addEventListener('click', function (event) {
        if (send.getAttribute('aria-disabled') === 'true') { event.preventDefault(); }
    });

    form.addEventListener('submit', function (event) { event.preventDefault(); });

    // Package carried from the offer cards
    function selectPill(key, value) {
        var pills = form.querySelector('.pills[data-key="' + key + '"]');
        if (!pills) { return; }
        var want = (value || '').toLowerCase();
        Array.prototype.forEach.call(pills.querySelectorAll('.pill'), function (pill) {
            if ((pill.getAttribute('data-value') || '').toLowerCase() === want) { pill.click(); }
        });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-package]'), function (btn) {
        btn.addEventListener('click', function () { selectPill('package', btn.getAttribute('data-package')); });
    });
    (function () {
        var q = '';
        try { q = new URLSearchParams(location.search).get('package') || ''; } catch (e) {}
        if (!q) {
            try {
                var h = new URLSearchParams(location.hash.slice(1));
                q = h.get('package') || '';
            } catch (e) {}
        }
        if (q) { selectPill('package', q); }
    })();

    conditional();
    refresh();
})();

if (location.hash === '#shot') { document.body.classList.add('shot'); }

/* The floating WhatsApp button steps aside while the intake form is on screen. */
(function () {
    var floatBtn = document.querySelector('.float');
    var intake = document.getElementById('intake');
    if (!floatBtn || !intake || !('IntersectionObserver' in window)) { return; }
    new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            floatBtn.classList.toggle('is-hidden', entry.isIntersecting);
        });
    }, { rootMargin: '-8% 0px -8% 0px' }).observe(intake);
})();

/* Motion: reveal blocks as they arrive, and ease the FAQ open and shut. */
(function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targets = document.querySelectorAll('.reveal');
    document.documentElement.setAttribute('data-anim', 'on');

    if (!('IntersectionObserver' in window)) {
        Array.prototype.forEach.call(targets, function (el) { el.classList.add('in'); });
    } else {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) { return; }
                entry.target.classList.add('in');
                io.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
        Array.prototype.forEach.call(targets, function (el) { io.observe(el); });
    }

    if (reduce) { return; }

    Array.prototype.forEach.call(document.querySelectorAll('.faq details'), function (d) {
        var body = d.querySelector('.faq-a');
        var summary = d.querySelector('summary');
        if (!body || !summary || !body.animate) { return; }
        summary.addEventListener('click', function (event) {
            event.preventDefault();
            if (d.open) {
                var from = body.offsetHeight;
                var closing = body.animate(
                    [{ height: from + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
                    { duration: 170, easing: 'ease-in' }
                );
                closing.onfinish = function () { d.open = false; body.style.height = ''; };
            } else {
                d.open = true;
                var to = body.scrollHeight;
                body.animate(
                    [{ height: '0px', opacity: 0 }, { height: to + 'px', opacity: 1 }],
                    { duration: 220, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }
                );
            }
        });
    });
})();
