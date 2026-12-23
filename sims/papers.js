/* One small working model per public paper. Numbers come from the papers;
   the drawings are schematic. */
(() => {
    const { canvas, time, font, gauss } = Stage;
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const TAU = Math.PI * 2, RED633 = '#ff5a2a', RED690 = '#e8173c';

    /* ---------------------------------------------------------------
       1. Triradical: three spins. All aligned = quartet (633 nm);
          one opposed = doublet (690 nm).
       --------------------------------------------------------------- */
    {
        const rig = $('#triradical'), out = $('.readout', rig), btns = $$('button', rig);
        const pos = [[0.5, 0.22], [0.258, 0.64], [0.742, 0.64]], spin = [1, 1, 1], ang = [0, 0, 0], names = ['Top', 'Left', 'Right'];
        const packets = [], cue = $('.cue', rig); let clock = 0, w = 500, pulse = 0, hint = 1;
        if (matchMedia('(hover: none)').matches) cue.textContent = cue.textContent.replace('Click', 'Tap');
        const quartet = () => Math.abs(spin[0] + spin[1] + spin[2]) === 3;

        function say() {
            out.textContent = quartet() ? 'All three aligned: a quartet, S = 3/2, glowing at 633 nm.' : 'One spin opposed: a doublet, S = 1/2, glowing at 690 nm.';
            btns.forEach((b, i) => { b.setAttribute('aria-pressed', spin[i] > 0); b.setAttribute('aria-label', `${names[i]} spin, ${spin[i] > 0 ? 'up' : 'down'}`); });
        }
        // A photon drawn as a wave packet; its wavelength is to scale.
        function packet(ctx, p) {
            const lam = p.nm / 30 * (w / 500), len = lam * 3.2;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = Math.min(1, p.life * 3);
            ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
            for (let s = -len / 2; s <= len / 2; s += 1.5) {
                const y = Math.sin((s / lam) * TAU) * Math.cos((s / len) * Math.PI) * 9 * (w / 500);
                s === -len / 2 ? ctx.moveTo(s, y) : ctx.lineTo(s, y);
            }
            ctx.stroke(); ctx.restore();
        }
        function arrow(ctx, x, y, a, len, color) {
            ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = len * 0.13; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(0, len * 0.5); ctx.lineTo(0, -len * 0.2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, -len * 0.62); ctx.lineTo(len * 0.27, -len * 0.12); ctx.lineTo(-len * 0.27, -len * 0.12); ctx.fill(); ctx.restore();
        }
        const hub = canvas($('canvas', rig), {
            warm: 3, resize: (W) => { w = W; },
            step(dt) {
                for (let i = 0; i < 3; i++) ang[i] += ((spin[i] > 0 ? 0 : Math.PI) - ang[i]) * Math.min(1, dt * 9);
                pulse = (pulse + dt * 0.55) % 1; if (rig.classList.contains('flipped')) hint = Math.max(0, hint - dt * 3);
                clock += dt;
                if (clock > 0.62) {
                    clock = 0;
                    const a = 0.62 + gauss() * 0.16;
                    packets.push({ nm: 405, color: '#8f7dff', a, x: w / 2 - Math.cos(a) * w * 0.62, y: w / 2 - Math.sin(a) * w * 0.62, life: 9, inward: true });
                }
                for (const p of packets) {
                    p.x += Math.cos(p.a) * w * 0.42 * dt; p.y += Math.sin(p.a) * w * 0.42 * dt;
                    if (p.inward && Math.hypot(p.x - w / 2, p.y - w / 2) < w * 0.07) {
                        const nm = quartet() ? 633 : 690;
                        Object.assign(p, { inward: false, nm, color: nm === 633 ? RED633 : RED690, a: Math.random() * TAU, x: w / 2, y: w / 2, life: 1.35 });
                    }
                    if (!p.inward) p.life -= dt;
                }
                for (let i = packets.length; i--;) if (packets[i].life <= 0) packets.splice(i, 1);
            },
            draw(ctx) {
                const c = w / 2, q = quartet(), col = q ? '255,90,42' : '232,23,60', r = w * 0.105;
                const g = ctx.createRadialGradient(c, c, 0, c, c, w * 0.5);
                g.addColorStop(0, `rgba(${col},.62)`); g.addColorStop(0.45, `rgba(${col},.2)`); g.addColorStop(1, `rgba(${col},0)`);
                ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
                ctx.lineCap = 'round'; ctx.strokeStyle = '#f4f2fc'; ctx.lineWidth = w * 0.017;
                for (const [x, y] of pos) { ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(x * w, y * w); ctx.stroke(); }
                packets.forEach((p) => packet(ctx, p));
                ctx.beginPath(); for (let k = 0; k < 6; k++) ctx.lineTo(c + Math.sin(k * TAU / 6) * w * 0.062, c - Math.cos(k * TAU / 6) * w * 0.062);
                ctx.closePath(); ctx.fillStyle = '#0d0433'; ctx.fill(); ctx.lineJoin = 'round'; ctx.stroke();
                if (hint) { // a ring spreads from the top spin until someone flips one
                    const s = Stage.paused ? 0.4 : pulse;
                    ctx.globalAlpha = hint * (1 - s); ctx.beginPath(); ctx.arc(pos[0][0] * w, pos[0][1] * w, r * (1 + s * 0.42), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
                }
                pos.forEach(([x, y], i) => {
                    ctx.beginPath(); ctx.arc(x * w, y * w, r, 0, TAU); ctx.fillStyle = '#0d0433'; ctx.fill(); ctx.stroke();
                    arrow(ctx, x * w, y * w, ang[i], r * 1.15, q ? RED633 : '#ff5573');
                });
            }
        });
        btns.forEach((b, i) => b.addEventListener('click', () => { spin[i] *= -1; rig.classList.add('flipped'); if (Stage.paused) { ang[i] = spin[i] > 0 ? 0 : Math.PI; hint = 0; } say(); hub.touch(); }));
        say();
    }

    /* A round well seen in bright field. */
    function well(ctx, w) {
        const c = w / 2, R = c - 8;
        const g = ctx.createRadialGradient(c, c * 0.8, R * 0.1, c, c, R);
        g.addColorStop(0, '#eeeef0'); g.addColorStop(0.8, '#d8d8dc'); g.addColorStop(1, '#bcbcc4');
        ctx.beginPath(); ctx.arc(c, c, R, 0, TAU); ctx.fillStyle = g; ctx.fill();
        ctx.lineWidth = 9; ctx.strokeStyle = '#1c1530'; ctx.stroke();
        ctx.beginPath(); ctx.arc(c, c, R - 7, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffffd0'; ctx.stroke();
        return R;
    }
    /* A drop as it looks in the micrographs: thick dark rim, bright inside. */
    function microDrop(ctx, x, y, r) {
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#17112a'; ctx.fill();
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 0.68);
        g.addColorStop(0, '#8f8d99'); g.addColorStop(0.42, '#a9a7b2'); g.addColorStop(0.6, '#fff'); g.addColorStop(1, '#dedde4');
        ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, TAU); ctx.fillStyle = g; ctx.fill();
    }

    /* ---------------------------------------------------------------
       2. Memory in active droplets. Lengths are to scale: a 1 mm well
          and 50-100 um drops. A drop stops at a diameter set by where
          it started (100 um stops near 42, 46 um near 23). Time is
          compressed: about 18 minutes become 25 seconds.
       --------------------------------------------------------------- */
    {
        const rig = $('#memory'), stopsAt = (d0) => 6.8 + 0.352 * d0;
        let drops = [], w = 520, t = 0, touched = -99, waiting = 0;

        function add(d0, x, y) {
            if (drops.filter((d) => d.alive).length > 4) return;
            const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 280;
            drops.push({ d0, d: d0, ds: stopsAt(d0), x: x ?? Math.cos(a) * r, y: y ?? Math.sin(a) * r, h: Math.random() * TAU, turn: 0, age: 0, life: 8 + d0 * 0.17, v: 0, trail: [], alive: true, fade: 1 });
        }
        function step(dt) {
            t += dt;
            for (const d of drops) {
                if (!d.alive) { d.fade -= dt / 3; continue; }
                d.age += dt;
                const moving = d.d > d.ds;
                d.d -= (d.d0 - d.ds) / d.life * dt * (moving ? 1 : 0.42);
                if (d.d < 9) { d.alive = false; continue; }
                d.v = moving ? 215 * Math.sqrt(d.d0 / 100) * Math.pow(Math.max(0, d.d - d.ds) / (d.d0 - d.ds), 0.75) : 0;
                if (!moving) continue;
                // steer: persistent wander, away from walls, own track and other drops
                let ax = 0, ay = 0; const dist = Math.hypot(d.x, d.y), wall = 500 - 14 - d.d / 2 - dist;
                if (wall < 110) { const k = (110 - wall) / 110; ax -= d.x / dist * k * 9; ay -= d.y / dist * k * 9; }
                for (const o of drops) {
                    for (let i = 0; i < o.trail.length - (o === d ? 6 : 0); i++) {
                        const p = o.trail[i], dx = d.x - p[0], dy = d.y - p[1], r2 = dx * dx + dy * dy;
                        if (r2 < 8100 && r2 > 1) { const k = Math.exp(-(t - p[2]) / 6) * 1.6 * (1 - Math.sqrt(r2) / 90) / Math.sqrt(r2); ax += dx * k; ay += dy * k; }
                    }
                }
                d.turn += (gauss() * 7 - d.turn * 1.6) * Math.sqrt(dt) * 0.35;
                d.h += (d.turn + (-Math.sin(d.h) * ax + Math.cos(d.h) * ay)) * dt;
                d.x += Math.cos(d.h) * d.v * dt; d.y += Math.sin(d.h) * d.v * dt;
                const rr = Math.hypot(d.x, d.y), lim = 486 - d.d / 2;
                if (rr > lim) { d.x *= lim / rr; d.y *= lim / rr; }
                const l = d.trail[d.trail.length - 1];
                if (!l || Math.hypot(d.x - l[0], d.y - l[1]) > 26) d.trail.push([d.x, d.y, t, (d.d0 - d.d) / (d.d0 - d.ds)]);
            }
            drops = drops.filter((d) => d.alive || d.fade > 0);
            // Nobody touching it: re-run the experiment from the paper.
            if (t - touched > 30) {
                const live = drops.filter((d) => d.alive);
                if (!live.length) add(100, -120, 60);
                else if (live.length === 1 && live[0].d0 === 100 && live[0].d <= live[0].ds) {
                    waiting += dt;
                    if (waiting > 1) { waiting = 0; const f = live[0]; add(Math.round(f.d), f.x * -0.4, f.y * -0.4); }
                }
            }
        }
        const hub = canvas($('canvas', rig), {
            step, warm: 30, resize: (W) => { w = W; },
            draw(ctx) {
                const R = well(ctx, w), c = w / 2, k = R / 500, X = (v) => c + v * k;
                ctx.save(); ctx.beginPath(); ctx.arc(c, c, R - 6, 0, TAU); ctx.clip();
                ctx.lineCap = ctx.lineJoin = 'round';
                for (const d of drops) {
                    ctx.globalAlpha = Math.max(0, d.fade) * 0.85; ctx.lineWidth = Math.max(5, 13 * k);
                    const pts = d.alive && d.v ? [...d.trail, [d.x, d.y, t, (d.d0 - d.d) / (d.d0 - d.ds)]] : d.trail;
                    for (let i = 1; i < pts.length; i++) { ctx.strokeStyle = time(pts[i][3]); ctx.beginPath(); ctx.moveTo(X(pts[i - 1][0]), X(pts[i - 1][1])); ctx.lineTo(X(pts[i][0]), X(pts[i][1])); ctx.stroke(); }
                    for (const p of d.trail) { ctx.fillStyle = time(p[3]); ctx.beginPath(); ctx.arc(X(p[0]), X(p[1]), Math.max(4, 10 * k), 0, TAU); ctx.fill(); }
                }
                ctx.globalAlpha = 1; ctx.restore();
                for (const d of drops) {
                    if (!d.alive) continue;
                    const x = X(d.x), y = X(d.y), r = Math.max(5, d.d / 2 * k * 1.25), right = d.x < 120;
                    microDrop(ctx, x, y, r);
                    ctx.textAlign = right ? 'left' : 'right'; ctx.lineWidth = 5; ctx.strokeStyle = '#e4e4e8e0'; ctx.lineJoin = 'round';
                    const tx = x + (right ? r + 9 : -r - 9), a = `${Math.round(d.d)} µm`, b = d.v ? `${Math.round(d.v / 10) * 10} µm/s` : 'stopped';
                    ctx.fillStyle = '#150a33'; ctx.font = font(16, 700); ctx.strokeText(a, tx, y - 2); ctx.fillText(a, tx, y - 2);
                    ctx.font = font(14, 550); ctx.strokeText(b, tx, y + 15); ctx.fillText(b, tx, y + 15);
                }
            }
        });
        $$('[data-d]', rig).forEach((b) => b.addEventListener('click', () => { touched = t; add(+b.dataset.d); if (Stage.paused) for (let i = 0; i < 240; i++) step(1 / 60); hub.touch(); }));
    }

    /* ---------------------------------------------------------------
       3. Chemical programming: pair interactions between droplets.
          Repel and attract are mutual. Chase is non-reciprocal:
          predators are drawn to prey, prey are pushed away.
       --------------------------------------------------------------- */
    {
        const rig = $('#chemistry'); let mode = 'chase', ds = [], w = 520, t = 0;
        const reset = () => {
            ds = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = 0.2 * Math.sqrt(i + 0.4); return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, h: a, pred: i % 3 === 0, plume: [] }; });
        };
        reset();
        const RAD = 0.062;
        function step(dt) {
            t += dt;
            for (const a of ds) {
                let fx = 0, fy = 0;
                for (const b of ds) {
                    if (a === b) continue;
                    const dx = a.x - b.x, dy = a.y - b.y, r = Math.hypot(dx, dy) || 1e-3, ux = dx / r, uy = dy / r;
                    let f = 0;
                    if (mode === 'repel') f = 0.0075 / (r * r + 0.01);
                    if (mode === 'attract') f = -0.0042 / (r * r + 0.02);
                    if (mode === 'chase' && a.pred !== b.pred) f = (a.pred ? -0.0052 : 0.006) / (r * r + 0.012);
                    if (r < RAD * 2.5) f += (RAD * 2.5 - r) * 26;
                    fx += ux * f; fy += uy * f;
                }
                a.h += gauss() * 2.4 * Math.sqrt(dt); const go = mode === 'attract' ? 0.012 : 0.05;
                fx += Math.cos(a.h) * go; fy += Math.sin(a.h) * go;
                const r = Math.hypot(a.x, a.y), wall = 0.47 - RAD - r;
                if (wall < 0.06) { const k = (0.06 - wall) * 9; fx -= a.x / r * k; fy -= a.y / r * k; }
                a.vx += (fx - a.vx) * Math.min(1, dt * 5); a.vy += (fy - a.vy) * Math.min(1, dt * 5);
                const s = Math.hypot(a.vx, a.vy), cap = a.pred && mode === 'chase' ? 0.15 : 0.19; if (s > cap) { a.vx *= cap / s; a.vy *= cap / s; }
            }
            for (const a of ds) {
                a.x += a.vx * dt; a.y += a.vy * dt;
                const r = Math.hypot(a.x, a.y), lim = 0.47 - RAD; if (r > lim) { a.x *= lim / r; a.y *= lim / r; }
                const l = a.plume[a.plume.length - 1]; if (!l || t - l[2] > 0.16) a.plume.push([a.x, a.y, t]);
                while (a.plume.length && t - a.plume[0][2] > 1.7) a.plume.shift();
            }
        }
        const hub = canvas($('canvas', rig), {
            step, warm: 6, resize: (W) => { w = W; },
            draw(ctx) {
                const R = well(ctx, w), c = w / 2, k = R / 0.5, r = RAD * k;
                ctx.save(); ctx.beginPath(); ctx.arc(c, c, R - 6, 0, TAU); ctx.clip();
                for (const a of ds) {
                    const rgb = mode === 'chase' && a.pred ? '141,79,192' : '88,150,216';
                    for (const p of a.plume) {
                        const f = 1 - (t - p[2]) / 1.7, rr = r * (2.4 - f), x = c + p[0] * k, y = c + p[1] * k, g = ctx.createRadialGradient(x, y, r * 0.3, x, y, rr);
                        g.addColorStop(0, `rgba(${rgb},${0.13 * f})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
                    }
                }
                ctx.restore();
                for (const a of ds) {
                    const x = c + a.x * k, y = c + a.y * k, pr = mode === 'chase' && a.pred;
                    const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.05, x, y, r);
                    pr ? (g.addColorStop(0, '#e9d5ff'), g.addColorStop(0.5, '#a468da'), g.addColorStop(1, '#5d2a94')) : (g.addColorStop(0, '#e2f3fc'), g.addColorStop(0.5, '#6cb7e0'), g.addColorStop(1, '#2c6ea8'));
                    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
                }
            }
        });
        $$('[data-mode]', rig).forEach((b) => b.addEventListener('click', () => {
            mode = b.dataset.mode; $$('[data-mode]', rig).forEach((o) => o.setAttribute('aria-pressed', o === b));
            if (Stage.paused) for (let i = 0; i < 480; i++) step(1 / 60); hub.touch();
        }));
    }

    /* ---------------------------------------------------------------
       4. Dewetting: the original microscope footage, with scroll as
          the clock. Frames sit in one 4-wide sheet of 600 x 375 tiles.
       --------------------------------------------------------------- */
    {
        const box = $('#dewet'), cv = $('#dewet-canvas'), ctx = cv.getContext('2d'), bar = $('.dewet-progress', box);
        const FRAMES = 34, sheet = new Image(); let ready = false, shown = -1;
        const tile = (i, a) => { ctx.globalAlpha = a; ctx.drawImage(sheet, (i % 4) * 600, (i / 4 | 0) * 375, 600, 375, 0, 0, 600, 375); };
        function render() {
            const b = box.getBoundingClientRect(), room = b.height - innerHeight;
            const p = Stage.reduced ? 0.62 : Math.min(1, Math.max(0, -b.top / Math.max(1, room))), f = Math.min(1, p / 0.94) * (FRAMES - 1);
            if (!ready || Math.abs(f - shown) < 0.02) return;
            shown = f; const i = f | 0; tile(i, 1);
            if (i < 11 && f - i > 0.02) tile(i + 1, f - i);
            bar.style.setProperty('--p', `${f / (FRAMES - 1) * 100}%`);
        }
        const load = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { sheet.src = 'docs/assets/web/dewetting-frames.webp'; load.disconnect(); } }, { rootMargin: '1800px' });
        load.observe(box);
        sheet.onload = () => { ready = true; render(); };
        addEventListener('scroll', render, { passive: true }); addEventListener('resize', render);
    }
})();
