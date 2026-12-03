// X1: why EP-cover needs half the bits (a covering code pays for path length); X2: the drawer push under EP-cover, step by step.

function htxt(ctx, s, x, y, o){ // text with a white halo, for labels drawn over point clouds
  o = o || {}; ctx.font = `${o.w||400} ${o.size||12}px ${FONT}`; ctx.textAlign = o.align || 'left'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); txt(ctx, s, x, y, o); }

// ---------- X1: three paths of one demonstration, and tokens against path length ----------
fig('fig-anatomy', (root, stage) => {
  const X = D.x1; if (!X) { pendingBox(stage, 'Path analysis not built yet.'); return; }
  const S = canvasIn(stage, 2.15, 330), ctx = S.ctx, tip = tipFor(stage);
  const P = {cmd: X.paths.cmd_integral, ep: X.paths.ep_target, hand: X.paths.hand};
  const col = {cmd: C.faint, ep: C.task, hand: C.ink};
  const lab = {cmd: 'Integrated commands (what the command cover encodes)', ep: 'Equilibrium-point targets (what EP-cover encodes)', hand: 'The hand'};
  let zoom = 'full', T = 0, hov = null, meds = [];
  const ctl = root.querySelector('.ctrl');
  seg(ctl, [['full', 'Whole command path'], ['hand', 'Hand scale']], zoom, k => { zoom = k; draw(); });
  const lg = document.createElement('div'); lg.className = 'legend';
  lg.innerHTML = ['cmd', 'ep', 'hand'].map(k => `<span><i style="background:${col[k]}"></i>${lab[k]}</span>`).join('') + '<span><i style="background:transparent;border:1.5px solid #6b7280;border-radius:50%"></i>one token</span>';
  stage.after(lg);
  const cols = X.cols, iL = {cmd: cols.indexOf('L_cmd_mm'), ep: cols.indexOf('L_ep_mm')}, iT = {cmd: cols.indexOf('tok_cmd'), ep: cols.indexOf('tok_ep')};
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  function draw(){
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H);
    const split = Math.round(W * 0.52), e = ease(T);
    // ---- left: side view (x, z) of episode 399, equal aspect
    const m = {l: 14, r: 14, t: 26, b: 30}, x0 = m.l, x1 = split - 24, y0 = m.t, y1 = H - m.b;
    const pts = zoom === 'full' ? P.cmd.concat(P.hand) : P.hand.concat(P.ep);
    let ax = [1e9, -1e9], az = [1e9, -1e9]; pts.forEach(p => { ax[0] = Math.min(ax[0], p[0]); ax[1] = Math.max(ax[1], p[0]); az[0] = Math.min(az[0], p[2]); az[1] = Math.max(az[1], p[2]); });
    const pad = zoom === 'full' ? 60 : 25, s = Math.min((x1 - x0) / (ax[1] - ax[0] + 2 * pad), (y1 - y0) / (az[1] - az[0] + 2 * pad));
    const cx = (x0 + x1) / 2 - s * (ax[0] + ax[1]) / 2, cz = (y0 + y1) / 2 + s * (az[0] + az[1]) / 2;
    const X2 = p => [cx + s * p[0], cz - s * p[2]];
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0 - 18, x1 - x0, y1 - y0 + 36); ctx.clip();
    const n = Math.max(2, Math.round(e * X.ex.T));
    ['cmd', 'ep', 'hand'].forEach(k => { const Q = P[k]; ctx.strokeStyle = col[k]; ctx.lineWidth = k === 'hand' ? 2.4 : 1.8; ctx.setLineDash(k === 'cmd' ? [5, 4] : []);
      ctx.beginPath(); Q.slice(0, n + 1).forEach((p, i) => { const [u, v] = X2(p); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.stroke(); ctx.setLineDash([]); });
    // token positions on the two encoded paths
    [['cmd', 0], ['ep', -1]].forEach(([k, off]) => { ctx.strokeStyle = hexA(col[k] === C.faint ? C.muted : col[k], 0.8); ctx.lineWidth = 1;
      X.ex.token_frames[k].forEach(f => { const i = clamp(f + off, 0, P[k].length - 1); if (i > n) return; const [u, v] = X2(P[k][i]); ctx.beginPath(); ctx.arc(u, v, 2.6, 0, 7); ctx.stroke(); }); });
    const [hu, hv] = X2(P.hand[0]); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(hu, hv, 4, 0, 7); ctx.fill();
    txt(ctx, 'start', hu + 7, hv - 6, {size: 10.5, color: C.ink2});
    ctx.restore();
    // scale bar
    const bar = zoom === 'full' ? 500 : 100; ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0 + 6, y1 + 14); ctx.lineTo(x0 + 6 + bar * s, y1 + 14); ctx.stroke();
    txt(ctx, `${bar} mm`, x0 + 10 + bar * s, y1 + 18, {size: 10.5, color: C.muted});
    txt(ctx, `Episode ${X.ex.episode}, side view (x–z). Tokens: ${X.ex.tokens.cmd} command vs ${X.ex.tokens.ep} EP`, x0, 14, {size: 11.5, color: C.ink2, w: 500});
    // ---- right: tokens per window vs translation path (log x)
    const r = {l: split + 50, r: W - 14, t: 26, b: H - 46};
    const sx = logS(20, 4000, r.l, r.r), sy = lin(0, 110, r.b, r.t);
    axes(ctx, r.l, r.t, r.r, r.b, {sx, sy, xt: [[30, '30'], [100, '100'], [300, '300'], [1000, '1k'], [3000, '3k']], yt: [0, 25, 50, 75, 100].map(v => [v, v]),
      xl: 'translation path per 32-step window (mm, log)', yl: 'tokens per window'});
    const hm = X.all.median_L_hand; ctx.strokeStyle = hexA(C.ink, 0.5); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(sx(hm), r.t); ctx.lineTo(sx(hm), r.b); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, "hand's own path", sx(hm) + 4, r.t + 10, {size: 10.5, color: C.ink2});
    ['cmd', 'ep'].forEach(k => { ctx.fillStyle = hexA(k === 'cmd' ? C.muted : C.task, 0.18 * e + 0.02);
      X.points.forEach(p => { const L = p[iL[k]]; if (L < 20) return; ctx.beginPath(); ctx.arc(sx(Math.min(L, 4000)), sy(Math.min(p[iT[k]], 110)), 2.1, 0, 7); ctx.fill(); }); });
    meds = ['cmd', 'ep'].map(k => ({k, L: X.all['median_L_' + k], t: X.all['median_tok_' + k]}));
    const [a, b] = meds; ctx.strokeStyle = hexA(C.task, 0.55); ctx.lineWidth = 2;
    const ax0 = sx(a.L), ay0 = sy(a.t), bx = lerp(ax0, sx(b.L), e), by = lerp(ay0, sy(b.t), e);
    ctx.beginPath(); ctx.moveTo(ax0, ay0); ctx.lineTo(bx, by); ctx.stroke();
    meds.forEach((q, i) => { const x = i ? bx : ax0, y = i ? by : ay0; q.x = x; q.y = y; ctx.fillStyle = i ? C.task : '#fff'; ctx.strokeStyle = i ? C.task : C.muted; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, hov === q ? 7 : 5.5, 0, 7); ctx.fill(); ctx.stroke(); });
    htxt(ctx, `median: ${Math.round(a.L)} mm, ${a.t} tokens`, sx(a.L) - 6, sy(a.t) - 12, {size: 10.5, color: C.muted, align: 'right'});
    if (e > 0.9) htxt(ctx, `median: ${Math.round(b.L)} mm, ${b.t} tokens`, sx(b.L) - 10, sy(b.t) + 22, {size: 10.5, color: C.task, align: 'right'});
  }
  stage.addEventListener('mousemove', ev => { const bb = stage.getBoundingClientRect(), x = ev.clientX - bb.left, y = ev.clientY - bb.top;
    hov = meds.find(q => Math.hypot(x - q.x, y - q.y) < 12) || null; draw();
    if (hov) { const k = hov.k, A = X.all; tip.show(hov.x, hov.y - 10, k === 'cmd'
      ? `<b>Command cover</b><br>median window: ${Math.round(A.median_L_cmd)} mm of commanded path, ${A.median_tok_cmd} tokens<br>commanded path = ${A.sum_ratio_L_cmd_over_hand}× the hand's`
      : `<b>EP-cover</b><br>median window: ${Math.round(A.median_L_ep)} mm of target path, ${A.median_tok_ep} tokens<br>target path = ${A.sum_ratio_L_ep_over_hand}× the hand's; tokens ×${A.token_ratio_ep_over_cmd.toFixed(2)}`); }
    else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(2200, t => { T = t; draw(); }));
});

