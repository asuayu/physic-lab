export const SUBQUESTIONS = [
    { id: "q1a", label: "(1)① 求第一次过 B 点速度 v_B", tag: "动能定理", chapter: 0 },
    { id: "q1b", label: "(1)② 求第一次过 D 点侧壁弹力 N", tag: "圆周向心力", chapter: 1 },
    { id: "q1c", label: "(1)③ 求首次碰撞后弹簧最大势能 E_p", tag: "弹性碰撞", chapter: 2 },
    { id: "q2", label: "(2) 传送带 v′=3 m/s，判二次碰撞状态与方向", tag: "折返与相位", chapter: 4 },
];

export const CHAPTERS = [
    {
        id: "ch1", short: "01过B点", title: "一  传送带减速求 v_B",
        qIdx: 0, vBelt: 0, tStart: 0, tEnd: 0.18, pauseAt: 0.1404,
        anchor: "B", showForces: true, showGuides: true, showClock: false,
        subtitle: "传送带静止，物块 a 在 AB 段受向左滑动摩擦力做匀减速运动，到达 B 点速度恰为 3 m/s。",
        chalk: [
            { text: "静止传送带：a_f = μg = 8 m/s²（向左）", tone: "normal" },
            { text: "−μmgL_AB = ½mv_B² − ½mv_0²", tone: "formula" },
            { text: "代入 v_0 = √17 m/s，L = 0.5 m ⇒ v_B = 3 m/s", tone: "accent" },
        ],
    },
    {
        id: "ch2", short: "02D点弹力", title: "二  光滑圆弧 D 点侧壁弹力",
        qIdx: 1, vBelt: 0, tStart: 0.1404, tEnd: 0.52, pauseAt: 0.432,
        anchor: "D", showForces: true, showGuides: true, showClock: false,
        subtitle: "BCDEF 轨道光滑，a 保持 3 m/s 匀速滑行；在半圆弧 D 点由外侧壁弹力提供水平向心力。",
        chalk: [
            { text: "B → D 光滑无摩擦，速率不变：v_D = 3 m/s", tone: "normal" },
            { text: "侧壁弹力指向圆心 O：N = m·v_D² / R", tone: "formula" },
            { text: "N = 0.1 × 3² / 0.3 = 3 N", tone: "accent" },
        ],
    },
    {
        id: "ch3", short: "03弹性碰撞", title: "三  F 点弹性碰撞（m 撞 5m）",
        qIdx: 2, vBelt: 0, tStart: 0.52, tEnd: 0.85, pauseAt: 0.7237,
        anchor: "F", showForces: false, showGuides: true, showClock: false,
        subtitle: "轻块 a 以 3 m/s 弹性正碰静止重块 b（5m），a 以 2 m/s 原路反弹，b 获得 1 m/s 向左冲入弹簧。",
        chalk: [
            { text: "动量守恒：mv_B = mv_a + 5mv_b", tone: "formula" },
            { text: "机械能守恒：½mv_B² = ½mv_a² + ½(5m)v_b²", tone: "formula" },
            { text: "解得：v_a = −2 m/s（反弹），v_b = 1 m/s（向左）", tone: "accent" },
        ],
    },

    {
        id: "ch4", short: "04最大势能", title: "四  弹簧压缩与最大弹性势能",
        qIdx: 2, vBelt: 0, tStart: 0.7237, tEnd: 1.05, pauseAt: 0.9737,
        anchor: "spring", showForces: false, showGuides: true, showClock: true,
        subtitle: "碰撞后 b 沿 FG 向左压缩轻弹簧，历时 T/4 = 0.25 s 达最左端，动能全部转为弹性势能 0.25 J。",
        chalk: [
            { text: "b 与弹簧构成简谐振子，周期 T = 1 s", tone: "normal" },
            { text: "速度减为零时势能最大：E_p = ½(5m)v_b²", tone: "formula" },
            { text: "E_p = ½ × 0.5 × 1² = 0.25 J", tone: "accent" },
        ],
    },
    {
        id: "ch5", short: "05传送带折返", title: "五  传送带 v′=3 m/s 折返计时",
        qIdx: 3, vBelt: 3, tStart: 0.7237, tEnd: 2.25, pauseAt: 1.8487,
        anchor: "beltTurn", showForces: true, showGuides: true, showClock: true,
        subtitle: "v′=3 m/s 时首次到 B 仍恰为 3 m/s；反弹的 a 滑上传送带减速 0.25 m（中点）后对称折返，回 F 共耗时 2.25 s。",
        chalk: [
            { text: "F → B 耗时 t_1 = L_BF / 2 = 0.875 s", tone: "normal" },
            { text: "传送带往返（中点折返）：t_带 = 2×2/8 = 0.50 s", tone: "formula" },
            { text: "回到 F 点总历时：Δt = 2×0.875 + 0.50 = 2.25 s", tone: "accent" },
        ],
    },
    {
        id: "ch6", short: "06二次碰撞", title: "六  2.25 T 相位与二次碰撞方向",
        qIdx: 3, vBelt: 3, tStart: 2.25, tEnd: 3.35, pauseAt: 3.0461,
        anchor: "col2", showForces: false, showGuides: true, showClock: true,
        subtitle: "Δt = 2.25 s = 2T + T/4 时 b 恰在最左压缩极点正要向右回弹，随后在 t≈2.32 s 迎面相撞：弹簧压缩、b 沿 FE 方向！",
        chalk: [
            { text: "a 抵 F 时：Δt = 2.25 T = 2T + T/4（b 在最左端）", tone: "formula" },
            { text: "a 越过 F 追及 b（Δt ≈ 2.322 s < 2.50 T）", tone: "normal" },
            { text: "结论：弹簧处于压缩状态，b 沿 FE 方向（向右）！", tone: "accent" },
        ],
    },
];
