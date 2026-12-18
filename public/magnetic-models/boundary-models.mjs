const TAU = Math.PI * 2;
const PI = Math.PI;
const EPS = 1e-9;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rad = (deg) => deg * PI / 180;
const deg = (r) => r * 180 / PI;
const fmt = (v, n = 2) => Number(v.toFixed(n)).toString();

function sampleArc(cx, cy, r, phi0, omega, sweep, t0 = 0, n = 96) {
    const steps = Math.max(16, Math.ceil(Math.abs(sweep) * n / PI));
    return Array.from({ length: steps + 1 }, (_, i) => {
        const s = sweep * i / steps;
        const phi = phi0 + omega * s;
        return { x: cx + r * Math.cos(phi), y: cy + r * Math.sin(phi), t: t0 + s };
    });
}

function appendDrift(path, vx, vy, dt) {
    if (dt <= EPS) return;
    const p = path.at(-1);
    path.push({ x: p.x + vx * dt, y: p.y + vy * dt, t: p.t + dt });
}

/** 1. 直线边界：y >= 0 为匀强磁场，粒子从原点以仰角 theta 射入，半径 r = 1。 */
export function straightBoundaryExit(theta, dir = -1) {
    const th = clamp(theta, rad(10), rad(170));
    const omega = dir < 0 ? 1 : -1;
    const sweep = omega > 0 ? 2 * (PI - th) : 2 * th;
    const cx = -omega * Math.sin(th);
    const cy = omega * Math.cos(th);
    const phi0 = Math.atan2(-cy, -cx);
    const xExit = cx + Math.cos(phi0 + omega * sweep);
    const chord = Math.abs(xExit);
    const vxOut = Math.cos(th + omega * sweep);
    const vyOut = Math.sin(th + omega * sweep);
    return { cx, cy, r: 1, phi0, omega, sweep, xExit, yExit: 0, chord, vxOut, vyOut };
}

function straightParticle(theta, dir, color, main = false) {
    const sol = straightBoundaryExit(theta, dir);
    const pre = 0.55;
    const vx = Math.cos(theta), vy = Math.sin(theta);
    const path = [{ x: -vx * pre, y: -vy * pre, t: 0 }];
    const arc = sampleArc(sol.cx, sol.cy, 1, sol.phi0, sol.omega, sol.sweep, pre);
    path.push(...arc);
    appendDrift(path, sol.vxOut, sol.vyOut, 0.55);
    return {
        path, color, main,
        circle: { x: sol.cx, y: sol.cy, r: 1 },
        meta: sol,
    };
}

