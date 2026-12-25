// Estudos: matérias, sessões com calendário próprio, revisões, provas e desempenho.
// A sessão mora na lista "tasks" com st: 1 (assim herda aviso, repetição, arraste e pomodoro),
// mas não aparece na Agenda nem no Hoje: list('tasks') deixa as st de fora.
// res[dia] = {min, q, ok}: o que foi estudado de fato naquele dia.
Object.assign(UI, {sd: today(), sc: 'semana', sf: ''});
const KIND = [['teoria', 'Teoria', 'book-open'], ['questoes', 'Questões', 'clipboard-list'], ['revisao', 'Revisão', 'rotate-ccw'], ['simulado', 'Simulado', 'file-text']];
const kind = t => KIND.find(k => k[0] === t.kind) || KIND[0];
const NOSUB = {id: '', n: 'Sem matéria', c: '#b9b2ab', goal: 0};
const subjects = () => list('subjects').sort((a, b) => (a.ord || 0) - (b.ord || 0));
const subj = id => S.subjects[id] ? {...S.subjects[id], id} : NOSUB;
const subColor = () => SWATCH.find(c => !subjects().some(x => x.c === c)) || SWATCH[subjects().length % SWATCH.length];
const studies = () => Object.entries(S.tasks).filter(([, t]) => t.st).map(([id, t]) => ({...t, id}));
const stOn = d => studies().filter(t => occurs(t, d) && (!UI.sf || t.sub === UI.sf)).sort(byTime);
const stAll = d => studies().filter(t => occurs(t, d)).sort(byTime);
const stLate = () => studies().filter(t => !t.repeat && !t.done && t.date && t.date < today() && (!UI.sf || t.sub === UI.sf)).sort((a, b) => a.date < b.date ? -1 : 1);
const exams = () => list('counts').filter(c => c.exam && c.date).sort((a, b) => a.date < b.date ? -1 : 1);
const stName = (s, topic) => [s ? subj(s).n : '', topic].filter(Boolean).join(': ') || 'Estudo';
const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? p2(r) : '') : m ? m + ' min' : '0h'; };
const dm = d => fmt(d, {day: '2-digit', month: '2-digit'});
// soma o que foi estudado entre dois dias (inclusive); sub vazio = todas
function stSum(a, b, sub) {
  const o = {min: 0, q: 0, ok: 0};
  for (const t of studies()) if (sub === undefined || t.sub === sub || !sub && !S.subjects[t.sub]) for (const d in t.res || {}) { const r = t.res[d]; if (r && d >= a && d <= b) { o.min += +r.min || 0; o.q += +r.q || 0; o.ok += +r.ok || 0; } }
  return o;
}
const pctOf = r => r.q ? Math.round(r.ok / r.q * 100) : null;

