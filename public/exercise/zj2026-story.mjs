export const SUBQUESTIONS = [
    { id: "q1a", label: "(1)① 求第一次过 $B$ 点速度 $v_B$", tag: "动能定理", chapter: 0 },
    { id: "q1b", label: "(1)② 求第一次过 $D$ 点侧壁弹力 $N$", tag: "圆周向心力", chapter: 1 },
    { id: "q1c", label: "(1)③ 求首碰后弹簧最大势能 $E_p$", tag: "弹性碰撞", chapter: 2 },
    { id: "q2", label: "(2) $v'=3\\,\\text{m/s}$ 时二次碰撞状态与方向", tag: "折返与相位", chapter: 4 },
];

export const CHAPTERS = [
    {
        id: "ch1", short: "01过B点", title: "一　传送带减速求 $v_B$",
        qIdx: 0, vBelt: 0, tStart: 0, tEnd: 0.1404, motionSec: 4.2, holdSec: 3.4,
        anchor: "B", showForces: true, showGuides: true, showClock: false,
        subtitle: "传送带静止，物块 $a$ 在 $AB$ 段受向左滑动摩擦力做匀减速运动，抵达 $B$ 点速度恰为 $3\\,\\text{m/s}$。",
        chalk: [
            { text: "静止传送带：$a_f = \\mu g = 8\\,\\text{m/s}^2$（方向向左）", tone: "normal" },
            { text: "$-\\mu mg L_{AB} = \\dfrac{1}{2}mv_B^2 - \\dfrac{1}{2}mv_0^2$", tone: "formula" },
            { text: "代入 $v_0=\\sqrt{17}\\,\\text{m/s},\\ L_{AB}=0.5\\,\\text{m} \\Rightarrow v_B = 3\\,\\text{m/s}$", tone: "accent" },
        ],
    },
    {
        id: "ch2", short: "02D点弹力", title: "二　光滑圆弧 $D$ 点侧壁弹力",
        qIdx: 1, vBelt: 0, tStart: 0.1404, tEnd: 0.432, motionSec: 4.4, holdSec: 3.4,
        anchor: "D", showForces: true, showGuides: true, showClock: false,
        subtitle: "$BCDEF$ 轨道光滑，$a$ 保持 $3\\,\\text{m/s}$ 匀速滑行；经半圆弧 $D$ 点时外侧壁弹力提供水平向心力。",
        chalk: [
            { text: "$B \\to D$ 光滑无摩擦，速率不变：$v_D = v_B = 3\\,\\text{m/s}$", tone: "normal" },
            { text: "侧壁弹力指向圆心 $O$：$N = m\\dfrac{v_D^2}{R}$", tone: "formula" },
            { text: "$N = 0.1 \\times \\dfrac{3^2}{0.3} = 3\\,\\text{N}$", tone: "accent" },
        ],
    },
    {
        id: "ch3", short: "03弹性碰撞", title: "三　$F$ 点弹性正碰（$m$ 撞 $5m$）",
        qIdx: 2, vBelt: 0, tStart: 0.432, tEnd: 0.78, motionSec: 4.5, holdSec: 3.6,
        anchor: "F", showForces: false, showGuides: true, showClock: false,
        subtitle: "轻块 $a$ 以 $3\\,\\text{m/s}$ 弹性正碰静止重块 $b$（$5m$），$a$ 以 $2\\,\\text{m/s}$ 原路反弹，$b$ 获 $1\\,\\text{m/s}$ 向左冲入弹簧。",
        chalk: [
            { text: "动量守恒：$mv_B = mv_a + 5mv_b$", tone: "formula" },
            { text: "机械能守恒：$\\dfrac{1}{2}mv_B^2 = \\dfrac{1}{2}mv_a^2 + \\dfrac{1}{2}(5m)v_b^2$", tone: "formula" },
            { text: "解得：$v_a = -2\\,\\text{m/s}$（反弹），$v_b = 1\\,\\text{m/s}$（向左）", tone: "accent" },
        ],
    },

    {
        id: "ch4", short: "04最大势能", title: "四　弹簧压缩与最大弹性势能",
        qIdx: 2, vBelt: 0, tStart: 0.7237, tEnd: 0.9737, motionSec: 4.2, holdSec: 3.5,
        anchor: "spring", showForces: false, showGuides: true, showClock: true,
        subtitle: "碰撞后 $b$ 沿 $FG$ 向左压缩轻弹簧，历时 $\\dfrac{T}{4}=0.25\\,\\text{s}$ 达最左端，动能全部转为最大势能 $0.25\\,\\text{J}$。",
        chalk: [
            { text: "$b$ 与弹簧构成简谐振子，周期 $T = 1\\,\\text{s}$", tone: "normal" },
            { text: "速度减为零时势能最大：$E_{p\\max} = \\dfrac{1}{2}(5m)v_b^2$", tone: "formula" },
            { text: "$E_{p\\max} = \\dfrac{1}{2} \\times 0.5 \\times 1^2 = 0.25\\,\\text{J}$", tone: "accent" },
        ],
    },
    {
        id: "ch5", short: "05传送带折返", title: "五　传送带 $v'=3\\,\\text{m/s}$ 折返计时",
        qIdx: 3, vBelt: 3, tStart: 0.7237, tEnd: 2.9737, motionSec: 6.2, holdSec: 3.8,
        anchor: "beltTurn", showForces: true, showGuides: true, showClock: true,
        subtitle: "$v'=3\\,\\text{m/s}$ 时首次到 $B$ 仍恰为 $3\\,\\text{m/s}$；反弹的 $a$ 滑上传送带减速 $0.25\\,\\text{m}$（中点）后对称折返，回 $F$ 共历时 $2.25\\,\\text{s}$。",
        chalk: [
            { text: "$F \\to B$ 耗时：$t_1 = \\dfrac{L_{BF}}{|v_a|} = \\dfrac{7/4}{2} = 0.875\\,\\text{s}$", tone: "formula" },
            { text: "传送带对称往返（中点折返）：$t_{\\text{带}} = \\dfrac{2|v_a|}{a_f} = 0.50\\,\\text{s}$", tone: "formula" },
            { text: "再次回到 $F$ 点总历时：$\\Delta t = 2t_1 + t_{\\text{带}} = 2.25\\,\\text{s}$", tone: "accent" },
        ],
    },
    {
        id: "ch6", short: "06二次碰撞", title: "六　$2.25\\,T$ 相位与二次碰撞方向",
        qIdx: 3, vBelt: 3, tStart: 2.72, tEnd: 3.0461, motionSec: 5.0, holdSec: 4.5,
        anchor: "col2", showForces: false, showGuides: true, showClock: true,
        subtitle: "$\\Delta t = 2.25\\,\\text{s} = 2T + \\dfrac{1}{4}T$ 时 $b$ 恰在最左端正要向右回弹，随后在 $\\Delta t \\approx 2.32\\,\\text{s}$ 迎面相撞：弹簧压缩，$b$ 沿 $FE$ 方向！",
        chalk: [
            { text: "$a$ 抵 $F$ 时：$\\Delta t = 2.25\\,T = 2T + \\dfrac{1}{4}T$（$b$ 在最左端）", tone: "formula" },
            { text: "$a$ 越过 $F$ 追及 $b$（$\\Delta t \\approx 2.322\\,\\text{s} < 2.50\\,T$）", tone: "normal" },
            { text: "结论：弹簧处于压缩状态，$b$ 沿 $FE$ 方向（向右）！", tone: "accent" },
        ],
    },
];
