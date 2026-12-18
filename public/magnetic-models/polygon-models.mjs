const PI = Math.PI;
const EPS = 1e-9;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rad = (deg) => deg * PI / 180;
const deg = (r) => r * 180 / PI;
const fmt = (v, n = 2) => Number(v.toFixed(n)).toString();

function sampleArc(cx, cy, r, phi0, sweep, t0 = 0, n = 96) {
    const steps = Math.max(16, Math.ceil(Math.abs(sweep) * n / PI));
    return Array.from({ length: steps + 1 }, (_, i) => {
        const s = sweep * i / steps;
        const phi = phi0 + s;
        return { x: cx + r * Math.cos(phi), y: cy + r * Math.sin(phi), t: t0 + s };
    });
}

function appendDrift(path, vx, vy, dt) {
    if (dt <= EPS) return;
    const p = path.at(-1);
    path.push({ x: p.x + vx * dt, y: p.y + vy * dt, t: p.t + dt });
}

/** 4. 正方形磁场：0<=x<=1, 0<=y<=1，从左边 (0, h) 水平向右射入，B ⊗ 向里。 */
export function squareFieldExit(r, h = 0.5) {
    const radR = clamp(r, 0.14, 2.4);
    const entryH = clamp(h, 0.05, 0.85);
    const cx = 0, cy = entryH + radR, phi0 = -PI / 2;
    const rem = 1 - entryH;
    const rCornerD = rem / 2;
    const rCornerC = (1 + rem * rem) / (2 * rem);
    let edge, sweep;
    if (radR <= rCornerD + 1e-4) {
        edge = Math.abs(radR - rCornerD) <= 1e-4 ? "D" : "AD";
        sweep = PI;
    } else if (radR <= rCornerC + 1e-4) {
        edge = Math.abs(radR - rCornerC) <= 1e-4 ? "C" : "CD";
        sweep = Math.acos(clamp(1 - rem / radR, -1, 1));
    } else {
        edge = "BC";
        sweep = Math.asin(clamp(1 / radR, -1, 1));
    }
    const xExit = radR * Math.sin(sweep);
    const yExit = entryH + radR * (1 - Math.cos(sweep));
    return {
        cx, cy, r: radR, h: entryH, phi0, sweep, edge, rCornerD, rCornerC,
        xExit, yExit, vxOut: Math.cos(sweep), vyOut: Math.sin(sweep),
    };
}

function squareParticle(r, h, color, main = false) {
    const sol = squareFieldExit(r, h);
    const pre = 0.35, speed = sol.r;
    const path = [{ x: -speed * pre, y: sol.h, t: 0 }];
    path.push(...sampleArc(sol.cx, sol.cy, sol.r, sol.phi0, sol.sweep, pre));
    appendDrift(path, sol.vxOut * speed, sol.vyOut * speed, 0.38);
    return { path, color, main, circle: { x: sol.cx, y: sol.cy, r: sol.r }, meta: sol };
}