// ---------- calendário ----------
function stItem(t, d) {
  const s = subj(t.sub), k = isDone(t, d), r = t.res?.[d], K = kind(t);
  return `<div class="item typed ${k ? 'done' : ''}" style="--c:${col(s.c)}"><button class="ck ${k ? 'on' : ''}" data-a="st-done" data-id="${esc(t.id)}" data-d="${d}" aria-label="${k ? 'Reabrir' : 'Concluir'} ${esc(stName(t.sub, t.topic))}"><i>${ic('check')}</i></button><span class="badge">${ic(K[2])}</span><div class="t" data-a="edit-task" data-id="${esc(t.id)}" data-d="${d}"><b>${esc(t.topic || s.n)}</b><span class="sm mute">${[t.time, t.topic && s.id ? `<span class="tp">${esc(s.n)}</span>` : '', K[1], k && r?.min ? 'estudou ' + hm(r.min) : hm(t.dur || 60), k && r?.q ? `${+r.ok || 0}/${+r.q} acertos` : ''].filter(Boolean).map(x => x.startsWith('<') ? x : esc(x)).join(' · ')}</span></div>${k ? '' : `<button class="ib" data-a="st-go" data-id="${esc(t.id)}" aria-label="Estudar agora com o pomodoro" title="Estudar agora">${ic('play')}</button>`}</div>`;
}
const exMark = d => exams().filter(x => x.date === d).map(x => `<button class="mc pz" style="--c:${col(x.color)}" data-a="edit-exam" data-id="${esc(x.id)}">${ic('flag')}<span>Prova${x.prev ? ' (previsão)' : ''}: ${esc(x.title)}</span></button>`).join('') + insMark(d);
const agOn = () => UI.sag ??= !!ls('st-agenda');
function stCal() {
  const d = UI.sd, m = UI.sc, ws = monday(d), phone = innerWidth <= 820, ag = agOn();
  const ttl = m === 'mes' ? `${MES[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : m === 'dia' ? up(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'})) : `${fmt(ws, {day: 'numeric', month: 'short'})} a ${fmt(add(ws, 6), {day: 'numeric', month: 'short'})}`.replace(/\./g, '');
  const head = `<div class="sth"><h2>${ttl}</h2><div class="row wrap"><button class="ib" data-a="st-mv" data-n="-1" aria-label="Anterior">${ic('chevron-left')}</button><button class="btn" data-a="st-mv" data-n="0">Hoje</button><button class="ib" data-a="st-mv" data-n="1" aria-label="Próximo">${ic('chevron-right')}</button><div class="seg">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, n]) => `<button class="${m === k ? 'on' : ''}" data-a="st-cal" data-v="${k}">${n}</button>`).join('')}</div></div></div>`;
  const chip = (t, x) => `<button class="mc ${isDone(t, x) ? 'done' : ''}" style="--c:${col(subj(t.sub).c)}" data-a="${phone && m === 'mes' ? 'st-to' : 'edit-task'}" data-v="mes" data-id="${esc(t.id)}" data-d="${x}">${ic(kind(t)[2])}<span>${esc([t.time, stName(t.sub, t.topic)].filter(Boolean).join(' '))}</span></button>`;
  const gho = (t, x) => `<button class="mc gho" data-a="edit-task" data-id="${esc(t.id)}" data-d="${x}">${ic('calendar-days')}<span>${esc([t.time, t.title].filter(Boolean).join(' '))}</span></button>`;
  const agT = x => ag ? on(x) : [];
  if (m === 'mes') {
    const st = monday(d.slice(0, 8) + '01'); let s = '';
    for (let i = 0; i < 42; i++) { const x = add(st, i), T = stOn(x), G = phone ? [] : agT(x); if (i === 35 && x.slice(0, 7) !== d.slice(0, 7)) break; s += `<div class="d ${x.slice(0, 7) !== d.slice(0, 7) ? 'out' : ''} ${x === today() ? 'now' : ''}" data-drop="${x}" data-a="${phone ? 'st-to' : 'st-at'}" data-v="mes" data-d="${x}" ${phone && x === d ? 'style="background:#2f2c2a"' : ''}><button class="n" data-a="st-to" data-d="${x}" data-v="${phone ? 'mes' : 'dia'}" aria-label="${fmt(x, {day: 'numeric', month: 'long'})}">${+x.slice(8)}</button>${exMark(x)}${T.slice(0, 4).map(t => chip(t, x)).join('')}${T.length > 4 && !phone ? `<span class="sm mute">+${T.length - 4}</span>` : ''}${G.slice(0, 2).map(t => gho(t, x)).join('')}</div>`; }
    return head + `<div class="card" style="padding:0;overflow:hidden"><div class="mon">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(w => `<div class="dn">${w}</div>`).join('')}${s}</div></div>${phone ? dayCard(d) : ''}`;
  }
  const n = m === 'dia' ? 1 : 7, days = Array.from({length: n}, (_, i) => add(m === 'dia' ? d : ws, i));
  if (n === 7 && phone) return head + `<div class="card">${days.map(x => `<section class="dl ${x === today() ? 'now' : ''}" data-drop="${x}"><h3><span class="grow">${WDL[pd(x).getDay()]}, ${+x.slice(8)}</span><button class="ib" data-a="st-at" data-d="${x}" aria-label="Marcar estudo em ${WDL[pd(x).getDay()]}">${ic('plus')}</button></h3>${exMark(x)}${stOn(x).map(t => stItem(t, x)).join('')}${agT(x).map(t => gho(t, x)).join('')}</section>`).join('')}</div>`;
  const G = x => agT(x).filter(t => t.time).map(t => ({...t, gho: 1}));
  return head + `<div class="card" style="padding:0;overflow:hidden"><div class="wk wkh" style="--n:${n}"><span></span>${days.map(x => `<button class="${x === today() ? 'now' : ''}" data-a="st-to" data-v="dia" data-d="${x}">${fmt(x, {weekday: 'short'}).replace('.', '')}<b>${+x.slice(8)}</b></button>`).join('')}</div>
  <div class="wk allday" style="--n:${n}"><span class="sm mute" style="padding:6px;text-align:right">dia</span>${days.map(x => `<div data-drop="${x}">${exMark(x)}${stOn(x).filter(t => !t.time).map(t => chip(t, x)).join('')}${agT(x).filter(t => !t.time).map(t => gho(t, x)).join('')}</div>`).join('')}</div>
  <div class="wkb" id="wkb"><div class="wk" style="--n:${n}"><div class="hours">${Array.from({length: 23}, (_, i) => `<span class="h num" style="top:${(i + 1) * 52}px">${p2(i + 1)}h</span>`).join('')}</div>${days.map(x => `<div class="day ${x === today() ? 'now' : ''}" data-drop="${x}" data-a="st-slot" data-d="${x}">${x === today() ? `<div class="nowl" style="top:${(new Date().getHours() * 60 + new Date().getMinutes()) / 60 * 52}px"></div>` : ''}${lanes([...stOn(x).filter(t => t.time), ...G(x)].sort(byTime)).map(([t, l, L]) => `<button class="ev ${isDone(t, x) ? 'done' : ''} ${t.gho ? 'gho' : ''}" style="--c:${t.gho ? '#8d8781' : col(subj(t.sub).c)};top:${mins(t.time) / 60 * 52}px;height:${Math.max(24, (t.dur || 60) / 60 * 52 - 2)}px;left:calc(${l / L * 100}% + 2px);width:calc(${100 / L}% - 4px)" data-a="edit-task" data-id="${esc(t.id)}" data-d="${x}">${esc(t.time)} ${esc(t.gho ? t.title : t.topic || subj(t.sub).n)}${!t.gho && t.topic && t.sub ? `<small>${esc(subj(t.sub).n)}</small>` : ''}</button>`).join('')}</div>`).join('')}</div></div></div>`;
}
const dayCard = d => `<div class="card" style="margin-top:14px"><header><h2>${up(fmt(d, {weekday: 'long', day: 'numeric'}))}</h2><button class="link" data-a="st-at" data-d="${d}">Marcar estudo</button></header>${exMark(d)}${stOn(d).map(t => stItem(t, d)).join('') || '<p class="empty">Nada marcado neste dia.</p>'}</div>`;

// ---------- página ----------
V.estudos = () => {
  const ws = monday(UI.sd), we = add(ws, 6), SB = subjects(), L = stLate(), wk = stSum(ws, we), goal = SB.reduce((s, x) => s + (+x.goal || 0) * 60, 0), cur = ws === monday(today());
  const T = stOn(today()), W = Array.from({length: 8}, (_, i) => add(monday(today()), (i - 7) * 7)), H = W.map(a => stSum(a, add(a, 6)).min), mx = Math.max(60, ...H);
  const side = `<aside class="stside">
  ${innerWidth > 820 && T.length ? `<section class="card sthj"><header><h2>Estudar hoje</h2><span class="sm mute num">${T.filter(t => isDone(t, today())).length} de ${T.length}</span></header>${T.map(t => stItem(t, today())).join('')}</section>` : ''}
  <section class="card"><header><h2>Matérias</h2><button class="link" data-a="new-sub">Nova matéria</button></header>${SB.length ? `<p class="sm mute" style="margin:-4px 0 10px">${cur ? 'Esta semana' : `Semana de ${dm(ws)}`}: <b class="num" style="color:var(--ink)">${hm(wk.min)}</b>${goal ? ` de ${hm(goal)}` : ''}</p>${SB.map(s => { const r = stSum(ws, we, s.id), g = (+s.goal || 0) * 60; return `<div class="sub ${UI.sf === s.id ? 'on' : ''}" style="--c:${col(s.c)}"><button data-a="st-f" data-id="${esc(s.id)}" aria-pressed="${UI.sf === s.id}"><span class="row between" style="gap:8px"><span class="nm"><i class="sq"></i>${esc(s.n)}</span><span class="sm num">${hm(r.min)}${g ? ' / ' + hm(g) : ''}</span></span>${g ? bar(Math.min(100, r.min / g * 100), s.c) : ''}</button><button class="ib" data-a="edit-sub" data-id="${esc(s.id)}" aria-label="Editar ${esc(s.n)}">${ic('pencil')}</button></div>`; }).join('')}<p class="sm mute" style="margin-top:8px">${UI.sf ? '<button class="link sm" data-a="st-f" data-id="">Mostrar todas</button>' : 'Toque em uma matéria para ver só ela.'}</p>` : `<p class="empty">Crie suas matérias, cada uma com uma cor e uma meta de horas por semana.</p>`}</section>
  ${L.length ? `<section class="card"><header><h2>Atrasados</h2><span class="chip late">${L.length}</span></header>${L.slice(0, 5).map(t => `<div class="lt" style="--c:${col(subj(t.sub).c)}"><button data-a="edit-task" data-id="${esc(t.id)}" data-d="${esc(t.date)}"><i class="sq"></i><span>${esc(stName(t.sub, t.topic))}<small>${esc(kind(t)[1])} de ${dm(t.date)}</small></span></button><button class="btn" data-a="st-today" data-id="${esc(t.id)}">Para hoje</button></div>`).join('')}${L.length > 5 ? `<p class="sm mute">e mais ${L.length - 5}</p>` : ''}</section>` : ''}
  ${contestCard()}</aside>`;
  return `<div class="head"><h1>Estudos</h1><div class="row wrap"><button class="btn" data-a="wp-open">${ic('calendar-days')}Planejar semana</button><button class="btn pri" data-a="st-at" data-d="${UI.sc === 'dia' ? UI.sd : today()}">${ic('plus')}Marcar estudo</button></div></div>
  <div class="wl st"><div>${stCal()}<label class="sw" style="margin-top:10px"><input type="checkbox" id="st-ag" ${agOn() ? 'checked' : ''}>Mostrar junto, em cinza, os compromissos da Agenda</label></div>${side}</div>
  <div class="dash" style="margin-top:14px">${qCards()}<section class="card w12"><header><h2>Horas estudadas por semana</h2><button class="link" data-a="st-log">Registrar estudo feito</button></header><div class="cols" style="--c:var(--acc)">${H.map((v, i) => `<div><b class="num">${v ? String(Math.round(v / 6) / 10).replace('.', ',') + 'h' : '0h'}</b><i style="height:${v / mx * 72}%"></i><span>${+W[i].slice(8)}/${+W[i].slice(5, 7)}</span></div>`).join('')}</div></section></div>`;
};
const stPanel = H => { const d = today(), T = stAll(d), w = stSum(monday(d), d).min, g = subjects().reduce((s, x) => s + (+x.goal || 0) * 60, 0), x = exams().find(x => x.date >= d); return `<section class="card">${H('graduation-cap', 'Estudos', '<button class="link sm" data-a="go" data-v="estudos">Abrir</button>')}${T.slice(0, 4).map(t => stItem(t, d)).join('') || '<p class="empty">Nenhum estudo marcado para hoje.</p>'}<div style="margin-top:auto;padding-top:10px"><p class="sm mute" style="margin-bottom:6px">${hm(w)}${g ? ' de ' + hm(g) : ''} nesta semana${x ? ` · ${esc(x.title)}: ${diff(d, x.date) ? 'faltam ' + plural(diff(d, x.date), 'dia', 'dias') : 'é hoje'}` : ''}</p>${g ? bar(Math.min(100, w / g * 100), 'var(--acc)') : ''}</div></section>`; };

// ---------- formulários ----------
const subPick = v => `<label style="--c:${NOSUB.c}"><input type="radio" name="sub" value="" ${v ? '' : 'checked'}><span>Sem matéria</span></label>${subjects().map(s => `<label style="--c:${col(s.c)}"><input type="radio" name="sub" value="${esc(s.id)}" ${v === s.id ? 'checked' : ''}><span><i class="sq"></i>${esc(s.n)}</span></label>`).join('')}<button type="button" class="btn nt" data-a="ns-open">${ic('plus')}Nova matéria</button>`;
const subBox = v => `<fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Matéria</legend><div class="pick" id="subs">${subPick(S.subjects[v] ? v : '')}</div><div id="ns" class="nbox" hidden><label class="f">Nome da matéria<input id="ns-name" maxlength="50" placeholder="Ex.: Direito Tributário" autocomplete="off"></label><div class="pick" id="ns-c">${colorDots('nsc', subColor())}</div><div class="row"><button type="button" class="btn pri" data-a="ns-add">Criar matéria</button><button type="button" class="btn" data-a="ns-open">Cancelar</button></div></div></fieldset>`;
const topicIn = v => `<label class="f">Assunto<input id="f-topic" name="topic" value="${esc(v)}" maxlength="120" placeholder="Ex.: Crédito tributário" autocomplete="off"></label>`;
const kindIn = v => `<label class="f">O que vai fazer<select id="f-kind" name="kind">${KIND.map(([k, n]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const needSub = (o, f) => { if (o.sub || o.topic.trim()) return true; const i = f.elements.topic; i.style.borderColor = 'var(--bad)'; i.placeholder = 'Escolha a matéria ou escreva o assunto'; i.focus(); return false; };

function studyForm(id, init = {}, day = '') {
  const t = {sub: UI.sf || '', topic: '', kind: 'teoria', date: today(), time: '', dur: 60, repeat: '', until: '', remind: [], notes: '', gc: P().gcal, ...(id ? S.tasks[id] : {}), ...init};
  const D = [...new Set([15, 30, 45, 60, 90, 120, 150, 180, 240, +t.dur || 60])].sort((a, b) => a - b);
  modal(id ? 'Editar estudo' : 'Marcar estudo', `${id ? `<div class="row wrap"><button type="button" class="btn" data-a="st-done" data-id="${esc(id)}" data-d="${esc(day || t.date)}">${ic(isDone(t, day || t.date) ? 'rotate-ccw' : 'check')}${isDone(t, day || t.date) ? 'Reabrir' : 'Concluir'}</button><button type="button" class="btn" data-a="st-go" data-id="${esc(id)}">${ic('play')}Estudar agora</button></div>` : ''}${subBox(t.sub)}${topicIn(t.topic)}
  <div class="g3">${fld('date', 'Dia', t.date, 'date')}${fld('time', 'Hora', t.time, 'time')}<label class="f">Duração<select id="f-dur" name="dur">${D.map(m => `<option value="${m}" ${+t.dur === m ? 'selected' : ''}>${hm(m)}</option>`).join('')}</select></label>${kindIn(t.kind)}${id ? `<label class="f">Repetir<select id="f-repeat" name="repeat">${REPEAT.map(([k, n]) => `<option value="${k}" ${t.repeat === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}${fld('until', 'Repetir até', t.until, 'date')}</div>
  ${id ? '' : `<fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Repetir toda semana em (deixe vazio para um dia só)</legend><div class="pick wdp">${[1, 2, 3, 4, 5, 6, 0].map(w => `<label style="--c:var(--acc)"><input type="checkbox" name="wd" value="${w}" aria-label="${WDL[w]}"><span>${WDL[w].slice(0, 3).toLowerCase()}</span></label>`).join('')}</div></fieldset>`}
  ${remBox(t)}<label class="f">Observações<textarea id="f-notes" name="notes" rows="2" placeholder="Páginas, aula, link do material">${esc(t.notes)}</textarea></label>`,
  (o, f) => {
    if (!needSub(o, f) || !remAdd()) return false;
    const n = {st: 1, sub: o.sub || '', topic: o.topic.trim(), title: stName(o.sub, o.topic.trim()), kind: o.kind, date: o.date || today(), time: o.time, dur: +o.dur, until: o.until, remind: remOn(), gc: f.elements.gc.checked, notes: o.notes, due: ''};
    if (id) { const old = {...S.tasks[id]}; save('tasks', id, {...n, repeat: o.repeat}); gsync(id, old); return toast('Estudo atualizado.'); }
    const wd = $$('[name=wd]:checked', f).map(x => +x.value), base = {...n, repeat: '', done: false, created: today()};
    if (!wd.length) { const k = newId(); save('tasks', k, {...base, until: ''}); gsync(k, null); return toast(`Estudo marcado para ${short(n.date)}${n.time ? ' às ' + n.time : ''}.`); }
    for (const w of wd) { let x = n.date; while (pd(x).getDay() !== w) x = add(x, 1); const k = newId(); save('tasks', k, {...base, date: x, repeat: 'weekly'}); gsync(k, null); }
    toast(`Estudo marcado toda semana em ${plural(wd.length, 'dia', 'dias')}.`);
  }, {del: id ? () => { const c = {...S.tasks[id]}, sk = c.repeat && day; if (sk) { save('tasks', id, {skip: {[day]: true}}); gsync(id, c); toast('Apagado só neste dia.', 'Apagar todos', () => { const g = S.tasks[id]?.gid; save('tasks', id, null); if (g) gdel(g); redraw(); }); return; } save('tasks', id, null); if (c.gid) gdel(c.gid); toast('Estudo apagado.', 'Desfazer', () => { delete c.gid; save('tasks', id, c); gsync(id, null); redraw(); }); } : null, dup: id ? () => dupForm(id, day) : null, restore: {k: 'task', id, init: {...init, st: 1}, day}});
}

// conclusão: tempo real, questões e revisões. Sem id, registra um estudo que não estava marcado.
const REVS = [[1, '1 dia depois'], [7, '7 dias depois'], [15, '15 dias depois'], [30, '30 dias depois']];
function resForm(id, d) {
  const t = id ? S.tasks[id] : null, k = t?.res?.[today()]?.min ? today() : d && d < today() ? d : today(), r = t?.res?.[k] || {}, rev = t?.kind !== 'revisao';
  modal(id ? 'Como foi o estudo?' : 'Registrar estudo feito', `${id ? `<p><b>${esc(stName(t.sub, t.topic))}</b></p>` : subBox(UI.sf) + topicIn('')}
  <div class="g2">${fld('when', 'Quando estudou', k, 'date', `max="${today()}"`)}${fld('min', 'Tempo (minutos)', r.min || t?.dur || 60, 'number', 'min="0" max="1440" inputmode="numeric"')}${fld('q', 'Questões feitas', r.q || '', 'number', 'min="0" inputmode="numeric"')}${fld('ok', 'Acertos', r.ok || '', 'number', 'min="0" inputmode="numeric"')}</div>${id ? '' : kindIn('teoria')}
  <fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Marcar revisões no calendário</legend><div class="pick">${REVS.map(([n, l]) => `<label style="--c:var(--acc)"><input type="checkbox" name="rv" value="${n}" ${rev && n !== 15 ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`,
  (o, f) => {
    if (!id && !needSub(o, f)) return false;
    const q = Math.max(0, Math.round(+o.q || 0)), ok = Math.max(0, Math.round(+o.ok || 0)); if (ok > q) { const i = f.elements.ok; i.style.borderColor = 'var(--bad)'; toast('Os acertos não podem passar das questões feitas.'); i.focus(); return false; }
    const w = o.when && o.when <= today() ? o.when : today(), res = {[w]: {min: Math.max(0, Math.min(1440, +o.min || 0)), q, ok}}; let x = t, nid = id;
    if (!id) { nid = newId(); x = {sub: o.sub || '', topic: o.topic.trim(), kind: o.kind}; save('tasks', nid, {st: 1, ...x, title: stName(x.sub, x.topic), date: w, time: '', dur: Math.max(15, +o.min || 60), repeat: '', until: '', remind: [], notes: '', due: '', gc: false, done: true, doneAt: w, created: today(), res}); }
    else save('tasks', id, {res, ...(t.repeat ? {doneDates: {[d]: true}} : {done: true, doneAt: w})});
    const R = $$('[name=rv]:checked', f).map(e => +e.value).map(n => add(w, n)); R.forEach(y => { const rid = `${nid}-${y}-rev`; if (!S.tasks[rid]) save('tasks', rid, {st: 1, sub: x.sub || '', topic: x.topic || '', title: 'Revisão de ' + stName(x.sub, x.topic), kind: 'revisao', date: y, time: '', dur: 30, repeat: '', until: '', remind: [], notes: '', due: '', gc: false, done: false, created: today()}); });
    toast(`${hm(+o.min || 0)} de estudo registrado${R.length ? `. Revisões em ${R.map(dm).join(', ')}` : ''}.`);
  }, {ok: id ? 'Concluir' : 'Registrar'});
}
function subForm(id) {
  const s = {n: '', c: subColor(), goal: '', ...(id ? S.subjects[id] : {})};
  modal(id ? 'Editar matéria' : 'Nova matéria', `<label class="f">Nome<input id="f-title" name="title" class="big" value="${esc(s.n)}" maxlength="50" placeholder="Ex.: Direito Tributário" autocomplete="off"></label>${colorPick(s.c)}${fld('goal', 'Meta de horas por semana (opcional)', s.goal || '', 'number', 'min="0" max="100" step="0.5" inputmode="decimal"')}`, (o, f) => {
    if (!need(o, f)) return false; const n = o.title.trim(); save('subjects', id || newId(), {n, c: col(o.color || s.c), goal: Math.max(0, +o.goal || 0), ...(id ? {} : {ord: Date.now()})});
    if (id && n !== s.n) for (const t of studies()) if (t.sub === id) save('tasks', t.id, {title: stName(id, t.topic)});
  }, {del: id ? () => { const c = {...S.subjects[id]}; save('subjects', id, null); if (UI.sf === id) UI.sf = ''; toast('Matéria apagada. Os estudos dela continuam, sem matéria.', 'Desfazer', () => { save('subjects', id, c); redraw(); }); } : null});
  if (!id) $('#f-title').focus();
}

Object.assign(A, {
  'new-sub': () => subForm(), 'edit-sub': e => subForm(e.id), 'new-exam': () => examForm(), 'edit-exam': e => examForm(e.id),
  'st-at': e => studyForm(null, {date: e.d || today()}), 'st-log': () => resForm(null),
  'st-slot': (e, el, ev) => { if (ev.target !== el) return; const m = Math.floor((ev.clientY - el.getBoundingClientRect().top) / 26) * 30; studyForm(null, {date: e.d, time: `${p2(Math.floor(m / 60))}:${p2(m % 60)}`}); },
  'st-f': e => { UI.sf = UI.sf === e.id ? '' : e.id; render(); },
  'st-cal': e => { UI.sc = e.v; render(); const w = $('#wkb'); if (w) w.scrollTop = 5 * 52; }, 'st-to': e => { UI.sd = e.d; UI.sc = e.v; render(); },
  'st-mv': e => { const n = +e.n; if (!n) UI.sd = today(); else if (UI.sc === 'mes') { const d = pd(UI.sd.slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); UI.sd = ymd(d); } else UI.sd = add(UI.sd, UI.sc === 'dia' ? n : 7 * n); render(); },
  'st-done': e => { const t = S.tasks[e.id]; if (!t) return; if (!isDone(t, e.d)) return resForm(e.id, e.d); if (dlg.open) dlg.close(); const res = {}; for (const d in t.res || {}) if (!t.repeat || d === e.d) res[d] = null; save('tasks', e.id, {res, ...(t.repeat ? {doneDates: {[e.d]: false}} : {done: false, doneAt: ''})}); toast('Estudo reaberto. O tempo registrado nele saiu da conta. As revisões já marcadas continuam.'); redraw(); },
  'st-go': e => { if (dlg.open) dlg.close(); setF({kind: 'focus', task: e.id, end: 0, left: 0}); setF({end: Date.now() + focusState().total * 1000}); go('foco'); },
  'st-today': e => { const t = S.tasks[e.id]; if (t) moveTask(e.id, t.date, today()); redraw(); },
  'ns-open': () => { const n = $('#ns'); n.hidden = !n.hidden; if (!n.hidden) $('#ns-name').focus(); },
  'ns-add': () => { const i = $('#ns-name'), v = i.value.trim(); if (!v) { i.style.borderColor = 'var(--bad)'; return i.focus(); } const old = subjects().find(s => s.n.toLowerCase() === v.toLowerCase()), id = old?.id || newId(); if (!old) save('subjects', id, {n: v, c: col($('[name=nsc]:checked')?.value), goal: 0, ord: Date.now()}); $('#subs').innerHTML = subPick(id); i.value = ''; $('#ns').hidden = true; $('#ns-c').innerHTML = colorDots('nsc', subColor()); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ns-name') { e.preventDefault(); A['ns-add'](); } });
document.addEventListener('change', e => { if (e.target.id === 'st-ag') { UI.sag = e.target.checked; ls('st-agenda', UI.sag); e.target.blur(); render(); } });
