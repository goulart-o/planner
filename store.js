// Dados: um documento por item, em listas privadas do usuário (data/users/<id>/lists/<lista>).
// S.<lista>[id] é a visão atual: o que veio do banco + o que ainda está sendo salvo.
const LISTS = ['tasks','routines','logs','meetings','goals','counts','quits','subjects','books','bnotes','prefs'];
const S = Object.fromEntries(LISTS.map(l => [l, {}]));
const raw = Object.fromEntries(LISTS.map(l => [l, {}]));
const pend = {}, chain = {}, gate = {}, open_ = {};
for (const l of LISTS) gate[l] = new Promise(r => open_[l] = r);
let DB = null, BASE = '', LOCAL = false, loaded = 0;

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(a, b) {
  const o = {...(a || {})};
  for (const k in b) o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k];
  return o;
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// as sessões de estudo (st) moram em tasks, mas só a aba Estudos as mostra
const list = l => Object.entries(S[l]).filter(([, d]) => l !== 'tasks' || !d.st).map(([id, d]) => ({...d, id}));

function rebuild(l) {
  const o = {...raw[l]};
  for (const k in pend) {
    const [pl, id] = k.split('/');
    if (pl !== l) continue;
    for (const p of pend[k]) { if (p === null) delete o[id]; else o[id] = merge(o[id], p); }
  }
  S[l] = o;
}
// Salva só os campos mudados. patch === null apaga.
function save(l, id, patch) {
  const k = l + '/' + id;
  (pend[k] ||= []).push(patch);
  rebuild(l);
  chain[k] = (chain[k] || Promise.resolve()).then(async () => {
    await gate[l];
    const n = pend[k]?.length;
    if (!n) return;
    const batch = pend[k].slice(0, n);
    let del = false, body = null;
    for (const p of batch) { if (p === null) { del = true; body = null; } else body = merge(body, p); }
    const ref = DB.doc(BASE + l + '/' + id);
    try {
      if (del) { await ref.delete(); delete raw[l][id]; }
      if (body) {
        if (raw[l][id]) await ref.update(body); else await ref.set(body);
        raw[l] = {...raw[l], [id]: merge(raw[l][id], body)};
      }
    } catch (e) {
      console.error('save', k, e);
      toast(e?.code === 'quota_exceeded' ? 'O banco do planner está cheio. Apague pautas antigas para liberar espaço.' : 'Não consegui salvar essa alteração. Verifique a internet e tente de novo.');
    }
    pend[k].splice(0, n);
    if (!pend[k].length) delete pend[k];
    rebuild(l);
  });
  return chain[k];
}

// Banco local, usado só quando o da conta não está disponível.
function localDB() {
  let mem = {};
  try { mem = JSON.parse(localStorage.getItem('planner-local') || '{}'); } catch {}
  const subs = [];
  const snapDoc = (p) => ({id: p.split('/').pop(), exists: p in mem, data: () => mem[p], metadata: {fromCache: false}});
  const fire = () => { try { localStorage.setItem('planner-local', JSON.stringify(mem)); } catch { note('Este aparelho não deixou salvar. Saia da navegação anônima ou libere espaço, senão os dados se perdem.'); } subs.forEach(f => f()); };
  const doc = p => ({
    async get() { return snapDoc(p); }, async set(d) { mem[p] = JSON.parse(JSON.stringify(d)); fire(); },
    async update(d) { mem[p] = merge(mem[p], d); fire(); }, async delete() { delete mem[p]; fire(); },
    onSnapshot(f) { const g = () => f(snapDoc(p)); subs.push(g); setTimeout(g); return () => subs.splice(subs.indexOf(g), 1); }});
  const collection = c => ({onSnapshot(f) {
    const g = () => f({docs: Object.keys(mem).filter(p => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/')).map(snapDoc), metadata: {fromCache: false}});
    subs.push(g); setTimeout(g); return () => {}; }});
  return {doc, collection};
}

async function connect(onChange) {
  const slow = setTimeout(() => note('Ainda não consegui falar com o banco de dados. O que você lançar será salvo assim que a conexão voltar.'), 10000);
  let uid = null;
  if (window.claude?.use) {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    uid = db && user ? await user.id().catch(() => null) : null;
    if (uid) DB = db;
  }
  if (!DB) {
    LOCAL = true; DB = localDB(); uid = 'local';
    
  }
  BASE = `data/users/${uid}/lists/`;
  const seen = new Set();
  for (const l of LISTS) DB.collection(BASE + l).onSnapshot(s => {
    raw[l] = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    rebuild(l);
    if (!s.metadata.fromCache && !seen.has(l)) {
      seen.add(l); open_[l]();
      if (seen.size === LISTS.length) { clearTimeout(slow); if (!LOCAL) note(''); loaded = 1; }
    }
    onChange(l);
  }, e => { clearTimeout(slow); console.error(l, e); note('A conexão com o banco caiu. Feche e abra o planner para continuar sincronizando.'); });
}
