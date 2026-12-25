// Leitura: estante do ano (quero ler, lendo, já li), progresso, datas, fotos e anotações por livro.
// books/<id> = {title, author, pages, page, st, start, end, cover}; bnotes/<id> = {book, text, page, date, img}.
// cover e img guardam só o id do arquivo enviado , nunca a foto em si.
Object.assign(UI, {bk: null, nd: null, up: ''});
const BST = [['lendo', 'Lendo'], ['quero', 'Quero ler'], ['lido', 'Já li']];
const books = st => list('books').filter(b => !st || (b.st || 'quero') === st).sort((a, b) => st === 'lido' ? (b.end || '') < (a.end || '') ? -1 : 1 : (a.ord || 0) - (b.ord || 0));
const bnotes = id => list('bnotes').filter(n => n.book === id).sort((a, b) => (b.ord || 0) - (a.ord || 0));
const photo = id => Fotos.url[id] || '';
const bPct = b => +b.pages > 0 ? Math.min(100, Math.round((+b.page || 0) / +b.pages * 100)) : 0;
const bYear = () => Math.max(2027, +today().slice(0, 4));
const dmy = d => fmt(d, {day: '2-digit', month: '2-digit', year: 'numeric'});
const cover = (b, c = '') => `<span class="cv ${c}">${photo(b.cover) ? `<img src="${photo(b.cover)}" alt="Capa de ${esc(b.title)}" loading="lazy">` : `<i>${esc(b.title)}</i>`}</span>`;

// ---------- fotos ----------
// reduz antes de enviar: foto de celular tem vários MB e não precisa disso para ler na tela
function shrink(file, max) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : no({code: 'img'}), 'image/jpeg', .82); };
    im.onerror = () => { URL.revokeObjectURL(u); no({code: 'img'}); }; im.src = u;
  });
}
async function sendPhoto(file, max) { try { return await Fotos.add(await shrink(file, max)); } catch (e) { console.error('foto', e); toast(e?.code === 'img' ? 'Não consegui abrir essa imagem. Tente outra foto.' : 'Não consegui guardar a foto neste aparelho.'); return ''; } }
const dropPhoto = id => Fotos.del(id);
const picBtn = (k, t, c = 'btn') => `<label class="${c} pic">${ic('camera')}<span>${t}</span><input type="file" accept="image/*" data-pic="${k}"></label>`;

// ---------- progresso ----------
// avançar páginas também soma na leitura do dia; corrigir para trás desconta
function setPage(id, p) {
  const b = S.books[id]; if (!b) return; const T = +b.pages || 0, old = +b.page || 0; p = Math.max(0, Math.min(T || 20000, Math.round(+p || 0))); if (p === old) return;
  const g = +(S.logs[today()]?.pages || 0), n = {page: p}, was = {page: old, st: b.st || 'quero', start: b.start || '', end: b.end || ''};
  if (b.st !== 'lido') { n.st = 'lendo'; if (!b.start) n.start = today(); save('logs', today(), {pages: Math.max(0, Math.min(2000, g + p - old))}); }
  const fin = T && p >= T && b.st !== 'lido'; if (fin) { n.st = 'lido'; n.end = today(); }
  save('books', id, n);
  if (fin) toast(`Livro concluído: ${b.title}.`, 'Desfazer', () => { save('books', id, was); save('logs', today(), {pages: g}); redraw(); });
  else toast(p > old ? `Página ${p}. Mais ${plural(p - old, 'página', 'páginas')} hoje.` : `Corrigido para a página ${p}.`);
}
function setSt(id, st) {
  const b = S.books[id]; if (!b || (b.st || 'quero') === st) return; const n = {st};
  if (st === 'lendo') { if (!b.start) n.start = today(); n.end = ''; if (+b.pages && +b.page >= +b.pages) n.page = 0; }
  if (st === 'lido') { if (!b.end) n.end = today(); if (+b.pages) n.page = +b.pages; }
  if (st === 'quero') { n.start = ''; n.end = ''; n.page = 0; }
  const was = {st: b.st || 'quero', start: b.start || '', end: b.end || '', page: +b.page || 0};
  save('books', id, n); toast(`“${b.title}” em ${BST.find(x => x[0] === st)[1]}.`, 'Desfazer', () => { save('books', id, was); redraw(); });
}
function pace(b) { // ritmo desde o começo e previsão de término
  if (b.st === 'lido') return b.start && b.end && b.end >= b.start ? `Lido em ${plural(diff(b.start, b.end) + 1, 'dia', 'dias')}.` : '';
  if (b.st !== 'lendo' || !b.start || b.start > today() || !(+b.page > 0)) return '';
  const d = diff(b.start, today()) + 1, v = b.page / d, left = (+b.pages || 0) - b.page, txt = `Média de ${String(Math.round(v * 10) / 10).replace('.', ',')} páginas por dia`;
  const n = left > 0 ? Math.ceil(left / v) : 0; return n && n < 1000 ? `${txt}. Nesse ritmo, termina em ${dmy(add(today(), n))}.` : txt + '.';
}

