import { CONST, solveZhejiang2026, sampleState } from "/exercise/zj2026-physics.mjs";
import { SUBQUESTIONS, CHAPTERS } from "/exercise/zj2026-story.mjs";
import { createZJ2026Stage } from "/exercise/zj2026-stage3d.mjs";

const $ = (id) => document.getElementById(id);
const fmt = (v, n = 2) => Number(v).toFixed(n);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));

function renderLatex(text) {
    const k = window.katex;
    if (!k) return esc(text);
    return text.replace(/\$([^$]+)\$/g, (_, tex) => {
        try { return k.renderToString(tex, { throwOnError: false, displayMode: false }); }
        catch { return esc(tex); }
    });
}

function hydrateStaticLatex() {
    document.querySelectorAll("[data-latex]").forEach((el) => {
        el.innerHTML = renderLatex(el.textContent || "");
    });
}

const app = {
    inLab: false,
    chapterIdx: 0,
    playing: true,
    t: 0,
    chElapsed: 0,
    pace: 1.0,
    autoNext: true,
    manualScrub: false,
    v0: CONST.v0Default,
    vBelt: 0,
    sol: null,
    showForces: true,
    showGuides: true,
    showClock: false,
    showLabels: true,
    lastTs: 0,
    stage: null,
};

function recompute() {
    app.sol = solveZhejiang2026({ v0: app.v0, vBelt: app.vBelt });
    $("beltModeBtn").innerHTML = app.vBelt > 0 ? renderLatex("传送带 $v'=3\\,\\text{m/s}$") : renderLatex("传送带静止 $v'=0$");
    $("beltModeBtn").classList.toggle("active", app.vBelt > 0);
    $("v0Out").textContent = `${fmt(app.v0, 2)} m/s`;
}

function setCompTab(which) {
    const isBoard = which === "board";
    $("tabBoardBtn").classList.toggle("active", isBoard);
    $("tabBoardBtn").setAttribute("aria-selected", String(isBoard));
    $("tabRefBtn").classList.toggle("active", !isBoard);
    $("tabRefBtn").setAttribute("aria-selected", String(!isBoard));
    $("panelBoard").hidden = !isBoard;
    $("panelRef").hidden = isBoard;
}

function setParamDrawer(open) {
    $("paramDrawer").hidden = !open;
    $("paramToggleBtn").classList.toggle("active", open);
}

function buildUI() {
    hydrateStaticLatex();
    const chHost = $("chapterBar");
    CHAPTERS.forEach((ch, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = ch.short;
        b.dataset.chapter = String(idx);
        b.addEventListener("click", () => selectChapter(idx, true));
        chHost.append(b);
    });
    const sqHost = $("subqList");
    SUBQUESTIONS.forEach((sq, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "subq-btn";
        b.dataset.subq = String(idx);
        b.innerHTML = `<span>${renderLatex(sq.label)}</span><em>${sq.tag}</em>`;
        b.addEventListener("click", () => selectChapter(sq.chapter, true));
        sqHost.append(b);
    });
    const cbHost = $("chalkSteps");
    CHAPTERS.forEach((ch, idx) => {
        const div = document.createElement("div");
        div.className = "chalk-step";
        div.id = `chalk-step-${idx}`;
        div.innerHTML = `<h4>${renderLatex(ch.title)}</h4>${ch.chalk.map((l, li) => `<div class="chalk-line ${l.tone}" data-line="${li}">${renderLatex(l.text)}</div>`).join("")}`;
        div.addEventListener("click", () => selectChapter(idx, true));
        cbHost.append(div);
    });
}

function selectChapter(idx, autoPlay = true) {
    app.chapterIdx = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    const ch = CHAPTERS[app.chapterIdx];
    app.vBelt = ch.vBelt;
    recompute();
    app.t = ch.tStart;
    app.chElapsed = 0;
    app.manualScrub = false;
    app.playing = autoPlay;
    app.showForces = ch.showForces;
    app.showGuides = ch.showGuides;
    app.showClock = ch.showClock;
    $("chkForces").checked = app.showForces;
    $("chkGuides").checked = app.showGuides;
    $("chkClock").checked = app.showClock;
    $("playBtn").textContent = app.playing ? "❚❚ 暂停讲解" : "▶ 继续讲解";
    $("ccBadge").textContent = ch.short;
    $("ccText").innerHTML = renderLatex(ch.subtitle);
    document.querySelectorAll("[data-chapter]").forEach((b) => b.classList.toggle("active", Number(b.dataset.chapter) === app.chapterIdx));
    document.querySelectorAll("[data-subq]").forEach((b) => b.classList.toggle("active", Number(b.dataset.subq) === ch.qIdx));
    document.querySelectorAll(".chalk-step").forEach((el, i) => {
        el.classList.toggle("active", i === app.chapterIdx);
        el.hidden = i > app.chapterIdx;
        el.querySelectorAll(".chalk-line").forEach((line) => {
            line.classList.toggle("revealed", i < app.chapterIdx);
            line.classList.remove("writing");
        });
    });
    if (app.stage) {
        app.stage.focusChapter(app.chapterIdx);
        $("topViewBtn").classList.remove("active");
        $("topViewBtn").textContent = "📐 俯视";
    }
    const board = $("chalkSteps")?.closest(".chalkboard");
    if (board) board.scrollTop = board.scrollHeight;
}

