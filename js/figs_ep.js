// EP-cover: replay frontier against the command cover, and the cross-arm smoke.

// ---------- success vs bits: command cover vs equilibrium-point cover ----------
fig('fig-ep', (root, stage) => {
  const E = D.ep; if (!E) { pendingBox(stage, 'Replay gate still running.'); return; }
  const S = canvasIn(stage, 2.0, 320), ctx = S.ctx, tip = tipFor(stage);
  const lv = ['0.002', '0.005', '0.01'];
  const mk = (pre, lab, col) => ({lab, col, pts: lv.map(e => { const c = pre === 'u' ? `u${e}_clip` : `ep${e}`, p = E.points[c];
    return p && E.bpf[c] !== undefined ? Object.assign({}, p, {eps: +e, bpf: E.bpf[c]}) : null; }).filter(Boolean)});
  const series = [mk('u', 'Command cover (the code our policy uses)', C.muted), mk('ep', 'EP-cover: equilibrium-point targets', C.task)];
  const raw = E.points.raw;
  const lg = document.createElement('div'); lg.className = 'legend'; lg.innerHTML = series.map(s => `<span><i style="background:${s.col}"></i>${s.lab}</span>`).join(''); stage.after(lg);
  let T = 0, hov = null;
  function draw(){
    const W = S.w, H = S.h, m = {l: 64, r: 24, t: 16, b: 50}; ctx.clearRect(0, 0, W, H);
    const sx = logS(4, 32, m.l, W - m.r), sy = lin(0.8, 1, H - m.b, m.t), e = ease(T);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx, sy, xt: [[5, '5'], [8, '8'], [12, '12'], [20, '20'], [30, '30']], yt: [.8, .85, .9, .95, 1].map(v => [v, Math.round(v * 100) + '%']), xl: 'bits per frame (log)', yl: 'open-loop replay success'});
    if (raw) { ctx.strokeStyle = hexA(C.ink, 0.35); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(m.l, sy(raw.sr)); ctx.lineTo(W - m.r, sy(raw.sr)); ctx.stroke(); ctx.setLineDash([]); txt(ctx, 'uncompressed commands', W - m.r - 4, sy(raw.sr) + 14, {size:11, align:'right'}); }
    // arrows from each command-cover point to the EP point at the same tolerance
    lv.forEach((l, i) => { const a = series[0].pts[i], b = series[1].pts[i]; if (!a || !b) return;
      const x0 = sx(a.bpf), x1 = lerp(x0, sx(b.bpf), e), y = sy(a.sr), y1 = lerp(y, sy(b.sr), e);
      ctx.strokeStyle = hexA(C.task, 0.25); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y1); ctx.stroke();
      txt(ctx, `${Math.round(+l * 1000)} mm`, (x0 + sx(b.bpf)) / 2, Math.min(y, sy(b.sr)) - 12, {align:'center', size:10.5, color:C.faint}); });
    series.forEach((s, si) => s.pts.forEach(p => { const x = si ? lerp(sx(series[0].pts.find(q => q.eps === p.eps).bpf), sx(p.bpf), e) : sx(p.bpf), y = sy(p.sr);
      p._x = x; p._y = y; p._s = s;
      ctx.strokeStyle = hexA(s.col, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, sy(Math.max(.8, p.ci[0]))); ctx.lineTo(x, sy(p.ci[1])); ctx.stroke();
      ctx.fillStyle = (hov === p || si) ? s.col : '#fff'; ctx.strokeStyle = s.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, hov === p ? 6 : 4.5, 0, 7); ctx.fill(); ctx.stroke(); }));
  }
  stage.addEventListener('mousemove', ev => { const b = stage.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top; hov = null;
    series.forEach(s => s.pts.forEach(p => { if (Math.hypot(x - p._x, y - p._y) < 12) hov = p; })); draw();
    if (hov) tip.show(hov._x, hov._y - 8, `<b>${hov._s.lab.split(':')[0].split(' (')[0]}, ${Math.round(hov.eps * 1000)} mm</b><br>${(100 * hov.sr).toFixed(1)}% success (n=${hov.n}) · ${hov.bpf.toFixed(1)} bits/frame`); else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1400, t => { T = t; draw(); }));
});

// ---------- cross-arm smoke: the same Franka demonstrations on three other arms ----------
fig('fig-ep-arms', (root, stage) => {
  const E = D.ep; if (!E || !E.r3) { pendingBox(stage, 'Cross-arm smoke still running.'); return; }
  const S = canvasIn(stage, 2.3, 280), ctx = S.ctx, tip = tipFor(stage);
  const arms = [['iiwa', 'KUKA IIWA'], ['kinova3', 'Kinova Gen3'], ['ur5e', 'UR5e']];
  const conds = [['delta_raw', 'Recorded deltas, each arm’s own controller', C.faint], ['ep_raw', 'Franka’s targets, unquantised', hexA(C.task, 0.55)], ['ep0.005', 'EP-cover 5 mm', C.task]];
  const lg = document.createElement('div'); lg.className = 'legend'; lg.innerHTML = conds.map(c => `<span><i style="background:${c[2]}"></i>${c[1]}</span>`).join(''); stage.after(lg);
  let T = 0, hov = null, bars = [];
  function draw(){
    const W = S.w, H = S.h, m = {l: 64, r: 16, t: 18, b: 56}; ctx.clearRect(0, 0, W, H); bars = [];
    const sy = lin(0, 1, H - m.b, m.t), gw = (W - m.l - m.r) / arms.length, bw = Math.min(46, gw / 4.4), e = ease(T);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx: v => v, sy, yt: [0, .25, .5, .75, 1].map(v => [v, Math.round(v * 100) + '%']), yl: 'replay success'});
    arms.forEach(([k, lab], ai) => { const cx = m.l + gw * (ai + 0.5), R = E.r3[k]; if (!R) return;
      conds.forEach(([c, , col], ci) => { const v = R.sr[c] * e, x = cx + (ci - 1) * (bw + 6) - bw / 2, y = sy(v);
        ctx.fillStyle = col; rr(ctx, x, y, bw, sy(0) - y, 3); ctx.fill();
        bars.push({x, y, w: bw, arm: lab, c, R, ci});
        if (hov && hov.arm === lab && hov.c === c) { ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; rr(ctx, x, y, bw, sy(0) - y, 3); ctx.stroke(); } });
      txt(ctx, lab, cx, H - m.b + 18, {align:'center', size:12, color:C.ink2, w:500});
      const d = E.r4 && E.r4[k]; if (d) txt(ctx, d['ep0.005'].success ? 'drawer opens with EP-cover' : `drawer short: ${Math.round(d['ep0.005'].drawer_open_max_mm)} mm (deltas ${Math.round(d.delta_raw.drawer_open_max_mm)} mm)`, cx, H - m.b + 34, {align:'center', size:10.5, color:C.faint}); });
  }
  stage.addEventListener('mousemove', ev => { const b = stage.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
    hov = bars.find(q => x >= q.x && x <= q.x + q.w && y >= q.y - 4) || null; draw();
    if (hov) { const n = hov.R.n, k = Math.round(hov.R.sr[hov.c] * n);
      tip.show(hov.x + hov.w / 2, hov.y - 8, `<b>${hov.arm}: ${conds[hov.ci][1]}</b><br>${k} of ${n} demonstrations succeed` + (hov.c !== 'delta_raw' ? `<br>vs recorded deltas: ${hov.R[hov.c].delta_pt >= 0 ? '+' : ''}${hov.R[hov.c].delta_pt} pt` : '')); }
    else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1200, t => { T = t; draw(); }));
});
