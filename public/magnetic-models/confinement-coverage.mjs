const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const deg = (r) => r * 180 / PI;
const fmt = (v, n = 2) => Number(v.toFixed(n)).toString();

/** 11. 磁约束（环形磁场）：内圆 R1、外圆 R2 = 1，粒子从圆心 O 沿 +x 射出，速度 v = 1。 */
export function traceRingConfinement(r, r1 = 0.5, petals = 4) {
    const inner = clamp(r1, 0.3, 0.72);
    const radR = clamp(r, 0.1, 0.7);
    const rCrit = (1 - inner * inner) / 2;
    const oc = Math.hypot(inner, radR);
    const alpha = Math.atan2(radR, inner);
    const rhoMax = oc + radR;
    const tangent = Math.abs(rhoMax - 1) < 2.5e-3;
    const confined = rhoMax <= 1 + 2.5e-3;

    const path = [{ x: 0, y: 0, t: 0 }];
    let t = inner;
    path.push({ x: inner, y: 0, t });

    if (!confined) {
        const rhs = clamp((1 - oc * oc - radR * radR) / (2 * radR * oc), -1, 1);
        const sweep = alpha + Math.asin(rhs);
        const steps = Math.max(24, Math.ceil(sweep * 28));
        for (let i = 1; i <= steps; i++) {
            const s = sweep * i / steps;
            path.push({ x: inner + radR * Math.sin(s), y: radR * (1 - Math.cos(s)), t: t + radR * s });
        }
        t += radR * sweep;
        const p = path.at(-1);
        const vx = Math.cos(sweep), vy = Math.sin(sweep);
        path.push({ x: p.x + vx * 0.48, y: p.y + vy * 0.48, t: t + 0.48 });
        return {
            path, confined: false, tangent: false, rCrit, rhoMax, alpha, sweep,
            circle: { x: inner, y: radR, r: radR }, touch: null,
        };
    }

    const sweep = PI + 2 * alpha;
    const steps = Math.max(36, Math.ceil(sweep * 26));
    const sMax = PI / 2 + alpha;
    const touch = tangent ? { x: inner + radR * Math.sin(sMax), y: radR * (1 - Math.cos(sMax)) } : null;
    let baseAngle = 0;
    for (let k = 0; k < petals; k++) {
        const ca = Math.cos(baseAngle), sa = Math.sin(baseAngle);
        for (let i = 1; i <= steps; i++) {
            const s = sweep * i / steps;
            const lx = inner + radR * Math.sin(s);
            const ly = radR * (1 - Math.cos(s));
            path.push({ x: lx * ca - ly * sa, y: lx * sa + ly * ca, t: t + radR * s });
        }
        t += radR * sweep;
        baseAngle += 2 * alpha + PI;
        const nx = inner * Math.cos(baseAngle), ny = inner * Math.sin(baseAngle);
        if (k < petals - 1) {
            path.push({ x: 0, y: 0, t: t + inner });
            path.push({ x: nx, y: ny, t: t + 2 * inner });
            t += 2 * inner;
        } else {
            path.push({ x: 0, y: 0, t: t + inner });
            t += inner;
        }
    }
    return {
        path, confined: true, tangent, rCrit, rhoMax, alpha, sweep,
        circle: { x: inner, y: radR, r: radR }, touch,
    };
}