export const squareFieldScene = {
    title: "正方形磁场：三边出射与双拐角临界",
    explanation: "粒子垂直 AD 边射入边长为 L 的正方形磁场（B 向里）。从 AD 中点入射时：r ≤ L/4 从 AD 边半圆返回（最长时间 π/ω）；L/4 < r < 5L/4 从顶边 CD 出射；r = 5L/4 恰好过顶点 C（构成 3-4-5 直角三角形）；r > 5L/4 从右边 BC 穿出。",
    hint: "先依次点击「AD 边返回」「过 D 点」「过 C 点」「BC 边穿出」，再尝试拖动入射高度 h/L 观察两个临界半径如何变化。",
    controls: [
        { id: "radiusRatio", label: "半径比 r / L", min: 0.16, max: 2.1, step: 0.01, value: 0.65 },
        { id: "entryHeight", label: "入射高度 h / L", min: 0.1, max: 0.8, step: 0.01, value: 0.5 },
    ],
    presets: [
        { label: "AD 折返（0.20L）", values: { radiusRatio: 0.2, entryHeight: 0.5 } },
        { label: "临界过 D（0.25L）", values: { radiusRatio: 0.25, entryHeight: 0.5 } },
        { label: "临界过 C（1.25L）", values: { radiusRatio: 1.25, entryHeight: 0.5 } },
        { label: "BC 穿出（1.75L）", values: { radiusRatio: 1.75, entryHeight: 0.5 } },
    ],
    create(params = {}) {
        const r = clamp(Number(params.radiusRatio ?? 0.65), 0.16, 2.1);
        const h = clamp(Number(params.entryHeight ?? 0.5), 0.1, 0.8);
        const mainP = squareParticle(r, h, "#fbbf24", true);
        const sol = mainP.meta;
        const refs = [sol.rCornerD, (sol.rCornerD + sol.rCornerC) * 0.5, sol.rCornerC]
            .filter((v) => v >= 0.15 && v <= 2.2 && Math.abs(v - r) > 0.03);
        const colors = ["#67e8f9", "#c084fc", "#4ade80"];
        const particles = [...refs.map((rv, i) => squareParticle(rv, h, colors[i], false)), mainP];
        return {
            view: [-0.62, -0.24, 1.58, 1.62],
            fields: [{ kind: "magnetic", points: [[0, 0], [1, 0], [1, 1], [0, 1]], direction: -1 }],
            lines: [
                { kind: "boundary", points: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]] },
                { kind: "guide", points: [[0, h], [0, Math.min(1.52, sol.cy)]] },
                { kind: "guide", points: [[sol.cx, sol.cy], [sol.xExit, sol.yExit]] },
            ],
            labels: [
                { x: -0.07, y: -0.09, text: "A", color: "#93c5fd" },
                { x: 1.07, y: -0.09, text: "B", color: "#93c5fd" },
                { x: 1.08, y: 1.08, text: "C", color: "#93c5fd" },
                { x: -0.08, y: 1.08, text: "D", color: "#93c5fd" },
                { x: -0.14, y: h, text: "M", color: "#4ade80" },
                { x: 0.72, y: 0.18, text: "B ⊗ 向里", color: "#c4b5fd" },
            ],
            particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
            metrics: [
                ["出射位置", sol.edge.length === 1 ? `拐角 ${sol.edge}` : `${sol.edge} 边`],
                ["偏转角 α", `${fmt(deg(sol.sweep), 1)}°`],
                ["在场时间 t", `${fmt(sol.sweep, 3)} / ω`],
                ["D / C 临界半径", `${fmt(sol.rCornerD, 2)}L / ${fmt(sol.rCornerC, 2)}L`],
            ],
            status: sol.edge === "D"
                ? `临界过顶点 D：半圆偏转 180°，此时 r = ${fmt(sol.rCornerD, 2)} L。`
                : sol.edge === "C"
                    ? `临界过顶点 C：r = ${fmt(sol.rCornerC, 2)} L，偏转角 ${fmt(deg(sol.sweep), 1)}°。`
                    : `粒子从 ${sol.edge} 边出射，偏转角 ${fmt(deg(sol.sweep), 1)}°。`,
        };
    },
};

/** 5. 等边三角形磁场：A(0,0), B(1,0), C(0.5, √3/2)，从 A 以仰角 alpha (0°沿AB) 射入，B ⊗ 向里。 */
export function triangleFieldExit(r, alpha = 0) {
    const radR = clamp(r, 0.16, 2.5);
    const a = clamp(alpha, 0, rad(52));
    const cx = -radR * Math.sin(a);
    const cy = radR * Math.cos(a);
    const phi0 = a - PI / 2;
    const sAC = 2 * PI / 3 - 2 * a;
    const rCritC = 1 / (2 * Math.sin(PI / 3 - a));
    let edge, sweep;
    if (radR <= rCritC + 1e-4) {
        edge = Math.abs(radR - rCritC) <= 1e-4 ? "C" : "AC";
        sweep = sAC;
    } else {
        edge = "BC";
        const rhs = Math.cos(a + PI / 3) - Math.sqrt(3) / (2 * radR);
        sweep = Math.acos(clamp(rhs, -1, 1)) - (a + PI / 3);
    }
    const phiEnd = phi0 + sweep;
    const xExit = cx + radR * Math.cos(phiEnd);
    const yExit = cy + radR * Math.sin(phiEnd);
    const vxOut = Math.cos(a + sweep), vyOut = Math.sin(a + sweep);
    return { cx, cy, r: radR, a, phi0, sweep, edge, rCritC, xExit, yExit, vxOut, vyOut };
}

