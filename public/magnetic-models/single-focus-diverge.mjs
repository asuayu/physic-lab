const TAU = Math.PI * 2;
const PI = Math.PI;
const EPS = 1e-9;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rad = (d) => d * PI / 180;
const deg = (r) => r * 180 / PI;
const wrap = (a) => ((a % TAU) + TAU) % TAU;
const fmt = (v, n = 2) => Number(v.toFixed(n)).toString();
const PALETTE = ["#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#fb923c", "#67e8f9", "#c084fc", "#facc15"];

function sampleArcV1(cx, cy, r, phi0, omega, sweep, t0) {
    const steps = Math.max(20, Math.ceil(sweep * 32));
    return Array.from({ length: steps + 1 }, (_, i) => {
        const s = sweep * i / steps;
        const phi = phi0 + omega * s;
        return { x: cx + r * Math.cos(phi), y: cy + r * Math.sin(phi), t: t0 + r * s };
    });
}

/** 9. 磁汇聚：平行粒子束沿 +x 射入单位圆磁场（B ⊗ 向里），r = r/R。 */
export function traceSingleFocus(y0, r = 1) {
    const yIn = clamp(y0, -0.92, 0.92);
    const radR = clamp(r, 0.5, 2.0);
    const xIn = -Math.sqrt(Math.max(0, 1 - yIn * yIn));
    const cx = xIn, cy = yIn + radR;
    const ux = 0, uy = -radR;
    const dot = cx * ux + cy * uy;
    const cross = cx * uy - cy * ux;
    const psi = Math.atan2(cross, dot);
    const sweep = wrap(-2 * psi);
    const phi0 = -PI / 2;
    const phiEnd = phi0 + sweep;
    const xExit = cx + radR * Math.cos(phiEnd);
    const yExit = cy + radR * Math.sin(phiEnd);
    const vxOut = Math.cos(sweep), vyOut = Math.sin(sweep);
    const xStart = -1.65;
    const tPre = Math.max(0, xIn - xStart);
    const path = [{ x: xStart, y: yIn, t: 0 }];
    path.push(...sampleArcV1(cx, cy, radR, phi0, 1, sweep, tPre));
    const pEnd = path.at(-1);
    const driftT = 0.72;
    path.push({ x: pEnd.x + vxOut * driftT, y: pEnd.y + vyOut * driftT, t: pEnd.t + driftT });
    return {
        path, circle: { x: cx, y: cy, r: radR },
        entry: { x: xIn, y: yIn }, exit: { x: xExit, y: yExit },
        sweep, vxOut, vyOut,
    };
}

