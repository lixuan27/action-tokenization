// Figures built from measured data in window.D. Each figure animates when it scrolls into view.

// ---------- HERO: a real end-effector path being covered by tolerance boxes; tokens stream out below ----------
fig('fig-hero', (root, stage) => {
  const S = canvasIn(stage, 2.35, 300), ctx = S.ctx;
  let P, gripper = null, events = null, tol = 18, real = false;
  if (D.h0 && D.h0.eef_xyz_m) { P = D.h0.eef_xyz_m.map(p => p.map(v => v * 1000)); gripper = D.h0.gripper || null; real = !!D.h0.events; events = D.h0.events || null; }
  else { // fall back to the 32-step validation window, densified
    const g = D.hero_gt; P = []; for (let i = 0; i < g.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6; P.push(g[i].map((v, j) => lerp(v, g[i + 1][j], t))); } P.push(g[g.length - 1]); }
  const cen = [0, 1, 2].map(j => (Math.min(...P.map(p => p[j])) + Math.max(...P.map(p => p[j]))) / 2);
  const ext = Math.max(...[0, 1, 2].map(j => Math.max(...P.map(p => p[j])) - Math.min(...P.map(p => p[j])))) || 1;
  const Q = P.map(p => p.map((v, j) => (v - cen[j]) / ext));
  if (!events) { // greedy bounded cover, for illustration only when the real encoding is not loaded
    events = []; let a = P[0]; events.push({i: 0, p: a});
    P.forEach((p, i) => { if (Math.max(...p.map((v, j) => Math.abs(v - a[j]))) > tol) { a = p; events.push({i, p}); } }); }
  const evAt = new Set(events.map(e => e.i));
  const N = P.length, period = 9000; const isVis = visible(stage);
  loop(now => {
    if (!isVis()) return;
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H);
    const t = (now % period) / period, head = Math.floor(easeOut(clamp(t / 0.8, 0, 1)) * (N - 1));
    const yaw = -0.7 + 0.35 * Math.sin(now / 5200), pitch = 0.42, sc = Math.min(W * 0.55, H * 1.15) * 0.62, cx = W * 0.5, cy = H * 0.47;
    // floor grid
    ctx.strokeStyle = hexA(C.ink, 0.06); ctx.lineWidth = 1;
    for (let k = -5; k <= 5; k++) { const a = proj3([k / 10, -0.5, -0.55], yaw, pitch, sc, cx, cy), b = proj3([k / 10, 0.5, -0.55], yaw, pitch, sc, cx, cy);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const c = proj3([-0.5, k / 10, -0.55], yaw, pitch, sc, cx, cy), d = proj3([0.5, k / 10, -0.55], yaw, pitch, sc, cx, cy);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke(); }
    // shadow
    ctx.strokeStyle = hexA(C.ink, 0.08); ctx.lineWidth = 2; ctx.beginPath();
    Q.forEach((q, i) => { const s = proj3([q[0], q[1], -0.55], yaw, pitch, sc, cx, cy); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
    // tolerance boxes at emitted events up to head
    const r = (real && D.h0.tol_m ? D.h0.tol_m * 1000 : tol) / ext;
    events.forEach((e, k) => { if (e.i > head) return; const q = Q[e.i]; const age = clamp((head - e.i) / 12, 0, 1);
      const corners = []; for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) corners.push(proj3([q[0] + dx * r, q[1] + dy * r, q[2] + dz * r], yaw, pitch, sc, cx, cy));
      const edges = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
      ctx.strokeStyle = hexA(C.task, 0.55 - 0.35 * age); ctx.lineWidth = 1;
      edges.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(corners[a][0], corners[a][1]); ctx.lineTo(corners[b][0], corners[b][1]); ctx.stroke(); }); });
    // path
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = hexA(C.ink, 0.12); ctx.beginPath(); Q.forEach((q, i) => { const s = proj3(q, yaw, pitch, sc, cx, cy); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
    ctx.strokeStyle = C.ink; ctx.beginPath(); for (let i = 0; i <= head; i++) { const s = proj3(Q[i], yaw, pitch, sc, cx, cy); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); } ctx.stroke();
    events.forEach(e => { if (e.i > head) return; const s = proj3(Q[e.i], yaw, pitch, sc, cx, cy); ctx.fillStyle = C.task; ctx.beginPath(); ctx.arc(s[0], s[1], 3.2, 0, 7); ctx.fill(); });
    const hs = proj3(Q[head], yaw, pitch, sc, cx, cy); ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hs[0], hs[1], 6, 0, 7); ctx.fill(); ctx.stroke();
    // token ribbon
    const emitted = events.filter(e => e.i <= head), chipW = 30, gap = 5, y0 = H - 42; const maxChips = Math.floor((W - 40) / (chipW + gap));
    const shown = emitted.slice(-maxChips); const x0 = W / 2 - shown.length * (chipW + gap) / 2;
    shown.forEach((e, k) => { const x = x0 + k * (chipW + gap), fresh = k === shown.length - 1 && evAt.has(head) ? 1 : 0;
      rr(ctx, x, y0, chipW, 22, 6); ctx.fillStyle = fresh ? C.task : '#fff'; ctx.fill(); ctx.strokeStyle = hexA(C.task, 0.5); ctx.lineWidth = 1; ctx.stroke();
      const id = (e.tok !== undefined) ? e.tok : ((e.i * 2654435761) % 4096); txt(ctx, String(id), x + chipW / 2, y0 + 15, {align:'center', size:10, color: fresh ? '#fff' : C.task, w:500}); });
    txt(ctx, `${emitted.length} tokens · ${head + 1} control steps`, W - 18, 26, {align:'right', size:12, color:C.muted});
    txt(ctx, real ? 'LIBERO demonstration, end-effector path (mm) and its covering events' : 'LIBERO validation window, end-effector path; illustrative tolerance boxes', 18, 26, {size:12, color:C.muted});
  });
});