function updateChalkReveal() {
    const ch = CHAPTERS[app.chapterIdx];
    const el = $(`chalk-step-${app.chapterIdx}`);
    if (!el) return;
    const lines = [...el.querySelectorAll(".chalk-line")];
    const interval = Math.max(1.1, ch.motionSec / Math.max(1, lines.length));
    lines.forEach((line, i) => {
        const show = app.chElapsed >= i * interval + 0.15;
        const active = show && app.chElapsed < (i + 1) * interval + 0.15;
        line.classList.toggle("revealed", show);
        line.classList.toggle("writing", active);
    });
    const board = el.closest(".chalkboard");
    if (board) board.scrollTop = board.scrollHeight;
}

function updateOverlays(sample) {
    const sol = app.sol;
    $("telVa").textContent = `${fmt(Math.abs(sample.vA), 2)} m/s`;
    $("telVb").textContent = `${fmt(Math.abs(sample.vB), 2)} m/s`;
    $("telNd").textContent = `${fmt(sol.nD, 2)} N`;
    $("telEp").textContent = `${fmt(sample.ep, 2)} J`;
    $("telPhase").textContent = sample.phase;

    const clockBox = $("phaseClock");
    clockBox.hidden = !app.showClock;
    if (app.showClock) {
        const deg = (sample.tau * 360) % 360;
        $("phaseHand").setAttribute("transform", `rotate(${deg.toFixed(1)} 40 40)`);
        $("phaseLabel").textContent = `${fmt(sample.tau, 2)} T`;
        $("phaseSub").textContent = sample.tau < 1e-4 ? "碰撞前静止" : sample.uB > 0.002 ? (sample.vB < 0 ? "压缩 · 向 FE" : "压缩 · 向 FG") : "伸长区";
    }
    const layer = $("calloutLayer");
    layer.hidden = !app.showLabels;
    if (app.showLabels && app.stage) {
        const tags = [
            ["A", "A", false], ["B", "B", false],
            ...(app.chapterIdx === 1 ? [] : [["D", "D", false]]),
            ...(app.chapterIdx === 5 ? [] : [["F", "F（平衡位）", false]]),
            ["G", "G（固定端）", false],
        ];
        if (app.showGuides) tags.push(["O", "圆心 O", true]);
        if (app.chapterIdx === 1) tags.push(["D", `弹力 N = ${fmt(sol.nD, 1)} N`, true]);
        if (app.chapterIdx === 4) tags.push(["beltTurn", "中点折返（0.25 m）", true]);
        if (app.chapterIdx === 5) tags.push(["col2", "二次碰撞：压缩 · FE方向", true]);
        layer.replaceChildren(...tags.map(([key, txt, acc]) => {
            const pt = app.stage.projectAnchor(key, sample, sol);
            const span = document.createElement("span");
            span.className = acc ? "callout-tag accent" : "callout-tag";
            span.style.left = `${pt.x}px`;
            span.style.top = `${pt.y}px`;
            span.textContent = txt;
            return span;
        }));
    }
}

function enterLab(initialChapter = 0) {
    app.inLab = true;
    $("paperView").hidden = true;
    $("labView").hidden = false;
    setParamDrawer(false);
    setCompTab("board");
    if (!app.stage) app.stage = createZJ2026Stage($("stage3d"));
    app.stage.resize();
    selectChapter(initialChapter, true);
}

function exitToPaper() {
    app.inLab = false;
    app.playing = false;
    setParamDrawer(false);
    $("labView").hidden = true;
    $("paperView").hidden = false;
}

