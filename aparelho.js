// O que a versão sem conta faz no próprio aparelho: fotos, cópia de segurança, agenda do celular e instalação.
navigator.storage?.persist?.().catch(() => {});
const Fotos = (() => {
  const url = {}; let db = null;
  const ready = new Promise(ok => { try { const r = indexedDB.open('planner-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => ok(); r.onsuccess = () => { db = r.result; const c = db.transaction('f').objectStore('f').openCursor(); c.onsuccess = () => { const k = c.result; if (!k) return ok(); url[k.key] = URL.createObjectURL(k.value); k.continue(); }; c.onerror = () => ok(); }; } catch { ok(); } });
  ready.then(() => { if (loaded && Object.keys(url).length) redraw(); });
  const tx = f => new Promise((ok, no) => { const t = db.transaction('f', 'readwrite'); f(t.objectStore('f')); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  return {url, async add(b) { await ready; if (!db) throw {code: 'db'}; const id = newId(); await tx(s => s.put(b, id)); url[id] = URL.createObjectURL(b); return id; }, async del(id) { if (!url[id]) return; URL.revokeObjectURL(url[id]); delete url[id]; await ready; tx(s => s.delete(id)).catch(console.error); }};
})();
function saveFile(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
function backup() { saveFile(`planner-${today()}.json`, JSON.stringify(S), 'application/json'); toast('Cópia baixada. Guarde em lugar seguro, como o seu e-mail.'); }
function restoreForm() {
  modal('Restaurar uma cópia', '<p>Tudo o que está neste aparelho será trocado pelo conteúdo da cópia.</p><label class="f">Arquivo da cópia<input id="f-file" type="file" accept=".json,application/json"></label>', () => {
    const f = $('#f-file').files[0]; if (!f) { toast('Escolha o arquivo da cópia.'); return false; }
    f.text().then(x => { const d = JSON.parse(x); if (!isObj(d) || !isObj(d.tasks) || !isObj(d.prefs)) throw 0; const m = {}; for (const l of LISTS) for (const id in d[l] || {}) if (isObj(d[l][id])) m[BASE + l + '/' + id] = d[l][id]; localStorage.setItem('planner-local', JSON.stringify(m)); location.reload(); }).catch(() => toast('Esse arquivo não é uma cópia do planner.'));
  }, {ok: 'Restaurar'});
}
// evento com alarme, no formato que as agendas do iPhone, do Android e do computador abrem
function icsSave(t) {
  const a = anchor(t), s = new Date(`${a}T${t.time || '07:00'}:00`), e = new Date(+s + (t.time ? t.dur || 60 : 15) * 6e4), f = d => `${ymd(d).replace(/-/g, '')}T${p2(d.getHours())}${p2(d.getMinutes())}00`, x = v => String(v || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planner 2027//PT', 'BEGIN:VEVENT', `UID:${newId()}@planner`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:${x(t.title)}`, ...(t.notes ? [`DESCRIPTION:${x(t.notes)}`] : []), ...(t.repeat ? [`RRULE:${RR[t.repeat]}${t.until ? `;UNTIL=${t.until.replace(/-/g, '')}T235959` : ''}`] : []), ...t.remind.flatMap(m => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x(t.title)}`, `TRIGGER:-PT${m}M`, 'END:VALARM']), 'END:VEVENT', 'END:VCALENDAR'];
  saveFile('aviso.ics', L.join('\r\n') + '\r\n', 'text/calendar'); toast('Abra o arquivo baixado e confirme para a agenda avisar você.');
}
let instalar = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; redraw(); });
A.instalar = async () => { await instalar?.prompt(); instalar = null; redraw(); };
new MutationObserver(() => { const b = $('#binst'); if (b && instalar && b.hidden) { b.hidden = false; b.dataset.a = 'instalar'; b.lastChild.textContent = 'Instalar neste aparelho'; } }).observe($('#view'), {childList: true, subtree: true});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(console.error);
