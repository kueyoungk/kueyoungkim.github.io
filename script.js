/* Page behaviour: navigation, lab photo, research path. */
(() => {
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    $('#year').textContent = new Date().getFullYear();

    /* ---------- pause button ---------- */
    const motion = $('#motion');
    const label = () => { const s = Stage.paused ? 'Play motion' : 'Pause motion'; motion.setAttribute('aria-label', s); motion.title = s; motion.classList.toggle('is-paused', Stage.paused); };
    motion.addEventListener('click', () => { Stage.setPaused(!Stage.paused); label(); }); label();

    /* ---------- summary animation: shown and played only from its button ---------- */
    for (const film of $$('.film')) {
        const video = $('video', film), open = $(`[aria-controls="${film.id}"]`);
        const center = (el) => el.scrollIntoView({ block: 'center', behavior: Stage.reduced ? 'instant' : 'smooth' });
        const field = film.closest('.dark-field, .bright-field'), root = document.documentElement.style;
        let seen = false, shown = false, moves = [];
        const sizes = () => ({ film: { height: `${film.offsetHeight}px`, marginTop: film.hidden ? '0px' : getComputedStyle(film).marginTop }, field: { paddingBottom: getComputedStyle(field).paddingBottom } });
        // the band unrolls and rolls up, and the page below moves with it
        const show = async (on) => {
            shown = on; open.textContent = on ? 'Hide summary' : 'Watch summary';
            if (on) video.preload = 'auto'; else video.pause();
            root.overflowAnchor = 'none'; // or the browser scrolls to cancel the movement
            const from = sizes(); // wherever it is now, even halfway
            for (const m of moves) m.cancel();
            film.hidden = !on; const to = sizes();
            if (on) { // everything is at its final size for a moment, so aim the scroll now
                const b = film.getBoundingClientRect(); seen = false;
                if (b.top < bar.offsetHeight || b.bottom > innerHeight) center(film);
            }
            film.hidden = false;
            const how = { duration: Stage.reduced ? 0 : 700, easing: 'cubic-bezier(.45, 0, .15, 1)', fill: 'both' };
            const now = moves = [film.animate([from.film, to.film], how), field.animate([from.field, to.field], how)];
            try { await Promise.all(now.map((m) => m.finished)); } catch { return; } // pressed again before it was done
            film.hidden = !on; for (const m of now) m.cancel();
            moves = []; root.overflowAnchor = '';
            if (on) video.play().catch(() => {}); // its own controls are there if the browser refuses
        };
        open.addEventListener('click', () => show(!shown));
        $('.film-hide', film).addEventListener('click', (e) => { // back to the button that opened it
            show(false); open.focus({ preventScroll: true, focusVisible: !e.detail }); // marked only when closed by keyboard
            if (open.getBoundingClientRect().top < bar.offsetHeight) center(open);
        });
        motion.addEventListener('click', () => { if (Stage.paused) video.pause(); });
        // it waits when the visitor scrolls away or switches to the list
        new IntersectionObserver(([e]) => {
            if (e.isIntersecting) seen = true;
            else if (seen && document.pictureInPictureElement !== video) video.pause();
        }).observe(video);
    }

    /* ---------- publications: interactive figures or a short list ---------- */
    {
        const view = $('#pub-view'), views = { figures: $('#figures'), list: $('#pub-list') };
        for (const paper of $$('article', views.figures)) {
            const li = document.createElement('li'), text = document.createElement('div'), h = document.createElement('h3'), a = $('.links a', paper).cloneNode();
            a.textContent = $('h4', paper).textContent; h.append(a);
            text.append(h, $('.authors', paper).cloneNode(true), $('.venue', paper).cloneNode(true));
            const img = new Image(132, 132); img.src = paper.dataset.mini; img.alt = '';
            li.append(img, text); $('ol', views.list).append(li);
        }
        view.addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b) return;
            for (const o of $$('button', view)) o.setAttribute('aria-pressed', o === b);
            for (const k in views) views[k].hidden = k !== b.dataset.view;
            // the switch sits at the foot of the photo, so bring what it changed into view
            const top = view.parentElement.getBoundingClientRect().top;
            if (top > innerHeight * 0.35) scrollBy({ top: top - bar.offsetHeight - 16 });
        });
    }

    /* ---------- lab photo: the beam opens outward from the sample ---------- */
    const lab = $('#lab'), photo = $('img', lab);
    function lightLab() {
        const b = lab.getBoundingClientRect(), k = Math.max(b.width / 2200, b.height / 1185), X = 0.537, Y = 0.515;
        lab.style.setProperty('--sx', `${(b.width - 2200 * k) * 0.54 + 2200 * k * X}px`);
        lab.style.setProperty('--sy', `${(b.height - 1185 * k) * 0.5 + 1185 * k * Y}px`);
        const p = Stage.reduced ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.75 - b.top) / (innerHeight * 0.85)));
        lab.style.setProperty('--on', (0.06 + p * p * 1.1).toFixed(3));
    }

    /* ---------- research path: drawn like a droplet's track ---------- */
    const track = $('#track'), svg = $('.track-line'), ink = $$('.track-ghost, .track-ink, .track-dots, .track-reveal', svg), reveal = $('.track-reveal', svg), drop = $('.track-drop', svg);
    let len = 0, nodes = [];
    function plot() {
        const b = track.getBoundingClientRect();
        const pts = $$('canvas', track).map((c) => { const r = c.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; });
        const all = [];
        pts.forEach((p, i) => {
            all.push(p); const q = pts[i + 1]; if (!q) return;
            // leave downward, wander across the gap between rows, arrive from above,
            // so the track never runs through the text beside a station
            const dx = q[0] - p[0], dy = q[1] - p[1], s = i % 2 ? 1 : -1, amp = Math.min(20, Math.abs(dx) * 0.05), stacked = Math.abs(dx) < 60;
            const via = stacked ? [[0.3, 0.42, 0.45], [0.7, 0.58, -0.45]] : [[0.05, 0.36, 0], [0.27, 0.48, 1], [0.5, 0.5, -1], [0.73, 0.52, 1], [0.95, 0.64, 0]];
            for (const [fx, fy, a] of via) all.push([p[0] + dx * fx + (stacked ? s * a * 26 : 0), p[1] + dy * fy + (stacked ? 0 : s * a * amp)]);
        });
        let d = `M${all[0]}`;
        for (let i = 0; i < all.length - 1; i++) {
            const a = all[i - 1] || all[i], p = all[i], q = all[i + 1], z = all[i + 2] || q;
            d += `C${p[0] + (q[0] - a[0]) / 6},${p[1] + (q[1] - a[1]) / 6} ${q[0] - (z[0] - p[0]) / 6},${q[1] - (z[1] - p[1]) / 6} ${q}`;
        }
        ink.forEach((p) => p.setAttribute('d', d));
        const g = $('#time'); g.setAttribute('y1', pts[0][1]); g.setAttribute('y2', pts[pts.length - 1][1]);
        const m = $('#track-mask'); for (const [k, v] of [['x', -60], ['y', -60], ['width', b.width + 120], ['height', b.height + 120]]) m.setAttribute(k, v);
        len = reveal.getTotalLength(); reveal.style.strokeDasharray = `${len} ${len}`;
        nodes = []; for (let i = 0; i <= 300; i++) { const p = reveal.getPointAtLength(len * i / 300); nodes.push([p.x, p.y]); }
        runTrack();
    }
    function runTrack() {
        if (!len) return;
        // Advance along the path until the tip reaches the middle of the screen.
        const y = innerHeight * 0.62 - track.getBoundingClientRect().top; let i = 0;
        if (Stage.reduced) i = 300; else while (i < 300 && nodes[i][1] < y) i++;
        if (!Stage.reduced && i > 0 && i < 300) { const a = nodes[i - 1][1], c = nodes[i][1]; i = i - 1 + (y - a) / ((c - a) || 1); }
        const k = Math.min(299, i | 0), f = Math.min(1, i - k), p = [0, 1].map((c) => nodes[k][c] + (nodes[k + 1][c] - nodes[k][c]) * f);
        reveal.style.strokeDashoffset = len * (1 - i / 300);
        drop.setAttribute('transform', `translate(${p})`);
        drop.style.opacity = i > 0 ? 1 : 0;
    }

    /* ---------- navigation state ---------- */
    const bar = $('#bar'), links = $$('nav a', bar), sections = links.map((a) => $(a.hash));
    const light = [$('.about'), $('.bright-field'), $('.pub-list')], red = $('.contact'), dewet = $('#dewet');
    const covers = (el, y) => { const b = el.getBoundingClientRect(); return b.top <= y && b.bottom > y; };
    function nav() {
        const y = 32;
        bar.classList.toggle('solid', !covers($('.hero'), y) && !covers(lab, y));
        bar.classList.toggle('on-light', light.some((e) => covers(e, y)) && !covers(dewet, y));
        bar.classList.toggle('on-red', covers(red, y));
        let now = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.4).pop();
        if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) now = red;
        links.forEach((a, i) => (sections[i] === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }

    let queued = false;
    const update = () => { queued = false; nav(); lightLab(); runTrack(); };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    const ro = new ResizeObserver((es) => { if (es.some((e) => e.target === track)) plot(); update(); }); ro.observe(track); ro.observe(document.body); // plotting is slow: only when the track itself changes
    plot(); update();

    /* ---------- entrances ---------- */
    if (!Stage.reduced) {
        const els = $$('.bio > *, .paper-text > .gist, .track li, .record section, .cv h2, .mail');
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
        els.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('settle'); io.observe(el); } });
    }
})();
