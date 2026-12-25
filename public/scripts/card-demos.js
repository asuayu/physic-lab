/* 物理互动演示实验室 · 二级结论速查卡「沉浸式原理研学工作室」引擎 (Scheme C Pro) */
(() => {
  'use strict';

  // 1. 已有独立互动实验直达映射（15 项，全部对应 public/ 下真实页面）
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
    'k06-07': { url: '/惠更斯原理.html', label: '打开完整「惠更斯原理」实验' },
    'k06-08': { url: '/半波损失.html', label: '打开完整「半波损失与薄膜干涉」实验' },
    'k06-09': { url: '/热路面蜃景演示.html', label: '打开完整「蜃景折射」实验' },
    'k07-03': { url: '/有界磁场旋转圆.html', label: '打开完整「有界磁场旋转圆」实验' },
    'k07-04': { url: '/有界磁场旋转圆.html', label: '打开完整「有界磁场旋转圆」实验' },
    'k07-10': { url: '/配速v1.html', label: '打开完整「复合场配速法」实验' }
  };

  const DEMOS = {};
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

  function makeCanvas(host, w = 540, h = 270) {
    const canvas = el('canvas', { className: 'demoCanvas', width: w * 2, height: h * 2 });
    canvas.style.width = '100%';
    canvas.style.maxWidth = w + 'px';
    canvas.style.aspectRatio = `${w} / ${h}`;
    host.append(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    return { canvas, ctx, w, h };
  }

  function drawRoundRect(ctx, x, y, w, h, r = 6) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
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
        valEl.textContent = `${parseFloat(v)}${unit}`;
      }
    };
  }

  function addBtn(parent, text, onClick, className = 'demoBtn') {
    const btn = el('button', { type: 'button', className }, text);
    btn.addEventListener('click', () => onClick(btn));
    parent.append(btn);
    return btn;
  }

  function addPreset(parent, text, onClick) {
    const btn = el('button', { type: 'button', className: 'demoPresetBtn' }, text);
    btn.addEventListener('click', () => {
      parent.querySelectorAll('.demoPresetBtn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      onClick(btn);
    });
    parent.append(btn);
    return btn;
  }

  function addPlayToggle(controls, onToggle, initialPlaying = true) {
    let playing = initialPlaying;
    const btn = el('button', { type: 'button', className: 'demoBtn demoPlayBtn' }, playing ? '⏸ 暂停' : '▶ 播放');
    btn.addEventListener('click', () => {
      playing = !playing;
      btn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
      onToggle(playing);
    });
    controls.append(btn);
    return {
      btn,
      isPlaying: () => playing,
      setPlaying(p) {
        playing = Boolean(p);
        btn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
        onToggle(playing);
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
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const hl = Math.min(8.5, Math.max(5, len * 0.28));
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRightAngle(ctx, vx, vy, ax, ay, bx, by, size = 8, color = '#1b6b63') {
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    const ux = (ax / la) * size, uy = (ay / la) * size;
    const wx = (bx / lb) * size, wy = (by / lb) * size;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(vx + ux, vy + uy);
    ctx.lineTo(vx + ux + wx, vy + uy + wy);
    ctx.lineTo(vx + wx, vy + wy);
    ctx.stroke();
    ctx.restore();
  }

  function register(id, spec) {
    if (typeof spec === 'function') {
      DEMOS[id] = { mount: spec };
    } else {
      DEMOS[id] = spec;
    }
  }

  function renderPrincipleBox(guide, tone) {
    const box = el('section', { className: 'principleBox' });
    box.style.setProperty('--tone', tone);
    const title = el('h4', { className: 'principleTitle' }, '原理拆解 · 为什么成立');
    box.append(title);
    if (Array.isArray(guide.derivation) && guide.derivation.length) {
      const steps = el('ol', { className: 'principleSteps' });
      guide.derivation.forEach(s => steps.append(el('li', {}, s)));
      box.append(steps);
    }
    if (guide.watch) {
      const p = el('p', { className: 'principleNote is-watch' });
      p.append(el('span', { className: 'principleTag' }, '观察要点'), document.createTextNode(guide.watch));
      box.append(p);
    }
    if (guide.pitfall) {
      const p = el('p', { className: 'principleNote is-pitfall' });
      p.append(el('span', { className: 'principleTag' }, '避坑提醒'), document.createTextNode(guide.pitfall));
      box.append(p);
    }
    return box;
  }

  function createMetricsController(container) {
    const chips = [];
    return function setMetrics(items) {
      if (!Array.isArray(items)) return;
      while (chips.length > items.length) {
        const removed = chips.pop();
        removed.root.remove();
      }
      items.forEach((item, i) => {
        if (!chips[i]) {
          const root = el('div', { className: 'metricChip' });
          const head = el('div', { className: 'metricHead' });
          const dot = el('span', { className: 'metricDot' });
          const label = el('span', { className: 'metricLabel' });
          const val = el('strong', { className: 'metricValue' });
          head.append(dot, label);
          root.append(head, val);
          container.append(root);
          chips.push({ root, dot, label, val });
        }
        const c = chips[i];
        c.dot.style.background = item.color || '#1e4d6b';
        if (c.label.textContent !== item.label) c.label.textContent = item.label;
        if (c.val.textContent !== item.value) c.val.textContent = item.value;
      });
    };
  }

  // 2. 第 01–05 章：11 个核心模型
  // (1) k01-01 匀变速直线运动的三个推论
  register('k01-01', {
    guide: {
      derivation: [
        'v–t 图像是一条斜率恒定的直线，梯形中位线长度即平均速度 v̄ = (v₀+v)/2 = v_{t/2}。',
        '中间位置把梯形切成面积相等的左右两块：由 v_{x/2}² - v₀² = v² - v_{x/2}² 得 v_{x/2} = √((v₀²+v²)/2)。',
        '由均值不等式 √((v₀²+v²)/2) ≥ (v₀+v)/2，仅在匀速 (v₀=v) 时取等号。'
      ],
      watch: '比较左半（0→t/2）与右半（t/2→t）阴影面积大小，加速时左小右大，因此位移中点必在时间中点右侧。',
      pitfall: '匀减速过程同样满足 v_{x/2} ≥ v_{t/2}；若发生折返，中间位置速率需先确认运动方向。'
    },
    verify: { prompt: '试试点击「匀速临界 v₀=v」或把初末速度拖成相等，观察两中点何时会合。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 260);
      let v0 = 2, v1 = 10;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 56, oy = 212, pw = 428, ph = 172, vmax = 14;
        const yOf = v => oy - (v / vmax) * ph;
        const vt = (v0 + v1) / 2;
        const tx = ox + pw * 0.5;
        const vx = Math.sqrt((v0 * v0 + v1 * v1) / 2);
        const frac = Math.abs(v1 - v0) < 0.01 ? 0.5 : (vx - v0) / (v1 - v0);
        const xx = ox + pw * frac;

        // 左半 / 右半时间面积对比着色
        ctx.fillStyle = '#9c385018';
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, yOf(v0)); ctx.lineTo(tx, yOf(vt)); ctx.lineTo(tx, oy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1b6b6318';
        ctx.beginPath(); ctx.moveTo(tx, oy); ctx.lineTo(tx, yOf(vt)); ctx.lineTo(ox + pw, yOf(v1)); ctx.lineTo(ox + pw, oy); ctx.closePath(); ctx.fill();

        // 坐标轴与速度线
        api.drawArrow(ctx, ox, oy, ox + pw + 24, oy, '#2c4154', 1.5);
        api.drawArrow(ctx, ox, oy, ox, oy - ph - 18, '#2c4154', 1.5);
        ctx.fillStyle = '#2c4154'; ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('t', ox + pw + 28, oy + 4); ctx.fillText('v (m/s)', ox - 38, oy - ph - 10);
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(ox, yOf(v0)); ctx.lineTo(ox + pw, yOf(v1)); ctx.stroke();

        // 面积标注
        const sL = (v0 + vt) / 4, sR = (vt + v1) / 4;
        ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#9c3850'; ctx.fillText(`S左=${(sL * 100 / (sL + sR || 1)).toFixed(0)}%`, ox + pw * 0.16, oy - 14);
        ctx.fillStyle = '#1b6b63'; ctx.fillText(`S右=${(sR * 100 / (sL + sR || 1)).toFixed(0)}%`, ox + pw * 0.66, oy - 14);

        // t/2 虚线
        ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#9c3850';
        ctx.beginPath(); ctx.moveTo(tx, oy); ctx.lineTo(tx, yOf(vt)); ctx.lineTo(ox, yOf(vt)); ctx.stroke();
        // x/2 虚线
        ctx.strokeStyle = '#1b6b63';
        ctx.beginPath(); ctx.moveTo(xx, oy); ctx.lineTo(xx, yOf(vx)); ctx.lineTo(ox, yOf(vx)); ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#9c3850';
        ctx.beginPath(); ctx.arc(tx, yOf(vt), 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('t/2', tx - 9, oy + 16);
        ctx.fillText(`v(t/2)`, tx - 16, yOf(vt) - 10);

        ctx.fillStyle = '#1b6b63';
        ctx.beginPath(); ctx.arc(xx, yOf(vx), 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('x/2', xx - 9, oy + 31);
        const labelX = frac < 0.72 ? xx + 8 : xx - 42;
        ctx.fillText(`v(x/2)`, labelX, yOf(vx) - 8);

        ctx.fillStyle = '#2c4154';
        ctx.fillText(v0.toFixed(1), ox - 28, yOf(v0) + 4);
        ctx.fillText(v1.toFixed(1), ox + pw + 6, yOf(v1) + 4);

        api.setMetrics([
          { label: 'v_{t/2}', value: `${vt.toFixed(2)} m/s`, color: '#9c3850' },
          { label: 'v_{x/2}', value: `${vx.toFixed(2)} m/s`, color: '#1b6b63' },
          { label: '差值 Δv', value: `${(vx - vt).toFixed(2)} m/s`, color: api.tone }
        ]);
        const equal = Math.abs(v1 - v0) < 0.05;
        api.setVerify(equal, equal
          ? '✓ 已命中临界：v₀ = v（匀速运动）时，时间中点与位移中点重合，v_{x/2} = v_{t/2}。'
          : `当前为${v1 > v0 ? '匀加速' : '匀减速'}，S左 ≠ S右，恒有 v_{x/2} > v_{t/2}（试试把 v₀ 和 v 调成相等）。`);
      }
      const s0 = api.addSlider(api.controls, '初速度 v₀', 0, 12, 0.5, v0, ' m/s', val => { v0 = val; draw(); });
      const s1 = api.addSlider(api.controls, '末速度 v', 0, 12, 0.5, v1, ' m/s', val => { v1 = val; draw(); });
      const setPair = (a, b) => { v0 = a; v1 = b; s0.setValue(a); s1.setValue(b); draw(); };
      api.addPreset(api.presets, '匀加速 2→10', () => setPair(2, 10)).classList.add('is-active');
      api.addPreset(api.presets, '匀速临界 v₀=v', () => setPair(6, 6));
      api.addPreset(api.presets, '匀减速 11→1', () => setPair(11, 1));
      draw();
      return () => {};
    }
  });

  // (2) k01-04 追及相遇的临界条件
  register('k01-04', {
    guide: {
      derivation: [
        '两车间距 Δx(t) = d₀ + ∫(v_B - v_A)dt，变化量等于两条 v–t 曲线间的有向面积。',
        'A 从静止匀加速追匀速 B：共速前 v_A < v_B，间距不断拉大；共速瞬间间距达到极大值 d₀ + v_B²/(2a)。',
        '共速后 v_A > v_B，A 开始追近；当两面积相等时（右侧橙蓝抵消）恰好追上。'
      ],
      watch: '盯着上下两图的时间对齐游标：下方三角形面积最大时（交点处），上方跑道里 A、B 的水平距离正好最远。',
      pitfall: '若题目是「刹车减速」追及，必须先算停车时间，再判断共速时是否早已停下。'
    },
    verify: { prompt: '点击「跳至共速」或观察游标经过交点，验证共速时刻间距最大。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let a = 2.0, d0 = 20, vb = 8;
      let t = 0, raf = 0, last = performance.now();
      const tMax = 10;
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const tSame = vb / a;
        const xA = 0.5 * a * t * t;
        const xB = d0 + vb * t;
        const gap = xB - xA;
        const tCatch = (vb + Math.sqrt(vb * vb + 2 * a * d0)) / a;
        const maxGap = d0 + 0.5 * vb * tSame;

        // 上半跑道
        const rx = 44, rw = 452;
        const sMax = Math.max(d0 + vb * tMax, 0.5 * a * tMax * tMax, 110);
        const px = x => rx + Math.min(rw, (x / sMax) * rw);
        ctx.strokeStyle = '#cbd5df'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(rx, 46); ctx.lineTo(rx + rw, 46); ctx.stroke();
        // 间距双箭头
        if (Math.abs(gap) > 2) {
          ctx.strokeStyle = gap >= 0 ? '#b86e1f' : '#145a46'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(px(xA), 46); ctx.lineTo(px(xB), 46); ctx.stroke();
        }
        ctx.fillStyle = '#9c3850'; api.drawRoundRect(ctx, px(xA) - 10, 27, 20, 13, 3); ctx.fill();
        ctx.font = 'bold 10.5px "Microsoft YaHei",sans-serif'; ctx.fillStyle = '#9c3850';
        ctx.fillText('A(加速)', px(xA) - 18, 22);
        ctx.fillStyle = api.tone; api.drawRoundRect(ctx, px(xB) - 10, 52, 20, 13, 3); ctx.fill();
        ctx.fillStyle = api.tone; ctx.fillText('B(匀速)', px(xB) - 18, 78);

        // 下半 v-t 图
        const ox = 52, oy = 228, pw = 436, ph = 122;
        const vmax = Math.max(a * tMax, vb + 4, 18);
        const sx = tt => ox + (tt / tMax) * pw;
        const sy = vv => oy - (vv / vmax) * ph;
        // 共速前面积（拉大间距）
        const tFill1 = Math.min(t, tSame);
        if (tFill1 > 0) {
          ctx.fillStyle = '#d4904838';
          ctx.beginPath(); ctx.moveTo(sx(0), sy(vb)); ctx.lineTo(sx(tFill1), sy(vb)); ctx.lineTo(sx(tFill1), sy(a * tFill1)); ctx.lineTo(sx(0), sy(0)); ctx.closePath(); ctx.fill();
        }
        // 共速后面积（缩小间距）
        if (t > tSame) {
          const tFill2 = Math.min(t, tMax);
          ctx.fillStyle = '#1b6b6333';
          ctx.beginPath(); ctx.moveTo(sx(tSame), sy(vb)); ctx.lineTo(sx(tFill2), sy(vb)); ctx.lineTo(sx(tFill2), sy(a * tFill2)); ctx.closePath(); ctx.fill();
        }
        api.drawArrow(ctx, ox, oy, ox + pw + 22, oy, '#2c4154', 1.4);
        api.drawArrow(ctx, ox, oy, ox, oy - ph - 14, '#2c4154', 1.4);
        ctx.fillStyle = '#2c4154'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('t (s)', ox + pw + 24, oy + 4); ctx.fillText('v', ox - 14, oy - ph - 8);
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(sx(0), sy(vb)); ctx.lineTo(sx(tMax), sy(vb)); ctx.stroke();
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(tMax), sy(a * tMax)); ctx.stroke();
        if (tSame <= tMax) {
          ctx.setLineDash([4, 3]); ctx.strokeStyle = '#546270'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(sx(tSame), sy(vb)); ctx.lineTo(sx(tSame), oy); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#132a3e'; ctx.beginPath(); ctx.arc(sx(tSame), sy(vb), 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(`共速 ${tSame.toFixed(1)}s`, sx(tSame) - 24, oy + 16);
        }
        if (tCatch <= tMax) {
          ctx.fillStyle = '#145a46'; ctx.beginPath(); ctx.arc(sx(tCatch), oy, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(`追上 ${tCatch.toFixed(1)}s`, sx(tCatch) - 22, oy + 29);
        }
        ctx.strokeStyle = '#132a3e99'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(sx(t), oy - ph); ctx.lineTo(sx(t), oy); ctx.stroke();

        api.setMetrics([
          { label: '当前时刻', value: `${t.toFixed(2)} s`, color: '#132a3e' },
          { label: '实时间距 B-A', value: `${gap.toFixed(1)} m`, color: gap >= 0 ? '#b86e1f' : '#145a46' },
          { label: '最大间距', value: `${maxGap.toFixed(1)} m`, color: '#9c3850' },
          { label: '追上时刻', value: `${tCatch.toFixed(2)} s`, color: '#1b6b63' }
        ]);
        const nearSame = Math.abs(t - tSame) < 0.25;
        const nearCatch = Math.abs(t - tCatch) < 0.25;
        if (nearSame) api.setVerify(true, `✓ 已到达共速临界点 t=${tSame.toFixed(2)}s！此时两车间距达到最大 ${maxGap.toFixed(1)} m。`);
        else if (nearCatch) api.setVerify(true, `✓ 恰好追上 t=${tCatch.toFixed(2)}s！共速前拉大的橙色面积与共速后缩小的绿色面积相抵。`);
        else api.setVerify(false, `观察游标经过「共速 ${tSame.toFixed(1)}s」和「追上 ${tCatch.toFixed(1)}s」，或直接点击上方预设按钮。`);
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) { t += dt; if (t > tMax) t = 0; }
        draw();
        raf = requestAnimationFrame(tick);
      }
      const sa = api.addSlider(api.controls, 'A 加速度 a', 1, 5, 0.2, a, ' m/s²', v => { a = v; });
      const sb = api.addSlider(api.controls, 'B 速度 vB', 4, 14, 0.5, vb, ' m/s', v => { vb = v; });
      const sd = api.addSlider(api.controls, '初始间距 d₀', 5, 45, 1, d0, ' m', v => { d0 = v; });
      api.addPreset(api.presets, '跳至共速', () => { playCtrl.setPlaying(false); t = Math.min(tMax, vb / a); draw(); });
      api.addPreset(api.presets, '跳至追上', () => {
        playCtrl.setPlaying(false);
        t = Math.min(tMax, (vb + Math.sqrt(vb * vb + 2 * a * d0)) / a);
        draw();
      });
      api.addPreset(api.presets, '慢车先跑重播', () => { a = 2.4; vb = 6; d0 = 18; sa.setValue(a); sb.setValue(vb); sd.setValue(d0); t = 0; playCtrl.setPlaying(true); });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (3) k01-06 共点力平衡与动态三角形
  register('k01-06', {
    guide: {
      derivation: [
        '三个非零、非平行共点力平衡时，矢量首尾相接组成闭合三角形，且满足正弦定理 F₁/sinα₁ = F₂/sinα₂ = G/sinα₃。',
        '固定重力 G（竖直边）和 F₁ 的方向射线，改变 F₂ 的倾角就是让顶点沿 F₁ 射线滑动。',
        '点到直线的垂线段最短：当 F₂ ⊥ F₁ 时，F₂ 达到最小值 G cos θ₁。'
      ],
      watch: '把调节角 θ₂ 从 0° 慢慢拖到 75°，观察蓝箭头 F₂ 先变短后变长，与绿色参考虚线垂直的一瞬正好最短。',
      pitfall: '最小力 F₂ = G cos θ₁ 的前提是「F₁ 方向固定且允许大小自由变化」，若绳有最大拉力限制须另算边界。'
    },
    verify: { prompt: '拖动「调节角 θ₂」使 F₂ 与 F₁ 垂直（θ₂ = θ₁），找出 F₂ 的最小值。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let theta1 = 35, theta2 = 55;
      const G = 100;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const r1 = (theta1 * Math.PI) / 180;
        const r2 = (theta2 * Math.PI) / 180;
        const denom = Math.cos(r1 - r2);
        const F1 = (G * Math.sin(r2)) / denom;
        const F2 = (G * Math.cos(r1)) / denom;
        const F2min = G * Math.cos(r1);
        const scale = 1.32;
        const ax = 155, ay = 52;
        const bx = ax, by = ay + G * scale;
        const cx = bx + F1 * Math.cos(r1) * scale;
        const cy = by - F1 * Math.sin(r1) * scale;

        // 固定 F1 射线与垂线轨迹
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 290 * Math.cos(r1), by - 290 * Math.sin(r1)); ctx.stroke();
        const mx = bx + G * Math.sin(r1) * Math.cos(r1) * scale;
        const my = by - G * Math.sin(r1) * Math.sin(r1) * scale;
        ctx.strokeStyle = '#1b6b6366';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(mx, my); ctx.stroke();
        ctx.setLineDash([]);

        // 垂足标记
        ctx.fillStyle = '#1b6b6388';
        ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, Math.PI * 2); ctx.fill();
        api.drawRightAngle(ctx, mx, my, -Math.cos(r1), Math.sin(r1), ax - mx, ay - my, 9, '#1b6b6399');

        // 三条力矢量
        api.drawArrow(ctx, ax, ay, bx, by, '#9c3850', 3);
        api.drawArrow(ctx, bx, by, cx, cy, '#1b6b63', 2.8);
        api.drawArrow(ctx, cx, cy, ax, ay, api.tone, 2.8);

        ctx.font = 'bold 12px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#9c3850'; ctx.fillText(`G = ${G} N`, ax - 76, (ay + by) / 2 + 4);
        ctx.fillStyle = '#1b6b63'; ctx.fillText(`F₁ = ${F1.toFixed(1)} N`, Math.min(w - 92, (bx + cx) / 2 + 8), Math.min(h - 10, (by + cy) / 2 + 16));
        ctx.fillStyle = api.tone; ctx.fillText(`F₂ = ${F2.toFixed(1)} N`, Math.max(20, (cx + ax) / 2 - 22), Math.max(22, (cy + ay) / 2 - 12));

        // 顶部提示卡
        ctx.fillStyle = '#f4f1ea'; ctx.strokeStyle = '#e2ddd3'; ctx.lineWidth = 1;
        api.drawRoundRect(ctx, 326, 20, 194, 62, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#546270'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(`垂足最短值：G cos θ₁ = ${F2min.toFixed(1)} N`, 340, 44);
        ctx.fillText(`当前两力夹角：${(90 - Math.abs(theta1 - theta2)).toFixed(0)}°`, 340, 66);

        const isMin = Math.abs(theta1 - theta2) <= 2;
        if (isMin) {
          api.drawRightAngle(ctx, cx, cy, bx - cx, by - cy, ax - cx, ay - cy, 11, '#9c3850');
          ctx.fillStyle = '#145a46'; ctx.font = 'bold 12.5px "Microsoft YaHei",sans-serif';
          ctx.fillText('★ F₂ ⊥ F₁，达最小！', 338, 232);
        }
        api.setMetrics([
          { label: '固定力 G', value: '100 N', color: '#9c3850' },
          { label: 'F₁ (定方向)', value: `${F1.toFixed(1)} N`, color: '#1b6b63' },
          { label: 'F₂ (可调角)', value: `${F2.toFixed(1)} N`, color: api.tone },
          { label: '理论最小 F₂', value: `${F2min.toFixed(1)} N`, color: '#b86e1f' }
        ]);
        api.setVerify(isMin, isMin
          ? `✓ 已命中最小力临界！当 θ₂ = θ₁ = ${theta1}° 时 F₂ ⊥ F₁，F₂ = G cos θ₁ = ${F2min.toFixed(1)} N。`
          : `继续把 θ₂ 调向 ${theta1}°（目前差 ${Math.abs(theta1 - theta2)}°），F₂ 还会继续减小。`);
      }
      const s1 = api.addSlider(api.controls, '固定角 θ₁', 15, 60, 1, theta1, '°', v => { theta1 = v; draw(); });
      const s2 = api.addSlider(api.controls, '调节角 θ₂', 0, 75, 1, theta2, '°', v => { theta2 = v; draw(); });
      api.addPreset(api.presets, '最小力临界 θ₂=θ₁', () => { theta2 = theta1; s2.setValue(theta2); draw(); });
      api.addPreset(api.presets, '钝角偏小 θ₂=12°', () => { theta2 = 12; s2.setValue(theta2); draw(); });
      api.addPreset(api.presets, '大角度拉升 θ₂=68°', () => { theta2 = 68; s2.setValue(theta2); draw(); });
      draw();
      return () => {};
    }
  });

  // (4) k01-10 等时圆与光滑直轨道
  register('k01-10', {
    guide: {
      derivation: [
        '直径为 2R 的竖直圆，过最高点任意倾角 θ 的弦长满足 L = 2R sin θ。',
        '光滑直轨道上沿斜面的加速度为 a = g sin θ。',
        '代入 L = ½at² 得 t = √(2L/a) = √(4R sin θ / (g sin θ)) = 2√(R/g)，sin θ 恰好约掉！'
      ],
      watch: '留意随时间膨胀的红色虚线「瞬时等时圆」：任意时刻，5 个小球都严格落在同一个与最高点相切的小圆上。',
      pitfall: '必须光滑无摩擦且从静止释放；若存在动摩擦因数 μ，等时圆结论不再成立。'
    },
    verify: { prompt: '观察任意时刻的虚线小圆是否始终穿过全部 5 个小球。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 270);
      const cx = 270, cy = 136, R = 104;
      const angles = [24, 45, 68, 90, 122];
      let gReal = 10, Rreal = 1.25;
      let t = 0, slow = 1, raf = 0, last = performance.now();
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const Treal = 2 * Math.sqrt(Rreal / gReal);
        const frac = Math.min(1, (t / Treal) ** 2);
        const topX = cx, topY = cy - R;

        // 外等时圆
        ctx.strokeStyle = api.tone + '88'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        // 瞬时等时圆（半径 r = frac * R，与最高点内切）
        if (frac > 0.02 && frac < 0.995) {
          ctx.setLineDash([4, 3]); ctx.strokeStyle = '#9c3850aa'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(cx, topY + frac * R, frac * R, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        // 各倾角直轨道与小球
        angles.forEach((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const L = 2 * R * Math.sin(rad);
          const ex = topX + L * Math.cos(rad), ey = topY + L * Math.sin(rad);
          ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.fillStyle = api.tone + '55'; ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill();
          const bx = topX + frac * (ex - topX), by = topY + frac * (ey - topY);
          ctx.fillStyle = idx === 3 ? '#9c3850' : api.tone;
          ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = '#132a3e'; ctx.beginPath(); ctx.arc(topX, topY, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('最高点同时静止释放', topX - 54, topY - 12);
        ctx.fillStyle = '#546270';
        ctx.fillText(`竖直直径落体时间 = 各斜弦滑落时间`, cx - 102, h - 10);

        api.setMetrics([
          { label: '圆半径 R', value: `${Rreal.toFixed(2)} m`, color: api.tone },
          { label: '当前时刻', value: `${Math.min(t, Treal).toFixed(2)} s`, color: '#132a3e' },
          { label: '总落时 t', value: `${Treal.toFixed(2)} s`, color: '#9c3850' },
          { label: '完成度', value: `${(frac * 100).toFixed(0)}%`, color: '#1b6b63' }
        ]);
        const done = frac >= 0.995;
        api.setVerify(done, done
          ? `✓ 5 个小球已在 t = ${Treal.toFixed(2)} s 同一时刻抵达圆周！`
          : '红色虚线圆即为瞬时等时圆：下滑过程中所有小球始终共圆。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const Treal = 2 * Math.sqrt(Rreal / gReal);
        if (playCtrl.isPlaying()) {
          t += dt * slow;
          if (t > Treal + 0.65) t = 0;
        }
        draw();
        raf = requestAnimationFrame(tick);
      }
      api.addSlider(api.controls, '圆半径 R', 0.5, 2.5, 0.05, Rreal, ' m', v => { Rreal = v; t = 0; });
      api.addPreset(api.presets, '正常速度', () => { slow = 1; t = 0; playCtrl.setPlaying(true); }).classList.add('is-active');
      api.addPreset(api.presets, '0.4× 慢放观察', () => { slow = 0.4; t = 0; playCtrl.setPlaying(true); });
      api.addPreset(api.presets, '重播', () => { t = 0; playCtrl.setPlaying(true); });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });
  // (5) k02-01 平抛运动的两个角
  register('k02-01', {
    guide: {
      derivation: [
        '平抛水平方向 x = v₀t、v_x = v₀；竖直方向 y = ½gt²、v_y = gt。',
        '位移角 tan α = y/x = gt/(2v₀)，速度角 tan θ = v_y/v_x = gt/v₀，故恒有 tan θ = 2 tan α。',
        '几何推论：过落点作速度反向延长线交水平轴于 P，则水平投影 x_P = y / tan θ = (½gt²)/(gt/v₀) = v₀t/2 = x/2。'
      ],
      watch: '播放或拖动时间 t，观察红色末速度反向延长线始终死死钉在抛出点与落点的水平中点 x/2 上！',
      pitfall: '是「正切值」成 2 倍（tan θ = 2 tan α），不是角度 θ = 2α；只有初速度水平时才成立。'
    },
    verify: { prompt: '改变初速度 v₀ 或飞行时间 t，核验 tan θ / tan α 是否恒等于 2.00。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let v0 = 12, t = 1.4, raf = 0, last = performance.now();
      const g = 9.8, tMax = 2.0;
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 46, oy = 42, sx = 12.6, sy = 9.5;
        const x = v0 * t, y = 0.5 * g * t * t;
        const ex = ox + x * sx, ey = oy + y * sy;
        api.drawArrow(ctx, ox, oy, ox + 458, oy, '#2c4154', 1.4);
        api.drawArrow(ctx, ox, oy, ox, oy + 204, '#2c4154', 1.4);
        ctx.fillStyle = '#2c4154'; ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('x (m)', ox + 452, oy - 8); ctx.fillText('y (m)', ox - 34, oy + 202);

        // 抛物线
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tt = (t * i) / 40;
          const px = ox + v0 * tt * sx, py = oy + 0.5 * g * tt * tt * sy;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // 水平投影虚线与中点
        const midX = ox + (x / 2) * sx;
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ex, oy); ctx.lineTo(ex, ey); ctx.stroke();
        // 位移线
        ctx.strokeStyle = '#1b6b63'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
        // 末速度反向延长线
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(midX, oy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.setLineDash([]);

        // 分速度与合速度矢量
        const vx = v0, vy = g * t, vScale = 2.2;
        api.drawArrow(ctx, ex, ey, ex + vx * vScale, ey, '#b86e1f', 1.8);
        api.drawArrow(ctx, ex, ey, ex, ey + vy * vScale, '#1b6b63', 1.8);
        api.drawArrow(ctx, ex, ey, ex + vx * vScale, ey + vy * vScale, '#9c3850', 2.6);
        ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#b86e1f'; ctx.fillText('v₀', Math.min(w - 20, ex + vx * vScale + 3), ey - 4);
        ctx.fillStyle = '#1b6b63'; ctx.fillText('gt', ex - 18, Math.min(h - 6, ey + vy * vScale));

        // 水平中点醒目标记
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(midX, oy, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('x/2', midX - 9, oy - 11);
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2); ctx.fill();

        const tanA = t > 0.01 ? y / x : 0;
        const tanT = t > 0.01 ? vy / vx : 0;
        const aDeg = (Math.atan(tanA) * 180) / Math.PI;
        const tDeg = (Math.atan(tanT) * 180) / Math.PI;
        api.setMetrics([
          { label: '位移角 α', value: `${aDeg.toFixed(1)}°`, color: '#1b6b63' },
          { label: '速度角 θ', value: `${tDeg.toFixed(1)}°`, color: '#9c3850' },
          { label: 'tanθ / tanα', value: t > 0.05 ? (tanT / tanA).toFixed(2) : '2.00', color: api.tone },
          { label: '水平射程 x', value: `${x.toFixed(1)} m`, color: '#b86e1f' }
        ]);
        api.setVerify(t > 0.2, t > 0.2
          ? `✓ 恒满足 tan θ = ${tanT.toFixed(2)} = 2 × ${tanA.toFixed(2)} = 2 tan α；但 θ(${tDeg.toFixed(1)}°) ≠ 2α(${(2 * aDeg).toFixed(1)}°)！`
          : '提高飞行时间 t，观察速度反向延长线始终平分水平射程 x。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) {
          t += dt * 0.55;
          if (t > tMax) t = 0.2;
          st.setValue(t.toFixed(2));
        }
        draw();
        raf = requestAnimationFrame(tick);
      }
      const sv = api.addSlider(api.controls, '初速度 v₀', 6, 17, 0.5, v0, ' m/s', val => { v0 = val; draw(); });
      const st = api.addSlider(api.controls, '飞行时间 t', 0.2, 2.0, 0.05, t, ' s', val => { playCtrl.setPlaying(false); t = val; draw(); });
      api.addPreset(api.presets, '平抛 1.0s', () => { playCtrl.setPlaying(false); v0 = 12; t = 1.0; sv.setValue(12); st.setValue(1.0); draw(); });
      api.addPreset(api.presets, '大初速平抛', () => { playCtrl.setPlaying(false); v0 = 16; t = 1.5; sv.setValue(16); st.setValue(1.5); draw(); });
      api.addPreset(api.presets, '动态回放', () => { t = 0.2; playCtrl.setPlaying(true); });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (6) k02-04 竖直圆周运动的最高点
  register('k02-04', {
    guide: {
      derivation: [
        '最高点由向心力方程 F_约束 + mg = m v_顶² / R 决定（向下为正）。',
        '轻绳/内轨道只能拉或向下压（F_约束 ≥ 0），临界速度 v_临 = √(gR)；由机械能守恒对应最低点至少 √(5gR)。',
        '轻杆/管道可拉也可向上托（F_约束 可负），最高点最小速度可趋近于 0（最低点至少 2√(gR)）。'
      ],
      watch: '先选「轻杆/管道」，把顶速拖过 1.00√(gR) 的分界线，看右侧绿色约束力箭头如何从向下拉翻转为向上顶！',
      pitfall: '最高点速度小于 √(gR) 时，绳模型会提前脱离圆轨道做斜抛，而不是直接竖直下落。'
    },
    verify: { prompt: '对比绳模型与杆模型在 v_顶 < 1.00√(gR) 时的受力差异。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let mode = 'rope', vTop = 1.0, ang = -Math.PI / 2, raf = 0, last = performance.now();
      const cx = 190, cy = 134, R = 88;
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = mode === 'rope' ? '#9aa8b6' : api.tone + 'aa';
        ctx.lineWidth = mode === 'rope' ? 1.6 : 4.5;
        ctx.setLineDash(mode === 'rope' ? [5, 4] : []);
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        const bx = cx + R * Math.cos(ang), by = cy + R * Math.sin(ang);
        ctx.strokeStyle = '#546270'; ctx.lineWidth = mode === 'rope' ? 1.6 : 3.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('O', cx - 4, cy + 16);

        const Ftop = vTop * vTop - 1;
        const ok = mode === 'rod' || Ftop >= -0.005;
        const vBot = Math.sqrt(vTop * vTop + 4);

        // 右侧最高点受力分解面板
        const dx = 415, dy = 114;
        ctx.fillStyle = '#f8f6f1'; ctx.strokeStyle = '#e2ddd3'; ctx.lineWidth = 1.2;
        api.drawRoundRect(ctx, 324, 24, 188, 214, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 12px "Microsoft YaHei",sans-serif';
        ctx.fillText('最高点受力分析', 376, 46);
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(dx, dy, 7.5, 0, Math.PI * 2); ctx.fill();
        api.drawArrow(ctx, dx + 5, dy + 6, dx + 5, dy + 44, '#9c3850', 2.6);
        ctx.fillStyle = '#9c3850'; ctx.font = '12px "Microsoft YaHei",sans-serif'; ctx.fillText('mg', dx + 14, dy + 36);

        if (Math.abs(Ftop) > 0.04) {
          const flen = Math.min(58, Math.abs(Ftop) * 24);
          if (Ftop > 0) {
            api.drawArrow(ctx, dx - 6, dy + 6, dx - 6, dy + 6 + flen, '#1b6b63', 2.6);
            ctx.fillStyle = '#1b6b63'; ctx.fillText(mode === 'rope' ? '拉力 T' : '杆向下拉', dx - 60, dy + 30);
          } else if (mode === 'rod') {
            api.drawArrow(ctx, dx, dy - 6, dx, dy - 6 - flen, '#1b6b63', 2.6);
            ctx.fillStyle = '#1b6b63'; ctx.fillText('杆向上顶 ↑', dx + 12, dy - 26);
          }
        }
        ctx.fillStyle = ok ? '#145a46' : '#9b2638'; ctx.font = 'bold 12px "Microsoft YaHei",sans-serif';
        ctx.fillText(ok ? '✓ 可完整通过最高点' : '✗ 速度不足，会脱轨！', 348, 218);

        api.setMetrics([
          { label: '当前约束', value: mode === 'rope' ? '轻绳/内轨' : '轻杆/管道', color: api.tone },
          { label: '最高点速度', value: `${vTop.toFixed(2)}√(gR)`, color: '#132a3e' },
          { label: '最低点需速', value: `${vBot.toFixed(2)}√(gR)`, color: '#b86e1f' },
          { label: '约束力 F', value: `${Ftop.toFixed(2)} mg`, color: Ftop >= 0 ? '#1b6b63' : '#9c3850' }
        ]);
        if (mode === 'rope' && Math.abs(vTop - 1) <= 0.04) {
          api.setVerify(true, '✓ 绳模型临界态！v_顶 = √(gR) 时 T = 0，重力恰好提供全部向心力。');
        } else if (mode === 'rod' && vTop < 0.96) {
          api.setVerify(true, `✓ 杆模型托举态！v_顶 < √(gR) 时杆产生向上支持力 ${Math.abs(Ftop).toFixed(2)} mg。`);
        } else if (mode === 'rope' && vTop < 0.96) {
          api.setVerify(true, '⚠ 绳模型已低于临界速度 √(gR)，小球无法到达最高点即会脱轨。');
        } else {
          api.setVerify(false, '尝试下方预设，或拖动顶速跨越 1.00√(gR) 观察约束力方向变化。');
        }
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) {
          const speed = 1.4 + Math.max(0.2, vTop * 1.1) + 0.5 * (1 + Math.sin(ang));
          ang -= speed * dt;
        }
        draw();
        raf = requestAnimationFrame(tick);
      }
      const modeBtn = api.addBtn(api.controls, '切换：轻杆/管道', () => {
        mode = mode === 'rope' ? 'rod' : 'rope';
        modeBtn.textContent = mode === 'rope' ? '切换：轻杆/管道' : '切换：轻绳/内轨道';
      });
      const sv = api.addSlider(api.controls, '顶速 / √(gR)', 0, 2.2, 0.05, vTop, '', v => { vTop = v; });
      const apply = (m, v) => {
        mode = m; vTop = v; sv.setValue(v);
        modeBtn.textContent = mode === 'rope' ? '切换：轻杆/管道' : '切换：轻绳/内轨道';
        draw();
      };
      api.addPreset(api.presets, '绳临界 v=√(gR)', () => apply('rope', 1.0)).classList.add('is-active');
      api.addPreset(api.presets, '绳脱轨 v<√(gR)', () => apply('rope', 0.65));
      api.addPreset(api.presets, '杆零速 v=0', () => apply('rod', 0));
      api.addPreset(api.presets, '杆托举 v=0.6', () => apply('rod', 0.6));
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (7) k02-10 双星系统（新增）
  register('k02-10', {
    guide: {
      derivation: [
        '双星彼此的万有引力等大反向，同时充当各自向心力：Gm₁m₂/L² = m₁ω²r₁ = m₂ω²r₂。',
        '两星始终共线且绕同一质心做圆周运动，故角速度 ω 与周期 T 完全相同，且 m₁r₁ = m₂r₂。',
        '结合 r₁ + r₂ = L 可得 r₁ = m₂L/(m₁+m₂)、周期 T = 2π√(L³ / (G(m₁+m₂)))。'
      ],
      watch: '拖动质量比 m₁/m₂，观察较重恒星轨道变小、较轻恒星轨道变大，但两者永远与质心 O 三点一线。',
      pitfall: '引力公式分母是两星间距 L²，而向心力公式里的半径是各自到质心的 r₁、r₂，切勿混用！'
    },
    verify: { prompt: '切换不等质量预设（如 3:1），验证轨道半径和线速度均与质量成反比。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let m1 = 3, m2 = 1, L = 1.0, ang = 0, raf = 0, last = performance.now();
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const cx = 270, cy = 132;
        const Lpx = 128 + L * 58;
        const r1 = (m2 / (m1 + m2)) * Lpx;
        const r2 = (m1 / (m1 + m2)) * Lpx;

        // 两个同心轨道圆
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#9c385066'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, r1, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = api.tone + '66';
        ctx.beginPath(); ctx.arc(cx, cy, r2, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        const x1 = cx - r1 * Math.cos(ang), y1 = cy - r1 * Math.sin(ang);
        const x2 = cx + r2 * Math.cos(ang), y2 = cy + r2 * Math.sin(ang);

        // 连心线
        ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        // 引力（向心力）等大反向箭头
        const fLen = Math.min(34, Math.max(16, (r1 + r2) * 0.16));
        api.drawArrow(ctx, x1, y1, x1 + fLen * Math.cos(ang), y1 + fLen * Math.sin(ang), '#b86e1f', 2.2);
        api.drawArrow(ctx, x2, y2, x2 - fLen * Math.cos(ang), y2 - fLen * Math.sin(ang), '#b86e1f', 2.2);

        // 质心 O
        ctx.fillStyle = '#132a3e'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('质心 O', cx - 18, cy + 18);

        // 两颗恒星（半径按质量立方根缩放）
        const rad1 = 9 + Math.cbrt(m1) * 6;
        const rad2 = 9 + Math.cbrt(m2) * 6;
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(x1, y1, rad1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(x2, y2, rad2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia,serif';
        ctx.fillText('m₁', x1 - 7, y1 + 4); ctx.fillText('m₂', x2 - 7, y2 + 4);

        const omega = Math.sqrt((m1 + m2) / (L * L * L));
        const Trel = 1 / omega;
        api.setMetrics([
          { label: '半径比 r₁:r₂', value: `${(m2 / m1).toFixed(2)} : 1`, color: '#9c3850' },
          { label: '线速比 v₁:v₂', value: `${(m2 / m1).toFixed(2)} : 1`, color: api.tone },
          { label: '角速度比 ω₁:ω₂', value: '1 : 1', color: '#145a46' },
          { label: '相对周期 T/T₀', value: `${(Trel * 2).toFixed(2)}`, color: '#b86e1f' }
        ]);
        api.setVerify(Math.abs(m1 - m2) >= 0.5, Math.abs(m1 - m2) >= 0.5
          ? `✓ 质量比 ${m1.toFixed(1)}:${m2.toFixed(1)} 时，r₁:r₂ = v₁:v₂ = ${(m2 / m1).toFixed(2)}:1，而周期与角速度严格相同！`
          : '当前为等质量对称双星，拖动 m₁ 看看质心如何向大质量恒星偏移。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const omega = 0.72 * Math.sqrt((m1 + m2) / (L * L * L));
        if (playCtrl.isPlaying()) ang += omega * dt;
        draw();
        raf = requestAnimationFrame(tick);
      }
      const sm1 = api.addSlider(api.controls, '质量 m₁', 1, 6, 0.5, m1, ' M', v => { m1 = v; });
      const sm2 = api.addSlider(api.controls, '质量 m₂', 1, 6, 0.5, m2, ' M', v => { m2 = v; });
      const sL = api.addSlider(api.controls, '间距 L', 0.7, 1.5, 0.05, L, ' L₀', v => { L = v; });
      const setB = (a, b, l) => { m1 = a; m2 = b; L = l; sm1.setValue(a); sm2.setValue(b); sL.setValue(l); draw(); };
      api.addPreset(api.presets, '等质量 1:1', () => setB(2, 2, 1.0));
      api.addPreset(api.presets, '3:1 质量比', () => setB(3, 1, 1.0)).classList.add('is-active');
      api.addPreset(api.presets, '5:1 主伴星', () => setB(5, 1, 1.15));
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (8) k03-06 平行板电容器的动态分析（新增）
  register('k03-06', {
    guide: {
      derivation: [
        '决定式 C = ε_r S / (4πkd)，定义式 C = Q/U，匀强场强 E = U/d。',
        '接恒压电源（U 恒定）：拉大 d → C 减小 → Q = CU 减小 → E = U/d 减小。',
        '充电后断开（Q 恒定）：联立三式得 E = 4πkQ / (ε_r S)，与板间距 d 无关！'
      ],
      watch: '切到「充电后断开 (Q 恒定)」，来回拖动板间距 d：电场线疏密丝毫不变，但电压表读数 U 随 d 线性同步增大！',
      pitfall: '只有只改变 d 且断开电源时 E 不变；若插入电介质 ε_r 增大，即使断开电源 E 也会变小！'
    },
    verify: { prompt: '切换到「充电后断开」，拖动板间距 d 观察电场强度 E 是否保持不变。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let connected = false; // false: 断开 Q 恒定; true: 接电源 U 恒定
      let d = 1.8, er = 1.0;

      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 基准值：d=1, er=1 时 C=1, U=1, Q=1, E=1
        const C = er / d;
        const U = connected ? 1.0 : 1.0 / C; // = d/er
        const Q = connected ? C * U : 1.0;   // = er/d
        const E = U / d;                     // 接电源: 1/d; 断开: 1/er

        const px = 215, pw = 210;
        const gap = 36 + d * 78;
        const topY = 132 - gap / 2, botY = 132 + gap / 2;

        // 电介质填充
        if (er > 1.05) {
          const alpha = Math.min(0.45, (er - 1) * 0.14);
          ctx.fillStyle = `rgba(27, 107, 99, ${alpha})`;
          ctx.fillRect(px + 8, topY + 12, pw - 16, gap - 12);
          ctx.fillStyle = '#145a46'; ctx.font = '11px "Microsoft YaHei",sans-serif';
          ctx.fillText(`电介质 ε_r = ${er.toFixed(1)}`, px + pw - 96, botY - 8);
        }

        // 电场线（数量正比于 E）
        const nLines = Math.max(2, Math.min(13, Math.round(E * 5.5)));
        for (let i = 0; i < nLines; i++) {
          const lx = px + 18 + (i / Math.max(1, nLines - 1)) * (pw - 36);
          api.drawArrow(ctx, lx, topY + 13, lx, botY - 3, '#b86e1f', 1.4);
        }

        // 极板
        ctx.fillStyle = '#2c4154';
        api.drawRoundRect(ctx, px, topY, pw, 12, 3); ctx.fill();
        api.drawRoundRect(ctx, px, botY, pw, 12, 3); ctx.fill();

        // 电荷符号（数量正比于 Q）
        const nCh = Math.max(2, Math.min(12, Math.round(Q * 5.5)));
        ctx.font = 'bold 13px Arial,sans-serif';
        for (let i = 0; i < nCh; i++) {
          const cx = px + 14 + (i / Math.max(1, nCh - 1)) * (pw - 28);
          ctx.fillStyle = '#9c3850'; ctx.fillText('+', cx - 4, topY - 4);
          ctx.fillStyle = api.tone; ctx.fillText('−', cx - 4, botY + 25);
        }

        // 左侧导线与电源/断开开关
        ctx.strokeStyle = '#546270'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, topY + 6); ctx.lineTo(86, topY + 6); ctx.lineTo(86, 108);
        ctx.moveTo(px, botY + 6); ctx.lineTo(86, botY + 6); ctx.lineTo(86, 156);
        ctx.stroke();
        if (connected) {
          ctx.strokeStyle = '#145a46'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(72, 124); ctx.lineTo(100, 124); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(79, 138); ctx.lineTo(93, 138); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(86, 108); ctx.lineTo(86, 124); ctx.moveTo(86, 138); ctx.lineTo(86, 156); ctx.stroke();
          ctx.fillStyle = '#145a46'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
          ctx.fillText('恒压源 U', 24, 136);
        } else {
          ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(86, 112, 3.5, 0, Math.PI * 2); ctx.arc(86, 152, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(86, 152); ctx.lineTo(66, 120); ctx.stroke();
          ctx.fillStyle = '#9c3850'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
          ctx.fillText('已断开', 22, 130); ctx.fillText('Q 恒定', 22, 146);
        }

        // 右侧简易电压柱状指示
        const bx = 468, bh = 160, by = 212;
        ctx.fillStyle = '#f4f1ea'; ctx.strokeStyle = '#e2ddd3'; ctx.lineWidth = 1;
        api.drawRoundRect(ctx, bx - 12, 36, 56, 196, 7); ctx.fill(); ctx.stroke();
        const uFrac = Math.min(1, U / 2.2);
        ctx.fillStyle = api.tone;
        api.drawRoundRect(ctx, bx + 4, by - uFrac * bh, 24, uFrac * bh, 3); ctx.fill();
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('电压 U', bx - 2, 228);

        api.setMetrics([
          { label: '电容 C/C₀', value: C.toFixed(2), color: api.tone },
          { label: '电量 Q/Q₀', value: Q.toFixed(2), color: '#9c3850' },
          { label: '电压 U/U₀', value: U.toFixed(2), color: '#145a46' },
          { label: '场强 E/E₀', value: E.toFixed(2), color: '#b86e1f' }
        ]);
        if (!connected && Math.abs(er - 1) < 0.05) {
          api.setVerify(true, `✓ 断开且无介质变动时，无论 d 如何变化，场强 E = 4πkQ/(ε_r S) 恒等于 ${(E).toFixed(2)} E₀！`);
        } else if (connected) {
          api.setVerify(false, '接电源时 U 恒定，拉大 d 会同时减小 C、Q 和 E。切换「断开电源」对比看看！');
        } else {
          api.setVerify(true, `✓ 断开但改变了 ε_r=${er.toFixed(1)}：E = 4πkQ/(ε_r S) = ${E.toFixed(2)} E₀，与 ε_r 成反比！`);
        }
      }

      const modeBtn = api.addBtn(api.controls, '切换：接恒压电源', () => {
        connected = !connected;
        modeBtn.textContent = connected ? '切换：充电后断开' : '切换：接恒压电源';
        draw();
      });
      const sd = api.addSlider(api.controls, '板间距 d/d₀', 0.5, 2.0, 0.05, d, '', v => { d = v; draw(); });
      const se = api.addSlider(api.controls, '介电常数 ε_r', 1.0, 3.0, 0.1, er, '', v => { er = v; draw(); });
      const setC = (conn, dd, ee) => {
        connected = conn; d = dd; er = ee; sd.setValue(dd); se.setValue(ee);
        modeBtn.textContent = connected ? '切换：充电后断开' : '切换：接恒压电源';
        draw();
      };
      api.addPreset(api.presets, '断开拉大 d (E不变)', () => setC(false, 1.8, 1.0)).classList.add('is-active');
      api.addPreset(api.presets, '接电源拉大 d', () => setC(true, 1.8, 1.0));
      api.addPreset(api.presets, '断开插入电介质', () => setC(false, 1.0, 2.5));
      draw();
      return () => {};
    }
  });
  // (9) k03-08 电源的输出功率与效率（新增）
  register('k03-08', {
    guide: {
      derivation: [
        '输出功率 P = I²R = E²R / (R+r)² = E² / ((R-r)²/R + 4r)。',
        '当外电阻 R = r 时分母最小，输出功率达到最大 P_max = E²/(4r)，但此时效率 η = R/(R+r) = 50%。',
        '同一功率 P < P_max 对应两个不同负载电阻 R₁、R₂，由韦达定理满足 R₁R₂ = r²；选大电阻负载效率更高。'
      ],
      watch: '拖到 R = 0.5r 和 R = 2r 比较：两条水平虚线高度完全相同（输出功率相等），但右侧大电阻对应的虚线效率高出整整一倍！',
      pitfall: 'P_max = E²/(4r) 只在电源接纯电阻负载且 R 可变时成立；非纯电阻电路不能直接套用。'
    },
    verify: { prompt: '拖动外电阻 R 使其等于内阻 r，命中输出功率峰值并检查此时效率。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let r = 2.0, R = 2.0;
      const E = 12;

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 56, oy = 224, pw = 426, ph = 182;
        const Rmax = 10;
        const Pmax = (E * E) / (4 * r);
        const xOf = rv => ox + (rv / Rmax) * pw;
        const yP = pv => oy - (pv / (Pmax * 1.15)) * ph;
        const yEta = ev => oy - ev * ph;

        // 坐标轴
        api.drawArrow(ctx, ox, oy, ox + pw + 22, oy, '#2c4154', 1.4);
        api.drawArrow(ctx, ox, oy, ox, oy - ph - 16, '#2c4154', 1.4);
        api.drawArrow(ctx, ox + pw, oy, ox + pw, oy - ph - 16, '#1b6b63aa', 1.2);
        ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#2c4154'; ctx.fillText('R (Ω)', ox + pw - 2, oy + 16);
        ctx.fillStyle = api.tone; ctx.fillText('P (W)', ox - 38, oy - ph - 10);
        ctx.fillStyle = '#1b6b63'; ctx.fillText('η', ox + pw + 6, oy - ph - 10);

        // 输出功率曲线 P-R
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const rv = (Rmax * i) / 100;
          const pv = (E * E * rv) / ((rv + r) * (rv + r));
          if (i === 0) ctx.moveTo(xOf(rv), yP(pv)); else ctx.lineTo(xOf(rv), yP(pv));
        }
        ctx.stroke();

        // 效率曲线 η-R (虚线)
        ctx.setLineDash([5, 4]); ctx.strokeStyle = '#1b6b63'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const rv = (Rmax * i) / 100;
          const ev = rv / (rv + r);
          if (i === 0) ctx.moveTo(xOf(rv), yEta(ev)); else ctx.lineTo(xOf(rv), yEta(ev));
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // 当前点与对称等功率点 R2 = r^2/R
        const Pcur = (E * E * R) / ((R + r) * (R + r));
        const eta = R / (R + r);
        const Rpair = R > 0.05 ? (r * r) / R : 999;

        // 峰值参考线
        ctx.setLineDash([3, 3]); ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(xOf(r), oy); ctx.lineTo(xOf(r), yP(Pmax)); ctx.stroke();
        if (Math.abs(Rpair - R) > 0.25 && Rpair <= Rmax) {
          ctx.strokeStyle = '#b86e1f88';
          ctx.beginPath(); ctx.moveTo(xOf(R), yP(Pcur)); ctx.lineTo(xOf(Rpair), yP(Pcur)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(xOf(Rpair), yP(Pcur)); ctx.lineTo(xOf(Rpair), oy); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#b86e1f'; ctx.beginPath(); ctx.arc(xOf(Rpair), yP(Pcur), 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(`等功 R₂=${Rpair.toFixed(1)}Ω`, Math.min(ox + pw - 86, xOf(Rpair) - 24), yP(Pcur) - 10);
        }
        ctx.setLineDash([]);

        // 当前工作点
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(xOf(R), yP(Pcur), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b6b63'; ctx.beginPath(); ctx.arc(xOf(R), yEta(eta), 4.5, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#546270';
        ctx.fillText(`r=${r.toFixed(1)}Ω`, xOf(r) - 16, oy + 16);
        ctx.fillText(`Pmax=${Pmax.toFixed(1)}W`, xOf(r) - 30, yP(Pmax) - 10);

        api.setMetrics([
          { label: '输出功率 P', value: `${Pcur.toFixed(1)} W`, color: '#9c3850' },
          { label: '峰值 P_max', value: `${Pmax.toFixed(1)} W`, color: api.tone },
          { label: '效率 η', value: `${(eta * 100).toFixed(1)}%`, color: '#1b6b63' },
          { label: '对称负载 R₂', value: Rpair <= 50 ? `${Rpair.toFixed(2)} Ω` : '—', color: '#b86e1f' }
        ]);
        const isPeak = Math.abs(R - r) <= 0.15;
        api.setVerify(isPeak, isPeak
          ? `✓ 已命中峰值！R = r = ${r.toFixed(1)} Ω 时 P_max = ${Pmax.toFixed(1)} W，但此时效率 η 仅为 50.0%！`
          : `当前 R₁·R₂ = ${(R * Rpair).toFixed(2)} = r²；输出功率相等时，选较大的电阻（R > r）效率更高。`);
      }

      const sr = api.addSlider(api.controls, '内阻 r', 1.0, 4.0, 0.2, r, ' Ω', v => { r = v; draw(); });
      const sR = api.addSlider(api.controls, '外电阻 R', 0.4, 9.0, 0.1, R, ' Ω', v => { R = v; draw(); });
      api.addPreset(api.presets, '最大功率 R=r', () => { R = r; sR.setValue(R); draw(); }).classList.add('is-active');
      api.addPreset(api.presets, '小负载 R=0.5r', () => { R = +(r * 0.5).toFixed(1); sR.setValue(R); draw(); });
      api.addPreset(api.presets, '大负载 R=2r', () => { R = +(r * 2).toFixed(1); sR.setValue(R); draw(); });
      draw();
      return () => {};
    }
  });

  // (10) k04-03 一维弹性碰撞：一动碰一静（新增）
  register('k04-03', {
    guide: {
      derivation: [
        '联立动量守恒 m₁v₀ = m₁v₁\' + m₂v₂\' 与动能守恒 ½m₁v₀² = ½m₁v₁\'² + ½m₂v₂\'²。',
        '化简得「接近速度等于分离速度」：v₀ = v₂\' - v₁\'。',
        '解出 v₁\' = (m₁-m₂)/(m₁+m₂)·v₀，v₂\' = 2m₁/(m₁+m₂)·v₀。'
      ],
      watch: '依次点三个预设：等质量时速度完全交换；重碰轻时轻球速度超过 v₀；轻碰重时小球明显反弹！',
      pitfall: '即使发生反弹（v₁\' < 0），代入动量守恒也必须带正负号，且总动能始终不变。'
    },
    verify: { prompt: '点击「等质量交换速度」或「重碰轻 / 轻碰重」，核验底部动量与动能柱条前后等高。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let m1 = 2, m2 = 2, v0 = 4, t = 0, raf = 0, last = performance.now();
      const tHit = 1.6, tMax = 3.6;
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const v1p = ((m1 - m2) / (m1 + m2)) * v0;
        const v2p = ((2 * m1) / (m1 + m2)) * v0;
        const hit = t >= tHit;

        // 上半轨道
        const yTrack = 92;
        ctx.strokeStyle = '#cbd5df'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(28, yTrack + 26); ctx.lineTo(w - 28, yTrack + 26); ctx.stroke();

        const r1 = 12 + Math.cbrt(m1) * 7.5;
        const r2 = 12 + Math.cbrt(m2) * 7.5;
        const cxHit = 240;
        const pxScale = 34;
        let x1, x2, cv1, cv2;
        if (!hit) {
          x1 = cxHit - r1 - v0 * pxScale * (tHit - t);
          x2 = cxHit + r2;
          cv1 = v0; cv2 = 0;
        } else {
          const dt = t - tHit;
          x1 = cxHit - r1 + v1p * pxScale * dt;
          x2 = cxHit + r2 + v2p * pxScale * dt;
          cv1 = v1p; cv2 = v2p;
        }
        // 画球与速度箭头
        const clampX = x => Math.max(36, Math.min(w - 36, x));
        const d1 = clampX(x1), d2 = clampX(x2);
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(d1, yTrack + 26 - r1, r1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia,serif'; ctx.fillText('m₁', d1 - 8, yTrack + 30 - r1);
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(d2, yTrack + 26 - r2, r2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText('m₂', d2 - 8, yTrack + 30 - r2);
        if (Math.abs(cv1) > 0.08) api.drawArrow(ctx, d1, yTrack - 18 - r1, d1 + cv1 * 12, yTrack - 18 - r1, '#9c3850', 2.4);
        if (Math.abs(cv2) > 0.08) api.drawArrow(ctx, d2, yTrack - 18 - r2, d2 + cv2 * 12, yTrack - 18 - r2, api.tone, 2.4);

        ctx.fillStyle = hit ? '#145a46' : '#546270'; ctx.font = 'bold 12px "Microsoft YaHei",sans-serif';
        ctx.fillText(hit ? '碰后 · 弹性分离' : '碰前 · m₁ 接近静止的 m₂', 200, 26);

        // 下半：动量与动能前后对比条
        const p0 = m1 * v0, pNow = m1 * cv1 + m2 * cv2;
        const ek0 = 0.5 * m1 * v0 * v0, ekNow = 0.5 * m1 * cv1 * cv1 + 0.5 * m2 * cv2 * cv2;
        const drawBar = (y, title, val1, val2, maxVal, c1, c2) => {
          const bx = 128, bw = 360;
          ctx.fillStyle = '#2c4154'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
          ctx.fillText(title, 34, y + 13);
          ctx.fillStyle = '#f0ece4'; api.drawRoundRect(ctx, bx, y, bw, 18, 4); ctx.fill();
          const w1 = (Math.abs(val1) / maxVal) * bw;
          const w2 = (Math.abs(val2) / maxVal) * bw;
          if (val1 >= 0) {
            ctx.fillStyle = c1; api.drawRoundRect(ctx, bx, y, w1, 18, 4); ctx.fill();
            ctx.fillStyle = c2; api.drawRoundRect(ctx, bx + w1, y, Math.min(bw - w1, w2), 18, 4); ctx.fill();
          } else {
            ctx.fillStyle = c2; api.drawRoundRect(ctx, bx, y, Math.min(bw, w2), 18, 4); ctx.fill();
            ctx.fillStyle = '#9c385099'; api.drawRoundRect(ctx, bx + Math.max(0, w2 - w1), y, Math.min(bw, w1), 18, 4); ctx.fill();
          }
          ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11px "Microsoft YaHei",sans-serif';
          ctx.fillText(`Σ=${(val1 + val2).toFixed(1)}`, bx + bw + 8, y + 13);
        };
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('守恒检验（左：m₁ 份额，右：m₂ 份额；负动量反冲以叠影标注）', 34, 152);
        drawBar(166, '总动量 p', m1 * cv1, m2 * cv2, Math.max(p0, m2 * v2p, 1) * 1.05, '#9c3850', api.tone);
        drawBar(196, '总动能 E_k', 0.5 * m1 * cv1 * cv1, 0.5 * m2 * cv2 * cv2, ek0 * 1.05, '#9c3850', api.tone);
        ctx.fillStyle = '#145a46'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(`相对分离速率 v₂\' - v₁\' = ${(v2p - v1p).toFixed(2)} = v₀（动量 p 守恒 ${pNow.toFixed(1)}=${p0.toFixed(1)}，动能 E_k 守恒 ${ekNow.toFixed(1)}=${ek0.toFixed(1)}）`, 34, 244);

        api.setMetrics([
          { label: '碰前 v₀', value: `${v0.toFixed(2)}`, color: '#546270' },
          { label: '碰后 v₁\'', value: `${v1p.toFixed(2)}`, color: '#9c3850' },
          { label: '碰后 v₂\'', value: `${v2p.toFixed(2)}`, color: api.tone },
          { label: 'v₂\'-v₁\'', value: `${(v2p - v1p).toFixed(2)}`, color: '#145a46' }
        ]);
        const msg = Math.abs(m1 - m2) < 0.05
          ? '✓ 等质量弹性正碰：m₁ 完全静止，速度 100% 交换给 m₂！'
          : m1 > m2
            ? `✓ 重碰轻：m₁ 继续向前 (${v1p.toFixed(2)})，m₂ 被弹飞至 ${v2p.toFixed(2)} (> v₀)！`
            : `✓ 轻碰重：m₁ 反向弹回 (${v1p.toFixed(2)})，m₂ 缓慢前进 (${v2p.toFixed(2)})！`;
        api.setVerify(true, msg);
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) { t += dt; if (t > tMax) t = 0; }
        draw();
        raf = requestAnimationFrame(tick);
      }
      const sm1 = api.addSlider(api.controls, 'm₁', 0.5, 6, 0.5, m1, ' kg', v => { m1 = v; t = 0; });
      const sm2 = api.addSlider(api.controls, 'm₂', 0.5, 6, 0.5, m2, ' kg', v => { m2 = v; t = 0; });
      const setM = (a, b) => { m1 = a; m2 = b; sm1.setValue(a); sm2.setValue(b); t = 0.8; playCtrl.setPlaying(true); };
      api.addPreset(api.presets, '等质量交换', () => setM(2, 2)).classList.add('is-active');
      api.addPreset(api.presets, '重碰轻 3:1', () => setM(3, 1));
      api.addPreset(api.presets, '轻碰重 1:3', () => setM(1, 3));
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (11) k05-07 由波形判断振动方向
  register('k05-07', {
    guide: {
      derivation: [
        '波形平移法：经过极短时间 Δt，整个波形沿传播方向刚性平移 vΔt。',
        '原位置 x 处的质点下一步要到达虚线新波形对应的 y 值，因此瞬间位移方向即振动方向。',
        '等价口诀「上下坡法」：向右传播时，上坡质点向下振、下坡质点向上振；向左传播则相反。'
      ],
      watch: '点「暂停单步」后对比实线（此刻）与浅色虚线（下一瞬 Δt 后）：红箭头正好从实线圆点指向虚线位置！',
      pitfall: '波向右传，但质点只在原平衡位置上下振动，绝不随波水平迁移！'
    },
    verify: { prompt: '点击「暂停单步观察」或切换传播方向，核对虚线平移法与上下坡口诀完全一致。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 245);
      let dir = 1, phase = 0, raf = 0, last = performance.now();
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const ox = 40, oy = 128, pw = 460, A = 66, lambda = 190;
        const k = (2 * Math.PI) / lambda;
        api.drawArrow(ctx, ox, oy, ox + pw + 20, oy, '#2c4154', 1.4);
        ctx.fillStyle = '#2c4154'; ctx.font = '12px "Microsoft YaHei",sans-serif';
        ctx.fillText('x', ox + pw + 24, oy + 4); ctx.fillText('y', ox - 14, oy - A - 8);

        // 下一瞬微平移波形（虚线）
        const dPhase = 0.28;
        ctx.setLineDash([5, 4]); ctx.strokeStyle = api.tone + '66'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let x = 0; x <= pw; x += 2) {
          const y = oy - A * Math.sin(k * x - dir * (phase + dPhase));
          if (x === 0) ctx.moveTo(ox + x, y); else ctx.lineTo(ox + x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // 当前波形（实线）
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let x = 0; x <= pw; x += 2) {
          const y = oy - A * Math.sin(k * x - dir * phase);
          if (x === 0) ctx.moveTo(ox + x, y); else ctx.lineTo(ox + x, y);
        }
        ctx.stroke();

        // 标记 5 个质点及速度箭头
        const xs = [48, 126, 212, 310, 400];
        xs.forEach(x => {
          const arg = k * x - dir * phase;
          const y = oy - A * Math.sin(arg);
          const yNext = oy - A * Math.sin(k * x - dir * (phase + dPhase));
          const dy = yNext - y;
          ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(ox + x, y, 5, 0, Math.PI * 2); ctx.fill();
          if (Math.abs(dy) > 2.2) {
            api.drawArrow(ctx, ox + x, y, ox + x, y + dy * 1.9, '#9c3850', 2.2);
          }
          ctx.fillStyle = '#1b6b63'; ctx.beginPath(); ctx.arc(ox + x, yNext, 2.5, 0, Math.PI * 2); ctx.fill();
        });

        ctx.fillStyle = api.tone; ctx.font = 'bold 12.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(dir === 1 ? '波向右传播 →（上坡向下，下坡向上）' : '← 波向左传播（上坡向上，下坡向下）', 138, 26);
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('实线：此刻波形   ·   虚线：下一瞬平移波形   ·   红箭头：质点振动方向', 96, h - 12);

        api.setMetrics([
          { label: '传播方向', value: dir === 1 ? '沿 +x 向右' : '沿 -x 向左', color: api.tone },
          { label: '口诀', value: dir === 1 ? '上坡↓ 下坡↑' : '上坡↑ 下坡↓', color: '#9c3850' },
          { label: '波形状态', value: playCtrl.isPlaying() ? '连续行波' : '暂停对比 Δt', color: '#1b6b63' }
        ]);
        api.setVerify(!playCtrl.isPlaying(), !playCtrl.isPlaying()
          ? '✓ 已定格对比：每个红点都精准朝虚线（下一瞬绿点）方向运动，两种判断法完全等价！'
          : '试试点击「暂停单步观察」定格对比此刻波形与虚线平移波形。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) phase += dt * 1.85;
        draw();
        raf = requestAnimationFrame(tick);
      }
      api.addBtn(api.controls, '⇄ 反向传播', () => { dir = -dir; draw(); });
      api.addPreset(api.presets, '向右传播', () => { dir = 1; playCtrl.setPlaying(true); }).classList.add('is-active');
      api.addPreset(api.presets, '向左传播', () => { dir = -1; playCtrl.setPlaying(true); });
      api.addPreset(api.presets, '暂停单步观察', () => { playCtrl.setPlaying(false); draw(); });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // 3. 给对应卡片挂载可点击互动徽标（打印时自动隐藏）
  function decorateCards() {
    const cards = document.querySelectorAll('.chapter .card[id]');
    cards.forEach(card => {
      const id = card.id;
      const hasDemo = Boolean(DEMOS[id]);
      const hasLab = Boolean(LAB_LINKS[id]);
      card.classList.toggle('has-demo', hasDemo);
      if (!hasDemo && !hasLab) return;
      const h3 = card.querySelector('h3');
      if (!h3) return;
      const existing = h3.querySelector('.demoBadge');
      if (existing) existing.remove();
      const badge = el('button', {
        type: 'button',
        className: hasDemo ? 'demoBadge is-live' : 'demoBadge',
        title: hasDemo ? '点击打开原理研学工作室与动态演示' : '点击查看对应完整互动实验'
      }, hasDemo ? '▶ 互动' : '↗ 实验');
      badge.addEventListener('click', ev => {
        ev.stopPropagation();
        if (typeof window.openCardById === 'function') window.openCardById(id);
        else h3.querySelector('button:not(.demoBadge)')?.click();
      });
      const star = h3.querySelector('.star');
      if (star) h3.insertBefore(badge, star);
      else h3.append(badge);
    });
    const countBadge = document.getElementById('demoCountBadge');
    if (countBadge) countBadge.textContent = String(Object.keys(DEMOS).length);
  }

  // 4. 在 #focus 弹窗中挂载「左图右理」工作室或完整实验直达栏
  function unmount() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    document.querySelectorAll('#demoMount').forEach(n => n.remove());
  }

  function mount(cardId, tone, clonedCard) {
    unmount();
    const spec = DEMOS[cardId];
    const lab = LAB_LINKS[cardId];
    const slot = document.getElementById('slot');
    const focus = document.getElementById('focus');
    if (!slot) return false;

    if (spec && clonedCard) {
      if (focus) focus.classList.add('is-studio');
      slot.classList.add('studioGrid');

      const stageCol = el('div', { id: 'demoMount', className: 'studioStageCol' });
      const header = el('div', { className: 'demoHead' });
      header.append(el('span', { className: 'demoTitle' }, '互动实验台'));
      if (lab) {
        header.append(el('a', { className: 'demoLabLink', href: lab.url, target: '_blank', rel: 'noopener' }, lab.label + ' →'));
      }
      const presets = el('div', { className: 'demoPresets' });
      const stage = el('div', { className: 'demoStage' });
      const metricsBox = el('div', { className: 'demoMetrics' });
      const controls = el('div', { className: 'demoControls' });
      const verifyBar = el('div', { className: 'demoVerifyBar' }, spec.verify?.prompt || '调节参数，观察物理量的变化规律。');
      stageCol.append(header, presets, stage, metricsBox, controls, verifyBar);

      const guideCol = el('div', { className: 'studioGuideCol' });
      guideCol.append(clonedCard);
      if (spec.guide) {
        guideCol.append(renderPrincipleBox(spec.guide, tone || '#1e4d6b'));
      }

      slot.replaceChildren(stageCol, guideCol);
      const setMetrics = createMetricsController(metricsBox);
      const setVerify = (hit, text) => {
        verifyBar.classList.toggle('is-hit', Boolean(hit));
        if (verifyBar.textContent !== text) verifyBar.textContent = text;
      };
      activeCleanup = spec.mount({
        stage, controls, presets, setMetrics, setVerify,
        tone: tone || '#1e4d6b',
        makeCanvas, addSlider, addPlayToggle, addBtn, addPreset, drawArrow, drawRightAngle, drawRoundRect
      }) || null;
      if (!presets.children.length) presets.remove();
      return true;
    }

    if (focus) focus.classList.remove('is-studio');
    slot.classList.remove('studioGrid');
    if (clonedCard) slot.replaceChildren(clonedCard);
    if (lab) {
      const box = el('div', { id: 'demoMount', className: 'demoBox' });
      const bar = el('div', { className: 'demoOnlyLab' });
      bar.append(
        el('span', {}, '本节有对应的完整交互演示实验'),
        el('a', { className: 'demoLabLink', href: lab.url, target: '_blank', rel: 'noopener' }, lab.label + ' →')
      );
      box.append(bar);
      slot.append(box);
    }
    return false;
  }

  window.CardDemos = {
    register,
    mount,
    unmount,
    decorateCards,
    hasDemo: id => Boolean(DEMOS[id]),
    hasLab: id => Boolean(LAB_LINKS[id]),
    getDemoIds: () => Object.keys(DEMOS),
    getLabIds: () => Object.keys(LAB_LINKS),
    getCounts: () => ({ demos: Object.keys(DEMOS).length, labs: Object.keys(LAB_LINKS).length })
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decorateCards);
  } else {
    decorateCards();
  }
})();
