import * as THREE from "/vendor/three/three.module.min.js";
import { CONST, trackPoint } from "/exercise/zj2026-physics.mjs";

const SCALE = 6.4;
const X_MID = 0.60;
const DECK_Y = 0.24;
export const toWorld = (x, y, h = DECK_Y) => new THREE.Vector3((x - X_MID) * SCALE, h, -y * SCALE);

function makeBeltTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "#1e2430";
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = "rgba(251, 191, 36, 0.55)";
    g.lineWidth = 4;
    for (let x = -32; x < 288; x += 32) {
        g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 14, 32); g.lineTo(x, 58); g.stroke();
    }
    g.strokeStyle = "rgba(148, 163, 184, 0.25)";
    g.lineWidth = 2;
    g.strokeRect(0, 2, 256, 60);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function buildHelixGeo(xStart, xEnd, zPos, yPos, turns = 12, radius = 0.14) {
    const pts = [];
    const segs = turns * 10;
    for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const x = xStart + (xEnd - xStart) * u;
        const a = u * turns * Math.PI * 2;
        const env = i === 0 || i === segs ? 0 : 1;
        pts.push(new THREE.Vector3(x, yPos + radius * Math.cos(a) * env, zPos + radius * Math.sin(a) * env));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.024, 6, false);
}

