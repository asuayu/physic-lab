import { K, SOURCES, LIMIT, cut } from './model.mjs';

const $ = (id) => document.getElementById(id);
const qEls = [$('q1'), $('q2')], map = $('map'), heat = $('heat'), ctx = heat.getContext('2d');
const image = ctx.createImageData(heat.width, heat.height);
const presets = { single: [3, 0], opposite: [3, -3], same: [3, 3] };
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const display = (n, d = 1) => (Math.abs(n) < .5 * 10 ** (-d) ? 0 : n).toFixed(d);
const signed = (n) => (n >= .05 ? '+' : '') + display(n);
const x = (m) => 90 * (m + 3), y = (m) => 90 * (2 - m);
const pixel = (p) => ({ x: x(p.x), y: y(p.y) });
const point = (x, y) => ({ x: clamp(Math.round(x * 100) / 100, -3, 3), y: clamp(Math.round(y * 100) / 100, -2, 2) });
const text = (x, y, label, anchor = 'middle', size = 14) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}">${label}</text>`;
const button = $('animate');
let a = { x: -3, y: .9 }, b = { x: 3, y: .9 };
let selected = 'A', drag = null, pending = 0, lastQ = '', motionFrame = 0;
const coefficients = SOURCES.map((p) => Float64Array.from({ length: heat.width * heat.height }, (_, i) => {
    const u = i % heat.width, v = Math.floor(i / heat.width);
    return K / Math.hypot(6 * (u + .5) / heat.width - 3 - p.x, 2 - 4 * (v + .5) / heat.height - p.y);
}));