export const straightBoundaryScene = {
    title: "直线边界：对称进出与优劣弧互补",
    explanation: "粒子以与边界夹角 θ 射入半平面匀强磁场，出射角恒等于入射角 θ，弦长 L = 2r sinθ。改变磁场方向（或电荷符号）时，轨迹在优弧 2(π−θ) 与劣弧 2θ 间切换，两者圆心角之和恒为 2π。",
    hint: "先观察 35° 斜射时的优弧与劣弧对照，再切换到 90° 垂直入射看标准半圆，最后调节入射角验证进出对称与弦长公式。",
    controls: [
        { id: "entryAngle", label: "入射角 θ", min: 15, max: 165, step: 1, value: 35, unit: "°" },
        { id: "fieldDir", label: "磁场方向（−1 ⊗ 向里，+1 ⊙ 向外）", min: -1, max: 1, step: 2, value: 1 },
    ],
    presets: [
        { label: "35° 劣弧（⊙）", values: { entryAngle: 35, fieldDir: 1 } },
        { label: "35° 优弧（⊗）", values: { entryAngle: 35, fieldDir: -1 } },
        { label: "90° 垂直半圆", values: { entryAngle: 90, fieldDir: 1 } },
        { label: "145° 钝角入射", values: { entryAngle: 145, fieldDir: 1 } },
    ],
    create(params = {}) {
        const angleDeg = clamp(Number(params.entryAngle ?? 35), 15, 165);
        const dir = Number(params.fieldDir ?? 1) < 0 ? -1 : 1;
        const th = rad(angleDeg);
        const mainP = straightParticle(th, dir, "#fbbf24", true);
        const altP = straightParticle(th, -dir, "#67e8f9", false);
        const sol = mainP.meta;
        const compSweep = TAU - sol.sweep;
        const xmin = -2.45, xmax = 2.45, ymin = -0.82, ymax = 2.25;
        return {
            view: [xmin, ymin, xmax, ymax],
            fields: [{ kind: "magnetic", points: [[xmin, 0], [xmax, 0], [xmax, ymax], [xmin, ymax]], direction: dir }],
            lines: [
                { kind: "boundary", points: [[xmin, 0], [xmax, 0]] },
                { kind: "guide", points: [[sol.cx, sol.cy], [0, 0]] },
                { kind: "guide", points: [[sol.cx, sol.cy], [sol.xExit, 0]] },
                { kind: "chord", points: [[0, 0], [sol.xExit, 0]] },
            ],
            labels: [
                { x: 0, y: -0.18, text: "O（入射）", color: "#4ade80" },
                { x: sol.xExit, y: -0.18, text: "P（出射）", color: "#fb7185" },
                { x: sol.cx, y: sol.cy + (sol.cy >= 0 ? 0.16 : -0.16), text: "C", color: "#38bdf8" },
                { x: 1.95, y: 1.92, text: dir < 0 ? "B ⊗ 向里" : "B ⊙ 向外", color: "#c4b5fd" },
                { x: -1.85, y: -0.22, text: "无场区", color: "#94a3b8" },
            ],
            particles: [altP, mainP],
            duration: Math.max(mainP.path.at(-1).t, altP.path.at(-1).t) + 0.25,
            metrics: [
                ["入射/出射角 θ", `${fmt(angleDeg, 0)}°（对称）`],
                ["圆心角 α", `${fmt(deg(sol.sweep), 1)}°`],
                ["边界弦长 L", `${fmt(sol.chord, 3)} r`],
                ["在场时间 t", `${fmt(sol.sweep, 3)} / ω`],
                ["反向磁场圆心角", `${fmt(deg(compSweep), 1)}°（两角之和 360°）`],
            ],
            status: Math.abs(sol.sweep - PI) < 1e-3
                ? "垂直边界入射：轨迹恰好为半圆，圆心在边界上，弦长 L = 2r。"
                : sol.sweep < PI
                    ? `劣弧偏转 ${fmt(deg(sol.sweep), 1)}°（青色虚线为反向磁场时的优弧对照）。`
                    : `优弧偏转 ${fmt(deg(sol.sweep), 1)}°（青色虚线为反向磁场时的劣弧对照）。`,
        };
    },
};

/** 2. 条形磁场：0 <= x <= 1（宽度 d = 1），从原点以倾角 theta 射入，半径 r = r/d。 */
export function stripFieldExit(r, theta = 0, dir = -1) {
    const radR = clamp(r, 0.2, 2.6);
    const th = clamp(theta, rad(-70), rad(70));
    const omega = dir < 0 ? 1 : -1;
    const st = omega * th;
    const cx = -omega * radR * Math.sin(th);
    const cy = omega * radR * Math.cos(th);
    const phi0 = Math.atan2(-cy, -cx);
    const xMax = radR * (1 - Math.sin(st));
    const rCrit = 1 / (1 - Math.sin(st));
    const touchT = PI / 2 - st;
    const tangent = Math.abs(xMax - 1) < 3e-3;
    let edge, sweep, touch = null;
    if (xMax > 1 + 3e-3) {
        edge = "right";
        sweep = Math.asin(clamp(Math.sin(st) + 1 / radR, -1, 1)) - st;
    } else {
        edge = "left";
        sweep = PI - 2 * st;
        if (tangent) {
            const p = phi0 + omega * touchT;
            touch = { x: cx + radR * Math.cos(p), y: cy + radR * Math.sin(p), t: touchT };
        }
    }
    const phiEnd = phi0 + omega * sweep;
    const xExit = cx + radR * Math.cos(phiEnd);
    const yExit = cy + radR * Math.sin(phiEnd);
    const vxOut = Math.cos(th + omega * sweep);
    const vyOut = Math.sin(th + omega * sweep);
    return { cx, cy, r: radR, phi0, omega, sweep, edge, tangent, touch, rCrit, xExit, yExit, vxOut, vyOut };
}

