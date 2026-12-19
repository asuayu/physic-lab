import * as THREE from "/vendor/three/three.module.min.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createLab3DViewer({
    mount,
    presets = [],
    initial = { theta: 0.72, phi: 0.96, radius: 14, target: [0, 0, 0] },
    onSetup,
    onUpdate,
}) {
    if (!mount) return null;
    if (getComputedStyle(mount).position === "static") mount.style.position = "relative";

    const bar = document.createElement("div");
    bar.className = "lab3d-switch";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "视图维度切换");
    const btn2d = document.createElement("button");
    btn2d.type = "button";
    btn2d.textContent = "2D 视图";
    btn2d.className = "active";
    btn2d.setAttribute("aria-pressed", "true");
    btn2d.dataset.lab3dMode = "2d";

    const btn3d = document.createElement("button");
    btn3d.type = "button";
    btn3d.textContent = "✨ 3D 视图";
    btn3d.setAttribute("aria-pressed", "false");
    btn3d.dataset.lab3dMode = "3d";
    btn3d.setAttribute("data-lab-share", "");
    bar.append(btn2d, btn3d);

    const layer = document.createElement("div");
    layer.className = "lab3d-layer";
    layer.hidden = true;

    const hud = document.createElement("div");
    hud.className = "lab3d-hud";
    const hint = document.createElement("span");
    hint.className = "lab3d-hint";
    hint.textContent = "拖拽旋转 · 滚轮缩放 · 双击复位";
    hud.append(hint);
    layer.append(hud);
    mount.append(bar, layer);

    let renderer = null, scene = null, camera = null, state3d = null;
    let active = false, raf = 0, lastTs = 0;
    const orbit = {
        theta: initial.theta, phi: initial.phi, radius: initial.radius,
        tTheta: initial.theta, tPhi: initial.phi, tRadius: initial.radius,
        target: new THREE.Vector3(...(initial.target || [0, 0, 0])),
        minR: initial.minR ?? 4, maxR: initial.maxR ?? 36,
    };

    const setView = (v) => {
        orbit.tTheta = v.theta;
        orbit.tPhi = clamp(v.phi, 0.14, Math.PI - 0.14);
        orbit.tRadius = clamp(v.radius, orbit.minR, orbit.maxR);
        if (v.target) orbit.target.set(...v.target);
    };
    presets.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = p.label;
        b.addEventListener("click", () => setView(p));
        hud.insertBefore(b, hint);
    });

    function ensureInit() {
        if (renderer) return;
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.domElement.setAttribute("aria-label", "3D 物理交互视图，可拖拽旋转、滚轮缩放");
        layer.prepend(renderer.domElement);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(44, 1, 0.1, 220);
        const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x101c33, 0.9);
        const key = new THREE.DirectionalLight(0xffffff, 1.45);
        key.position.set(10, 18, 12);
        const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
        rim.position.set(-14, 7, -10);
        scene.add(hemi, key, rim);
        state3d = onSetup ? onSetup({ THREE, scene, camera, renderer }) : {};

        let drag = null;
        const dom = renderer.domElement;
        dom.addEventListener("pointerdown", (e) => {
            drag = { x: e.clientX, y: e.clientY, th: orbit.tTheta, ph: orbit.tPhi };
            dom.setPointerCapture(e.pointerId);
        });
        dom.addEventListener("pointermove", (e) => {
            if (!drag) return;
            orbit.tTheta = drag.th - (e.clientX - drag.x) * 0.0085;
            orbit.tPhi = clamp(drag.ph - (e.clientY - drag.y) * 0.0085, 0.14, Math.PI - 0.14);
        });
        const stopDrag = () => { drag = null; };
        dom.addEventListener("pointerup", stopDrag);
        dom.addEventListener("pointercancel", stopDrag);
        dom.addEventListener("dblclick", () => setView(initial));
        dom.addEventListener("wheel", (e) => {
            e.preventDefault();
            orbit.tRadius = clamp(orbit.tRadius * Math.exp(e.deltaY * 0.0011), orbit.minR, orbit.maxR);
        }, { passive: false });
        new ResizeObserver(resize).observe(layer);
        resize();
    }
    function resize() {
        if (!renderer || !active) return;
        const w = Math.max(1, layer.clientWidth), h = Math.max(1, layer.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    function tick(ts) {
        raf = 0;
        if (!active || document.hidden) return;
        const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 1 / 60;
        lastTs = ts;
        const ease = 1 - Math.exp(-10 * dt);
        orbit.theta += (orbit.tTheta - orbit.theta) * ease;
        orbit.phi += (orbit.tPhi - orbit.phi) * ease;
        orbit.radius += (orbit.tRadius - orbit.radius) * ease;
        const sinP = Math.sin(orbit.phi);
        camera.position.set(
            orbit.target.x + orbit.radius * sinP * Math.sin(orbit.theta),
            orbit.target.y + orbit.radius * Math.cos(orbit.phi),
            orbit.target.z + orbit.radius * sinP * Math.cos(orbit.theta),
        );
        camera.lookAt(orbit.target);
        if (onUpdate) onUpdate({ THREE, scene, camera, dt, ts, state: state3d });
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
    }
    function setActive(next) {
        active = Boolean(next);
        layer.hidden = !active;
        btn2d.classList.toggle("active", !active);
        btn3d.classList.toggle("active", active);
        btn2d.setAttribute("aria-pressed", String(!active));
        btn3d.setAttribute("aria-pressed", String(active));
        if (active) {
            ensureInit();
            resize();
            lastTs = 0;
            if (!raf) raf = requestAnimationFrame(tick);
        } else if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
        }
    }
    btn2d.addEventListener("click", () => setActive(false));
    btn3d.addEventListener("click", () => setActive(true));
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
        else if (!document.hidden && active && !raf) { lastTs = 0; raf = requestAnimationFrame(tick); }
    });
    return { setActive, setView, isActive: () => active, layer, bar };
}