// ---------- X2: the drawer push, recorded commands vs EP-cover ----------
fig('fig-push', (root, stage) => {
  const X = D.x2; if (!X) { pendingBox(stage, 'Push traces not built yet.'); return; }
  const S = canvasIn(stage, 2.0, 360), ctx = S.ctx, tip = tipFor(stage);
  const conds = [['delta_raw', 'Recorded commands', C.muted], ['ep0.005', 'EP-cover, 5 mm', C.task]];
  const rows = [['gap_sent', 'command-to-hand gap (mm)', 70], ['force', 'contact force (N)', 300], ['drawer', 'drawer opening (mm)', 180]];
  const lg = document.createElement('div'); lg.className = 'legend'; lg.innerHTML = conds.map(c => `<span><i style="background:${c[2]}"></i>${c[1]}</span>`).join(''); stage.after(lg);
  let T = 0, hx = null, sx;
  const R = X.tr.delta_raw, n = X.T;
  function draw(){
    const W = S.w, H = S.h, m = {l: 64, r: 18, t: 10, b: 40}; ctx.clearRect(0, 0, W, H);
    sx = lin(0, n - 1, m.l, W - m.r); const ph = (H - m.t - m.b) / rows.length, e = ease(T), k = Math.round(e * (n - 1));
    // contact band from the recorded replay (force > 5 N)
    ctx.fillStyle = hexA(C.force, 0.07); let i0 = null;
    R.force.forEach((f, i) => { const on = f > 5; if (on && i0 === null) i0 = i; if ((!on || i === n - 1) && i0 !== null) { ctx.fillRect(sx(i0), m.t, sx(i) - sx(i0), H - m.t - m.b); i0 = null; } });
    rows.forEach(([key, yl, top], ri) => { const y0 = m.t + ri * ph + 6, y1 = m.t + (ri + 1) * ph - 10, sy = lin(0, top, y1, y0);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; [0, top / 2, top].forEach(v => { ctx.beginPath(); ctx.moveTo(m.l, sy(v)); ctx.lineTo(W - m.r, sy(v)); ctx.stroke(); txt(ctx, String(v), m.l - 8, sy(v) + 4, {align: 'right', size: 10.5, color: C.faint}); });
      txt(ctx, yl, m.l + 6, y0 + 2, {size: 11, color: C.ink2, w: 500});
      conds.forEach(([c, , cc]) => { const v = X.tr[c][key]; ctx.strokeStyle = cc; ctx.lineWidth = c === 'ep0.005' ? 2 : 1.6;
        ctx.beginPath(); for (let i = 0; i <= k; i++) { const y = sy(Math.min(v[i], top)); i ? ctx.lineTo(sx(i), y) : ctx.moveTo(sx(i), y); } ctx.stroke(); });
      if (key === 'force' && e > 0.95) { const s = X.summary['ep0.005'], r = X.summary.delta_raw;
        htxt(ctx, `one impact step: ${Math.round(s.peak_force_N)} N (recorded: ${Math.round(r.peak_force_N)} N)`, sx(s.peak_force_step) - 8, sy(Math.min(s.peak_force_N, top)) + 4, {size: 10.5, color: C.task, align: 'right'});
        htxt(ctx, `impulse: EP ${s.impulse_Ns} vs recorded ${r.impulse_Ns} N·s`, W - m.r - 4, y1 - 4, {size: 10.5, color: C.muted, align: 'right'}); }
    });
    const xt = [0, 25, 50, 75, 100, 125].filter(v => v < n);
    xt.forEach(v => txt(ctx, String(v), sx(v), H - m.b + 16, {align: 'center', size: 10.5, color: C.faint}));
    txt(ctx, 'control step (20 Hz)', (m.l + W - m.r) / 2, H - 6, {align: 'center', size: 12, color: C.muted});
    txt(ctx, 'contact', sx(R.force.findIndex(f => f > 5)) + 4, H - m.b - 4, {size: 10, color: C.force});
    if (hx !== null) { ctx.strokeStyle = hexA(C.ink, 0.35); ctx.beginPath(); ctx.moveTo(sx(hx), m.t); ctx.lineTo(sx(hx), H - m.b); ctx.stroke(); }
  }
  stage.addEventListener('mousemove', ev => { const bb = stage.getBoundingClientRect(), x = ev.clientX - bb.left;
    if (!sx) return; const i = clamp(Math.round(sx.inv(x)), 0, n - 1); hx = i; draw();
    const v = c => X.tr[c]; tip.show(sx(i), 30, `<b>step ${i}</b><br>` + conds.map(([c, l]) => `${l}: gap ${v(c).gap_sent[i]} mm · ${v(c).force[i]} N · drawer ${v(c).drawer[i]} mm`).join('<br>')); });
  stage.addEventListener('mouseleave', () => { hx = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(2600, t => { T = t; draw(); }));
});

// ---------- D1: where the policy is unsure (per-token entropy along live rollouts) ----------
fig('fig-entropy', (root, stage) => {
  const X = D.d1; if (!X) return;
  const ctl = root.querySelector('.ctrl');
  const S = canvasIn(stage, 1.55, 470), ctx = S.ctx, tip = tipFor(stage);
  const labs = {success: 'Success', contact_failure: 'Failure at contact', other: 'Failure (pick and place)'};
  let ei = 0, hx = null, T = 0, rows = [];
  seg(ctl, X.episodes.map((e, i) => [i, labs[e.label] || e.label]), 0, k => { ei = +k; hx = null; draw(); });
  const imgs = X.episodes.map(e => { const im = new Image(); im.onload = () => draw(); im.src = e.sprite.src; return im; });
  function draw(){
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H); const e = ease(T);
    const topH = Math.round(H * 0.46), split = Math.round(W * 0.58);
    // ---- forest: contact minus no-contact, bits per frame (phase-adjusted)
    const f = {l: 200, r: split - 20, t: 30, b: topH - 50}, sx = lin(-1.2, 1.2, f.l, f.r);
    txt(ctx, 'Entropy while the gripper touches something, minus elsewhere (bits per frame)', 0, 14, {size: 11.5, color: C.ink2, w: 600});
    ctx.strokeStyle = C.line; [-1, -0.5, 0, 0.5, 1].forEach(v => { ctx.beginPath(); ctx.moveTo(sx(v), f.t - 4); ctx.lineTo(sx(v), f.b + 4); ctx.stroke(); txt(ctx, (v > 0 ? '+' : '') + v, sx(v), f.b + 18, {align: 'center', size: 10.5, color: C.faint}); });
    ctx.strokeStyle = hexA(C.ink, 0.5); ctx.beginPath(); ctx.moveTo(sx(0), f.t - 6); ctx.lineTo(sx(0), f.b + 6); ctx.stroke();
    const rh = (f.b - f.t) / X.forest.length; rows = [];
    X.forest.forEach((g, i) => { const y = f.t + rh * (i + 0.5), col = g.ci95[1] < 0 ? C.task : g.ci95[0] > 0 ? C.joint : C.muted;
      txt(ctx, `${g.label} (${g.n})`, f.l - 10, y + 4, {align: 'right', size: 11.5, color: i ? C.ink2 : C.ink, w: i ? 400 : 600});
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx(g.ci95[0] * e), y); ctx.lineTo(sx(g.ci95[1] * e), y); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx(g.paired_diff * e), y, 5, 0, 7); ctx.fill(); rows.push({y, g}); });
    txt(ctx, '← more certain in contact', sx(-0.08), f.b + 36, {align: 'right', size: 10.5, color: C.task});
    txt(ctx, 'less certain in contact →', sx(0.08), f.b + 36, {size: 10.5, color: C.joint});
    // ---- chunk position bars
    const b = {l: split + 40, r: W - 8, t: 30, b: topH - 50}, by = lin(0, 12, b.b, b.t), bw = (b.r - b.l) / X.phase_bits.length;
    txt(ctx, 'Bits per frame by position in the 16-step chunk', split + 4, 14, {size: 11.5, color: C.ink2, w: 600});
    [0, 4, 8, 12].forEach(v => { ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(b.l, by(v)); ctx.lineTo(b.r, by(v)); ctx.stroke(); txt(ctx, String(v), b.l - 6, by(v) + 4, {align: 'right', size: 10.5, color: C.faint}); });
    X.phase_bits.forEach((v, i) => { ctx.fillStyle = i === 0 ? C.task : hexA(C.task, 0.35); rr(ctx, b.l + i * bw + 1.5, by(v * e), bw - 3, by(0) - by(v * e), 2); ctx.fill(); });
    txt(ctx, 'step 1', b.l + bw / 2, b.b + 16, {align: 'center', size: 10.5, color: C.faint}); txt(ctx, '16', b.r - bw / 2, b.b + 16, {align: 'center', size: 10.5, color: C.faint});
    // ---- one episode: entropy trace with contact shading, and the frame under the cursor
    const E = X.episodes[ei], n = E.T, im = imgs[ei], sp = E.sprite;
    const p = {l: 40, r: W - 8, t: topH + 30, b: H - 26}, fw = Math.min(170, (p.r - p.l) * 0.3), tl = p.l, tr = p.r - fw - 18;
    const tx = lin(0, n - 1, tl, tr), ty = lin(0, 16, p.b, p.t);
    txt(ctx, `${E.language} · ${E.success ? 'success' : 'failure'}`, 0, topH + 14, {size: 11.5, color: C.ink2, w: 600});
    ctx.fillStyle = hexA(C.force, 0.1); let i0 = null;
    E.c.forEach((c, i) => { if (c && i0 === null) i0 = i; if ((!c || i === n - 1) && i0 !== null) { ctx.fillRect(tx(i0), p.t, tx(i) - tx(i0), p.b - p.t); i0 = null; } });
    [0, 8, 16].forEach(v => { ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(tl, ty(v)); ctx.lineTo(tr, ty(v)); ctx.stroke(); txt(ctx, String(v), tl - 6, ty(v) + 4, {align: 'right', size: 10.5, color: C.faint}); });
    ctx.strokeStyle = hexA(C.task, 0.35); ctx.lineWidth = 1; ctx.beginPath(); let started = false;
    E.H.forEach((v, i) => { if (v === null) { started = false; return; } const x = tx(i), y = ty(Math.min(v, 16)); started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true; }); ctx.stroke();
    // centred 16-step mean: one chunk, so the chunk-start spikes average out
    ctx.strokeStyle = C.task; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let i = 0; i < n; i++) { const w = E.H.slice(Math.max(0, i - 8), Math.min(n, i + 8)).filter(v => v !== null); if (!w.length) continue; const m = w.reduce((a, v) => a + v, 0) / w.length; i ? ctx.lineTo(tx(i), ty(m)) : ctx.moveTo(tx(i), ty(m)); } ctx.stroke();
    txt(ctx, 'bits per frame (thin: each frame; thick: one-chunk mean)', tl, p.t - 4, {size: 10.5, color: C.faint}); txt(ctx, 'shaded: gripper in contact', tr, p.t - 4, {size: 10.5, color: C.force, align: 'right'});
    txt(ctx, 'control step', (tl + tr) / 2, H - 6, {align: 'center', size: 11, color: C.muted});
    const step = hx === null ? 0 : hx, fi = Math.min(sp.frames - 1, Math.floor(step / (sp.step[1] - sp.step[0])));
    if (im.complete && im.naturalWidth) { const sx0 = (fi % sp.cols) * sp.px, sy0 = Math.floor(fi / sp.cols) * sp.px, fx = p.r - fw, fy = p.t;
      ctx.drawImage(im, sx0, sy0, sp.px, sp.px, fx, fy, fw, fw); ctx.strokeStyle = C.line; ctx.strokeRect(fx, fy, fw, fw);
      txt(ctx, `step ${sp.step[fi]}`, fx + 4, fy + fw + 14, {size: 10.5, color: C.muted}); }
    if (hx !== null) { ctx.strokeStyle = hexA(C.ink, 0.4); ctx.beginPath(); ctx.moveTo(tx(hx), p.t); ctx.lineTo(tx(hx), p.b); ctx.stroke(); }
    S._t = {tx, tl, tr, top: p.t, n};
  }
  stage.addEventListener('mousemove', ev => { const bb = stage.getBoundingClientRect(), x = ev.clientX - bb.left, y = ev.clientY - bb.top, t = S._t;
    const r = rows.find(q => Math.abs(q.y - y) < 10 && x < S.w * 0.58);
    if (r) { tip.show(x, r.y - 10, `<b>${r.g.label}</b><br>${r.g.n} episodes, ${Math.round(r.g.sr * 100)}% success<br>contact minus elsewhere: ${r.g.paired_diff > 0 ? '+' : ''}${r.g.paired_diff.toFixed(2)} bits [${r.g.ci95.map(v => v.toFixed(2)).join(', ')}]`); return; }
    tip.hide();
    if (t && y > t.top && x >= t.tl && x <= t.tr) { hx = clamp(Math.round((x - t.tl) / (t.tr - t.tl) * (t.n - 1)), 0, t.n - 1); draw(); } });
  stage.addEventListener('mouseleave', () => { tip.hide(); });
  S.onResize = draw; draw(); onView(stage, () => tween(1200, t => { T = t; draw(); }));
});

