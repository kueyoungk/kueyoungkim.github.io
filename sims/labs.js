/* Six specimens for the research path: one small model per lab. */
(() => {
    const { canvas, time, gauss } = Stage, TAU = Math.PI * 2, PAPER = '#f4f2fc', RED = Stage.red();
    const labs = {
        // Penn State: oil droplets that swim as they dissolve
        emulsion(col) {
            const ds = Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i * 2.4) * 0.45, y: Math.sin(i * 2.4) * 0.45, h: i, r: 0.1 + 0.025 * i, tr: [] }));
            return {
                step(dt) {
                    for (const d of ds) {
                        d.h += gauss() * 2 * Math.sqrt(dt); d.x += Math.cos(d.h) * 0.3 * dt; d.y += Math.sin(d.h) * 0.3 * dt; d.r -= 0.008 * dt;
                        if (Math.hypot(d.x, d.y) > 0.86 - d.r) { d.h = Math.atan2(-d.y, -d.x) + gauss() * 0.5; const k = (0.86 - d.r) / Math.hypot(d.x, d.y); d.x *= k; d.y *= k; }
                        if (d.r < 0.045) { d.r = 0.2; }
                        d.tr.push([d.x, d.y]); if (d.tr.length > 190) d.tr.shift();
                    }
                },
                draw(c) {
                    c.lineWidth = 0.035; c.strokeStyle = col; c.lineJoin = 'round';
                    for (const d of ds) { c.globalAlpha = 0.7; c.beginPath(); d.tr.forEach((p) => c.lineTo(p[0], p[1])); c.stroke(); }
                    c.globalAlpha = 1; for (const d of ds) { c.beginPath(); c.arc(d.x, d.y, d.r, 0, TAU); c.fillStyle = PAPER; c.fill(); c.beginPath(); c.arc(d.x, d.y, d.r * 0.62, 0, TAU); c.fillStyle = '#0d0433'; c.fill(); }
                }
            };
        },
        // UPenn: sliding surfaces press two molecules into one ring (Diels-Alder)
        shear(col) {
            let t = 0;
            return {
                step(dt) { t += dt; },
                draw(c) {
                    const s = Math.sin(t * 0.9), press = 0.5 - 0.5 * Math.cos(t * 1.8);
                    for (const k of [-1, 1]) {
                        c.beginPath(); c.moveTo(-1.2, k * 1.2);
                        for (let x = -1.2; x <= 1.21; x += 0.05) c.lineTo(x, k * (0.44 - 0.05 * press + 0.05 * Math.sin((x + k * s * 0.4) * 11)));
                        c.lineTo(1.2, k * 1.2); c.fillStyle = k < 0 ? '#ffffff30' : '#ffffff55'; c.fill();
                    }
                    c.lineWidth = 0.05; c.lineCap = c.lineJoin = 'round';
                    for (const x0 of [-0.52, 0, 0.52]) {
                        const gap = 0.19 * (1 - press), hex = (i) => [x0 + Math.cos(i * TAU / 6) * 0.17, Math.sin(i * TAU / 6) * 0.17];
                        c.strokeStyle = gap < 0.05 ? RED : col;
                        c.beginPath(); [1, 0, 5, 4].forEach((i) => { const p = hex(i); c.lineTo(p[0] + gap / 2, p[1]); }); c.stroke();
                        c.beginPath(); [2, 3].forEach((i) => { const p = hex(i); c.lineTo(p[0] - gap, p[1]); }); c.stroke();
                        if (gap < 0.05) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(...hex(i)); c.closePath(); c.stroke(); }
                    }
                }
            };
        },
        // Berkeley: surfactants close around a cargo, then open to release it
        micelle(col) {
            let t = 0; const N = 20, cargo = Array.from({ length: 7 }, (_, i) => [Math.cos(i * 2.4) * 0.055 * Math.sqrt(i) * 1.5, Math.sin(i * 2.4) * 0.055 * Math.sqrt(i) * 1.5, i * 0.9]);
            return {
                step(dt) { t += dt; },
                draw(c) {
                    const o = Math.max(0, Math.sin(t * 0.7)) ** 2;
                    c.lineCap = 'round'; c.lineWidth = 0.032;
                    for (let i = 0; i < N; i++) {
                        c.save(); c.rotate(i * TAU / N + t * 0.14); c.translate(0.6 + o * 0.2 + 0.012 * Math.sin(t * 3 + i * 2), 0);
                        c.strokeStyle = PAPER; c.beginPath(); for (let s = 0; s <= 1; s += 0.1) c.lineTo(-0.06 - s * 0.27, Math.sin(s * 9 + t * 3 + i) * 0.022); c.stroke();
                        c.fillStyle = col; c.beginPath(); c.arc(0, 0, 0.068, 0, TAU); c.fill(); c.restore();
                    }
                    c.fillStyle = RED; for (const [x, y, p] of cargo) { const k = 1 + o * 2.2; c.beginPath(); c.arc(x * k + 0.01 * Math.sin(t * 5 + p), y * k + 0.01 * Math.cos(t * 4 + p), 0.045, 0, TAU); c.fill(); }
                }
            };
        },
        // Goettingen: Cahn-Hilliard phase separation, solved live, coarsening to one pole
        polarity(col) {
            const N = 48, u = new Float32Array(N * N), mu = new Float32Array(N * N), off = document.createElement('canvas'); off.width = off.height = N;
            const oc = off.getContext('2d'), im = oc.createImageData(N, N), rgb = col.match(/\d+/g).map(Number), inside = new Uint8Array(N * N);
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) inside[y * N + x] = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) < N / 2 - 1 ? 1 : 0;
            let t = 0; const seed = () => { t = 0; for (let i = 0; i < u.length; i++) u[i] = inside[i] ? -0.15 + gauss() * 0.12 : 0; }; seed();
            const lap = (f, i) => { let s = 0; for (const j of [i - 1, i + 1, i - N, i + N]) if (inside[j]) s += f[j] - f[i]; return s; }; // no-flux wall
            return {
                step(dt) {
                    t += dt; if (t > 34) seed();
                    for (let k = 0; k < 13; k++) {
                        for (let i = 0; i < u.length; i++) if (inside[i]) mu[i] = u[i] ** 3 - u[i] - lap(u, i);
                        for (let i = 0; i < u.length; i++) if (inside[i]) u[i] += 0.019 * lap(mu, i);
                    }
                },
                draw(c) {
                    for (let i = 0; i < u.length; i++) { const v = Math.max(0, Math.min(1, u[i] * 0.62 + 0.5)); im.data[i * 4] = 13 + (rgb[0] - 13) * v; im.data[i * 4 + 1] = 4 + (rgb[1] - 4) * v; im.data[i * 4 + 2] = 51 + (rgb[2] - 51) * v; im.data[i * 4 + 3] = 255; }
                    oc.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(off, -1.04, -1.04, 2.08, 2.08);
                }
            };
        },
        // MIT: an exciton hops between dyes; there are more sites further out, so entropy carries it outward
        exciton(col) {
            const pts = [[0, 0]]; for (let r = 1; r < 4; r++) for (let i = 0; i < 6 * r; i++) { const a = i / (6 * r) * TAU + r * 0.26; pts.push([Math.cos(a) * r * 0.265, Math.sin(a) * r * 0.265]); }
            const near = pts.map((p) => pts.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1]), j]).filter(([d]) => d > 0 && d < 0.36).map(([, j]) => j));
            const glow = new Float32Array(pts.length); let at = 0, clock = 0, hops = 0;
            return {
                step(dt) {
                    clock += dt; for (let i = 0; i < glow.length; i++) glow[i] *= Math.exp(-dt / 0.38);
                    if (clock > 0.19) { clock = 0; const n = near[at]; at = n[Math.random() * n.length | 0]; if (++hops > 26) { hops = 0; at = 0; } glow[at] = 1; }
                },
                draw(c) {
                    c.strokeStyle = '#ffffff38'; c.lineWidth = 0.02; c.beginPath(); near.forEach((n, i) => n.forEach((j) => { if (j > i) { c.moveTo(...pts[i]); c.lineTo(...pts[j]); } })); c.stroke();
                    pts.forEach((p, i) => {
                        const g = glow[i]; if (g > 0.04) { const r = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 0.24); r.addColorStop(0, Stage.red(g)); r.addColorStop(1, Stage.red(0)); c.fillStyle = r; c.fillRect(p[0] - 0.24, p[1] - 0.24, 0.48, 0.48); }
                        c.beginPath(); c.arc(p[0], p[1], 0.062, 0, TAU); c.fillStyle = g > 0.3 ? '#ffe0c4' : col; c.fill();
                    });
                }
            };
        },
        // Cambridge: a spin precessing on the Bloch sphere, read out as light
        spin(col) {
            let t = 0;
            return {
                step(dt) { t += dt; },
                draw(c) {
                    const th = 0.75 + 0.35 * Math.sin(t * 0.5), ph = t * 2.1, f = 0.32, x = Math.sin(th) * Math.cos(ph) * 0.66, z = -Math.cos(th) * 0.66 + Math.sin(th) * Math.sin(ph) * 0.66 * f;
                    const flash = Math.max(0, Math.cos(t * 1.05)) ** 6, g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, Stage.red(0.15 + 0.75 * flash)); g.addColorStop(1, Stage.red(0)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
                    c.lineWidth = 0.022; c.strokeStyle = '#ffffff70'; c.beginPath(); c.ellipse(0, 0, 0.66, 0.66 * f, 0, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 0.66, 0, TAU); c.stroke();
                    c.strokeStyle = col; c.lineWidth = 0.04; c.beginPath(); c.ellipse(0, -Math.cos(th) * 0.66, Math.sin(th) * 0.66, Math.sin(th) * 0.66 * f, 0, 0, TAU); c.stroke();
                    const L = Math.hypot(x, z), ux = x / L, uz = z / L; c.strokeStyle = c.fillStyle = PAPER; c.lineWidth = 0.075; c.lineCap = 'round';
                    c.beginPath(); c.moveTo(-x * 0.35, -z * 0.35); c.lineTo(x - ux * 0.16, z - uz * 0.16); c.stroke();
                    c.beginPath(); c.moveTo(x + ux * 0.06, z + uz * 0.06); c.lineTo(x - ux * 0.2 - uz * 0.14, z - uz * 0.2 + ux * 0.14); c.lineTo(x - ux * 0.2 + uz * 0.14, z - uz * 0.2 - ux * 0.14); c.fill();
                }
            };
        }
    };
    const warm = { emulsion: 2, shear: 1.75, micelle: 1, polarity: 14, exciton: 2, spin: 0.4 };

    document.querySelectorAll('[data-lab]').forEach((cv, i) => {
        const col = time(i / 5), lab = labs[cv.dataset.lab](col);
        cv.closest('li').style.setProperty('--c', time(i / 5));
        canvas(cv, {
            step: lab.step, warm: warm[cv.dataset.lab],
            draw(ctx, w) {
                const r = w / 2 - 5;
                ctx.save(); ctx.translate(w / 2, w / 2); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#0d0433'; ctx.fill();
                ctx.save(); ctx.clip(); ctx.scale(r, r); lab.draw(ctx); ctx.restore();
                ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.lineWidth = Math.max(5, w * 0.035); ctx.strokeStyle = PAPER; ctx.stroke(); ctx.restore();
            }
        });
    });
})();
