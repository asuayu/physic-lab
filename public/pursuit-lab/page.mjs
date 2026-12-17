import { endTime, events, motion } from "./model.mjs";

const $ = (id) => document.getElementById(id);
const ui = Object.fromEntries([
    "scene", "ruler", "guides", "bracket", "car-a", "car-b", "star", "time",
    "velocity-a", "velocity-b", "distance", "seek", "back", "forward", "play",
    "reset", "equal", "meet", "autopause", "status",
].map((id) => [id, $(id)]));
const pos = (x) => 64 + (x / 30) * 672;
const same = (a, b) => Math.abs(a - b) < 1e-8;
const fixed = (n) => n.toFixed(2);
let time = 0, active = false, frame = 0, previous = null;

function svg(tag, attrs, text) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    ui.ruler.append(el);
}
svg("path", { d: "M64 204H753l-8 -5m8 5-8 5", fill: "none", stroke: "#344b63", "stroke-width": 2 });
for (let m = 0; m <= 30; m++) {
    const x = pos(m);
    const major = m % 5 === 0;
    svg("path", { d: `M${x} 204v-${major ? 11 : 5}`, stroke: "#344b63", "stroke-width": major ? 2 : 1 });
    if (major) svg("text", { x, y: 226, "text-anchor": "middle" }, String(m));
}
svg("text", { x: 747, y: 227 }, "m");

const stage = $("pursuit-3d"), toggle = $("view-3d"), hint = $("view-hint");
let view = null, lost = false;
function showFlat(message = "2D 刻度尺 · 同一水平坐标轴") {
    stage.hidden = true;
    ui.scene.parentElement.hidden = false;
    toggle.textContent = "开启 3D 道路";
    toggle.setAttribute("aria-pressed", "false");
    hint.textContent = message;
}
async function showRoad() {
    toggle.disabled = true;
    hint.textContent = "正在加载 3D 道路…";
    try {
        if (lost) throw Error("WebGL context unavailable");
        if (!view) {
            const {createScene} = await import("./scene-3d.mjs");
            view = createScene(stage);
            stage.querySelector("canvas").addEventListener("webglcontextlost", () => {
                lost = true;
                toggle.disabled = true;
                showFlat("3D 图形暂不可用，已切回 2D。");
            });
        }
        stage.hidden = false;
        ui.scene.parentElement.hidden = true;
        toggle.textContent = "切回 2D 刻度尺";
        toggle.setAttribute("aria-pressed", "true");
        hint.textContent = "近道蓝色甲 · 远道金色乙 · 金环标记相遇位置";
        view.resize();
        render();
    } catch {
        showFlat("此浏览器未能加载 3D，仍可完整使用 2D 演示。");
    } finally { toggle.disabled = lost; }
}
toggle.addEventListener("click", () => { if (!stage.hidden) showFlat(); else void showRoad(); });

function render() {
    const s = motion(time);
    const equal = same(time, events.equalTime);
    const meet = same(time, events.meetTime);
    const xA = pos(s.xA);
    const xB = pos(s.xB);
    ui["car-a"].setAttribute("transform", `translate(${xA} 64)`);
    ui["car-b"].setAttribute("transform", `translate(${xB} 123)`);
    ui.guides.setAttribute("d", `M${xA} 79V195M${xB} 138V195`);
    ui.bracket.setAttribute("d", meet ? "" : `M${xA} 165v14m0 -7H${xB}m0 -7v14`);
    ui.star.setAttribute("transform", `translate(${pos(events.meetX)} 172)`);
    ui.star.setAttribute("visibility", time + 1e-8 >= events.meetTime ? "visible" : "hidden");
    ui.time.textContent = `${fixed(time)} s`;
    ui["velocity-a"].textContent = `${fixed(s.vA)} m/s`;
    ui["velocity-b"].textContent = `${fixed(s.vB)} m/s`;
    ui.distance.textContent = `${fixed(s.distance)} m`;
    ui.seek.value = String(time);
    ui.seek.setAttribute("aria-valuetext", `${fixed(time)} 秒`);
    const status = equal ? "距离最大临界时刻：两车速度同为 2.00 m/s，间距 12.00 m。"
        : meet ? `★ 两车相遇：t ≈ ${fixed(time)} s，位置 x ≈ ${fixed(events.meetX)} m。`
        : time === 0 ? "起点：乙车在甲车前方 10.00 m。"
        : time < events.equalTime ? "乙比甲快，间距正在增大。"
        : time < events.meetTime ? "甲比乙快，间距正在缩小。"
        : "甲已超过乙；Δx 为负，实际间距仍取 |Δx|。★ 为先前的相遇点。";
    if (status !== ui.status.textContent) ui.status.textContent = status;
    ui.status.dataset.event = String(equal || meet);
    if (view && !stage.hidden) {
        try { view.update(s, events.meetX, time + 1e-8 >= events.meetTime); }
        catch {
            lost = true;
            toggle.disabled = true;
            showFlat("3D 图形暂不可用，已切回 2D。");
        }
    }
    ui.play.textContent = active ? "暂停" : time === endTime ? "重播" : time === 0 ? "播放" : "继续";
}

function stop() {
    active = false;
    cancelAnimationFrame(frame);
    previous = null;
}
function seek(t) {
    stop();
    time = Math.max(0, Math.min(endTime, t));
    render();
}
function tick(now) {
    if (!active) return;
    const next = Math.min(endTime, time + (previous === null ? 0 : (now - previous) / 1000));
    previous = now;
    const crossed = [events.equalTime, events.meetTime].find((t) => time < t && next >= t);
    if (crossed !== undefined) {
        time = crossed;
        // Render both exact states, even if the user disables automatic pausing.
        if (ui.autopause.checked) stop();
    } else {
        time = next;
    }
    if (time >= endTime) stop();
    render();
    if (active) frame = requestAnimationFrame(tick);
}
ui.play.addEventListener("click", () => {
    if (active) stop();
    else {
        if (time === endTime) time = 0;
        active = true;
        frame = requestAnimationFrame(tick);
    }
    render();
});
ui.seek.addEventListener("input", () => seek(Number(ui.seek.value)));
// An exact event time needn't be a multiple of 0.1. Preserve it until the next step.
ui.back.addEventListener("click", () => seek(time - .1));
ui.forward.addEventListener("click", () => seek(time + .1));
ui.seek.addEventListener("keydown", (e) => {
    const shifts = { ArrowLeft: -.1, ArrowDown: -.1, ArrowRight: .1, ArrowUp: .1, PageDown: -1, PageUp: 1 };
    if (e.key in shifts || e.key === "Home" || e.key === "End") {
        e.preventDefault();
        seek(e.key === "Home" ? 0 : e.key === "End" ? endTime : time + shifts[e.key]);
    }
});
ui.reset.addEventListener("click", () => seek(0));
ui.equal.addEventListener("click", () => seek(events.equalTime));
ui.meet.addEventListener("click", () => seek(events.meetTime));
render();
void showRoad();
