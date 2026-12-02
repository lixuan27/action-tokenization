// Force, failure and token-order figures.

// ---------- Drawer vs free space replay on four arms: recorded command / achieved pose / achieved pose + force gap ----------
fig('fig-drawer', (root, stage, ctrl) => {
  const S = canvasIn(stage, 2.15, 300), ctx = S.ctx, R = D.drawer_replay, tip = tipFor(stage); let T = 0;
  const tasks = [['bowl_freespace', 'Free space: put the bowl on the plate'], ['drawer_middle', 'Contact: open the middle drawer'], ['drawer_top_bowl', 'Contact: open the top drawer, put the bowl in']];
  const arms = [['franka', 'Franka'], ['ur5e', 'UR5e'], ['iiwa', 'IIWA'], ['kinova3', 'Kinova']];
  const modes = [['raw', 'recorded command', C.faint], ['ach_d3', 'achieved pose only', C.joint], ['achF_d3F', 'achieved pose + force gap', C.task]];
  const lg = document.createElement('div'); lg.className = 'legend'; lg.innerHTML = modes.map(([k, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join(''); ctrl.appendChild(lg);
  const hit = [];
  function draw(){ const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H); hit.length = 0;
    const pw = (W - 40) / 3, m = {t: 34, b: 34}, sy = lin(0, 1, H - m.b, m.t + 10);
    tasks.forEach(([tk, title], ti) => { const x0 = 20 + ti * pw + 16, x1 = 20 + (ti + 1) * pw - 16;
      txt(ctx, title, x0, 16, {size:12.5, color: ti ? C.ink : C.ink2, w:600});
      [0, .5, 1].forEach(v => { ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x0, sy(v)); ctx.lineTo(x1, sy(v)); ctx.stroke(); if (!ti) txt(ctx, Math.round(v * 100) + '%', x0 - 4, sy(v) + 4, {align:'right', size:10, color:C.faint}); });
      const gw = (x1 - x0) / arms.length;
      arms.forEach(([ak, an], ai) => { const gx = x0 + ai * gw; txt(ctx, an, gx + gw / 2, H - m.b + 16, {align:'center', size:11, color:C.muted});
        modes.forEach(([mk, ml, col], mi) => { const v = R[tk].arms[ak][mk] * ease(clamp(T * 1.6 - mi * 0.25, 0, 1)); const bw = gw * 0.22, bx = gx + gw * 0.15 + mi * bw * 1.05;
          rr(ctx, bx, sy(v), bw, Math.max(1, sy(0) - sy(v)), 3); ctx.fillStyle = col; ctx.fill();
          hit.push({x: bx, y: sy(v), w: bw, h: sy(0) - sy(v), s: `<b>${an}</b> · ${ml}<br>${title.split(': ')[1]}<br>${Math.round(100 * R[tk].arms[ak][mk])}% of ${R[tk].n} demos`}); }); }); });
  }
  stage.addEventListener('mousemove', e => { const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const h = hit.find(r => x >= r.x && x <= r.x + r.w && y >= r.y - 6 && y <= r.y + r.h); h ? tip.show(x, y, h.s) : tip.hide(); });
  stage.addEventListener('mouseleave', () => tip.hide());
  S.onResize = draw; draw(); onView(stage, () => tween(1600, t => { T = t; draw(); }));
});

// ---------- The gap is a force: finger force vs added pull, one line per controller stiffness ----------
fig('fig-dose', (root, stage) => {
  const S = canvasIn(stage, 2.2, 260), ctx = S.ctx, G = D.dose, tip = tipFor(stage); let T = 0, hov = null;
  const kps = [...new Set(G.map(g => g.kp_mult))].sort((a, b) => a - b), ds = [...new Set(G.map(g => g.delta_mm))].sort((a, b) => a - b);
  const cols = ['#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a'];
  const val = (k, d) => (G.find(g => g.kp_mult === k && g.delta_mm === d) || {}).contact_force_p90_n;
  function draw(){ const W = S.w, H = S.h, m = {l: 64, r: 120, t: 16, b: 46}; ctx.clearRect(0, 0, W, H);
    const sx = lin(0, 40, m.l, W - m.r), sy = lin(0, 160, H - m.b, m.t);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx, sy, xt: ds.map(d => [d, d + ' mm']), yt: [0, 40, 80, 120, 160].map(v => [v, v + ' N']), xl: 'gap between command and hand (mm)', yl: 'finger contact force (p90)'});
    kps.forEach((k, i) => { const n = Math.max(1, Math.floor(ease(clamp(T * 1.5 - i * 0.15, 0, 1)) * ds.length));
      ctx.strokeStyle = cols[i]; ctx.lineWidth = hov === i ? 3.4 : 2.4; ctx.beginPath(); ds.slice(0, n).forEach((d, j) => { const x = sx(d), y = sy(val(k, d)); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      ds.slice(0, n).forEach(d => { ctx.fillStyle = '#fff'; ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(sx(d), sy(val(k, d)), 3.2, 0, 7); ctx.fill(); ctx.stroke(); });
      if (n === ds.length) txt(ctx, `stiffness ×${k}`, sx(40) + 10, sy(val(k, 40)) + 4, {size:12, color:cols[i], w:600}); });
  }
  stage.addEventListener('mousemove', e => { const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; const W = S.w, H = S.h;
    const sx = lin(0, 40, 64, W - 120), sy = lin(0, 160, H - 46, 16); let best = null, bd = 18;
    kps.forEach((k, i) => ds.forEach(d => { const dd = Math.hypot(x - sx(d), y - sy(val(k, d))); if (dd < bd) { bd = dd; best = [i, k, d]; } }));
    hov = best ? best[0] : null; draw(); best ? tip.show(x, y, `stiffness ×${best[1]}, gap ${best[2]} mm<br>finger force ${val(best[1], best[2]).toFixed(1)} N`) : tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1500, t => { T = t; draw(); }));
});

// ---------- Failure anatomy of the best policy (200 traced episodes) ----------
fig('fig-fail', (root, stage) => {
  const S = canvasIn(stage, 2.6, 220), ctx = S.ctx, F = D.failures, tip = tipFor(stage); let T = 0;
  const cats = [['ok', 'success', '#e2e8f0'], ['contact_stall_object', 'stalls while touching the object', C.force], ['repeated_grasp_slip', 'grasp slips, re-grasps', '#f59e0b'],
    ['never_grasped', 'never closes on the object', C.violet], ['late_subgoal_timeout', 'runs out of time late', C.faint], ['stagnation_freeze', 'freezes in free space', C.ink2]];
  const eps = []; Object.values(F.suites).forEach(s => Object.values(s.per_task).forEach(pt => { for (let i = 0; i < pt.ok; i++) eps.push('ok');
    Object.entries(pt.fail_cats).forEach(([k, n]) => { for (let i = 0; i < n; i++) eps.push(k); }); }));
  const order = cats.map(c => c[0]); eps.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const counts = Object.fromEntries(order.map(k => [k, eps.filter(e => e === k).length]));
  let boxes = [];
  function draw(){ const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H); boxes = [];
    const cols = 25, rows = Math.ceil(eps.length / cols), lw = 250, s = Math.min((W - lw - 30) / cols, (H - 20) / rows), g = s * 0.16;
    eps.forEach((k, i) => { const c = cats.find(x => x[0] === k), x = 10 + (i % cols) * s, y = 10 + Math.floor(i / cols) * s, a = ease(clamp(T * 2.2 - i / eps.length, 0, 1));
      rr(ctx, x + g / 2, y + g / 2, s - g, s - g, 3); ctx.fillStyle = hexA(c[2], 0.25 + 0.75 * a); ctx.fill(); boxes.push({x, y, s, k}); });
    let ly = 22; cats.forEach(([k, l, col]) => { const lx = W - lw + 10; rr(ctx, lx, ly - 10, 12, 12, 3); ctx.fillStyle = col; ctx.fill();
      txt(ctx, `${l}`, lx + 20, ly, {size:12.5, color:C.ink2}); txt(ctx, String(counts[k]), W - 8, ly, {align:'right', size:12.5, color:C.ink, w:600}); ly += 24; });
    txt(ctx, `${eps.length} traced episodes (LIBERO goal and long, dev half)`, W - lw + 10, ly + 12, {size:11.5, color:C.muted});
  }
  S.onResize = draw; draw(); onView(stage, () => tween(1800, t => { T = t; draw(); }));
});

