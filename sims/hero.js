/* HERO: a film of glowing spins and a bar magnet.
   Every arrow gives off its own light. The pointer holds the magnet: spins
   near it line up with its field and go dark, more so the closer it is, as in
   magnetophotoluminescence. Nothing moves unless someone moves the magnet.
   Schematic: the real change in light is small. */
(() => {
    const hero = document.getElementById('top');
    const cv = document.getElementById('hero-gl');
    const name = document.getElementById('hero-name');
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    const TILT = -0.3;

    let W = 0, H = 0, dpr = 1, foot = 0, reach = 280, size = 120, live = false, hub, U, texName, texBar;
    const magnet = { x: 0, y: 0 }, goal = { x: 0, y: 0, moved: false };
    let fresh = true; // something changed since the last drawing

    // ---------- layout ----------
    function layout(force) {
        const w = hero.clientWidth, h = hero.clientHeight;
        if (w === W && h === H && !force) return;
        W = w; H = h; fresh = true;
        reach = Math.max(105, Math.min(330, w * 0.21)); size = Math.max(50, Math.min(140, w * 0.09));
        const box = hero.getBoundingClientRect();
        foot = hero.querySelector('.hero-foot').getBoundingClientRect().top - box.top;
        if (goal.moved) hold(goal.x, goal.y);
        else { // rest in the open space: beside the name, or below it on narrow screens
            const [first, last] = [...name.children].map((s) => s.getBoundingClientRect()), wide = w > 860;
            magnet.x = goal.x = wide ? (first.right - box.left + w) / 2 : w * 0.6;
            magnet.y = goal.y = wide ? (last.top + last.bottom) / 2 - box.top : (last.bottom - box.top + foot) / 2;
        }
        if (live) picture(box);
    }

    // Copy the real <h1> into a picture so the letters can glow: red holds the
    // letters, green a tight blur (their hot cores), blue a wide one (the bloom).
    function picture(box) {
        dpr = Math.min(W > 1000 ? 1.5 : 2, devicePixelRatio || 1);
        const m = document.createElement('canvas'); m.width = Math.round(W * dpr); m.height = Math.round(H * dpr);
        const c = m.getContext('2d'), st = getComputedStyle(name);
        c.fillStyle = '#000'; c.fillRect(0, 0, m.width, m.height); c.globalCompositeOperation = 'lighter';
        const em = parseFloat(st.fontSize) * dpr, away = m.width * 2;
        c.font = `${st.fontWeight} expanded ${st.fontSize} "Mona Sans", "Helvetica Neue", Arial, sans-serif`;
        for (const span of name.children) {
            const r = span.getBoundingClientRect(), f = c.measureText(span.textContent);
            const base = r.top - box.top + (r.height - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent;
            const put = (color, dx) => {
                c.save(); c.fillStyle = color; c.translate((r.left - box.left) * dpr - dx, base * dpr); c.scale(dpr * r.width / f.width, dpr);
                c.fillText(span.textContent, 0, 0); c.restore();
            };
            put('#f00', 0);
            // a blurred copy is the shadow of letters drawn far off to the left
            c.shadowOffsetX = away;
            for (const [color, blur] of [['#0f0', 0.13], ['#00f', 0.62]]) { c.shadowColor = color; c.shadowBlur = em * blur; put(color, away); }
            c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = 0;
        }
        cv.width = m.width; cv.height = m.height; gl.viewport(0, 0, cv.width, cv.height);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texName);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m);
    }

    function bar() {
        const c = document.createElement('canvas'), w = c.width = 512, h = c.height = 192, x = c.getContext('2d');
        const box = (i, r) => { x.beginPath(); x.roundRect(i, i, w - 2 * i, h - 2 * i, r); };
        box(4, 40); x.fillStyle = '#0a0326'; x.fill(); box(14, 32); x.fillStyle = '#f4f2fc'; x.fill();
        x.save(); box(28, 20); x.clip(); x.fillStyle = '#160546'; x.fillRect(0, 0, w / 2, h); x.restore();
        x.font = Stage.font(104, 800); x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#f4f2fc'; x.fillText('S', w * 0.27, h * 0.53); x.fillStyle = '#160546'; x.fillText('N', w * 0.74, h * 0.53);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texBar);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); fresh = true;
    }

    // ---------- the magnet follows the pointer ----------
    function hold(x, y) {
        goal.moved = true; goal.x = Math.max(0, Math.min(W, x)); goal.y = Math.max(84, Math.min(foot - size * 0.45, y));
    }
    function step(dt) {
        const dx = goal.x - magnet.x, dy = goal.y - magnet.y, e = 1 - Math.exp(-dt * 13);
        if (!dx && !dy) return;
        const there = Math.abs(dx) + Math.abs(dy) < 0.05;
        magnet.x = there ? goal.x : magnet.x + dx * e; magnet.y = there ? goal.y : magnet.y + dy * e; fresh = true;
    }
    function point(e) {
        const b = hero.getBoundingClientRect(); hold(e.clientX - b.left, e.clientY - b.top);
        // Moving it is the visitor's own doing, so it still works when motion is paused.
        if (hub && Stage.paused) { step(1); hub.touch(); }
    }
    hero.addEventListener('pointermove', point);
    hero.addEventListener('click', point);

    // ---------- drawing ----------
    const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const FRAG = `precision highp float;
    uniform vec2 uSize; uniform vec3 uRed; uniform vec4 uMag; uniform float uDpr, uFoot, uReach, uBarSize, uCell; uniform sampler2D uName, uBar;
    const vec3 PUMP = vec3(.149, .055, .624), DEEP = vec3(.086, .020, .275);
    // keeps the picture quiet behind the small text
    float calm(vec2 p) { return smoothstep(30., 96., p.y) * (1. - smoothstep(uFoot - 70., uFoot - 6., p.y)) * .9 + .1; }
    // dipole field of the magnet
    vec2 field(vec2 p) {
        vec2 r = p - uMag.xy, u = uMag.zw; float d2 = dot(r, r) + uReach * uReach * .1;
        return uReach * uReach * uReach / (d2 * sqrt(d2)) * (3. * dot(u, r) / d2 * r - u);
    }
    float light(vec2 b) { return 1. / (1. + 1.7 * length(b)); } // 1 far away, falling steadily toward the magnet
    float hash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
        vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
        float k = calm(p), lit = light(field(p));
        float ch = uCell * .866, a = uCell * .30, aa = .8 / uDpr, row = floor(p.y / ch), arrow = 0., own = 1., halo = 0.;
        // this arrow, plus the halos of its neighbors
        for (int j = -1; j <= 1; j++) {
            float y = row + float(j), off = mod(y, 2.) * .5, near = floor(p.x / uCell - off);
            for (int i = -1; i <= 1; i++) {
                vec2 id = vec2(near + float(i), y), c = vec2((id.x + off + .5) * uCell, (y + .5) * ch), q = p - c, B = field(c);
                float b2 = dot(B, B), hold = smoothstep(.006, .22, b2 / (b2 + 1.)), th = 6.283 * hash(id), g = light(B);
                vec2 d = normalize(mix(vec2(cos(th), sin(th)), normalize(B + 1e-6), hold) + 1e-4);
                float al = dot(q, d), pe = abs(dot(q, vec2(-d.y, d.x)));
                float far = length(vec2(max(abs(al) - a * .8, 0.), pe)) / uCell;
                halo += g * g * exp(-far * far * 34.);
                float shaft = max(pe - uCell * .036, max(-a - al, al - a * .3)), head = max(pe - (a - al) * .64, a * .1 - al);
                float s = 1. - smoothstep(-aa, aa, min(shaft, head * .85));
                if (s > arrow) { arrow = s; own = g; }
            }
        }
        own = smoothstep(.08, .86, own);
        vec3 word = texture2D(uName, p / uSize).rgb;
        float power = mix(.42, 1., smoothstep(.1, .8, lit)), quiet = 1. - .85 * smoothstep(.04, .4, word.g);
        vec3 bg = mix(PUMP, DEEP, smoothstep(.1, 1.05, p.y / uSize.y)) * mix(.42, .88, lit) + vec3(1., .16, .13) * halo * .26 * k * quiet;
        bg = mix(bg, mix(vec3(.27, .20, .50), vec3(1., .62, .54), own), arrow * mix(.9, 1., own) * k * quiet);
        bg += vec3(1., .05, .08) * (word.g * .16 + word.b * .82) * power;
        // letters: saturated red at the edges, hotter toward the middle of each stroke
        vec3 ink = mix(uRed, vec3(1., .37, .31), smoothstep(.55, 1., word.g) * smoothstep(.5, 1., power)) * mix(.58, 1., power);
        vec3 c3 = mix(bg, ink, word.r) + (hash(gl_FragCoord.xy) - .5) / 255.;

        vec2 r = p - uMag.xy; r = vec2(dot(r, uMag.zw), dot(r, vec2(-uMag.w, uMag.z))) / (uBarSize * vec2(1., .375)) + .5;
        if (r.x > 0. && r.x < 1. && r.y > 0. && r.y < 1.) { vec4 bar = texture2D(uBar, r); c3 = mix(c3, bar.rgb, bar.a); }
        gl_FragColor = vec4(c3, 1.);
    }`;

    function initGL() {
        if (!gl) return false;
        const pr = gl.createProgram();
        for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
            const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); return false; }
            gl.attachShader(pr, sh);
        }
        gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(pr, k))) });
        const texture = () => {
            const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
            return tx;
        };
        texBar = texture(); texName = texture(); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.uniform1i(U.uBar, 0); gl.uniform1i(U.uName, 1);
        return true;
    }

    function draw() {
        if (!live || !fresh) return; // the last picture stays on screen, so a still hero costs nothing
        fresh = false;
        gl.uniform2f(U.uSize, W, H); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uFoot, foot); gl.uniform3fv(U.uRed, Stage.rgb.map((v) => v / 255));
        gl.uniform4f(U.uMag, magnet.x, magnet.y, Math.cos(TILT), Math.sin(TILT));
        gl.uniform1f(U.uReach, reach); gl.uniform1f(U.uBarSize, size); gl.uniform1f(U.uCell, W < 600 ? 31 : W < 1100 ? 40 : 48);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ---------- start ----------
    function start() {
        live = initGL();
        if (!live) return; // the name stays as plain text on the violet background
        bar(); layout(true);
        hub = Stage.add(hero, { step, draw });
        hero.classList.add('live');
        const again = (force) => { layout(force); hub.touch(); };
        document.fonts?.ready.then(() => { bar(); again(true); });
        let queued = 0;
        new ResizeObserver(() => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => again()); }).observe(hero);
        cv.addEventListener('webglcontextlost', () => { live = false; hero.classList.remove('live'); });
    }
    const fonts = document.fonts?.load ? document.fonts.load('800 100px "Mona Sans"').catch(() => {}) : Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).then(start);
})();