// ---------- Offline fidelity vs closed-loop success ----------
fig('fig-fidelity', (root, stage, ctrl) => {
  const S = canvasIn(stage, 1.75, 320), ctx = S.ctx, tip = tipFor(stage);
  const suites = ['libero_spatial', 'libero_goal', 'libero_10'];
  const pol = Object.fromEntries(D.policies.filter(p => p.frame === 'task' || p.name === 'OAT').map(p => [p.name, p]));
  const pts = D.codecs.filter(c => pol[c.name.replace(' (EEF)', '')]).map(c => { const p = pol[c.name.replace(' (EEF)', '')];
    return {name: c.name.replace(' (EEF)', ''), frame: p.frame, tok: c.tok, mae: c.mae, max: c.max, sr: suites.reduce((s, k) => s + p.suites[k], 0) / 3}; });
  let mode = 'max', T = 0;
  seg(ctrl, [['max', 'Worst-case error'], ['mae', 'Mean error'], ['tok', 'Tokens per chunk']], mode, k => { mode = k; T = 0; tween(900, t => { T = t; draw(); }); });
  const xr = {max: [3, 300], mae: [0.8, 60], tok: [10, 300]}, xl = {max: 'worst-case reconstruction error over 600 chunks (mm, log)', mae: 'mean reconstruction error (mm, log)', tok: 'tokens per 32-step chunk (log)'};
  let prev = 'max', hov = -1;
  function draw(){
    const W = S.w, H = S.h, m = {l: 70, r: 30, t: 18, b: 52}; ctx.clearRect(0, 0, W, H);
    const sy = lin(0, 1, H - m.b, m.t), sxNow = logS(...xr[mode], m.l, W - m.r), sxPrev = logS(...xr[prev], m.l, W - m.r);
    const ticks = {max: [3, 10, 30, 100, 300], mae: [1, 3, 10, 30], tok: [10, 30, 100, 300]}[mode];
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx: sxNow, sy, xt: ticks.map(v => [v, String(v)]), yt: [0, .2, .4, .6, .8, 1].map(v => [v, Math.round(v * 100) + '%']), xl: xl[mode], yl: 'closed-loop success'});
    pts.forEach((p, i) => { const x = lerp(sxPrev(p[prev]), sxNow(p[mode]), ease(T)), y = sy(p.sr * Math.min(1, 0.001 + ease(Math.min(1, T * 3 + (mode === prev ? 1 : 0)))));
      p._x = x; p._y = sy(p.sr); const col = p.frame === 'task' ? C.task : C.joint, rad = 7 + Math.sqrt(p.tok) * 0.9;
      ctx.fillStyle = hexA(col, hov === i ? 0.32 : 0.16); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, sy(p.sr), rad, 0, 7); ctx.fill(); ctx.stroke();
      txt(ctx, p.name, x + rad + 6, sy(p.sr) + 4, {size:13, color:C.ink, w:600}); });
    if (T >= 1) prev = mode;
  }
  stage.addEventListener('mousemove', e => { const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; hov = -1;
    pts.forEach((p, i) => { if (Math.hypot(x - p._x, y - p._y) < 22) hov = i; }); draw();
    if (hov >= 0) { const p = pts[hov]; tip.show(p._x, p._y - 10, `<b>${p.name}</b> (${p.frame === 'task' ? 'end-effector' : 'joint'} actions)<br>${p.tok.toFixed(0)} tokens/chunk · mean ${p.mae} mm · worst ${p.max} mm<br>success ${(100 * p.sr).toFixed(1)}% (spatial, goal, long)`); } else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = -1; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1100, t => { T = t; draw(); }));
});