// ---------- E1: the Franka-trained cover_eef policy, closed loop on other arms (development half) ----------
fig('fig-crossarm', (root, stage) => {
  const X = D.e1; if (!X) return;
  const ctl = root.querySelector('.ctrl');
  const SU = [['libero_spatial', 'Spatial'], ['libero_object', 'Object'], ['libero_goal', 'Goal'], ['libero_10', 'Long']];
  const ARMS = [['Franka', C.ink], ['UR5e', C.arms[0]], ['IIWA', C.arms[1]], ['Kinova3', C.arms[3]]];
  const wil = (k, n) => { if (!n) return null; const z = 1.959964, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n); return [(c - h) / d, (c + h) / d]; };
  const cell = (arm, s) => {
    if (arm === 'Franka') { const f = (X.franka_reference.suites || {})[s]; if (!f || f.success_rate == null) return null; const k = Math.round(f.success_rate * f.n); return {k, n: f.n, sr: k / f.n, ci: wil(k, f.n), tasks: f.tasks}; }
    const a = X.arms[arm], v = a && a.suites[s]; return v && v.status === 'done' ? {k: v.successes, n: v.n, sr: v.success_rate, ci: v.wilson95, tasks: v.tasks} : null; };
  const pooled = arm => { const cs = SU.map(([s]) => cell(arm, s)); if (cs.some(c => !c)) return null; const k = cs.reduce((a, c) => a + c.k, 0), n = cs.reduce((a, c) => a + c.n, 0); return {k, n, sr: k / n, ci: wil(k, n)}; };
  const pct = v => Math.round(v * 100) + '%';
  let mode = 'suite', T = 0, hov = null, marks = [];
  seg(ctl, [['suite', 'By suite'], ['task', 'By task']], 'suite', k => { mode = k; hov = null; tip.hide(); draw(); });
  const S = canvasIn(stage, 2.15, 340), ctx = S.ctx, tip = tipFor(stage);
  function legend(x0, y0){
    ARMS.forEach(([a, col], i) => { const y = y0 + i * 40, p = pooled(a);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0 + 5, y - 4, 5, 0, 7); ctx.fill();
      txt(ctx, a + (a === 'Franka' ? ' (trained on)' : ''), x0 + 16, y, {size: 12, color: C.ink, w: 600});
      txt(ctx, p ? `all four suites ${pct(p.sr)}` : (X.arms[a] && X.arms[a].exists ? 'running' : 'not run'), x0 + 16, y + 15, {size: 11, color: p ? C.ink2 : C.faint}); });
  }
  function bySuite(){
    const W = S.w, H = S.h, e = ease(T), p = {l: 48, r: W - 170, t: 16, b: H - 40}, sy = lin(0, 1, p.b, p.t);
    const groups = SU.concat([['all', 'All four']]), gw = (p.r - p.l) / groups.length;
    [0, 0.25, 0.5, 0.75, 1].forEach(v => { ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.l, sy(v)); ctx.lineTo(p.r, sy(v)); ctx.stroke(); txt(ctx, pct(v), p.l - 8, sy(v) + 4, {align: 'right', size: 10.5, color: C.faint}); });
    ctx.save(); ctx.translate(12, (p.t + p.b) / 2); ctx.rotate(-Math.PI / 2); txt(ctx, 'success rate', 0, 0, {align: 'center', size: 11.5, color: C.muted}); ctx.restore();
    marks = [];
    groups.forEach(([s, lab], gi) => { const cx = p.l + gw * (gi + 0.5);
      if (gi === groups.length - 1) { ctx.strokeStyle = C.line; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(p.l + gw * gi, p.t); ctx.lineTo(p.l + gw * gi, p.b); ctx.stroke(); ctx.setLineDash([]); }
      txt(ctx, lab, cx, p.b + 20, {align: 'center', size: 12, color: C.ink2, w: gi === groups.length - 1 ? 600 : 400});
      ARMS.forEach(([a, col], ai) => { const x = cx + (ai - 1.5) * Math.min(18, gw / 5), c = s === 'all' ? pooled(a) : cell(a, s);
        if (!c) { ctx.strokeStyle = C.faint; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, p.b - 6, 3.5, 0, 7); ctx.stroke(); marks.push({x, y: p.b - 6, a, s: lab, c: null}); return; }
        const y = sy(c.sr * e);
        if (c.ci) { ctx.strokeStyle = hexA(col, 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, sy(c.ci[0] * e)); ctx.lineTo(x, sy(c.ci[1] * e)); ctx.stroke(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, hov && hov.a === a && hov.s === lab ? 6.5 : 5, 0, 7); ctx.fill();
        marks.push({x, y, a, s: lab, c}); }); });
    legend(W - 150, p.t + 18);
  }
  function byTask(){
    const W = S.w, H = S.h, e = ease(T), p = {l: 70, r: W - 8, t: 26, b: H - 40}, gap = 10, nt = 10;
    const cw = (p.r - p.l - gap * 3) / (SU.length * nt), rh = (p.b - p.t) / ARMS.length;
    marks = [];
    SU.forEach(([s, lab], si) => { const x0 = p.l + si * (nt * cw + gap); txt(ctx, lab, x0 + nt * cw / 2, p.t - 10, {align: 'center', size: 11.5, color: C.ink2, w: 600});
      ARMS.forEach(([a, col], ai) => { const c = cell(a, s), y = p.t + ai * rh;
        if (si === 0) txt(ctx, a, p.l - 8, y + rh / 2 + 4, {align: 'right', size: 11.5, color: C.ink, w: ai ? 400 : 600});
        for (let t = 0; t < nt; t++) { const x = x0 + t * cw, v = c && c.tasks && c.tasks[String(t)];
          if (!v) { ctx.fillStyle = C.wash; ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2); marks.push({x: x + cw / 2, y: y + rh / 2, a, s: `${lab} task ${t + 1}`, c: null, box: [x, y, cw, rh]}); continue; }
          ctx.fillStyle = hexA(C.task, 0.08 + 0.92 * v.success_rate * e); ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
          if (cw >= 22) txt(ctx, String(Math.round(v.success_rate * 100)), x + cw / 2, y + rh / 2 + 4, {align: 'center', size: 10, color: v.success_rate > 0.55 ? '#fff' : C.ink2});
          const k = v.successes != null ? v.successes : Math.round(v.success_rate * v.n);
          marks.push({x: x + cw / 2, y: y + rh / 2, a, s: `${lab} task ${t + 1}`, c: {k, n: v.n, sr: v.success_rate, ci: wil(k, v.n)}, box: [x, y, cw, rh]}); } }); });
    txt(ctx, 'Cell: success rate (%) over 25 development episodes of one task. Blank: not run yet.', p.l, p.b + 22, {size: 11, color: C.faint});
  }
  function draw(){ ctx.clearRect(0, 0, S.w, S.h); mode === 'suite' ? bySuite() : byTask(); }
  S.cv.addEventListener('mousemove', ev => { const r = S.cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
    let best = null, bd = 1e9; marks.forEach(m => { const d = m.box ? (mx >= m.box[0] && mx < m.box[0] + m.box[2] && my >= m.box[1] && my < m.box[1] + m.box[3] ? 0 : 1e9) : Math.hypot(mx - m.x, my - m.y); if (d < bd) { bd = d; best = m; } });
    if (!best || bd > 14) { if (hov) { hov = null; tip.hide(); draw(); } return; }
    hov = best; draw();
    tip.show(best.x + 12, best.y - 10, best.c ? `<b>${best.a}</b> · ${best.s}<br>${best.c.k}/${best.c.n} = ${pct(best.c.sr)}` + (best.c.ci ? `<br>95% CI ${pct(best.c.ci[0])}–${pct(best.c.ci[1])}` : '') : `<b>${best.a}</b> · ${best.s}<br>not finished`); });
  S.cv.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw();
  onView(stage, () => tween(900, t => { T = t; draw(); }));
});
