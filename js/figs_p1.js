// Section "Units": a delta command is not a displacement; a coarse code fails at the action bound, not at its tolerance.

// ---------- P1-gain: commanded step vs hand step ----------
fig('fig-gain', (root, stage) => {
  const G = D.p1gain; if (!G) return;
  const S = canvasIn(stage, 2.3, 260), ctx = S.ctx, tip = tipFor(stage);
  const cols = [C.task, C.joint, C.ok, C.violet];
  const lg = document.createElement('div'); lg.className = 'legend';
  lg.innerHTML = G.suites.map((s, i) => `<span><i style="background:${cols[i]}"></i>${s.replace(/_/g, ' ')}</span>`).join(''); stage.after(lg);
  let T = 0, hov = null;
  function draw(){
    const W = S.w, H = S.h, m = {l: 58, r: 20, t: 14, b: 46}; ctx.clearRect(0, 0, W, H);
    const sx = lin(0, 75, m.l, W - m.r), sy = lin(0, 25, H - m.b, m.t), e = ease(T);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx, sy, xt: [0, 25, 50, 75].map(v => [v, v]), yt: [0, 5, 10, 15, 20, 25].map(v => [v, v]), xl: 'commanded step (mm, from the delta action)', yl: 'hand step (mm)'});
    // identity line: what "a delta is a displacement" would predict
    ctx.strokeStyle = hexA(C.ink, 0.3); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(25), sy(25)); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, 'if the command were the motion', sx(25) + 6, sy(25) + 4, {size:11, color:C.muted});
    G.points.forEach(p => { const x = sx(p[0]), y = sy(lerp(p[0], p[1], e)); p._x = x; p._y = y;
      ctx.fillStyle = hexA(cols[p[2]], hov === p ? 0.95 : 0.28); ctx.beginPath(); ctx.arc(x, y, hov === p ? 4.5 : 2.3, 0, 7); ctx.fill(); });
    const k = G.hand_per_command_slope; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(75), sy(75 * lerp(1, k, e))); ctx.stroke(); ctx.lineWidth = 1;
    txt(ctx, `the hand moves about 1/${(1 / k).toFixed(1)} of what the command says`, sx(75) - 4, sy(75 * k) - 10, {align:'right', size:12, color:C.ink, w:600});
  }
  stage.addEventListener('mousemove', ev => { const b = stage.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top; hov = null; let best = 9;
    G.points.forEach(p => { const d = Math.hypot(x - p._x, y - p._y); if (d < best) { best = d; hov = p; } }); draw();
    if (hov) tip.show(hov._x, hov._y - 8, `${G.suites[hov[2]].replace(/_/g, ' ')}<br>command ${hov[0].toFixed(0)} mm → hand ${hov[1].toFixed(1)} mm`); else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1400, t => { T = t; draw(); }));
});

