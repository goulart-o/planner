// Primeira abertura: escolhe nome e visual.
function firstRun() {
  let w = Wall.kind;
  const draw = () => modal('Vamos montar o seu planner', `<label class="f">Como quer ser chamado?<input id="f-name" name="name" class="big" maxlength="30" autocomplete="given-name" value="${esc($('#f-name')?.value || '')}"></label>
  <fieldset style="border:0;padding:0;margin:0"><legend class="sm mute" style="margin-bottom:6px">Fundo e cores</legend><div class="walls">${Object.entries(WALLS).map(([k, [n]]) => `<button type="button" class="${k === w ? 'on' : ''}" data-a="fr-wall" data-v="${k}" aria-pressed="${k === w}"><i class="${k}"></i>${n}</button>`).join('')}</div></fieldset><p class="sm mute">Dá para mudar tudo depois, em Ajustes. Comece lançando o que está na sua cabeça, uma tarefa por linha.</p>`, o => {
    const t = THEMES.find(x => x.id === w); save('prefs', 'main', {name: o.name.trim(), wall: w, theme: t ? w : 'brasa'}); applyTheme(P().theme); setTimeout(() => render(true));
  }, {ok: 'Começar'});
  A['fr-wall'] = e => { w = e.v; Scene.bare(Wall.set(w, true)); applyTheme(THEMES.some(t => t.id === w) ? w : 'brasa'); draw(); };
  draw(); $('#f-name').focus();
}
{ const iv = setInterval(() => { if (!loaded || !$('#hello').hidden || dlg.open) return; clearInterval(iv); if (!S.prefs.main?.name) firstRun(); }, 400); }
