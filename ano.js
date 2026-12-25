// Meu ano: palavra do ano, hábitos largados e paletas de cores.
const THEMES = [
  {id:'horizonte',n:'Horizonte',a:'#e8792f',l:'#ffe1bf',d:70},
  {id:'coroa',n:'Coroa',a:'#ec374c',l:'#f4c25c',d:78},
  {id:'brasa',n:'Brasa',a:'#ff4f12',l:'#ff9a3d',d:100},
  {id:'rubi',n:'Rubi',a:'#f5304a',l:'#ff8a8a',d:88},
  {id:'ouro',n:'Ouro',a:'#f2a900',l:'#ffd86b',d:58},
  {id:'mata',n:'Mata',a:'#35b85a',l:'#a5e874',d:66},
  {id:'rio',n:'Rio',a:'#2090ff',l:'#7cd4ff',d:76},
  {id:'noite',n:'Noite',a:'#9168ff',l:'#cdaeff',d:80},
  {id:'ipe',n:'Ipê-rosa',a:'#ff4a94',l:'#ffa8cb',d:78},
  {id:'aco',n:'Aço',a:'#9ba3ad',l:'#e9edf2',d:58}];
const ANO = () => S.prefs.ano || {};

function applyTheme(id) {
  const t = THEMES.find(x => x.id === id) || THEMES.find(x => x.id === 'brasa'), r = document.documentElement.style;
  if (applyTheme.now === t.id) return; applyTheme.now = t.id;
  r.setProperty('--acc', t.a); r.setProperty('--lit', t.l); r.setProperty('--dt', t.d + '%');
  Scene.tint(t.a, t.l); try { localStorage.setItem('pl-theme', t.id); } catch {}
}
try { applyTheme(localStorage.getItem('pl-theme')); } catch { applyTheme(); }
const themePick = () => `<div class="themes">${THEMES.map(t => `<button type="button" class="${applyTheme.now === t.id ? 'on' : ''}" data-a="theme" data-v="${t.id}" aria-pressed="${applyTheme.now === t.id}"><i style="background:radial-gradient(120% 130% at 0 0,color-mix(in srgb,${t.a} ${t.d}%,#0c0b0a),#120f0d 78%)"><b style="background:linear-gradient(90deg,${t.a},${t.l})"></b></i>${t.n}</button>`).join('')}</div>`;

// ---- hábitos largados ----
const MARKS = [1, 3, 7, 14, 21, 30, 60, 90, 180, 365, 730, 1095];
const quits = () => list('quits').sort((a, b) => a.since < b.since ? -1 : 1);
function quitRow(q) {
  const n = Math.max(0, diff(q.since, today())), nx = MARKS.find(m => m > n) || n + 365, best = Math.max(q.best || 0, n);
  return `<div class="stk qt"><b class="num">${n}</b><div data-a="edit-quit" data-id="${esc(q.id)}" style="cursor:pointer"><p style="font-weight:500">${n === 1 ? 'dia' : 'dias'} sem ${esc(q.title)}</p><p class="sm mute" style="margin-bottom:5px">próxima marca: ${nx}${best > n ? ` · recorde ${best}` : ''}</p>${bar(n / nx * 100, 'var(--acc)')}</div><button class="ib" data-a="quit-reset" data-id="${esc(q.id)}" aria-label="Recomeçar contagem de ${esc(q.title)}" title="Recomeçar">${ic('rotate-ccw')}</button></div>`;
}
function quitForm(id) {
  const q = {title: '', since: today(), best: 0, ...(id ? S.quits[id] : {})};
  modal(id ? 'Editar contagem' : 'Dias sem…', `<label class="f">O que você está largando?<input id="f-title" name="title" class="big" value="${esc(q.title)}" placeholder="açúcar, refrigerante, celular na cama" autocomplete="off"></label><div class="g2">${fld('since', 'Desde quando', q.since, 'date', `max="${today()}"`)}</div>`, (o, f) => {
    if (!need(o, f) || !need(o, f, 'since')) return false; if (o.since > today()) { toast('Escolha a data de hoje ou uma anterior.'); return false; }
    save('quits', id || newId(), {title: o.title.trim().replace(/^sem\s+/i, ''), since: o.since, best: q.best || 0});
  }, {del: id ? () => { const c = S.quits[id]; save('quits', id, null); toast('Contagem apagada.', 'Desfazer', () => { save('quits', id, c); redraw(); }); } : null});
}

