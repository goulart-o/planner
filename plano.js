// Estudos, parte 2: questões feitas, concursos previstos, planejamento da semana.
Object.assign(UI, {qall: false, wp: null});
const clampN = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
// grava muitos itens de uma vez sem estourar o limite de escritas simultâneas do banco
async function saveMany(L, tell) { for (let i = 0; i < L.length; i += 4) { await Promise.all(L.slice(i, i + 4).map(([id, v]) => save('tasks', id, v))); tell?.(Math.min(L.length, i + 4), L.length); } }
const study = o => ({st: 1, sub: '', topic: '', kind: 'teoria', date: today(), time: '', dur: 60, repeat: '', until: '', remind: [], notes: '', due: '', gc: false, done: false, created: today(), ...o, title: stName(o.sub, o.topic)});

// ---------- questões ----------
const qLogs = () => studies().flatMap(t => Object.entries(t.res || {}).filter(([, r]) => r && +r.q > 0).map(([d, r]) => ({t, d, r}))).sort((a, b) => b.d.localeCompare(a.d) || (b.t.id > a.t.id ? 1 : -1));
function qCards() {
  const d = today(), ws = monday(d), W = Array.from({length: 8}, (_, i) => add(ws, (i - 7) * 7)), Q = W.map(a => stSum(a, add(a, 6)).q), mx = Math.max(10, ...Q), L = qLogs();
  const st = [['Hoje', stSum(d, d)], ['Semana', stSum(ws, add(ws, 6))], ['Mês', stSum(d.slice(0, 8) + '01', d.slice(0, 8) + '31')], ['Total', stSum('0', '9')]];
  const A30 = [...subjects(), NOSUB].map(s => [s, stSum(add(d, -29), d, s.id)]).filter(x => x[1].q).sort((a, b) => pctOf(a[1]) - pctOf(b[1]));
  return `<section class="card w12 qcard"><header><h2>Questões feitas</h2><button class="btn pri" data-a="q-new">${ic('plus')}Lançar questões</button></header>
  <div class="qst">${st.map(([n, r]) => `<div><b class="num">${r.q}</b><span>${n}</span><small class="mute">${r.q ? `${pctOf(r)}% de acerto` : 'nenhuma'}</small></div>`).join('')}</div>
  <div class="qgr"><div><h3>Por semana</h3><div class="cols" style="--c:var(--acc)">${Q.map((v, i) => `<div><b class="num">${v}</b><i style="height:${v / mx * 72}%"></i><span>${+W[i].slice(8)}/${+W[i].slice(5, 7)}</span></div>`).join('')}</div></div>
  <div><h3>Acertos por matéria <span class="sm mute">30 dias, da mais fraca para a mais forte</span></h3>${A30.map(([s, r]) => `<div class="hb ac"><span>${esc(s.n)}</span>${bar(pctOf(r), s.c)}<b class="num">${pctOf(r)}%</b><small class="mute">${r.ok} de ${plural(r.q, 'questão', 'questões')}</small></div>`).join('') || '<p class="empty">Lance quantas questões fez e acertou para ver onde precisa reforçar.</p>'}</div>
  <div><h3>Lançamentos</h3>${L.slice(0, UI.qall ? 40 : 5).map(({t, d, r}) => `<button class="qrow" data-a="q-edit" data-id="${esc(t.id)}" data-d="${esc(d)}" style="--c:${col(subj(t.sub).c)}"><i class="sq"></i><span>${esc(stName(t.sub, t.topic))}<small class="mute">${dm(d)}</small></span><b class="num">${+r.ok || 0}/${+r.q}</b></button>`).join('') || '<p class="empty">Nenhuma questão lançada ainda.</p>'}${L.length > 5 ? `<button class="link sm" data-a="q-all">${UI.qall ? 'Mostrar menos' : 'Ver mais'}</button>` : ''}</div></div></section>`;
}
function qForm(id, d) {
  const t = id ? S.tasks[id] : null, r = t?.res?.[d] || {};
  modal(id ? 'Editar questões' : 'Lançar questões', `${id ? `<p><b>${esc(stName(t.sub, t.topic))}</b> <span class="mute">${dm(d)}</span></p>` : subBox(UI.sf) + topicIn('')}<div class="g2">${fld('q', 'Questões feitas', r.q || '', 'number', 'min="1" inputmode="numeric"')}${fld('ok', 'Acertos', id ? +r.ok || 0 : '', 'number', 'min="0" inputmode="numeric"')}${id ? '' : fld('when', 'Dia', today(), 'date', `max="${today()}"`)}${fld('min', 'Tempo em minutos (opcional)', r.min || '', 'number', 'min="0" max="1440" inputmode="numeric"')}</div>`, (o, f) => {
    if (!id && !needSub(o, f)) return false; const q = clampN(o.q, 0, 5000), ok = clampN(o.ok, 0, 5000), bad = (n, m) => { const i = f.elements[n]; i.style.borderColor = 'var(--bad)'; toast(m); i.focus(); return false; };
    if (!q) return bad('q', 'Informe quantas questões você fez.'); if (ok > q) return bad('ok', 'Os acertos não podem passar das questões feitas.');
    const v = {min: clampN(o.min, 0, 1440), q, ok}; if (id) return void save('tasks', id, {res: {[d]: v}});
    const w = o.when && o.when <= today() ? o.when : today(); save('tasks', newId(), study({sub: o.sub || '', topic: o.topic.trim(), kind: 'questoes', date: w, dur: Math.max(15, v.min || 30), done: true, doneAt: w, ql: 1, res: {[w]: v}}));
    toast(`${plural(q, 'questão lançada', 'questões lançadas')}: ${Math.round(ok / q * 100)}% de acerto.`);
  }, {del: id ? () => { const c = {...t}; if (t.ql) save('tasks', id, null); else save('tasks', id, {res: {[d]: {q: 0, ok: 0}}}); toast('Lançamento apagado.', 'Desfazer', () => { save('tasks', id, t.ql ? c : {res: {[d]: r}}); redraw(); }); } : null, ok: id ? 'Salvar' : 'Lançar'});
}

