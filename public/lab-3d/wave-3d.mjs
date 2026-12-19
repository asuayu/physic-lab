import { createLab3DViewer } from "/lab-3d/core.mjs";

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const SCALE = 1 / 75; // 75 px = 1 3D unit (600 px -> 8 units)

function readParams() {
    const lambda = Math.max(20, Number($("param_lambda")?.value || 150));
    const d = Number($("param_d")?.value || 600);
    const a1 = Number($("param_a1")?.value ?? 0.75);
    const a2 = Number($("param_a2")?.value ?? 0.5);
    const t1 = Number($("param_t1")?.value || 0);
    const t2 = Number($("param_t2")?.value || 0);
    const speed = Number($("param_speed")?.value || 1);
    const dir1 = $("btn_s1_up")?.classList.contains("active") ? 1 : -1;
    const dir2 = $("btn_s2_up")?.classList.contains("active") ? 1 : -1;
    const showSources = $("chk_sources")?.checked ?? true;
    const paused = /继续|播放/.test($("btn_pause")?.textContent || "");
    return { lambda, d, a1, a2, t1, t2, speed, dir1, dir2, showSources, paused };
}

function heightColor(y, maxA, out, idx) {
    const u = Math.max(-1, Math.min(1, y / Math.max(0.4, maxA)));
    let r, g, b;
    if (u >= 0) {
        r = 0.08 + u * 0.90;
        g = 0.44 + u * 0.44;
        b = 0.62 + (1 - u) * 0.25 - u * 0.34;
    } else {
        const k = -u;
        r = 0.08 * (1 - k) + 0.14 * k;
        g = 0.44 * (1 - k) + 0.15 * k;
        b = 0.62 * (1 - k) + 0.58 * k;
    }
    out[idx] = r; out[idx + 1] = g; out[idx + 2] = b;
}

const viewer = createLab3DViewer({
    mount: $("canvas-container"),
    initial: { theta: 0.68, phi: 0.96, radius: 15.5, target: [0, 0, 0], minR: 7, maxR: 28 },
    presets: [
        { label: "斜俯视", theta: 0.68, phi: 0.96, radius: 15.5 },
        { label: "正俯视", theta: 0, phi: 0.16, radius: 16.5 },
        { label: "低角浪峰", theta: 0.42, phi: 1.32, radius: 14.5 },
    ],
    onSetup({ THREE, scene }) {
        const segX = 96, segZ = 72;
        const geo = new THREE.PlaneGeometry(16, 12, segX, segZ);
        geo.rotateX(-Math.PI / 2);
        const count = geo.attributes.position.count;
        const colors = new Float32Array(count * 3);
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.22, metalness: 0.24, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        scene.add(mesh);

        const grid = new THREE.GridHelper(16, 16, 0x38bdf8, 0x1e3a5f);
        grid.position.y = -2.2;
        grid.material.transparent = true;
        grid.material.opacity = 0.35;
        scene.add(grid);

        const mkSource = (hex) => {
            const g = new THREE.Group();
            const ball = new THREE.Mesh(
                new THREE.SphereGeometry(0.28, 24, 24),
                new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.75, roughness: 0.2 }),
            );
            const rod = new THREE.Mesh(
                new THREE.CylinderGeometry(0.05, 0.05, 2.2, 12),
                new THREE.MeshStandardMaterial({ color: hex, transparent: true, opacity: 0.5 }),
            );
            rod.position.y = -1.1;
            g.add(ball, rod);
            scene.add(g);
            return { group: g, ball };
        };
        const s1 = mkSource(0xef4444), s2 = mkSource(0x3b82f6);
        const st = { mesh, geo, s1, s2, simT: 10.5 };
        document.querySelector(".controls button.primary")?.addEventListener("click", () => { st.simT = 0; });
        return st;
    },
    onUpdate({ dt, state }) {
        const p = readParams();
        if (!p.paused) state.simT += dt * p.speed;
        const v = 80 * SCALE; // wave speed in 3D units/s
        const lam = p.lambda * SCALE;
        const k = TAU / lam;
        const omega = k * v;
        const halfD = Math.min(7.2, p.d * SCALE * 0.5);
        const s1x = -halfD, s2x = halfD;
        const pos = state.geo.attributes.position;
        const col = state.geo.attributes.color.array;
        const ampScale = 0.96;
        const maxA = (p.a1 + p.a2) * ampScale;

        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getZ(i);
            const r1 = Math.hypot(x - s1x, z);
            const r2 = Math.hypot(x - s2x, z);
            const dt1 = state.simT - p.t1 - r1 / v;
            const dt2 = state.simT - p.t2 - r2 / v;
            let y = 0;
            if (dt1 > 0) y += p.a1 * ampScale * p.dir1 * Math.sin(omega * dt1) / (1 + 0.08 * r1);
            if (dt2 > 0) y += p.a2 * ampScale * p.dir2 * Math.sin(omega * dt2) / (1 + 0.08 * r2);
            pos.setY(i, y);
            heightColor(y, maxA, col, i * 3);
        }
        pos.needsUpdate = true;
        state.geo.attributes.color.needsUpdate = true;
        state.geo.computeVertexNormals();

        state.s1.group.visible = p.showSources;
        state.s2.group.visible = p.showSources;
        state.s1.group.position.set(s1x, 0, 0);
        state.s2.group.position.set(s2x, 0, 0);
        const y1 = state.simT > p.t1 ? p.a1 * ampScale * p.dir1 * Math.sin(omega * (state.simT - p.t1)) : 0;
        const y2 = state.simT > p.t2 ? p.a2 * ampScale * p.dir2 * Math.sin(omega * (state.simT - p.t2)) : 0;
        state.s1.ball.position.y = y1;
        state.s2.ball.position.y = y2;
    },
});
export { viewer };