function stripParticle(r, theta, dir, color, main = false) {
    const sol = stripFieldExit(r, theta, dir);
    const pre = 0.45;
    const vx = Math.cos(theta), vy = Math.sin(theta);
    const speed = sol.r;
    const path = [{ x: -vx * speed * pre, y: -vy * speed * pre, t: 0 }];
    const arc = sampleArc(sol.cx, sol.cy, sol.r, sol.phi0, sol.omega, sol.sweep, pre);
    path.push(...arc);
    appendDrift(path, sol.vxOut * speed, sol.vyOut * speed, 0.45);
    return { path, color, main, circle: { x: sol.cx, y: sol.cy, r: sol.r }, meta: sol };
}

export const stripFieldScene = {
    title: "条形磁场：临界相切、穿透与折返",
    explanation: "宽度为 d 的条形匀强磁场中，临界相切条件为 r(1 − sin θ) = d（θ 为入射速度与法线夹角，正射时 r = d）。小于临界半径则从原边折返，恰好相切时在右边界处速度竖直向上并最终回到左边界，大于临界半径则穿透右边界。",
    hint: "依次切换「折返」「临界相切」「穿透」，注意相同入射角下所有从左边界返回的粒子圆心角相等、在场时间完全相同！",
    controls: [
        { id: "radiusRatio", label: "半径比 r / d", min: 0.35, max: 2.2, step: 0.01, value: 1.0 },
        { id: "tiltAngle", label: "法线倾角 θ", min: -55, max: 55, step: 1, value: 0, unit: "°" },
    ],
    presets: [
        { label: "原边折返（r < d）", values: { radiusRatio: 0.65, tiltAngle: 0 } },
        { label: "临界相切（r = d）", values: { radiusRatio: 1.0, tiltAngle: 0 } },
        { label: "穿透右界（r > d）", values: { radiusRatio: 1.45, tiltAngle: 0 } },
        { label: "斜射临界（−30°）", values: { radiusRatio: 0.67, tiltAngle: -30 } },
    ],
    create(params = {}) {
        const r = clamp(Number(params.radiusRatio ?? 1.0), 0.35, 2.2);
        const tilt = clamp(Number(params.tiltAngle ?? 0), -55, 55);
        const th = rad(tilt);
        const mainP = stripParticle(r, th, -1, "#fbbf24", true);
        const sol = mainP.meta;
        const refs = [0.62 * sol.rCrit, sol.rCrit, 1.42 * sol.rCrit]
            .filter((v) => v >= 0.3 && v <= 2.3 && Math.abs(v - r) > 0.04);
        const colors = ["#67e8f9", "#c084fc", "#4ade80"];
        const particles = [...refs.map((rv, i) => stripParticle(rv, th, -1, colors[i], false)), mainP];
        const ymax = Math.max(2.35, sol.cy + sol.r + 0.35, sol.yExit + 0.55);
        const ymin = Math.min(-0.85, sol.yExit - 0.55);
        const lines = [
            { kind: "boundary", points: [[0, ymin], [0, ymax]] },
            { kind: "boundary", points: [[1, ymin], [1, ymax]] },
            { kind: "guide", points: [[sol.cx, sol.cy], [0, 0]] },
            { kind: "guide", points: [[sol.cx, sol.cy], [sol.xExit, sol.yExit]] },
            { kind: "dim", points: [[0, ymin + 0.24], [1, ymin + 0.24]] },
        ];
        const labels = [
            { x: -0.14, y: -0.12, text: "O", color: "#4ade80" },
            { x: 0.5, y: ymin + 0.12, text: "宽度 d", color: "#93c5fd" },
            { x: sol.cx, y: sol.cy, text: "C", color: "#38bdf8" },
            { x: 0.5, y: ymax - 0.18, text: "B ⊗ 向里", color: "#c4b5fd" },
        ];
        if (sol.touch) labels.push({ x: 1.18, y: sol.touch.y, text: "切点 T", color: "#fbbf24" });
        return {
            view: [-0.95, ymin, 2.05, ymax],
            fields: [{ kind: "magnetic", points: [[0, ymin], [1, ymin], [1, ymax], [0, ymax]], direction: -1 }],
            lines, labels, particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
            metrics: [
                ["临界半径 r_c / d", fmt(sol.rCrit, 3)],
                ["出射边界", sol.edge === "right" ? "右边界穿透" : sol.tangent ? "右界相切→左界返回" : "左边界折返"],
                ["偏转角 α", `${fmt(deg(sol.sweep), 1)}°`],
                ["在场时间 t", `${fmt(sol.sweep, 3)} / ω`],
                ["纵向位移 Δy", `${fmt(sol.yExit, 3)} d`],
            ],
            status: sol.tangent
                ? "临界相切：粒子擦过右边界后速度沿边界切向，继续在场内偏转并从左边界返回。"
                : sol.edge === "right"
                    ? `半径超过临界值（${fmt(sol.rCrit, 2)} d），粒子从右边界穿出，偏转角 ${fmt(deg(sol.sweep), 1)}°。`
                    : `半径小于临界值（${fmt(sol.rCrit, 2)} d），粒子从左边界原边折返，时间与速率无关。`,
        };
    },
};