// ---------- concursos ----------
const XST = [['previsto', 'Previsto'], ['autorizado', 'Autorizado'], ['edital', 'Edital publicado'], ['inscrito', 'Inscrito'], ['feito', 'Prova feita']];
const contests = () => list('counts').filter(c => c.exam);
const insMark = d => contests().filter(x => x.i2 === d && !['inscrito', 'feito'].includes(x.st)).map(x => `<button class="mc pz" style="--c:${col(x.color)}" data-a="edit-exam" data-id="${esc(x.id)}">${ic('pen-line')}<span>Fim das inscrições: ${esc(x.title)}</span></button>`).join('');
function contestCard() {
  const t = today(), past = x => x.st === 'feito' || x.date && x.date < t, A = contests().sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), X = A.filter(x => !past(x)), O = A.filter(past);
  const row = x => { const n = x.date ? diff(t, x.date) : null, i = x.i2 && x.i2 >= t && !['inscrito', 'feito'].includes(x.st) ? diff(t, x.i2) : null, s = XST.find(k => k[0] === x.st)?.[1]; return `<button class="exm" data-a="edit-exam" data-id="${esc(x.id)}" style="--c:${col(x.color)}">${n === null ? `<b class="noday">${ic('hourglass')}</b>` : `<b class="num">${n > 0 ? n : n === 0 ? 'Hoje' : ic('check')}</b>`}<span>${esc(x.title)}<small>${n > 0 ? (n === 1 ? 'dia' : 'dias') + ' para ' : ''}${x.date ? fmt(x.date, {day: '2-digit', month: '2-digit', year: 'numeric'}) + (x.prev ? ', previsão' : '') : esc(x.when || 'Data a definir')}</small>${i !== null ? `<small class="${i <= 10 ? 'near' : ''}">${x.i1 && x.i1 > t ? `Inscrições de ${dm(x.i1)} a ${dm(x.i2)}` : `Inscrições até ${dm(x.i2)} (${i ? plural(i, 'dia', 'dias') : 'hoje'})`}</small>` : ''}${s || x.org ? `<small>${esc([s, x.org].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`; };
  return `<section class="card"><header><h2>Concursos</h2><button class="link" data-a="new-exam">Adicionar</button></header>${X.map(row).join('') || '<p class="empty">Coloque os concursos previstos, com inscrição e prova. Pode ser só a previsão.</p>'}${O.length ? `<details style="margin-top:10px"><summary class="link sm">Provas que já passaram (${O.length})</summary>${O.map(row).join('')}</details>` : ''}</section>`;
}
const insTask = (id, c, on) => { const k = 'ins-' + id, old = S.tasks[k] ? {...S.tasks[k]} : null; if (!on || !c.i2) { if (old) { save('tasks', k, null); if (old.gid) gdel(old.gid); } return; } save('tasks', k, {title: 'Fazer inscrição: ' + c.title, cat: old?.cat || '', date: '', time: '', dur: 30, due: c.i2, prio: 2, repeat: '', until: '', remind: [4320, 1440], notes: c.url || '', check: [], icon: 'graduation-cap', gc: P().gcal, ...(old ? {} : {done: false, created: today(), ord: Date.now()})}); gsync(k, old); };
function examForm(id, init = {}) {
  const c = {title: '', org: '', st: 'previsto', date: '', prev: true, when: '', i1: '', i2: '', url: '', obs: '', color: '#ff3b3b', ...(id ? {prev: false, st: '', ...S.counts[id]} : {}), ...init};
  modal(id ? 'Editar concurso' : 'Novo concurso', `<label class="f">Concurso ou prova<input id="f-title" name="title" class="big" value="${esc(c.title)}" maxlength="80" autocomplete="off"></label>
  <div class="g2">${fld('org', 'Órgão ou banca', c.org, 'text', 'maxlength="60" autocomplete="off"')}<label class="f">Situação<select id="f-st" name="st">${XST.map(([k, n]) => `<option value="${k}" ${(c.st || 'previsto') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${fld('i1', 'Inscrições de', c.i1, 'date')}${fld('i2', 'Inscrições até', c.i2, 'date')}${fld('date', 'Data da prova', c.date, 'date')}${fld('when', 'Sem data certa? Escreva', c.when, 'text', 'maxlength="40" placeholder="1º semestre de 2027"')}</div>
  <label class="sw"><input type="checkbox" name="prev" ${c.prev ? 'checked' : ''}>A data da prova ainda é previsão</label><label class="sw"><input type="checkbox" name="lem" ${!id || S.tasks['ins-' + id] ? 'checked' : ''}>Avisar 3 dias e 1 dia antes do fim das inscrições (cria uma tarefa na Agenda)</label>
  <label class="f">Link e observações<textarea id="f-obs" name="obs" rows="2" placeholder="Edital, vagas, salário, etapas">${esc([c.url, c.obs].filter(Boolean).join('\n'))}</textarea></label>${colorPick(c.color)}`, (o, f) => {
    if (!need(o, f)) return false; const bad = (n, m) => { f.elements[n].style.borderColor = 'var(--bad)'; toast(m); f.elements[n].focus(); return false; };
    if (o.i1 && o.i2 && o.i2 < o.i1) return bad('i2', 'O fim das inscrições vem antes do começo.'); if (o.i2 && o.date && o.date < o.i2) return bad('date', 'A prova vem antes do fim das inscrições. Confira as datas.');
    const k = id || newId(), n = {title: o.title.trim(), org: o.org.trim(), st: o.st, date: o.date, prev: !!o.prev, when: o.when.trim(), i1: o.i1, i2: o.i2, url: '', obs: o.obs.trim(), color: col(o.color || c.color), kind: 'until', icon: 'graduation-cap', exam: true};
    save('counts', k, n); insTask(k, {...n, url: n.obs}, o.lem && !['inscrito', 'feito'].includes(o.st) && o.i2 >= today()); toast('Concurso salvo.');
  }, {del: id ? () => { const b = {...S.counts[id]}, had = !!S.tasks['ins-' + id]; save('counts', id, null); insTask(id, b, false); toast('Concurso apagado.', 'Desfazer', () => { save('counts', id, b); insTask(id, {...b, url: b.obs}, had); redraw(); }); } : null});
  if (!id && !c.title) $('#f-title').focus();
}
// ---------- planejamento da semana ----------
const durSel = (v, a) => `<select ${a} aria-label="Duração">${[...new Set([15, 30, 45, 60, 90, 120, 150, 180, 240, +v || 60])].sort((x, y) => x - y).map(m => `<option value="${m}" ${+v === m ? 'selected' : ''}>${hm(m)}</option>`).join('')}</select>`;
function weekForm(ws = monday(today())) { UI.wp = {ws, rows: []}; weekDraw(); }
const wpSync = () => $$('[data-wr]', dlg).forEach(e => { const r = UI.wp.rows[+e.dataset.wr]; if (r) r[e.dataset.k] = e.value; });
const wpRow = d => { const l = UI.wp.rows.filter(r => r.d === d).pop(); let t = l?.time || ''; if (t) { const m = mins(t) + +l.dur; t = m < 1440 ? `${p2(Math.floor(m / 60))}:${p2(m % 60)}` : ''; } return {d, sub: '', topic: '', time: t, dur: l?.dur || 60, kind: 'teoria'}; };
function weekDraw() {
  const {ws, rows} = UI.wp, cw = monday(today()), D = Array.from({length: 7}, (_, i) => add(ws, i)).filter(d => d >= today()), y = dlg.open ? dlg.scrollTop : 0, SB = subjects(), tot = rows.reduce((s, r) => s + (r.sub || r.topic.trim() ? +r.dur : 0), 0);
  modal('Planejar a semana', `<div class="wpl stack"><div class="row wrap"><div class="seg">${[0, 7, 14].map(n => `<button type="button" class="${add(cw, n) === ws ? 'on' : ''}" data-a="wp-ws" data-d="${add(cw, n)}">${n ? `${dm(add(cw, n))} a ${dm(add(cw, n + 6))}` : 'Esta semana'}</button>`).join('')}</div><button type="button" class="btn" data-a="wp-copy">${ic('copy')}Copiar semana anterior</button></div>
  ${SB.length ? '' : '<p class="sm mute">Você ainda não criou matérias. Crie aqui para poder escolher em cada dia.</p>'}<div class="row wrap"><input id="wp-new" maxlength="50" placeholder="Nova matéria" aria-label="Nova matéria" autocomplete="off" style="flex:1 1 180px;width:auto"><button type="button" class="btn" data-a="wp-sub">Criar matéria</button></div>
  ${D.map(d => { const R = rows.map((r, i) => [r, i]).filter(x => x[0].d === d), had = stAll(d); return `<section class="wpd"><div class="row between"><h3>${WDL[pd(d).getDay()]}, ${dm(d)}</h3><button type="button" class="btn" data-a="wp-add" data-d="${d}">${ic('plus')}Estudo</button></div>${had.length ? `<p class="sm mute">Já marcado: ${had.map(t => esc([t.time, stName(t.sub, t.topic)].filter(Boolean).join(' '))).join(', ')}</p>` : ''}${R.map(([r, i]) => `<div class="wpr"><select data-wr="${i}" data-k="sub" aria-label="Matéria"><option value="">Matéria</option>${SB.map(s => `<option value="${esc(s.id)}" ${r.sub === s.id ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select><input data-wr="${i}" data-k="topic" value="${esc(r.topic)}" maxlength="120" placeholder="Assunto" aria-label="Assunto"><select data-wr="${i}" data-k="kind" aria-label="O que vai fazer">${KIND.map(([k, n]) => `<option value="${k}" ${r.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select><input type="time" data-wr="${i}" data-k="time" value="${esc(r.time)}" aria-label="Hora">${durSel(r.dur, `data-wr="${i}" data-k="dur"`)}<button type="button" class="ib" data-a="wp-del" data-i="${i}" aria-label="Tirar">${ic('x')}</button></div>`).join('')}</section>`; }).join('')}
  <p id="wp-t" class="mute">Neste planejamento: ${hm(tot)}</p></div>`, () => {
    wpSync(); const R = UI.wp.rows.filter(r => r.sub || r.topic.trim()); if (!R.length) { toast('Adicione pelo menos um estudo, com matéria ou assunto.'); return false; }
    const L = R.map(r => [newId(), study({sub: r.sub, topic: r.topic.trim(), kind: r.kind, date: r.d, time: r.time, dur: +r.dur})]); UI.sd = UI.wp.ws; UI.sc = 'semana'; UI.wp = null;
    saveMany(L).then(() => { redraw(); toast(`${plural(L.length, 'estudo lançado', 'estudos lançados')} no calendário.`, 'Desfazer', () => saveMany(L.map(([k]) => [k, null])).then(redraw)); });
  }, {ok: 'Lançar semana'}); dlg.scrollTop = y;
}

Object.assign(A, {
  'q-new': () => qForm(), 'q-edit': e => qForm(e.id, e.d), 'q-all': () => { UI.qall = !UI.qall; render(); },
  'wp-open': () => weekForm(), 'wp-ws': e => { wpSync(); const n = diff(UI.wp.ws, e.d); UI.wp.ws = e.d; UI.wp.rows.forEach(r => r.d = add(r.d, n)); UI.wp.rows = UI.wp.rows.filter(r => r.d >= today()); weekDraw(); },
  'wp-add': e => { wpSync(); UI.wp.rows.push(wpRow(e.d)); weekDraw(); $(`[data-wr="${UI.wp.rows.length - 1}"]`, dlg)?.focus({preventScroll: true}); }, 'wp-del': e => { wpSync(); UI.wp.rows.splice(+e.i, 1); weekDraw(); },
  'wp-copy': () => { wpSync(); let n = 0; for (let i = 0; i < 7; i++) { const a = add(UI.wp.ws, i - 7), d = add(a, 7); if (d < today()) continue; for (const t of stAll(a)) if (!t.repeat && !t.ql && t.kind !== 'revisao') { UI.wp.rows.push({d, sub: S.subjects[t.sub] ? t.sub : '', topic: t.topic || '', time: t.time || '', dur: t.dur || 60, kind: t.kind || 'teoria'}); n++; } } weekDraw(); toast(n ? `${plural(n, 'estudo copiado', 'estudos copiados')}. Confira e lance.` : 'A semana anterior não tem estudos para copiar.'); },
  'wp-sub': () => { const i = $('#wp-new'), v = i.value.trim(); if (!v) return i.focus(); wpSync(); if (!subjects().some(s => s.n.toLowerCase() === v.toLowerCase())) save('subjects', newId(), {n: v, c: subColor(), goal: 0, ord: Date.now()}); weekDraw(); $('#wp-new').focus(); },
});
document.addEventListener('change', e => { if (e.target.dataset.k === 'dur' || e.target.dataset.k === 'sub') { wpSync(); $('#wp-t').textContent = 'Neste planejamento: ' + hm(UI.wp.rows.reduce((s, r) => s + (r.sub || r.topic.trim() ? +r.dur : 0), 0)); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wp-new') { e.preventDefault(); A['wp-sub'](); } });