// ---------- telas ----------
const progress = b => `<div class="bpg"><div class="row between sm"><span class="num">${+b.pages ? `Página ${+b.page || 0} de ${+b.pages}` : `Página ${+b.page || 0}`}</span>${+b.pages ? `<b class="num">${bPct(b)}%</b>` : ''}</div>${+b.pages ? bar(bPct(b), 'var(--acc)') : ''}</div>`;
const shelf = (L, sub) => `<div class="bks">${L.map(b => `<button class="bk" data-a="bk" data-id="${esc(b.id)}">${cover(b)}<b>${esc(b.title)}</b><span class="sm mute">${sub(b)}</span></button>`).join('')}</div>`;
V.leitura = () => {
  const b = UI.bk && S.books[UI.bk] ? {...S.books[UI.bk], id: UI.bk} : null; if (b) return bookPage(b);
  const y = bYear(), R = books('lendo'), Q = books('quero'), D = books('lido'), goal = +P().bookGoal || 0, n = D.filter(x => (x.end || '').slice(0, 4) === String(y)).length, g = +(S.logs[today()]?.pages || 0);
  return `<div class="head"><h1>Leitura</h1><button class="btn pri" data-a="new-bk">${ic('plus')}Livro</button></div>
  <section class="card bsum"><div><p class="bign num">${n}<small>${goal ? ` de ${goal}` : ''} ${n === 1 && !goal ? 'livro lido' : 'livros lidos'} em ${y}</small></p>${goal ? `<div style="margin-top:12px">${bar(n / goal * 100, 'var(--acc)')}</div>` : ''}</div><div class="row wrap"><span class="mute">${plural(g, 'página', 'páginas')} hoje</span><button class="btn" data-a="bk-goal">${goal ? 'Mudar meta' : 'Definir meta do ano'}</button></div></section>
  <section><h2 class="bh">Lendo agora <span class="mute num">${R.length || ''}</span></h2>${R.length ? `<div class="bnow">${R.map(b => `<article class="card bn"><button data-a="bk" data-id="${esc(b.id)}" aria-label="Abrir ${esc(b.title)}">${cover(b)}</button><div><button class="bt" data-a="bk" data-id="${esc(b.id)}"><b>${esc(b.title)}</b><span class="mute">${esc(b.author)}</span></button>${b.start ? `<p class="sm mute">Comecei em ${dmy(b.start)}</p>` : ''}${progress(b)}<div class="row wrap"><button class="btn pri" data-a="bk-page" data-id="${esc(b.id)}">Atualizar página</button><button class="btn" data-a="bk" data-id="${esc(b.id)}">${ic('pen-line')}Anotar</button></div></div></article>`).join('')}</div>` : '<p class="card empty">Nenhum livro em leitura. Abra um da lista abaixo e toque em Lendo.</p>'}</section>
  <section><h2 class="bh">Quero ler <span class="mute num">${Q.length || ''}</span></h2>${Q.length ? shelf(Q, b => [esc(b.author), +b.pages ? `${+b.pages} páginas` : ''].filter(Boolean).join(' · ')) : `<div class="card"><p class="empty">Monte aqui a lista de livros do ano.</p><button class="btn" data-a="new-bk">${ic('plus')}Adicionar livro</button></div>`}</section>
  ${D.length ? `<section><h2 class="bh">Já li <span class="mute num">${D.length}</span></h2>${shelf(D, b => b.end ? `Terminei em ${dmy(b.end)}` : 'Sem data de término')}</section>` : ''}`;
};
const draft = id => UI.nd?.book === id ? UI.nd : UI.nd = {book: id, t: '', p: '', img: '', ...(ls('bn-' + id) || {})};
const keep = () => UI.nd && ls('bn-' + UI.nd.book, {t: UI.nd.t, p: UI.nd.p, img: UI.nd.img});
function bookPage(b) {
  const N = bnotes(b.id), d = draft(b.id), st = b.st || 'quero', pc = pace(b), busy = UI.up;
  return `<div class="head"><button class="btn" data-a="bk" data-id="">${ic('chevron-left')}Estante</button><div class="row"><button class="btn" data-a="bk-edit" data-id="${esc(b.id)}">${ic('pencil')}Editar</button></div></div>
  <div class="bpage"><section class="card stack binfo"><div class="bcv">${photo(b.cover) ? `<button data-a="pic" data-id="${esc(b.cover)}" aria-label="Ver a foto da capa">${cover(b)}</button>` : cover(b)}<div><h1>${esc(b.title)}</h1>${b.author ? `<p class="mute">${esc(b.author)}</p>` : ''}${picBtn('cover', busy === 'cover' ? 'Enviando…' : b.cover ? 'Trocar foto' : 'Foto do livro')}</div></div>
  <div class="seg bseg">${BST.map(([k, n]) => `<button class="${st === k ? 'on' : ''}" data-a="bk-st" data-id="${esc(b.id)}" data-v="${k}" aria-pressed="${st === k}">${n}</button>`).join('')}</div>
  ${progress(b)}${st === 'quero' ? '' : `<button class="btn ${st === 'lendo' ? 'pri' : ''}" data-a="bk-page" data-id="${esc(b.id)}">Atualizar página</button>`}
  <div class="g2"><label class="f">Comecei em<input id="b-start" type="date" data-bk="start" value="${esc(b.start)}"></label><label class="f">Terminei em<input id="b-end" type="date" data-bk="end" value="${esc(b.end)}"></label></div>${pc ? `<p class="sm mute">${pc}</p>` : ''}</section>
  <div class="stack"><section class="card stack"><h2>Nova anotação</h2><textarea id="bn-t" data-bn="t" rows="4" placeholder="Uma ideia, um trecho, uma dúvida, o que vou aplicar" aria-label="Anotação">${esc(d.t)}</textarea>${photo(d.img) ? `<div class="bnp"><img src="${photo(d.img)}" alt="Foto da anotação"><button class="btn" data-a="bn-nopic">${ic('x')}Tirar foto</button></div>` : ''}<div class="row wrap"><label class="bnpg"><span class="sm mute">Página</span><input id="bn-p" data-bn="p" type="number" min="0" inputmode="numeric" value="${esc(d.p)}" placeholder="${+b.page || ''}"></label>${picBtn('note', busy === 'note' ? 'Enviando…' : 'Foto da página')}<span class="grow"></span><button class="btn pri" data-a="bn-add">Salvar anotação</button></div></section>
  <section class="card"><header><h2>Anotações <span class="mute num">${N.length || ''}</span></h2>${N.length ? '<button class="link" data-a="bn-copy">Copiar todas</button>' : ''}</header>${N.map(n => `<article class="bnote"><div class="row between"><span class="sm mute">${[n.page ? `Página ${+n.page}` : '', n.date ? dmy(n.date) : ''].filter(Boolean).join(' · ')}</span><button class="ib" data-a="bn-edit" data-id="${esc(n.id)}" aria-label="Editar anotação">${ic('pencil')}</button></div>${n.text ? `<p>${esc(n.text)}</p>` : ''}${photo(n.img) ? `<button data-a="pic" data-id="${esc(n.img)}" aria-label="Ampliar foto da página"><img src="${photo(n.img)}" alt="Foto da página${n.page ? ' ' + +n.page : ''}" loading="lazy"></button>` : ''}</article>`).join('') || '<p class="empty">O que você anotar deste livro aparece aqui.</p>'}</section></div></div>`;
}
// bloco do Painel: o livro em leitura, ou só o contador do dia quando não há livro
const bookPanel = H => { const b = books('lendo')[0], g = +(S.logs[today()]?.pages || 0), p = P(); if (!b) return ''; return `<section class="card hot">${H('book-open', 'Leitura', '<button class="link sm" data-a="go" data-v="leitura">Estante</button>')}<button class="bmini" data-a="bk" data-id="${esc(b.id)}">${cover(b)}<span><b>${esc(b.title)}</b><small>${+b.pages ? `Página ${+b.page || 0} de ${+b.pages}` : `Página ${+b.page || 0}`}</small></span></button><div style="margin-top:10px">${+b.pages ? bar(bPct(b), 'var(--acc)') : ''}</div><div class="row between" style="margin-top:auto;padding-top:12px"><span class="sm mute">${g} de ${esc(p.pages)} páginas hoje</span><button class="btn pri" data-a="bk-page" data-id="${esc(b.id)}">Atualizar</button></div></section>`; };

