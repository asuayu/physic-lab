const translateModel = (() => {
    const LEG = Math.SQRT2;
    const MAX_HEIGHT = 1.41;
    const EPSILON = 1e-9;
    const POINT = (x, y, t) => ({ x, y, t });
    const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
    const radiansToDegrees = (x) => x * 180 / Math.PI;
    const measure = (x) => Number(x.toFixed(3)).toString();

    // Coordinates in r, time in m/(qB), incoming velocity +x. At B outward,
    // q>0 bends clockwise, so x=sin t and y=h-1+cos t.
    function trajectoryAt(h, direction, t) {
        return POINT(Math.sin(t), h + direction * (Math.cos(t) - 1), t);
    }

    function translateExit(h, direction = 1) {
        h = clamp(h, 0, LEG);
        direction = direction < 0 ? -1 : 1;
        let angle, edge, touch = null;
        if (direction < 0) {
            // BC: sin t - cos t = BC intercept - 1 - entry height. It is
            // strictly increasing through these roots, hence a genuine exit.
            angle = Math.PI / 4 + Math.asin(clamp((LEG - 1 - h) / LEG, -1, 1));
            edge = "BC";
        } else if (h > 1) {
            // BC: sin t + cos t = BC intercept + 1 - entry height.
            // Take the first root, on the increasing (outward-crossing) branch.
            angle = Math.asin(clamp((LEG + 1 - h) / LEG, -1, 1)) - Math.PI / 4;
            edge = "BC";
        } else {
            angle = Math.acos(clamp(1 - h, -1, 1));
            edge = "AC";
            if (h === 1) {
                // At 45°, x+y attains a local maximum exactly on BC.
                // There is no outward crossing; the particle later exits AC.
                touch = trajectoryAt(1, 1, Math.PI / 4);
            }
        }
        return { ...trajectoryAt(h, direction, angle), edge, touch };
    }

    function orbit(h, direction, color, main) {
        const exit = translateExit(h, direction);
        const segments = Math.max(2, Math.ceil(exit.t * 64));
        const moments = exit.t === 0 ? [0] : Array.from({ length: segments + 1 }, (_, i) => exit.t * i / segments);
        if (exit.touch && !moments.some((t) => Math.abs(t - exit.touch.t) < EPSILON)) {
            moments.push(exit.touch.t);
            moments.sort((a, b) => a - b);
        }
        return {
            path: moments.map((t) => trajectoryAt(h, direction, t)), color, main,
            circle: { x: 0, y: h - direction, r: 1 },
        };
    }

    const translateScene = {
        title: "平移圆：等腰直角三角形",
        explanation: "粒子从 AB 上不同高度水平射入，速度和半径都相同，轨迹圆只沿竖直方向平移。图中取 r=mv/(qB)，由临界轨迹与 BC 相切可得 AB=AC=√2r。相切不等于离开，要看粒子之后是否仍在磁场内。",
        hint: "先选「临界入射」，看 45° 时只碰到 BC、90° 时才垂直穿出 AC；再提高入射点比较，并反向磁场验证最长时间是否相同。",
        controls: [
            { id: "entryHeight", label: "入射高度 h/r", min: 0, max: MAX_HEIGHT, step: 0.01, value: 1 },
            { id: "fieldDirection", label: "磁场方向（−1 向里，+1 向外）", min: -1, max: 1, step: 2, value: 1 },
        ],
        presets: [
            { label: "较低：穿出 AC", values: { entryHeight: 0.58, fieldDirection: 1 } },
            { label: "临界：相切后仍在场内", values: { entryHeight: 1, fieldDirection: 1 } },
            { label: "较高：提前穿出 BC", values: { entryHeight: 1.14, fieldDirection: 1 } },
            { label: "反向：从 A 附近入射", values: { entryHeight: 0.02, fieldDirection: -1 } },
        ],
        create(params = {}) {
            const rawHeight = Number(params.entryHeight ?? 1);
            const h = clamp(Number.isFinite(rawHeight) ? rawHeight : 1, 0, MAX_HEIGHT);
            const direction = Number(params.fieldDirection ?? 1) < 0 ? -1 : 1;
            const exit = translateExit(h, direction);
            const standard = direction > 0 ? [0.22, 0.58, 1, 1.14, 1.28] : [0.02, 0.38, 0.72, 1.02, 1.28];
            const alternatives = standard.filter((height) => Math.abs(height - h) > 0.035);
            const colors = ["#65bdda", "#8de0bd", "#beabfa", "#efa1ad", "#9ab7df"];
            const particles = [...alternatives.map((height, i) => orbit(height, direction, colors[i], false)), orbit(h, direction, "#facc68", true)];
            const lines = [...alternatives, h].map((height) => ({ points: [[-0.34, height], [-0.025, height]], kind: "arrow" }));
        lines.push({ points: [[0, Math.min(0, h - direction)], [0, Math.max(LEG, h - direction)]], kind: "guide" });
            const labels = [
                { x: -0.075, y: -0.10, text: "A" },
                { x: -0.075, y: LEG + 0.10, text: "B" },
                { x: LEG + 0.09, y: -0.07, text: "C" },
            ];
            if (exit.t > EPSILON) {
                const extension = 0.16;
                lines.push({ points: [[exit.x, exit.y], [exit.x + extension * Math.cos(exit.t), exit.y - direction * extension * Math.sin(exit.t)]], kind: "arrow" });
                labels.push({ x: exit.x + (exit.edge === "BC" ? 0.07 : -0.1), y: exit.y + (exit.edge === "BC" ? 0.09 : -0.19), text: exit.edge + " 出界" });
            }
            if (exit.touch) {
                labels.push({ x: exit.touch.x + 0.16, y: exit.touch.y + 0.13, text: "BC 相切（未出界）" });
                lines.push({ points: [[exit.touch.x, exit.touch.y], [exit.touch.x + 0.12, exit.touch.y + 0.09]], kind: "guide" });
            }
            const reverseMax = translateExit(0, -1);
            const midpoint = translateExit(LEG / 2, 1);
            const maximum = direction > 0 ? Math.PI / 2 : reverseMax.t;
            // Fixed viewport dimensions across all entry heights and both field directions
            // so the triangular magnetic field never rescales while translating the circle.
            const view = direction > 0 ? [-1.14, -2.08, 1.65, 1.68] : [-1.14, -0.32, 1.65, 3.44];
            return {
                view,
                fields: [{ kind: "magnetic", points: [[0, 0], [0, LEG], [LEG, 0]], direction }],
                lines,
                labels,
                particles,
                duration: Math.max(...particles.map((particle) => particle.path.at(-1).t), 0.25) + 0.25,
                metrics: [
                    ["入射点高度", `${measure(h)} r`],
                    ["首次真正出场", exit.t > EPSILON ? `${exit.edge} 边 · 偏转 ${measure(radiansToDegrees(exit.t))}°` : "A 点，入场时间为零"],
                    ["在场时间", `${measure(exit.t)} m/(qB)`],
                    ["当前方向最长偏转", direction > 0 ? "90°（h = r）" : `${measure(radiansToDegrees(maximum))}°（h = 0 的极限）`],
                    ...(exit.touch ? [["接触 BC", "45° 相切，继续在场内"]] : []),
                    ...(direction > 0 ? [["AB 中点入射", `AC 出界，距 A ${measure(midpoint.x)} r`]] : []),
                ],
                status: exit.touch ? "45° 时与 BC 相切，但真正离开磁场是在 90° 穿过 AC 时。" :
                    direction < 0 ? "反向后轨迹向上弯，从 BC 出界；入射点越靠近 A，在场时间越长。" :
                    `此轨迹从 ${exit.edge} 边第一次穿出磁场。`,
            };
        },
    };
    return { translateScene, translateExit };
})();

export const translateScene = translateModel.translateScene;
export const translateExit = translateModel.translateExit;