export const ringConfinementScene = {
    title: "磁约束（环形磁场）：临界相切与花瓣往复轨道",
    explanation: "内半径 R₁、外半径 R₂ 的同心环形磁场（B 向里）包围着中心无场空腔。粒子从圆心 O 径向射入环区，最远距圆心 √(R₁²+r²)+r。当 r ≤ (R₂²−R₁²)/(2R₂) 时粒子无法穿出外圆，将沿径向折返穿过圆心并不断重复花瓣形约束轨道。",
    hint: "依次点击「三叶闭合约束」「临界相切」「穿透逸出」：当 R₁=0.5R₂ 时，临界半径 r = 0.375R₂（构成 3-4-5 直角三角形 OC = 0.625R₂）。",
    controls: [
        { id: "radiusRatio", label: "轨迹半径 r / R₂", min: 0.14, max: 0.62, step: 0.005, value: 0.375 },
        { id: "innerRatio", label: "内圆半径 R₁ / R₂", min: 0.35, max: 0.7, step: 0.01, value: 0.5 },
    ],
    presets: [
        { label: "三叶闭合约束", values: { radiusRatio: 0.289, innerRatio: 0.5 } },
        { label: "临界相切（0.375）", values: { radiusRatio: 0.375, innerRatio: 0.5 } },
        { label: "穿透外圆逸出", values: { radiusRatio: 0.48, innerRatio: 0.5 } },
        { label: "窄环约束（R₁=0.65）", values: { radiusRatio: 0.285, innerRatio: 0.65 } },
    ],
    create(params = {}) {
        const r1 = clamp(Number(params.innerRatio ?? 0.5), 0.35, 0.7);
        const r = clamp(Number(params.radiusRatio ?? 0.375), 0.14, 0.62);
        const isClover = Math.abs(r - r1 / Math.sqrt(3)) < 0.006;
        const mainSol = traceRingConfinement(r, r1, isClover ? 3 : 4);
        const mainP = { ...mainSol, main: true, color: "#fbbf24" };
        const particles = [mainP];
        if (!mainSol.confined) {
            const critP = { ...traceRingConfinement(mainSol.rCrit, r1, 1), main: false, color: "#67e8f9" };
            particles.unshift(critP);
        }
        const lines = [
            { kind: "guide", points: [[0, 0], [r1, 0], [r1, r], [0, 0]] },
        ];
        const labels = [
            { x: -0.09, y: -0.09, text: "O", color: "#4ade80" },
            { x: r1 + 0.07, y: -0.1, text: "R₁", color: "#93c5fd" },
            { x: 0.88, y: -0.62, text: "R₂", color: "#c4b5fd" },
            { x: -0.76, y: 0.45, text: "环形磁场 ⊗", color: "#c4b5fd" },
        ];
        if (mainSol.touch) labels.push({ x: mainSol.touch.x * 1.12, y: mainSol.touch.y * 1.12, text: "临界切点", color: "#fb7185" });
        return {
            view: [-1.32, -1.22, 1.38, 1.24],
            fields: [{ kind: "annulus", center: [0, 0], innerRadius: r1, outerRadius: 1, direction: -1 }],
            lines, labels, particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.3,
            metrics: [
                ["临界半径 r_c / R₂", fmt(mainSol.rCrit, 3)],
                ["最远距圆心 ρ_max", `${fmt(mainSol.rhoMax, 3)} R₂`],
                ["约束状态", mainSol.tangent ? "外圆临界相切（约束）" : mainSol.confined ? "完全约束（往复花瓣）" : "穿出外圆（逸出）"],
                ["单次环内偏转角", `${fmt(deg(mainSol.sweep), 1)}°`],
            ],
            status: mainSol.tangent
                ? `临界相切：r = (R₂²−R₁²)/(2R₂) = ${fmt(mainSol.rCrit, 3)} R₂，粒子轻触外圆后折返被完美约束。`
                : mainSol.confined
                    ? isClover
                        ? "特殊周期解：α = 30°（r = R₁/√3），粒子 3 次折返后精确闭合形成三叶花瓣轨道！"
                        : `完全磁约束：最大径向距离 ${fmt(mainSol.rhoMax, 3)} R₂ < R₂，粒子永久在空腔与环区往复。`
                    : `超出临界半径（r > ${fmt(mainSol.rCrit, 3)} R₂），粒子穿透外圆逸出（青色虚线为临界相切轨迹）。`,
        };
    },
};

/** 12. 磁覆盖：mode=0 为半平面点源全向扫掠包络覆盖（面积 3πr²/2）；mode=1 为定偏转角最小圆形/矩形磁场覆盖面积。 */
export function coverageMetrics(mode = 0, paramDeg = 180) {
    if (mode === 0) {
        const span = clamp(paramDeg, 30, 180);
        const q2Angle = Math.min(span, 90) * PI / 180;
        const area = 0.5 * PI + 2 * q2Angle;
        return { mode: 0, span, area, maxRadius: 2 };
    }
    const th = clamp(paramDeg, 30, 150) * PI / 180;
    const half = th / 2;
    const rMinCircle = Math.sin(half);
    const areaCircle = PI * rMinCircle * rMinCircle;
    const chord = 2 * rMinCircle;
    const sagitta = 1 - Math.cos(half);
    const areaRect = chord * sagitta;
    return { mode: 1, theta: th, rMinCircle, areaCircle, chord, sagitta, areaRect };
}