// ---------- P1 example: the decoder at the action bound ----------
fig('fig-carry', (root, stage, ctrl) => {
  const X = D.p1ex; if (!X) return;
  const S = canvasIn(stage, 1.85, 360), ctx = S.ctx;
  const ex = X.demos.find(d => d.suite === 'libero_goal') || X.demos[0];
  let eps = '0.04', mode = 'clip', play = 0, hold = false;
  const modes = {clip: ['Clip (as shipped)', C.bad], carry: ['Clip and carry', C.task], fb: ['Carry + encoder feedback', C.ok]};
  seg(ctrl, [['0.01', '10 mm'], ['0.02', '20 mm'], ['0.04', '40 mm']], eps, k => { eps = k; draw(); });
  seg(ctrl, Object.entries(modes).map(([k, v]) => [k, v[0]]), mode, k => { mode = k; draw(); });
  // the axis with the most commanded motion
  const ax = [0, 1, 2].map(a => ex.raw.reduce((s, r) => s + Math.abs(r[a]), 0)).reduce((b, v, i, arr) => v > arr[b] ? i : b, 0);
  const T = ex.T, isVis = visible(stage);
  function draw(){
    const W = S.w, H = S.h, m = {l: 64, r: 18, t: 22, b: 40}, gap = 34; ctx.clearRect(0, 0, W, H);
    const E = ex.eps[eps], col = modes[mode][1];
    const hTop = (H - m.t - m.b - gap) * 0.52, y0 = m.t, y1 = m.t + hTop, z0 = y1 + gap, z1 = H - m.b;
    const sx = lin(0, T, m.l, W - m.r), bw = Math.max(1.5, (sx(1) - sx(0)) * 0.72);
    const vmax = Math.max(1.7, ...E.U.map(r => Math.abs(r[ax])));
    const sy = lin(-vmax, vmax, y1, y0);
    // lane 1: per-step command along the main axis
    txt(ctx, `per-step command along ${'xyz'[ax]} (1 unit = 50 mm)`, m.l, y0 - 8, {size:11.5, color:C.ink2, w:600});
    ctx.fillStyle = hexA(C.bad, 0.06); ctx.fillRect(m.l, y0, W - m.r - m.l, sy(1) - y0); ctx.fillRect(m.l, sy(-1), W - m.r - m.l, y1 - sy(-1));
    [1, -1].forEach(v => { ctx.strokeStyle = hexA(C.bad, 0.55); ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(m.l, sy(v)); ctx.lineTo(W - m.r, sy(v)); ctx.stroke(); ctx.setLineDash([]); });
    txt(ctx, 'action limit', W - m.r - 2, sy(1) - 5, {align:'right', size:10.5, color:C.bad});
    ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(m.l, sy(0)); ctx.lineTo(W - m.r, sy(0)); ctx.stroke();
    const sent = E[mode];
    for (let t = 0; t < T; t++) { const x = sx(t + 0.5), on = t <= play;
      ctx.fillStyle = hexA(C.ink, 0.13); ctx.fillRect(x - bw / 2, Math.min(sy(0), sy(ex.raw[t][ax])), bw, Math.abs(sy(ex.raw[t][ax]) - sy(0)));
      if (!on) continue;
      const u = E.U[t][ax], s = sent[t][ax];
      ctx.fillStyle = hexA(col, 0.8); ctx.fillRect(x - bw / 2, Math.min(sy(0), sy(s)), bw, Math.abs(sy(s) - sy(0)));
      if (Math.abs(u) > 1.0001 && Math.abs(u) > Math.abs(s) + 1e-3) { ctx.strokeStyle = C.bad; ctx.lineWidth = 1.2; ctx.strokeRect(x - bw / 2, Math.min(sy(s), sy(u)), bw, Math.abs(sy(u) - sy(s))); ctx.lineWidth = 1; }
    }
    // lane 2: integrated drift of the command path (log)
    const ly = v => z1 - (Math.log10(Math.max(v, 1)) / 3) * (z1 - z0);
    txt(ctx, 'how far the integrated command has drifted from the original (mm, log)', m.l, z0 - 8, {size:11.5, color:C.ink2, w:600});
    [1, 10, 100, 1000].forEach(v => { ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(m.l, ly(v)); ctx.lineTo(W - m.r, ly(v)); ctx.stroke(); txt(ctx, v, m.l - 8, ly(v) + 4, {align:'right', size:11, color:C.faint}); });
    ctx.strokeStyle = hexA(C.task, 0.5); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(m.l, ly(+eps * 1000)); ctx.lineTo(W - m.r, ly(+eps * 1000)); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, `the code's tolerance (${Math.round(eps * 1000)} mm)`, m.l + 4, ly(+eps * 1000) - 5, {size:10.5, color:C.task});
    Object.keys(modes).forEach(k => { const e = E[k + '_err_mm'], c = modes[k][1], me = k === mode;
      ctx.strokeStyle = hexA(c, me ? 1 : 0.28); ctx.lineWidth = me ? 2.2 : 1.2; ctx.beginPath();
      for (let t = 0; t <= Math.min(T, me ? play + 1 : T); t++) { const x = sx(t), y = ly(e[t]); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); });
    ctx.lineWidth = 1;
    for (let t = 0; t <= T; t += 10) txt(ctx, t, sx(t), z1 + 16, {align:'center', size:11, color:C.faint});
    txt(ctx, 'control step', (m.l + W - m.r) / 2, z1 + 32, {align:'center', size:12, color:C.muted});
    // playhead + readout
    const px = sx(Math.min(play + 1, T)); ctx.strokeStyle = hexA(C.ink, 0.25); ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, z1); ctx.stroke();
    const fin = E[mode + '_err_mm'][Math.min(play + 1, T)];
    txt(ctx, `${modes[mode][0]}: ${fin < 1 ? '<1' : Math.round(fin)} mm off`, W - m.r, z0 + 14, {align:'right', size:13, color:col, w:650});
    txt(ctx, `${E[mode + '_bpf'].toFixed(1)} bits/frame`, W - m.r, z0 + 30, {align:'right', size:11, color:C.muted});
  }
  let last = 0;
  loop(now => { if (!isVis() || hold) return; if (now - last < 70) return; last = now; play = play >= T + 25 ? 0 : play + 1; draw(); });
  stage.addEventListener('mousemove', ev => { const b = stage.getBoundingClientRect(); const x = ev.clientX - b.left; hold = true; play = clamp(Math.round(lin(64, S.w - 18, 0, T)(x)) - 1, 0, T - 1); draw(); });
  stage.addEventListener('mouseleave', () => { hold = false; });
  S.onResize = draw; draw();
});

