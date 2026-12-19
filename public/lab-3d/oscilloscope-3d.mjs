import { createLab3DViewer } from "/lab-3d/core.mjs";

const $ = (id) => document.getElementById(id);

function readParams() {
    const ratio = Number($("ratio")?.value || 1);
    const trigger = $("trigger")?.checked ?? true;
    const pctText = $("beamPercent")?.textContent || "0%";
    const progress = Math.max(0, Math.min(1, parseFloat(pctText) / 100 || 0));
    return { ratio, trigger, progress };
}

const viewer = createLab3DViewer({
    mount: document.querySelector(".screen-wrap"),
    initial: { theta: 0.92, phi: 1.24, radius: 13.5, target: [0, 0, 0.2], minR: 7, maxR: 24 },
    presets: [
        { label: "立体透视", theta: 0.92, phi: 1.24, radius: 13.5 },
        { label: "正对荧光屏", theta: 0.04, phi: 1.52, radius: 12.2 },
        { label: "侧看 Y 偏转", theta: 1.56, phi: 1.52, radius: 13.8 },
        { label: "俯看 X 扫描", theta: 0.02, phi: 0.16, radius: 14.5 },
    ],
    onSetup({ THREE, scene }) {
        const gunMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.3 });
        const cathode = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.24, 0.9, 20),
            new THREE.MeshStandardMaterial({ color: 0xff7a45, emissive: 0xff5a1f, emissiveIntensity: 1.1 }),
        );
        cathode.rotation.x = Math.PI / 2;
        cathode.position.z = -5.6;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.8, 24, 1, true), gunMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = -4.5;
        const anode = new THREE.Mesh(
            new THREE.TorusGeometry(0.5, 0.07, 12, 28),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 }),
        );
        anode.position.z = -3.6;
        scene.add(cathode, barrel, anode);

        // Y-deflection plates (top/bottom, horizontal)
        const yPlateGeo = new THREE.BoxGeometry(1.5, 0.08, 1.75);
        const yTopMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.28, metalness: 0.6, roughness: 0.25 });
        const yBotMat = yTopMat.clone();
        const yTop = new THREE.Mesh(yPlateGeo, yTopMat); yTop.position.set(0, 0.68, -1.7);
        const yBot = new THREE.Mesh(yPlateGeo, yBotMat); yBot.position.set(0, -0.68, -1.7);

        // X-deflection plates (left/right, vertical)
        const xPlateGeo = new THREE.BoxGeometry(0.08, 1.5, 1.75);
        const xLeftMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.28, metalness: 0.6, roughness: 0.25 });
        const xRightMat = xLeftMat.clone();
        const xLeft = new THREE.Mesh(xPlateGeo, xLeftMat); xLeft.position.set(-0.78, 0, 0.75);
        const xRight = new THREE.Mesh(xPlateGeo, xRightMat); xRight.position.set(0.78, 0, 0.75);
        scene.add(yTop, yBot, xLeft, xRight);

        // Glass CRT funnel + bezel + live phosphor screen
        const funnel = new THREE.Mesh(
            new THREE.CylinderGeometry(2.85, 0.88, 6.2, 40, 1, true),
            new THREE.MeshPhysicalMaterial({
                color: 0x7dd3fc, transparent: true, opacity: 0.09, roughness: 0.08,
                metalness: 0.05, side: THREE.DoubleSide, depthWrite: false,
            }),
        );
        funnel.rotation.x = Math.PI / 2;
        funnel.position.z = 2.1;
        scene.add(funnel);

        const scopeCanvas = $("scope");
        const screenTex = new THREE.CanvasTexture(scopeCanvas);
        const screenW = 4.6, screenH = 2.6;
        const screenMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(screenW, screenH),
            new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide }),
        );
        screenMesh.position.z = 5.2;
        const bezel = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(screenW + 0.16, screenH + 0.16, 0.14)),
            new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.72 }),
        );
        bezel.position.z = 5.2;
        scene.add(screenMesh, bezel);

        const beamPts = 36;
        const beamPositions = new Float32Array(beamPts * 3);
        const beamGeo = new THREE.BufferGeometry();
        beamGeo.setAttribute("position", new THREE.BufferAttribute(beamPositions, 3));
        const beamLine = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: 0x68f6a2 }));
        const spot = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0xd8ffe8 }),
        );
        const beamGlow = new THREE.PointLight(0x4ade80, 1.5, 4);
        scene.add(beamLine, spot, beamGlow);

        return { screenTex, beamPositions, beamGeo, spot, beamGlow, yTopMat, yBotMat, xLeftMat, xRightMat, screenW, screenH };
    },
    onUpdate({ state }) {
        const p = readParams();
        state.screenTex.needsUpdate = true;
        const uX = (p.progress - 0.5) * 2; // -1 .. +1
        const uY = Math.sin(2 * Math.PI * p.ratio * p.progress); // -1 .. +1
        const targetX = uX * (state.screenW * 0.45);
        const targetY = uY * (state.screenH * 0.31);

        const zStart = -5.4, zEnd = 5.18;
        const arr = state.beamPositions;
        const n = arr.length / 3;
        for (let i = 0; i < n; i++) {
            const f = i / (n - 1);
            const z = zStart + (zEnd - zStart) * f;
            // Smooth parabolic bend inside Y plates (-2.6..-0.8), straight afterward
            let fy = 0;
            if (z > -2.6 && z < -0.8) { const u = (z + 2.6) / 1.8; fy = 0.16 * u * u; }
            else if (z >= -0.8) { fy = 0.16 + 0.84 * (z + 0.8) / (zEnd + 0.8); }
            // Smooth parabolic bend inside X plates (0.0..1.8), straight afterward
            let fx = 0;
            if (z > 0 && z < 1.8) { const u = z / 1.8; fx = 0.22 * u * u; }
            else if (z >= 1.8) { fx = 0.22 + 0.78 * (z - 1.8) / (zEnd - 1.8); }
            arr[i * 3] = targetX * fx;
            arr[i * 3 + 1] = targetY * fy;
            arr[i * 3 + 2] = z;
        }
        state.beamGeo.attributes.position.needsUpdate = true;
        state.spot.position.set(targetX, targetY, zEnd);
        state.beamGlow.position.set(targetX, targetY, zEnd - 0.25);
        state.yTopMat.emissiveIntensity = 0.18 + Math.max(0, uY) * 0.7;
        state.yBotMat.emissiveIntensity = 0.18 + Math.max(0, -uY) * 0.7;
        state.xRightMat.emissiveIntensity = 0.18 + Math.max(0, uX) * 0.7;
        state.xLeftMat.emissiveIntensity = 0.18 + Math.max(0, -uX) * 0.7;
    },
});
export { viewer };