// ---------- Policy leaderboard by frame ----------
fig('fig-frame', (root, stage, ctrl) => {
  const S = canvasIn(stage, 1.75, 360), ctx = S.ctx; let suite = 'mean3', T = 0;
  const lab = {mean3: 'mean of spatial · goal · long', libero_spatial: 'spatial', libero_goal: 'goal', libero_10: 'long (LIBERO-10)', libero_object: 'object'};
  seg(ctrl, Object.entries(lab).map(([k, v]) => [k, k === 'mean3' ? 'Mean' : v.split(' ')[0]]), suite, k => { suite = k; tween(700, t => { T = t; draw(); }); });
  const val = (p, s) => s === 'mean3' ? ['libero_spatial', 'libero_goal', 'libero_10'].reduce((a, k) => a + p.suites[k], 0) / 3 : p.suites[s];
  const rows = D.policies.map(p => ({...p, label: p.label || (p.name + (p.name === 'Cover' ? (p.frame === 'task' ? ' · end-effector' : ' · joint') : ''))}));
  rows.forEach(r => r._v = val(r, suite));
  function draw(){
    const W = S.w, H = S.h, narrow = W < 520, m = narrow ? {l: 8, r: 72, t: 6, b: 34} : {l: 238, r: 70, t: 10, b: 34}; ctx.clearRect(0, 0, W, H);
    const order = [...rows].sort((a, b) => (a.frame === b.frame ? 0 : a.frame === 'task' ? -1 : 1));
    const bh = (H - m.t - m.b) / order.length, sx = lin(0, 1, m.l, W - m.r);
    [0, .25, .5, .75, 1].forEach(v => { ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(sx(v), m.t); ctx.lineTo(sx(v), H - m.b); ctx.stroke(); txt(ctx, Math.round(v * 100) + '%', sx(v), H - m.b + 18, {align:'center', size:11, color:C.faint}); });
    order.forEach((r, i) => { const target = val(r, suite); r._v = lerp(r._v, target === undefined ? 0 : target, ease(T));
      const y = narrow ? m.t + i * bh + 17 : m.t + i * bh + bh * 0.22, h = narrow ? Math.max(8, bh - 23) : bh * 0.56;   // narrow: label above the bar
      const col = r.frame === 'task' ? C.task : C.joint;
      if (narrow) txt(ctx, r.label, m.l, y - 4, {size:11.5, color:C.ink, w:500}); else txt(ctx, r.label, m.l - 12, y + h / 2 + 4, {align:'right', size:13, color:C.ink, w:500});
      if (target === undefined) { txt(ctx, 'not evaluated', sx(0) + 8, y + h / 2 + 4, {size:12, color:C.faint}); return; }
      rr(ctx, sx(0), y, Math.max(2, sx(r._v) - sx(0)), h, 5); ctx.fillStyle = hexA(col, 0.85); ctx.fill();
      txt(ctx, (100 * r._v).toFixed(1) + '%', sx(r._v) + 8, y + h / 2 + 4, {size:12, color:C.ink2, w:600});
      txt(ctx, narrow ? `${r.tok}` : `${r.tok} tok`, W - 6, y + h / 2 + 4, {align:'right', size: narrow ? 10 : 11, color:C.faint}); });
    txt(ctx, 'tokens/chunk', W - 6, narrow ? H - 1 : H - 10, {align:'right', size: narrow ? 10 : 11, color:C.faint});
  }
  S.onResize = draw; rows.forEach(r => r._v = 0); draw(); onView(stage, () => tween(1200, t => { T = t; draw(); }));
});

