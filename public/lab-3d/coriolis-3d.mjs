import { createLab3DViewer } from "/lab-3d/core.mjs";

const $ = (id) => document.getElementById(id);
const R_EARTH = 3.4;

function makeEarthTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 512;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#0d3557");
    grad.addColorStop(0.5, "#114d75");
    grad.addColorStop(1, "#0a2a47");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);
    // Stylized continents
    g.fillStyle = "#1f6f68";
    const blobs = [
        [230, 165, 110, 62], [300, 310, 58, 86], [535, 155, 145, 72],
        [525, 285, 74, 88], [765, 185, 118, 65], [815, 355, 62, 42],
    ];
    for (const [x, y, rx, ry] of blobs) {
        g.beginPath(); g.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2); g.fill();
    }
    // Lat/lon grid
    g.strokeStyle = "rgba(125, 211, 252, 0.22)";
    g.lineWidth = 1.2;
    for (let i = 1; i < 12; i++) {
        const y = i * 512 / 12;
        g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
    }
    for (let i = 0; i < 24; i++) {
        const x = i * 1024 / 24;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
    }
    g.strokeStyle = "rgba(186, 230, 253, 0.65)";
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, 256); g.lineTo(1024, 256); g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function readParams() {
    const isEarth = document.querySelector('[data-mode="earth"]')?.classList.contains("active") ?? true;
    const lat = Number($("latitude")?.value ?? 45);
    const speed = Number($("speed")?.value || 200);
    const angle = Number($("angle")?.value ?? 90) * Math.PI / 180;
    const rpm = Number($("rpm")?.value || 8);
    const ballSpeed = Number($("ballSpeed")?.value || 0.8);
    const spin = document.querySelector('[data-spin="1"]')?.classList.contains("active") ? 1 : -1;
    const paused = /继续|播放|再次/.test($("play")?.textContent || "");
    return { isEarth, lat, speed, angle, rpm, ballSpeed, spin, paused };
}

function latLonToVec3(THREE, latRad, lonRad, r) {
    const c = Math.cos(latRad);
    return new THREE.Vector3(r * c * Math.sin(lonRad), r * Math.sin(latRad), r * c * Math.cos(lonRad));
}