// ---------- Token order: what a prefix of the tokens already says ----------
fig('fig-prefix', (root, stage, ctrl) => {
  const S = canvasIn(stage, 2.2, 280), ctx = S.ctx, P = D.prefix; let bi = 6, auto = true;
  const names = [['Cover (EEF)', 'Cover · causal in time', C.task], ['OAT', 'OAT · coarse to fine', C.teal], ['FAST', 'FAST · frequency', C.joint], ['Bin256', 'Bins · per step', C.faint]];
  const sl = slider(ctrl, 0, P.budgets.length - 1, 1, bi, v => `${P.budgets[v]}% of tokens`, v => { bi = v; auto = false; });
  const play = document.createElement('button'); play.className = 'btn'; play.textContent = 'Play'; play.onclick = () => auto = true; ctrl.appendChild(play);
  const isVis = visible(stage); let cur = {};
  loop(now => { if (!isVis()) return; if (auto) { const k = Math.floor(now / 1100) % (P.budgets.length + 2); bi = Math.min(k, P.budgets.length - 1); sl.el.value = bi; sl.el.nextSibling.textContent = P.budgets[bi] + '% of tokens'; }
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H); const pw = W / names.length;
    const gt = P.gt; const allx = gt.map(p => p[1]), ally = gt.map(p => p[2]);
    const bx = [Math.min(...allx) - 60, Math.max(...allx) + 60], by = [Math.min(...ally) - 60, Math.max(...ally) + 60];
    names.forEach(([k, lab, col], ni) => { const ox = ni * pw + 14, w = pw - 28, h = H - 70, sx = lin(bx[0], bx[1], ox, ox + w), sy = lin(by[0], by[1], 40 + h, 40);
      txt(ctx, lab, ox, 20, {size:12.5, color:C.ink, w:600});
      ctx.strokeStyle = C.line; rr(ctx, ox, 34, w, h + 12, 10); ctx.stroke();
      ctx.strokeStyle = hexA(C.ink, 0.25); ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); gt.forEach((p, i) => i ? ctx.lineTo(sx(p[1]), sy(p[2])) : ctx.moveTo(sx(p[1]), sy(p[2]))); ctx.stroke(); ctx.setLineDash([]);
      const mor = P.codecs[k] && P.codecs[k].morph && P.codecs[k].morph[String(P.budgets[bi])];
      if (mor) { const key = k; cur[key] = cur[key] || mor.map(p => p.slice()); cur[key] = cur[key].map((p, i) => p.map((v, j) => lerp(v, mor[i][j], 0.18)));
        ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.beginPath(); cur[key].forEach((p, i) => i ? ctx.lineTo(sx(p[1]), sy(p[2])) : ctx.moveTo(sx(p[1]), sy(p[2]))); ctx.stroke();
        const c = P.codecs[k].curve[bi]; txt(ctx, `executed 16 steps: ${c.mae_first16_mm.toFixed(c.mae_first16_mm < 10 ? 1 : 0)} mm`, ox + 8, 34 + h - 12, {size:11, color:C.ink2, w:500}); txt(ctx, `all 32 steps: ${Math.round(c.mae_full32_mm)} mm`, ox + 8, 34 + h + 3, {size:10.5, color:C.faint}); }
      else txt(ctx, 'no decodable prefix', ox + w / 2, 40 + h / 2, {align:'center', size:12, color:C.faint}); });
  });
});

// ---------- Placeholders for experiments still running ----------
['fig-crossarm', 'fig-entropy'].forEach(id => fig(id, (root, stage) => {
  const key = {'fig-crossarm': 'e1', 'fig-entropy': 'd1'}[id];
  if (!D[key] && !stage.childElementCount) { if (/[?&]draft/.test(location.search)) pendingBox(stage, 'Experiment running — this figure fills in when the measurement lands.'); else root.remove(); }
}));