// ---------- formulários ----------
let newPic = null;
function bookForm(id) {
  const b = {title: '', author: '', pages: '', page: '', st: 'quero', start: '', end: '', ...(id ? S.books[id] : {})}; newPic = null;
  modal(id ? 'Editar livro' : 'Novo livro', `<label class="f">Título<input id="f-title" name="title" class="big" value="${esc(b.title)}" maxlength="140" autocomplete="off"></label>
  <div class="g2">${fld('author', 'Autor', b.author, 'text', 'maxlength="100" autocomplete="off"')}${fld('pages', 'Total de páginas', b.pages || '', 'number', 'min="1" max="20000" inputmode="numeric"')}</div>
  ${id ? '' : `<fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Situação</legend><div class="pick">${BST.map(([k, n]) => `<label style="--c:var(--acc)"><input type="radio" name="st" value="${k}" ${b.st === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
  <div class="g3 bwhen" hidden>${fld('page', 'Página atual', '', 'number', 'min="0" inputmode="numeric"')}${fld('start', 'Comecei em', '', 'date')}${fld('end', 'Terminei em', '', 'date')}</div><div class="row wrap">${picBtn('new', 'Foto do livro')}<span class="sm mute" id="np">Tire na hora ou escolha da galeria.</span></div>`}`,
  (o, f) => {
    if (!need(o, f)) return false; const n = {title: o.title.trim(), author: o.author.trim(), pages: Math.max(0, Math.min(20000, Math.round(+o.pages || 0)))};
    if (id) { if (+b.page > n.pages && n.pages) n.page = n.pages; return save('books', id, n); }
    if (o.st === 'lido' && o.start && o.end && o.end < o.start) { toast('A data de término vem antes do começo. Confira.'); f.elements.end.focus(); return false; }
    const k = newId(), pg = Math.max(0, Math.min(n.pages || 20000, Math.round(+o.page || 0))), pic = newPic; newPic = null;
    save('books', k, {...n, st: o.st, page: o.st === 'lido' ? n.pages : o.st === 'lendo' ? pg : 0, start: o.st === 'quero' ? '' : o.start || (o.st === 'lendo' ? today() : ''), end: o.st === 'lido' ? o.end : '', cover: '', created: today(), ord: Date.now()});
    toast(`“${n.title}” está na estante.`); if (pic) sendPhoto(pic, 900).then(c => { if (c) { save('books', k, {cover: c}); redraw(); } });
  }, {del: id ? () => setTimeout(() => modal('Apagar este livro?', `<p><b>${esc(b.title)}</b>, ${plural(bnotes(id).length, 'anotação', 'anotações')} e as fotos serão apagados de todos os aparelhos. Não dá para desfazer.</p>`, () => { const N = bnotes(id), c = S.books[id].cover; UI.bk = UI.nd = null; ls('bn-' + id, null); N.forEach(n => { save('bnotes', n.id, null); dropPhoto(n.img); }); save('books', id, null); dropPhoto(c); setTimeout(() => render(true)); }, {ok: 'Apagar'}), 60) : null});
  if (!id) { const w = () => { const s = $('[name=st]:checked', dlg)?.value, B = $('.bwhen', dlg); B.hidden = s === 'quero'; B.children[0].hidden = s !== 'lendo'; B.children[2].hidden = s !== 'lido'; }; $$('[name=st]', dlg).forEach(r => r.onchange = w); w(); $('#f-title').focus(); }
}
function noteForm(id) {
  const n = S.bnotes[id]; if (!n) return;
  modal('Editar anotação', `<label class="f">Anotação<textarea id="f-text" name="text" rows="7">${esc(n.text)}</textarea></label>${fld('page', 'Página', n.page || '', 'number', 'min="0" inputmode="numeric"')}`, o => { save('bnotes', id, {text: o.text.trim(), page: Math.max(0, Math.round(+o.page || 0))}); }, {del: () => { const c = {...n}; save('bnotes', id, null); toast('Anotação apagada.', 'Desfazer', () => { save('bnotes', id, c); redraw(); }); if (c.img) setTimeout(() => { if (!S.bnotes[id]) dropPhoto(c.img); }, 9000); }});
}

Object.assign(A, {
  'new-bk': () => bookForm(), 'bk-edit': e => bookForm(e.id), 'bn-edit': e => noteForm(e.id),
  bk: e => { UI.bk = e.id || null; UI.v === 'leitura' ? render(true) : go('leitura'); },
  'bk-st': e => { setSt(e.id, e.v); redraw(); },
  'bk-page': e => { const b = S.books[e.id]; if (!b) return; modal(esc(b.title), fld('page', `Em que página você está?${+b.pages ? ` (total ${+b.pages})` : ''}`, b.page || '', 'number', `min="0" ${+b.pages ? `max="${+b.pages}"` : ''} inputmode="numeric"`), o => { setPage(e.id, o.page); }); $('#f-page').select(); },
  'bk-goal': () => { modal('Meta de livros', fld('g', `Quantos livros quer ler em ${bYear()}?`, P().bookGoal || '', 'number', 'min="0" max="500" inputmode="numeric"'), o => { save('prefs', 'main', {bookGoal: Math.max(0, Math.min(500, Math.round(+o.g || 0)))}); }); $('#f-g').select(); },
  'bn-add': () => { const d = UI.nd, b = S.books[UI.bk]; if (!d || !b) return; if (UI.up) return toast('A foto ainda está sendo enviada.'); if (!d.t.trim() && !d.img) return $('#bn-t').focus(); save('bnotes', newId(), {book: UI.bk, text: d.t.trim(), page: Math.max(0, Math.round(+(d.p || b.page) || 0)), date: today(), img: d.img || '', ord: Date.now()}); ls('bn-' + UI.bk, null); UI.nd = null; document.activeElement?.blur(); render(); toast('Anotação salva.'); },
  'bn-nopic': () => { const i = UI.nd?.img; if (!i) return; UI.nd.img = ''; keep(); dropPhoto(i); render(); },
  'bn-copy': () => { const b = S.books[UI.bk]; navigator.clipboard.writeText(`${b.title}${b.author ? ' — ' + b.author : ''}\n\n` + bnotes(UI.bk).sort((x, y) => (x.page || 0) - (y.page || 0)).map(n => `${n.page ? `[p. ${n.page}] ` : ''}${n.text || '(foto da página)'}`).join('\n\n')).then(() => toast('Anotações copiadas, em ordem de página.'), () => toast('Não consegui copiar neste aparelho.')); },
  pic: e => { if (photo(e.id)) modal('Foto', `<img class="bpic" src="${photo(e.id)}" alt="Foto ampliada">`); }
});
// redesenha já, mesmo com um campo em uso, e devolve o cursor ao lugar
function paint() { const f = document.activeElement, id = f?.id, t = f?.matches?.('textarea'), a = t && f.selectionStart; if (f?.matches?.('input,textarea')) f.blur(); render(); if (t && id) { const n = document.getElementById(id); n?.focus({preventScroll: true}); n?.setSelectionRange(a, a); } }
document.addEventListener('input', e => { const k = e.target.dataset.bn; if (k && UI.nd) { UI.nd[k] = e.target.value; keep(); } });
document.addEventListener('change', async e => {
  const t = e.target, D = t.dataset;
  if (D.bk) { const id = UI.bk, b = S.books[id], v = t.value; if (!b) return; const s = D.bk === 'start' ? v : b.start, f = D.bk === 'end' ? v : b.end; if (s && f && f < s) { toast('A data de término vem antes do começo. Confira.'); t.value = b[D.bk] || ''; return; }
    save('books', id, {[D.bk]: v, ...(D.bk === 'end' && v && b.st !== 'lido' ? {st: 'lido', ...(+b.pages ? {page: +b.pages} : {})} : D.bk === 'start' && v && (b.st || 'quero') === 'quero' ? {st: 'lendo'} : {})}); return; }
  if (!D.pic || !t.files?.[0]) return; const file = t.files[0], k = D.pic, id = UI.bk; t.value = '';
  if (k === 'new') { newPic = file; $('#np').textContent = 'Foto escolhida. Ela sobe quando você salvar.'; return; }
  if (UI.up) return; UI.up = k; paint(); const c = await sendPhoto(file, k === 'cover' ? 900 : 1500); UI.up = '';
  if (c && k === 'cover' && S.books[id]) { const o = S.books[id].cover; save('books', id, {cover: c}); if (o) dropPhoto(o); }
  if (c && k === 'note') { if (UI.nd?.book === id) { const o = UI.nd.img; UI.nd.img = c; keep(); if (o) dropPhoto(o); } else ls('bn-' + id, {...(ls('bn-' + id) || {}), img: c}); }
  paint();
});
