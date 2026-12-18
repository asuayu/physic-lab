/** Canvas runner for dimensionless, piecewise analytic trajectories. */
export function paintScene(ctx, width, height, scene, time, guides = true) {
    const [xmin, ymin, xmax, ymax] = scene.view;
    const margin = width < 480 ? 18 : 30;
    const scale = Math.max(1, Math.min((width - 2 * margin) / (xmax - xmin), (height - 2 * margin) / (ymax - ymin)));
    const sx = (x) => (width - (xmax - xmin) * scale) / 2 + (x - xmin) * scale;
    const sy = (y) => (height - (ymax - ymin) * scale) / 2 + (ymax - y) * scale;
    const path = (points, close = false) => {
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
        if (close) ctx.closePath();
    };
    const mark = (x, y, radius, fill, stroke) => {
        ctx.beginPath();
        ctx.arc(sx(x), sy(y), radius, 0, 2 * Math.PI);
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.25; ctx.stroke(); }
    };
    function arrow(x0, y0, x1, y1, size = 6) {
        const dx = x1 - x0, dy = y1 - y0;
        const norm = Math.hypot(dx, dy);
        if (norm < 1e-8) return;
        const ux = dx / norm, uy = dy / norm;
        ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        ctx.moveTo(x1 - ux * size + uy * size * .52, y1 - uy * size - ux * size * .52);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1 - ux * size - uy * size * .52, y1 - uy * size + ux * size * .52);
    }
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    for (const field of scene.fields) {
        const isAnnulus = field.kind === "annulus";
        ctx.beginPath();
        if (isAnnulus) {
            const cx = sx(field.center[0]), cy = sy(field.center[1]);
            ctx.arc(cx, cy, field.outerRadius * scale, 0, 2 * Math.PI);
            ctx.arc(cx, cy, field.innerRadius * scale, 0, 2 * Math.PI, true);
        } else if (field.center) {
            ctx.arc(sx(field.center[0]), sy(field.center[1]), field.radius * scale, 0, 2 * Math.PI);
        } else path(field.points, true);
        ctx.fillStyle = field.kind === "electric" ? "rgba(17, 58, 59, 0.82)" : "rgba(42, 31, 86, 0.56)";
        ctx.fill(isAnnulus ? "evenodd" : "nonzero");
        ctx.strokeStyle = field.kind === "electric" ? "#76c4b7" : "#a78bfa";
        ctx.lineWidth = 1.6;
        if (isAnnulus) {
            const cx = sx(field.center[0]), cy = sy(field.center[1]);
            ctx.beginPath(); ctx.arc(cx, cy, field.outerRadius * scale, 0, 2 * Math.PI); ctx.stroke();
            ctx.beginPath(); ctx.strokeStyle = "#38bdf8"; ctx.arc(cx, cy, field.innerRadius * scale, 0, 2 * Math.PI); ctx.stroke();
        } else ctx.stroke();
        ctx.save();
        ctx.beginPath();
        if (isAnnulus) {
            const cx = sx(field.center[0]), cy = sy(field.center[1]);
            ctx.arc(cx, cy, field.outerRadius * scale, 0, 2 * Math.PI);
            ctx.arc(cx, cy, field.innerRadius * scale, 0, 2 * Math.PI, true);
            ctx.clip("evenodd");
        } else if (field.center) {
            ctx.arc(sx(field.center[0]), sy(field.center[1]), field.radius * scale, 0, 2 * Math.PI);
            ctx.clip();
        } else { path(field.points, true); ctx.clip(); }
        const gap = width < 460 ? 24 : 30;
        ctx.strokeStyle = field.kind === "electric" ? "#498f89" : "rgba(167, 139, 250, 0.38)";
        ctx.fillStyle = "rgba(167, 139, 250, 0.56)";
        ctx.lineWidth = 1.05;
        for (let x = gap / 2; x < width; x += gap) for (let y = gap / 2; y < height; y += gap) {
            ctx.beginPath();
            if (field.kind === "electric") {
                const d = field.direction || -1;
                if (field.vector) { const [vx, vy] = field.vector; arrow(x - 9 * vx, y + 9 * vy, x + 9 * vx, y - 9 * vy, 4); }
                else arrow(x - d * 9, y, x + d * 9, y, 4);
                ctx.stroke();
            } else if (field.direction === -1) {
                ctx.moveTo(x - 2.6, y - 2.6); ctx.lineTo(x + 2.6, y + 2.6);
                ctx.moveTo(x + 2.6, y - 2.6); ctx.lineTo(x - 2.6, y + 2.6); ctx.stroke();
            } else {
                ctx.arc(x, y, 2.7, 0, 2 * Math.PI); ctx.stroke();
                ctx.beginPath(); ctx.arc(x, y, 0.9, 0, 2 * Math.PI); ctx.fill();
            }
        }
        ctx.restore();
    }
    for (const overlay of scene.overlays || []) {
        path(overlay.points, true);
        ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
        ctx.fill();
        ctx.strokeStyle = "rgba(192, 132, 252, 0.82)";
        ctx.lineWidth = 1.7;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    for (const line of scene.lines) {
        const points = line.points;
        const styleMap = {
            boundary: ["#7dd3fc", 2.0, [6, 4]],
            arrow: ["#6ee7b7", 1.7, []],
            rhombus: ["#34d399", 1.8, [4, 3]],
            chord: ["#fb7185", 1.7, [5, 4]],
            rectOutline: ["#38bdf8", 1.9, []],
            dim: ["#93c5fd", 1.4, [3, 3]],
            guide: ["#64748b", 1.25, [5, 4]],
        };
        const [col, lw, dash] = styleMap[line.kind] || ["#9ab4cd", 1.35, []];
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash);
        if (line.kind === "arrow" && points.length === 2) {
            ctx.beginPath();
            arrow(sx(points[0][0]), sy(points[0][1]), sx(points[1][0]), sy(points[1][1]));
        } else path(points);
        ctx.stroke();
    }
    ctx.setLineDash([]);
    const circleLabels=[];
    for (const particle of scene.particles) {
        const points = particle.path;
        if (!points.length) continue;
        const color = particle.main ? "#ffe083" : (particle.color || "#a6d9ed");
        if (guides) {
            ctx.save();
            if (particle.circle && particle.main) {
                ctx.beginPath();
                ctx.arc(sx(particle.circle.x), sy(particle.circle.y), particle.circle.r * scale, 0, 2 * Math.PI);
                ctx.strokeStyle = "#d4bcff";
                ctx.lineWidth = 1.35; ctx.globalAlpha = .72;
                ctx.setLineDash([5, 5]); ctx.stroke();
                if (!particle.events) {
                    ctx.beginPath(); ctx.moveTo(sx(particle.circle.x),sy(particle.circle.y));
                    ctx.lineTo(sx(points[0].x),sy(points[0].y)); ctx.stroke();
                    ctx.setLineDash([]); ctx.globalAlpha=1;
                    mark(particle.circle.x,particle.circle.y,3.2,"#8fe5ff");
                    circleLabels.push({x:particle.circle.x+13/scale,y:particle.circle.y+13/scale,text:"圆心",color:"#a9e8ff"});
                }
            }
            ctx.beginPath();
            points.forEach(({x, y}, i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)));
            ctx.strokeStyle = color;
            ctx.lineWidth = particle.main ? 1.7 : 1.2;
            ctx.globalAlpha = particle.main ? .58 : .34;
            ctx.setLineDash([4, 3]); ctx.stroke();
            ctx.restore();
            if (particle.circle && !particle.main && !particle.events) {
                ctx.save(); ctx.globalAlpha=.65; mark(particle.circle.x,particle.circle.y,2.4,color); ctx.restore();
            }
        }
        let i = 0;
        while (i + 1 < points.length && points[i + 1].t <= time) i++;
        const a = points[i], b = points[i + 1];
        const f = b && b.t > a.t ? Math.max(0, Math.min(1, (time - a.t) / (b.t - a.t))) : 0;
        const position = b ? { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y) } : a;
        if (time < points[0].t) continue;
        if (i || f) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(sx(points[0].x), sy(points[0].y));
            for (let n = 1; n <= i; n++) ctx.lineTo(sx(points[n].x), sy(points[n].y));
            ctx.lineTo(sx(position.x), sy(position.y));
            ctx.strokeStyle = color;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.globalAlpha = particle.main ? .96 : .72;
            ctx.lineWidth = particle.main ? 3.1 : 1.6;
            if (particle.main) { ctx.shadowColor = color; ctx.shadowBlur = 10; }
            ctx.stroke();
            ctx.restore();
        }
        const end = points[points.length - 1];
        const finished = time + 1e-6 >= end.t;
        if (particle.main) {
            ctx.save();
            ctx.shadowColor = "#fbbf24";
            ctx.shadowBlur = 14;
            mark(position.x, position.y, 5.4, finished ? "#fff5c6" : "#fbbf24", "#fef3c7");
            ctx.restore();
        } else {
            mark(position.x, position.y, 3.2, color, null);
        }
        if (particle.main && b && b.t>a.t && Math.hypot(b.x-a.x,b.y-a.y)/(b.t-a.t)>.05 && time>.02) {
            const dx=sx(b.x)-sx(a.x), dy=sy(b.y)-sy(a.y), m=Math.hypot(dx,dy);
            const x=sx(position.x),y=sy(position.y),ux=dx/m,uy=dy/m;
            ctx.beginPath(); arrow(x+ux*7,y+uy*7,x+ux*24,y+uy*24,5.5);
            ctx.strokeStyle="#4ade80"; ctx.lineWidth=1.8; ctx.stroke();
        }
    }
    const size = width < 480 ? 12 : 14;
    ctx.font = `650 ${size}px "Segoe UI","Microsoft YaHei",system-ui,sans-serif`;
    ctx.lineJoin = "round";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const label of [...scene.labels,...circleLabels]) {
        const limit = Math.min(width - 22, ctx.measureText(label.text).width);
        const x = Math.min(width - 9 - limit / 2, Math.max(9 + limit / 2, sx(label.x)));
        const y = Math.min(height - 10, Math.max(10, sy(label.y)));
        ctx.strokeStyle = "#081322"; ctx.lineWidth = 3;
        ctx.strokeText(label.text, x, y, width - 22);
        ctx.fillStyle = label.color || "#e6f0ff";
        ctx.fillText(label.text, x, y, width - 22);
    }
    ctx.restore();
}