function wordCard(big) {
  const a = ANO(), y = today() < '2027-01-01' ? 2027 : +today().slice(0, 4);
  return `<section class="card hot word1 ${big ? 'w6' : ''}"><header><h2>${big ? '' : `<span class="badge">${ic('star')}</span>`}Palavra de ${y}</h2>${a.word ? `<button class="link sm" data-a="word">Editar</button>` : ''}</header>${a.word ? `<p class="wd" style="--n:${Math.max(5, String(a.word).length)}">${esc(a.word)}</p>${a.phrase ? `<p class="sum">${esc(a.phrase)}</p>` : ''}` : `<p class="empty">Uma palavra para guiar o ano inteiro. Ela fica em destaque no painel.</p><button class="btn pri" style="margin-top:auto;align-self:flex-start" data-a="word">Escolher minha palavra</button>`}</section>`;
}
V.metas = () => `<div class="head"><h1>Meu ano</h1><div class="row wrap"><button class="btn" data-a="new-quit">${ic('flame')}Dias sem</button><button class="btn" data-a="new-count">${ic('hourglass')}Contador</button><button class="btn pri" data-a="new-goal">${ic('plus')}Meta</button></div></div>
  <div class="dash">${wordCard(true)}<section class="card w6"><header><h2>Dias sem</h2><button class="link" data-a="new-quit">Adicionar</button></header>${quits().map(quitRow).join('') || '<p class="empty">Escolha algo para largar, como açúcar ou celular na cama. O planner conta os dias, marca metas e guarda seu recorde.</p>'}</section>
  <section class="w12"><h2 style="margin:6px 0 10px">Contagem de dias</h2><div class="counts">${counts().map(countCard).join('') || '<p class="empty">Nenhum contador ainda.</p>'}</div></section>
  <section class="card w12"><h2>Metas</h2>${list('goals').map(goalRow).join('') || '<p class="empty">Exemplos: livros lidos, valor guardado, aulas do concurso. Você define a partida, o alvo e o prazo.</p>'}</section></div>`;

Object.assign(A, {
  theme: e => { applyTheme(e.v); save('prefs', 'main', {theme: e.v}); $$('.themes button').forEach(b => { b.classList.toggle('on', b.dataset.v === e.v); b.setAttribute('aria-pressed', b.dataset.v === e.v); }); },
  themes: () => modal('Paleta de cores', themePick() + '<p class="sm mute">A escolha vale para todos os seus aparelhos.</p>'),
  word: () => { const a = ANO(); modal('Palavra do ano', `<input id="f-title" name="title" class="big" maxlength="18" value="${esc(a.word)}" placeholder="Disciplina, Constância, Coragem" aria-label="Palavra do ano" autocomplete="off"><label class="f">O que ela significa para você<textarea id="f-phrase" name="phrase" rows="2" maxlength="160">${esc(a.phrase)}</textarea></label>`, (o, f) => { if (!need(o, f)) return false; save('prefs', 'ano', {word: o.title.trim(), phrase: o.phrase.trim()}); }); $('#f-title').focus(); },
  'new-quit': () => quitForm(), 'edit-quit': e => quitForm(e.id),
  'quit-reset': e => { const q = S.quits[e.id], n = Math.max(0, diff(q.since, today())), old = {since: q.since, best: q.best || 0}; save('quits', e.id, {since: today(), best: Math.max(q.best || 0, n)}); toast(n ? `Recomeçou. Você já provou que consegue ${plural(n, 'dia', 'dias')}.` : 'Contagem recomeçada.', 'Desfazer', () => { save('quits', e.id, old); redraw(); }); redraw(); }
});