function buildEnvelopePolygon(spanDeg) {
    const pts = [];
    // Q1 right semicircle centered at (0, 1), r = 1, from (0, 0) up to (0, 2)
    for (let i = 0; i <= 36; i++) {
        const a = -PI / 2 + PI * i / 36;
        pts.push([Math.cos(a), 1 + Math.sin(a)]);
    }
    // Q2 outer envelope of radius 2 from angle 90° to 90° + min(spanDeg, 90)°
    const maxA = PI / 2 + Math.min(spanDeg, 90) * PI / 180;
    for (let i = 1; i <= 36; i++) {
        const a = PI / 2 + (maxA - PI / 2) * i / 36;
        pts.push([2 * Math.cos(a), 2 * Math.sin(a)]);
    }
    // Close back along the last trajectory arc to (0, 0) if spanDeg < 90
    if (spanDeg < 90) {
        const th = spanDeg * PI / 180;
        const cx = -Math.sin(th), cy = Math.cos(th);
        const startA = Math.atan2(2 * Math.cos(th) - cy, -2 * Math.sin(th) - cx);
        const endA = Math.atan2(-cy, -cx);
        let diff = endA - startA;
        if (diff < 0) diff += TAU;
        for (let i = 1; i <= 24; i++) {
            const a = startA + diff * i / 24;
            pts.push([cx + Math.cos(a), cy + Math.sin(a)]);
        }
    } else {
        pts.push([-2, 0], [0, 0]);
    }
    return pts;
}

function buildSweepCoverage(spanDeg) {
    const span = clamp(spanDeg, 30, 180);
    const n = 9;
    const palette = ["#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fbbf24", "#67e8f9", "#c084fc", "#fb923c", "#4ade80"];
    const particles = Array.from({ length: n }, (_, i) => {
        const thDeg = span * i / (n - 1);
        const th = thDeg * PI / 180;
        const cx = -Math.sin(th), cy = Math.cos(th);
        const sweep = thDeg < 1e-3 ? TAU : 2 * (PI - th);
        const phi0 = Math.atan2(-cy, -cx);
        const steps = Math.max(24, Math.ceil(sweep * 24));
        const path = Array.from({ length: steps + 1 }, (_, k) => {
            const s = sweep * k / steps;
            return { x: cx + Math.cos(phi0 + s), y: cy + Math.sin(phi0 + s), t: s };
        });
        const main = i === Math.floor(n / 2);
        return { path, main, color: main ? "#fbbf24" : palette[i % palette.length], circle: { x: cx, y: cy, r: 1 } };
    });
    const m = coverageMetrics(0, span);
    return {
        view: [-2.35, -0.45, 1.48, 2.38],
        fields: [{ kind: "magnetic", points: [[-2.35, 0], [1.48, 0], [1.48, 2.38], [-2.35, 2.38]], direction: -1 }],
        overlays: [{ kind: "coverage", points: buildEnvelopePolygon(span) }],
        lines: [
            { kind: "boundary", points: [[-2.35, 0], [1.48, 0]] },
            { kind: "guide", points: [[0, 0], [-2, 0]] },
            { kind: "guide", points: [[0, 0], [0, 2]] },
        ],
        labels: [
            { x: 0.08, y: -0.18, text: "O（点源）", color: "#4ade80" },
            { x: -1.35, y: 1.58, text: "2r 包络圆", color: "#c084fc" },
            { x: 0.96, y: 1.72, text: "r 半圆", color: "#38bdf8" },
            { x: -1.95, y: -0.18, text: "−2r", color: "#93c5fd" },
        ],
        particles,
        duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
        metrics: [
            ["发射张角范围", `0°–${fmt(span, 0)}°`],
            ["最大径向跨度", "2r（包络半径）"],
            ["有效覆盖面积", span >= 90 ? "1.5π r² ≈ 4.712 r²" : `${fmt(m.area, 3)} r²`],
            ["几何拆解", span >= 90 ? "右半圆(½πr²) + 左1/4大圆(πr²)" : "右半圆 + 扫掠扇形区"],
        ],
        status: span >= 90
            ? "张角 ≥ 90° 即达完整覆盖：阴影面积 S = ½πr² + ¼π(2r)² = 3πr²/2！"
            : `当前张角 0°–${fmt(span, 0)}°，增大张角至 90° 以上可完全填满 3πr²/2 区域。`,
    };
}

