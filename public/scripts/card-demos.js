/* 物理互动演示实验室 · 二级结论速查卡按需动态演示模块 (Scheme C) */
(() => {
  'use strict';

  // 1. 已有独立互动实验直达映射
  const LAB_LINKS = {
    'k01-04': { url: '/追及相遇.html', label: '打开完整「追及相遇」实验' },
    'k02-01': { url: '/平抛对比v1.html', label: '打开完整「平抛对比」实验' },
    'k02-03': { url: '/小船渡河v1.html', label: '打开完整「小船渡河」实验' },
    'k02-04': { url: '/圆周运动v1.html', label: '打开完整「竖直圆周」实验' },
    'k02-09': { url: '/卫星变轨v1.html', label: '打开完整「卫星变轨」实验' },
    'k03-02': { url: '/电场电势分布.html', label: '打开完整「电场电势分布」实验' },
    'k03-07': { url: '/示波器原理.html', label: '打开完整「示波器偏转」实验' },
    'k05-10': { url: '/波的干涉v1.html', label: '打开完整「波的干涉」实验' },
    'k05-11': { url: '/马赫锥.html', label: '打开完整「多普勒 / 马赫锥」实验' },
    'k06-08': { url: '/半波损失.html', label: '打开完整「半波损失与薄膜干涉」实验' },
    'k06-09': { url: '/热路面蜃景演示.html', label: '打开完整「蜃景折射」实验' },
    'k07-04': { url: '/有界磁场旋转圆.html', label: '打开完整「有界磁场旋转圆」实验' }
  };

  let activeCleanup = null;

  function el(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'className') node.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else node.setAttribute(k, v);
    }
    if (text) node.textContent = text;
    return node;
  }

  function makeCanvas(host, w = 520, h = 230) {
    const canvas = el('canvas', { className: 'demoCanvas', width: w * 2, height: h * 2 });
    canvas.style.width = '100%';
    canvas.style.maxWidth = w + 'px';
    canvas.style.aspectRatio = `${w} / ${h}`;
    host.append(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    return { canvas, ctx, w, h };
  }

  function addSlider(parent, label, min, max, step, value, unit, onChange) {
    const wrap = el('label', { className: 'demoSlider' });
    const head = el('span', { className: 'demoSliderHead' });
    const nameEl = el('span', {}, label);
    const valEl = el('strong', {}, `${value}${unit}`);
    head.append(nameEl, valEl);
    const input = el('input', { type: 'range', min, max, step, value });
    input.addEventListener('input', () => {
      const v = parseFloat(input.value);
      valEl.textContent = `${v}${unit}`;
      onChange(v);
    });
    wrap.append(head, input);
    parent.append(wrap);
    return {
      input,
      get value() { return parseFloat(input.value); },
      setValue(v) {
        input.value = v;
        valEl.textContent = `${v}${unit}`;
      }
    };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw = 2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const hl = Math.min(8, Math.max(5, len * 0.25));
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function addPlayToggle(controls, onToggle) {
    const btn = el('button', { type: 'button', className: 'demoBtn' }, '⏸ 暂停');
    let playing = true;
    btn.addEventListener('click', () => {
      playing = !playing;
      btn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
      onToggle(playing);
    });
    controls.append(btn);
    return { isPlaying: () => playing };
  }

  // 2. 八大高频物理模型交互微仿真
  const DEMOS = {
    // (1) 匀变速直线运动三个推论：实时比较 v_{t/2} 与 v_{x/2}
    'k01-01'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 215);
      let v0 = 2, v1 = 10;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 56, oy = 180, pw = 395, ph = 148;
        const vmax = 14;
        const yOf = v => oy - (v / vmax) * ph;
        // 梯形位移面积
        ctx.fillStyle = tone + '18';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox, yOf(v0));
        ctx.lineTo(ox + pw, yOf(v1));
        ctx.lineTo(ox + pw, oy);
        ctx.closePath();
        ctx.fill();
        // 坐标轴
        drawArrow(ctx, ox, oy, ox + pw + 22, oy, '#2c4154', 1.5);
        drawArrow(ctx, ox, oy, ox, oy - ph - 14, '#2c4154', 1.5);
        ctx.fillStyle = '#2c4154';
        ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('t', ox + pw + 26, oy + 4);
        ctx.fillText('v', ox - 16, oy - ph - 8);
        // 速度直线
        ctx.strokeStyle = tone;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ox, yOf(v0));
        ctx.lineTo(ox + pw, yOf(v1));
        ctx.stroke();
        // 中间时刻 t/2
        const vt = (v0 + v1) / 2;
        const tx = ox + pw * 0.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#9c3850';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, oy); ctx.lineTo(tx, yOf(vt)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, yOf(vt)); ctx.lineTo(tx, yOf(vt)); ctx.stroke();
        // 中间位置 x/2
        const vx = Math.sqrt((v0 * v0 + v1 * v1) / 2);
        const frac = v1 === v0 ? 0.5 : (vx - v0) / (v1 - v0);
        const xx = ox + pw * frac;
        ctx.strokeStyle = '#1b6b63';
        ctx.beginPath(); ctx.moveTo(xx, oy); ctx.lineTo(xx, yOf(vx)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, yOf(vx)); ctx.lineTo(xx, yOf(vx)); ctx.stroke();
        ctx.setLineDash([]);
        // 节点
        ctx.fillStyle = '#9c3850';
        ctx.beginPath(); ctx.arc(tx, yOf(vt), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('t/2', tx - 9, oy + 16);
        ctx.fillText(`v(t/2)=${vt.toFixed(2)}`, tx - 30, yOf(vt) - 10);
        ctx.fillStyle = '#1b6b63';
        ctx.beginPath(); ctx.arc(xx, yOf(vx), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('x/2', xx - 9, oy + 29);
        ctx.fillText(`v(x/2)=${vx.toFixed(2)}`, Math.min(ox + pw - 78, xx + 8), yOf(vx) - 8);
        // 端点标签
        ctx.fillStyle = '#2c4154';
        ctx.fillText(`${v0.toFixed(1)}`, ox - 28, yOf(v0) + 4);
        ctx.fillText(`${v1.toFixed(1)}`, ox + pw + 6, yOf(v1) + 4);
        readout.textContent = `中间时刻速率 v_{t/2} = ${vt.toFixed(2)} m/s   ·   中间位置速率 v_{x/2} = ${vx.toFixed(2)} m/s   ·   差值 Δv = ${(vx - vt).toFixed(2)} m/s（恒 ≥ 0）`;
      }
      addSlider(controls, '初速度 v₀', 0, 12, 0.5, v0, ' m/s', val => { v0 = val; draw(); });
      addSlider(controls, '末速度 v', 0, 12, 0.5, v1, ' m/s', val => { v1 = val; draw(); });
      draw();
      return () => {};
    },

    // (2) 追及相遇临界条件：双车跑道 + v-t 图
    'k01-04'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 225);
      let a = 2.0, d0 = 20, vb = 8;
      let t = 0, playing = true, raf = 0, last = performance.now();
      const tMax = 9;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 上半：双车跑道
        const rx = 38, rw = 424;
        const tSame = vb / a;
        const xA = 0.5 * a * t * t;
        const xB = d0 + vb * t;
        const sMax = Math.max(d0 + vb * tMax, 0.5 * a * tMax * tMax, 100);
        const px = x => rx + (x / sMax) * rw;
        ctx.strokeStyle = '#cbd5df'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(rx, 46); ctx.lineTo(rx + rw, 46); ctx.stroke();
        // A 车（追车，从静止加速）
        ctx.fillStyle = '#9c3850';
        ctx.fillRect(px(xA) - 10, 28, 20, 12);
        ctx.fillStyle = '#9c3850'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('A', px(xA) - 4, 24);
        // B 车（匀速）
        ctx.fillStyle = tone;
        ctx.fillRect(px(xB) - 10, 50, 20, 12);
        ctx.fillStyle = tone;
        ctx.fillText('B', px(xB) - 4, 73);
        // 下半：v-t 图
        const ox = 48, oy = 198, pw = 408, ph = 104;
        const vmax = Math.max(a * tMax, vb + 4, 16);
        const sx = tt => ox + (tt / tMax) * pw;
        const sy = vv => oy - (vv / vmax) * ph;
        // 共速前面积（距离缩减/增大）
        const tFill = Math.min(tSame, tMax);
        ctx.fillStyle = '#d4904833';
        ctx.beginPath();
        ctx.moveTo(sx(0), sy(vb));
        ctx.lineTo(sx(tFill), sy(vb));
        ctx.lineTo(sx(0), sy(0));
        ctx.closePath(); ctx.fill();
        drawArrow(ctx, ox, oy, ox + pw + 18, oy, '#2c4154', 1.4);
        drawArrow(ctx, ox, oy, ox, oy - ph - 12, '#2c4154', 1.4);
        ctx.fillStyle = '#2c4154'; ctx.fillText('t', ox + pw + 22, oy + 4); ctx.fillText('v', ox - 14, oy - ph - 6);
        ctx.strokeStyle = tone; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sx(0), sy(vb)); ctx.lineTo(sx(tMax), sy(vb)); ctx.stroke();
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(tMax), sy(a * tMax)); ctx.stroke();
        if (tSame <= tMax) {
          ctx.setLineDash([4, 3]); ctx.strokeStyle = '#546270'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(sx(tSame), sy(vb)); ctx.lineTo(sx(tSame), oy); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#172533';
          ctx.beginPath(); ctx.arc(sx(tSame), sy(vb), 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(`共速 ${tSame.toFixed(1)}s`, sx(tSame) - 24, oy + 15);
        }
        // 当前时刻游标
        ctx.strokeStyle = '#132a3e88'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(sx(t), oy - ph); ctx.lineTo(sx(t), oy); ctx.stroke();
        const maxGap = d0 + 0.5 * vb * tSame;
        const tCatch = (vb + Math.sqrt(vb * vb + 2 * a * d0)) / a;
        readout.textContent = `当前 t=${t.toFixed(1)}s  ·  共速时刻 t=${tSame.toFixed(2)}s（最大间距 ${maxGap.toFixed(1)}m）  ·  追上时刻 t=${tCatch.toFixed(2)}s`;
      }
      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playing) { t += dt; if (t > tMax) t = 0; }
        draw();
        raf = requestAnimationFrame(tick);
      }
      addSlider(controls, 'A 加速度 a', 1, 5, 0.2, a, ' m/s²', v => { a = v; });
      addSlider(controls, 'B 速度 vB', 4, 14, 0.5, vb, ' m/s', v => { vb = v; });
      addSlider(controls, '初始间距 d₀', 5, 45, 1, d0, ' m', v => { d0 = v; });
      addPlayToggle(controls, p => { playing = p; });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    },

    // (3) 共点力平衡与动态三角形：拖动 F₂ 角度看最小力临界
    'k01-06'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 225);
      let theta1 = 35; // F₁ 与水平方向夹角（固定）
      let theta2 = 55; // F₂ 与竖直方向夹角（可调）
      const G = 100;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const r1 = (theta1 * Math.PI) / 180;
        const r2 = (theta2 * Math.PI) / 180;
        // F1 方向单位向量 (cos r1, -sin r1)，F2 方向 (-sin r2, -cos r2)
        // F1 cos r1 - F2 sin r2 = 0; F1 sin r1 + F2 cos r2 = G
        const denom = Math.cos(r1 - r2);
        const F1 = (G * Math.sin(r2)) / denom;
        const F2 = (G * Math.cos(r1)) / denom;
        const scale = 1.15;
        const ax = 155, ay = 40; // G 起点
        const bx = ax, by = ay + G * scale; // G 终点
        const cx = bx + F1 * Math.cos(r1) * scale;
        const cy = by - F1 * Math.sin(r1) * scale;
        // F1 固定方向参考虚线
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 220 * Math.cos(r1), by - 220 * Math.sin(r1));
        ctx.stroke();
        // 最小力垂直线
        const F2min = G * Math.cos(r1);
        const mx = bx + G * Math.sin(r1) * Math.cos(r1) * scale;
        const my = by - G * Math.sin(r1) * Math.sin(r1) * scale;
        ctx.strokeStyle = '#1b6b6377';
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ax, ay); ctx.stroke();
        ctx.setLineDash([]);
        // 三条力矢量首尾相接
        drawArrow(ctx, ax, ay, bx, by, '#9c3850', 2.8);
        drawArrow(ctx, bx, by, cx, cy, '#1b6b63', 2.6);
        drawArrow(ctx, cx, cy, ax, ay, tone, 2.6);
        ctx.font = '12.5px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#9c3850'; ctx.fillText(`G = 100 N`, ax - 76, (ay + by) / 2);
        ctx.fillStyle = '#1b6b63'; ctx.fillText(`F₁ = ${F1.toFixed(1)} N`, (bx + cx) / 2 + 8, (by + cy) / 2 + 12);
        ctx.fillStyle = tone; ctx.fillText(`F₂ = ${F2.toFixed(1)} N`, (cx + ax) / 2 - 20, (cy + ay) / 2 - 12);
        // 直角提示
        const isMin = Math.abs(theta1 - theta2) < 3;
        if (isMin) {
          ctx.fillStyle = '#1b6b63';
          ctx.fillText('★ F₂ ⊥ F₁，此时 F₂ 最小！', 285, 196);
        }
        // 右侧说明框
        ctx.fillStyle = '#546270'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(`理论最小 F₂ = G cos θ₁ = ${F2min.toFixed(1)} N`, 285, 34);
        ctx.fillText(`发生在 θ₂ = θ₁ = ${theta1}°`, 285, 52);
        readout.textContent = `当前 θ₂ = ${theta2}°  ·  F₁ = ${F1.toFixed(1)} N  ·  F₂ = ${F2.toFixed(1)} N（${isMin ? '已达最小值！' : `最小值为 ${F2min.toFixed(1)} N`}）`;
      }
      addSlider(controls, '固定角 θ₁', 15, 60, 1, theta1, '°', v => { theta1 = v; draw(); });
      addSlider(controls, '调节角 θ₂', 0, 75, 1, theta2, '°', v => { theta2 = v; draw(); });
      draw();
      return () => {};
    },

    // (4) 等时圆与光滑直轨道：5 球同时滑下同时到达
    'k01-10'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 230);
      const cx = 250, cy = 116, R = 92;
      const angles = [22, 42, 65, 90, 118]; // 与水平方向夹角
      const g = 9.8, T = 2 * Math.sqrt(1 / g); // 归一化 R=0.5m -> t=2*sqrt(0.5/9.8)
      const Tsim = 1.6;
      let t = 0, playing = true, raf = 0, last = performance.now();
      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 圆
        ctx.strokeStyle = tone + '88'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        const topX = cx, topY = cy - R;
        const frac = Math.min(1, (t / Tsim) ** 2);
        angles.forEach((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          // 从最高点出发，弦长 2R sin(rad)，终点在圆上
          const L = 2 * R * Math.sin(rad);
          const ex = topX + L * Math.cos(rad);
          const ey = topY + L * Math.sin(rad);
          ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(ex, ey); ctx.stroke();
          const bx = topX + frac * (ex - topX);
          const by = topY + frac * (ey - topY);
          ctx.fillStyle = idx === 3 ? '#9c3850' : tone;
          ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#132a3e';
        ctx.beginPath(); ctx.arc(topX, topY, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('最高点同时静止释放', topX - 54, topY - 9);
        ctx.fillStyle = '#546270';
        ctx.fillText(`进度 ${(frac * 100).toFixed(0)}% · 所有小球同时抵达圆周`, 148, 224);
        readout.textContent = `任一倾角 θ 的弦长 L = 2R sin θ，加速度 a = g sin θ，滑落时间恒为 t = 2√(R/g)（与 θ 无关）`;
      }
      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playing) { t += dt; if (t > Tsim + 0.55) t = 0; }
        draw();
        raf = requestAnimationFrame(tick);
      }
      addPlayToggle(controls, p => { playing = p; });
      const restart = el('button', { type: 'button', className: 'demoBtn' }, '↺ 重播');
      restart.addEventListener('click', () => { t = 0; });
      controls.append(restart);
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    },

    // (5) 平抛运动两个角：速度反向延长线平分水平射程
    'k02-01'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 225);
      let v0 = 12, t = 1.4;
      const g = 9.8;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 46, oy = 32, sx = 12.5, sy = 7.2;
        const x = v0 * t, y = 0.5 * g * t * t;
        const ex = ox + x * sx, ey = oy + y * sy;
        // 坐标轴
        drawArrow(ctx, ox, oy, ox + 425, oy, '#2c4154', 1.3);
        drawArrow(ctx, ox, oy, ox, oy + 178, '#2c4154', 1.3);
        ctx.fillStyle = '#2c4154'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('x', ox + 429, oy + 4); ctx.fillText('y', ox - 13, oy + 182);
        // 抛物线轨迹
        ctx.strokeStyle = tone; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tt = (t * i) / 40;
          const px = ox + v0 * tt * sx, py = oy + 0.5 * g * tt * tt * sy;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        // 位移线
        ctx.strokeStyle = '#1b6b63'; ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
        // 末速度反向延长线交水平轴于 x/2
        const midX = ox + (x / 2) * sx;
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(midX, oy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.setLineDash([]);
        // 末速度箭头
        const vx = v0, vy = g * t;
        const vScale = 2.3;
        drawArrow(ctx, ex, ey, ex + vx * vScale, ey + vy * vScale, '#9c3850', 2.4);
        // 标注中点与小球
        ctx.fillStyle = '#9c3850';
        ctx.beginPath(); ctx.arc(midX, oy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('x/2', midX - 9, oy - 9);
        ctx.fillStyle = tone;
        ctx.beginPath(); ctx.arc(ex, ey, 5.2, 0, Math.PI * 2); ctx.fill();
        const tanA = y / x;
        const tanT = vy / vx;
        const alphaDeg = (Math.atan(tanA) * 180) / Math.PI;
        const thetaDeg = (Math.atan(tanT) * 180) / Math.PI;
        readout.textContent = `位移角 α=${alphaDeg.toFixed(1)}° (tan α=${tanA.toFixed(2)})  ·  速度角 θ=${thetaDeg.toFixed(1)}° (tan θ=${tanT.toFixed(2)})  ·  tan θ / tan α = ${(tanT / tanA).toFixed(2)}`;
      }
      addSlider(controls, '初速度 v₀', 6, 18, 0.5, v0, ' m/s', val => { v0 = val; draw(); });
      addSlider(controls, '飞行时间 t', 0.5, 2.0, 0.05, t, ' s', val => { t = val; draw(); });
      draw();
      return () => {};
    },

    // (6) 竖直圆周最高点：切换绳/杆模型并观察受力
    'k02-04'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 225);
      let mode = 'rope'; // 'rope' | 'rod'
      let vTop = 1.15; // 以 sqrt(gR) 为单位
      let ang = -Math.PI / 2, playing = true, raf = 0, last = performance.now();
      const cx = 195, cy = 115, R = 74;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 轨道
        ctx.strokeStyle = mode === 'rope' ? '#9aa8b6' : tone + '99';
        ctx.lineWidth = mode === 'rope' ? 1.5 : 4;
        ctx.setLineDash(mode === 'rope' ? [5, 4] : []);
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // 小球位置
        const bx = cx + R * Math.cos(ang), by = cy + R * Math.sin(ang);
        ctx.strokeStyle = '#546270'; ctx.lineWidth = mode === 'rope' ? 1.6 : 3.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = tone;
        ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
        // 最高点受力数值（以 mg 为单位）：N/T + mg = m v_top^2 / R => F = vTop^2 - 1
        const Ftop = vTop * vTop - 1;
        const ok = mode === 'rod' || Ftop >= 0;
        // 右侧最高点受力分解图
        const dx = 385, dy = 96;
        ctx.fillStyle = '#f4f1ea'; ctx.strokeStyle = '#d8d2c7'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(305, 22, 165, 178, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#172533'; ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('最高点受力分析', 342, 42);
        ctx.fillStyle = tone;
        ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill();
        // 重力箭头（始终向下）
        drawArrow(ctx, dx, dy + 6, dx, dy + 42, '#9c3850', 2.4);
        ctx.fillStyle = '#9c3850'; ctx.fillText('mg', dx + 9, dy + 34);
        // 约束力箭头
        if (Math.abs(Ftop) > 0.04) {
          const flen = Math.min(54, Math.abs(Ftop) * 24);
          if (Ftop > 0) {
            drawArrow(ctx, dx - 6, dy + 6, dx - 6, dy + 6 + flen, '#1b6b63', 2.4);
            ctx.fillStyle = '#1b6b63'; ctx.fillText(mode === 'rope' ? '拉力T' : '拉力', dx - 46, dy + 24);
          } else if (mode === 'rod') {
            drawArrow(ctx, dx, dy - 6, dx, dy - 6 - flen, '#1b6b63', 2.4);
            ctx.fillStyle = '#1b6b63'; ctx.fillText('支持力↑', dx + 9, dy - 22);
          }
        }
        ctx.fillStyle = ok ? '#145a46' : '#9b2638';
        ctx.fillText(ok ? '✓ 可通过最高点' : '✗ 速度不足，会脱轨', 325, 180);
        const fDesc = mode === 'rope'
          ? (Ftop >= 0 ? `拉力 T = ${Ftop.toFixed(2)} mg` : '已小于临界速度 √(gR)')
          : (Ftop >= 0 ? `杆向下拉 ${Ftop.toFixed(2)} mg` : `杆向上顶 ${Math.abs(Ftop).toFixed(2)} mg`);
        readout.textContent = `模型：${mode === 'rope' ? '轻绳/内轨道' : '轻杆/管道'}  ·  v_顶 = ${vTop.toFixed(2)}√(gR)  ·  ${fDesc}`;
      }
      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playing) {
          const speed = 1.6 + Math.max(0.2, vTop * 1.1) + 0.55 * (1 + Math.sin(ang));
          ang -= speed * dt;
        }
        draw();
        raf = requestAnimationFrame(tick);
      }
      const modeBtn = el('button', { type: 'button', className: 'demoBtn' }, '切换：轻杆/管道');
      modeBtn.addEventListener('click', () => {
        mode = mode === 'rope' ? 'rod' : 'rope';
        modeBtn.textContent = mode === 'rope' ? '切换：轻杆/管道' : '切换：轻绳/内轨道';
      });
      controls.append(modeBtn);
      addSlider(controls, '顶速 / √(gR)', 0, 2.2, 0.05, vTop, '', v => { vTop = v; });
      addPlayToggle(controls, p => { playing = p; });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    },

    // (7) 由波形判断振动方向：上坡下坡法动态演示
    'k05-07'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 200);
      let dir = 1; // 1 向右, -1 向左
      let phase = 0, playing = true, raf = 0, last = performance.now();
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 36, oy = 104, pw = 428, A = 58, lambda = 180;
        // 轴
        drawArrow(ctx, ox, oy, ox + pw + 18, oy, '#2c4154', 1.3);
        ctx.fillStyle = '#2c4154'; ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('x', ox + pw + 22, oy + 4);
        // 波形
        ctx.strokeStyle = tone; ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let x = 0; x <= pw; x += 2) {
          const y = oy - A * Math.sin((2 * Math.PI * x) / lambda - dir * phase);
          if (x === 0) ctx.moveTo(ox + x, y); else ctx.lineTo(ox + x, y);
        }
        ctx.stroke();
        // 标 5 个质点及其瞬时振动速度方向
        const xs = [45, 115, 190, 285, 360];
        xs.forEach(x => {
          const k = (2 * Math.PI) / lambda;
          const arg = k * x - dir * phase;
          const y = oy - A * Math.sin(arg);
          const vy = -A * (-dir) * Math.cos(arg); // 屏幕y向下，物理向上为负
          const arrowLen = (vy / A) * 28;
          ctx.fillStyle = '#9c3850';
          ctx.beginPath(); ctx.arc(ox + x, y, 4.5, 0, Math.PI * 2); ctx.fill();
          if (Math.abs(arrowLen) > 4) {
            drawArrow(ctx, ox + x, y, ox + x, y + arrowLen, '#9c3850', 2);
          }
        });
        // 传播方向箭头
        ctx.fillStyle = tone;
        ctx.fillText(dir === 1 ? '波向右传播 →（上坡向下，下坡向上）' : '← 波向左传播（上坡向上，下坡向下）', 135, 22);
        readout.textContent = `当前传播方向：${dir === 1 ? '沿 x 正方向（向右）' : '沿 x 负方向（向左）'}  ·  红色箭头表示各质点此刻的振动方向`;
      }
      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playing) phase += dt * 1.9;
        draw();
        raf = requestAnimationFrame(tick);
      }
      const dirBtn = el('button', { type: 'button', className: 'demoBtn' }, '⇄ 反向传播');
      dirBtn.addEventListener('click', () => { dir = -dir; });
      controls.append(dirBtn);
      addPlayToggle(controls, p => { playing = p; });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    },

    // (8) 带电粒子在匀强磁场中的圆周运动：动态调 v、B
    'k07-02'(host, controls, readout, tone) {
      const { ctx, w, h } = makeCanvas(host, 500, 225);
      let v = 1.0, B = 1.0;
      let s = 0, playing = true, raf = 0, last = performance.now();
      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 磁场区域（点阵 ×）
        ctx.fillStyle = tone + '12';
        ctx.fillRect(170, 18, 290, 188);
        ctx.strokeStyle = tone + '55'; ctx.lineWidth = 1.2;
        ctx.strokeRect(170, 18, 290, 188);
        ctx.fillStyle = tone + '77'; ctx.font = '13px Georgia,serif';
        for (let gx = 195; gx < 455; gx += 38) {
          for (let gy = 40; gy < 198; gy += 38) {
            ctx.fillText('×', gx, gy);
          }
        }
        // 入射点 (170, 155)，正电荷向右垂直射入，洛伦兹力向上
        const ix = 170, iy = 155;
        const r = Math.max(26, Math.min(115, 62 * (v / B)));
        const ox = ix, oy = iy - r;
        // 圆心
        ctx.fillStyle = '#546270';
        ctx.beginPath(); ctx.arc(ox, oy, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('O', ox - 14, oy + 4);
        // 轨迹圆弧（从底端向上逆时针转半圆回到左边界）
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(ox, oy, r, Math.PI / 2, -Math.PI / 2, true); ctx.stroke();
        // 入射虚线
        drawArrow(ctx, 108, iy, ix - 4, iy, '#1b6b63', 2);
        ctx.fillStyle = '#1b6b63'; ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('+q, v', 110, iy - 9);
        // 动画粒子
        const phi = (s * B) % Math.PI;
        const px = ox + r * Math.cos(Math.PI / 2 - phi);
        const py = oy + r * Math.sin(Math.PI / 2 - phi);
        ctx.fillStyle = '#9c3850';
        ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
        // 半径虚线
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#546270'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#132a3e';
        ctx.fillText(`r = ${(v / B).toFixed(2)} r₀`, ox + r + 14, oy + 6);
        ctx.fillText(`半圆运动时间 t = πm/(qB) ∝ 1/B`, 182, 198);
        readout.textContent = `半径 r ∝ v/B = ${(v / B).toFixed(2)} r₀   ·   回旋周期 T ∝ 1/B = ${(1 / B).toFixed(2)} T₀（与速率 v 无关！）`;
      }
      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playing) s += dt * 1.4;
        draw();
        raf = requestAnimationFrame(tick);
      }
      addSlider(controls, '速率 v', 0.5, 1.8, 0.05, v, ' v₀', val => { v = val; });
      addSlider(controls, '磁场 B', 0.6, 2.0, 0.05, B, ' B₀', val => { B = val; });
      addPlayToggle(controls, p => { playing = p; });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  };

  // 3. 给对应卡片挂载轻量徽标（打印时自动隐藏）
  function decorateCards() {
    const cards = document.querySelectorAll('.chapter .card[id]');
    cards.forEach(card => {
      const id = card.id;
      const hasDemo = Boolean(DEMOS[id]);
      const hasLab = Boolean(LAB_LINKS[id]);
      if (!hasDemo && !hasLab) return;
      const h3 = card.querySelector('h3');
      if (!h3 || h3.querySelector('.demoBadge')) return;
      const badge = el('span', {
        className: 'demoBadge',
        title: hasDemo ? '点击标题可体验动态交互演示' : '点击标题可查看对应完整互动实验'
      }, hasDemo ? '动态' : '实验');
      const star = h3.querySelector('.star');
      if (star) h3.insertBefore(badge, star);
      else h3.append(badge);
    });
  }

  // 4. 在 #focus 放大弹窗中挂载动态区与直达实验按钮
  function unmount() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    document.querySelectorAll('#demoMount').forEach(n => n.remove());
  }

  function mount(cardId, tone) {
    unmount();
    const hasDemo = Boolean(DEMOS[cardId]);
    const lab = LAB_LINKS[cardId];
    if (!hasDemo && !lab) return;
    const slot = document.getElementById('slot');
    if (!slot) return;
    const box = el('div', { id: 'demoMount', className: 'demoBox' });
    if (hasDemo) {
      const header = el('div', { className: 'demoHead' });
      header.append(el('span', { className: 'demoTitle' }, '互动演示'));
      if (lab) {
        header.append(el('a', { className: 'demoLabLink', href: lab.url, target: '_blank', rel: 'noopener' }, lab.label + ' →'));
      }
      const stage = el('div', { className: 'demoStage' });
      const controls = el('div', { className: 'demoControls' });
      const readout = el('div', { className: 'demoReadout' });
      box.append(header, stage, controls, readout);
      slot.append(box);
      activeCleanup = DEMOS[cardId](stage, controls, readout, tone || '#1e4d6b');
    } else if (lab) {
      const bar = el('div', { className: 'demoOnlyLab' });
      bar.append(
        el('span', {}, '本节有对应的完整交互演示实验'),
        el('a', { className: 'demoLabLink', href: lab.url, target: '_blank', rel: 'noopener' }, lab.label + ' →')
      );
      box.append(bar);
      slot.append(box);
    }
  }

  window.CardDemos = { mount, unmount, decorateCards };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decorateCards);
  } else {
    decorateCards();
  }
})();