export const singleFocusScene = {
    title: "磁汇聚（磁聚焦）：平行入射、汇聚一点",
    explanation: "一束平行同速带电粒子沿 +x 射入半径为 R 的圆形匀强磁场（B 向里）。当轨迹半径 r = R 时，场心 O、入射点 P、轨心 C、顶点 F 构成边长为 R 的菱形，所有粒子必从磁场边界同一点 F(0, R) 射出（磁聚焦）！改变 r/R 则不再汇聚。",
    hint: "先在 r/R = 1.00 下观察菱形几何辅助线与所有粒子在 F 点会聚；再切换到 r/R = 0.72 或 1.40 对比散焦效果。",
    controls: [
        { id: "radiusRatio", label: "半径比 r / R", min: 0.6, max: 1.75, step: 0.01, value: 1.0 },
        { id: "beamCount", label: "粒子束条数", min: 3, max: 9, step: 2, value: 7 },
    ],
    presets: [
        { label: "精确聚焦（r = R）", values: { radiusRatio: 1.0, beamCount: 7 } },
        { label: "小半径失焦（0.72R）", values: { radiusRatio: 0.72, beamCount: 7 } },
        { label: "大半径失焦（1.40R）", values: { radiusRatio: 1.4, beamCount: 7 } },
    ],
    create(params = {}) {
        const r = clamp(Number(params.radiusRatio ?? 1.0), 0.6, 1.75);
        const n = clamp(2 * Math.round(((Number(params.beamCount) || 7) - 1) / 2) + 1, 3, 9);
        const focused = Math.abs(r - 1) < 1e-3;
        const particles = Array.from({ length: n }, (_, i) => {
            const frac = 2 * i / (n - 1) - 1;
            const y0 = 0.78 * frac;
            const main = i === Math.floor(n / 2);
            const tr = traceSingleFocus(y0, r);
            return { ...tr, main, color: main ? "#fbbf24" : PALETTE[i % PALETTE.length] };
        });
        const ref = particles[Math.max(0, Math.floor(n / 2) - 1)];
        const lines = [
            { kind: "guide", points: [[-1.65, 0], [1.15, 0]] },
            { kind: "guide", points: [[0, -1.05], [0, 1.45]] },
        ];
        if (focused) {
            lines.push(
                { kind: "rhombus", points: [[0, 0], [ref.entry.x, ref.entry.y], [ref.circle.x, ref.circle.y], [0, 1], [0, 0]] },
            );
        }
        const exits = particles.map((p) => p.exit);
        const spreadDist = Math.max(...exits.map((e) => Math.hypot(e.x - exits[0].x, e.y - exits[0].y)));
        return {
            view: [-1.85, -1.25, 1.75, 1.95],
            fields: [{ kind: "magnetic", center: [0, 0], radius: 1, direction: -1 }],
            lines,
            labels: [
                { x: 0.1, y: -0.1, text: "O", color: "#c4b5fd" },
                { x: 0.08, y: 1.15, text: focused ? "F（会聚点）" : "顶部边界", color: focused ? "#fb7185" : "#94a3b8" },
                { x: -1.45, y: 0.96, text: "平行粒子束 →", color: "#4ade80" },
                { x: 0.56, y: -0.58, text: "B ⊗ 向里", color: "#c4b5fd" },
            ],
            particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
            metrics: [
                ["半径比 r / R", fmt(r, 2)],
                ["出口聚集度", focused ? "完全汇聚于 F(0, R)" : `分散跨度 ${fmt(spreadDist, 2)} R`],
                ["中心射线偏转角", `${fmt(deg(particles[Math.floor(n / 2)].sweep), 1)}°`],
                ["几何判据", focused ? "OPCF 为边长 R 的菱形" : "r ≠ R 菱形闭合破坏"],
            ],
            status: focused
                ? "r = R：平行束经圆形磁场偏转后全部精确会聚于顶部边界点 F！"
                : `r = ${fmt(r, 2)} R ≠ R：各粒子出射点沿圆周分散，失去单点聚焦效应。`,
        };
    },
};

/** 10. 磁发散：从边界底点 A(0, -1) 以仰角 theta 射入单位圆磁场（B ⊙ 向外，顺时针），r = r/R。 */
export function traceSingleDiverge(theta, r = 1) {
    const th = clamp(theta, rad(15), rad(165));
    const radR = clamp(r, 0.5, 2.0);
    const vx = Math.cos(th), vy = Math.sin(th);
    const cx = radR * vy, cy = -1 - radR * vx;
    const ux = -cx, uy = -1 - cy;
    const dot = cx * ux + cy * uy;
    const cross = cx * uy - cy * ux;
    const psi = Math.atan2(cross, dot);
    const sweep = wrap(2 * psi);
    const phi0 = Math.atan2(uy, ux);
    const phiEnd = phi0 - sweep;
    const xExit = cx + radR * Math.cos(phiEnd);
    const yExit = cy + radR * Math.sin(phiEnd);
    const exitAngle = th - sweep;
    const vxOut = Math.cos(exitAngle), vyOut = Math.sin(exitAngle);
    const path = [{ x: 0, y: -1, t: 0 }];
    path.push(...sampleArcV1(cx, cy, radR, phi0, -1, sweep, 0));
    const pEnd = path.at(-1);
    const driftT = 1.15;
    path.push({ x: pEnd.x + vxOut * driftT, y: pEnd.y + vyOut * driftT, t: pEnd.t + driftT });
    return {
        path, circle: { x: cx, y: cy, r: radR },
        entry: { x: 0, y: -1 }, exit: { x: xExit, y: yExit },
        sweep, exitAngle, vxOut, vyOut,
    };
}

