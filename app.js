// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS['circle-check']}</svg>`;
const col = c => /^(#[0-9a-f]{6}|var\(--[a-z]+\))$/i.test(c) ? c : 'var(--acc)';
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const monday = s => add(s, -((pd(s).getDay() + 6) % 7));
const fmt = (s, o) => pd(s).toLocaleDateString('pt-BR', o);
const short = s => { const n = diff(today(), s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : fmt(s, {weekday: 'short', day: '2-digit', month: '2-digit'}).replace('.', '') + (s.slice(0, 4) !== today().slice(0, 4) ? '/' + s.slice(0, 4) : ''); };
const up = s => s.charAt(0).toUpperCase() + s.slice(1);
const WD = ['D','S','T','Q','Q','S','S'], WDL = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'], MES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const mins = t => { const [h, m] = (t || '7:0').split(':').map(Number); return h * 60 + m; };
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('pl-' + k)); localStorage.setItem('pl-' + k, JSON.stringify(v)); } catch { return null; } };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

function toast(msg, act, fn, cls = '') {
  const t = document.createElement('div'); t.className = 'toast ' + cls; const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { fn?.(); t.remove(); }; t.append(b); }
  $('#toasts').append(t); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  setTimeout(() => t.remove(), cls ? 60000 : 6000);
}
function note(m) { const n = $('#note'); n.textContent = m; n.hidden = !m; }

const P = () => ({...DEF, ...(S.prefs.main || {})});
// tipos de tarefa criados pela pessoa: nome + cor. Sem tipo = cor neutra.
const NOCAT = {id: '', n: '', c: '#b9b2ab', i: 'circle-check'};
const cat = id => P().cats.find(x => x.id === id) || NOCAT;
const nextColor = () => SWATCH.find(c => !P().cats.some(x => x.c === c)) || SWATCH[P().cats.length % SWATCH.length];
const holC = {};
function holidays(y) {
  if (holC[y]) return holC[y];
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = (h + l - 7 * m + 114) % 31 + 1;
  const E = `${y}-${p2(mo)}-${p2(da)}`, o = {};
  for (const x in HOL_FIX) o[y + '-' + x] = HOL_FIX[x];
  o[E] = 'Páscoa'; o[add(E, -47)] = 'Carnaval'; o[add(E, -2)] = 'Sexta-feira Santa'; o[add(E, 60)] = 'Corpus Christi';
  return holC[y] = o;
}
const hol = s => holidays(+s.slice(0, 4))[s];

