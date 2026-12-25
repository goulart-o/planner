// ---------- início ----------
$('#fab').innerHTML = ic('plus');
window.claude?.hot?.snapshot?.(() => { const o = {ui: UI}; if (dlg.open && form?.restore) { const f = $('form', dlg); o.f = form.restore; o.vals = [...f.elements].filter(e => e.name).map(e => [e.name, e.value, /radio|checkbox/.test(e.type) ? e.checked : null]); } return o; });
const start = d => {
  if (d?.ui) Object.assign(UI, d.ui); const h = location.hash.slice(1); if (V[h]) UI.v = h;
  let first = true;
  connect(l => { if (l === 'prefs' && S.prefs.main) { applyTheme(P().theme); Scene.bare(Wall.set(P().wall, P().motion)); } if (loaded) Hello.data(String(P().name || '').trim(), helloLine(), P().hello); if (first && LISTS.every(l => loaded || Object.keys(raw[l]).length) || first && loaded) { first = false; Scene.set(P().motion); render(true); tick(); if (d?.f?.k === 'task' && (!d.f.id || S.tasks[d.f.id])) { taskForm(d.f.id, d.f.init, d.f.day); const f = $('form', dlg); for (const [n, v, c] of d.vals || []) for (const e of [...f.elements].filter(x => x.name === n)) { if (c === null) e.value = v; else if (e.value === v) e.checked = c; } } } else if (!first) redraw(); });
  setTimeout(() => { if (first) { first = false; render(true); } }, 6000);
  window.claude?.use && claude.use('desktop').then(async x => { if (!x?.window) return; desk = x; x.app.dock.setIcon(appIcon()).catch(() => {}); if ((await x.permissions.state('menu-bar').catch(() => '')) === 'granted') trayOn(); });
};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