export function createZJ2026Stage(container) {
    const existingCanvas = container.querySelector("canvas");
    const renderer = new THREE.WebGLRenderer({ canvas: existingCanvas || undefined, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    if (!existingCanvas) {
        renderer.domElement.id = "simCanvas";
        container.prepend(renderer.domElement);
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1.4, 0.1, 100);
    const hemi = new THREE.HemisphereLight(0xffe9cc, 0x162232, 1.05);
    const lamp = new THREE.DirectionalLight(0xffebd0, 2.15);
    lamp.position.set(6, 11, 6);
    const fill = new THREE.DirectionalLight(0x93c5fd, 1.05);
    fill.position.set(-7, 6, 4);
    const rim = new THREE.DirectionalLight(0xe0f2fe, 0.95);
    rim.position.set(0, 6, -8);
    scene.add(hemi, lamp, fill, rim);

    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1b2430, metalness: 0.62, roughness: 0.34 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44d, metalness: 0.86, roughness: 0.22 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x9dd8f8, transparent: true, opacity: 0.42, roughness: 0.14, metalness: 0.16, side: THREE.DoubleSide,
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.58 });

    // Heavy anodized lab plinth & 6 brass support pillars (aligned under track)
    const plinthLen = (CONST.sC + CONST.R) * SCALE + 1.5;
    const plinthW = (2 * CONST.R) * SCALE + 1.75;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(plinthLen, 0.22, plinthW), plinthMat);
    plinth.position.copy(toWorld((CONST.sC + CONST.R) / 2 - 0.04, 0, -0.14));
    const plinthTrim = new THREE.LineSegments(new THREE.EdgesGeometry(plinth.geometry), new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.45 }));
    plinth.add(plinthTrim);
    scene.add(plinth);
    const pillarGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.24, 20);
    for (const px of [0.05, 0.48, CONST.sC]) {
        for (const py of [-CONST.R, CONST.R]) {
            const leg = new THREE.Mesh(pillarGeo, brassMat);
            leg.position.copy(toWorld(px, py, 0.08));
            scene.add(leg);
        }
    }

    // Conveyor belt AB (x: 0..0.5, y: -R) with twin brass rollers & steel axles
    const beltTex = makeBeltTexture();
    const beltLen = CONST.L_AB * SCALE;
    const beltMesh = new THREE.Mesh(
        new THREE.BoxGeometry(beltLen, 0.16, 0.72),
        new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.68, metalness: 0.12 }),
    );
    beltMesh.position.copy(toWorld(CONST.L_AB / 2, -CONST.R, DECK_Y - 0.09));
    const rollerGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.84, 28);
    rollerGeo.rotateX(Math.PI / 2);
    const axleGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.98, 20);
    axleGeo.rotateX(Math.PI / 2);
    const rollerA = new THREE.Mesh(rollerGeo, brassMat);
    rollerA.position.copy(toWorld(0, -CONST.R, DECK_Y - 0.09));
    rollerA.add(new THREE.Mesh(axleGeo, steelMat));
    const rollerB = new THREE.Mesh(rollerGeo, brassMat);
    rollerB.position.copy(toWorld(CONST.L_AB, -CONST.R, DECK_Y - 0.09));
    rollerB.add(new THREE.Mesh(axleGeo, steelMat));
    scene.add(beltMesh, rollerA, rollerB);

    // Smooth optical U-track BC, EF, FG + outer brass guide rails
    const addDeck = (x0, x1, y) => {
        const len = Math.abs(x1 - x0) * SCALE;
        const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.72), glassMat);
        m.position.copy(toWorld((x0 + x1) / 2, y, DECK_Y - 0.045));
        const wire = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat);
        m.add(wire);
        scene.add(m);
    };
    addDeck(CONST.sB, CONST.sC, -CONST.R);
    addDeck(0, CONST.sC, CONST.R);

    const railBC = new THREE.Mesh(new THREE.BoxGeometry((CONST.sC - CONST.sB) * SCALE, 0.34, 0.085), brassMat);
    railBC.position.copy(toWorld((CONST.sB + CONST.sC) / 2, -CONST.R - 0.40 / SCALE, DECK_Y + 0.11));
    const railEG = new THREE.Mesh(new THREE.BoxGeometry(CONST.sC * SCALE, 0.34, 0.085), brassMat);
    railEG.position.copy(toWorld(CONST.sC / 2, CONST.R + 0.40 / SCALE, DECK_Y + 0.11));
    scene.add(railBC, railEG);

    const rWorld = CONST.R * SCALE;
    const arcDeck = new THREE.Mesh(
        new THREE.RingGeometry(rWorld - 0.36, rWorld + 0.36, 56, 1, -Math.PI / 2, Math.PI),
        glassMat,
    );
    arcDeck.rotation.x = -Math.PI / 2;
    arcDeck.position.copy(toWorld(CONST.sC, 0, DECK_Y));
    const outerWall = new THREE.Mesh(
        new THREE.CylinderGeometry(rWorld + 0.38, rWorld + 0.38, 0.34, 56, 1, true, 0, Math.PI),
        brassMat,
    );
    outerWall.material.side = THREE.DoubleSide;
    outerWall.position.copy(toWorld(CONST.sC, 0, DECK_Y + 0.11));
    const wallG = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.50, 0.86), brassMat);
    wallG.position.copy(toWorld(0, CONST.R, DECK_Y + 0.19));
    scene.add(arcDeck, outerWall, wallG);

    // Helical spring FG, block a (amber), block b (cobalt steel 5m)
    const springMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.20 });
    const springMesh = new THREE.Mesh(buildHelixGeo(toWorld(0, CONST.R).x + 0.06, toWorld(0.5, CONST.R).x - 0.2, -CONST.R * SCALE, DECK_Y + 0.16), springMat);
    const blockA = new THREE.Mesh(
        new THREE.BoxGeometry(0.31, 0.29, 0.31),
        new THREE.MeshStandardMaterial({ color: 0xf6a623, emissive: 0xc26d06, emissiveIntensity: 0.42, metalness: 0.45, roughness: 0.20 }),
    );
    const blockB = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.38, 0.44),
        new THREE.MeshStandardMaterial({ color: 0x2b82e8, emissive: 0x0b52a8, emissiveIntensity: 0.35, metalness: 0.52, roughness: 0.22 }),
    );
    scene.add(springMesh, blockA, blockB);

    // Vector arrows & center O guide
    const arrowV = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x4ade80, 0.28, 0.16);
    const arrowF = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185, 0.28, 0.16);
    const centerDot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
    centerDot.position.copy(toWorld(CONST.sC, 0, DECK_Y + 0.06));
    const radiusLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([toWorld(CONST.sC, 0, DECK_Y + 0.06), toWorld(CONST.sC + CONST.R, 0, DECK_Y + 0.06)]),
        new THREE.LineDashedMaterial({ color: 0xc084fc, dashSize: 0.14, gapSize: 0.09 }),
    );
    radiusLine.computeLineDistances();
    const fMark = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([toWorld(CONST.sB, CONST.R - 0.07, DECK_Y + 0.02), toWorld(CONST.sB, CONST.R + 0.07, DECK_Y + 0.02)]),
        new THREE.LineBasicMaterial({ color: 0xfacc15 }),
    );
    scene.add(arrowV, arrowF, centerDot, radiusLine, fMark);

    // Pulsing 3D focus ring (replaces cross-screen connector line)
    const focusRingGeo = new THREE.RingGeometry(0.28, 0.38, 40);
    focusRingGeo.rotateX(-Math.PI / 2);
    const focusRingMat = new THREE.MeshBasicMaterial({
        color: 0xf5c56b, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false,
    });
    const focusRing = new THREE.Mesh(focusRingGeo, focusRingMat);
    focusRing.position.copy(toWorld(CONST.sB, -CONST.R, DECK_Y + 0.03));
    scene.add(focusRing);

    const SHOTS = [
        { theta: -0.34, phi: 0.96, radius: 10.6, target: [-0.95, 0.15, 1.35] },  // 01 过B点（前侧传送带）
        { theta: 0.62, phi: 0.84, radius: 9.8, target: [2.35, 0.18, 0.0] },     // 02 D点弹力（半圆弧）
        { theta: -0.25, phi: 0.88, radius: 10.2, target: [0.15, 0.18, -1.55] }, // 03 弹性碰撞（EF-F）
        { theta: -0.52, phi: 0.86, radius: 9.0, target: [-1.55, 0.22, -1.75] }, // 04 最大势能（FG弹簧）
        { theta: 0.08, phi: 0.78, radius: 13.6, target: [0.25, -0.05, 0.05] },  // 05 传送带折返（全局）
        { theta: -0.44, phi: 0.82, radius: 9.6, target: [-1.35, 0.20, -1.65] }, // 06 二次碰撞（FG相位）
    ];
    let currentShot = 0;
    const cam = {
        theta: SHOTS[0].theta, phi: SHOTS[0].phi, radius: SHOTS[0].radius,
        tTheta: SHOTS[0].theta, tPhi: SHOTS[0].phi, tRadius: SHOTS[0].radius,
        target: new THREE.Vector3(...SHOTS[0].target),
        tTarget: new THREE.Vector3(...SHOTS[0].target),
    };
    let topView = false, lastUB = -99, beltPhase = 0, pulseTime = 0;
    const applyShot = (idx) => {
        const s = SHOTS[Math.max(0, Math.min(SHOTS.length - 1, idx))];
        cam.tTheta = s.theta;
        cam.tPhi = s.phi;
        cam.tRadius = s.radius;
        cam.tTarget.set(...s.target);
    };
    const focusChapter = (idx) => {
        currentShot = Math.max(0, Math.min(SHOTS.length - 1, idx));
        topView = false;
        applyShot(currentShot);
    };
    const setTopView = (on) => {
        topView = Boolean(on);
        if (topView) {
            cam.tTheta = 0;
            cam.tPhi = 0.08;
            cam.tRadius = 13.8;
            cam.tTarget.set(0.25, 0, 0);
        } else {
            applyShot(currentShot);
        }
    };
    let drag = null;
    renderer.domElement.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, th: cam.tTheta, ph: cam.tPhi }; renderer.domElement.setPointerCapture(e.pointerId); });
    renderer.domElement.addEventListener("pointermove", (e) => {
        if (!drag) return;
        cam.tTheta = Math.max(-1.6, Math.min(1.6, drag.th - (e.clientX - drag.x) * 0.006));
        cam.tPhi = Math.max(0.08, Math.min(1.38, drag.ph - (e.clientY - drag.y) * 0.006));
    });
    const endDrag = () => { drag = null; };
    renderer.domElement.addEventListener("pointerup", endDrag);
    renderer.domElement.addEventListener("pointercancel", endDrag);
    renderer.domElement.addEventListener("wheel", (e) => {
        e.preventDefault();
        cam.tRadius = Math.max(6.5, Math.min(19.5, cam.tRadius + e.deltaY * 0.008));
    }, { passive: false });

    function resize() {
        const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(container);
    resize();

    function projectWorld(vec) {
        const v = vec.clone().project(camera);
        return { x: (v.x * 0.5 + 0.5) * container.clientWidth, y: (-v.y * 0.5 + 0.5) * container.clientHeight };
    }
    function anchorWorld(name, sample, sol, yLift = 0.18) {
        const map = {
            A: toWorld(0, -CONST.R, DECK_Y + yLift),
            B: toWorld(CONST.sB, -CONST.R, DECK_Y + yLift),
            D: toWorld(CONST.sC + CONST.R, 0, DECK_Y + yLift),
            O: toWorld(CONST.sC, 0, DECK_Y + 0.1),
            F: toWorld(CONST.sB, CONST.R, DECK_Y + yLift),
            G: toWorld(0, CONST.R, DECK_Y + Math.max(0.18, yLift)),
            beltTurn: toWorld(Math.max(0.05, CONST.sB - sol.xStop), -CONST.R, DECK_Y + yLift),
            spring: toWorld(0.25 - sample.uB * 0.5, CONST.R, DECK_Y + yLift),
            col2: toWorld(CONST.sB - (sol.uCol2 || 0.145), CONST.R, DECK_Y + yLift),
            blockA: blockA.position.clone().add(new THREE.Vector3(0, 0.22, 0)),
            blockB: blockB.position.clone().add(new THREE.Vector3(0, 0.24, 0)),
        };
        return map[name] || map.F;
    }
    function projectAnchor(name, sample, sol) {
        return projectWorld(anchorWorld(name, sample, sol, name === "G" ? 0.22 : 0.18));
    }

    function render(sample, sol, opts, dt) {
        const stepDt = Math.min(0.05, dt || 0.016);
        const ease = 1 - Math.exp(-7.5 * stepDt);
        pulseTime += stepDt;
        cam.theta += (cam.tTheta - cam.theta) * ease;
        cam.phi += (cam.tPhi - cam.phi) * ease;
        cam.radius += (cam.tRadius - cam.radius) * ease;
        cam.target.lerp(cam.tTarget, ease);
        const sp = Math.sin(cam.phi);
        camera.position.set(
            cam.target.x + cam.radius * sp * Math.sin(cam.theta),
            cam.target.y + cam.radius * Math.cos(cam.phi),
            cam.target.z + cam.radius * sp * Math.cos(cam.theta),
        );
        camera.lookAt(cam.target);

        if (sol.vBelt > 0 && opts.playing) {
            beltPhase += sol.vBelt * stepDt;
            beltTex.offset.x = -(beltPhase * 1.15) % 1;
            rollerA.rotation.z -= sol.vBelt * stepDt * 4.5;
            rollerB.rotation.z -= sol.vBelt * stepDt * 4.5;
        }
        blockA.position.copy(toWorld(sample.pA.x, sample.pA.y, DECK_Y + 0.15));
        blockB.position.copy(toWorld(sample.pB.x, sample.pB.y, DECK_Y + 0.19));
        if (Math.abs(sample.uB - lastUB) > 1e-4) {
            lastUB = sample.uB;
            const xG = toWorld(0, CONST.R).x + 0.06;
            const xBLeft = blockB.position.x - 0.21;
            springMesh.geometry.dispose();
            springMesh.geometry = buildHelixGeo(xG, Math.max(xG + 0.35, xBLeft), -CONST.R * SCALE, DECK_Y + 0.18);
            const comp = Math.max(0, Math.min(1, sample.uB / 0.16));
            springMat.emissive.setRGB(comp * 0.72, comp * 0.22, comp * 0.08);
        }
        // Subtle breathing anchor ring at active chapter focus point
        const ringPos = anchorWorld(opts.anchor || "B", sample, sol, 0.035);
        focusRing.position.copy(ringPos);
        const pulse = 1 + 0.22 * Math.sin(pulseTime * 3.6);
        focusRing.scale.set(pulse, 1, pulse);
        focusRingMat.opacity = 0.42 + 0.32 * (0.5 + 0.5 * Math.sin(pulseTime * 3.6));
        focusRing.visible = opts.showGuides !== false;

        centerDot.visible = opts.showGuides;
        radiusLine.visible = opts.showGuides;
        const showV = opts.showForces && Math.abs(sample.vA) > 0.08;
        arrowV.visible = showV;
        if (showV) {
            const sgn = Math.sign(sample.vA);
            arrowV.position.copy(blockA.position).add(new THREE.Vector3(0, 0.18, 0));
            arrowV.setDirection(new THREE.Vector3(sample.pA.tx * sgn, 0, -sample.pA.ty * sgn).normalize());
            arrowV.setLength(0.45 + Math.abs(sample.vA) * 0.24, 0.24, 0.13);
        }
        const onArc = sample.pA.seg === "CDE" && Math.abs(sample.vA) > 0.08;
        const onBeltSlip = sample.pA.seg === "AB" && Math.abs(sample.vA - sol.vBelt) > 0.05 && Math.abs(sample.vA) > 0.02;
        arrowF.visible = opts.showForces && (onArc || onBeltSlip);
        if (arrowF.visible) {
            arrowF.position.copy(blockA.position).add(new THREE.Vector3(0, 0.16, 0));
            if (onArc) {
                arrowF.setColor(0xfb7185);
                arrowF.setDirection(new THREE.Vector3(sample.pA.nx, 0, -sample.pA.ny).normalize());
                arrowF.setLength(0.55 + sample.nArc * 0.22, 0.24, 0.13);
            } else {
                arrowF.setColor(0xf59e0b);
                const dirX = sample.vA > sol.vBelt ? -1 : 1;
                arrowF.setDirection(new THREE.Vector3(dirX, 0, 0));
                arrowF.setLength(0.95, 0.24, 0.13);
            }
        }
        renderer.render(scene, camera);
    }
    return { render, setTopView, focusChapter, isTopView: () => topView, projectAnchor, resize };
}
