// Boas-vindas: aparece quando o planner é aberto do zero (não ao recarregar nem ao trocar de aba).
const Hello = (() => {
  const el = document.getElementById('hello'), get = k => { try { return JSON.parse(localStorage.getItem('pl-' + k)); } catch { return null; } };
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  let seen = false, open = false, t0 = 0, ready = false, timer = 0, preview = false;
  try { seen = !!sessionStorage.getItem('pl-aberto'); sessionStorage.setItem('pl-aberto', '1'); } catch {}
  const part = h => h >= 5 && h < 12 ? ['Bom dia', 'dia'] : h >= 12 && h < 18 ? ['Boa tarde', 'tarde'] : ['Boa noite', 'noite'];
  function setName(n) {
    const w = el.querySelector('.hn'); if (w.dataset.n === n) return; w.dataset.n = n; w.replaceChildren();
    el.style.setProperty('--ln', Math.max(5, n.length));
    [...n].forEach((c, i) => { const s = document.createElement('span'); s.textContent = c === ' ' ? '\u00a0' : c; s.style.setProperty('--i', i); w.append(s); });
  }
  function show(name) {
    const d = new Date(), [g, p] = part(d.getHours()); el.dataset.p = p; el.querySelector('.hg').textContent = name ? g + ',' : g; setName(name || '');
    const f = d.toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'}); el.querySelector('.hd').textContent = f[0].toUpperCase() + f.slice(1); el.querySelector('.hs').textContent = '';
    el.hidden = false; el.className = ''; void el.offsetWidth; el.className = 'on'; open = true; t0 = Date.now(); document.body.classList.add('hello');
  }
  function leave() {
    if (!open) return; open = false; clearTimeout(timer); el.classList.add('out'); document.body.classList.remove('hello'); document.body.classList.add('enter');
    setTimeout(() => { el.hidden = true; el.className = ''; }, still.matches ? 0 : 1150); setTimeout(() => document.body.classList.remove('enter'), 2200);
  }
  // chamado quando os dados chegam: completa o nome e o resumo do dia, e agenda a saída
  function data(name, line, on) {
    try { localStorage.setItem('pl-hello', JSON.stringify({name, on})); } catch {}
    if (!open || ready) return; ready = true; if (on === false && !preview) return leave();
    if (name !== el.querySelector('.hn').dataset.n) { const g = el.querySelector('.hg'); g.textContent = g.textContent.replace(',', '') + (name ? ',' : ''); setName(name); }
    const s = el.querySelector('.hs'); s.textContent = line; s.classList.add('in');
    clearTimeout(timer); timer = setTimeout(leave, Math.max(still.matches ? 1200 : 1500, (still.matches ? 1800 : 3700) - (Date.now() - t0)));
  }
  el.addEventListener('click', leave); addEventListener('keydown', e => { if (open && ['Enter', 'Escape', ' '].includes(e.key)) { e.preventDefault(); leave(); } });
  const c = get('hello') || {};
  if (!seen && c.on !== false) { show(c.name || ''); timer = setTimeout(leave, 9000); }
  return {data, again(name, line) { ready = false; preview = true; show(name); data(name, line, get('hello')?.on); }};
})();
