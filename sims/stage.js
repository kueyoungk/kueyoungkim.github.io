/* Shared animation loop for every simulation on the page.
   - Only simulations on screen run.
   - "Pause motion" and the reduced-motion setting stop them all; they still
     redraw when someone uses a control. */
window.Stage = (() => {
    document.documentElement.classList.add('js');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = new Map();
    let paused = reduced, raf = 0, last = 0;

    const seen = new IntersectionObserver((entries) => {
        for (const e of entries) {
            const it = items.get(e.target);
            it.visible = e.isIntersecting;
            it.dirty = true;
        }
        kick();
    }, { rootMargin: '60px' });

    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function frame(now) {
        raf = 0;
        const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
        last = now;
        let running = false;
        for (const it of items.values()) {
            if (!it.visible) continue;
            try {
                if (!paused) { it.step(dt); running = true; }
                if (!paused || it.dirty) it.draw();
            } catch (err) { console.error(err); it.visible = false; seen.unobserve(it.el); } // one bad sim must not stop the rest
            it.dirty = false;
        }
        if (running) kick();
    }

    /* Register anything with step(dt) and draw(). warm = seconds to run
       ahead when motion is off, so the still frame shows something useful. */
    function add(el, { step = () => {}, draw, warm = 0 }) {
        const it = { el, step, draw, visible: false, dirty: true };
        items.set(el, it);
        if (reduced) for (let i = 0; i < warm * 60; i++) step(1 / 60);
        seen.observe(el);
        return { touch() { it.dirty = true; kick(); } };
    }

    /* A 2D canvas that stays crisp at any size. draw(ctx, width, height). */
    function canvas(cv, { step, draw, warm, resize }) {
        const ctx = cv.getContext('2d');
        let w = 0, h = 0;
        const size = () => {
            const dpr = Math.min(2, devicePixelRatio || 1);
            w = cv.clientWidth; h = cv.clientHeight;
            cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            resize?.(w, h);
        };
        size();
        const it = add(cv, { step, warm, draw: () => { if (w) { ctx.clearRect(0, 0, w, h); draw(ctx, w, h); } } });
        const ro = new ResizeObserver(() => { size(); it.touch(); });
        ro.observe(cv);
        return it;
    }

    /* Time colours from the droplet-track figure: 0 = start, 1 = now. */
    const stops = [[88, 176, 216], [72, 121, 214], [141, 79, 192], [224, 79, 166]];
    function time(p, a = 1) {
        const x = Math.min(0.9999, Math.max(0, p)) * 3, i = x | 0, f = x - i;
        const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
        return `rgba(${c},${a})`;
    }

    /* The site's red, read from --emission in style.css. */
    const rgb = getComputedStyle(document.documentElement).getPropertyValue('--emission').trim().match(/[0-9a-f]{2}/gi).map((v) => parseInt(v, 16));
    const red = (a = 1) => `rgba(${rgb},${a})`;

    function gauss() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()); }

    return {
        add, canvas, time, red, rgb, gauss, reduced,
        get paused() { return paused; },
        setPaused(p) { paused = p; for (const it of items.values()) it.dirty = true; kick(); },
        font: (px, w = 600) => `${w} ${px}px "Mona Sans", "Helvetica Neue", Arial, sans-serif`
    };
})();
