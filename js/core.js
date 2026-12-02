// Shared helpers: hi-dpi canvas, palette, scales, easing, in-view triggers, tooltips.
const C = {
  ink:'#111827', ink2:'#374151', muted:'#6b7280', faint:'#9ca3af', line:'#e5e7eb', wash:'#f8fafc',
  task:'#2563eb', taskSoft:'#dbeafe', joint:'#ea580c', jointSoft:'#ffedd5', force:'#d97706', ok:'#16a34a', bad:'#dc2626',
  violet:'#7c3aed', teal:'#0d9488',
  arms:['#2563eb','#ea580c','#16a34a','#7c3aed','#db2777'],
};
const FONT = '"Inter", ui-sans-serif, system-ui, -apple-system, sans-serif';

function canvasIn(el, aspect, minH){
  const cv = document.createElement('canvas'); el.appendChild(cv);
  const ctx = cv.getContext('2d');
  const st = {cv, ctx, w:0, h:0, aspect, minH:minH||0, onResize:null};
  const fit = () => {
    const w = el.clientWidth; const h = Math.max(st.minH, Math.round(w / aspect));
    const r = window.devicePixelRatio || 1;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = h + 'px';
    ctx.setTransform(r, 0, 0, r, 0, 0); st.w = w; st.h = h; if (st.onResize) st.onResize();
  };
  new ResizeObserver(fit).observe(el); fit();
  return st;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
function lin(d0, d1, r0, r1){ const f = v => r0 + (v - d0) / (d1 - d0) * (r1 - r0); f.inv = y => d0 + (y - r0) / (r1 - r0) * (d1 - d0); return f; }
function logS(d0, d1, r0, r1){ const a = Math.log10(d0), b = Math.log10(d1); return v => r0 + (Math.log10(v) - a) / (b - a) * (r1 - r0); }
function txt(ctx, s, x, y, o){ o = o || {}; ctx.font = `${o.w||400} ${o.size||12}px ${FONT}`; ctx.fillStyle = o.color || C.muted;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic'; ctx.fillText(s, x, y); }
function rr(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function hexA(hex, a){ const n = parseInt(hex.slice(1), 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; }
function onView(el, cb, thr){ const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { cb(); io.disconnect(); } }), {threshold: thr||0.35}); io.observe(el); }
function visible(el){ let v = false; new IntersectionObserver(es => es.forEach(e => v = e.isIntersecting), {threshold:0.01}).observe(el); return () => v; }
function loop(fn){ let alive = true; const f = t => { if (!alive) return; fn(t); requestAnimationFrame(f); }; requestAnimationFrame(f); return () => alive = false; }
function tween(dur, fn, done){ const t0 = performance.now(); const f = now => { const t = clamp((now - t0) / dur, 0, 1); fn(t); if (t < 1) requestAnimationFrame(f); else if (done) done(); }; requestAnimationFrame(f); }
function tipFor(stage){ const d = document.createElement('div'); d.className = 'tip'; stage.appendChild(d);
  return { show(x, y, html){ d.innerHTML = html; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.opacity = 1; }, hide(){ d.style.opacity = 0; } }; }
function seg(el, opts, init, cb){ const w = document.createElement('div'); w.className = 'seg';
  opts.forEach(([k, label]) => { const b = document.createElement('button'); b.textContent = label; if (k === init) b.classList.add('on');
    b.onclick = () => { w.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); cb(k); }; w.appendChild(b); });
  el.appendChild(w); return w; }
function slider(el, min, max, step, val, fmt, cb){ const lab = document.createElement('span'); lab.className = 'rl';
  const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = val;
  const up = () => { lab.textContent = fmt(+r.value); cb(+r.value); }; r.oninput = up; el.appendChild(r); el.appendChild(lab); lab.textContent = fmt(val);
  return {el: r, set(v){ r.value = v; up(); }}; }
function axes(ctx, x0, y0, x1, y1, o){ // light axes with ticks
  ctx.strokeStyle = C.line; ctx.lineWidth = 1;
  (o.yt||[]).forEach(([v, lab]) => { const y = o.sy(v); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); txt(ctx, lab, x0 - 8, y + 4, {align:'right', size:11, color:C.faint}); });
  (o.xt||[]).forEach(([v, lab]) => { const x = o.sx(v); ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y1 + 4); ctx.stroke(); txt(ctx, lab, x, y1 + 17, {align:'center', size:11, color:C.faint}); });
  ctx.strokeStyle = '#d1d5db'; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
  if (o.xl) txt(ctx, o.xl, (x0 + x1) / 2, y1 + 36, {align:'center', size:12, color:C.muted});
  if (o.yl) { ctx.save(); ctx.translate(x0 - 44, (y0 + y1) / 2); ctx.rotate(-Math.PI/2); txt(ctx, o.yl, 0, 0, {align:'center', size:12, color:C.muted}); ctx.restore(); }
}
function pendingBox(stage, msg){ const d = document.createElement('div'); d.className = 'pending'; d.innerHTML = msg; stage.appendChild(d); }
// Simple 3D projection for trajectories (orbiting camera)
function proj3(p, yaw, pitch, s, cx, cy){ const [x, y, z] = p; const cyw = Math.cos(yaw), syw = Math.sin(yaw);
  const x1 = x * cyw - y * syw, y1 = x * syw + y * cyw; const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp; return [cx + x1 * s, cy - z2 * s, y2]; }
window.FIGS = window.FIGS || [];
function fig(id, fn){ window.FIGS.push([id, fn]); }
document.addEventListener('DOMContentLoaded', () => {
  window.FIGS.forEach(([id, fn]) => { const el = document.getElementById(id); if (el) { try { fn(el, el.querySelector('.stage'), el.querySelector('.ctrl')); } catch (e) { console.error(id, e); } } });
  // gentle scroll reveal for text blocks and figures
  const rvIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); } }), {threshold: 0.08});
  document.querySelectorAll('main section > p, main section > ul, main > p, figure.fig:not(.hero), .callout, h2').forEach(el => { el.classList.add('rv'); rvIO.observe(el); });
  // number citations by their order in the reference list
  const refIdx = {}; document.querySelectorAll('ol.refs li[id]').forEach((li, i) => refIdx[li.id] = i + 1);
  document.querySelectorAll('sup.c a').forEach(a => { const k = a.getAttribute('href').slice(1); if (refIdx[k]) a.textContent = refIdx[k]; });
  // TOC highlight + reading progress
  const links = [...document.querySelectorAll('aside.toc a')]; const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  const bar = document.querySelector('.progress');
  const upd = () => { const y = window.scrollY + 140; let k = 0; secs.forEach((s, i) => { if (s && s.offsetTop <= y) k = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === k));
    const h = document.documentElement.scrollHeight - innerHeight; if (bar) bar.style.width = (100 * scrollY / h) + '%'; };
  addEventListener('scroll', upd, {passive:true}); upd();
});