export const singleDivergeScene = {
    title: "磁发散：一点发射、平行出射（磁聚焦逆过程）",
    explanation: "从圆形磁场边界点 A(0, −R) 向场内不同方向发射速率相同的带电粒子（B 向外）。当回旋半径 r = R 时，由磁聚焦的时间反演对称性可知，场心 O、入射点 A、轨心 C 与出射点 P 构成菱形，所有粒子出射后速度完全水平平行！",
    hint: "保持 r/R = 1.00 并增大发射扇形半角，观察所有粒子出射后依然严格平行向右；再改变 r/R 对比平行度被破坏的效果。",
    controls: [
        { id: "radiusRatio", label: "半径比 r / R", min: 0.6, max: 1.75, step: 0.01, value: 1.0 },
        { id: "spreadDeg", label: "扇形半角", min: 15, max: 65, step: 1, value: 50, unit: "°" },
    ],
    presets: [
        { label: "严格平行出射（r = R）", values: { radiusRatio: 1.0, spreadDeg: 50 } },
        { label: "大扇角平行（65°）", values: { radiusRatio: 1.0, spreadDeg: 65 } },
        { label: "偏转过小（1.45R）", values: { radiusRatio: 1.45, spreadDeg: 50 } },
        { label: "偏转过大（0.70R）", values: { radiusRatio: 0.7, spreadDeg: 50 } },
    ],
    create(params = {}) {
        const r = clamp(Number(params.radiusRatio ?? 1.0), 0.6, 1.75);
        const spread = clamp(Number(params.spreadDeg ?? 50), 15, 65);
        const n = 7;
        const parallel = Math.abs(r - 1) < 1e-3;
        const particles = Array.from({ length: n }, (_, i) => {
            const frac = 2 * i / (n - 1) - 1;
            const th = rad(90 + spread * frac);
            const main = i === Math.floor(n / 2);
            const tr = traceSingleDiverge(th, r);
            return { ...tr, main, color: main ? "#fbbf24" : PALETTE[i % PALETTE.length] };
        });
        const ref = particles[1];
        const lines = [
            { kind: "guide", points: [[0, -1.08], [0, 1.08]] },
            { kind: "guide", points: [[-1.08, 0], [2.25, 0]] },
        ];
        if (parallel) {
            lines.push({ kind: "rhombus", points: [[0, 0], [0, -1], [ref.circle.x, ref.circle.y], [ref.exit.x, ref.exit.y], [0, 0]] });
        }
        const angles = particles.map((p) => deg(p.exitAngle));
        const angSpread = Math.max(...angles) - Math.min(...angles);
        return {
            view: [-1.25, -1.35, 2.45, 1.38],
            fields: [{ kind: "magnetic", center: [0, 0], radius: 1, direction: 1 }],
            lines,
            labels: [
                { x: -0.11, y: 0.11, text: "O", color: "#c4b5fd" },
                { x: -0.14, y: -1.16, text: "A（点源）", color: "#4ade80" },
                { x: 1.85, y: 0.82, text: parallel ? "平行出射束 →" : "非平行出射", color: parallel ? "#4ade80" : "#fb7185" },
                { x: -0.52, y: 0.56, text: "B ⊙ 向外", color: "#c4b5fd" },
            ],
            particles,
            duration: Math.max(...particles.map((p) => p.path.at(-1).t)) + 0.25,
            metrics: [
                ["半径比 r / R", fmt(r, 2)],
                ["出射方向发散角", parallel ? "0°（严格平行）" : `${fmt(angSpread, 1)}°`],
                ["发射扇角范围", `±${fmt(spread, 0)}°`],
                ["几何判据", parallel ? "OACP 为菱形，出射全水平" : "r ≠ R 出射速度不再平行"],
            ],
            status: parallel
                ? "r = R：无论从 A 点以何方向射入，经圆形磁场后全部沿 +x 方向平行射出！"
                : `r = ${fmt(r, 2)} R ≠ R：出射速度方向张开 ${fmt(angSpread, 1)}°，破坏了平行出射条件。`,
        };
    },
};