function buildMinFieldCoverage(thetaDeg) {
    const m = coverageMetrics(1, thetaDeg);
    const th = m.theta, half = th / 2;
    // Center arc symmetrically around bottom: C = (0, 1), A at (-sin(half), 1-cos(half)), P at (+sin(half), 1-cos(half))
    const ax = -Math.sin(half), ay = 1 - Math.cos(half);
    const px = Math.sin(half), py = ay;
    const pre = 0.42;
    const vxIn = Math.cos(half), vyIn = -Math.sin(half);
    const vxOut = Math.cos(half), vyOut = Math.sin(half);
    const path = [{ x: ax - vxIn * pre, y: ay - vyIn * pre, t: 0 }];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
        const phi = -PI / 2 - half + th * i / steps;
        path.push({ x: Math.cos(phi), y: 1 + Math.sin(phi), t: pre + th * i / steps });
    }
    const end = path.at(-1);
    path.push({ x: end.x + vxOut * pre, y: end.y + vyOut * pre, t: end.t + pre });
    const rectPts = [[ax, 0], [px, 0], [px, ay], [ax, ay]];
    return {
        view: [-1.58, -0.92, 1.58, 1.48],
        fields: [{ kind: "magnetic", center: [0, ay], radius: m.rMinCircle, direction: -1 }],
        overlays: [{ kind: "coverage", points: rectPts }],
        lines: [
            { kind: "chord", points: [[ax, ay], [px, py]] },
            { kind: "guide", points: [[0, 1], [ax, ay]] },
            { kind: "guide", points: [[0, 1], [px, py]] },
            { kind: "rectOutline", points: [...rectPts, rectPts[0]] },
        ],
        labels: [
            { x: ax - 0.14, y: ay + 0.12, text: "A", color: "#4ade80" },
            { x: px + 0.14, y: py + 0.12, text: "P", color: "#fb7185" },
            { x: 0, y: 1.14, text: "C（轨心）", color: "#38bdf8" },
            { x: 0, y: ay - m.rMinCircle - 0.15, text: "最小圆磁场（弦 AP 为直径）", color: "#c4b5fd" },
        ],
        particles: [{ path, main: true, color: "#fbbf24", circle: { x: 0, y: 1, r: 1 } }],
        duration: path.at(-1).t + 0.25,
        metrics: [
            ["目标偏转角 θ", `${fmt(thetaDeg, 0)}°`],
            ["最小圆磁场半径", `${fmt(m.rMinCircle, 3)} r`],
            ["最小圆磁场面积", `${fmt(m.areaCircle, 3)} r²`],
            ["最小矩形磁场面积", `${fmt(m.areaRect, 3)} r²`],
        ],
        status: `定偏转角 ${fmt(thetaDeg, 0)}°：最小圆以弦 AP 为直径（S = πr²sin²(θ/2)），最小矩形紧贴弦与弧顶（S = ${fmt(m.areaRect, 3)} r²）。`,
    };
}

export const magneticCoverageScene = {
    title: "磁覆盖：轨迹扫掠包络与最小磁场面积",
    explanation: "「磁覆盖」涵盖两类高频压轴题：① 边界点源发射同速粒子在半平面磁场中扫过的最大区域（右半圆 ½πr² 与左四分之一 2r 大圆 πr² 拼成 3πr²/2）；② 给定偏转角 θ 时，恰好罩住圆弧轨迹的最小圆形磁场（以弦为直径）与最小矩形磁场。",
    hint: "先在「点源扫掠覆盖」下拖动发射张角观察阴影如何填满 3πr²/2，再切换「最小磁场面积」调节偏转角比较圆与矩形的最小面积。",
    controls: [
        { id: "coverageMode", label: "模式（0 扫掠覆盖 · 1 最小面积）", min: 0, max: 1, step: 1, value: 0 },
        { id: "angleParam", label: "张角 / 偏转角", min: 30, max: 180, step: 5, value: 180, unit: "°" },
    ],
    presets: [
        { label: "完整扫掠（3πr²/2）", values: { coverageMode: 0, angleParam: 180 } },
        { label: "60° 扇形扫掠", values: { coverageMode: 0, angleParam: 60 } },
        { label: "最小面积（偏转 90°）", values: { coverageMode: 1, angleParam: 90 } },
        { label: "最小面积（偏转 120°）", values: { coverageMode: 1, angleParam: 120 } },
    ],
    create(params = {}) {
        const mode = Number(params.coverageMode ?? 0) >= 0.5 ? 1 : 0;
        const angle = Number(params.angleParam ?? (mode === 0 ? 180 : 90));
        return mode === 0 ? buildSweepCoverage(angle) : buildMinFieldCoverage(clamp(angle, 30, 150));
    },
};
