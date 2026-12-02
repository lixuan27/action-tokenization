// v2 figures fed by the new CPU/GPU experiments (D.h0, D.a1, ...). Loaded after figs_core.js / figs_force.js.

// ---------- HERO: one demonstration, two vocabularies ----------
// Same LIBERO path. Task-frame tokens promise 5 mm at the hand; joint tokens promise 0.05 rad per joint,
// which the arm turns into a ~5 cm fingertip ball (A1). Fewer tokens, much looser promise.
fig('fig-hero2', (root, stage) => {
  const H0 = D.h0; if (!H0) return;
  const S = canvasIn(stage, 2.3, 320), ctx = S.ctx;
  const P = H0.ee_mm, N = P.length;
  const cen = [0, 1, 2].map(j => (Math.min(...P.map(p => p[j])) + Math.max(...P.map(p => p[j]))) / 2);
  const ext = Math.max(...[0, 1, 2].map(j => Math.max(...P.map(p => p[j])) - Math.min(...P.map(p => p[j]))));
  const Q = P.map(p => p.map((v, j) => (v - cen[j]) / ext));
  const fr95 = D.a1 ? D.a1.arms.franka.p95[D.a1.eps.indexOf(0.05)] : 57;   // fingertip p95 for 0.05 rad on Franka
  const modes = {
    task: {ev: H0.eef_cover.events, col: C.task, r: 5 / ext, label: 'End-effector tokens', promise: 'command within 5 mm per axis', n: H0.eef_cover.n_tok},
    joint: {ev: H0.joint_cover.events, col: C.joint, r: fr95 / ext, label: 'Joint tokens', promise: `joints within 0.05 rad → hand within ~${Math.round(fr95)} mm`, n: H0.joint_cover.n_tok},
  };
  let mode = 'task', userPicked = false;
  const ctl = document.createElement('div'); ctl.className = 'ctrl'; ctl.style.cssText = 'position:absolute;left:18px;top:44px;z-index:2';
  stage.appendChild(ctl);
  seg(ctl, [['task', 'End-effector tokens'], ['joint', 'Joint tokens']], mode, k => { mode = k; userPicked = true; t0 = performance.now(); });
  const isVis = visible(stage); let t0 = performance.now(); const period = 8200;
  const tokAt = ev => { const m = new Map(); ev.forEach(e => m.set(e.f, e)); return m; };
  modes.task.map = tokAt(modes.task.ev); modes.joint.map = tokAt(modes.joint.ev);
  loop(now => {
    if (!isVis()) return;
    let el = now - t0; if (el > period) { t0 = now; el = 0; if (!userPicked) { mode = mode === 'task' ? 'joint' : 'task'; ctl.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', (i === 0) === (mode === 'task'))); } }
    const M = modes[mode]; const W = S.w, Hh = S.h; ctx.clearRect(0, 0, W, Hh);
    const head = Math.floor(easeOut(clamp(el / (period * 0.78), 0, 1)) * (N - 1));
    const yaw = -0.75 + 0.3 * Math.sin(now / 6000), pitch = 0.38, sc = Math.min(W * 0.5, Hh * 1.2) * 0.62, cx = W * 0.56, cy = Hh * 0.46;
    const pr = q => proj3(q, yaw, pitch, sc, cx, cy);
    // floor grid
    ctx.strokeStyle = hexA(C.ink, 0.05); ctx.lineWidth = 1;
    for (let k = -5; k <= 5; k++) { let a = pr([k / 10, -0.5, -0.6]), b = pr([k / 10, 0.5, -0.6]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      a = pr([-0.5, k / 10, -0.6]); b = pr([0.5, k / 10, -0.6]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    ctx.strokeStyle = hexA(C.ink, 0.07); ctx.lineWidth = 2; ctx.beginPath(); Q.forEach((q, i) => { const s = pr([q[0], q[1], -0.6]); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
    // tolerance shapes: cubes (task) or balls (joint), fading with age
    M.ev.forEach(e => { if (e.f > head) return; const q = Q[e.f], age = clamp((head - e.f) / 14, 0, 1), c = pr(q);
      if (mode === 'task') { const r = M.r, cs = []; for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) cs.push(pr([q[0] + dx * r, q[1] + dy * r, q[2] + dz * r]));
        ctx.strokeStyle = hexA(M.col, 0.65 - 0.45 * age); ctx.lineWidth = 1;
        [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(cs[a][0], cs[a][1]); ctx.lineTo(cs[b][0], cs[b][1]); ctx.stroke(); }); }
      else { const rad = M.r * sc; const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], rad);
        g.addColorStop(0, hexA(M.col, 0.16 - 0.1 * age)); g.addColorStop(1, hexA(M.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], rad, 0, 7); ctx.fill();
        ctx.strokeStyle = hexA(M.col, 0.35 - 0.28 * age); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c[0], c[1], rad, 0, 7); ctx.stroke(); } });
    // path
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.4;
    ctx.strokeStyle = hexA(C.ink, 0.1); ctx.beginPath(); Q.forEach((q, i) => { const s = pr(q); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
    ctx.strokeStyle = C.ink; ctx.beginPath(); for (let i = 0; i <= head; i++) { const s = pr(Q[i]); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); } ctx.stroke();
    M.ev.forEach(e => { if (e.f > head) return; const s = pr(Q[e.f]); ctx.fillStyle = M.col; ctx.beginPath(); ctx.arc(s[0], s[1], 2.6, 0, 7); ctx.fill(); });
    const hs = pr(Q[head]); ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hs[0], hs[1], 6, 0, 7); ctx.fill(); ctx.stroke();
    // token ribbon (every token, chips flow left)
    const toks = []; M.ev.forEach(e => { if (e.f <= head) e.tok.forEach(t => toks.push([t, e.f])); });
    const chipW = 34, gap = 4, y0 = Hh - 40, maxC = Math.floor((W - 36) / (chipW + gap)), shown = toks.slice(-maxC);
    shown.forEach(([t, f], k) => { const x = 18 + k * (chipW + gap), fresh = f === head || f === head - 1;
      rr(ctx, x, y0, chipW, 22, 6); ctx.fillStyle = fresh ? M.col : '#fff'; ctx.fill(); ctx.strokeStyle = hexA(M.col, 0.45); ctx.lineWidth = 1; ctx.stroke();
      txt(ctx, String(t), x + chipW / 2, y0 + 15, {align:'center', size:10, color: fresh ? '#fff' : M.col, w:500}); });
    // readouts
    const narrow = W < 620; ctl.style.top = narrow ? '10px' : '44px';
    if (!narrow) txt(ctx, `${H0.task ? H0.task.replace(/_/g, ' ') : 'LIBERO demonstration'} · ${N} control steps at ${H0.hz} Hz`, 18, 26, {size:12, color:C.muted});
    const bx = W - 18, by = narrow ? 70 : 52;
    txt(ctx, String(toks.length), bx, by, {align:'right', size: narrow ? 26 : 34, color:M.col, w:650});
    txt(ctx, `tokens so far (${M.n} in all)`, bx, by + 18, {align:'right', size:11.5, color:C.muted});
    txt(ctx, M.promise, bx, by + 40, {align:'right', size: narrow ? 11.5 : 13, color:C.ink2, w:600});
  });
});

// ---------- TOLERANCE LENS: where a joint tolerance puts the fingertip ----------
fig('fig-lens', (root, stage, ctrl) => {
  const A = D.a1; if (!A) return;
  const S = canvasIn(stage, 1.9, 380), ctx = S.ctx;
  const armIds = ['franka', 'ur5e', 'iiwa', 'kinova3', 'sawyer'].filter(k => A.arms[k]);
  const nm = {franka: 'Franka', ur5e: 'UR5e', iiwa: 'KUKA IIWA', kinova3: 'Kinova Gen3', sawyer: 'Sawyer'};
  let arm = 'franka', ei = A.eps.indexOf(0.05) >= 0 ? A.eps.indexOf(0.05) : 3, T = 1, auto = true;
  seg(ctrl, armIds.map(k => [k, nm[k]]), arm, k => { arm = k; T = 0; tween(700, t => T = t); });
  const sl = slider(ctrl, 0, A.eps.length - 1, 1, ei, v => `joint tolerance ${A.eps[v]} rad`, v => { ei = v; auto = false; T = 0; tween(500, t => T = t); });
  const isVis = visible(stage);
  loop(now => {
    if (!isVis()) return;
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H);
    const L = W * 0.56, pose = A.pose[arm], ek = String(A.eps[ei]), err = pose.err[ek] || [];
    // ---- left: stick arm with the fingertip cloud, true scale, slowly orbiting
    const yaw = -0.9 + 0.35 * Math.sin(now / 5000), pitch = 0.25;
    const raw = pose.links.concat([pose.grip]), mid = [0, 1, 2].map(j => (Math.min(...raw.map(p => p[j])) + Math.max(...raw.map(p => p[j]))) / 2);
    const span = Math.max(...[0, 1, 2].map(j => Math.max(...raw.map(p => p[j])) - Math.min(...raw.map(p => p[j])))), zf = (Math.min(...raw.map(p => p[2])) - mid[2]) / span;
    const pts = raw.map(p => [(p[0] - mid[0]) / span, (p[1] - mid[1]) / span, (p[2] - mid[2]) / span]);
    const sc = Math.min(L, H) * 0.72, cx = L * 0.42, cy = H * 0.52, pr = q => proj3(q, yaw, pitch, sc, cx, cy);
    ctx.strokeStyle = hexA(C.ink, 0.06); ctx.lineWidth = 1;
    for (let k = -4; k <= 4; k++) { let a = pr([k / 8, -0.5, zf]), b = pr([k / 8, 0.5, zf]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      a = pr([-0.5, k / 8, zf]); b = pr([0.5, k / 8, zf]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = hexA(C.ink, 0.85); ctx.lineWidth = 7; ctx.beginPath(); pts.forEach((p, i) => { const s = pr(p); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
    pts.slice(0, -1).forEach(p => { const s = pr(p); ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s[0], s[1], 3.5, 0, 7); ctx.fill(); ctx.stroke(); });
    const g = pts[pts.length - 1], col = C.arms[armIds.indexOf(arm)];
    const k = ease(T);
    err.forEach(e => { const s = pr([g[0] + k * e[0] / 1000 / span, g[1] + k * e[1] / 1000 / span, g[2] + k * e[2] / 1000 / span]); ctx.fillStyle = hexA(C.joint, 0.45); ctx.beginPath(); ctx.arc(s[0], s[1], 1.8, 0, 7); ctx.fill(); });
    const gs = pr(g); ctx.fillStyle = C.task; ctx.beginPath(); ctx.arc(gs[0], gs[1], 3.5, 0, 7); ctx.fill();
    txt(ctx, nm[arm], 14, 24, {size:14, color:C.ink, w:600}); txt(ctx, `${A.arms[arm].dof} joints · true scale`, 14, 42, {size:12, color:C.muted});
    // magnifier: the cloud in mm next to the 5 mm end-effector box
    const mx = L - 92, my = 92, mr = 74; ctx.save(); ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke(); ctx.clip();
    const p95 = A.arms[arm].p95[ei], ms = (mr * 0.8) / Math.max(12, p95 * 1.15);
    err.forEach(e => { const x = e[0] * Math.cos(yaw) - e[1] * Math.sin(yaw); ctx.fillStyle = hexA(C.joint, 0.5); ctx.beginPath(); ctx.arc(mx + k * x * ms, my - k * e[2] * ms, 1.7, 0, 7); ctx.fill(); });
    ctx.strokeStyle = C.task; ctx.lineWidth = 1.6; ctx.strokeRect(mx - 5 * ms, my - 5 * ms, 10 * ms, 10 * ms);
    ctx.restore(); txt(ctx, 'zoom: blue box = ±5 mm', mx, my + mr + 16, {align:'center', size:11, color:C.muted});
    // ---- right: fingertip p95 vs joint tolerance, all arms
    const m = {l: L + 54, r: 18, t: 30, b: 50}, sx = logS(0.004, 0.12, m.l, W - m.r), sy = logS(3, 150, H - m.b, m.t);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx, sy, xt: [[0.005, '0.005'], [0.01, '0.01'], [0.02, '0.02'], [0.05, '0.05'], [0.1, '0.1']], yt: [[5, '5'], [10, '10'], [30, '30'], [100, '100']], xl: 'joint tolerance (rad, log)', yl: 'fingertip error, 95th pct (mm)'});
    ctx.fillStyle = hexA(C.task, 0.1); ctx.fillRect(m.l, sy(5), W - m.r - m.l, H - m.b - sy(5));
    txt(ctx, 'end-effector codec: ≤ 5 mm', W - m.r - 4, sy(5) + 14, {align:'right', size:11, color:C.task, w:600});
    armIds.forEach((a, i) => { const ys = A.arms[a].p95; ctx.strokeStyle = hexA(C.arms[i], a === arm ? 1 : 0.35); ctx.lineWidth = a === arm ? 2.4 : 1.4;
      ctx.beginPath(); A.eps.forEach((e, j) => { const x = sx(e), y = sy(ys[j]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); });
    const cxp = sx(A.eps[ei]), cyp = sy(p95); ctx.strokeStyle = hexA(C.ink, 0.25); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(cxp, H - m.b); ctx.lineTo(cxp, cyp); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cxp, cyp, 5, 0, 7); ctx.fill();
    txt(ctx, `${p95.toFixed(0)} mm`, cxp - 10, cyp - 10, {align:'right', size:15, color:C.ink, w:650});
    txt(ctx, `≈ ${A.arms[arm].amp95[ei].toFixed(2)} mm per mrad`, m.l + 4, m.t - 10, {size:12, color:C.muted});
  });
  if (auto) onView(stage, () => { let i = 0; const steps = [0, 1, 2, 3]; const tick = () => { if (!auto || i >= steps.length) return; sl.set(steps[i++]); auto = true; setTimeout(tick, 900); }; tick(); });
});

// ---------- CONTRACT MATRIX: which clause of the action contract each recent paper addresses ----------
fig('fig-contract', (root, stage, ctrl) => {
  const cols = [['rec', 'Beyond reconstruction'], ['where', 'Where (frame)'], ['force', 'How hard (force)'], ['when', 'When (order)'], ['whom', 'For whom (body)']];
  // 2 = central contribution, 1 = touches it, 0 = not addressed. Our reading of each paper; findings are the authors' numbers.
  const R = [
    ['This post', 'ours', [2, 2, 2, 1, 1], 'Bounded codes make reconstruction a solved axis; the frame decides an autoregressive policy; replaying achieved poses loses contact force; a causal code lets a policy stop halfway.'],
    ['ActionCodec2', '2611.15490', [1, 1, 0, 2, 0], 'A streaming covering code with no learned weights bounds every step; across its benchmarks, 0.0% of 20-step chunks exceed 5 mm.'],
    ['NAT', '2611.28873', [1, 0, 0, 2, 1], 'One causal multi-scale tokenizer over 49k hours, no canonical frame; on unseen robots 47.0% vs 43.4% for FAST. Fitted on human hands alone it still reaches 74.4% on LIBERO.'],
    ['BiCAT', '2611.23499', [2, 0, 0, 1, 1], 'Across 16 bimanual tokenizer and ablation settings, reconstruction and success correlate at Spearman −0.13; replanning consistency tracks success instead.'],
    ['Analytical vs learned', '2609.25820', [2, 0, 0, 0, 0], 'Reconstruction ranks AE > PCA > DCT; closed-loop control ranks DCT > AE > PCA over 3,500 LIBERO rollouts.'],
    ['MPQ', '2611.32858', [2, 1, 0, 0, 0], 'Offline reconstruction keeps improving after closed-loop success has saturated, and ranks library designs differently.'],
    ['CarryQ', '2611.35389', [1, 0, 0, 2, 0], 'Carrying quantization error into the next token lifts replay success from 66% to 96%, while pointwise error rises.'],
    ['Discrete vs continuous', '2610.20429', [1, 1, 0, 1, 0], 'Discrete heads are less sensitive to the action coordinates than continuous ones, and structured tokenizers did not beat flat bins.'],
    ['ZETA', '2609.02546', [0, 2, 0, 0, 1], 'In strict zero-shot transfer to new embodiments, local end-effector deltas are worth about 15 points.'],
    ['SHAPE', '2611.24585', [0, 2, 0, 0, 1], 'On one robot, joint readout beats end-effector readout in 23 of 24 pairs; from human video to robot, end-effector succeeds 32/240 and joints 0/240.'],
    ['Pixel', '2611.03648', [0, 2, 0, 0, 0], 'Three end-effector parameterisations of the same data give 82.0%, 67.3% and 25.7%; on a single robot, a flow policy does better in joints (86.3 vs 78.7).'],
    ['GaugeBench', '2610.07597', [0, 2, 0, 0, 1], 'Re-describing a training robot with one joint axis flipped keeps 3.6% of return, worse than meeting a new robot (locomotion policies).'],
    ['RoboMorpher', '2611.24816', [0, 2, 0, 0, 2], 'Morphology-conditioned joint tokens; the gain comes from supervising 3-D link poses, and conditioning alone falls below plain joint control.'],
    ['CIALLO', '2611.13732', [0, 1, 0, 0, 2], 'A shared intent space with a small per-robot decoder; a new robot is calibrated from one recording of at most ten seconds.'],
    ['Impedance Cloning', '2609.30842', [0, 1, 2, 0, 0], 'Imitates the equilibrium point and stiffness the operator commanded, not the pose the arm reached. An action space, not a tokenizer.'],
    ['Compliance for Free', '2609.19976', [0, 0, 2, 0, 0], 'Bilateral teleoperation makes per-axis stiffness identifiable, and the VLA emits stiffness with pose. Not a tokenizer.'],
    ['CSDW', '2609.33145', [0, 0, 1, 0, 0], 'Weights imitation by the discrepancy between commanded and measured state. Not a tokenizer.'],
  ];
  const wrap = document.createElement('div'); wrap.className = 'cm'; stage.appendChild(wrap);
  const head = document.createElement('div'); head.className = 'cm-row cm-head'; head.innerHTML = '<div class="cm-name"></div>' + cols.map(([k, l]) => `<div class="cm-c" data-k="${k}">${l}</div>`).join('');
  wrap.appendChild(head);
  const rows = R.map(([n, id, v, f], i) => { const r = document.createElement('div'); r.className = 'cm-row' + (id === 'ours' ? ' ours' : '');
    r.innerHTML = `<div class="cm-name">${n}<span>${id === 'ours' ? 'our experiments' : 'arXiv ' + id}</span></div>` +
      v.map((x, j) => `<div class="cm-c"><i class="d d${x}" style="transition-delay:${(j * 0.18 + i * 0.03).toFixed(2)}s"></i></div>`).join('');
    r.onmouseenter = () => { rows.forEach(z => z.classList.remove('hl')); r.classList.add('hl'); det.innerHTML = `<b>${n}</b>${f}`; };
    wrap.appendChild(r); return r; });
  const det = document.createElement('div'); det.className = 'cm-det'; stage.appendChild(det); rows[0].onmouseenter();
  const sums = cols.map((_, j) => R.filter(r => r[1] !== 'ours' && r[2][j] === 2).length);
  const foot = document.createElement('div'); foot.className = 'cm-row cm-foot'; foot.innerHTML = '<div class="cm-name">papers centred on it</div>' + sums.map((s, j) => `<div class="cm-c${j === 2 ? ' warn' : ''}">${s}</div>`).join('');
  wrap.appendChild(foot);
  onView(stage, () => wrap.classList.add('on'), 0.2);
});

// ---------- DIALECTS: one demonstration on five arms, as token barcodes ----------
fig('fig-dialects', (root, stage, ctrl) => {
  const B = D.b1; if (!B) return;
  const S = canvasIn(stage, 1.85, 360), ctx = S.ctx;
  const nm = {franka: 'Franka', ur5e: 'UR5e', iiwa: 'KUKA IIWA', kinova3: 'Kinova Gen3', sawyer: 'Sawyer', franka_ik: 'Franka, other IK'};
  const rowsA = ['franka', 'ur5e', 'iiwa', 'kinova3', 'sawyer', 'franka_ik'];
  const kindLab = {'joint_e0.05': 'Joint tokens (0.05 rad)', 'task_c1': 'Task-frame tokens (5 mm)'};
  let kind = 'joint_e0.05', win = 0, T = 1, prevKind = kind, user = false;
  const ks = seg(ctrl, Object.entries(kindLab), kind, k => { user = true; setKind(k); });
  const nW = B.hero.franka[kind].length;
  seg(ctrl, [...Array(nW).keys()].map(i => [i, `window ${i + 1}`]), 0, k => { win = +k; T = 0; tween(600, t => T = t); });
  function setKind(k){ prevKind = kind; kind = k; T = 0; tween(900, t => T = t); ks.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', Object.keys(kindLab)[i] === k)); }
  const hue = id => (id * 137.508) % 360, colOf = (id, a) => `hsla(${hue(id)},62%,${52}%,${a})`;
  const isVis = visible(stage); let last = performance.now();
  loop(now => {
    if (!isVis()) return;
    if (!user && now - last > 4200) { last = now; setKind(kind === 'task_c1' ? 'joint_e0.05' : 'task_c1'); }
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H);
    const L = W * 0.64, x0 = 128, x1 = L - 10, top = 34, rh = (H - top - 40) / rowsA.length;
    const e = ease(T), cur = k => B.hero[k] && B.hero[k][kind] ? B.hero[k][kind][win] || [] : [];
    const old = k => B.hero[k] && B.hero[k][prevKind] ? B.hero[k][prevKind][win] || [] : [];
    const ref = cur('franka');
    txt(ctx, `${B.hero_src.replace('_', ' ')}, window ${win + 1} of ${nW}: each stripe is one token, coloured by its id`, 0, 16, {size:12, color:C.muted});
    rowsA.forEach((a, r) => {
      const y = top + r * rh, h = rh * 0.62, seqN = cur(a), seqO = old(a);
      if (a === 'franka_ik') { ctx.strokeStyle = C.line; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(0, y - rh * 0.16); ctx.lineTo(x1, y - rh * 0.16); ctx.stroke(); ctx.setLineDash([]); }
      txt(ctx, nm[a], x0 - 12, y + h / 2 + 4, {align:'right', size:12.5, color: a === 'franka_ik' ? C.muted : C.ink, w: a === 'franka_ik' ? 400 : 550});
      const draw = (seq, alpha) => { if (!seq.length) return; const sw = (x1 - x0) / Math.max(seq.length, 1);
        seq.forEach((t, i) => { ctx.fillStyle = colOf(t, alpha); ctx.fillRect(x0 + i * sw, y, Math.max(1, sw - 1), h); }); };
      if (e < 1) draw(seqO, 1 - e); draw(seqN, e);
      if (!seqN.length) txt(ctx, 'not reachable by IK in this window', x0 + 6, y + h / 2 + 4, {size:11.5, color:C.faint});
      // share of this row's tokens that also occur in Franka's row
      if (a !== 'franka' && seqN.length) { const set = new Set(ref), sh = seqN.filter(t => set.has(t)).length / seqN.length;
        txt(ctx, `${Math.round(100 * sh)}%`, x1 + 6, y + h / 2 + 4, {size:11, color:C.muted}); }
    });
    txt(ctx, 'shared with Franka', x1 + 6, top - 10, {size:10.5, color:C.faint});
    // right: pairwise exact-window agreement over all demos
    const M = B.matrices[kind].exact_window_match, n = B.order.length, R0 = L + 64, side = Math.min(W - R0 - 16, H - 140), cs = side / n, y0 = 78;
    txt(ctx, 'identical 32-step windows, every pair of arms', R0 - 50, 14, {size:12, color:C.muted});
    const sm = B.summary[kind].exact_window_match.mean, smO = B.summary[prevKind].exact_window_match.mean;
    txt(ctx, `${Math.round(100 * lerp(smO, sm, e))}%`, R0 - 50, 56, {size:30, color: kind === 'task_c1' ? C.task : C.joint, w:650});
    txt(ctx, 'mean over 10 pairs', R0 + 30, 54, {size:11.5, color:C.muted});
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = i === j ? 1 : M[i][j], vo = i === j ? 1 : B.matrices[prevKind].exact_window_match[i][j], vv = lerp(vo, v, e);
      ctx.fillStyle = i === j ? '#f3f4f6' : hexA(kind === 'task_c1' ? C.task : C.joint, 0.08 + 0.85 * vv);
      ctx.fillRect(R0 + j * cs + 1, y0 + 12 + i * cs + 1, cs - 2, cs - 2);
      if (i !== j) txt(ctx, Math.round(100 * vv) + '', R0 + j * cs + cs / 2, y0 + 12 + i * cs + cs / 2 + 4, {align:'center', size:11, color: vv > 0.45 ? '#fff' : C.ink2}); }
    const ab = ['Fra', 'UR5', 'IIWA', 'Kin', 'Saw'];
    B.order.forEach((a, i) => { txt(ctx, ab[i], R0 - 6, y0 + 12 + i * cs + cs / 2 + 4, {align:'right', size:10.5, color:C.muted}); txt(ctx, ab[i], R0 + i * cs + cs / 2, y0 + 6, {align:'center', size:10.5, color:C.muted}); });
    const ctl = B.summary[kind].exact_window_match ? B.summary[kind].franka_vs_franka_ik_control.exact_window_match : null;
    if (ctl !== null) txt(ctx, `same Franka, other IK solution: ${Math.round(100 * ctl)}%`, R0 - 50, y0 + 12 + side + 22, {size:12, color:C.ink2, w:550});
  });
});

// ---------- SPRING: one drawer, three ways to replay it ----------
fig('fig-spring', (root, stage, ctrl) => {
  const Cd = D.c1; if (!Cd) return;
  const modeLab = {a_raw: 'Recorded commands', b_pose: 'Reached poses only', c_pose_offset: 'Reached poses + gap'};
  const nm = {franka: 'Franka', ur5e: 'UR5e', iiwa: 'KUKA IIWA', kinova3: 'Kinova Gen3', sawyer: 'Sawyer'};
  let mode = 'a_raw', arm = 'franka', k = Cd.k.includes(1) ? 1 : Cd.k[0];
  seg(ctrl, Cd.modes.map(m => [m, modeLab[m] || m]), mode, v => { mode = v; restart(); });
  seg(ctrl, Cd.arms.map(a => [a, nm[a] || a]), arm, v => { arm = v; restart(); });
  seg(ctrl, Cd.k.map(x => [x, `stiffness ×${x}`]), k, v => { k = +v; restart(); });
  const S = canvasIn(stage, 2.2, 330), ctx = S.ctx;
  const imgs = {}; Object.entries(Cd.media).forEach(([key, m]) => { const im = new Image(); im.src = m.src; imgs[key] = im; });
  let t0 = performance.now(); const restart = () => { t0 = performance.now(); };
  const isVis = visible(stage);
  loop(now => {
    if (!isVis()) return;
    const W = S.w, H = S.h; ctx.clearRect(0, 0, W, H);
    const kk = (String(k).includes('.') ? 'k' + k : 'k' + k), R = Cd.runs[`${arm}|${mode}|${kk}`];
    if (!R) { txt(ctx, 'run not available', W / 2, H / 2, {align:'center', size:13, color:C.faint}); return; }
    const T = R.drawer.length, dur = 7000, u = ((now - t0) % (dur + 1200)) / dur, i = Math.min(T - 1, Math.floor(clamp(u, 0, 1) * (T - 1)));
    // left: rendered video (Franka at nominal stiffness only)
    const vw = Math.min(W * 0.36, H - 30), vx = 0, vy = 10, key = `${mode}|${kk}`, im = arm === 'franka' ? imgs[key] : null, m = Cd.media[key];
    rr(ctx, vx, vy, vw, vw, 12); ctx.save(); ctx.clip();
    if (im && im.complete && im.naturalWidth && m) { const f = Math.min(m.n - 1, Math.floor(i / m.every)); ctx.drawImage(im, f * m.px, 0, m.px, m.px, vx, vy, vw, vw); }
    else { ctx.fillStyle = C.wash; ctx.fillRect(vx, vy, vw, vw); txt(ctx, 'video recorded for Franka at nominal stiffness', vx + vw / 2, vy + vw / 2, {align:'center', size:11.5, color:C.faint}); }
    ctx.restore();
    const ok = R.ok, bl = ok ? `ends open · ${Math.round(R.open)} mm` : `ends shut · ${Math.max(0, Math.round(R.open))} mm`; ctx.font = `600 11px ${FONT}`; const bw = ctx.measureText(bl).width + 20;
    rr(ctx, vx + 10, vy + 10, bw, 22, 11); ctx.fillStyle = hexA(ok ? C.ok : C.bad, 0.92); ctx.fill();
    txt(ctx, bl, vx + 10 + bw / 2, vy + 25, {align:'center', size:11, color:'#fff', w:600});
    txt(ctx, `peak force ${Math.round(R.peak)} N`, vx + 12, vy + vw - 12, {size:12, color:'#fff', w:600});
    // right: three stacked traces sharing the time axis
    const x0 = vw + 70, x1 = W - 14, sx = lin(0, T - 1, x0, x1), peers = Cd.modes.map(mm => Cd.runs[`${arm}|${mm}|${kk}`]).filter(Boolean), pk = f => Math.max(...peers.map(r => Math.max(...r[f])));
    const lanes = [['drawer', 'drawer opening (mm)', C.ok, 170], ['force', 'contact force (N)', C.force, Math.max(40, pk('force'))], ['gap', 'command − hand (mm)', C.task, Math.max(20, pk('gap'))]];
    const lh = (H - 40) / lanes.length;
    lanes.forEach(([f, lab, col, ymax], j) => {
      const yt = 12 + j * lh, yb = yt + lh - 22, sy = lin(0, ymax, yb, yt + 8), v = R[f];
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.stroke();
      txt(ctx, lab, x0, yt + 4, {size:11.5, color:C.muted});
      Cd.modes.filter(mm => mm !== mode).forEach(mm => { const O = Cd.runs[`${arm}|${mm}|${kk}`]; if (!O) return; ctx.strokeStyle = hexA(C.ink, 0.18); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); O[f].forEach((y, q) => { const X = sx(q), Y = sy(Math.max(0, Math.min(ymax, y))); q ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); ctx.setLineDash([]); });
      ctx.fillStyle = hexA(col, 0.12); ctx.beginPath(); ctx.moveTo(sx(0), yb); for (let q = 0; q <= i; q++) ctx.lineTo(sx(q), sy(Math.max(0, v[q]))); ctx.lineTo(sx(i), yb); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hexA(col, 0.25); ctx.lineWidth = 1; ctx.beginPath(); v.forEach((y, q) => { const X = sx(q), Y = sy(Math.max(0, y)); q ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); for (let q = 0; q <= i; q++) { const X = sx(q), Y = sy(Math.max(0, v[q])); q ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
      txt(ctx, (v[i] || 0).toFixed(0), x1, yt + 4, {align:'right', size:12, color:C.ink, w:600});
    });
    ctx.strokeStyle = hexA(C.ink, 0.3); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(sx(i), 10); ctx.lineTo(sx(i), H - 26); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, `${(i / Cd.hz).toFixed(1)} s`, sx(i), H - 10, {align:'center', size:11, color:C.muted});
  });
});

// ---------- BITS: replay success against bits per frame, three codes ----------
fig('fig-bits', (root, stage, ctrl) => {
  const A = D.a2; if (!A) return;
  const S = canvasIn(stage, 1.9, 340), ctx = S.ctx, tip = tipFor(stage);
  let execCost = false, T = 0, hov = null;
  seg(ctrl, [['plan', 'bits per planned frame'], ['exec', 'joint: bits per executed frame']], 'plan', k => { execCost = k === 'exec'; T = 0; tween(800, t => { T = t; draw(); }); });
  const series = [
    {key: 'eef-cover', lab: 'End-effector cover', col: C.task, pts: A.points.filter(p => p.path === 'eef' && p.kind === 'cover')},
    {key: 'joint-cover', lab: 'Joint cover', col: C.joint, pts: A.points.filter(p => p.path === 'joint' && p.kind === 'cover')},
    {key: 'bins', lab: 'Uniform bins (end effector)', col: '#6b7280', pts: A.points.filter(p => p.kind === 'uniform_bins')},
  ];
  const raw = A.points.filter(p => p.kind === 'raw');
  const lg = document.createElement('div'); lg.className = 'legend'; lg.innerHTML = series.map(sr => `<span><i style="background:${sr.col}"></i>${sr.lab}</span>`).join(''); stage.after(lg);
  const lab = p => p.kind === 'uniform_bins' ? p.cond.replace('eef_bin', '') + ' bins' : p.path === 'joint' ? `${p.eps} rad` : `${Math.round(p.tol * 1000)} mm`;
  const xOf = (p, ex) => (ex && p.path === 'joint' && p.bpf_exec) ? p.bpf_exec : p.bpf;
  function draw(){
    const W = S.w, H = S.h, m = {l: 64, r: 24, t: 16, b: 50}; ctx.clearRect(0, 0, W, H);
    const sx = logS(3.5, 60, m.l, W - m.r), sy = lin(0, 1, H - m.b, m.t), e = ease(T);
    axes(ctx, m.l, m.t, W - m.r, H - m.b, {sx, sy, xt: [[4, '4'], [8, '8'], [16, '16'], [32, '32']], yt: [0, .25, .5, .75, 1].map(v => [v, Math.round(v * 100) + '%']), xl: 'bits per frame (log)', yl: 'open-loop replay success'});
    const rs = raw.reduce((a, p) => a + p.sr, 0) / raw.length; ctx.strokeStyle = hexA(C.ink, 0.35); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(m.l, sy(rs)); ctx.lineTo(W - m.r, sy(rs)); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, 'uncompressed commands', m.l + 6, sy(rs) - 6, {size:11, color:C.muted});
    series.forEach(sr => { const P = [...sr.pts].sort((a, b) => a.bpf - b.bpf);
      const X = p => lerp(sx(xOf(p, !execCost)), sx(xOf(p, execCost)), e);
      ctx.strokeStyle = sr.col; ctx.lineWidth = 2; ctx.beginPath(); P.forEach((p, i) => { const x = X(p), y = sy(p.sr); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      P.forEach(p => { const x = X(p), y = sy(p.sr); p._x = x; p._y = y; p._s = sr;
        ctx.strokeStyle = hexA(sr.col, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, sy(p.ci[0])); ctx.lineTo(x, sy(p.ci[1])); ctx.stroke();
        ctx.fillStyle = hov === p ? sr.col : '#fff'; ctx.strokeStyle = sr.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, hov === p ? 6 : 4.5, 0, 7); ctx.fill(); ctx.stroke();
        if (['eef_p0.005', 'eef_p0.02', 'eef_p0.04', 'joint_e0.05', 'joint_e0.02', 'eef_bin16', 'eef_bin256', 'eef_bin4'].includes(p.cond)) txt(ctx, lab(p), x + 8, y + (p.path === 'joint' ? 16 : -8), {size:10.5, color:hexA(sr.col, 0.95), w:500}); });
      const lp = P[P.length - 1]; });
  }
  stage.addEventListener('mousemove', ev => { const b = stage.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top; hov = null;
    A.points.forEach(p => { if (p._x !== undefined && Math.hypot(x - p._x, y - p._y) < 12) hov = p; }); draw();
    if (hov) tip.show(hov._x, hov._y - 8, `<b>${hov._s.lab}, ${lab(hov)}</b><br>${(100 * hov.sr).toFixed(0)}% success (n=${hov.n}) · ${xOf(hov, execCost).toFixed(1)} bits/frame<br>hand error p95 ${hov.e95.toFixed(0)} mm`); else tip.hide(); });
  stage.addEventListener('mouseleave', () => { hov = null; tip.hide(); draw(); });
  S.onResize = draw; draw(); onView(stage, () => tween(900, t => { T = 1; draw(); }));
});

// ---------- A2 clips: one demonstration replayed through four codes, side by side ----------
fig('fig-bits', (root) => {
  const A = D.a2; if (!A || !A.clips || !A.clips.items.length) return;
  const lab = {'eef_raw': 'Uncompressed commands', 'eef_p0.02': 'End-effector cover, 20 mm', 'joint_e0.05': 'Joint cover, 0.05 rad', 'eef_p0.04': 'End-effector cover, 40 mm'};
  const g = document.createElement('div'); g.className = 'clips';
  g.innerHTML = A.clips.items.map(c => `<div class="clip-c"><video muted loop playsinline preload="metadata" src="${c.src}"></video>
    <div class="clip-l"><span>${lab[c.key] || c.key}</span><b class="${c.ok ? 'ok' : 'bad'}">${c.ok ? 'stove on' : 'missed'}</b></div></div>`).join('');
  const cap = root.querySelector('figcaption'); root.insertBefore(g, cap);
  const vids = [...g.querySelectorAll('video')];
  const io = new IntersectionObserver(es => es.forEach(e => vids.forEach(v => { if (e.isIntersecting) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); })), {threshold: 0.3});
  io.observe(g);
});
