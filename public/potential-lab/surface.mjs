import { LIMIT, SOURCES, potential } from './model.mjs';

export function mountSurface(host, T) {
    const scene = new T.Scene();
    scene.background = new T.Color(0x0b172b);
    const camera = new T.PerspectiveCamera(37, 1, .1, 50);
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    host.append(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '电势曲面：暖色为正，冷色为负，水平网格为零电势，金线为 A 到 B 的曲面剖线');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    const grid = new T.GridHelper(6, 12, 0xb7d6fb, 0x426081);
    grid.scale.z = 2 / 3;
    scene.add(grid);
    const red = new T.Color(0xf77a54), blue = new T.Color(0x527eff), neutral = new T.Color(0xe6eefb);
    const h = v => Math.max(-1, Math.min(1, v / LIMIT)) * 1.55;
    const cutColor = new T.LineBasicMaterial({ color: 0xffdc6a, depthTest: false });
    const sheetMaterial = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .86 });
    const sheet = new T.Mesh(new T.BufferGeometry(), sheetMaterial);
    scene.add(sheet);
    const cut = new T.LineSegments(new T.BufferGeometry(), cutColor);
    cut.renderOrder = 1;
    scene.add(cut);
    const markers = SOURCES.map(() => {
        const m = new T.Mesh(new T.SphereGeometry(.075, 16, 12), new T.MeshBasicMaterial());
        scene.add(m);
        return m;
    });
    const tips = [0xffe18c, 0xffe18c].map(color => {
        const m = new T.Mesh(new T.SphereGeometry(.065, 14, 10), new T.MeshBasicMaterial({ color, depthTest: false }));
        m.renderOrder = 2; scene.add(m); return m;
    });
    let angle = .55, elevation = .55, previous, key = '';
    const controls = host.parentElement.querySelectorAll('[data-v-orbit]');
    function draw() {
        const w = host.clientWidth, ht = host.clientHeight;
        if (!w || !ht) return;
        camera.aspect = w / ht;
        const radius = w < 460 ? 12.7 : 10;
        camera.position.set(radius * Math.cos(elevation) * Math.sin(angle), radius * Math.sin(elevation), radius * Math.cos(elevation) * Math.cos(angle));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        renderer.setSize(w, ht, false);
        renderer.render(scene, camera);
    }
    const sizeObserver = new ResizeObserver(draw);
    sizeObserver.observe(host);
    controls.forEach(btn => btn.onclick = () => {
        const d = Number(btn.dataset.vOrbit);
        if (d) angle += d * .27;
        else { angle = .55; elevation = .55; }
        draw();
    });
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        previous = [e.pointerId, e.clientX, e.clientY];
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
        if (!previous || previous[0] !== e.pointerId) return;
        angle -= (e.clientX - previous[1]) * .012;
        elevation = Math.max(.15, Math.min(1.45, elevation + (e.clientY - previous[2]) * .008));
        previous = [e.pointerId, e.clientX, e.clientY];
        draw();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => { previous = null; });
    const blocked = (x, y, qs) => SOURCES.some((p, i) => qs[i] !== 0 && Math.hypot(x - p.x, y - p.y) < .14);
    const colors = new T.Color();
    function setGeometry(obj, positions, palette) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        if (palette) g.setAttribute('color', new T.Float32BufferAttribute(palette, 3));
        obj.geometry.dispose();
        obj.geometry = g;
    }
    function sheetFor(qs) {
        const pos = [], rgb = [], nx = 60, ny = 40;
        const samples = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (__, j) => {
            const x = -3 + 6 * i / nx, y = -2 + 4 * j / ny;
            return { x, y, v: blocked(x, y, qs) ? NaN : potential(x, y, qs) };
        }));
        function tri(a, b, c) {
            if (![a.v, b.v, c.v].every(Number.isFinite)) return;
            for (const p of [a, b, c]) {
                pos.push(p.x, h(p.v), -p.y);
                colors.copy(neutral).lerp(p.v >= 0 ? red : blue, Math.min(1, Math.abs(p.v) / LIMIT));
                rgb.push(colors.r, colors.g, colors.b);
            }
        }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const a = samples[i][j], b = samples[i+1][j], c = samples[i+1][j+1], d = samples[i][j+1];
            tri(a,b,c); tri(a,c,d);
        }
        setGeometry(sheet, pos, rgb);
        markers.forEach((m, i) => {
            m.visible = qs[i] !== 0;
            m.material.color.copy(qs[i] > 0 ? red : blue);
            m.position.set(SOURCES[i].x, 0, -SOURCES[i].y);
        });
    }
    return (qs, a, b) => {
        if (qs.join(',') !== key) { sheetFor(qs); key = qs.join(','); }
        const pts = [], n = 120;
        const at = u => {
            const x = a.x + u * (b.x-a.x), y = a.y + u * (b.y-a.y);
            const v = potential(x,y,qs);
            return blocked(x,y,qs) || !Number.isFinite(v) ? null : [x,h(v)+.025,-y];
        };
        for (let i = 0; i < n; i++) {
            const p = at(i/n), q = at((i+1)/n);
            if (p && q && at((i+.5)/n)) pts.push(...p,...q);
        }
        setGeometry(cut, pts);
        tips.forEach((m, i) => { const p = at(i); m.visible = !!p; if (p) m.position.set(...p); });
        draw();
    };
}
