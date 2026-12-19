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
    const hemi = new THREE.HemisphereLight(0xffe8c2, 0x1e293b, 0.95);
    const lamp = new THREE.DirectionalLight(0xffdfb0, 1.65);
    lamp.position.set(7, 11, 5);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.72);
    rim.position.set(-8, 6, -6);
    scene.add(hemi, lamp, rim);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a24c, metalness: 0.78, roughness: 0.24 });
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd, transparent: true, opacity: 0.34, roughness: 0.14, metalness: 0.12, side: THREE.DoubleSide,
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.72 });

    // Conveyor belt AB (x: 0..0.5, y: -R)
    const beltTex = makeBeltTexture();
    const beltLen = CONST.L_AB * SCALE;
    const beltMesh = new THREE.Mesh(
        new THREE.BoxGeometry(beltLen, 0.14, 0.72),
        new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.65, metalness: 0.15 }),
    );
    beltMesh.position.copy(toWorld(CONST.L_AB / 2, -CONST.R, DECK_Y - 0.08));
    const rollerGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.8, 24);
    rollerGeo.rotateX(Math.PI / 2);
    const rollerA = new THREE.Mesh(rollerGeo, brassMat);
    rollerA.position.copy(toWorld(0, -CONST.R, DECK_Y - 0.1));
    const rollerB = new THREE.Mesh(rollerGeo, brassMat);
    rollerB.position.copy(toWorld(CONST.L_AB, -CONST.R, DECK_Y - 0.1));
    scene.add(beltMesh, rollerA, rollerB);

    // Smooth glass straight tracks BC, EF, FG + curved CDE ribbon
    const addDeck = (x0, x1, y) => {
        const len = Math.abs(x1 - x0) * SCALE;
        const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.72), glassMat);
        m.position.copy(toWorld((x0 + x1) / 2, y, DECK_Y - 0.04));
        const wire = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat);
        m.add(wire);
        scene.add(m);
    };
    addDeck(CONST.sB, CONST.sC, -CONST.R);
    addDeck(0, CONST.sC, CONST.R);

    const rWorld = CONST.R * SCALE;
    const arcDeck = new THREE.Mesh(
        new THREE.RingGeometry(rWorld - 0.36, rWorld + 0.36, 48, 1, -Math.PI / 2, Math.PI),
        glassMat,
    );
    arcDeck.rotation.x = -Math.PI / 2;
    arcDeck.position.copy(toWorld(CONST.sC, 0, DECK_Y));
    const outerWall = new THREE.Mesh(
        new THREE.CylinderGeometry(rWorld + 0.36, rWorld + 0.36, 0.32, 48, 1, true, 0, Math.PI),
        brassMat,
    );
    outerWall.position.copy(toWorld(CONST.sC, 0, DECK_Y + 0.14));
    const wallG = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.78), brassMat);
    wallG.position.copy(toWorld(0, CONST.R, DECK_Y + 0.2));
    scene.add(arcDeck, outerWall, wallG);

    // Helical spring FG, block a (amber), block b (sapphire)
    const springMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.22 });
    const springMesh = new THREE.Mesh(buildHelixGeo(toWorld(0, CONST.R).x + 0.06, toWorld(0.5, CONST.R).x - 0.2, -CONST.R * SCALE, DECK_Y + 0.16), springMat);
    const blockA = new THREE.Mesh(
        new THREE.BoxGeometry(0.30, 0.28, 0.30),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.22 }),
    );
    const blockB = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.36, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, metalness: 0.45, roughness: 0.22 }),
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

    const cam = { theta: 0.12, phi: 0.88, radius: 13.8, tTheta: 0.12, tPhi: 0.88, tRadius: 13.8, target: new THREE.Vector3(0.05, -0.42, 0.38) };
    let topView = false, lastUB = -99, beltPhase = 0;
    const setTopView = (on) => {
        topView = Boolean(on);
        cam.tTheta = topView ? 0 : 0.12;
        cam.tPhi = topView ? 0.08 : 0.88;
        cam.tRadius = topView ? 14.0 : 13.8;
    };
    let drag = null;
    renderer.domElement.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, th: cam.tTheta, ph: cam.tPhi }; renderer.domElement.setPointerCapture(e.pointerId); });
    renderer.domElement.addEventListener("pointermove", (e) => {
        if (!drag) return;
        cam.tTheta = Math.max(-1.1, Math.min(1.1, drag.th - (e.clientX - drag.x) * 0.006));
        cam.tPhi = Math.max(0.08, Math.min(1.38, drag.ph - (e.clientY - drag.y) * 0.006));
    });
    const endDrag = () => { drag = null; };
    renderer.domElement.addEventListener("pointerup", endDrag);
    renderer.domElement.addEventListener("pointercancel", endDrag);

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
    function projectAnchor(name, sample, sol) {
        const map = {
            A: toWorld(0, -CONST.R, DECK_Y + 0.18),
            B: toWorld(CONST.sB, -CONST.R, DECK_Y + 0.18),
            D: toWorld(CONST.sC + CONST.R, 0, DECK_Y + 0.18),
            O: toWorld(CONST.sC, 0, DECK_Y + 0.1),
            F: toWorld(CONST.sB, CONST.R, DECK_Y + 0.18),
            G: toWorld(0, CONST.R, DECK_Y + 0.22),
            beltTurn: toWorld(Math.max(0.05, CONST.sB - sol.xStop), -CONST.R, DECK_Y + 0.18),
            spring: toWorld(0.25 - sample.uB * 0.5, CONST.R, DECK_Y + 0.2),
            col2: toWorld(CONST.sB - (sol.uCol2 || 0.145), CONST.R, DECK_Y + 0.2),
            blockA: blockA.position.clone().add(new THREE.Vector3(0, 0.22, 0)),
            blockB: blockB.position.clone().add(new THREE.Vector3(0, 0.24, 0)),
        };
        return projectWorld(map[name] || map.F);
    }

    function render(sample, sol, opts, dt) {
        const ease = 1 - Math.exp(-9 * Math.min(0.05, dt || 0.016));
        cam.theta += (cam.tTheta - cam.theta) * ease;
        cam.phi += (cam.tPhi - cam.phi) * ease;
        cam.radius += (cam.tRadius - cam.radius) * ease;
        const sp = Math.sin(cam.phi);
        camera.position.set(cam.target.x + cam.radius * sp * Math.sin(cam.theta), cam.target.y + cam.radius * Math.cos(cam.phi), cam.target.z + cam.radius * sp * Math.cos(cam.theta));
        camera.lookAt(cam.target);

        if (sol.vBelt > 0 && opts.playing) {
            beltPhase += sol.vBelt * (dt || 0.016);
            beltTex.offset.x = -(beltPhase * 1.15) % 1;
            rollerA.rotation.z -= sol.vBelt * (dt || 0.016) * 4.5;
            rollerB.rotation.z -= sol.vBelt * (dt || 0.016) * 4.5;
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
    return { render, setTopView, isTopView: () => topView, projectAnchor, resize };
}