function tick(ts) {
    requestAnimationFrame(tick);
    if (!app.inLab || !app.stage || document.hidden) { app.lastTs = ts; return; }
    const dt = app.lastTs ? Math.min(0.05, Math.max(0, (ts - app.lastTs) / 1000)) : 1 / 60;
    app.lastTs = ts;
    const ch = CHAPTERS[app.chapterIdx];
    const tEnd = Math.min(ch.tEnd, app.sol.duration);
    if (app.playing) {
        if (app.manualScrub) {
            app.t = Math.min(app.sol.duration, app.t + dt * 0.25 * app.pace);
            if (app.t >= app.sol.duration) { app.playing = false; $("playBtn").textContent = "↻ 重播讲解"; }
        } else {
            app.chElapsed += dt * app.pace;
            const frac = Math.min(1, app.chElapsed / Math.max(0.5, ch.motionSec));
            app.t = ch.tStart + (tEnd - ch.tStart) * frac;
            if (app.chElapsed >= ch.motionSec + ch.holdSec) {
                if (app.autoNext && app.chapterIdx < CHAPTERS.length - 1) selectChapter(app.chapterIdx + 1, true);
                else { app.playing = false; $("playBtn").textContent = app.chapterIdx < CHAPTERS.length - 1 ? "▶ 下一章节" : "↻ 重播讲解"; }
            }
        }
    }
    updateChalkReveal();
    const sample = sampleState(app.sol, app.t);
    $("timeSlider").value = String(Math.round((app.t / app.sol.duration) * 1000));
    $("timeOut").textContent = `${fmt(app.t, 2)} / ${fmt(app.sol.duration, 2)} s`;
    app.stage.render(sample, app.sol, { ...app, anchor: ch.anchor }, dt);
    updateOverlays(sample);
}

function bindEvents() {
    const portal = $("q16Portal");
    portal.addEventListener("click", () => enterLab(0));
    portal.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            enterLab(0);
        }
    });
    $("enterLabBtn").addEventListener("click", (e) => {
        e.stopPropagation();
        enterLab(0);
    });
    $("backToPaperBtn").addEventListener("click", exitToPaper);
    $("paramToggleBtn").addEventListener("click", () => setParamDrawer($("paramDrawer").hidden));
    $("tabBoardBtn").addEventListener("click", () => setCompTab("board"));
    $("tabRefBtn").addEventListener("click", () => setCompTab("ref"));
    $("playBtn").addEventListener("click", () => {
        const ch = CHAPTERS[app.chapterIdx];
        if (!app.manualScrub && app.chElapsed >= ch.motionSec + ch.holdSec) {
            selectChapter(app.chapterIdx < CHAPTERS.length - 1 ? app.chapterIdx + 1 : 0, true);
        } else if (app.t >= app.sol.duration - 1e-3) {
            selectChapter(0, true);
        } else {
            app.playing = !app.playing;
            $("playBtn").textContent = app.playing ? "❚❚ 暂停讲解" : "▶ 继续讲解";
        }
    });
    $("prevQBtn").addEventListener("click", () => selectChapter(app.chapterIdx - 1, true));
    $("nextQBtn").addEventListener("click", () => selectChapter(app.chapterIdx + 1, true));
    $("resetBtn").addEventListener("click", () => {
        app.v0 = CONST.v0Default;
        $("v0Slider").value = String(CONST.v0Default.toFixed(2));
        selectChapter(0, true);
    });
    $("topViewBtn").addEventListener("click", () => {
        if (!app.stage) return;
        const next = !app.stage.isTopView();
        app.stage.setTopView(next);
        $("topViewBtn").classList.toggle("active", next);
        $("topViewBtn").textContent = next ? "🧊 3D 分镜" : "📐 俯视";
    });
    $("labelBtn").addEventListener("click", () => {
        app.showLabels = !app.showLabels;
        $("labelBtn").classList.toggle("active", app.showLabels);
    });
    $("beltModeBtn").addEventListener("click", () => {
        app.vBelt = app.vBelt > 0 ? 0 : 3.0;
        recompute();
        app.manualScrub = true;
        app.t = 0;
        app.playing = true;
        $("playBtn").textContent = "❚❚ 暂停讲解";
    });
    $("v0Slider").addEventListener("input", () => {
        app.v0 = Number($("v0Slider").value);
        recompute();
        app.manualScrub = true;
        app.t = Math.min(app.t, app.sol.duration);
    });
    $("timeSlider").addEventListener("input", () => {
        app.playing = false;
        app.manualScrub = true;
        $("playBtn").textContent = "▶ 继续讲解";
        app.t = (Number($("timeSlider").value) / 1000) * app.sol.duration;
    });
    $("paceSelect").addEventListener("change", () => { app.pace = Number($("paceSelect").value) || 1; });
    $("chkAutoNext").addEventListener("change", () => { app.autoNext = $("chkAutoNext").checked; });
    $("chkForces").addEventListener("change", () => { app.showForces = $("chkForces").checked; });
    $("chkGuides").addEventListener("change", () => { app.showGuides = $("chkGuides").checked; });
    $("chkClock").addEventListener("change", () => { app.showClock = $("chkClock").checked; });
}

buildUI();
recompute();
bindEvents();
if (new URLSearchParams(location.search).get("view") === "lab") enterLab(0);
requestAnimationFrame(tick);
