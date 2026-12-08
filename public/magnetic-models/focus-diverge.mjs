// Figure geometry normalized by R and v0: t is measured in R/v0 = 1/ω0.
const TAU = 2 * Math.PI;
const EPS = 1e-9;
const A = { x: 0, y: -1 };
const palette = ['#67e8f9', '#a78bfa', '#38bdf8', '#f472b6', '#34d399', '#fb923c', '#a3e635', '#c4b5fd'];
const fmt = x => new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2}).format(x);
const between = (min, max, u) => Math.max(min, Math.min(max, u));
const wrap = x => ((x % TAU) + TAU) % TAU;

function stepPath(path, tMax, fn, subdivisions) {
    const t0 = path.at(-1).t;
    for (let i = 1; i <= subdivisions; ++i) {
        const t = tMax * i / subdivisions;
        path.push({...fn(t), t: t0 + t});
    }
}
function drift(path, vx, vy, duration) {
    if (duration <= EPS) return;
    const {x, y} = path.at(-1);
    stepPath(path, duration, t => ({x: x + vx * t, y: y + vy * t}), 1);
}

// The second intersection of the cyclotron circle with the unit field disk.
// Boundary tangency at the launch point is excluded; all supported launches are inward.
function bend(path, vx, vy, k) {
    const start = path.at(-1);
    const c = {x: start.x + vy / k, y: start.y - vx / k};
    const wx = start.x - c.x, wy = start.y - c.y;
    const dot = c.x * wx + c.y * wy, cross = c.x * wy - c.y * wx;
    const sweep = wrap(2 * Math.atan2(cross, dot));
    const duration = sweep / k;
    stepPath(path, duration, t => ({
        x: c.x + wx * Math.cos(k * t) + wy * Math.sin(k * t),
        y: c.y - wx * Math.sin(k * t) + wy * Math.cos(k * t)
    }), Math.max(20, Math.ceil(sweep * 25)));
    const tx = vx * Math.cos(sweep) + vy * Math.sin(sweep);
    const ty = -vx * Math.sin(sweep) + vy * Math.cos(sweep);
    return {vx: Math.abs(tx) < EPS ? 0 : tx, vy: Math.abs(ty) < EPS ? 0 : ty, duration, center: {...c, r: 1 / k}};
}
function driftToPlot(path, vx, vy, time = .55) {
    const {x, y} = path.at(-1);
    const limits = [time];
    if (vx > EPS) limits.push((3.38 - x) / vx);
    if (vx < -EPS) limits.push((-1.2 - x) / vx);
    if (vy > EPS) limits.push((1.29 - y) / vy);
    if (vy < -EPS) limits.push((-1.26 - y) / vy);
    drift(path, vx, vy, Math.max(0, Math.min(...limits)));
}