function triangleParticle(r, alpha, color, main = false) {
    const sol = triangleFieldExit(r, alpha);
    const pre = 0.3, speed = sol.r;
    const vx = Math.cos(sol.a), vy = Math.sin(sol.a);
    const path = [{ x: -vx * speed * pre, y: -vy * speed * pre, t: 0 }];
    path.push(...sampleArc(sol.cx, sol.cy, sol.r, sol.phi0, sol.sweep, pre));
    appendDrift(path, sol.vxOut * speed, sol.vyOut * speed, 0.36);
    return { path, color, main, circle: { x: sol.cx, y: sol.cy, r: sol.r }, meta: sol };
}

export const triangleFieldScene = {
    title: "等边三角形磁场：等时出射与临界顶点",
    explanation: "正三角形磁场边长为 a（B 向里），粒子从顶点 A 以与 AB 夹角 α 射入。当 r ≤ a / [2 sin(60°−α)] 时，所有粒子均从 AC 边射出且圆心角恒为 120°−2α（与速率无关，等时出射！）；超过临界半径则从 BC 边射出。",
    hint: "先保持 α = 0°（沿 AB 入射），对比 r < a/√3（120° 等时）、r = a/√3（过顶点 C）和 r = √3a（垂直 BC 穿出），再切换沿角平分线 30° 入射。",
    controls: [
        { id: "radiusRatio", label: "半径比 r / a", min: 0.2, max: 2.1, step: 0.01, value: 0.58 },
        { id: "entryAngle", label: "与 AB 夹角 α", min: 0, max: 50, step: 1, value: 0, unit: "°" },
    ],
    presets: [
        { label: "AC 边 120° 等时", values: { radiusRatio: 0.36, entryAngle: 0 } },
        { label: "过顶点 C（a/√3）", values: { radiusRatio: 0.58, entryAngle: 0 } },
        { label: "垂直 BC（√3a）", values: { radiusRatio: 1.73, entryAngle: 0 } },
        { label: "角平分线 30°", values: { radiusRatio: 0.65, entryAngle: 30 } },
    ],
    create(params = {}) {
        const r = clamp(Number(params.radiusRatio ?? 0.58), 0.2, 2.1);
        const alphaDeg = clamp(Number(params.entryAngle ?? 0), 0, 50);
        const a = rad(alphaDeg);
        const H = Math.sqrt(3) / 2;
        const mainP = triangleParticle(r, a, "#fbbf24", true);
        const sol = mainP.meta;
        const refs = [0.6 * sol.rCritC, sol.rCritC, 1.55 * sol.rCritC]
            .filter((v) => v >= 0.18 && v <= 2.2 && Math.abs(v - r) > 0.04);
        const colors = ["#67e8f9", "#c084fc", "#4ade80"];
        const particles = [...refs.map((rv, i) => triangleParticle(rv, a, colors[i], false)), mainP];
        return {
            view: [-0.55, -0.26, 1.48, 1.38],
            fields: [{ kind: "magnetic", points: [[0, 0], [1, 0], [0.5, H]], direction: -1 }],
            lines: [
                { kind: "boundary", points: [[0, 0], [1, 0], [0.5, H], [0, 0]] },
                { kind: "guide", points: [[0, 0], [sol.cx, sol.cy]] },
                { kind: "guide", points: [[sol.cx, sol.cy], [sol.xExit, sol.yExit]] },
            ],
            labels: [
                { x: -0.07, y: -0.09, text: "A", color: "#4ade80" },
                { x: 1.07, y: -0.09, text: "B", color: "#93c5fd" },
                { x: 0.5, y: H + 0.1, text: "C", color: "#93c5fd" },
                { x: 0.5, y: 0.25, text: "B ⊗ 向里", color: "#c4b5fd" },
            ],
            particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
            metrics: [
                ["出射位置", sol.edge === "C" ? "顶点 C（临界）" : `${sol.edge} 边`],
                ["偏转角 θ", `${fmt(deg(sol.sweep), 1)}°`],
                ["在场时间 t", `${fmt(sol.sweep, 3)} / ω`],
                ["过 C 临界半径", `${fmt(sol.rCritC, 3)} a`],
            ],
            status: sol.edge === "C"
                ? `临界过顶点 C（r = ${fmt(sol.rCritC, 2)} a），偏转角 ${fmt(deg(sol.sweep), 1)}°。`
                : sol.edge === "AC"
                    ? `从 AC 边出射：只要 r ≤ ${fmt(sol.rCritC, 2)} a，偏转角恒为 ${fmt(120 - 2 * alphaDeg, 0)}°（等时）。`
                    : `半径大于临界值，粒子从 BC 边穿出，偏转角 ${fmt(deg(sol.sweep), 1)}°。`,
        };
    },
};