// ---------- Five arms: joint-frame islands morph into one task-frame cloud ----------
fig('fig-manifold', (root, stage, ctrl) => {
  const S = canvasIn(stage, 1.6, 340), ctx = S.ctx, M = D.manifold; let t = 0, colorBy = 'arm', auto = true;
  const pts = M.points.map(p => ({a: p[0], d: p[1], jx: p[2], jy: p[3], cx: p[4], cy: p[5]}));
  const dirCol = ['#2563eb', '#93c5fd', '#16a34a', '#86efac', '#dc2626', '#fca5a5'];
  seg(ctrl, [['arm', 'Color by robot'], ['dir', 'Color by motion']], colorBy, k => { colorBy = k; });
  const sl = slider(ctrl, 0, 1, 0.01, 0, v => v < 0.5 ? 'joint frame' : 'task frame', v => { t = v; auto = false; });
  const btn = document.createElement('button'); btn.className = 'btn'; btn.textContent = 'Play'; btn.onclick = () => { auto = true; }; ctrl.appendChild(btn);
  const lg = document.createElement('div'); lg.className = 'legend'; root.querySelector('.stage').after(lg);
  const legend = () => { lg.innerHTML = (colorBy === 'arm' ? M.arms.map((a, i) => `<span><i style="background:${C.arms[i]}"></i>${a}</span>`) : M.directions.map((a, i) => `<span><i style="background:${dirCol[i]}"></i>${a}</span>`)).join(''); };
  const isVis = visible(stage); let last = 0;
  loop(now => { if (!isVis()) return; if (auto) { t = 0.5 - 0.5 * Math.cos(now / 2600); sl.el.value = t; sl.el.nextSibling.textContent = t < .5 ? 'joint frame' : 'task frame'; }
    legend(); const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H); const e = ease(t), pad = 30, side = Math.min(W - 220, H) - 2 * pad;
    const ox = pad + (W - 220 - side) / 2, oy = pad;
    pts.forEach(p => { const x = lerp(p.jx, p.cx, e), y = lerp(p.jy, p.cy, e); ctx.fillStyle = hexA(colorBy === 'arm' ? C.arms[p.a] : dirCol[p.d], 0.72);
      ctx.beginPath(); ctx.arc(ox + x * side, oy + (1 - y) * side, 3.1, 0, 7); ctx.fill(); });
    // metrics panel
    const mj = M.metrics.joint_cover, mt = M.metrics.task_c1, px = W - 200;
    const rowsM = [['same-robot neighbours', mj.knn10_robot_purity, mt.knn10_robot_purity, '%'], ['cross-robot motion match', mj.knn10_motion_cos_cross_arm, mt.knn10_motion_cos_cross_arm, '']];
    rowsM.forEach(([lab, a, b, u], i) => { const v = lerp(a, b, e), y = 60 + i * 110;
      txt(ctx, lab, px, y, {size:11.5, color:C.muted}); txt(ctx, u === '%' ? Math.round(v * 100) + '%' : v.toFixed(2), px, y + 34, {size:30, color:C.ink, w:600});
      rr(ctx, px, y + 46, 170, 5, 2.5); ctx.fillStyle = C.line; ctx.fill(); rr(ctx, px, y + 46, 170 * clamp(v, 0, 1), 5, 2.5); ctx.fillStyle = lerp(0, 1, e) > .5 ? C.task : C.joint; ctx.fill(); });
    txt(ctx, t < 0.5 ? 'Joint-frame tokens' : 'Task-frame tokens', px, H - 30, {size:14, color: t < 0.5 ? C.joint : C.task, w:600});
  });
});

// ---------- Zero-shot readout of motion from tokens on unseen arms ----------
fig('fig-probe', (root, stage) => {
  const S = canvasIn(stage, 2.3, 260), ctx = S.ctx, P = D.probe; let T = 0;
  const arms = ['ur5e', 'iiwa', 'kinova3', 'sawyer'], names = {ur5e: 'UR5e', iiwa: 'KUKA IIWA', kinova3: 'Kinova Gen3', sawyer: 'Sawyer'};
  function draw(){ const W = S.w, H = S.h, m = {l: 110, r: 20, t: 16, b: 40}; ctx.clearRect(0, 0, W, H);
    const sx = lin(-1, 1, m.l, W - m.r), gh = (H - m.t - m.b) / arms.length;
    [-1, -.5, 0, .5, 1].forEach(v => { ctx.strokeStyle = v === 0 ? '#cbd5e1' : C.line; ctx.beginPath(); ctx.moveTo(sx(v), m.t); ctx.lineTo(sx(v), H - m.b); ctx.stroke(); txt(ctx, v.toFixed(1), sx(v), H - m.b + 16, {align:'center', size:11, color:C.faint}); });
    txt(ctx, 'R² of a probe trained on Franka, applied unchanged (left of 0: worse than predicting the mean; clipped at −1)', (m.l + W - m.r) / 2, H - 4, {align:'center', size:11.5, color:C.muted});
    arms.forEach((a, i) => { const y = m.t + i * gh; txt(ctx, names[a], m.l - 12, y + gh / 2 + 4, {align:'right', size:13, color:C.ink, w:500});
      [['joint_cover', C.joint, 0.16], ['task_c1', C.task, 0.52]].forEach(([k, col, off]) => { const v = clamp(P[k][a].zero_shot_r2, -1, 1) * ease(T);
        const x0 = sx(0), x1 = sx(v); rr(ctx, Math.min(x0, x1), y + gh * off, Math.max(2, Math.abs(x1 - x0)), gh * 0.3, 4); ctx.fillStyle = hexA(col, 0.85); ctx.fill();
        const raw = P[k][a].zero_shot_r2; txt(ctx, raw.toFixed(2), v >= 0 ? x1 + 6 : x1 - 6, y + gh * off + gh * 0.22, {align: v >= 0 ? 'left' : 'right', size:11, color:C.ink2}); }); });
  }
  S.onResize = draw; draw(); onView(stage, () => tween(1300, t => { T = t; draw(); }));
});