// ---------- P1: replay success for the three decoders ----------
fig('fig-carry-sr', (root, stage) => {
  const P = D.p1; if (!P) return;
  const S = canvasIn(stage, 2.0, 320), ctx = S.ctx, tip = tipFor(stage);
  const pt = c => P.points.find(p => p.cond === c);
  const lv = ['0.002', '0.005', '0.01', '0.02', '0.04'];
  const series = [['clip', 'Clip (as shipped)', C.bad], ['carry', 'Clip and carry', C.task], ['carryfb', 'Carry + encoder feedback', C.ok]]
    .map(([k, lab, col]) => ({k, lab, col, pts: lv.map(e => Object.assign(pt(`u${e}_${k}`) || {}, {eps: +e})).filter(p => p.sr !== undefined)}));
  const raw = pt('raw');
  const lg = document.createElement('div'); lg.className = 'legend'; lg.innerHTML = series.map(s => `<span><i style="background:${s.col}"></i>${s.lab}</span>`).join(''); stage.after(lg);
  let T = 0, hov = null;
  function draw(){
    const W = S.w, H = S.h, m = {l: 64, r: 24, t: 16, b: 50}; ctx.clearRect(0, 0, W, H);
    const sx = logS(4, 40, m.l, W - m.r), sy = lin(0, 1, H - m.b, m.t), e = ease(T);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx, sy, xt: [[5, '5'], [8, '8'], [12, '12'], [20, '20'], [30, '30']], yt: [0, .25, .5, .75, 1].map(v => [v, Math.round(v * 100) + '%']), xl: 'bits per frame (log)', yl: 'open-loop replay success'});
    if (raw) { ctx.strokeStyle = hexA(C.ink, 0.35); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(m.l, sy(raw.sr)); ctx.lineTo(W - m.r, sy(raw.sr)); ctx.stroke(); ctx.setLineDash([]); txt(ctx, 'uncompressed commands', m.l + 6, sy(raw.sr) - 6, {size:11}); }
    series.forEach((s, si) => { const ps = [...s.pts].sort((a, b) => a.bpf - b.bpf), te = clamp(e * 1.6 - si * 0.3, 0, 1);
      ctx.strokeStyle = s.col; ctx.lineWidth = 2; ctx.beginPath(); ps.forEach((p, i) => { const x = sx(p.bpf), y = sy(lerp(ps[ps.length - 1].sr, p.sr, si ? te : 1)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      ps.forEach(p => { const x = sx(p.bpf), y = sy(lerp(ps[ps.length - 1].sr, p.sr, si ? te : 1)); p._x = x; p._y = y; p._s = s;
        ctx.strokeStyle = hexA(s.col, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, sy(p.ci[0])); ctx.lineTo(x, sy(p.ci[1])); ctx.stroke();
        ctx.fillStyle = hov === p ? s.col : '#fff'; ctx.strokeStyle = s.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, hov === p ? 6 : 4.5, 0, 7); ctx.fill(); ctx.stroke();
        if (si === 0) txt(ctx, `${Math.round(p.eps * 1000)} mm`, x, H - m.b - 8 - (p.sr < 0.12 ? 14 : 0), {align:'center', size:10.5, color:C.faint}); }); });
  }
  stage.addEventListener('mousemove', ev => { const b = stage.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top; hov = null;
    series.forEach(s => s.pts.forEach(p => { if (Math.hypot(x - p._x, y - p._y) < 12) hov = p; })); draw();
    if (hov) tip.show(hov._x, hov._y - 8, `<b>${hov._s.lab}, ${Math.round(hov.eps * 1000)} mm</b><br>${(100 * hov.sr).toFixed(0)}% success (n=${hov.n}) · ${hov.bpf.toFixed(1)} bits/frame<br>hand off the raw replay: ${hov.dev_mean_mm.toFixed(0)} mm on average`); else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1400, t => { T = t; draw(); }));
});