// ---------- tarefas ----------
const anchor = t => t.date || t.due || '';
function occurs(t, d) {
  const a = anchor(t); if (!a || d < a) return false;
  if (!t.repeat) return d === a;
  if (t.until && d > t.until || t.skip?.[d]) return false;
  const w = pd(d).getDay(), n = diff(a, d);
  switch (t.repeat) {
    case 'daily': return true;
    case 'weekdays': return w > 0 && w < 6;
    case 'weekly': return n % 7 === 0;
    case 'biweekly': return n % 14 === 0;
    case 'monthly': { const x = +a.slice(8), y = +d.slice(8), last = new Date(+d.slice(0, 4), +d.slice(5, 7), 0).getDate(); return y === Math.min(x, last); }
    case 'yearly': return d.slice(5) === a.slice(5);
  }
  return false;
}
const isDone = (t, d) => t.repeat ? !!t.doneDates?.[d] : !!t.done;
const byTime = (a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1;
const onF = d => on(d).filter(t => !UI.fcat || t.cat === UI.fcat);
// prazos que caem num dia diferente do dia marcado
const dues = d => list('tasks').filter(t => !t.repeat && !t.done && t.due === d && t.date && t.date !== d && (!UI.fcat || t.cat === UI.fcat));
const on = d => list('tasks').filter(t => occurs(t, d)).sort(byTime);
const late = () => list('tasks').filter(t => !t.repeat && !t.done && (t.due || t.date) && (t.due || t.date) < today()).sort((a, b) => (a.due || a.date) < (b.due || b.date) ? -1 : 1);
function setDone(id, d, v) {
  const t = S.tasks[id]; if (!t) return;
  if (t.repeat) return save('tasks', id, {doneDates: {[d]: v}});
  save('tasks', id, {done: v, doneAt: v ? today() : ''});
}
const rtOn = d => list('routines').filter(r => (r.days || [0,1,2,3,4,5,6]).includes(pd(d).getDay()) && d >= (r.from || '2000')).sort(byTime);
const rtDone = (d, id) => !!S.logs[d]?.done?.[id];
function dayScore(d) { const r = rtOn(d); return r.length ? r.filter(x => rtDone(d, x.id)).length / r.length : null; }
// sequência atual e recorde, contando só os dias em que a rotina existe
function rStreak(r) { let run = 0, best = 0; for (let d = r.from && r.from > add(today(), -400) ? r.from : add(today(), -400); d <= today(); d = add(d, 1)) { if (!(r.days || []).includes(pd(d).getDay())) continue; if (rtDone(d, r.id)) best = Math.max(best, ++run); else if (d !== today()) run = 0; } return [run, best]; }
function dayTotals(d) { const t = on(d), r = rtOn(d), a = t.length + r.length, k = t.filter(x => isDone(x, d)).length + r.filter(x => rtDone(d, x.id)).length; return [k, a]; }

// "amanhã 14h reunião com a equipe #trabalho" vira tarefa pronta
function parseQuick(s) {
  const o = {title: s, date: '', time: '', cat: '', prio: 0}; const cut = (re, f) => { const m = o.title.match(re); if (m && f(m) !== false) o.title = o.title.replace(m[0], ' '); };
  const plain = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  cut(/(^|\s)#(\S+)/, m => { const c = P().cats.find(c => plain(c.n).startsWith(plain(m[2]))); if (c) o.cat = c.id; else return false; });
  cut(/(^|\s)!(\s|$)/, () => o.prio = 2);
  cut(/(^|\s)depois de amanh[ãa](?=\s|$)/i, () => o.date = add(today(), 2));
  if (!o.date) cut(/(^|\s)amanh[ãa](?=\s|$)/i, () => o.date = add(today(), 1));
  if (!o.date) cut(/(^|\s)hoje(?=\s|$)/i, () => o.date = today());
  if (!o.date) cut(/(^|\s)(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?=\s|$)/, m => { let y = +(m[4] || today().slice(0, 4)), x = `${y}-${p2(m[3])}-${p2(m[2])}`; if (!m[4] && x < today()) x = `${y + 1}${x.slice(4)}`; if (+m[3] <= 12 && +m[2] <= 31) o.date = ymd(pd(x)); });
  if (!o.date) cut(/(^|\s)(domingo|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado)(-feira)?(?=\s|$)/i, m => { const w = WDL.findIndex(x => plain(x) === plain(m[2])); o.date = add(today(), ((w - pd(today()).getDay() + 6) % 7) + 1); });
  cut(/(^|\s)(?:[àa]s\s+)?([01]?\d|2[0-3])(?:h([0-5]\d)?|:([0-5]\d))(?=\s|$)/i, m => o.time = p2(m[2]) + ':' + (m[3] || m[4] || '00'));
  if (o.time && !o.date) o.date = today();
  o.title = up(o.title.replace(/\s+/g, ' ').trim()); return o;
}

// ---------- estado da tela ----------
const UI = {v: 'painel', cal: 'semana', d: today(), mt: null, q: '', qi: null, fcat: '', gr: 8, rw: today()};
const NAV = [['painel','layout-dashboard','Painel'],['agenda','calendar-days','Agenda'],['rotinas','list-checks','Rotinas'],['estudos','graduation-cap','Estudos'],['leitura','book-open','Leitura'],['reunioes','users','Reuniões'],['metas','target','Meu ano'],['graficos','chart-column','Gráficos'],['foco','timer','Pomodoro'],['ajustes','settings','Ajustes']];
let deferred = false, evDrag = false;

function dueTag(t) { if (!t.due || t.done) return ''; const n = diff(today(), t.due); return `<span class="due ${n < 0 ? 'bad' : n <= 2 ? 'near' : ''}">${ic('flag')}Prazo final ${fmt(t.due, {day: '2-digit', month: '2-digit'})}${n < 0 ? ' (venceu)' : n === 0 ? ' (hoje)' : n === 1 ? ' (amanhã)' : ` (${n} dias)`}</span>`; }
function item(t, d, x = {}) {
  const c = cat(t.cat), k = isDone(t, d);
  return `<div class="item ${k ? 'done' : ''} ${c.id ? 'typed' : ''}" style="--c:${col(c.c)}"><button class="ck ${k ? 'on' : ''}" data-a="done" data-id="${esc(t.id)}" data-d="${d}" aria-label="${k ? 'Reabrir' : 'Concluir'} ${esc(t.title)}"><i>${ic('check')}</i></button><span class="badge">${ic(t.icon || c.i)}</span><div class="t" data-a="edit-task" data-id="${esc(t.id)}" data-d="${d}"><b>${esc(t.title)}</b><span class="sm mute">${[x.when && !t.due ? short(t.date) : '', t.time || '', c.n ? `<span class="tp">${esc(c.n)}</span>` : ''].filter(Boolean).join(' · ')}</span>${dueTag(t)}</div>${t.prio === 2 && !k ? `<span class="chip late">${ic('flag')}Alta</span>` : ''}${d ? `<button class="ib dup" data-a="dup" data-id="${esc(t.id)}" data-d="${d}" aria-label="Duplicar ${esc(t.title)}" title="Duplicar">${ic('copy')}</button>` : ''}</div>`;
}
function dueMark(t) { return `<button class="mc pz" style="--c:${col(cat(t.cat).c)}" data-a="edit-task" data-id="${esc(t.id)}" title="Prazo final: ${esc(t.title)}">${ic('flag')}<span>Prazo: ${esc(t.title)}</span></button>`; }
// legenda ao lado: mostra os tipos, conta as abertas, filtra ao tocar e deixa editar
const legOpen = id => UI.lx?.[id] ?? innerWidth > 1080;
function legList(c, L) {
  if (!L.length) return '<p class="sm mute">Nada aberto.</p>';
  const all = UI.la?.[c.id], d2 = d => fmt(d, {day: '2-digit', month: '2-digit'});
  return L.slice(0, all ? undefined : 6).map(t => { const n = t.due ? diff(today(), t.due) : 9; return `<button data-a="edit-task" data-id="${esc(t.id)}"><span>${esc(t.title)}</span><small class="${n < 0 ? 'bad' : n <= 2 ? 'near' : ''}">${t.due ? `Prazo ${d2(t.due)}${n < 0 ? ' (venceu)' : n === 0 ? ' (hoje)' : n === 1 ? ' (amanhã)' : ''}` : t.repeat ? 'Repete' : t.date ? d2(t.date) + (t.time ? ' às ' + esc(t.time) : '') : 'Sem data'}</small></button>`; }).join('') + (L.length > 6 ? `<button class="more" data-a="leg-all" data-id="${esc(c.id)}">${all ? 'Mostrar menos' : `Ver mais ${L.length - 6}`}</button>` : '');
}
function legend() {
  const C = P().cats, k = t => t.due || (t.repeat ? '9998' : t.date) || '9999';
  const T = list('tasks').filter(t => !t.done && !(t.repeat && t.until && t.until < today())).sort((a, b) => k(a).localeCompare(k(b)) || (a.time || '').localeCompare(b.time || ''));
  return `<aside class="leg card"><header><h2>Legenda</h2><button class="link" data-a="new-cat">Novo tipo</button></header>${C.length ? `<div class="lgs">${C.map(c => { const L = T.filter(t => t.cat === c.id), o = legOpen(c.id); return `<div class="lg ${UI.fcat === c.id ? 'on' : ''} ${o ? 'open' : ''}" style="--c:${col(c.c)}"><div class="lgt"><button data-a="leg" data-id="${esc(c.id)}" aria-pressed="${UI.fcat === c.id}"><i></i><span>${esc(c.n)}</span><b class="num">${L.length}</b></button><button class="ib" data-a="leg-x" data-id="${esc(c.id)}" aria-expanded="${o}" aria-label="${o ? 'Esconder' : 'Mostrar'} tarefas de ${esc(c.n)}">${ic(o ? 'chevron-up' : 'chevron-down')}</button><button class="ib" data-a="edit-cat" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.n)}">${ic('pencil')}</button></div>${o ? `<div class="lgl">${legList(c, L)}</div>` : ''}</div>`; }).join('')}</div><p class="sm mute lgh">${UI.fcat ? '<button class="link sm" data-a="leg" data-id="">Mostrar tudo</button>' : 'Toque em um tipo para ver só ele.'}</p>` : '<p class="empty">Crie um tipo para cada coisa e dê uma cor. Exemplo: Despachar documento, em vermelho.</p>'}</aside>`;
}
// tarefas sem dia nem prazo: ficam ao lado da Agenda até ganharem uma data
function noDate() {
  const T = list('tasks').filter(t => !anchor(t) && (!t.done || t.doneAt === today()) && (!UI.fcat || t.cat === UI.fcat)).sort((a, b) => !!a.done - !!b.done || (b.prio || 0) - (a.prio || 0) || (a.ord || 0) - (b.ord || 0));
  return `<section class="card nd"><header><h2>Sem data</h2><button class="link" data-a="new-nd">Adicionar</button></header>${T.map(t => item(t, '')).join('') || '<p class="empty">O que você lançar sem dia fica guardado aqui.</p>'}${T.length && innerWidth > 1080 ? '<p class="sm mute" style="margin-top:8px">Arraste para um dia do calendário.</p>' : ''}</section>`;
}
const withLeg = h => { const [a, b] = h.split('<!--c-->'); return `${a}<div class="wl"><div>${b}</div><div class="wls">${legend()}${noDate()}</div></div>`; };
function rtItem(r, d) {
  const k = rtDone(d, r.id);
  return `<div class="item ${k ? 'done' : ''}" style="--c:${col(r.color)}"><button class="ck ${k ? 'on' : ''}" data-a="rt" data-id="${esc(r.id)}" data-d="${d}" aria-label="${k ? 'Desmarcar' : 'Marcar'} ${esc(r.title)}"><i>${ic('check')}</i></button><span class="badge">${ic(r.icon)}</span><div class="t" data-a="edit-rt" data-id="${esc(r.id)}"><b>${esc(r.title)}</b>${r.time ? `<span class="sm mute">${esc(r.time)}</span>` : ''}</div></div>`;
}
const bar = (p, c) => `<div class="bar" style="--c:${col(c)}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const ring = (p, c, r = 44, s = 104) => { const L = 2 * Math.PI * r; return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="#2f2c2a"/><circle class="v" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="${c}" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - Math.min(1, p))}" ${p ? '' : 'opacity="0"'}/></svg>`; };
function quoteNow() { const all = [...QUOTES, ...P().quotes.map(q => [q.t, q.a, ''])], i = UI.qi ?? (diff('2026-01-01', today()) * 7 + Math.floor(new Date().getHours() / 6)); return all[((i % all.length) + all.length) % all.length]; }
function countCard(c) {
  const n = c.kind === 'since' ? diff(c.date, today()) : diff(today(), c.date);
  return `<button class="count" style="--c:${col(c.color)}" data-a="edit-count" data-id="${esc(c.id)}">${ic(c.icon || 'hourglass')}<b class="num">${n === 0 ? 'Hoje' : Math.abs(n)}</b><span class="sm">${n === 0 ? 'é o dia' : (c.kind === 'since' ? (n < 0 ? 'dias para começar' : Math.abs(n) === 1 ? 'dia desde' : 'dias desde') : n < 0 ? 'dias atrás' : n === 1 ? 'dia para' : 'dias para')}</span><span class="t">${esc(c.title)}</span></button>`;
}
const counts = () => list('counts').filter(c => c.date && !(c.exam && (c.st === 'feito' || c.date < today()))).sort((a, b) => Math.abs(diff(today(), a.date)) - Math.abs(diff(today(), b.date)));
const goalP = g => { const a = +g.start || 0, b = +g.target, c = +g.cur || 0; return b === a ? 0 : Math.max(0, Math.min(100, (c - a) / (b - a) * 100)); };
function goalRow(g) { const p = goalP(g), c = col(g.color); return `<div class="item" style="--c:${c}"><span class="badge">${ic(g.icon || 'target')}</span><div class="t" data-a="edit-goal" data-id="${esc(g.id)}"><div class="row between"><b>${esc(g.title)}</b><span class="num" style="font-weight:600">${Math.round(p)}%</span></div><div style="margin:6px 0 4px">${bar(p, c)}</div><span class="sm mute">${esc(g.cur ?? 0)} de ${esc(g.target)} ${esc(g.unit)}${g.due ? ' · até ' + short(g.due) : ''}</span></div><button class="ib" data-a="goal-up" data-id="${esc(g.id)}" aria-label="Lançar progresso em ${esc(g.title)}">${ic('plus')}</button></div>`; }

// ---------- telas ----------
const V = {
  agenda() {
    const d = UI.d, m = UI.cal, ws = monday(d);
    const ttl = m === 'ano' ? d.slice(0, 4) : m === 'mes' ? `${MES[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : m === 'dia' ? up(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'})) : `${fmt(ws, {day: 'numeric', month: 'short'})} a ${fmt(add(ws, 6), {day: 'numeric', month: 'short', year: 'numeric'})}`.replace(/\./g, '');
    const head = `<div class="head"><h1>${ttl}</h1><div class="row wrap"><button class="ib" data-a="cal-mv" data-n="-1" aria-label="Anterior">${ic('chevron-left')}</button><button class="btn" data-a="cal-now">Hoje</button><button class="ib" data-a="cal-mv" data-n="1" aria-label="Próximo">${ic('chevron-right')}</button><div class="seg">${[['dia','Dia'],['semana','Semana'],['mes','Mês'],['ano','Ano']].map(([k, n]) => `<button class="${m === k ? 'on' : ''}" data-a="cal" data-v="${k}">${n}</button>`).join('')}</div></div></div><!--c-->`;
    if (m === 'ano') {
      const y = +d.slice(0, 4);
      return head + `<div class="year">${MES.map((n, i) => { const a = `${y}-${p2(i + 1)}-01`, off = (pd(a).getDay() + 6) % 7, len = new Date(y, i + 1, 0).getDate(); let s = '<span></span>'.repeat(off); for (let j = 1; j <= len; j++) { const x = `${y}-${p2(i + 1)}-${p2(j)}`, c = onF(x).filter(t => !['daily', 'weekdays'].includes(t.repeat)).length; s += `<span class="${x === today() ? 'now ' : ''}${hol(x) ? 'ho' : ''}" ${c ? `style="background:color-mix(in srgb,var(--acc) ${Math.min(75, 18 + c * 14)}%,transparent)"` : ''}>${j}</span>`; } return `<button class="card m" data-a="cal-to" data-d="${a}" data-v="mes"><h3>${n}</h3><div class="mini">${['S','T','Q','Q','S','S','D'].map(w => `<span class="mute">${w}</span>`).join('')}${s}</div></button>`; }).join('')}</div>`;
    }
    if (m === 'mes') {
      const f = d.slice(0, 8) + '01', st = monday(f); let s = ''; const phone = innerWidth <= 820;
      for (let i = 0; i < 42; i++) { const x = add(st, i), T = onF(x), H = hol(x); if (i === 35 && x.slice(0, 7) !== d.slice(0, 7)) break; s += `<div class="d ${x.slice(0, 7) !== d.slice(0, 7) ? 'out' : ''} ${x === today() ? 'now' : ''} ${H ? 'hd2' : ''}" data-drop="${x}" data-a="${phone ? 'cal-to' : 'new-at'}" data-v="mes" data-d="${x}" ${phone && x === d ? 'style="background:#2f2c2a"' : ''}><button class="n" data-a="cal-to" data-d="${x}" data-v="${phone ? 'mes' : 'dia'}" aria-label="${fmt(x, {day: 'numeric', month: 'long'})}">${+x.slice(8)}</button>${H ? `<span class="hol">${H}</span>` : ''}${dues(x).slice(0, 3).map(dueMark).join('')}${T.slice(0, 4).map(t => `<button class="mc ${isDone(t, x) ? 'done' : ''}" style="--c:${col(cat(t.cat).c)}" data-a="${phone ? 'cal-to' : 'edit-task'}" data-v="mes" data-id="${esc(t.id)}" data-d="${x}">${ic(t.icon || cat(t.cat).i)}<span>${esc(t.time ? t.time + ' ' : '')}${esc(t.title)}</span></button>`).join('')}${T.length > 4 && !phone ? `<span class="sm mute">+${T.length - 4}</span>` : ''}</div>`; }
      return head + `<div class="card" style="padding:0;overflow:hidden"><div class="mon">${['seg','ter','qua','qui','sex','sáb','dom'].map(w => `<div class="dn">${w}</div>`).join('')}${s}</div></div>${phone ? `<div class="card" style="margin-top:14px"><header><h2>${up(fmt(d, {weekday: 'long', day: 'numeric'}))}</h2><button class="link" data-a="new-at" data-d="${d}">Adicionar</button></header>${hol(d) ? `<p class="hol">${hol(d)}</p>` : ''}${dues(d).map(dueMark).join('')}${onF(d).map(t => item(t, d)).join('') || (dues(d).length ? '' : '<p class="empty">Dia livre.</p>')}</div>` : ''}`;
    }
    const n = m === 'dia' ? 1 : 7, days = Array.from({length: n}, (_, i) => add(m === 'dia' ? d : ws, i));
    if (n === 7 && innerWidth <= 820) return head + `<div class="card">${days.map(x => `<section class="dl ${x === today() ? 'now' : ''}" data-drop="${x}"><h3><span class="grow">${WDL[pd(x).getDay()]}, ${+x.slice(8)}${hol(x) ? ` <span class="hol">${hol(x)}</span>` : ''}</span><button class="ib" data-a="new-at" data-d="${x}" aria-label="Adicionar em ${WDL[pd(x).getDay()]}">${ic('plus')}</button></h3>${dues(x).map(dueMark).join('')}${onF(x).map(t => item(t, x)).join('')}</section>`).join('')}</div>`;
    return head + `<div class="card" style="padding:0;overflow:hidden"><div class="wk wkh" style="--n:${n}"><span></span>${days.map(x => `<button class="${x === today() ? 'now' : ''}" data-a="cal-to" data-v="dia" data-d="${x}">${fmt(x, {weekday: 'short'}).replace('.', '')}<b>${+x.slice(8)}</b></button>`).join('')}</div>
    <div class="wk allday" style="--n:${n}"><span class="sm mute" style="padding:6px;text-align:right">dia</span>${days.map(x => `<div data-drop="${x}">${hol(x) ? `<span class="hol">${hol(x)}</span>` : ''}${dues(x).map(dueMark).join('')}${onF(x).filter(t => !t.time).map(t => `<button class="mc ${isDone(t, x) ? 'done' : ''}" style="--c:${col(cat(t.cat).c)}" data-a="edit-task" data-id="${esc(t.id)}" data-d="${x}">${ic(t.icon || cat(t.cat).i)}<span>${esc(t.title)}</span></button>`).join('')}</div>`).join('')}</div>
    <div class="wkb" id="wkb"><div class="wk" style="--n:${n}"><div class="hours">${Array.from({length: 23}, (_, i) => `<span class="h num" style="top:${(i + 1) * 52}px">${p2(i + 1)}h</span>`).join('')}</div>${days.map(x => `<div class="day ${x === today() ? 'now' : ''}" data-drop="${x}" data-a="new-slot" data-d="${x}">${x === today() ? `<div class="nowl" style="top:${(new Date().getHours() * 60 + new Date().getMinutes()) / 60 * 52}px"></div>` : ''}${lanes(onF(x).filter(t => t.time)).map(([t, l, L]) => `<button class="ev ${isDone(t, x) ? 'done' : ''}" style="--c:${col(cat(t.cat).c)};top:${mins(t.time) / 60 * 52}px;height:${Math.max(24, (t.dur || 60) / 60 * 52 - 2)}px;left:calc(${l / L * 100}% + 2px);width:calc(${100 / L}% - 4px)" data-a="edit-task" data-id="${esc(t.id)}" data-d="${x}">${esc(t.time)} ${esc(t.title)}${t.due ? `<small>Prazo ${fmt(t.due, {day: '2-digit', month: '2-digit'})}</small>` : ''}</button>`).join('')}</div>`).join('')}</div></div></div>`;
  },

  rotinas() {
    const ws = monday(UI.rw), D = Array.from({length: 7}, (_, i) => add(ws, i)), R = list('routines').sort(byTime), y = UI.rw.slice(0, 4);
    const st = monday(y + '-01-01'); let heat = '';
    if (R.length) for (let i = 0; i < 371; i++) { const x = add(st, i), s = x > today() ? null : dayScore(x); heat += `<i title="${fmt(x, {day: '2-digit', month: '2-digit'})}${s === null ? '' : ': ' + Math.round(s * 100) + '%'}" style="${x.slice(0, 4) !== y ? 'visibility:hidden' : s ? `background:color-mix(in srgb,var(--acc) ${Math.round(20 + s * 80)}%,transparent)` : ''}"></i>`; }
    return `<div class="head"><h1>Rotinas</h1><div class="row"><button class="ib" data-a="rw" data-n="-7" aria-label="Semana anterior">${ic('chevron-left')}</button><button class="btn" data-a="rw" data-n="0">${fmt(ws, {day: 'numeric', month: 'short'}).replace('.', '')}</button><button class="ib" data-a="rw" data-n="7" aria-label="Próxima semana">${ic('chevron-right')}</button><button class="btn pri" data-a="new-rt">${ic('plus')}Rotina</button></div></div>
    <section class="card">${R.length ? `<div class="rt hd"><span class="nm"></span>${D.map(x => `<span ${x === today() ? 'style="color:var(--acc);font-weight:700"' : ''}>${WD[pd(x).getDay()]}<br>${+x.slice(8)}</span>`).join('')}<span class="pc">semana</span></div>${R.map(r => { const ds = D.filter(x => (r.days || []).includes(pd(x).getDay())), k = ds.filter(x => rtDone(x, r.id)).length; return `<div class="rt" style="--c:${col(r.color)}"><button class="nm" data-a="edit-rt" data-id="${esc(r.id)}"><span class="badge">${ic(r.icon)}</span><span>${esc(r.title)}${r.time ? `<br><span class="sm mute">${esc(r.time)}</span>` : ''}</span></button>${D.map(x => ds.includes(x) ? `<button class="ck ${rtDone(x, r.id) ? 'on' : ''}" style="margin:0" data-a="rt" data-id="${esc(r.id)}" data-d="${x}" aria-label="${esc(r.title)}, ${WDL[pd(x).getDay()]}"><i>${ic('check')}</i></button>` : '<span class="off"></span>').join('')}<span class="pc num" style="text-align:center;font-weight:600">${ds.length ? Math.round(k / ds.length * 100) : 0}%</span></div>`; }).join('')}` : `<p class="empty">Crie rotinas com ícone, cor, horário e dias da semana. Depois é só marcar.</p>`}</section>
    ${R.length ? `<section class="card" style="margin-top:16px"><header><h2>Constância em ${y}</h2><span class="sm mute">mais claro, mais rotinas cumpridas</span></header><div class="scroll" id="heat"><div class="heat">${heat}</div></div></section>` : ''}`;
  },

  reunioes() {
    const M = list('meetings').sort((a, b) => (b.date || '') + (b.time || '') < (a.date || '') + (a.time || '') ? -1 : 1), q = UI.q.toLowerCase();
    const F = M.filter(m => !q || [m.title, m.who, m.text, m.summary, m.trans].join(' ').toLowerCase().includes(q)), m = UI.mt && S.meetings[UI.mt] ? {...S.meetings[UI.mt], id: UI.mt} : null;
    const left = `<section class="card"><input id="mq" data-c="mq" type="search" placeholder="Buscar nas pautas" aria-label="Buscar nas pautas" value="${esc(UI.q)}"><div style="margin-top:10px;display:grid;gap:4px"><button class="mt ${UI.mt === 'all' ? 'on' : ''}" data-a="open-mt" data-id="all"><b>Consolidado geral</b><span class="sm mute">decisões e ordens de todas as reuniões</span></button>${F.map(x => `<button class="mt ${UI.mt === x.id ? 'on' : ''}" data-a="open-mt" data-id="${esc(x.id)}"><b>${esc(x.title || 'Sem título')}</b><span class="sm mute">${short(x.date)} ${esc(x.time)}${x.who ? ' · ' + esc(x.who) : ''}</span></button>`).join('')}</div>${M.length && !F.length ? '<p class="empty">Nada encontrado.</p>' : ''}</section>`;
    const phone = innerWidth <= 1000;
    let right = `<section class="card"><p class="empty">Crie uma pauta, digite o que foi dito e depois separe em resumo, decisões e tarefas.</p><button class="btn pri" data-a="new-mt">${ic('plus')}Nova pauta</button></section>`;
    if (UI.mt === 'all') {
      const A = M.flatMap(x => (x.actions || []).map((a, i) => ({...a, i, m: x}))), O = A.filter(a => a.taskId ? !S.tasks[a.taskId]?.done && S.tasks[a.taskId] : true);
      right = `<div class="stack"><section class="card"><header><h2>Ordens em aberto</h2><span class="chip" style="--c:var(--lit)">${O.length}</span></header>${O.map(a => `<div class="item"><div class="t" data-a="open-mt" data-id="${esc(a.m.id)}"><b>${esc(a.t)}</b><span class="sm mute">${esc(a.m.who || a.m.title || '')} · ${short(a.m.date)}${a.due ? ' · prazo ' + short(a.due) : ''}</span></div>${a.taskId ? '<span class="chip" style="--c:var(--lit)">na agenda</span>' : `<button class="btn" data-a="act-task" data-id="${esc(a.m.id)}" data-i="${a.i}">Virar tarefa</button>`}</div>`).join('') || '<p class="empty">Nenhuma ordem em aberto.</p>'}</section>
      <section class="card"><header><h2>Resumos e decisões</h2></header>${M.filter(x => x.summary || x.decisions?.length).map(x => `<div class="dl"><h3>${esc(x.title || 'Sem título')} <span class="sm mute">${short(x.date)}</span></h3><p style="white-space:pre-wrap">${esc(x.summary)}</p>${x.decisions?.length ? `<ul style="margin:6px 0 0;padding-left:20px">${x.decisions.map(z => `<li>${esc(z)}</li>`).join('')}</ul>` : ''}</div>`).join('') || '<p class="empty">As pautas consolidadas aparecem aqui.</p>'}</section></div>`;
    } else if (m) {
      right = `<div class="stack" id="med"><section class="card stack"><input class="big" id="m-title" data-m="title" value="${esc(m.title)}" placeholder="Assunto da reunião" aria-label="Assunto da reunião"><div class="g2"><label class="f">Data<input id="m-date" type="date" data-m="date" value="${esc(m.date)}"></label><label class="f">Hora<input id="m-time" type="time" data-m="time" value="${esc(m.time)}"></label><label class="f">Quem conduziu<input id="m-who" data-m="who" value="${esc(m.who)}" placeholder="Ex.: seu gerente"></label><label class="f">Local<input id="m-place" data-m="place" value="${esc(m.place)}"></label></div></section>
      <section class="card stack"><label class="f">Anotações<textarea id="m-text" data-m="text" rows="12" placeholder="Digite solto, um assunto por linha. No celular e no tablet, use o microfone do teclado para ditar.">${esc(m.text)}</textarea></label></section>
      <section class="card stack"><h2>Consolidado</h2><label class="f">Resumo<textarea id="m-summary" data-m="summary" rows="4">${esc(m.summary)}</textarea></label><label class="f">Decisões, uma por linha<textarea id="m-dec" data-m="decisions" rows="3">${esc((m.decisions || []).join('\n'))}</textarea></label>${m.trans ? `<details><summary class="link">Texto que estava escrito à mão</summary><p style="white-space:pre-wrap;margin-top:8px">${esc(m.trans)}</p></details>` : ''}
      <div><h3>Ordens e tarefas</h3>${(m.actions || []).map((a, i) => `<div class="act"><input id="ac-${i}" data-act="${i}" value="${esc(a.t)}" aria-label="Ordem"><input id="ad-${i}" type="date" data-actd="${i}" value="${esc(a.due)}" aria-label="Prazo">${a.taskId && S.tasks[a.taskId] ? `<button class="btn" data-a="edit-task" data-id="${esc(a.taskId)}">${ic('check')}Na agenda</button>` : `<button class="btn" data-a="act-task" data-id="${esc(m.id)}" data-i="${i}">Virar tarefa</button>`}<button class="ib" data-a="act-del" data-i="${i}" aria-label="Remover ordem">${ic('x')}</button></div>`).join('')}<div class="row wrap" style="margin-top:12px"><button class="btn" data-a="act-add">${ic('plus')}Ordem</button>${(m.actions || []).filter(a => !a.taskId && a.t).length > 1 ? '<button class="btn" data-a="act-all">Virar todas em tarefas</button>' : ''}</div></div></section>
      <div class="row wrap"><button class="btn" data-a="mt-copy">${ic('copy')}Copiar consolidado</button><button class="btn bad" data-a="mt-del">${ic('trash-2')}Apagar pauta</button></div></div>`;
      if (phone) return `<div class="head"><button class="btn" data-a="open-mt" data-id="">${ic('chevron-left')}Pautas</button></div>${right}`;
    }
    if (phone && UI.mt === 'all') return `<div class="head"><button class="btn" data-a="open-mt" data-id="">${ic('chevron-left')}Pautas</button></div>${right}`;
    return `<div class="head"><h1>Reuniões</h1><button class="btn pri" data-a="new-mt">${ic('plus')}Nova pauta</button></div>${phone && M.length ? left : `<div class="split">${left}${right}</div>`}`;
  },

  metas() {
    return `<div class="head"><h1>Metas e contadores</h1><div class="row wrap"><button class="btn" data-a="new-count">${ic('hourglass')}Contador</button><button class="btn pri" data-a="new-goal">${ic('plus')}Meta</button></div></div><div class="counts" style="margin-bottom:18px">${counts().map(countCard).join('')}</div><section class="card"><h2>Metas</h2>${list('goals').map(goalRow).join('') || '<p class="empty">Exemplos: livros lidos, peso, valor guardado, aulas do concurso. Você define o número de partida, o alvo e o prazo.</p>'}</section>`;
  },

  graficos() {
    const n = UI.gr, ws = monday(today()), W = Array.from({length: n}, (_, i) => add(ws, (i - n + 1) * 7)), from = W[0], T = list('tasks');
    const doneIn = a => { let k = T.filter(t => !t.repeat && t.done && t.doneAt >= a && t.doneAt < add(a, 7)).length; for (const t of T) if (t.repeat) for (const x in t.doneDates || {}) if (t.doneDates[x] && x >= a && x < add(a, 7)) k++; return k; };
    const B = W.map(doneIn), mx = Math.max(1, ...B), RT = W.map(a => { let s = 0, c = 0; for (let i = 0; i < 7; i++) { const x = add(a, i); if (x > today()) break; const v = dayScore(x); if (v !== null) { s += v; c++; } } return c ? Math.round(s / c * 100) : 0; }), FC = W.map(a => { let s = 0; for (let i = 0; i < 7; i++) s += S.logs[add(a, i)]?.focus || 0; return Math.round(s / 6) / 10; }), fm = Math.max(1, ...FC);
    const C = [...P().cats, {...NOCAT, n: 'Sem tipo'}].map(c => [c, T.filter(t => cat(t.cat).id === c.id).reduce((s, t) => s + (t.repeat ? Object.entries(t.doneDates || {}).filter(([x, v]) => v && x >= from).length : t.done && t.doneAt >= from ? 1 : 0), 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), cm = Math.max(1, ...C.map(x => x[1]));
    const lb = a => `${+a.slice(8)}/${+a.slice(5, 7)}`, cols = (A, m, c, u) => `<div class="cols" style="--c:${c}">${A.map((v, i) => `<div><b class="num">${String(v).replace('.', ',')}${u}</b><i style="height:${v / m * 72}%"></i><span>${lb(W[i])}</span></div>`).join('')}</div>`;
    return `<div class="head"><h1>Gráficos</h1><div class="seg">${[[4,'4 sem'],[8,'8 sem'],[12,'12 sem']].map(([k, l]) => `<button class="${n === k ? 'on' : ''}" data-a="gr" data-n="${k}">${l}</button>`).join('')}</div></div><div class="dash">
    <section class="card w6"><h2>Tarefas concluídas por semana</h2>${cols(B, mx, 'var(--acc)', '')}</section><section class="card w6"><h2>Rotinas cumpridas por semana</h2>${cols(RT, 100, 'var(--lit)', '%')}</section>
    <section class="card w6"><header><h2>Onde foi seu esforço</h2><span class="sm mute">tarefas concluídas</span></header>${C.map(([c, v]) => `<div class="hb"><span>${esc(c.n)}</span>${bar(v / cm * 100, c.c)}<b class="num">${v}</b></div>`).join('') || '<p class="empty">Conclua tarefas para ver a divisão por categoria.</p>'}</section>
    <section class="card w6"><h2>Horas de pomodoro por semana</h2>${cols(FC, fm, '#ffd0a3', 'h')}</section>
    <section class="card w6"><h2>Páginas lidas por semana</h2>${(A => cols(A, Math.max(1, ...A), 'var(--lit)', ''))(W.map(a => { let v = 0; for (let i = 0; i < 7; i++) v += S.logs[add(a, i)]?.pages || 0; return v; }))}</section></div>`;
  },

  foco() {
    const f = focusState(), p = P(), g = S.logs[today()] || {}, d = today(), op = [...new Map([...(S.tasks[F.task]?.st ? [{...S.tasks[F.task], id: F.task}] : []), ...stAll(d).filter(t => !isDone(t, d)), ...late(), ...on(d).filter(t => !isDone(t, d)), ...list('tasks').filter(t => !t.done && !t.repeat)].map(t => [t.id, t])).values()].slice(0, 60), W = Array.from({length: 7}, (_, i) => add(d, i - 6)), v = W.map(x => S.logs[x]?.focus || 0), mx = Math.max(60, ...v);
    return `<div class="head"><h1>Pomodoro</h1><div class="seg">${Object.entries(PK).map(([k, x]) => `<button class="${f.kind === k ? 'on' : ''}" data-a="f-kind" data-v="${k}">${x.n}</button>`).join('')}</div></div><div class="dash"><section class="card focus w8"><div class="clock" id="fring">${ring(f.left / f.total, PK[f.kind].c, 134, 290).replace('width="290" height="290"', 'width="100%"')}<b class="num" id="fck">${mmss(f.left)}</b></div>${pomoDots()}<div class="row wrap" style="justify-content:center"><button class="btn pri" data-a="f-go">${ic(f.run ? 'pause' : 'play')}${f.run ? 'Pausar' : 'Começar'}</button><button class="btn" data-a="f-skip">${ic('skip-forward')}Pular etapa</button><button class="btn" data-a="f-reset">${ic('rotate-ccw')}Zerar</button></div><label class="f" style="width:min(420px,100%);text-align:left">No que você vai trabalhar<select id="ftask" data-c="ftask"><option value="">Sem tarefa</option>${op.map(t => `<option value="${esc(t.id)}" ${F.task === t.id ? 'selected' : ''}>${esc(t.title)}${t.pomos ? ` (${t.pomos})` : ''}</option>`).join('')}</select></label></section>
    <section class="card"><h2>Hoje</h2><p class="bign num" style="margin:14px 0 4px">${g.pomos || 0}<small> ${g.pomos === 1 ? 'pomodoro' : 'pomodoros'}</small></p><p class="mute">${g.focus || 0} min de foco</p><h3 style="margin:22px 0 0">Últimos 7 dias</h3><div class="sl" style="height:130px">${W.map((x, i) => `<div class="${i === 6 ? 'now' : ''}" title="${v[i]} min"><i style="height:${v[i] / mx * 110}px"></i>${WD[pd(x).getDay()]}</div>`).join('')}</div><p class="sm mute" style="margin-top:16px">${p.focus} min de foco, ${p.rest} de pausa curta e ${p.long} de pausa longa a cada ${p.cycle} pomodoros. Mude em Ajustes.</p></section></div>`;
  },

  ajustes() {
    const p = P(), sw = (k, t) => `<label class="sw"><input type="checkbox" id="s-${k}" data-p="${k}" ${p[k] ? 'checked' : ''}>${t}</label>`;
    return `<div class="head"><h1>Ajustes</h1></div><div class="dash">
    <section class="card w6 stack"><h2>Instalar e acessar</h2><p id="inst" class="mute">No iPhone, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. No Android e no computador, abra no Chrome e escolha Instalar app no menu.</p><button class="btn" id="binst" hidden>${ic('monitor')}Instalar no computador</button><p class="sm mute">Os dados ficam só neste aparelho. Para levar a outro, baixe uma cópia aqui e restaure lá.</p></section>
    <section class="card w12 stack"><h2>Fundo</h2><div class="walls">${Object.entries(WALLS).map(([k, [n]]) => `<button class="${Wall.kind === k ? 'on' : ''}" data-a="wall" data-v="${k}" aria-pressed="${Wall.kind === k}"><i class="${k}"></i>${n}</button>`).join('')}</div><h2>Paleta de cores</h2>${themePick()}</section>
    <section class="card w6 stack"><h2>Avisos</h2>${sw('gcal', 'Oferecer para pôr os avisos na agenda do celular')}${sw('sound', 'Som quando o aviso aparece aqui dentro')}<button class="btn" id="bnot" hidden>${ic('bell')}Ligar notificações do computador</button><button class="btn" data-a="test-al">${ic('bell')}Testar aviso</button></section>
    <section class="card w6 stack"><h2>Você e o visual</h2><label class="f">Como quer ser chamado<input id="s-name" data-p="name" value="${esc(p.name)}"></label>${sw('motion', 'Plano de fundo animado')}${sw('hello', 'Tela de boas-vindas ao abrir')}<button class="btn" data-a="hello">${ic('sun')}Ver boas-vindas</button>${sw('auto', 'Pomodoro: começar a próxima etapa sozinho')}<button class="btn" data-a="dash-go">${ic('move')}Organizar blocos do painel</button><div class="g2"><label class="f">Pomodoro (min)<input id="s-focus" type="number" min="5" max="180" data-p="focus" value="${esc(p.focus)}"></label><label class="f">Pausa curta (min)<input id="s-rest" type="number" min="1" max="60" data-p="rest" value="${esc(p.rest)}"></label><label class="f">Pausa longa (min)<input id="s-long" type="number" min="1" max="90" data-p="long" value="${esc(p.long)}"></label><label class="f">Pausa longa a cada<input id="s-cycle" type="number" min="2" max="10" data-p="cycle" value="${esc(p.cycle)}"></label><label class="f">Páginas por dia<input id="s-pages" type="number" min="1" max="500" data-p="pages" value="${esc(p.pages)}"></label></div></section>
    <section class="card w6"><header><h2>Tipos e cores</h2><button class="link" data-a="new-cat">Novo tipo</button></header>${p.cats.length ? '' : '<p class="empty">Nenhum tipo criado ainda.</p>'}${p.cats.map(c => `<div class="item" data-a="edit-cat" data-id="${esc(c.id)}" style="--c:${col(c.c)};cursor:pointer"><span class="badge">${ic(c.i)}</span><b class="t" style="font-weight:500">${esc(c.n)}</b>${ic('pencil')}</div>`).join('')}</section>
    <section class="card w6"><header><h2>Suas frases</h2><button class="link" data-a="new-quote">Adicionar</button></header>${p.quotes.map((q, i) => `<div class="item"><div class="t">${esc(q.t)}<br><span class="sm mute">${esc(q.a)}</span></div><button class="ib" data-a="del-quote" data-i="${i}" aria-label="Remover frase">${ic('x')}</button></div>`).join('') || `<p class="empty">O painel já traz ${QUOTES.length} frases estoicas e filosóficas. As suas entram no rodízio.</p>`}</section>
    <section class="card w6 stack"><h2>Seus dados</h2><p class="mute">Se o aparelho quebrar ou os dados do navegador forem apagados, só a cópia salva você. Baixe uma por semana. Ela leva tarefas, rotinas, estudos, livros, anotações, pautas e metas. As fotos dos livros não entram na cópia.</p><button class="btn" data-a="backup">${ic('download')}Baixar cópia</button><button class="btn" data-a="restore">${ic('upload')}Restaurar cópia</button></section></div>`;
  }
};
function lanes(T) { // divide a largura quando horários se sobrepõem
  const out = []; let g = [], end = -1;
  const flush = () => { const L = Math.max(1, ...g.map(x => x[1] + 1)); g.forEach(x => out.push([x[0], x[1], L])); g = []; };
  for (const t of T) { const a = mins(t.time), b = a + Math.max(28, t.dur || 60); if (a >= end) { flush(); end = -1; } const busy = g.filter(x => x[2] > a).map(x => x[1]); let l = 0; while (busy.includes(l)) l++; g.push([t, l, b]); end = Math.max(end, b); }
  flush(); return out;
}

// ---------- desenho ----------
let medFor = '';
function render(nav) {
  const v = $('#view'), f = document.activeElement;
  if (!nav && f && v.contains(f) && /INPUT|TEXTAREA|SELECT/.test(f.tagName) && f.type !== 'checkbox') { deferred = true; return; }
  if (!nav && evDrag) { deferred = true; return; }
  deferred = false;
  // na pauta aberta só troca o cartão que mudou, sem mexer no que está consolidando
  const key = UI.v === 'reunioes' && UI.mt && UI.mt !== 'all' && S.meetings[UI.mt] ? UI.mt : '';
  if (key && medFor === key && !nav && $('#med')) {
    const n = document.createElement('div'); n.innerHTML = V.reunioes();
    const a = $('#med'), b = $('#med', n); if (a && b) [...a.children].forEach((c, i) => { if (b.children[i] && c.innerHTML !== b.children[i].innerHTML && !c.querySelector('[data-busy]')) c.replaceWith(b.children[i].cloneNode(true)); });
    const la = $('.split>.card'), lb = $('.split>.card', n); if (la && lb) la.replaceWith(lb); return;
  }
  const m = $('#main'), top = m.scrollTop, wb = $('#wkb')?.scrollTop;
  medFor = '';
  if (!V[UI.v]) UI.v = 'painel';
  v.innerHTML = UI.v === 'agenda' ? withLeg(V[UI.v]()) : V[UI.v](); document.body.classList.toggle('dim', UI.v !== 'painel');
  $('#fab').hidden = UI.v === 'painel' && !!UI.edit || ['graficos', 'foco', 'ajustes'].includes(UI.v) || UI.v === 'reunioes' && !!UI.mt || UI.v === 'leitura' && !!UI.bk;
  if (nav) { v.classList.remove('in'); void v.offsetWidth; v.classList.add('in'); setTimeout(() => v.classList.remove('in'), 1000); m.scrollTo({top: 0, behavior: 'instant'}); }
  else m.scrollTo({top, behavior: 'instant'});
  const w = $('#wkb'); if (w) w.scrollTop = nav || wb === undefined ? 5 * 52 : wb;
  const h = $('#heat'); if (h) h.scrollLeft = diff(UI.rw.slice(0, 4) + '-01-01', today()) / 7 * 16 - h.clientWidth / 2;
  medFor = key;
  if (UI.v === 'ajustes') wireSettings();
  const N = ([k, i, n]) => `<button class="nav ${UI.v === k ? 'on' : ''}" data-a="go" data-v="${k}" ${UI.v === k ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`;
  const togo = diff(today(), '2027-01-01');
  $('#side').innerHTML = `<div class="brand">Planner 2027<small>${togo > 0 ? `começa em ${plural(togo, 'dia', 'dias')}` : today() < '2028-01-01' ? `semana ${Math.ceil((1 - togo) / 7)} do ano` : 'ano encerrado'}</small></div><div class="pill">${NAV.map(N).join('')}</div><div class="row" style="gap:6px"><button class="ib" data-a="themes" aria-label="Paleta de cores" title="Paleta de cores">${ic('palette')}</button><div class="clk num"><span id="clk">${clock()}</span><small>${fmt(today(), {day: '2-digit', month: '2-digit', year: 'numeric'})}</small></div></div>`;
  const main5 = ['painel', 'agenda', 'estudos', 'reunioes'];
  $('#tabs').innerHTML = NAV.filter(x => main5.includes(x[0])).map(([k, i, n]) => `<button class="${UI.v === k ? 'on' : ''}" data-a="go" data-v="${k}">${ic(i)}${n}</button>`).join('') + `<button class="${main5.includes(UI.v) ? '' : 'on'}" data-a="more">${ic('ellipsis')}Mais</button>`;
}
const clock = () => new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
let raf = 0; const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
document.addEventListener('focusout', () => setTimeout(() => deferred && redraw(), 120));
function go(v) { UI.v = V[v] ? v : 'painel'; if (location.hash !== '#' + UI.v) history.replaceState(null, '', '#' + UI.v); render(true); }
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (V[h] && h !== UI.v) go(h); });
let rw0 = innerWidth; addEventListener('resize', () => { if ((innerWidth <= 820) !== (rw0 <= 820) || (innerWidth <= 1000) !== (rw0 <= 1000)) render(true); rw0 = innerWidth; });

// ---------- janelas ----------
const dlg = $('#dlg'); let form = null;
function modal(title, body, onSave, x = {}) {
  form = {onSave, restore: x.restore};
  dlg.innerHTML = `<form method="dialog" novalidate><div class="row between"><h2>${title}</h2><button type="button" class="ib" data-a="close" aria-label="Fechar">${ic('x')}</button></div>${body}<div class="ft">${x.del ? `<button type="button" class="btn bad" data-a="form-del" aria-label="Apagar">${ic('trash-2')}</button>` : ''}${x.dup ? `<button type="button" class="btn dupb" data-a="dup-form" aria-label="Duplicar">${ic('copy')}<span>Duplicar</span></button>` : ''}<span class="grow"></span>${onSave ? `<button type="button" class="btn" data-a="close">Cancelar</button><button class="btn pri">${x.ok || 'Salvar'}</button>` : ''}</div></form>`;
  form.del = x.del; form.dup = x.dup; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
dlg.addEventListener('submit', e => { e.preventDefault(); if (!form?.onSave) return dlg.close(); const o = Object.fromEntries(new FormData(e.target)); if (form.onSave(o, e.target) !== false) dlg.close(); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { if (dlg.open) return; form = null; redraw(); });
// quanto tempo antes, em palavras
const remName = m => { const k = REMIND.find(x => x[0] === m); if (k) return k[1]; const [n, u] = m % 10080 === 0 ? [m / 10080, 'semana'] : m % 1440 === 0 ? [m / 1440, 'dia'] : m % 60 === 0 ? [m / 60, 'h'] : [m, 'min']; return `${n} ${u}${n > 1 && m % 1440 === 0 ? 's' : ''} antes`; };
const remPick = on => [...new Set([...REMIND.map(x => x[0]), ...on])].sort((a, b) => a - b).map(m => `<label><input type="checkbox" name="rem" value="${+m}" ${on.includes(m) ? 'checked' : ''}><span>${remName(+m)}</span></label>`).join('');
const remOn = () => $$('[name=rem]:checked').map(x => +x.value);
const REMAX = 40320; // 4 semanas: limite do Google Agenda
// junta o tempo digitado aos avisos; devolve falso se o número não serve
function remAdd() {
  const i = $('#rc-n'), raw = i.value.trim(), m = Math.round(+raw * +$('#rc-u').value), e = $('#rc-m');
  if (!raw && !i.validity.badInput) return true;
  const bad = !(m >= 1) ? 'Digite um número maior que zero.' : m > REMAX ? 'O máximo é 4 semanas antes (28 dias).' : '';
  e.textContent = bad; e.hidden = !bad; i.style.borderColor = bad ? 'var(--bad)' : ''; if (bad) { i.focus(); return false; }
  $('#rems').innerHTML = remPick([...new Set([...remOn(), m])]); i.value = ''; return true;
}
const typePick = v => `<label style="--c:${NOCAT.c}"><input type="radio" name="cat" value="" ${v ? '' : 'checked'}><span>Sem tipo</span></label>${P().cats.map(c => `<label style="--c:${col(c.c)}"><input type="radio" name="cat" value="${esc(c.id)}" ${v === c.id ? 'checked' : ''}><span><i class="sq"></i>${esc(c.n)}</span></label>`).join('')}<button type="button" class="btn nt" data-a="nt-open">${ic('plus')}Novo tipo</button>`;
// amostras + uma cor livre
const colorDots = (n, v) => `${[...new Set([...SWATCH, col(v)])].map(c => `<label style="--c:${c}"><input type="radio" name="${n}" value="${c}" aria-label="Cor ${c}" ${v === c ? 'checked' : ''}><span class="cd" style="background:${c}"></span></label>`).join('')}<label class="free" title="Outra cor"><input type="radio" name="${n}" value="#ffffff" aria-label="Outra cor"><span class="cd">${ic('palette')}</span><input type="color" data-free value="#ff2d2d" aria-label="Escolher outra cor"></label>`;
document.addEventListener('input', e => { if (e.target.dataset?.free === undefined) return; const r = e.target.parentElement.querySelector('[type=radio]'); r.value = e.target.value; r.checked = true; e.target.previousElementSibling.style.background = e.target.value; });
const iconPick = v => `<fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Ícone</legend><div class="pick icons">${PICK.map(i => `<label title="${i}"><input type="radio" name="icon" value="${i}" ${v === i ? 'checked' : ''}><span>${ic(i)}</span></label>`).join('')}</div></fieldset>`;
const colorPick = v => `<fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Cor</legend><div class="pick">${colorDots('color', v)}</div></fieldset>`;
const fld = (n, t, v, type = 'text', a = '') => `<label class="f">${t}<input id="f-${n}" name="${n}" type="${type}" value="${esc(v)}" ${a}></label>`;
const need = (o, f, n = 'title') => { if (o[n].trim()) return true; const i = f.elements[n]; i.style.borderColor = 'var(--bad)'; i.placeholder = 'Preencha este campo'; i.focus(); return false; };

const remBox = t => `<fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Me avisar (conta a partir do dia ou, sem ele, do prazo; sem hora, vale 7h)</legend><div class="pick"><div class="pick" id="rems" style="display:contents">${remPick(t.remind || [])}</div></div><div class="rc"><span class="sm mute">Outro tempo</span><input id="rc-n" type="number" inputmode="numeric" min="1" step="1" placeholder="Ex.: 45" aria-label="Quanto tempo antes"><select id="rc-u" aria-label="Unidade"><option value="1">minutos</option><option value="60">horas</option><option value="1440">dias</option><option value="10080">semanas</option></select><button type="button" class="btn" data-a="rc-add">${ic('plus')}Adicionar</button></div><p class="sm" id="rc-m" role="status" hidden style="color:var(--bad);margin:6px 0 0"></p><label class="sw" style="margin-top:8px"><input type="checkbox" id="f-gc" name="gc" ${t.gc ? 'checked' : ''}>Oferecer para pôr na agenda do celular</label></fieldset>`;
function taskForm(id, init = {}, day = '') {
  if (init.st || id && S.tasks[id]?.st) return studyForm(id, init, day);
  const t = {title: '', cat: UI.fcat || '', date: '', time: '', dur: 60, due: '', prio: 0, repeat: '', until: '', remind: [], notes: '', check: [], icon: '', gc: P().gcal, ...(id ? S.tasks[id] : {}), ...init};
  modal(id ? 'Editar tarefa' : 'Nova tarefa', `<input id="f-title" name="title" class="big" value="${esc(t.title)}" placeholder="O que precisa ser feito?" aria-label="Título" autocomplete="off">
  <fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Tipo e cor</legend><div class="pick" id="types">${typePick(cat(t.cat).id)}</div><div id="nt" hidden><label class="f">Nome do novo tipo<input id="nt-name" maxlength="40" placeholder="Ex.: Despachar documento" autocomplete="off"></label><div class="pick" id="nt-c">${colorDots('ntc', nextColor())}</div><div class="row"><button type="button" class="btn pri" data-a="nt-add">Criar tipo</button><button type="button" class="btn" data-a="nt-open">Cancelar</button></div></div></fieldset>
  <div class="g3">${fld('date', 'Dia', t.date, 'date')}${fld('time', 'Hora', t.time, 'time')}${fld('due', 'Prazo final', t.due, 'date')}<label class="f">Duração<select id="f-dur" name="dur">${[15,30,45,60,90,120,180,240,480].map(m => `<option value="${m}" ${+t.dur === m ? 'selected' : ''}>${m < 60 ? m + ' min' : String(m / 60).replace('.', ',') + ' h'}</option>`).join('')}</select></label><label class="f">Repetir<select id="f-repeat" name="repeat">${REPEAT.map(([k, n]) => `<option value="${k}" ${t.repeat === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${fld('until', 'Repetir até', t.until, 'date')}</div>
  <div class="g2"><label class="f">Prioridade<select id="f-prio" name="prio">${['Normal','Média','Alta'].map((n, i) => `<option value="${i}" ${+t.prio === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${id && (!t.repeat || day) ? `<label class="sw" style="align-self:end"><input type="checkbox" name="feito" ${isDone(t, day) ? 'checked' : ''}>${t.repeat ? 'Concluída neste dia' : 'Concluída'}</label>` : ''}</div>
  ${remBox(t)}
  <label class="f">Lista de passos, um por linha<textarea id="f-check" name="check" rows="3" placeholder="Comece com [x] para marcar como feito">${esc((t.check || []).map(c => (c.d ? '[x] ' : '') + c.t).join('\n'))}</textarea></label>
  <label class="f">Observações<textarea id="f-notes" name="notes" rows="2">${esc(t.notes)}</textarea></label>${iconPick(t.icon)}`,
  (o, f) => {
    if (!need(o, f)) return false;
    const ck = f.elements.feito, done = !o.repeat && !!ck?.checked;
    if (!remAdd()) return false;
    const n = {title: o.title.trim(), cat: o.cat || '', date: o.date || (o.time || o.repeat ? o.due || today() : ''), time: o.time, dur: +o.dur, due: o.due, prio: +o.prio, repeat: o.repeat, until: o.until, remind: $$('[name=rem]:checked', f).map(x => +x.value), gc: f.elements.gc.checked, notes: o.notes, icon: o.icon || '', done, doneAt: done ? t.doneAt || today() : '',
      check: o.check.split('\n').map(x => x.trim()).filter(Boolean).map(x => ({t: x.replace(/^\[x\]\s*/i, ''), d: /^\[x\]/i.test(x)}))};
    const nid = id || newId(); if (!id) { n.created = today(); n.ord = Date.now(); }
    const old = id ? {...S.tasks[id]} : null; if (o.repeat && ck && day) n.doneDates = {[day]: ck.checked}; save('tasks', nid, n);
    if (init.mt) linkAction(init.mt, init.mi, nid);
    toast(id ? 'Tarefa atualizada.' : n.date ? `Marcada para ${short(n.date)}${n.time ? ' às ' + n.time : ''}.` : 'Tarefa guardada em “Sem data”, na Agenda.');
    gsync(nid, old);
  }, {del: id ? () => { const c = {...S.tasks[id]}; save('tasks', id, null); if (c.gid) gdel(c.gid); toast('Tarefa apagada.', 'Desfazer', () => { delete c.gid; save('tasks', id, c); gsync(id, null); }); } : null, dup: id ? () => dupForm(id, day) : null, restore: {k: 'task', id, init, day}});
  if (!id && !t.title) $('#f-title').focus();
}
// duplicar: cópias soltas (não repetem) nos dias escolhidos, com o prazo andando junto
function dupForm(id, day) {
  const t = S.tasks[id]; if (!t) return; const from = day || anchor(t) || today(), D = Array.from({length: 14}, (_, i) => add(today(), i));
  modal('Duplicar', `<p><b>${esc(t.title)}</b></p><fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Copiar para (pode marcar vários dias)</legend><div class="pick">${D.map((d, i) => `<label style="--c:var(--acc)"><input type="checkbox" name="dd" value="${d}"><span>${i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : `${WDL[pd(d).getDay()].slice(0, 3).toLowerCase()} ${+d.slice(8)}/${+d.slice(5, 7)}`}</span></label>`).join('')}</div></fieldset><div class="g2">${fld('other', 'Outro dia', '', 'date')}${fld('time', 'Hora', t.time, 'time')}</div>${t.repeat ? '<p class="sm mute">Esta se repete. As cópias valem só para os dias marcados.</p>' : ''}`, (o, f) => {
    const L = [...new Set([...$$('[name=dd]:checked', f).map(x => x.value), o.other].filter(Boolean))].sort(); if (!L.length) { toast('Marque pelo menos um dia.'); return false; }
    const {gid, skip, doneDates, res, pomos, mt, ...c} = S.tasks[id], K = L.map(d => { const k = newId(); save('tasks', k, {...c, date: d, time: o.time, due: t.repeat || !t.due ? '' : add(t.due, diff(t.date || from, d)), repeat: '', until: '', done: false, doneAt: '', check: (t.check || []).map(x => ({t: x.t, d: false})), created: today(), ord: Date.now()}); gsync(k, null); return k; });
    toast(L.length === 1 ? `Duplicada para ${short(L[0])}.` : `Duplicada em ${L.length} dias.`, 'Desfazer', () => K.forEach(k => (gq[k] || Promise.resolve()).then(() => { const g = S.tasks[k]?.gid; save('tasks', k, null); if (g) gdel(g); redraw(); })));
  }, {ok: 'Duplicar'});
}
function rtForm(id) {
  const r = {title: '', icon: 'dumbbell', color: '#ff7a33', days: [1,2,3,4,5], time: '', ...(id ? S.routines[id] : {})};
  modal(id ? 'Editar rotina' : 'Nova rotina', `<input id="f-title" name="title" class="big" value="${esc(r.title)}" placeholder="Nome da rotina" aria-label="Nome da rotina"><fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Dias</legend><div class="pick">${[1,2,3,4,5,6,0].map(i => `<label><input type="checkbox" name="dw" value="${i}" ${r.days.includes(i) ? 'checked' : ''}><span>${WDL[i].slice(0, 3)}</span></label>`).join('')}</div></fieldset><div class="g2">${fld('time', 'Horário (avisa com o planner aberto)', r.time, 'time')}</div>${colorPick(r.color)}${iconPick(r.icon)}`, (o, f) => {
    if (!need(o, f)) return false; const days = $$('[name=dw]:checked', f).map(x => +x.value); if (!days.length) { toast('Escolha pelo menos um dia da semana.'); return false; }
    save('routines', id || newId(), {title: o.title.trim(), time: o.time, days, icon: o.icon || 'star', color: o.color || '#ff7a33', from: r.from || today()});
  }, {del: id ? () => { const c = S.routines[id]; save('routines', id, null); toast('Rotina apagada.', 'Desfazer', () => save('routines', id, c)); } : null});
}
function countForm(id) {
  const c = {title: '', date: '', icon: 'hourglass', color: '#ff4f12', kind: 'until', ...(id ? S.counts[id] : {})};
  modal(id ? 'Editar contador' : 'Novo contador', `<input id="f-title" name="title" class="big" value="${esc(c.title)}" placeholder="Ex.: férias, prova, viagem" aria-label="Nome do contador"><div class="g2">${fld('date', 'Data', c.date, 'date')}<label class="f">Contar<select id="f-kind" name="kind"><option value="until">Dias que faltam</option><option value="since" ${c.kind === 'since' ? 'selected' : ''}>Dias que já passaram</option></select></label></div>${colorPick(c.color)}${iconPick(c.icon)}`, (o, f) => { if (!need(o, f) || !need(o, f, 'date')) return false; save('counts', id || newId(), {title: o.title.trim(), date: o.date, kind: o.kind, icon: o.icon || 'hourglass', color: o.color || '#ff4f12'}); }, {del: id ? () => { const x = S.counts[id]; save('counts', id, null); toast('Contador apagado.', 'Desfazer', () => save('counts', id, x)); } : null});
}
function goalForm(id) {
  const g = {title: '', start: 0, cur: 0, target: '', unit: '', due: '', color: '#ffa05c', icon: 'target', ...(id ? S.goals[id] : {})};
  modal(id ? 'Editar meta' : 'Nova meta', `<input id="f-title" name="title" class="big" value="${esc(g.title)}" placeholder="Ex.: ler 12 livros em 2027" aria-label="Nome da meta"><div class="g2">${fld('start', 'Partida', g.start, 'number', 'step="any"')}${fld('cur', 'Agora', g.cur, 'number', 'step="any"')}${fld('target', 'Alvo', g.target, 'number', 'step="any"')}${fld('unit', 'Unidade', g.unit, 'text', 'placeholder="livros, kg, aulas"')}${fld('due', 'Prazo', g.due, 'date')}</div>${colorPick(g.color)}${iconPick(g.icon)}`, (o, f) => { if (!need(o, f) || !need(o, f, 'target')) return false; save('goals', id || newId(), {title: o.title.trim(), start: +o.start || 0, cur: +o.cur || 0, target: +o.target, unit: o.unit, due: o.due, color: o.color || '#ffa05c', icon: o.icon || 'target'}); }, {del: id ? () => { const x = S.goals[id]; save('goals', id, null); toast('Meta apagada.', 'Desfazer', () => save('goals', id, x)); } : null});
}
function catForm(id) {
  const c = P().cats.find(x => x.id === id) || {n: '', c: nextColor(), i: 'tag'};
  modal(id ? 'Editar tipo' : 'Novo tipo', `<label class="f">Nome<input id="f-title" name="title" class="big" value="${esc(c.n)}" maxlength="40" placeholder="Ex.: Despachar documento" autocomplete="off"></label>${colorPick(c.c)}${iconPick(c.i)}`, (o, f) => { if (!need(o, f)) return false; const n = {id: id || newId(), n: o.title.trim(), c: col(o.color || c.c), i: o.icon || c.i}; save('prefs', 'main', {cats: id ? P().cats.map(x => x.id === id ? n : x) : [...P().cats, n]}); }, {del: id ? () => { const all = P().cats; if (UI.fcat === id) UI.fcat = ''; save('prefs', 'main', {cats: all.filter(x => x.id !== id)}); toast('Tipo apagado. As tarefas dele ficaram sem cor.', 'Desfazer', () => { save('prefs', 'main', {cats: all}); redraw(); }); } : null});
}
function linkAction(mid, i, tid) { const A = (S.meetings[mid]?.actions || []).map(x => ({...x})); if (A[i]) { A[i].taskId = tid; save('meetings', mid, {actions: A}); } }
function actionTask(mid, i) { const m = S.meetings[mid], a = m.actions[i]; const id = newId(); save('tasks', id, {title: a.t, cat: '', date: '', time: '', dur: 60, due: a.due || '', prio: 0, repeat: '', remind: a.due ? [1440] : [], gc: P().gcal, notes: `Reunião: ${m.title || 'sem título'}${m.who ? ', com ' + m.who : ''} (${fmt(m.date || today(), {day: '2-digit', month: '2-digit', year: 'numeric'})})`, check: [], done: false, created: today(), ord: Date.now()}); linkAction(mid, i, id); gsync(id, null); }

// ---------- Google Agenda: é ele que toca no celular com o planner fechado ----------
const GC = 'Google Calendar', RR = {daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY', biweekly: 'FREQ=WEEKLY;INTERVAL=2', monthly: 'FREQ=MONTHLY', yearly: 'FREQ=YEARLY'};
const gkey = t => t && t.gc && t.remind?.length && anchor(t) ? JSON.stringify([t.title, anchor(t), t.time, t.dur, t.remind, t.repeat, t.until, t.notes, Object.keys(t.skip || {}).filter(x => t.skip[x]).sort()]) : '';
const gerr = e => ({server_not_connected: 'O Google Agenda não está conectado à sua conta Claude. A tarefa foi salva, mas só vai avisar com o planner aberto.', needs_reauth: 'O Google Agenda pede que você conecte de novo. A tarefa foi salva sem o aviso no celular.', not_granted: 'Sem a sua permissão para o Google Agenda, o aviso só aparece com o planner aberto.'}[e?.code] || 'Não consegui criar o aviso no Google Agenda. A tarefa foi salva; abra e salve de novo para tentar outra vez.');
async function gdel(gid) { try { const m = await claude.use('mcp'); await m.callTool(GC, 'delete_event', {eventId: gid, notificationLevel: 'NONE'}); } catch (e) { console.error('gdel', e); } }
const gq = {};
function gsync(id, old) { gq[id] = (gq[id] || Promise.resolve()).then(() => gsync1(id, old)).catch(console.error); }
async function gsync1(id, old) { const t = S.tasks[id]; if (t && gkey(t) && gkey(t) !== gkey(old)) toast('Quer ser avisado com o app fechado?', 'Pôr na agenda', () => icsSave(t)); }

// ---------- avisos dentro do planner e no computador ----------
let desk = null, fired = ls('fired') || {};
function beep() { if (!P().sound) return; try { const c = beep.c ||= new AudioContext(); [660, 880, 990].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g).connect(c.destination); const t = c.currentTime + i * .16; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.start(t); o.stop(t + .32); }); } catch {} }
function alarm(msg, fn) { beep(); toast(msg, fn ? 'Abrir' : 'OK', fn, 'alarm'); desk?.notification?.show({body: msg.slice(0, 290)}).catch(() => {}); }
function tick() {
  if (!loaded) return; const now = Date.now();
  const fire = (k, at, msg, fn) => { if (at <= now && now - at < 36e5 && !fired[k]) { fired[k] = now; for (const x in fired) if (now - fired[x] > 6e8) delete fired[x]; ls('fired', fired); alarm(msg, fn); } };
  const far = Math.ceil(Math.max(10080, ...Object.values(S.tasks).flatMap(t => t.remind || [])) / 1440) + 2;
  for (let i = 0; i < far; i++) { const d = add(today(), i); for (const t of [...on(d), ...stAll(d)]) if (t.remind?.length && !isDone(t, d)) { const at = +new Date(`${d}T${t.time || '07:00'}:00`); for (const m of t.remind) fire(`${t.id}|${d}|${t.time}|${m}`, at - m * 6e4, `${t.title}: ${m ? short(d) + (t.time ? ' às ' + t.time : '') : 'agora'}`, () => taskForm(t.id, {}, d)); } }
  const d = today(); for (const r of rtOn(d)) if (r.time && !rtDone(d, r.id)) fire(`r${r.id}|${d}|${r.time}`, +new Date(`${d}T${r.time}:00`), `Hora da rotina: ${r.title}`);
}
let lastDay = today();
setInterval(() => { tick(); const k = $('#clk'); if (k) k.textContent = clock(); if (today() !== lastDay) { UI.d = UI.sd = UI.rw = lastDay = today(); render(); } }, 15000);

// ---------- foco ----------
const mmss = s => `${p2(Math.floor(s / 60))}:${p2(Math.floor(s % 60))}`;
const PK = {focus: {n: 'Foco', p: 'focus', c: 'var(--acc)'}, rest: {n: 'Pausa curta', p: 'rest', c: 'var(--lit)'}, long: {n: 'Pausa longa', p: 'long', c: '#f6f3f1'}};
let F = {kind: 'focus', end: 0, left: 0, n: 0, task: '', ...(ls('focus') || {})}; if (!PK[F.kind]) F.kind = 'focus';
function focusState() { const total = (+P()[PK[F.kind].p] || 25) * 60, left = F.end ? Math.max(0, (F.end - Date.now()) / 1000) : F.left || total; return {kind: F.kind, run: !!F.end, left, total: Math.max(total, left)}; }
const setF = o => { F = {...F, ...o}; ls('focus', F); };
const pomoDots = () => { const c = Math.max(2, Math.min(10, +P().cycle || 4)), n = F.n % c || (F.kind === 'long' && F.n ? c : 0); return `<span class="tom" role="img" aria-label="${n} de ${c} pomodoros até a pausa longa">${Array.from({length: c}, (_, i) => `<i class="${i < n ? 'y' : i === n && F.kind === 'focus' ? 'now' : ''}"></i>`).join('')}</span>`; };
// fecha a etapa atual e prepara a próxima; só conta pomodoro se o tempo de foco terminou
function nextStep(done) {
  const c = Math.max(2, +P().cycle || 4), was = F.kind; let n = F.n, kind = 'focus';
  if (was === 'focus') {
    if (done) { n++; const g = S.logs[today()] || {}; save('logs', today(), {focus: (g.focus || 0) + +P().focus, pomos: (g.pomos || 0) + 1}); const ft = S.tasks[F.task]; if (ft) save('tasks', F.task, {pomos: (ft.pomos || 0) + 1, ...(ft.st ? {res: {[today()]: {min: (ft.res?.[today()]?.min || 0) + +P().focus}}} : {})}); }
    kind = done && n % c === 0 ? 'long' : 'rest';
  } else if (was === 'long') n = 0;
  setF({kind, n, end: 0, left: 0}); if (P().auto && done) setF({end: Date.now() + focusState().total * 1000});
  return kind;
}
setInterval(() => {
  if (!F.end || !loaded) return; const f = focusState();
  if (f.left <= 0) { const k = nextStep(true); alarm(k === 'focus' ? 'Pausa encerrada. Hora do próximo pomodoro.' : k === 'long' ? `Ciclo completo. Pausa longa de ${P().long} minutos.` : `Pomodoro concluído. Pausa de ${P().rest} minutos.`); if (['foco', 'painel'].includes(UI.v)) render(); return; }
  const c = $('#fck'); if (c) { c.textContent = mmss(f.left); const v = $('#fring .v'), L = +v.getAttribute('stroke-dasharray'); v.setAttribute('stroke-dashoffset', L * (1 - f.left / f.total)); }
}, 500);

// ---------- consolidar com Claude ----------

// ---------- ações ----------
function burst(el, c) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = el.getBoundingClientRect(); for (let i = 0; i < 14; i++) { const s = document.createElement('i'); s.className = 'spark'; s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${i % 3 ? c : 'var(--lit)'}`; document.body.append(s); const a = Math.random() * 6.3, d = 30 + Math.random() * 46; s.animate([{transform: 'none', opacity: 1}, {transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 18}px) rotate(200deg)`, opacity: 0}], {duration: 650, easing: 'cubic-bezier(.1,.7,.3,1)'}).onfinish = () => s.remove(); } }
const setMt = p => save('meetings', UI.mt, p), acts = () => (S.meetings[UI.mt]?.actions || []).map(a => ({...a}));
const A = {
  go: e => { if (dlg.open) dlg.close(); if (e.v === 'leitura') UI.bk = null; go(e.v); }, close: () => dlg.close(),
  more: () => modal('Mais', `<div style="display:grid;gap:6px">${NAV.filter(x => !['painel','agenda','estudos','reunioes'].includes(x[0])).map(([k, i, n]) => `<button type="button" class="btn" style="justify-content:flex-start" data-a="go" data-v="${k}">${ic(i)}${n}</button>`).join('')}<button type="button" class="btn" style="justify-content:flex-start" data-a="themes">${ic('palette')}Paleta de cores</button></div>`),
  'form-del': () => { const f = form?.del; dlg.close(); f?.(); redraw(); },
  'new-task': () => UI.v === 'leitura' ? bookForm() : UI.v === 'estudos' ? studyForm(null, {date: UI.sc === 'dia' || UI.sc === 'mes' && innerWidth <= 820 ? UI.sd : today()}) : UI.v === 'agenda' ? taskForm(null, {date: UI.cal === 'dia' || UI.cal === 'mes' && innerWidth <= 820 ? UI.d : today()}) : UI.v === 'rotinas' ? rtForm() : UI.v === 'metas' ? goalForm() : UI.v === 'reunioes' ? A['new-mt']() : taskForm(null, {date: today()}),
  'new-at': e => taskForm(null, {date: e.d}), 'new-nd': () => taskForm(null, {}),
  'new-slot': (e, el, ev) => { if (ev.target !== el) return; const m = Math.floor((ev.clientY - el.getBoundingClientRect().top) / 26) * 30; taskForm(null, {date: e.d, time: `${p2(Math.floor(m / 60))}:${p2(m % 60)}`}); },
  dup: e => dupForm(e.id, e.d),
  // no formulário, salva antes o que foi mudado para a cópia sair igual
  'dup-form': () => { const f = $('form', dlg), go = form?.dup; if (go && form.onSave(Object.fromEntries(new FormData(f)), f) !== false) go(); },
  'edit-task': e => S.tasks[e.id] ? taskForm(e.id, {}, e.d) : toast('Essa tarefa já foi apagada.'),
  done: (e, el) => { const v = !isDone(S.tasks[e.id], e.d); if (v) burst(el, getComputedStyle(el).getPropertyValue('--c')); setDone(e.id, e.d, v); redraw(); },
  rt: (e, el) => { const v = !rtDone(e.d, e.id); if (v) burst(el, getComputedStyle(el).getPropertyValue('--c')); save('logs', e.d, {done: {[e.id]: v}}); redraw(); },
  'new-rt': () => rtForm(), 'edit-rt': e => rtForm(e.id), rw: e => { UI.rw = +e.n ? add(UI.rw, +e.n) : today(); render(); },
  'new-count': () => countForm(), 'edit-count': e => S.counts[e.id]?.exam ? examForm(e.id) : countForm(e.id), 'new-goal': () => goalForm(), 'edit-goal': e => goalForm(e.id),
  'goal-up': e => { const g = S.goals[e.id]; modal(esc(g.title), fld('cur', `Valor atual (${esc(g.unit || 'unidades')})`, g.cur, 'number', 'step="any"'), o => { save('goals', e.id, {cur: +o.cur || 0}); if (goalP(S.goals[e.id]) >= 100) toast('Meta batida. Parabéns!'); }); $('#f-cur').select(); },
  cal: e => { UI.cal = e.v; render(true); }, 'cal-now': () => { UI.d = today(); render(true); },
  'cal-mv': e => { const n = +e.n; if (UI.cal === 'dia') UI.d = add(UI.d, n); else if (UI.cal === 'semana') UI.d = add(UI.d, 7 * n); else { const d = pd(UI.d.slice(0, 8) + '01'); d.setMonth(d.getMonth() + (UI.cal === 'mes' ? n : 12 * n)); UI.d = ymd(d); } render(true); },
  'cal-to': e => { const same = UI.cal === e.v; UI.d = e.d; UI.cal = e.v; render(!same); },
  quote: () => { UI.qi = Math.floor(Math.random() * 1e6); render(); },
  gr: e => { UI.gr = +e.n; render(true); },
  'new-mt': () => { const id = newId(), n = new Date(); save('meetings', id, {title: '', date: today(), time: `${p2(n.getHours())}:${p2(n.getMinutes())}`, who: '', place: '', text: '', summary: '', decisions: [], actions: []}); UI.mt = id; UI.v === 'reunioes' ? render(true) : go('reunioes'); },
  'open-mt': e => { UI.mt = e.id || null; UI.v === 'reunioes' ? render(true) : go('reunioes'); },
  'act-add': () => { setMt({actions: [...acts(), {t: '', due: ''}]}); render(); setTimeout(() => $(`#ac-${acts().length - 1}`)?.focus(), 30); },
  'act-del': e => { const a = acts(); a.splice(+e.i, 1); setMt({actions: a}); redraw(); },
  'act-task': e => { const a = S.meetings[e.id]?.actions?.[+e.i]; if (!a?.t?.trim()) return toast('Escreva a ordem antes de virar tarefa.'); actionTask(e.id, +e.i); toast(a.due ? `Tarefa criada com prazo ${short(a.due)}.` : 'Tarefa criada em “Sem data”, na Agenda.'); redraw(); },
  'act-all': () => { acts().forEach((a, i) => { if (!a.taskId && a.t.trim()) actionTask(UI.mt, i); }); toast('Ordens viraram tarefas na Agenda.'); redraw(); },
  'mt-copy': () => { const m = S.meetings[UI.mt], t = `${m.title || 'Reunião'}\n${fmt(m.date || today(), {day: '2-digit', month: '2-digit', year: 'numeric'})} ${m.time || ''}${m.who ? '\nConduzida por: ' + m.who : ''}${m.place ? '\nLocal: ' + m.place : ''}\n\nRESUMO\n${m.summary || m.text || ''}\n\nDECISÕES\n${(m.decisions || []).map(x => '- ' + x).join('\n')}\n\nTAREFAS\n${(m.actions || []).map(a => `- ${a.t}${a.due ? ' (prazo ' + fmt(a.due, {day: '2-digit', month: '2-digit'}) + ')' : ''}`).join('\n')}`; navigator.clipboard.writeText(t).then(() => toast('Consolidado copiado.'), () => toast('Não consegui copiar neste aparelho.')); },
  'mt-del': () => modal('Apagar esta pauta?', '<p>O texto e o consolidado serão apagados de todos os aparelhos. As tarefas já criadas continuam.</p>', () => { const id = UI.mt, n = S.meetings[id].pages || 1; medFor = ''; UI.mt = null; for (let i = 0; i < n; i++) DB.doc(BASE + 'ink/' + id + '_' + i).delete().catch(() => {}); save('meetings', id, null); setTimeout(() => render(true)); }, {ok: 'Apagar'}),
  'f-go': () => { const f = focusState(); setF(f.run ? {end: 0, left: f.left} : {end: Date.now() + f.left * 1000, left: 0}); render(); }, 'f-reset': () => { setF({end: 0, left: 0}); render(); }, 'f-skip': () => { nextStep(false); render(); }, 'f-kind': e => { setF({kind: e.v, end: 0, left: 0}); render(); }, 'dash-go': () => { UI.edit = true; go('painel'); },
  leg: e => { UI.fcat = UI.fcat === e.id ? '' : e.id; render(); },
  'rc-add': () => { if (!$('#rc-n').value.trim()) $('#rc-n').focus(); else remAdd(); },
  'leg-x': e => { (UI.lx ||= {})[e.id] = !legOpen(e.id); render(); },
  'leg-all': e => { (UI.la ||= {})[e.id] = !UI.la?.[e.id]; render(); },
  'nt-open': () => { const n = $('#nt'); n.hidden = !n.hidden; if (!n.hidden) $('#nt-name').focus(); },
  'nt-add': () => { const i = $('#nt-name'), v = i.value.trim(); if (!v) { i.style.borderColor = 'var(--bad)'; return i.focus(); } const old = P().cats.find(c => c.n.toLowerCase() === v.toLowerCase()), c = old || {id: newId(), n: v, c: col($('[name=ntc]:checked')?.value), i: 'tag'}; if (!old) save('prefs', 'main', {cats: [...P().cats, c]}); $('#types').innerHTML = typePick(c.id); i.value = ''; $('#nt').hidden = true; $('#nt-c').innerHTML = colorDots('ntc', nextColor()); },
  'new-cat': () => catForm(), 'edit-cat': e => catForm(e.id),
  'new-quote': () => modal('Nova frase', `<label class="f">Frase<textarea id="f-title" name="title" rows="3"></textarea></label>${fld('a', 'Autor', '')}`, (o, f) => { if (!need(o, f)) return false; save('prefs', 'main', {quotes: [...P().quotes, {t: o.title.trim(), a: o.a.trim()}]}); }),
  'del-quote': e => { save('prefs', 'main', {quotes: P().quotes.filter((_, i) => i !== +e.i)}); redraw(); },
  'test-al': () => alarm('É assim que o planner avisa você.'),
  backup: () => backup(), restore: () => restoreForm(),
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (f) f(el.dataset, el, e); });
document.addEventListener('submit', e => {
  if (e.target.dataset.f !== 'quick') return; e.preventDefault();
  const i = $('#qk'), L = i.value.split('\n').map(x => x.trim()).filter(Boolean).map(parseQuick).filter(q => q.title); if (!L.length) return i.focus();
  L.forEach((q, n) => { const nid = newId(); save('tasks', nid, {dur: 60, due: '', repeat: '', remind: q.time ? [30] : [], gc: P().gcal, notes: '', check: [], done: false, icon: '', created: today(), ord: Date.now() + n, ...q, cat: q.cat || ''}); gsync(nid, null); });
  const q = L[0]; i.value = ''; i.blur(); toast(L.length > 1 ? `${L.length} tarefas lançadas.` : q.date ? `“${q.title}”: ${short(q.date)}${q.time ? ' às ' + q.time : ''}.` : `“${q.title}” foi para “Sem data”, na Agenda.`); render();
});
document.addEventListener('keydown', e => { if (e.target.id === 'qk' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.target.form.requestSubmit(); } });

document.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'nt-name') { e.preventDefault(); A['nt-add'](); } if (e.target.id === 'rc-n') { e.preventDefault(); A['rc-add'](); } });
// campos que salvam sozinhos
const tmr = {}, soon = (k, f, ms = 700) => { clearTimeout(tmr[k]?.t); tmr[k] = {f, t: setTimeout(() => { delete tmr[k]; f(); }, ms)}; };
const flushAll = () => { for (const k in tmr) { clearTimeout(tmr[k].t); const f = tmr[k].f; delete tmr[k]; f(); } };
addEventListener('pagehide', flushAll); document.addEventListener('visibilitychange', () => document.hidden && flushAll());
document.addEventListener('focusout', flushAll);
document.addEventListener('input', e => {
  const t = e.target, D = t.dataset, v = t.value;
  if (D.m) { const id = UI.mt; soon('m' + D.m, () => save('meetings', id, {[D.m]: D.m === 'decisions' ? v.split('\n').filter(x => x.trim()) : v})); }
  else if (D.act !== undefined || D.actd !== undefined) { const id = UI.mt, i = +(D.act ?? D.actd), k = D.act !== undefined ? 't' : 'due'; soon('a' + k + i, () => { const a = (S.meetings[id]?.actions || []).map(x => ({...x})); if (a[i]) { a[i][k] = v; save('meetings', id, {actions: a}); } }); }
  else if (D.l) { const d = D.ld || today(); soon('l' + D.l, () => save('logs', d, {[D.l]: v})); }
  else if (D.p) { const x = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(1, +v || 1) : v; soon('p' + D.p, () => { save('prefs', 'main', {[D.p]: x}); Scene.set(P().motion); Wall.set(P().wall, P().motion); }, t.type === 'checkbox' ? 0 : 700); }
  else if (D.c === 'mq') { UI.q = v; soon('mq', () => { const p = t.selectionStart, f = document.activeElement === t; t.blur(); render(); if (f) { const n = $('#mq'); n?.focus(); n?.setSelectionRange(p, p); } }, 350); }
});
document.addEventListener('change', e => { if (e.target.dataset.c === 'ftask') { setF({task: e.target.value}); e.target.blur(); }
 });

document.addEventListener('keydown', e => {
  const k = document.activeElement; if (k?.classList?.contains('kc') && e.key === 'Enter') return taskForm(k.dataset.id);
  if (/INPUT|TEXTAREA|SELECT/.test(k?.tagName) || dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'n') { e.preventDefault(); A['new-task'](); }
});

// ---------- aplicativo no computador ----------
// ícone do app: três divisas que sobem e vão acendendo (evolução)
function appIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const lin = (y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
  g.beginPath(); g.roundRect(6, 6, 244, 244, 56); g.clip(); g.fillStyle = lin(0, 256, '#1b1210', '#050404'); g.fillRect(0, 0, 256, 256);
  const r = g.createRadialGradient(128, 78, 0, 128, 78, 150); r.addColorStop(0, '#ff7a2a55'); r.addColorStop(1, '#ff7a2a00'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = 24;
  const v = (y, s) => { g.strokeStyle = s; g.beginPath(); g.moveTo(66, y); g.lineTo(128, y - 46); g.lineTo(190, y); g.stroke(); };
  v(199, '#5a2a14'); v(151, '#c4561f'); g.shadowColor = '#ff8a3c'; g.shadowBlur = 26; v(103, lin(55, 105, '#fff0dc', '#ffb066'));
  return c.toDataURL('image/png');
}
async function trayOn() { await desk.tray?.set({icon: appIcon(), iconIsTemplate: false, toolTip: 'Planner 2027', menu: [{label: 'Abrir planner', click: () => desk.window.show()}, {label: 'Nova tarefa', click: () => { desk.window.show(); taskForm(null, {date: today()}); }}]}).catch(console.error); }
async function wireSettings() {
  const d = window.claude?.use ? await claude.use('desktop') : null, i = $('#binst'), n = $('#bnot'); if (!i || !d) return;
  if (!d.window && d.install) { const s = await d.install.state(); if (s === 'available') { i.hidden = false; $('#inst').textContent = 'Instale como aplicativo neste computador, com janela e ícone próprios.'; i.onclick = () => d.install.request().then(r => { if (r === 'installed') { i.hidden = true; $('#inst').textContent = 'Instalado. Abra pelo menu de aplicativos do computador.'; } }).catch(console.error); } else if (s === 'installed') { $('#inst').textContent = 'O planner já está instalado neste computador.'; if (d.install.open) { i.hidden = false; i.lastChild.textContent = 'Abrir aplicativo'; i.onclick = () => d.install.open().catch(console.error); } } }
  if (d.notification) { const s = await d.permissions.state(); if (s.notifications !== 'granted') { n.hidden = false; n.onclick = async () => { const r = s.notifications === 'denied' ? await d.permissions.manage() : await d.permissions.request(['notifications', 'menu-bar']); trayOn(); n.hidden = true; toast('Pronto. Os avisos aparecem no computador enquanto o app estiver aberto ou na bandeja.'); }; } }
}