export function traceMagneticLens(angle, k = 1) {
    const path = [{...A, t: 0}];
    const first = bend(path, Math.cos(angle), Math.sin(angle), k);
    const p = {...path.at(-1)};
    const a = k / 4;
    const reachE = first.vx > EPS ? (1 - p.x) / first.vx : Infinity;
    const yE = p.y + reachE * first.vy;
    const events = {firstExit: p};
    const result = {path, circle: first.center, events, magneticTime: first.duration, electricTime: 0, outcome: 'miss-electric'};
    if (!Number.isFinite(reachE) || reachE < -EPS || Math.abs(yE) > 1 + EPS) {
        driftToPlot(path, first.vx, first.vy);
        return result;
    }
    drift(path, first.vx, first.vy, reachE);
    const entry = {x: 1, y: between(-1, 1, yE), t: path.at(-1).t};
    path[path.length - 1] = entry;
    events.electricEntry = {...entry};
    const {vx, vy} = first;
    const returnTime = 2 * vx / a;
    const potentialCross = vx * vx - 4 * a;
    // At an exact zero discriminant, the particle touches PQ with vx=0 and turns back.
    const timeRight = potentialCross > EPS ? 4 / (vx + Math.sqrt(potentialCross)) : Infinity;
    const timeVertical = vy > EPS ? (1 - entry.y) / vy : vy < -EPS ? (-1 - entry.y) / vy : Infinity;
    const electricTime = Math.min(returnTime, timeRight, timeVertical);
    const turningTime = vx / a;
    const electricPoint = t => ({x: 1 + vx * t - a * t * t / 2, y: entry.y + vy * t});
    const firstSpan = Math.min(turningTime, electricTime);
    stepPath(path, firstSpan, electricPoint, Math.max(12, Math.ceil(firstSpan * 24)));
    if (electricTime > firstSpan + EPS) {
        events.electricTurn = {...path.at(-1)};
        stepPath(path, electricTime - firstSpan, t => electricPoint(firstSpan + t), Math.max(12, Math.ceil((electricTime - firstSpan) * 24)));
    }
    const electricExit = {...path.at(-1)};
    result.electricTime = electricTime;
    events.electricExit = electricExit;
    const vxOut = vx - a * electricTime;
    if (timeRight < returnTime && timeRight <= timeVertical) {
        result.outcome = 'right';
        driftToPlot(path, vxOut, vy);
        return result;
    }
    if (timeVertical < returnTime) {
        result.outcome = vy > 0 ? 'top' : 'bottom';
        driftToPlot(path, vxOut, vy);
        return result;
    }

    // From E's left edge, follow the straight ray to the earliest entrance into B (if any).
    const dot = electricExit.x * vxOut + electricExit.y * vy;
    const discriminant = dot * dot - (electricExit.x ** 2 + electricExit.y ** 2 - 1) * (vxOut ** 2 + vy ** 2);
    if (discriminant <= EPS || dot >= 0) {
        result.outcome = 'miss-return';
        driftToPlot(path, vxOut, vy, 1.8);
        return result;
    }
    const reentry = Math.max(0, (-dot - Math.sqrt(discriminant)) / (vxOut ** 2 + vy ** 2));
    drift(path, vxOut, vy, reentry);
    events.returnEntry = {...path.at(-1)};
    const second = bend(path, vxOut, vy, k);
    events.finalExit = {...path.at(-1)};
    result.magneticTime += second.duration;
    result.outcome = 'return';
    return result;
}

function makeDiagram(particles, metrics, status) {
    const labels = [
        {x: -.08, y: -.12, text: 'O'}, {x: -.13, y: -1.15, text: 'A'},
        {x: -.12, y: 1.17, text: 'A′'}, {x: 1.07, y: -.16, text: 'B'},
        {x: 1.08, y: 1.14, text: 'M'}, {x: 1.08, y: -1.15, text: 'N'},
        {x: 3.04, y: 1.14, text: 'P'}, {x: 3.04, y: -1.15, text: 'Q'},
        {x: -.54, y: .64, text: '磁场 ⊙'}, {x: 2.08, y: .88, text: '← 匀强电场'}
    ];
    return {
        view: [-1.27, -1.33, 3.45, 1.36],
        fields: [
            {kind: 'magnetic', center: [0, 0], radius: 1, direction: 1},
            {kind: 'electric', points: [[1,-1],[3,-1],[3,1],[1,1]], direction: -1}
        ],
        lines: [
            {kind:'guide', points:[[0,-1],[0,1]]},
            {kind:'guide', points:[[1,0],[3,0]]},
            {kind:'arrow', points:[[2.79,.55],[2.22,.55]]},
            {kind:'arrow', points:[[2.79,-.55],[2.22,-.55]]}
        ],
        labels,
        particles,
        duration: Math.max(...particles.map(({path}) => path.at(-1).t)) + .8,
        metrics,
        status
    };
}
function count(value) {
    // Keep one central ray at the reference angle or reference charge-to-mass ratio.
    return between(3, 9, 2 * Math.round(((Number(value) || 5) - 1) / 2) + 1);
}
function beams(n, trace) {
    return Array.from({length: n}, (_, i) => {
        const fraction = 2 * i / (n - 1) - 1;
        const main = fraction === 0;
        return {...trace(fraction), main, color: main ? '#fbbf24' : palette[i % palette.length]};
    });
}
const beamControl = {id:'lensCount', label:'粒子束条数', min:3, max:9, step:2, value:5};

