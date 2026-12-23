/* HERO: glowing spins around a turning bar magnet.
   Every arrow points along the magnet's field where it stands, out of + and
   into -. The stronger the field there, the dimmer the arrow, as in
   magnetophotoluminescence. Schematic: the real change in light is small, and
   the range of the field, a thousandfold across the screen, is compressed. */
(() => {
    const hero = document.getElementById('top');
    const cv = document.getElementById('hero-gl');
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    const RATE = 2 * Math.PI / 15; // one turn in 15 seconds

    let W = 0, H = 0, dpr = 1, foot = 0, rod = 100, live = false, hub, U;
    const magnet = { x: 0, y: 0, angle: -0.3 };
    let fresh = true; // something changed since the last drawing

    // ---------- layout ----------
    function layout(force) {
        const w = hero.clientWidth, h = hero.clientHeight;
        if (w === W && h === H && !force) return;
        W = w; H = h; fresh = true;
        const box = hero.getBoundingClientRect();
        foot = hero.querySelector('.hero-foot').getBoundingClientRect().top - box.top;
        magnet.x = w * (w > 860 ? 0.64 : 0.5); magnet.y = (84 + foot) / 2; // in the open space above the text
        rod = Math.max(30, Math.min(120, w * 0.075 + 18, (foot - 84) * 0.36)); // half its length
        if (!live) return;
        dpr = Math.min(W > 1000 ? 1.5 : 2, devicePixelRatio || 1);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    }

    function step(dt) {
        magnet.angle = (magnet.angle + dt * RATE) % (2 * Math.PI); fresh = true;
    }

    // ---------- drawing ----------
    const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const FRAG = `precision highp float;
    uniform vec2 uSize; uniform vec4 uMag; uniform float uDpr, uFoot, uRod, uCell;
    const vec3 PUMP = vec3(.149, .055, .624), DEEP = vec3(.086, .020, .275);
    // keeps the picture quiet behind the small text
    float calm(vec2 p) { return smoothstep(30., 96., p.y) * (1. - smoothstep(uFoot - 70., uFoot - 6., p.y)) * .9 + .1; }
    // field of a bar magnet: out of one pole, into the other
    vec2 field(vec2 p) {
        vec2 n = p - uMag.xy - uMag.zw * uRod * .88, s = p - uMag.xy + uMag.zw * uRod * .88;
        float a = dot(n, n) + 1., b = dot(s, s) + 1.;
        return uRod * uRod * (n / (a * sqrt(a)) - s / (b * sqrt(b)));
    }
    float dim(vec2 b) { return smoothstep(.10, .82, min(1., pow(length(b) * 1.1, .42))); } // 0 far away, 1 at the poles
    float hash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
    vec2 turn(vec2 r) { return vec2(dot(r, uMag.zw), dot(r, vec2(-uMag.w, uMag.z))); } // along the magnet, across it
    float box(vec2 r, vec2 b, float c) { vec2 q = abs(r) - b + c; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - c; }
    float plus(vec2 q, float arm, float w) { q = abs(q); if (q.y > q.x) q = q.yx; return max(q.x - arm, q.y - w); }
    float minus(vec2 q, float arm, float w) { q = abs(q); return max(q.x - arm, q.y - w); }
    void main(){
        vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
        float k = calm(p);
        float L = uRod, R = max(8., L * .125);
        float ch = uCell * .866, a = uCell * .30, aa = .8 / uDpr, row = floor(p.y / ch), arrow = 0., own = 1., halo = 0.;
        // this arrow, plus the halos of its neighbors
        for (int j = -1; j <= 1; j++) {
            float y = row + float(j), off = mod(y, 2.) * .5, near = floor(p.x / uCell - off);
            for (int i = -1; i <= 1; i++) {
                vec2 id = vec2(near + float(i), y), c = vec2((id.x + off + .5) * uCell, (y + .5) * ch), q = p - c, B = field(c);
                float g = 1. - dim(B), room = smoothstep(a * .5, a * 1.5, box(turn(c - uMag.xy), vec2(L, R), 0.)); // none drawn under the magnet
                vec2 d = normalize(B);
                float al = dot(q, d), pe = abs(dot(q, vec2(-d.y, d.x)));
                float far = length(vec2(max(abs(al) - a * .8, 0.), pe)) / uCell;
                halo += room * g * g * exp(-far * far * 34.);
                float shaft = max(pe - uCell * .036, max(-a - al, al - a * .3)), head = max(pe - (a - al) * .64, a * .1 - al);
                float s = room * (1. - smoothstep(-aa, aa, min(shaft, head * .85)));
                if (s > arrow) { arrow = s; own = g; }
            }
        }
        vec3 c3 = mix(PUMP, DEEP, smoothstep(.1, 1.05, p.y / uSize.y)) * mix(.88, .40, dim(field(p))) + vec3(1., .16, .13) * halo * .30 * k;
        c3 = mix(c3, mix(vec3(.27, .20, .50), vec3(1., .62, .54), own), arrow * mix(.9, 1., own) * k);
        c3 += (hash(gl_FragCoord.xy) - .5) / 255.;

        // the magnet: a flat bar, + on the pearl half and - on the violet one; the signs stay upright as it turns
        vec2 r = turn(p - uMag.xy), end = uMag.zw * (L - R * 1.15);
        const vec3 PEARL = vec3(.957, .949, .988), VIOLET = vec3(.345, .259, .761);
        float side = smoothstep(-aa, aa, r.x), arm = R * .46, w = max(.75, R * .075);
        float sign = min(plus(p - uMag.xy - end, arm, w), minus(p - uMag.xy + end, arm, w));
        vec3 bar = mix(mix(VIOLET, PEARL, side), mix(PEARL, DEEP, side), 1. - smoothstep(-aa, aa, sign));
        c3 = mix(c3, bar, 1. - smoothstep(-aa, aa, box(r, vec2(L, R), 1.5)));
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
        return true;
    }

    function draw() {
        if (!live || !fresh) return; // the last picture stays on screen, so a still hero costs nothing
        fresh = false;
        gl.uniform2f(U.uSize, W, H); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uFoot, foot);
        gl.uniform4f(U.uMag, magnet.x, magnet.y, Math.cos(magnet.angle), Math.sin(magnet.angle));
        gl.uniform1f(U.uRod, rod); gl.uniform1f(U.uCell, W < 600 ? 31 : W < 1100 ? 40 : 48);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ---------- start ----------
    function start() {
        live = initGL();
        if (!live) return; // the plain violet background stays
        layout(true);
        hub = Stage.add(hero, { step, draw });
        hero.classList.add('live');
        const again = (force) => { layout(force); hub.touch(); };
        document.fonts?.ready.then(() => again(true));
        let queued = 0;
        new ResizeObserver(() => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => again()); }).observe(hero);
        cv.addEventListener('webglcontextlost', () => { live = false; hero.classList.remove('live'); });
    }
    start();
})();