/** 3. 圆形磁场：单位圆 R = 1，从 (-1, 0) 以偏离径向角 beta 射入，回旋半径 r = r/R。 */
export function circularFieldExit(r, beta = 0) {
    const radR = clamp(r, 0.25, 3.2);
    const b = clamp(beta, rad(-65), rad(65));
    const cx = -1 - radR * Math.sin(b);
    const cy = radR * Math.cos(b);
    const ux = -1 - cx, uy = -cy;
    const dot = cx * ux + cy * uy;
    const cross = cx * uy - cy * ux;
    const psi = Math.atan2(cross, dot);
    const sweep = ((-2 * psi) % TAU + TAU) % TAU;
    const phi0 = Math.atan2(uy, ux);
    const phiEnd = phi0 + sweep;
    const xExit = cx + radR * Math.cos(phiEnd);
    const yExit = cy + radR * Math.sin(phiEnd);
    const vxOut = Math.cos(b + sweep);
    const vyOut = Math.sin(b + sweep);
    const chord = Math.hypot(xExit + 1, yExit);
    const isRadial = Math.abs(b) < 1e-4;
    return { cx, cy, r: radR, phi0, sweep, xExit, yExit, vxOut, vyOut, chord, isRadial };
}

function circularParticle(r, beta, color, main = false) {
    const sol = circularFieldExit(r, beta);
    const pre = 0.55;
    const speed = sol.r;
    const vx = Math.cos(beta), vy = Math.sin(beta);
    const path = [{ x: -1 - vx * speed * pre, y: -vy * speed * pre, t: 0 }];
    path.push(...sampleArc(sol.cx, sol.cy, sol.r, sol.phi0, 1, sol.sweep, pre));
    appendDrift(path, sol.vxOut * speed, sol.vyOut * speed, 0.65);
    return { path, color, main, circle: { x: sol.cx, y: sol.cy, r: sol.r }, meta: sol };
}