export const focusScene = {
    title:'磁汇聚',
    explanation:'按图中条件取回旋半径 r = R。不同方向从 A 入射，首次离开圆形磁场时速度均向右。经过无场区，进入左向电场后折返，再穿过磁场，最终从同一点 A′ 离开。两个磁场圆弧的圆心角之和恒为 π。',
    hint:'先看各条轨迹第一次出磁场时的方向，再看折返后的出口。磁场内总用时相同，但经过的无场距离不同，不必同时到达 A′。',
    controls:[{id:'focusSpread',label:'入射扇形半角',min:0,max:75,step:1,value:55,unit:'°'},beamControl],
    presets:[{label:'只沿 AO 入射',values:{focusSpread:0}},{label:'扇形入射',values:{focusSpread:55}}],
    create(params = {}) {
        const spread = between(0,75,Number(params.focusSpread ?? 55));
        const n = spread === 0 ? 1 : count(params.lensCount);
        const particles = n === 1
            ? [{...traceMagneticLens(Math.PI / 2), main: true, color: '#fbbf24'}]
            : beams(n,f => traceMagneticLens((90 + spread * f) * Math.PI / 180));
        const elapsed = particles.map(({events}) => events.finalExit.t);
        const min = Math.min(...elapsed), max = Math.max(...elapsed);
        return makeDiagram(particles,[
            ['回旋半径','r = R'],
            ['共同磁出口','A′'],
            ['磁场内总用时','π / ω₀'],
            ['全过程用时', Math.abs(max - min) < EPS ? `${fmt(min)} / ω₀` : `${fmt(min)}–${fmt(max)} / ω₀`]
        ],'同一出口 A′');
    }
};

export const divergeScene = {
    title:'磁发散',
    explanation:'沿用同一圆形磁场和左向电场。固定所有粒子从 A 沿 AO 同速射入，只改变正荷质比：r/R 与相对荷质比成反比，离开磁场时的方向随之变化。轨迹画到电场逸出、错过磁场或第二次离开磁场为止。',
    hint:'黄色是 r = R 的参照粒子。从荷质比偏差为零逐步增大，观察一部分粒子从方形电场的不同边界离开，不再汇聚到 A′。',
    controls:[{id:'chargeSpread',label:'荷质比最大偏差',min:0,max:50,step:1,value:35,unit:'%'},beamControl],
    presets:[{label:'同一荷质比',values:{chargeSpread:0}},{label:'荷质比分散',values:{chargeSpread:35}}],
    create(params = {}) {
        const spread = between(0,50,Number(params.chargeSpread ?? 35)) / 100;
        const n = spread === 0 ? 1 : count(params.lensCount);
        const particles = n === 1
            ? [{...traceMagneticLens(Math.PI / 2), main:true, color:'#fbbf24'}]
            : beams(n,f => traceMagneticLens(Math.PI/2,1+spread*f));
        const focal = particles.filter(({events}) => events.finalExit && Math.hypot(events.finalExit.x,events.finalExit.y - 1) < 1e-7).length;
        const returns = particles.filter(({outcome}) => outcome === 'return').length;
        return makeDiagram(particles,[
            ['相对荷质比',spread ? `${fmt(1-spread)}–${fmt(1+spread)}` : '1'],
            ['半径 r / R',spread ? `${fmt(1/(1+spread))}–${fmt(1/(1-spread))}` : '1'],
            ['返回磁场',`${returns} / ${n} 条`],
            ['从 A′ 离开',`${focal} / ${n} 条`]
        ],spread ? '轨迹分开，出口不再相同' : '零偏差：参照轨迹从 A′ 离开');
    }
};
