import { createLab3DViewer } from "/lab-3d/core.mjs";

const $ = (id) => document.getElementById(id);

function readParams() {
    const mach = Number($("mach")?.value || 2);
    const c = Number($("soundSpeed")?.value || 85) / 36;
    const timeScale = Number($("timeScale")?.value || 1);
    const showGuide = $("construction")?.checked ?? true;
    const showPath = $("showPath")?.checked ?? true;
    const paused = /播放|继续/.test($("playBtn")?.textContent || "");
    return { mach, c, timeScale, showGuide, showPath, paused };
}

const viewer = createLab3DViewer({
    mount: $("stage"),
    initial: { theta: 0.72, phi: 1.08, radius: 17, target: [0, 0, 0], minR: 7, maxR: 32 },
    presets: [
        { label: "立体侧俯", theta: 0.72, phi: 1.08, radius: 17 },
        { label: "正面迎击", theta: 1.48, phi: 1.38, radius: 14 },
        { label: "俯视包络", theta: 0, phi: 0.16, radius: 18 },
    ],
    onSetup({ THREE, scene }) {
        const grid = new THREE.GridHelper(28, 28, 0x38bdf8, 0x162b44);
        grid.position.y = -4.2;
        grid.material.transparent = true;
        grid.material.opacity = 0.28;
        scene.add(grid);

        const craft = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.ConeGeometry(0.32, 1.35, 24),
            new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xff8a2b, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.25 }),
        );
        body.rotation.z = -Math.PI / 2;
        const wing = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.05, 1.25),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.3 }),
        );
        wing.position.x = -0.22;
        const glow = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0x75ffc7 }),
        );
        glow.position.x = -0.68;
        craft.add(body, wing, glow);
        scene.add(craft);

        const sphereGeo = new THREE.SphereGeometry(1, 28, 20);
        const ringGeo = new THREE.TorusGeometry(1, 0.015, 8, 56);
        const pool = Array.from({ length: 14 }, () => {
            const g = new THREE.Group();
            const shell = new THREE.Mesh(sphereGeo, new THREE.MeshPhysicalMaterial({
                color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.22,
                transparent: true, opacity: 0.14, roughness: 0.15, depthWrite: false, side: THREE.DoubleSide,
            }));
            const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
                color: 0x67e8f9, transparent: true, opacity: 0.55,
            }));
            ring.rotation.x = Math.PI / 2;
            g.add(shell, ring);
            g.visible = false;
            scene.add(g);
            return { g, shell, ring, born: 0, x0: 0, active: false };
        });

        const coneGroup = new THREE.Group();
        const coneGeo = new THREE.ConeGeometry(1, 1, 48, 1, true);
        coneGeo.translate(0, -0.5, 0); // apex at origin, base at y = -1
        coneGeo.rotateZ(-Math.PI / 2); // apex at origin, extends along -X
        const coneMesh = new THREE.Mesh(coneGeo, new THREE.MeshStandardMaterial({
            color: 0xff6078, emissive: 0xe11d48, emissiveIntensity: 0.45,
            transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, roughness: 0.25,
        }));
        const coneWire = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({
            color: 0xff8da1, wireframe: true, transparent: true, opacity: 0.24,
        }));
        coneGroup.add(coneMesh, coneWire);
        scene.add(coneGroup);

        const wall = new THREE.Mesh(
            new THREE.CircleGeometry(5.5, 48),
            new THREE.MeshBasicMaterial({ color: 0xff6078, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
        );
        wall.rotation.y = Math.PI / 2;
        scene.add(wall);

        const pathLine = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-12, 0, 0), new THREE.Vector3(12, 0, 0)]),
            new THREE.LineBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.42 }),
        );
        scene.add(pathLine);

        const st = { craft, pool, coneGroup, coneWire, wall, pathLine, t: 2.1, nextEmit: 0, idx: 0 };
        const reset3d = () => {
            st.t = 0; st.nextEmit = 0;
            st.pool.forEach((w) => { w.active = false; w.g.visible = false; });
        };
        $("resetBtn")?.addEventListener("click", reset3d);
        document.querySelectorAll(".preset").forEach((b) => b.addEventListener("click", reset3d));
        return st;
    },
    onUpdate({ dt, state }) {
        const p = readParams();
        const v = p.mach * p.c;
        if (!p.paused) {
            state.t += dt * p.timeScale;
            if (-8 + state.t * v > 9.5) {
                state.t = 0; state.nextEmit = 0;
                state.pool.forEach((w) => { w.active = false; w.g.visible = false; });
            }
            while (state.t >= state.nextEmit) {
                const w = state.pool[state.idx % state.pool.length];
                state.idx++;
                w.active = true;
                w.born = state.nextEmit;
                w.x0 = -8 + state.nextEmit * v;
                w.g.visible = true;
                state.nextEmit += 0.28;
            }
        }
        const sx = -8 + state.t * v;
        state.craft.position.set(sx, 0, 0);
        state.pathLine.visible = p.showPath;
        for (const w of state.pool) {
            if (!w.active) continue;
            const r = Math.max(0.05, (state.t - w.born) * p.c);
            const fade = Math.max(0.08, 1 - r / 11);
            w.g.position.set(w.x0, 0, 0);
            w.g.scale.setScalar(r);
            w.shell.material.opacity = 0.16 * fade;
            w.ring.material.opacity = 0.62 * fade;
        }
        const isSuper = p.mach > 1.02;
        const isSonic = Math.abs(p.mach - 1) <= 0.035;
        state.coneGroup.visible = isSuper;
        state.coneWire.visible = p.showGuide;
        if (isSuper) {
            const len = Math.max(0.5, Math.min(16, sx + 9.2));
            const mu = Math.asin(1 / p.mach);
            const rad = len * Math.tan(mu);
            state.coneGroup.position.set(sx + 0.65, 0, 0);
            state.coneGroup.scale.set(len, rad, rad);
        }
        state.wall.visible = isSonic;
        if (isSonic) state.wall.position.set(sx + 0.65, 0, 0);
    },
});
export { viewer };