const viewer = createLab3DViewer({
    mount: $("stage"),
    initial: { theta: 0.45, phi: 1.02, radius: 11.2, target: [0, 0, 0], minR: 6, maxR: 22 },
    presets: [
        { label: "立体斜视", theta: 0.45, phi: 1.02, radius: 11.2 },
        { label: "北极俯视", theta: 0, phi: 0.16, radius: 11.5 },
        { label: "南极仰视", theta: 0, phi: 2.95, radius: 11.5 },
    ],
    onSetup({ THREE, scene }) {
        const earthGroup = new THREE.Group();
        const globe = new THREE.Mesh(
            new THREE.SphereGeometry(R_EARTH, 64, 48),
            new THREE.MeshStandardMaterial({ map: makeEarthTexture(THREE), roughness: 0.58, metalness: 0.08 }),
        );
        const atmo = new THREE.Mesh(
            new THREE.SphereGeometry(R_EARTH * 1.045, 48, 32),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.13, side: THREE.BackSide }),
        );
        const axis = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, R_EARTH * 2.55, 12),
            new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 }),
        );
        const latRing = new THREE.Mesh(
            new THREE.TorusGeometry(1, 0.011, 10, 72),
            new THREE.MeshBasicMaterial({ color: 0xff657a, transparent: true, opacity: 0.45 }),
        );
        latRing.rotation.x = Math.PI / 2;
        const earthBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 18, 18),
            new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfbbf24, emissiveIntensity: 1.0 }),
        );
        const earthTrail = new THREE.Mesh(
            new THREE.BufferGeometry(),
            new THREE.MeshStandardMaterial({ color: 0xff657a, emissive: 0xff657a, emissiveIntensity: 0.75, roughness: 0.25 }),
        );
        const earthIdeal = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.6 }));
        earthGroup.add(globe, atmo, axis, latRing, earthBall, earthTrail, earthIdeal);
        scene.add(earthGroup);

        const diskGroup = new THREE.Group();
        const rotor = new THREE.Group();
        const platter = new THREE.Mesh(
            new THREE.CylinderGeometry(4.2, 4.35, 0.34, 64),
            new THREE.MeshStandardMaterial({ color: 0x16324a, metalness: 0.45, roughness: 0.35 }),
        );
        platter.position.y = -0.17;
        rotor.add(platter);
        const spokeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38 });
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            rotor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 0.01, 0), new THREE.Vector3(4.15 * Math.cos(a), 0.01, 4.15 * Math.sin(a)),
            ]), spokeMat));
        }
        const rim = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.04, 12, 72), new THREE.MeshBasicMaterial({ color: 0x53e0df }));
        rim.rotation.x = Math.PI / 2;
        rotor.add(rim);
        const rotTrail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x53e0df }));
        rotor.add(rotTrail);
        const inertialLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 }));
        const diskBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 20, 20),
            new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xfacc15, emissiveIntensity: 0.8 }),
        );
        diskGroup.add(rotor, inertialLine, diskBall);
        scene.add(diskGroup);

        const st = { earthGroup, globe, latRing, earthBall, earthTrail, earthIdeal, diskGroup, rotor, rotTrail, inertialLine, diskBall, t: 2.2 };
        const reset3d = () => { st.t = 0; };
        $("reset")?.addEventListener("click", reset3d);
        document.querySelectorAll("[data-mode],[data-lat],[data-angle],[data-spin]").forEach((b) => b.addEventListener("click", reset3d));
        return st;
    },

    onUpdate({ THREE, dt, state }) {
        const p = readParams();
        state.earthGroup.visible = p.isEarth;
        state.diskGroup.visible = !p.isEarth;
        if (!p.paused) state.t += dt;

        if (p.isEarth) {
            state.globe.rotation.y += (p.paused ? 0 : dt * 0.14);
            const lat0 = p.lat * Math.PI / 180;
            const ringCol = p.lat > 0 ? 0xff657a : p.lat < 0 ? 0x41a7ff : 0x53e0df;
            state.latRing.material.color.setHex(ringCol);
            state.earthTrail.material.color.setHex(ringCol);
            state.earthTrail.material.emissive.setHex(ringCol);
            state.earthBall.material.emissive.setHex(ringCol);
            state.latRing.position.y = R_EARTH * Math.sin(lat0);
            state.latRing.scale.setScalar(Math.max(0.05, Math.cos(lat0) * R_EARTH));

            // Curving surface arc on the sphere: Coriolis turns heading clockwise in N (>0), CCW in S (<0)
            const cycle = (state.t * (0.35 + p.speed / 500)) % 3.4;
            const steps = 48;
            const omegaTurn = -0.68 * Math.sin(lat0); // right turn in N, left in S
            const speedRad = 0.28;
            const pts = [], idealPts = [];
            let latC = lat0, lonC = 0, head = p.angle;
            let latI = lat0, lonI = 0;
            const ds = cycle / steps;
            for (let i = 0; i <= steps; i++) {
                pts.push(latLonToVec3(THREE, latC, lonC, R_EARTH * 1.018));
                idealPts.push(latLonToVec3(THREE, latI, lonI, R_EARTH * 1.012));
                const cosC = Math.max(0.15, Math.cos(latC));
                latC = Math.max(-1.42, Math.min(1.42, latC + speedRad * Math.sin(head) * ds));
                lonC += (speedRad * Math.cos(head) / cosC) * ds;
                head += omegaTurn * ds;
                const cosI = Math.max(0.15, Math.cos(latI));
                latI = Math.max(-1.42, Math.min(1.42, latI + speedRad * Math.sin(p.angle) * ds));
                lonI += (speedRad * Math.cos(p.angle) / cosI) * ds;
            }
            state.earthTrail.geometry.dispose();
            state.earthTrail.geometry = pts.length > 2
                ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.048, 8, false)
                : new THREE.BufferGeometry();
            state.earthIdeal.geometry.dispose();
            state.earthIdeal.geometry = new THREE.BufferGeometry().setFromPoints(idealPts);
            state.earthBall.position.copy(pts[pts.length - 1]);
            return;
        }

        // 3D Rotating Turntable Disk mode
        const omega = p.spin * p.rpm * Math.PI / 30;
        const r0 = -3.3;
        const vBall = p.ballSpeed * 2.5;
        const maxT = 6.8 / Math.max(0.5, vBall);
        const tau = state.t % (maxT + 0.8);
        const effT = Math.min(tau, maxT);
        state.rotor.rotation.y = omega * effT;
        const xI = r0 + vBall * effT;
        state.diskBall.position.set(xI, 0.22, 0);

        const iPts = [new THREE.Vector3(r0, 0.06, 0), new THREE.Vector3(xI, 0.06, 0)];
        state.inertialLine.geometry.dispose();
        state.inertialLine.geometry = new THREE.BufferGeometry().setFromPoints(iPts);

        // Curve painted on rotating disk: rotate inertial point (x(s), 0) by -omega*s
        const rPts = [];
        const nSeg = 48;
        for (let i = 0; i <= nSeg; i++) {
            const s = effT * i / nSeg;
            const xi = r0 + vBall * s;
            const th = -omega * s;
            rPts.push(new THREE.Vector3(xi * Math.cos(th), 0.05, -xi * Math.sin(th)));
        }
        state.rotTrail.geometry.dispose();
        state.rotTrail.geometry = new THREE.BufferGeometry().setFromPoints(rPts);
    },
});
export { viewer };
