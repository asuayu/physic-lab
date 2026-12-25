/* 物理互动演示实验室 · 二级结论速查卡扩展模型（第 06–13 章 · 9 个） */
(() => {
  'use strict';
  const CD = window.CardDemos;
  if (!CD || typeof CD.register !== 'function') return;

  // (12) k06-04 全反射与水下光锥（新增）
  CD.register('k06-04', {
    guide: {
      derivation: [
        '光从光密介质 (n) 射向空气 (n₀=1)，满足 n sin i = sin r。',
        '当折射角 r = 90° 时对应临界角 sin C = 1/n；一旦 i ≥ C，折射光完全消失，发生 100% 全反射。',
        '水下 h 深处的点光源向四周发光，只有 i < C 的光能出射，形成半径 r_斑 = h tan C = h/√(n²-1) 的圆形亮斑。'
      ],
      watch: '缓慢增大入射角 i 逼近临界角 C，观察折射光线如何贴近水面滑行，越过 C 的一瞬折射光消失、反射光突然变成 100% 高亮！',
      pitfall: '全反射必须同时满足「光密→光疏」和「i ≥ C」；空气射入水中无论多大入射角都不会全反射。'
    },
    verify: { prompt: '把入射角 i 调至等于或大于临界角 C，验证折射光消失并进入全反射。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let n = 1.33, inc = 38;

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const C = (Math.asin(1 / n) * 180) / Math.PI;
        const tir = inc >= C - 0.05;
        const ix = 185, iy = 128;

        // 上半空气 / 下半介质
        ctx.fillStyle = '#f8f6f1'; ctx.fillRect(14, 16, 336, iy - 16);
        ctx.fillStyle = 'rgba(30, 100, 120, 0.14)'; ctx.fillRect(14, iy, 336, 124);
        ctx.strokeStyle = '#1e6478'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(14, iy); ctx.lineTo(350, iy); ctx.stroke();
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('空气 (n₀=1)', 22, 34);
        ctx.fillStyle = '#1e6478';
        ctx.fillText(`介质 (n=${n.toFixed(2)})`, 22, 238);

        // 法线与临界角光锥虚线
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#73808c'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ix, 28); ctx.lineTo(ix, 236); ctx.stroke();
        const cRad = (C * Math.PI) / 180;
        ctx.strokeStyle = '#9c385066';
        ctx.beginPath();
        ctx.moveTo(ix - 108 * Math.sin(cRad), iy + 108 * Math.cos(cRad));
        ctx.lineTo(ix, iy);
        ctx.lineTo(ix + 108 * Math.sin(cRad), iy + 108 * Math.cos(cRad));
        ctx.stroke();
        ctx.setLineDash([]);

        // 入射光
        const iRad = (inc * Math.PI) / 180;
        const L = 104;
        api.drawArrow(ctx, ix - L * Math.sin(iRad), iy + L * Math.cos(iRad), ix, iy, '#b86e1f', 2.8);
        // 反射光（随入射角增大增强，全反射时 100%）
        const rAlpha = tir ? 1 : 0.25 + 0.65 * (inc / C);
        api.drawArrow(ctx, ix, iy, ix + L * Math.sin(iRad), iy + L * Math.cos(iRad), `rgba(156, 56, 80, ${rAlpha.toFixed(2)})`, tir ? 3 : 2);
        // 折射光
        let refrText = '全反射（无折射）';
        if (!tir) {
          const sinR = Math.min(1, n * Math.sin(iRad));
          const rRad = Math.asin(sinR);
          const rDeg = (rRad * 180) / Math.PI;
          refrText = `${rDeg.toFixed(1)}°`;
          api.drawArrow(ctx, ix, iy, ix + 98 * Math.sin(rRad), iy - 98 * Math.cos(rRad), api.tone, 2.6);
        } else {
          ctx.fillStyle = '#9c3850'; ctx.font = 'bold 12px "Microsoft YaHei",sans-serif';
          ctx.fillText('★ 100% 全反射', ix + 24, iy - 28);
        }
        ctx.fillStyle = '#b86e1f'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText(`i=${inc.toFixed(0)}°`, ix - 42, iy + 48);

        // 右侧水下点光源光斑缩略图
        ctx.fillStyle = '#f8f6f1'; ctx.strokeStyle = '#e2ddd3'; ctx.lineWidth = 1.2;
        api.drawRoundRect(ctx, 366, 20, 158, 224, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('水下点光源出射光斑', 387, 42);
        const sx = 445, sy = 196, surfY = 104;
        const hPx = sy - surfY;
        const spotHalf = Math.min(64, hPx * Math.tan(cRad));
        ctx.fillStyle = 'rgba(30, 100, 120, 0.14)'; ctx.fillRect(376, surfY, 138, 124);
        ctx.strokeStyle = '#1e6478'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(376, surfY); ctx.lineTo(514, surfY); ctx.stroke();
        // 亮斑锥
        ctx.fillStyle = 'rgba(217, 155, 67, 0.25)';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - spotHalf, surfY); ctx.lineTo(sx + spotHalf, surfY); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#b86e1f'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - spotHalf, surfY); ctx.moveTo(sx, sy); ctx.lineTo(sx + spotHalf, surfY); ctx.stroke();
        ctx.strokeStyle = '#b86e1f'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(sx - spotHalf, surfY); ctx.lineTo(sx + spotHalf, surfY); ctx.stroke();
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText(`r = h·tan C`, sx - 30, 88);
        ctx.fillText(`= ${Math.tan(cRad).toFixed(2)} h`, sx - 24, 218);

        api.setMetrics([
          { label: '折射率 n', value: n.toFixed(2), color: '#1e6478' },
          { label: '临界角 C', value: `${C.toFixed(1)}°`, color: '#9c3850' },
          { label: '入射角 i', value: `${inc.toFixed(0)}°`, color: '#b86e1f' },
          { label: '折射角 r', value: refrText, color: api.tone }
        ]);
        api.setVerify(tir, tir
          ? `✓ 已触发全反射！i(${inc}°) ≥ C(${C.toFixed(1)}°)，光线全部沿界面反射回介质中。`
          : `尚未全反射：继续把 i 增大到 ${C.toFixed(1)}° 以上即可让折射光消失。`);
      }

      const sn = api.addSlider(api.controls, '折射率 n', 1.2, 2.0, 0.01, n, '', v => { n = v; draw(); });
      const si = api.addSlider(api.controls, '入射角 i', 5, 78, 1, inc, '°', v => { inc = v; draw(); });
      api.addPreset(api.presets, '正常折射 i=30°', () => { n = 1.33; inc = 30; sn.setValue(1.33); si.setValue(30); draw(); }).classList.add('is-active');
      api.addPreset(api.presets, '临界角 i=C', () => { const c = Math.round((Math.asin(1 / n) * 180) / Math.PI); inc = c; si.setValue(c); draw(); });
      api.addPreset(api.presets, '全反射 i=62°', () => { inc = 62; si.setValue(62); draw(); });
      draw();
      return () => {};
    }
  });

  // (13) k07-02 带电粒子的圆周运动（升级版）
  CD.register('k07-02', {
    guide: {
      derivation: [
        '洛伦兹力始终垂直速度，充当向心力：|q|vB = mv²/r ⇒ r = mv/(|q|B)。',
        '周期 T = 2πr/v = 2πm/(|q|B)，速率 v 恰好约掉，因此周期与速度大小无关！',
        '实际运动时间由轨迹转过的圆心角 φ（弧度）决定：t = (φ/2π)T = mφ/(|q|B)。'
      ],
      watch: '先点「速率加倍」再点「磁场加倍」：速率加倍时半径翻倍但周期纹丝不动；磁场加倍时半径和周期一起减半！',
      pitfall: '计算时间时 φ 必须用弧度，且切忌把弦切角（偏转角的一半）错当成圆心角。'
    },
    verify: { prompt: '点击「速率加倍 (T不变!)」观察粒子转过半圆的总时间是否保持不变。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let v = 1.0, B = 1.0, s = 0, raf = 0, last = performance.now();
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 磁场区域
        ctx.fillStyle = api.tone + '12'; ctx.fillRect(168, 18, 344, 224);
        ctx.strokeStyle = api.tone + '66'; ctx.lineWidth = 1.4; ctx.strokeRect(168, 18, 344, 224);
        ctx.fillStyle = api.tone + '66'; ctx.font = '13px Georgia,serif';
        for (let gx = 192; gx < 502; gx += 40) {
          for (let gy = 40; gy < 236; gy += 40) ctx.fillText('×', gx, gy);
        }

        const ix = 168, iy = 212;
        const r = Math.max(28, Math.min(94, 54 * (v / B)));
        const ox = ix, oy = iy - r;
        const phi = (s * B) % Math.PI;

        // 圆心角扇形着色
        ctx.fillStyle = 'rgba(156, 56, 80, 0.12)';
        ctx.beginPath(); ctx.moveTo(ox, oy);
        ctx.arc(ox, oy, r, Math.PI / 2, Math.PI / 2 - phi, true);
        ctx.closePath(); ctx.fill();

        // 完整半圆轨迹与边界速度垂线
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(ox, oy, r, Math.PI / 2, -Math.PI / 2, true); ctx.stroke();
        ctx.strokeStyle = '#546270'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ix, iy); ctx.moveTo(ox, oy); ctx.lineTo(ix, iy - 2 * r); ctx.stroke();
        ctx.setLineDash([]);

        // 圆心与入射箭头
        ctx.fillStyle = '#132a3e'; ctx.beginPath(); ctx.arc(ox, oy, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 11.5px Georgia,serif'; ctx.fillText('O', ox - 16, oy + 4);
        api.drawArrow(ctx, 94, iy, ix - 4, iy, '#1b6b63', 2.4);
        api.drawArrow(ctx, ix - 4, iy - 2 * r, 94, iy - 2 * r, '#1b6b63', 2.2);
        ctx.fillStyle = '#1b6b63'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(`+q, v=${v.toFixed(1)}v₀`, 92, iy + 18);
        ctx.fillText('垂直射出', 100, iy - 2 * r - 8);

        // 动画粒子与半径连线
        const px = ox + r * Math.cos(Math.PI / 2 - phi);
        const py = oy + r * Math.sin(Math.PI / 2 - phi);
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#9c3850aa';
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();

        const rRel = v / B, TRel = 1 / B;
        ctx.fillStyle = '#132a3e'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(`r = ${rRel.toFixed(2)} r₀`, ox + r + 14, oy + 4);
        ctx.fillText(`当前圆心角 φ = ${((phi * 180) / Math.PI).toFixed(0)}°`, 360, 40);

        api.setMetrics([
          { label: '半径 r/r₀', value: rRel.toFixed(2), color: '#9c3850' },
          { label: '周期 T/T₀', value: TRel.toFixed(2), color: api.tone },
          { label: '半圆时间 t', value: `${(TRel * 0.5).toFixed(2)} T₀`, color: '#1b6b63' },
          { label: '圆心角 φ', value: `${((phi * 180) / Math.PI).toFixed(0)}°`, color: '#b86e1f' }
        ]);
        const fastSameT = v > 1.3 && Math.abs(B - 1) < 0.08;
        api.setVerify(fastSameT, fastSameT
          ? `✓ 速率增至 ${v.toFixed(1)}v₀，轨迹半径 r 明显变大，但半圆时间仍为 ${(TRel * 0.5).toFixed(2)} T₀（与 v 无关）！`
          : '分别点击「速率加倍」和「磁场加倍」，对比谁改变半径、谁改变周期。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) s += dt * 1.15;
        draw();
        raf = requestAnimationFrame(tick);
      }
      const sv = api.addSlider(api.controls, '速率 v/v₀', 0.5, 1.7, 0.05, v, '', val => { v = val; });
      const sB = api.addSlider(api.controls, '磁场 B/B₀', 0.6, 2.0, 0.05, B, '', val => { B = val; });
      const setVB = (nv, nB) => { v = nv; B = nB; sv.setValue(nv); sB.setValue(nB); s = 0; playCtrl.setPlaying(true); };
      api.addPreset(api.presets, '标准参数', () => setVB(1.0, 1.0)).classList.add('is-active');
      api.addPreset(api.presets, '速率加倍 (T不变!)', () => setVB(1.7, 1.0));
      api.addPreset(api.presets, '磁场加倍', () => setVB(1.0, 2.0));
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (14) k07-03 圆形磁场的径向进出规律（新增）
  CD.register('k07-03', {
    guide: {
      derivation: [
        '入射点 A 速度沿磁场半径 O_B A 方向，轨迹圆心 O_T 必在过 A 的垂线上，故 ∠O_B A O_T = 90°。',
        '两圆（磁场圆 O_B 与轨迹圆 O_T）关于连心线 O_B O_T 对称，因此出射点 B 必有 ∠O_B B O_T = 90°。',
        '即「沿半径射入，必沿半径射出」，且偏向角 φ = 2∠A O_T O_B，满足 tan(φ/2) = R/r。'
      ],
      watch: '拖动半径比 r/R，观察 A、B 两个直角标记始终贴在圆弧上，两圆心连线始终精准平分偏转角 φ！',
      pitfall: '仅当粒子「对准磁场圆心射入」时才沿半径射出；若偏移圆心，则需用一般几何法连圆心求弦长。'
    },
    verify: { prompt: '依次点三个预设，核对 tan(φ/2) = R/r 对应的 60°、90°、120° 偏转角。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let ratio = 1.0; // r / R

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const R = 84;
        const bx = 250, by = 136;
        const halfPhi = Math.atan(1 / ratio); // rad
        const phi = 2 * halfPhi;
        const r = R * ratio;

        // 磁场圆 O_B
        ctx.fillStyle = api.tone + '14'; ctx.beginPath(); ctx.arc(bx, by, R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = api.tone + '55'; ctx.font = '13px Georgia,serif';
        [[-36,-20],[0,-40],[38,-18],[-24,32],[28,28],[0,6]].forEach(([dx,dy]) => ctx.fillText('×', bx+dx-4, by+dy+4));

        // 入射点 A 在正左端 (-R, 0) 向右径向射入
        const Ax = bx - R, Ay = by;
        const Tx = Ax, Ty = Ay - r; // 轨迹圆心 O_T 在 A 正上方
        // 出射点 B：从 O_B 转过角 π - phi
        const beta = Math.PI - phi;
        const Bx = bx + R * Math.cos(beta), By = by - R * Math.sin(beta);

        // 轨迹圆弧（从 A 到 B，沿 O_T 逆时针：角 π/2 到 π/2 - phi）
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(Tx, Ty, r, Math.PI / 2, Math.PI / 2 - phi, true); ctx.stroke();

        // 入射/出射速度射线（沿半径）
        api.drawArrow(ctx, Ax - 68, Ay, Ax - 3, Ay, '#1b6b63', 2.4);
        const outDirX = Math.cos(beta), outDirY = -Math.sin(beta);
        api.drawArrow(ctx, Bx, By, Bx + outDirX * 64, By + outDirY * 64, '#1b6b63', 2.4);

        // 两圆半径与连心线
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#546270'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(Ax, Ay);
        ctx.moveTo(bx, by); ctx.lineTo(Bx, By);
        ctx.moveTo(Tx, Ty); ctx.lineTo(Ax, Ay);
        ctx.moveTo(Tx, Ty); ctx.lineTo(Bx, By);
        ctx.stroke();
        ctx.strokeStyle = '#b86e1f'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(Tx, Ty); ctx.stroke();
        ctx.setLineDash([]);

        // 两个直角符号
        api.drawRightAngle(ctx, Ax, Ay, bx - Ax, by - Ay, Tx - Ax, Ty - Ay, 9, '#b86e1f');
        api.drawRightAngle(ctx, Bx, By, bx - Bx, by - By, Tx - Bx, Ty - By, 9, '#b86e1f');

        // 标注圆心与点
        ctx.fillStyle = '#132a3e';
        ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.arc(Ax, Ay, 4, 0, Math.PI * 2); ctx.arc(Bx, By, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(Tx, Ty, 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#132a3e'; ctx.fillText('O_B', bx + 6, by + 16);
        ctx.fillText('A', Ax - 14, Ay + 18); ctx.fillText('B', Bx + 8, By - 4);
        ctx.fillStyle = '#9c3850';
        ctx.fillText('O_T (轨迹圆心)', Tx + 8, Math.max(20, Ty + 4));

        const phiDeg = (phi * 180) / Math.PI;
        api.setMetrics([
          { label: '半径比 r/R', value: ratio.toFixed(2), color: '#9c3850' },
          { label: '偏向角 φ', value: `${phiDeg.toFixed(1)}°`, color: '#1b6b63' },
          { label: 'tan(φ/2)', value: `${(1 / ratio).toFixed(2)} (=R/r)`, color: '#b86e1f' },
          { label: '运动时间', value: `${(phi / (2 * Math.PI)).toFixed(2)} T`, color: api.tone }
        ]);
        const niceAngle = Math.abs(phiDeg - 90) < 2 || Math.abs(phiDeg - 60) < 2 || Math.abs(phiDeg - 120) < 2;
        api.setVerify(niceAngle, niceAngle
          ? `✓ 命中经典角度！r/R = ${ratio.toFixed(2)} ⇒ tan(φ/2) = ${(1 / ratio).toFixed(2)} ⇒ 偏转角 φ = ${phiDeg.toFixed(0)}°。`
          : 'A、B 两处均呈现 90° 直角，说明轨迹圆与磁场圆严格正交，必沿半径方向射出。');
      }

      const sr = api.addSlider(api.controls, '半径比 r/R', 0.4, 2.5, 0.02, ratio, '', v => { ratio = v; draw(); });
      api.addPreset(api.presets, 'r=R (90°)', () => { ratio = 1.0; sr.setValue(1.0); draw(); }).classList.add('is-active');
      api.addPreset(api.presets, 'r=√3R (60°)', () => { ratio = 1.73; sr.setValue(1.73); draw(); });
      api.addPreset(api.presets, 'r=R/√3 (120°)', () => { ratio = 0.58; sr.setValue(0.58); draw(); });
      draw();
      return () => {};
    }
  });

  // (15) k08-06 单棒模型的收尾速度（新增）
  CD.register('k08-06', {
    guide: {
      derivation: [
        '导体棒切割磁感线产生感应电动势 E = BLv，电流 I = BLv / (R+r)。',
        '安培力阻碍运动：F_安 = BIL = B²L²v / (R+r)，牛顿第二定律 F - F_安 = ma。',
        '随着 v 增大，F_安 增大、a 减小；当 F_安 = F 时 a = 0，达到收尾速度 v_m = F(R+r)/(B²L²)。'
      ],
      watch: '先看上半导轨上的「拉力 F（橙）」与「安培力 F_安（红）」箭头如何逐渐趋近等长，再看下方 v–t 曲线渐近贴合虚线 v_m！',
      pitfall: '收尾过程是「加速度减小的变加速运动」，不能用匀加速公式计算位移或时间，应用动量定理或能量守恒。'
    },
    verify: { prompt: '点击「增大磁场 B」与「增大电阻 R」，对比收尾速度 v_m 的变化方向。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let F = 2.0, B = 1.0, Rtot = 2.0; // 归一化 L=1, m=1
      let t = 0, raf = 0, last = performance.now();
      const tMax = 7.0;
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const k = (B * B) / Rtot; // 阻尼系数 a = (F - k v)/m
        const vm = F / k;
        const vCur = vm * (1 - Math.exp(-k * t));
        const Famp = k * vCur;

        // 上半导轨模型
        ctx.fillStyle = api.tone + '10'; ctx.fillRect(62, 22, 434, 62);
        ctx.strokeStyle = '#2c4154'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(62, 24); ctx.lineTo(496, 24); ctx.moveTo(62, 82); ctx.lineTo(496, 82); ctx.moveTo(62, 24); ctx.lineTo(62, 82); ctx.stroke();
        // 电阻盒
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2c4154'; ctx.lineWidth = 1.6;
        ctx.fillRect(50, 40, 24, 26); ctx.strokeRect(50, 40, 24, 26);
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11px Georgia,serif'; ctx.fillText('R', 58, 57);
        // 磁场符号
        ctx.fillStyle = api.tone + '55'; ctx.font = '12px Georgia,serif';
        for (let gx = 100; gx < 480; gx += 46) { ctx.fillText('×', gx, 43); ctx.fillText('×', gx, 71); }

        // 运动金属棒
        const xFrac = Math.min(1, t / tMax);
        const barX = 128 + xFrac * 265;
        ctx.fillStyle = '#132a3e'; ctx.fillRect(barX - 4, 18, 8, 70);
        // 恒定拉力 F 与增长的安培力 F_安
        const fScale = 22;
        api.drawArrow(ctx, barX + 4, 53, barX + 4 + F * fScale, 53, '#b86e1f', 2.6);
        ctx.fillStyle = '#b86e1f'; ctx.font = 'bold 11px "Microsoft YaHei",sans-serif'; ctx.fillText(`F`, barX + 8 + F * fScale, 57);
        if (Famp > 0.08) {
          api.drawArrow(ctx, barX - 4, 53, barX - 4 - Famp * fScale, 53, '#9c3850', 2.6);
          ctx.fillStyle = '#9c3850'; ctx.fillText('F安', Math.max(76, barX - 28 - Famp * fScale), 57);
        }

        // 下半 v-t 渐近曲线
        const ox = 54, oy = 228, pw = 436, ph = 112;
        const vScaleMax = Math.max(vm * 1.18, 6);
        const sx = tt => ox + (tt / tMax) * pw;
        const sy = vv => oy - (vv / vScaleMax) * ph;
        api.drawArrow(ctx, ox, oy, ox + pw + 20, oy, '#2c4154', 1.4);
        api.drawArrow(ctx, ox, oy, ox, oy - ph - 14, '#2c4154', 1.4);
        ctx.fillStyle = '#2c4154'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('t (s)', ox + pw + 22, oy + 4); ctx.fillText('v', ox - 14, oy - ph - 8);

        // 收尾水平虚线
        ctx.setLineDash([4, 3]); ctx.strokeStyle = '#9c385088'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ox, sy(vm)); ctx.lineTo(ox + pw, sy(vm)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#9c3850'; ctx.fillText(`v_m = ${vm.toFixed(2)} m/s`, ox + pw - 96, sy(vm) - 6);

        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const tt = (tMax * i) / 80;
          const vv = vm * (1 - Math.exp(-k * tt));
          if (i === 0) ctx.moveTo(sx(tt), sy(vv)); else ctx.lineTo(sx(tt), sy(vv));
        }
        ctx.stroke();
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(sx(t), sy(vCur), 5, 0, Math.PI * 2); ctx.fill();

        const ratioV = vCur / vm;
        api.setMetrics([
          { label: '当前速度 v', value: `${vCur.toFixed(2)} m/s`, color: api.tone },
          { label: '收尾速度 v_m', value: `${vm.toFixed(2)} m/s`, color: '#9c3850' },
          { label: '安培力 F_安', value: `${Famp.toFixed(2)} N`, color: '#b86e1f' },
          { label: '当前加速度', value: `${Math.max(0, F - Famp).toFixed(2)} m/s²`, color: '#145a46' }
        ]);
        api.setVerify(ratioV > 0.92, ratioV > 0.92
          ? `✓ 已逼近匀速收尾态（达到 v_m 的 ${(ratioV * 100).toFixed(0)}%），安培力 F_安 ≈ 拉力 F，加速度趋零！`
          : `正在变加速启动：v 增大 → F_安 增大 → 加速度减小（当前 a=${(F - Famp).toFixed(2)} m/s²）。`);
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (playCtrl.isPlaying()) { t += dt; if (t > tMax) t = 0; }
        draw();
        raf = requestAnimationFrame(tick);
      }
      const sF = api.addSlider(api.controls, '恒力 F', 1, 4, 0.2, F, ' N', v => { F = v; });
      const sB = api.addSlider(api.controls, '磁场 B', 0.6, 2.0, 0.1, B, ' T', v => { B = v; });
      const sR = api.addSlider(api.controls, '总电阻 R+r', 1, 5, 0.2, Rtot, ' Ω', v => { Rtot = v; });
      const setP = (nf, nb, nr) => { F = nf; B = nb; Rtot = nr; sF.setValue(nf); sB.setValue(nb); sR.setValue(nr); t = 0; playCtrl.setPlaying(true); };
      api.addPreset(api.presets, '增大磁场 B', () => setP(2.0, 1.6, 2.0));
      api.addPreset(api.presets, '增大电阻 R', () => setP(2.0, 1.0, 4.0));
      api.addPreset(api.presets, '重播启动', () => setP(2.0, 1.0, 2.0)).classList.add('is-active');
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (16) k09-09 LC 电磁振荡（新增）
  CD.register('k09-09', {
    guide: {
      derivation: [
        '理想 LC 回路中无电阻耗散，振荡周期 T = 2π√(LC)，固有频率 f = 1/(2π√(LC))。',
        '若 t=0 时电荷量最大 q(t) = Q_m cos(ωt)，则电流 i(t) = -Q_m ω sin(ωt)，二者相位相差 T/4（90°）。',
        '能量守恒：E_电 + E_磁 = ½Q_m²/C·(cos²ωt + sin²ωt) = 恒定，相邻两次电场能最大相隔 T/2。'
      ],
      watch: '看底部能量槽与电路同步动画：电荷 q 归零（放电完毕）的一瞬，线圈磁感线最浓、电流与磁场能同时达到 100%！',
      pitfall: 'q 和 i 不是同步达到最大值，而是相差 T/4；电场能（或磁场能）变化的周期是振荡周期的一半 T/2。'
    },
    verify: { prompt: '依次点击「t=0 电场能最大」「t=T/4 电流最大」「t=T/2 反向充电」，观察能量转化。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let Lval = 1.0, Cval = 1.0, phase = 0, raf = 0, last = performance.now();
      const playCtrl = api.addPlayToggle(api.controls, () => {}, true);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const qNorm = Math.cos(phase);      // -1..1
        const iNorm = -Math.sin(phase);     // -1..1
        const eElec = qNorm * qNorm;        // 0..1
        const eMag = iNorm * iNorm;         // 0..1

        // 左侧 LC 回路
        ctx.strokeStyle = '#2c4154'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(46, 54); ctx.lineTo(176, 54); ctx.lineTo(176, 178); ctx.lineTo(46, 178); ctx.lineTo(46, 54); ctx.stroke();
        // 电容器（左侧）
        ctx.fillStyle = '#faf9f6'; ctx.fillRect(36, 104, 20, 24);
        ctx.strokeStyle = '#132a3e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(28, 104); ctx.lineTo(64, 104); ctx.moveTo(28, 128); ctx.lineTo(64, 128); ctx.stroke();
        // 极板电荷显示
        const qMag = Math.abs(qNorm);
        ctx.font = 'bold 13px Arial,sans-serif';
        if (qMag > 0.12) {
          ctx.fillStyle = qNorm > 0 ? '#9c3850' : api.tone;
          ctx.fillText(qNorm > 0 ? '+'.repeat(Math.ceil(qMag * 3)) : '−'.repeat(Math.ceil(qMag * 3)), 32, 96);
          ctx.fillStyle = qNorm > 0 ? api.tone : '#9c3850';
          ctx.fillText(qNorm > 0 ? '−'.repeat(Math.ceil(qMag * 3)) : '+'.repeat(Math.ceil(qMag * 3)), 32, 146);
        }
        // 电感线圈（右侧）
        ctx.fillStyle = '#faf9f6'; ctx.fillRect(166, 82, 20, 68);
        ctx.strokeStyle = '#b86e1f'; ctx.lineWidth = 2.4;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath(); ctx.arc(176, 92 + k * 16, 10, -Math.PI / 2, Math.PI / 2, false); ctx.stroke();
        }
        // 线圈磁场线强度
        if (eMag > 0.08) {
          ctx.strokeStyle = `rgba(30, 100, 120, ${(eMag * 0.85).toFixed(2)})`; ctx.lineWidth = 1.6;
          for (let dx = -5; dx <= 5; dx += 5) {
            ctx.beginPath(); ctx.moveTo(176 + dx, 80); ctx.lineTo(176 + dx, 152); ctx.stroke();
          }
        }
        // 电流箭头
        if (Math.abs(iNorm) > 0.12) {
          const dir = iNorm > 0 ? 1 : -1;
          api.drawArrow(ctx, 111 - dir * 24, 54, 111 + dir * 24, 54, '#1b6b63', 2.8);
          ctx.fillStyle = '#1b6b63'; ctx.font = 'bold 11px "Microsoft YaHei",sans-serif'; ctx.fillText('i', 108, 44);
        }

        // 右侧 q-t / i-t 双波形
        const ox = 232, oy = 116, pw = 282, ph = 64;
        api.drawArrow(ctx, ox, oy, ox + pw + 12, oy, '#2c4154', 1.2);
        ctx.fillStyle = '#2c4154'; ctx.font = '11px "Microsoft YaHei",sans-serif'; ctx.fillText('t', ox + pw + 15, oy + 4);
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = 0; x <= pw; x += 2) {
          const th = (x / pw) * Math.PI * 2;
          const y = oy - ph * Math.cos(th);
          if (x === 0) ctx.moveTo(ox + x, y); else ctx.lineTo(ox + x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = '#1b6b63'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
        ctx.beginPath();
        for (let x = 0; x <= pw; x += 2) {
          const th = (x / pw) * Math.PI * 2;
          const y = oy - ph * (-Math.sin(th));
          if (x === 0) ctx.moveTo(ox + x, y); else ctx.lineTo(ox + x, y);
        }
        ctx.stroke(); ctx.setLineDash([]);
        // 相位游标
        const modP = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const cx = ox + (modP / (Math.PI * 2)) * pw;
        ctx.strokeStyle = '#132a3e88'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx, oy - ph - 8); ctx.lineTo(cx, oy + ph + 8); ctx.stroke();
        ctx.fillStyle = '#9c3850'; ctx.fillText('q(t) 实线', ox + 4, 34);
        ctx.fillStyle = '#1b6b63'; ctx.fillText('i(t) 虚线', ox + 78, 34);

        // 底部实时能量槽
        const ey = 210, ew = 472;
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText(`能量守恒分配：电场能 ${(eElec * 100).toFixed(0)}%（红） + 磁场能 ${(eMag * 100).toFixed(0)}%（绿） = 100%`, 36, ey - 8);
        ctx.fillStyle = '#f0ece4'; api.drawRoundRect(ctx, 36, ey, ew, 22, 6); ctx.fill();
        if (eElec > 0.01) {
          ctx.fillStyle = '#9c3850'; api.drawRoundRect(ctx, 36, ey, ew * eElec, 22, 6); ctx.fill();
        }
        if (eMag > 0.01) {
          ctx.fillStyle = '#1b6b63'; api.drawRoundRect(ctx, 36 + ew * eElec, ey, ew * eMag, 22, 6); ctx.fill();
        }

        const Trel = Math.sqrt(Lval * Cval);
        api.setMetrics([
          { label: '周期 T/T₀', value: Trel.toFixed(2), color: api.tone },
          { label: '电场能占比', value: `${(eElec * 100).toFixed(0)}%`, color: '#9c3850' },
          { label: '磁场能占比', value: `${(eMag * 100).toFixed(0)}%`, color: '#1b6b63' },
          { label: '相位', value: `${((modP / (Math.PI * 2)) * 100).toFixed(0)}% T`, color: '#b86e1f' }
        ]);
        const nearE = eElec > 0.96, nearM = eMag > 0.96;
        if (nearE) api.setVerify(true, '✓ 电场能达到峰值（100%），此刻电容电荷最大、回路电流瞬时为零！');
        else if (nearM) api.setVerify(true, '✓ 磁场能达到峰值（100%），此刻电容放电完毕、电流与磁感应强度最大！');
        else api.setVerify(false, '观察能量条在红绿之间此消彼长，或直接点击上方 3 个相位预设。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const omega = 1.65 / Math.sqrt(Lval * Cval);
        if (playCtrl.isPlaying()) phase += omega * dt;
        draw();
        raf = requestAnimationFrame(tick);
      }
      api.addSlider(api.controls, '电感 L/L₀', 0.5, 2.5, 0.1, Lval, '', v => { Lval = v; });
      api.addSlider(api.controls, '电容 C/C₀', 0.5, 2.5, 0.1, Cval, '', v => { Cval = v; });
      api.addPreset(api.presets, 't=0 电场能最大', () => { playCtrl.setPlaying(false); phase = 0; draw(); });
      api.addPreset(api.presets, 't=T/4 电流最大', () => { playCtrl.setPlaying(false); phase = Math.PI / 2; draw(); });
      api.addPreset(api.presets, 't=T/2 反向充电', () => { playCtrl.setPlaying(false); phase = Math.PI; draw(); });
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });
  // (17) k10-03 分子力与分子势能联动图（新增）
  CD.register('k10-03', {
    guide: {
      derivation: [
        '采用 Lennard-Jones 模型：E_p(r) = ε[(r₀/r)¹² - 2(r₀/r)⁶]，平衡间距 r = r₀ 时势能取最小值 -ε。',
        '由 F = -dE_p/dr 得分子合力：r < r₀ 时 F > 0（斥力占优）；r = r₀ 时 F = 0；r > r₀ 时 F < 0（引力占优）。',
        '从 r₀ 向左压缩或向右拉远，都要克服分子力做功，因此分子势能都增大。'
      ],
      watch: '拖动 r/r₀ 扫过竖直联动游标：上曲线 F 穿过横轴零点的一瞬，下曲线 E_p 恰好抵达最低谷！',
      pitfall: '平衡位置 r = r₀ 处势能「最小」但数值通常为负（未必为零）；且斥力随 r 减小比引力增长得更快。'
    },
    verify: { prompt: '把分子间距 r 拖至 r₀（1.00），验证合力为零且分子势能恰好最低。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 275);
      let rr = 1.15; // r / r0 in [0.85, 2.2]

      function epOf(x) { const u = 1 / x; return Math.pow(u, 12) - 2 * Math.pow(u, 6); }
      function fOf(x) { const u = 1 / x; return 12 * (Math.pow(u, 13) - Math.pow(u, 7)); }

      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 顶部两颗分子小球 + 引/斥力箭头
        const m1x = 205, m2x = m1x + rr * 78, my = 26;
        const Fcur = fOf(rr);
        const fShow = Math.max(-2.5, Math.min(3.5, Fcur));
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(m1x, my, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(m2x, my, 9, 0, Math.PI * 2); ctx.fill();
        if (Math.abs(fShow) > 0.08) {
          const dir = fShow > 0 ? 1 : -1; // >0 斥力向外，<0 引力向内
          const al = Math.min(34, 8 + Math.abs(fShow) * 10);
          api.drawArrow(ctx, m1x, my, m1x - dir * al, my, fShow > 0 ? '#9c3850' : '#1b6b63', 2.4);
          api.drawArrow(ctx, m2x, my, m2x + dir * al, my, fShow > 0 ? '#9c3850' : '#1b6b63', 2.4);
        }
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText(Math.abs(rr - 1) < 0.025 ? '平衡位置 F=0' : Fcur > 0 ? '表现为斥力（互相推开）' : '表现为引力（互相吸引）', 24, 30);

        const ox = 56, pw = 450;
        const rMin = 0.85, rMax = 2.2;
        const xOf = x => ox + ((x - rMin) / (rMax - rMin)) * pw;

        // 上图：F-r
        const fZero = 110;
        const yF = f => fZero - Math.max(-2.2, Math.min(3.6, f)) * 20;
        api.drawArrow(ctx, ox, fZero, ox + pw + 16, fZero, '#2c4154', 1.3);
        api.drawArrow(ctx, ox, 152, ox, 52, '#2c4154', 1.3);
        ctx.fillStyle = '#2c4154'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('F (斥+ / 引−)', ox - 42, 60); ctx.fillText('r', ox + pw + 19, fZero + 4);
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 110; i++) {
          const x = rMin + ((rMax - rMin) * i) / 110;
          const y = yF(fOf(x));
          if (i === 0) ctx.moveTo(xOf(x), y); else ctx.lineTo(xOf(x), y);
        }
        ctx.stroke();

        // 下图：Ep-r
        const eZero = 194;
        const yE = e => eZero - Math.max(-1.2, Math.min(1.6, e)) * 52;
        api.drawArrow(ctx, ox, eZero, ox + pw + 16, eZero, '#2c4154', 1.3);
        api.drawArrow(ctx, ox, 258, ox, 166, '#2c4154', 1.3);
        ctx.fillStyle = '#2c4154'; ctx.fillText('E_p / ε', ox - 42, 174); ctx.fillText('r', ox + pw + 19, eZero + 4);
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 110; i++) {
          const x = rMin + ((rMax - rMin) * i) / 110;
          const y = yE(epOf(x));
          if (i === 0) ctx.moveTo(xOf(x), y); else ctx.lineTo(xOf(x), y);
        }
        ctx.stroke();

        // r0 参考虚线
        ctx.setLineDash([3, 3]); ctx.strokeStyle = '#73808c'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(xOf(1), 54); ctx.lineTo(xOf(1), 258); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#546270'; ctx.fillText('r₀', xOf(1) - 5, 269);

        // 联动游标
        const cx = xOf(rr);
        const epCur = epOf(rr);
        ctx.strokeStyle = '#b86e1f88'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, 54); ctx.lineTo(cx, 258); ctx.stroke();
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(cx, yF(Fcur), 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(cx, yE(epCur), 5, 0, Math.PI * 2); ctx.fill();

        const isEq = Math.abs(rr - 1) <= 0.025;
        api.setMetrics([
          { label: '分子间距', value: `${rr.toFixed(2)} r₀`, color: '#b86e1f' },
          { label: '分子合力 F', value: isEq ? '0.00（平衡）' : `${Fcur > 0 ? '+' : ''}${Fcur.toFixed(2)}`, color: '#9c3850' },
          { label: '分子势能 E_p', value: `${epCur.toFixed(2)} ε`, color: api.tone },
          { label: '主导性质', value: isEq ? '势能最低' : Fcur > 0 ? '斥力' : '引力', color: '#1b6b63' }
        ]);
        api.setVerify(isEq, isEq
          ? '✓ 命中平衡位置 r = r₀！此时分子合力 F = 0（引斥力相等），分子势能达到最小值 -1.00 ε！'
          : `当前处于${Fcur > 0 ? '斥力区（靠近需克服斥力做功，势能升高）' : '引力区（远离需克服引力做功，势能升高）'}。`);
      }

      const sr = api.addSlider(api.controls, '分子间距 r/r₀', 0.85, 2.2, 0.01, rr, '', v => { rr = v; draw(); });
      api.addPreset(api.presets, '斥力区 r=0.90r₀', () => { rr = 0.90; sr.setValue(0.90); draw(); });
      api.addPreset(api.presets, '平衡最低点 r=r₀', () => { rr = 1.00; sr.setValue(1.00); draw(); });
      api.addPreset(api.presets, '引力区 r=1.40r₀', () => { rr = 1.40; sr.setValue(1.40); draw(); }).classList.add('is-active');
      draw();
      return () => {};
    }
  });

  // (18) k11-07 光电效应 Uc-ν 与 I-U 双图联动（新增）
  CD.register('k11-07', {
    guide: {
      derivation: [
        '爱因斯坦光电效应方程：eU_c = hν - W₀ ⇒ U_c = (h/e)ν - W₀/e。',
        'U_c–ν 图是一条斜率恒等于 h/e 的直线；换用不同金属时直线「平行平移」，横截距即截止频率 ν_c = W₀/h。',
        'I–U 图中，光强仅改变饱和光电流平台高度；只要频率 ν 与金属不变，反向遏止电压 -U_c 绝对不变！'
      ],
      watch: '先点「同频增光强」，盯住右图红色横截距 -U_c 纹丝不动；再点「换大逸出功金属」，看左图直线向右平行平移！',
      pitfall: '光强增大不能提高单个光电子的最大初动能，也无法让低于截止频率的入射光产生光电效应。'
    },
    verify: { prompt: '依次体验「低于截止频率」「同频增光强」「换大逸出功金属」，区分频率与光强的作用。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 260);
      const metals = {
        cs: { name: '铯 Cs', W: 2.14, color: '#1b6b63' },
        na: { name: '钠 Na', W: 2.28, color: '#1e4d6b' },
        zn: { name: '锌 Zn', W: 4.30, color: '#9c3850' }
      };
      let metalKey = 'na', ePhoton = 3.8, intensity = 1.9; // E=hν in eV

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const m = metals[metalKey];
        const Uc = Math.max(0, ePhoton - m.W);
        const emit = ePhoton >= m.W - 0.005;

        // 左图：Uc - hν (斜率恒定为 1 V/eV)
        const lx = 44, ly = 212, lw = 204, lh = 166;
        const eMax = 6.0, uMax = 4.2;
        const xL = e => lx + (e / eMax) * lw;
        const yL = u => ly - (u / uMax) * lh;
        api.drawArrow(ctx, lx, ly, lx + lw + 14, ly, '#2c4154', 1.3);
        api.drawArrow(ctx, lx, ly, lx, ly - lh - 14, '#2c4154', 1.3);
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('U_c – hν（斜率恒定 h/e）', lx + 34, 24);
        ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#2c4154'; ctx.fillText('hν(eV)', lx + lw - 10, ly + 18); ctx.fillText('U_c(V)', lx - 36, ly - lh - 6);

        // 画所有金属浅灰参考线，高亮当前金属
        Object.entries(metals).forEach(([k, info]) => {
          ctx.strokeStyle = k === metalKey ? info.color : '#cbd5df';
          ctx.lineWidth = k === metalKey ? 2.6 : 1.3;
          ctx.beginPath(); ctx.moveTo(xL(info.W), yL(0)); ctx.lineTo(xL(eMax), yL(eMax - info.W)); ctx.stroke();
        });
        ctx.fillStyle = m.color; ctx.beginPath(); ctx.arc(xL(m.W), yL(0), 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(`W₀=${m.W}`, Math.min(lx + lw - 42, xL(m.W) - 18), ly + 31);
        // 当前光子点
        ctx.setLineDash([3, 3]); ctx.strokeStyle = '#b86e1f88';
        ctx.beginPath(); ctx.moveTo(xL(ePhoton), ly); ctx.lineTo(xL(ePhoton), yL(Uc)); ctx.lineTo(lx, yL(Uc)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#b86e1f'; ctx.beginPath(); ctx.arc(xL(ePhoton), yL(Uc), 5, 0, Math.PI * 2); ctx.fill();

        // 右图：I - U
        const rx = 310, ry = 212, rw = 210, rh = 166;
        const uMin = -4.2, uPos = 3.0;
        const xR = u => rx + ((u - uMin) / (uPos - uMin)) * rw;
        const yR = i => ry - (i / 2.2) * rh;
        const uZero = xR(0);
        api.drawArrow(ctx, rx, ry, rx + rw + 12, ry, '#2c4154', 1.3);
        api.drawArrow(ctx, uZero, ry, uZero, ry - rh - 14, '#2c4154', 1.3);
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('I – U 伏安特性曲线', rx + 50, 24);
        ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = '#2c4154'; ctx.fillText('U(V)', rx + rw - 10, ry + 18); ctx.fillText('I', uZero + 5, ry - rh - 6);

        if (emit && Uc > 0.01) {
          ctx.strokeStyle = '#b86e1f'; ctx.lineWidth = 2.6;
          ctx.beginPath();
          let started = false;
          for (let u = -Uc; u <= uPos; u += 0.06) {
            const frac = 1 - Math.exp(-(u + Uc) * 1.45);
            const cur = intensity * frac;
            if (!started) { ctx.moveTo(xR(u), yR(cur)); started = true; }
            else ctx.lineTo(xR(u), yR(cur));
          }
          ctx.stroke();
          ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(xR(-Uc), ry, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(`-U_c=-${Uc.toFixed(2)}`, Math.max(rx - 4, xR(-Uc) - 28), ry + 18);
          ctx.fillStyle = '#b86e1f'; ctx.fillText(`饱和 ${intensity.toFixed(1)}I₀`, xR(uPos) - 54, yR(intensity) - 7);
        } else {
          ctx.fillStyle = '#9b2638'; ctx.font = 'bold 12px "Microsoft YaHei",sans-serif';
          ctx.fillText('hν < W₀，无光电子逸出', rx + 32, 128);
        }

        api.setMetrics([
          { label: '金属 / W₀', value: `${m.name} (${m.W} eV)`, color: m.color },
          { label: '光子能量 hν', value: `${ePhoton.toFixed(2)} eV`, color: '#b86e1f' },
          { label: '遏止电压 U_c', value: emit ? `${Uc.toFixed(2)} V` : '0（截止）', color: '#9c3850' },
          { label: '饱和光电流', value: emit ? `${intensity.toFixed(1)} I₀` : '0', color: api.tone }
        ]);
        if (!emit) api.setVerify(true, `⚠ 当前 hν(${ePhoton.toFixed(2)} eV) < W₀(${m.W} eV)，即使把光强拉满也无法产生光电效应！`);
        else if (intensity >= 1.6) api.setVerify(true, `✓ 光强增至 ${intensity.toFixed(1)} I₀：饱和光电流显著升高，但横截距 -U_c = -${Uc.toFixed(2)} V 纹丝不动！`);
        else api.setVerify(false, '调节光强与频率，或切换不同金属观察左图如何平行平移。');
      }

      const se = api.addSlider(api.controls, '光子能量 hν', 1.5, 5.8, 0.05, ePhoton, ' eV', v => { ePhoton = v; draw(); });
      const si = api.addSlider(api.controls, '光强 I/I₀', 0.4, 2.0, 0.1, intensity, '', v => { intensity = v; draw(); });
      api.addBtn(api.controls, '换金属：钠→锌→铯', () => {
        metalKey = metalKey === 'na' ? 'zn' : metalKey === 'zn' ? 'cs' : 'na';
        draw();
      });
      api.addPreset(api.presets, '低于截止频率', () => { metalKey = 'zn'; ePhoton = 3.5; se.setValue(3.5); intensity = 1.8; si.setValue(1.8); draw(); });
      api.addPreset(api.presets, '同频增光强 (U_c不变!)', () => { metalKey = 'na'; ePhoton = 3.8; se.setValue(3.8); intensity = 1.9; si.setValue(1.9); draw(); }).classList.add('is-active');
      api.addPreset(api.presets, '换大逸出功金属', () => { metalKey = 'zn'; ePhoton = 5.2; se.setValue(5.2); intensity = 1.0; si.setValue(1.0); draw(); });
      draw();
      return () => {};
    }
  });

  // (19) k12-02 氢原子能级图与光跃迁（新增）
  CD.register('k12-02', {
    guide: {
      derivation: [
        '氢原子定态能级 E_n = -13.6 / n² eV，轨道半径 r_n = n² r₁（n 越大能级间隔越密、离核越远）。',
        '高能级跃迁至低能级辐射光子：hν = E_i - E_f = 1240 eV·nm / λ₀；反向跃迁需恰好吸收等能量光子。',
        '单个原子从第 n 能级退激最多发 n-1 个光子；大量原子最多辐射 C_n² = n(n-1)/2 种谱线。'
      ],
      watch: '依次点「3→2」「4→2」「2→1」，同步看左侧圆轨道半径缩放与右侧波浪光子箭头的真实波段颜色！',
      pitfall: '基态氢原子不能吸收 11.0 eV 的单个光子（无对应能级差），但可吸收 ≥13.6 eV 的光子发生电离。'
    },
    verify: { prompt: '选择不同跃迁预设，核对 ΔE 与真空波长 λ₀ ≈ 1240 / ΔE (nm)。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      const levels = [0, -13.6, -3.4, -1.51, -0.85, -0.54]; // n=1..5
      let ni = 3, nf = 2, phase = 0, raf = 0, last = performance.now();

      function bandInfo(dE) {
        const wl = 1240 / dE;
        if (wl < 380) return { name: '紫外（赖曼系）', color: '#59417d', wl };
        if (wl < 450) return { name: '蓝紫光（巴耳末）', color: '#4c4685', wl };
        if (wl < 500) return { name: '蓝绿光（巴耳末）', color: '#1b6b63', wl };
        if (wl < 700) return { name: '红光（巴耳末）', color: '#c43e46', wl };
        return { name: '红外（帕邢系）', color: '#a84a28', wl };
      }

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const emit = ni > nf;
        const dE = Math.abs(levels[ni] - levels[nf]);
        const band = dE > 0.01 ? bandInfo(dE) : { name: '同能级无跃迁', color: '#73808c', wl: 0 };

        // 左半：玻尔圆轨道（n=1..5 适度压缩比例显示）
        const cx = 132, cy = 144;
        const rList = [0, 17, 34, 52, 72, 92];
        for (let n = 1; n <= 5; n++) {
          const isTarget = n === ni || n === nf;
          ctx.strokeStyle = isTarget ? (n === ni ? '#9c3850aa' : '#1b6b63aa') : '#cbd5df';
          ctx.lineWidth = isTarget ? 2 : 1;
          ctx.beginPath(); ctx.arc(cx, cy, rList[n], 0, Math.PI * 2); ctx.stroke();
        }
        // 原子核
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Arial,sans-serif'; ctx.fillText('+', cx - 2.6, cy + 3);
        // 动画电子在初末轨道间周期跃迁
        const prog = (Math.sin(phase * 1.4) + 1) / 2;
        const eRad = rList[ni] + (rList[nf] - rList[ni]) * Math.min(1, Math.max(0, (prog - 0.15) / 0.7));
        const ex = cx + eRad * Math.cos(phase * 2.1);
        const ey = cy + eRad * Math.sin(phase * 2.1);
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(ex, ey, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('玻尔定态轨道示意图', 78, 22);

        // 右半：氢原子能级梯（按视觉压缩比例清晰展示 n=1..5）
        const lx1 = 290, lx2 = 496;
        const yMap = [0, 232, 134, 90, 62, 42];
        ctx.strokeStyle = '#9aa8b6'; ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(lx1, 22); ctx.lineTo(lx2, 22); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#73808c'; ctx.font = '10.5px "Microsoft YaHei",sans-serif';
        ctx.fillText('n=∞  0 eV', lx1 - 54, 26);

        for (let n = 1; n <= 5; n++) {
          const y = yMap[n];
          const active = n === ni || n === nf;
          ctx.strokeStyle = active ? '#132a3e' : '#9aa8b6';
          ctx.lineWidth = active ? 2.6 : 1.5;
          ctx.beginPath(); ctx.moveTo(lx1, y); ctx.lineTo(lx2, y); ctx.stroke();
          ctx.fillStyle = active ? '#132a3e' : '#546270';
          ctx.font = active ? 'bold 11px "Microsoft YaHei",sans-serif' : '11px "Microsoft YaHei",sans-serif';
          ctx.fillText(`n=${n}`, lx1 - 28, y + 4);
          ctx.fillText(`${levels[n].toFixed(2)} eV`, lx2 - 52, y - 5);
        }

        // 跃迁竖箭头 + 光子波浪提示
        if (dE > 0.01) {
          const ax = 365;
          api.drawArrow(ctx, ax, yMap[ni], ax, yMap[nf], band.color, 3);
          ctx.fillStyle = band.color; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
          const midY = (yMap[ni] + yMap[nf]) / 2;
          ctx.fillText(emit ? `辐射 ${dE.toFixed(2)} eV` : `吸收 ${dE.toFixed(2)} eV`, ax + 10, midY + 4);
          // 简短波浪线
          ctx.strokeStyle = band.color; ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let dx = 0; dx <= 28; dx += 2) {
            const wy = midY - 12 + Math.sin(dx * 0.65 - phase * 6) * 4;
            if (dx === 0) ctx.moveTo(ax + 12 + dx, wy); else ctx.lineTo(ax + 12 + dx, wy);
          }
          ctx.stroke();
        }

        const nTop = Math.max(ni, nf);
        api.setMetrics([
          { label: '跃迁方向', value: dE > 0 ? `${ni} → ${nf}（${emit ? '辐射' : '吸收'}）` : '未跃迁', color: band.color },
          { label: '光子能量 ΔE', value: `${dE.toFixed(2)} eV`, color: '#9c3850' },
          { label: '真空波长 λ₀', value: band.wl ? `${band.wl.toFixed(0)} nm` : '—', color: '#1b6b63' },
          { label: '大量原子谱线', value: `${(nTop * (nTop - 1)) / 2} 种 (C_${nTop}²)`, color: api.tone }
        ]);
        api.setVerify(dE > 0, dE > 0
          ? `✓ ${band.name}：ΔE = ${dE.toFixed(2)} eV（λ₀ ≈ ${band.wl.toFixed(0)} nm）；从 n=${nTop} 退激，单原子最多 ${nTop - 1} 光子，大量原子 ${(nTop * (nTop - 1)) / 2} 种谱线。`
          : '初末能级相同，无光子辐射或吸收；请点击上方预设或调整能级。');
      }

      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        phase += dt;
        draw();
        raf = requestAnimationFrame(tick);
      }
      const s1 = api.addSlider(api.controls, '初能级 n_i', 1, 5, 1, ni, '', v => { ni = v; });
      const s2 = api.addSlider(api.controls, '末能级 n_f', 1, 5, 1, nf, '', v => { nf = v; });
      const setT = (a, b) => { ni = a; nf = b; s1.setValue(a); s2.setValue(b); draw(); };
      api.addPreset(api.presets, '3→2 红光', () => setT(3, 2)).classList.add('is-active');
      api.addPreset(api.presets, '4→2 蓝绿光', () => setT(4, 2));
      api.addPreset(api.presets, '2→1 紫外', () => setT(2, 1));
      api.addPreset(api.presets, '1→3 吸收激发', () => setT(1, 3));
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  });

  // (20) k13-03 半衰期与统计规律（新增）
  CD.register('k13-03', {
    guide: {
      derivation: [
        '单个原子核何时衰变完全随机，但大量同种原子核满足指数统计规律：N = N₀ · (1/2)^(t/T)。',
        '每经过 1 个半衰期 T，未衰变母核减半：1 → 1/2 → 1/4 → 1/8 → 1/16。',
        '改变温度、压强或化学状态通常不改变半衰期；注意剩余质量是「未衰变母核」，并非样品总质量。'
      ],
      watch: '先用「100 核」拖动时间看红点紧密贴合理想指数曲线；再切到「仅 10 核」连点「重新抽样」，体会为何半衰期只适用于大量原子核！',
      pitfall: '经过 3 个半衰期后，剩余母核占 1/8，已衰变占 7/8，审题时看清问的是「剩余」还是「已衰变」。'
    },
    verify: { prompt: '拖动经过的半衰期数 t/T，或切换「仅 10 核」体会统计涨落与大数规律。' },
    mount(api) {
      const { ctx, w, h } = api.makeCanvas(api.stage, 540, 265);
      let total = 100, tRatio = 1.0, decays = [];

      function resample() {
        decays = [];
        for (let i = 0; i < total; i++) {
          // 指数分布衰变时间（以半衰期 T 为单位）：P(t' > t) = 2^(-t/T) => t' = -log2(U)
          const u = Math.max(1e-6, Math.random());
          decays.push(-Math.log2(u));
        }
      }
      resample();

      function draw() {
        ctx.clearRect(0, 0, w, h);
        // 左半：原子核方阵
        const cols = total === 100 ? 10 : 5;
        const rows = Math.ceil(total / cols);
        const boxW = 196, x0 = 26, y0 = 42;
        const cell = Math.min(boxW / cols, 196 / rows);
        const rDot = Math.max(4, Math.min(12, cell * 0.36));
        ctx.fillStyle = '#132a3e'; ctx.font = 'bold 11.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(`原子核样本 (N₀ = ${total})`, x0 + 36, 26);

        let alive = 0;
        for (let i = 0; i < total; i++) {
          const isAlive = decays[i] > tRatio;
          if (isAlive) alive++;
          const gx = x0 + (i % cols) * cell + cell / 2;
          const gy = y0 + Math.floor(i / cols) * cell + cell / 2;
          ctx.fillStyle = isAlive ? api.tone : '#dfd9ce';
          ctx.beginPath(); ctx.arc(gx, gy, rDot, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#546270'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText(`深色：未衰变母核   浅灰：已衰变`, x0 + 14, 252);

        // 右半：理论曲线 vs 实际剩余比例折线
        const ox = 270, oy = 218, pw = 240, ph = 172;
        const tMax = 4.0;
        const xOf = tt => ox + (tt / tMax) * pw;
        const yOf = frac => oy - frac * ph;
        api.drawArrow(ctx, ox, oy, ox + pw + 14, oy, '#2c4154', 1.3);
        api.drawArrow(ctx, ox, oy, ox, oy - ph - 14, '#2c4154', 1.3);
        ctx.fillStyle = '#2c4154'; ctx.font = '11px "Microsoft YaHei",sans-serif';
        ctx.fillText('t/T', ox + pw - 2, oy + 18); ctx.fillText('N/N₀', ox - 30, oy - ph - 6);
        for (let k = 0; k <= 4; k++) {
          ctx.fillStyle = '#73808c'; ctx.fillText(String(k), xOf(k) - 3, oy + 14);
        }

        // 理论指数曲线
        ctx.strokeStyle = '#9c3850'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const tt = (tMax * i) / 80;
          const y = yOf(Math.pow(0.5, tt));
          if (i === 0) ctx.moveTo(xOf(tt), y); else ctx.lineTo(xOf(tt), y);
        }
        ctx.stroke();

        // 实际抽样剩余折线
        ctx.strokeStyle = api.tone; ctx.lineWidth = 2; ctx.setLineDash([4, 2]);
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tt = (tMax * i) / 40;
          let cnt = 0;
          for (let j = 0; j < total; j++) if (decays[j] > tt) cnt++;
          const y = yOf(cnt / total);
          if (i === 0) ctx.moveTo(xOf(tt), y); else ctx.lineTo(xOf(tt), y);
        }
        ctx.stroke(); ctx.setLineDash([]);

        // 当前游标
        ctx.strokeStyle = '#b86e1f88'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(xOf(tRatio), oy - ph); ctx.lineTo(xOf(tRatio), oy); ctx.stroke();
        const theory = Math.pow(0.5, tRatio);
        ctx.fillStyle = '#9c3850'; ctx.beginPath(); ctx.arc(xOf(tRatio), yOf(theory), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = api.tone; ctx.beginPath(); ctx.arc(xOf(tRatio), yOf(alive / total), 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9c3850'; ctx.fillText('理论 (½)^(t/T)', ox + 128, 52);
        ctx.fillStyle = api.tone; ctx.fillText('本次模拟', ox + 128, 68);

        api.setMetrics([
          { label: '经过时间', value: `${tRatio.toFixed(1)} T`, color: '#b86e1f' },
          { label: '理论剩余', value: `${(theory * 100).toFixed(1)}%`, color: '#9c3850' },
          { label: '实际剩余', value: `${alive} / ${total} (${((alive / total) * 100).toFixed(0)}%)`, color: api.tone },
          { label: '已衰变比例', value: `${(((total - alive) / total) * 100).toFixed(0)}%`, color: '#546270' }
        ]);
        const smallSample = total === 10;
        api.setVerify(smallSample || Math.abs(tRatio - 3) < 0.1, smallSample
          ? '✓ 小样本涨落明显！仅有 10 个原子核时实际剩余往往偏离理论曲线，说明半衰期是大量核的统计规律。'
          : Math.abs(tRatio - 3) < 0.1
            ? '✓ 经过 3 个半衰期：理论上剩余 1/8（12.5%），已衰变占 7/8（87.5%）！'
            : '点「重新抽样」或切换「仅 10 核」对比统计规律与随机涨落。');
      }

      const st = api.addSlider(api.controls, '半衰期数 t/T', 0, 4, 0.1, tRatio, ' T', v => { tRatio = v; draw(); });
      api.addBtn(api.controls, '↻ 重新抽样', () => { resample(); draw(); });
      api.addPreset(api.presets, '100 核 · 大数规律', () => { total = 100; resample(); draw(); }).classList.add('is-active');
      api.addPreset(api.presets, '仅 10 核 · 看涨落', () => { total = 10; resample(); draw(); });
      api.addPreset(api.presets, '跳至 t=3T (剩1/8)', () => { tRatio = 3.0; st.setValue(3.0); draw(); });
      draw();
      return () => {};
    }
  });

  // 所有扩展模型注册完成后刷新卡片徽标与计数
  CD.decorateCards();
})();