export const circularFieldScene = {
    title: "圆形磁场：径向进径向出与对称偏转",
    explanation: "粒子沿半径方向射入圆形磁场时，必沿半径方向射出（「径向进、径向出」），且偏转角满足 tan(θ/2) = R/r。即使偏心斜射，出射速度与出射半径的夹角也恒等于入射偏角 β，连心线 OC 始终是轨迹弦 AP 的垂直平分线。",
    hint: "先在「径向入射」下切换 r = R（90°）、r = √3 R（60°）与 r = R/√3（120°），再调大偏离角 β 观察进出对称规律。",
    controls: [
        { id: "radiusRatio", label: "半径比 r / R", min: 0.35, max: 2.6, step: 0.01, value: 1.0 },
        { id: "offsetAngle", label: "偏离径向角 β", min: -55, max: 55, step: 1, value: 0, unit: "°" },
    ],
    presets: [
        { label: "径向 r = R（90°）", values: { radiusRatio: 1.0, offsetAngle: 0 } },
        { label: "径向 r = √3R（60°）", values: { radiusRatio: 1.73, offsetAngle: 0 } },
        { label: "径向 r = R/√3（120°）", values: { radiusRatio: 0.58, offsetAngle: 0 } },
        { label: "偏心入射（−30°）", values: { radiusRatio: 1.0, offsetAngle: -30 } },
    ],
    create(params = {}) {
        const r = clamp(Number(params.radiusRatio ?? 1.0), 0.35, 2.6);
        const betaDeg = clamp(Number(params.offsetAngle ?? 0), -55, 55);
        const beta = rad(betaDeg);
        const mainP = circularParticle(r, beta, "#fbbf24", true);
        const sol = mainP.meta;
        const refs = [0.58, 1.0, 1.73].filter((v) => Math.abs(v - r) > 0.05);
        const colors = ["#67e8f9", "#c084fc", "#4ade80"];
        const particles = [...refs.map((rv, i) => circularParticle(rv, beta, colors[i], false)), mainP];
        const lines = [
            { kind: "guide", points: [[0, 0], [-1, 0]] },
            { kind: "guide", points: [[0, 0], [sol.xExit, sol.yExit]] },
            { kind: "guide", points: [[0, 0], [sol.cx, sol.cy]] },
            { kind: "chord", points: [[-1, 0], [sol.xExit, sol.yExit]] },
        ];
        const labels = [
            { x: 0.11, y: -0.11, text: "O（场心）", color: "#c4b5fd" },
            { x: -1.18, y: -0.14, text: "A", color: "#4ade80" },
            { x: sol.xExit * 1.15, y: sol.yExit * 1.15, text: "P", color: "#fb7185" },
            { x: sol.cx, y: sol.cy + 0.14, text: "C", color: "#38bdf8" },
        ];
        return {
            view: [-2.15, -1.42, 1.85, 2.18],
            fields: [{ kind: "magnetic", center: [0, 0], radius: 1, direction: -1 }],
            lines, labels, particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
            metrics: [
                ["半径比 r / R", fmt(r, 2)],
                ["偏转角 θ", `${fmt(deg(sol.sweep), 1)}°`],
                ["在场时间 t", `${fmt(sol.sweep, 3)} / ω`],
                ["轨迹弦长 AP", `${fmt(sol.chord, 3)} R`],
                ["几何关系", sol.isRadial ? `径向进出：tan(θ/2) = ${fmt(1 / r, 2)}` : `进出与半径夹角均为 ${fmt(Math.abs(betaDeg), 0)}°`],
            ],
            status: sol.isRadial
                ? `径向入射：出射速度反向延长线必过圆心 O，偏转角 θ = 2 arctan(R/r) = ${fmt(deg(sol.sweep), 1)}°。`
                : `偏心角 β = ${fmt(betaDeg, 0)}°：连心线 OC 垂直平分弦 AP，出射偏角对称相等。`,
        };
    },
};
