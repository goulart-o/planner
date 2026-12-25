// Fundos em vídeo. Vem antes de tudo para já aparecer nas boas-vindas.
// Para acrescentar um: <arquivo>.mp4 e .jpg deitados, <arquivo>-celular.mp4 e .jpg em pé, e uma linha aqui.
const WALLS = {horizonte: ['Buraco negro', 'horizonte'], brasas: ['Brasas', '']};
const Wall = (() => {
  const v = document.getElementById('wall'), still = matchMedia('(prefers-reduced-motion:reduce)'), tall = matchMedia('(max-aspect-ratio:1/1)');
  let kind = 'horizonte', move = true, src = '';
  try { const k = localStorage.getItem('pl-wall'); if (Object.hasOwn(WALLS, k || '')) kind = k; } catch {}
  const vid = () => WALLS[kind][1];
  const play = () => { if (vid() && move && !still.matches && !document.hidden) v.play().catch(() => {}); else v.pause(); };
  function load() {
    const on = !!vid(), s = vid() + (tall.matches ? '-celular' : ''), b = document.body.classList; b.toggle('wall', on); for (const k in WALLS) b.toggle('w-' + k, k === kind); v.hidden = !on;
    if (on && s !== src) { src = s; v.poster = s + '.jpg'; v.src = s + '.mp4'; } play();
  }
  tall.addEventListener('change', load); still.addEventListener('change', play); document.addEventListener('visibilitychange', play);
  // alguns celulares só deixam o vídeo começar depois do primeiro toque
  addEventListener('pointerdown', () => v.paused && play(), {passive: true});
  load();
  // devolve true quando o fundo escolhido é um vídeo
  return {set(k, mv) { if (!Object.hasOwn(WALLS, k || '')) k = 'horizonte'; move = mv !== false; try { localStorage.setItem('pl-wall', k); } catch {} if (k !== kind) { kind = k; load(); } else play(); return !!vid(); }, get on() { return !!vid(); }, get kind() { return kind; }};
})();