// ---- arrastar compromissos na agenda: mouse na hora, toque segurando ----
function moveTask(id, from, to, time) {
  const t = S.tasks[id]; if (!t) return; const nt = time === undefined ? t.time || '' : time; if (from === to && nt === (t.time || '')) return;
  const say = `${short(to)}${nt ? ' às ' + nt : ''}`;
  if (t.repeat) {
    const nid = newId(), {gid, skip, doneDates, res, ...c} = t;
    save('tasks', id, {skip: {[from]: true}}); save('tasks', nid, {...c, date: to, due: '', time: nt, repeat: '', until: '', gid: '', done: isDone(t, from), doneAt: isDone(t, from) ? today() : '', created: today(), ord: Date.now()});
    gsync(id, t); gsync(nid, null);
    toast(`Só este dia foi movido: ${say}.`, 'Desfazer', () => { const g = S.tasks[nid]?.gid, b = S.tasks[id]; if (g) gdel(g); save('tasks', nid, null); save('tasks', id, {skip: {[from]: false}}); gsync(id, b); redraw(); });
  } else {
    const old = {date: t.date || '', due: t.due || '', time: t.time || ''}, n = {time: nt}; if (t.date || !t.due) n.date = to; else n.due = to;
    save('tasks', id, n); gsync(id, t);
    toast(`Movido para ${say}.`, 'Desfazer', () => { const b = S.tasks[id]; save('tasks', id, old); gsync(id, b); redraw(); });
  }
}
document.addEventListener('pointerdown', e => {
  if (e.button || !['agenda', 'estudos'].includes(UI.v) || e.target.closest?.('.ck')) return;
  const k = e.target.closest?.('.ev:not(.gho),.allday .mc:not(.pz):not(.gho),.mon .mc:not(.pz):not(.gho),.dl .item,.nd .item'); if (!k || innerWidth <= 820 && k.closest('.mon')) return;
  const src = k.dataset.id ? k : $('[data-id]', k), id = src.dataset.id, from = src.dataset.d, sx = e.clientX, sy = e.clientY; let g = null, off = null, sc = 0, px = sx, py = sy, tgt = null, tm;
  const start = () => { const r = k.getBoundingClientRect(); off = [sx - r.left, sy - r.top]; g = k.cloneNode(true); g.className += ' evd'; g.style.cssText += `;left:0;top:0;width:${r.width}px;height:${r.height}px`; document.body.append(g); k.style.opacity = .3; evDrag = true; document.body.classList.add('grab'); navigator.vibrate?.(12); sc = setInterval(edge, 30); place(); };
  const place = () => {
    g.style.transform = `translate(${px - off[0]}px,${py - off[1]}px)`; const z = document.elementFromPoint(px, py)?.closest('[data-drop]'); $$('.drop').forEach(x => x !== z && x.classList.remove('drop')); z?.classList.add('drop'); tgt = z ? {d: z.dataset.drop} : null;
    if (z?.classList.contains('day')) { const m = Math.max(0, Math.min(1425, Math.round((py - (k.classList.contains('ev') ? off[1] : 0) - z.getBoundingClientRect().top) / 52 * 4) * 15)); tgt.time = `${p2(Math.floor(m / 60))}:${p2(m % 60)}`; if (k.classList.contains('ev')) g.textContent = `${tgt.time} ${S.tasks[id]?.title || ''}`; }
    else if (z?.parentElement.classList.contains('allday')) tgt.time = '';
  };
  const edge = () => { const w = $('#wkb'), r = w?.getBoundingClientRect(), m = $('#main'), b = m.getBoundingClientRect(); if (w && px > r.left && py > r.bottom - 34 && py < r.bottom + 40) w.scrollTop += 12; else if (w && py < r.top + 34 && py > r.top) w.scrollTop -= 12; else if (py > b.bottom - 60) m.scrollBy({top: 14, behavior: 'instant'}); else if (py < b.top + 60) m.scrollBy({top: -14, behavior: 'instant'}); else return; place(); };
  const mv = ev => { if (ev.pointerId !== e.pointerId) return; px = ev.clientX; py = ev.clientY; if (g) return place(); if (Math.hypot(px - sx, py - sy) > 6) { if (e.pointerType === 'mouse') start(); else end(ev); } };
  const block = ev => g && ev.preventDefault();
  const end = ev => {
    if (ev.pointerId !== e.pointerId) return; clearTimeout(tm); clearInterval(sc); removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); removeEventListener('touchmove', block);
    if (!g) return; g.remove(); g = null; k.style.opacity = ''; evDrag = false; document.body.classList.remove('grab'); $$('.drop').forEach(x => x.classList.remove('drop'));
    const eat = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, {capture: true, once: true}); setTimeout(() => removeEventListener('click', eat, true), 60);
    if (ev.type === 'pointerup' && tgt) moveTask(id, from, tgt.d, tgt.time); render();
  };
  if (e.pointerType !== 'mouse') tm = setTimeout(start, 280);
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('touchmove', block, {passive: false});
});
document.addEventListener('contextmenu', e => { if (evDrag || e.target.closest?.('.ev:not(.gho),.allday .mc:not(.pz):not(.gho),.mon .mc:not(.pz):not(.gho),.dl .item,.nd .item')) e.preventDefault(); });
