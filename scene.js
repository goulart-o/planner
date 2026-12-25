// Plano de fundo vivo: brilho laranja que se move devagar e brasas subindo.
const Scene = (() => {
  const cv = document.getElementById('scene'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)');
  const glow = (r, gr, b) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), s = x.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 1], [.25, .72], [.5, .36], [.75, .1], [1, 0]].forEach(([p, a]) => s.addColorStop(p, `rgba(${r},${gr},${b},${a})`)); x.fillStyle = s; x.fillRect(0, 0, 256, 256); return c; };
  let RED = glow(246, 60, 6), ORA = glow(255, 112, 22), WINE = glow(110, 26, 4), EMB = glow(255, 150, 96);
  // cor (0 principal, 1 clara, 2 escura), posição, tamanho, força, velocidade
  const F = [[0, .06, .02, .95, .62, .11], [1, .2, .1, .5, .26, .17], [2, .95, .95, 1.05, .6, .09], [0, .84, .86, .7, .42, .14], [2, .5, .3, .8, .16, .07]];
  let W, H, bare = document.body.classList.contains('wall'), on = true, timer = 0, E = [];
  function size() { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; E = Array.from({length: W < 700 ? 16 : 34}, (_, i) => ({x: Math.random() * W, y: Math.random(), s: 3 + Math.random() * 8, v: .012 + Math.random() * .03, p: i})); frame(performance.now()); }
  function frame(ms) {
    const t = ms / 1000, M = Math.max(W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; if (bare) g.clearRect(0, 0, W, H); else { g.fillStyle = '#070606'; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'lighter';
    if (!bare) F.forEach(([c, x, y, s, a, v], i) => { const d = M * s * (1 + .09 * Math.sin(t * v * 2 + i)), cx = W * x + Math.sin(t * v + i * 2) * W * .09, cy = H * y + Math.cos(t * v * 1.3 + i) * H * .1; g.globalAlpha = a * (.86 + .14 * Math.sin(t * .4 + i * 1.7)); g.drawImage([RED, ORA, WINE][c], cx - d / 2, cy - d / 2, d, d); });
    for (const e of E) { const y = 1 - ((e.y + t * e.v) % 1), x = e.x + Math.sin(t * .5 + e.p) * 26; g.globalAlpha = Math.sin(y * Math.PI) * (.35 + .35 * Math.sin(t * 2 + e.p)); if (g.globalAlpha > 0) g.drawImage(EMB, x, y * H, e.s, e.s); }
  }
  function loop() { clearTimeout(timer); if (!on || still.matches || document.hidden) return; timer = setTimeout(() => requestAnimationFrame(ms => { frame(ms); loop(); }), 42); }
  addEventListener('resize', size); document.addEventListener('visibilitychange', loop); size(); loop();
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  return {tint(a, l) { const A = hex(a), L = hex(l), m = (k, j) => A.map((v, i) => Math.round(v * k + L[i] * j)); RED = glow(...m(.94, 0)); ORA = glow(...m(.7, .3)); WINE = glow(...m(.42, 0)); EMB = glow(...L); frame(performance.now()); }, bare(v) { if (v !== bare) { bare = v; frame(performance.now()); } }, set(v) { if (v !== on) { on = v; loop(); } }};
})();