function drawHeat(qs) {
    const data = image.data;
    for (let i = 0, j = 0; j < coefficients[0].length; i += 4, j++) {
        const p = coefficients[0][j] * qs[0] + coefficients[1][j] * qs[1];
        const mix = Math.min(Math.abs(p) / LIMIT, 1);
        data[i] = 250 + mix * (p < 0 ? -214 : -80);
        data[i + 1] = 249 + mix * (p < 0 ? -176 : -215);
        data[i + 2] = 250 + mix * (p < 0 ? -61 : -192);
        data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
}
const grid = [-2, -1, 0, 1, 2].map(v =>
    `<path d="M${x(v)} 0V360" stroke="#243756" opacity="${v === 0 ? .76 : .32}"/>${text(x(v) + 5, 352, v, 'start')}`
).join('') + [-1, 0, 1].map(v =>
    `<path d="M0 ${y(v)}H540" stroke="#243756" opacity="${v === 0 ? .76 : .32}"/>${text(8, y(v) - 5, v, 'start')}`
).join('') + text(528, 350, 'x / m', 'end') + text(8, 14, 'y / m', 'start');

function drawOverlay(qs) {
    const A = pixel(a), B = pixel(b);
    const nodes = SOURCES.map((p, i) => {
        const { x, y } = pixel(p), q = qs[i];
        return `<circle cx="${x}" cy="${y}" r="11" fill="${q < 0 ? '#2449bd' : q > 0 ? '#aa223a' : '#e9edf5'}" stroke="#fff" stroke-width="2"/>`
            + text(x, y + 29, `Q${i + 1} (${q > 0 ? '+' : q < 0 ? '−' : '0'})`);
    }).join('');
    const handle = (p, name) => `<circle cx="${p.x}" cy="${p.y}" r="${name === selected ? 9 : 7}" fill="#fff" stroke="#172742" stroke-width="3"/>`
        + text(clamp(p.x + 14, 14, 525), clamp(p.y - 10, 14, 344), name);
    const d = `M${A.x} ${A.y}L${B.x} ${B.y}`;
    $('overlay').innerHTML = grid + nodes + `<path d="${d}" stroke="#fff" stroke-width="5"/><path d="${d}" stroke="#172742" stroke-width="2"/>`
        + handle(A, 'A') + handle(B, 'B');
}

function drawProfile(qs) {
    const f = cut(a, b, qs), W = 350, H = 194, left = 49, top = 22;
    const sx = (s) => left + (f.L ? s / f.L : 0) * W;
    const sy = (v) => top + (LIMIT - v) / (2 * LIMIT) * H;
    let html = `<defs><clipPath id="v-clip"><rect x="${left}" y="${top}" width="${W}" height="${H}"/></clipPath></defs><rect x="${left}" y="${top}" width="${W}" height="${H}" fill="#f5f7fd" stroke="#cbd6e9"/>`;
    for (const v of [LIMIT, LIMIT / 2, 0, -LIMIT / 2, -LIMIT]) {
        const yy = sy(v);
        html += `<path d="M${left} ${yy}h${W}" stroke="${v === 0 ? '#71819e' : '#b7c4db'}" ${Math.abs(v) === LIMIT ? 'stroke-dasharray="5 3"' : ''}/>`
            + text(left - 5, yy + 4, v, 'end', 12);
    }
    html += text(left, 13, 'φ / V', 'start', 13) + text(400, 267, 's / m', 'end', 13);
    for (let i = 0; i <= (f.L ? 4 : 0); i++) {
        const s = f.L * i / 4, at = sx(s);
        html += `<path d="M${at} ${top}v${H}" stroke="#cbd6e9" stroke-opacity=".75"/>` + text(at, 236, display(s, f.L < .4 ? 3 : 2), 'middle', 12);
    }
    for (const s of f.breaks) html += `<path d="M${sx(s)} ${top}v${H}" stroke="#a33932" stroke-dasharray="3 4"/>`;
    if (f.L) {
        const divs = [...new Set([0, ...f.breaks, f.L])], gap = f.L / 1100;
        let d = '';
        for (let k = 1; k < divs.length; k++) {
            const start = divs[k - 1], end = divs[k], off = Math.min((end - start) / 5, gap);
            const p0 = start + (f.breaks.includes(start) ? off : 0);
            const p1 = end - (f.breaks.includes(end) ? off : 0);
            const count = Math.max(5, Math.ceil(240 * (end - start) / f.L));
            let hasPoint = false;
            for (let i = 0; i <= count; i++) {
                const s = p0 + (p1 - p0) * i / count, v = f.volts(s);
                if (!Number.isFinite(v)) { hasPoint = false; continue; }
                d += `${hasPoint ? 'L' : 'M'}${sx(s).toFixed(2)} ${sy(clamp(v, -LIMIT * 4, LIMIT * 4)).toFixed(2)}`;
                hasPoint = true;
            }
        }
        html += `<path id="profile-trace" d="${d}" clip-path="url(#v-clip)" fill="none" stroke="#253395" stroke-width="3"/>`
            + text(left, 255, 'A', 'start', 13) + text(left + W, 255, 'B', 'end', 13);
    } else html += text(224, 111, 'A 与 B 重合，请拉开端点');
    $('profile').innerHTML = html;
    const vv = (s) => { const v = f.volts(s); return Number.isFinite(v) ? `${signed(v)} V` : '未定义'; };
    $('readout').textContent = `φ(A) ${vv(0)} · φ(B) ${vv(f.L)} · 长度 ${display(f.L, 2)} m${f.breaks.length ? ' · 穿过点电荷' : ''}`;
}

function render() {
    pending = 0;
    const qs = qEls.map(el => +el.value), key = qs.join(',');
    qs.forEach((q, i) => { $('charge' + (i + 1)).textContent = `${signed(q)} nC`; });
    $('pickA').setAttribute('aria-pressed', selected === 'A');
    $('pickB').setAttribute('aria-pressed', selected === 'B');
    for (const n of document.querySelectorAll('[data-preset]')) n.setAttribute('aria-pressed', presets[n.dataset.preset].join(',') === key);
    if (key !== lastQ) { drawHeat(qs); lastQ = key; }
    drawOverlay(qs);
    drawProfile(qs);
    if (surfaceUpdate && !$("surface-stage").hidden) {
        try { surfaceUpdate(qs, a, b); } catch { surfaceFallback(); }
    }
    $('points').textContent = `A (${display(a.x, 2)}, ${display(a.y, 2)}) m · B (${display(b.x, 2)}, ${display(b.y, 2)}) m`;
}
function queue() { if (!pending) pending = requestAnimationFrame(render); }
function stop() {
    cancelAnimationFrame(motionFrame);
    motionFrame = 0;
    button.setAttribute('aria-pressed', 'false');
    button.textContent = '播放 Q₂ 变号';
}
button.addEventListener('click', () => {
    if (motionFrame) { stop(); return; }
    button.setAttribute('aria-pressed', 'true');
    button.textContent = '暂停电荷变化';
    const start = performance.now(), amp = Math.max(3, Math.abs(+qEls[1].value)), phase = (+qEls[1].value / amp + 1) / 2;
    function advance(t) {
        const x = (phase + (t - start) / 4200) % 2;
        const q = Math.round(10 * amp * (1 - 2 * Math.abs(x - 1))) / 10;
        if (q !== +qEls[1].value) { qEls[1].value = q; queue(); }
        motionFrame = requestAnimationFrame(advance);
    }
    motionFrame = requestAnimationFrame(advance);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
for (const el of qEls) el.addEventListener('input', () => { stop(); queue(); });
for (const n of document.querySelectorAll('[data-step]')) n.addEventListener('click', () => {
    const [id, dir] = n.dataset.step.split(':');
    stop();
    if (dir === '1') $(id).stepUp(); else $(id).stepDown();
    queue();
});
for (const n of document.querySelectorAll('[data-preset]')) n.addEventListener('click', () => {
    stop();
    presets[n.dataset.preset].forEach((q, i) => qEls[i].value = q);
    queue();
});
$('pickA').onclick = () => { selected = 'A'; queue(); };
$('pickB').onclick = () => { selected = 'B'; queue(); };
$('axis').onclick = () => { a = { x: -3, y: 0 }; b = { x: 3, y: 0 }; queue(); };
$('bisector').onclick = () => { a = { x: 0, y: -2 }; b = { x: 0, y: 2 }; queue(); };
function setPoint(p) { if (selected === 'A') a = p; else b = p; queue(); }
function eventPoint(e) {
    const r = $('overlay').getBoundingClientRect();
    return point((e.clientX - r.left) * 6 / r.width - 3, 2 - (e.clientY - r.top) * 4 / r.height);
}
map.addEventListener('pointerdown', (e) => {
    if (drag !== null || e.button !== 0) return;
    const p = eventPoint(e), da = Math.hypot(p.x - a.x, p.y - a.y), db = Math.hypot(p.x - b.x, p.y - b.y);
    if (Math.min(da, db) < .24 && da !== db) selected = da < db ? 'A' : 'B';
    drag = e.pointerId;
    map.setPointerCapture(drag);
    map.focus({ preventScroll: true });
    setPoint(p);
});
map.addEventListener('pointermove', (e) => { if (drag === e.pointerId) setPoint(eventPoint(e)); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    map.addEventListener(name, (e) => { if (drag === e.pointerId) drag = null; });
}
map.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key];
    if (!move) return;
    e.preventDefault();
    const p = selected === 'A' ? a : b;
    setPoint(point(p.x + move[0], p.y + move[1]));
});
const surfaceHost = $('surface-stage'), surfaceTrigger = $('surface-open'), surfaceNote = $('surface-note');
const orbitButtons = [...document.querySelectorAll('[data-v-orbit]')];
let surfaceUpdate, failed3D = false;
function surfaceMode(active) {
    surfaceHost.hidden = !active;
    orbitButtons.forEach(control => { control.hidden = !active; });
    surfaceTrigger.setAttribute('aria-expanded', String(active));
    surfaceTrigger.textContent = active ? '收起 3D 电势地形' : '展开 3D 电势地形';
}
function surfaceFallback() {
    failed3D = true;
    surfaceMode(false);
    surfaceTrigger.disabled = true;
    surfaceTrigger.textContent = '2D 兼容模式';
    surfaceNote.textContent = '此浏览器未能显示 3D；下方热图与电势剖面仍可操作。';
}
async function showSurface() {
    if (failed3D) return;
    surfaceTrigger.disabled = true;
    surfaceNote.textContent = '正在加载立体电势地形；下方热图与剖面仍可操作。';
    try {
        if (!surfaceUpdate) {
            const [{ mountSurface }, THREE] = await Promise.all([import('./surface.mjs'), import('../vendor/three/three.module.min.js')]);
            surfaceUpdate = mountSurface(surfaceHost, THREE);
            surfaceHost.querySelector('canvas').addEventListener('webglcontextlost', surfaceFallback);
        }
        surfaceMode(true);
        surfaceUpdate(qEls.map(el => +el.value), a, b);
        surfaceNote.textContent = '可拖动旋转。高度在 ±60 V 截顶；非零点电荷处无定义，附近留空。';
        surfaceTrigger.disabled = false;
    } catch { surfaceFallback(); }
}
surfaceTrigger.onclick = () => {
    if (!surfaceHost.hidden) {
        surfaceMode(false);
        surfaceNote.textContent = '下方热图和 A → B 剖面保持可用；可随时重新展开三维视图。';
    } else void showSurface();
};
render();
void showSurface();
