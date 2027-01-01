/* =========================================================
   LOUVOR (partes usadas pelo admin e pelos servos) e
   TELAS DOS SERVOS: louvor, aniversariantes, oração e agenda.
   Este arquivo é IGUAL em todas as igrejas.
   Os servos leem os dados pelo Apps Script da igreja, com nome
   e PIN. A planilha privada nunca é aberta por link.
   ========================================================= */
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const pad = n => String(n).padStart(2,'0');
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const hoje = (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })();
const dt = t => { const m = String(t || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2]-1, +m[1]) : null; };
const fmt = d => `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
const isoBr = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const iniciais = n => String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(p => p[0]).join('').toUpperCase() || '?';
const http = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

/* ---------- equipe e repertório: "Função: Nome; Função: Nome" e "Música {Tom}; Música {Tom}" ---------- */
const limpo = s => String(s ?? '').replace(/[;{}]/g, ',').replace(/\s+/g, ' ').trim();
const lerEquipe = t => String(t || '').split(';').map(p => { const i = p.indexOf(':'); return i < 0 ? { f: '', n: p.trim() } : { f: p.slice(0, i).trim(), n: p.slice(i + 1).trim() }; }).filter(x => x.n);
const gravaEquipe = l => l.filter(x => x.n.trim()).map(x => `${limpo(x.f).replace(/:/g, '') || 'Equipe'}: ${limpo(x.n)}`).join('; ');
const lerRep = t => String(t || '').split(';').map(p => { const m = p.trim().match(/^(.*?)\s*(?:\{([^}]*)\})?$/); return { n: m[1].trim(), tom: (m[2] || '').trim() }; }).filter(x => x.n);
const gravaRep = l => l.filter(x => x.n.trim()).map(x => limpo(x.n) + (x.tom.trim() ? ` {${limpo(x.tom)}}` : '')).join('; ');

/* ---------- cifras e transposição ---------- */
const SUS = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], BEM = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const TONS = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const semi = n => { const m = String(n || '').trim().match(/^([A-G])([#b]?)/); return m ? ({ C:0, D:2, E:4, F:5, G:7, A:9, B:11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12 : -1; };
const RE_AC = /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|º|°|\+|-|\(|\)|,|[#b]?\d+)*(?:\/(?:[A-G][#b]?|\d+))?$/;
const usaBemol = tom => { const m = String(tom || '').match(/^([A-G][#b]?)(m(?!aj))?/); if (!m) return false; return (m[2] ? ['D','G','C','F','Bb','Eb'] : ['F','Bb','Eb','Ab','Db','Gb']).includes(m[1]); };
const mudaNota = (nota, n, bem) => { const s = semi(nota); return s < 0 ? nota : (bem ? BEM : SUS)[(s + n + 120) % 12]; };
const mudaAcorde = (a, n, bem) => a.replace(/^[A-G][#b]?/, x => mudaNota(x, n, bem)).replace(/\/([A-G][#b]?)$/, (_, x) => '/' + mudaNota(x, n, bem));
const mudaTom = (tom, n) => { const m = String(tom || '').match(/^([A-G][#b]?)(.*)$/); return m ? TONS[(semi(m[1]) + n + 120) % 12] + m[2] : ''; };
const ehRotulo = p => /^\[.*\]$|:$/.test(p) || /^(\||\d+x|x\d+|\(|\)|-|%|\/)$/i.test(p);
function linhaDeAcordes(l){ const ps = l.trim().replace(/\[[^\]]*\]/g, ' ').split(/\s+/).filter(Boolean).filter(p => !ehRotulo(p)).map(p => p.replace(/^[(|]+|[|]+$/g, '')); const ac = ps.filter(p => RE_AC.test(p) || RE_AC.test(p.replace(/\)$/, ''))); return ac.length > 0 && ac.length === ps.length; }
/* devolve HTML da cifra no tom pedido, com os acordes sobre as mesmas sílabas */
function cifraHtml(texto, n, tom){
  const bem = usaBemol(tom);
  return String(texto || '').replace(/\t/g, '    ').split(/\r?\n/).map(l => {
    if (/\[[A-G][^\]\s]*\]/.test(l) && !linhaDeAcordes(l)){ // formato [G]letra
      let ac = '', le = '';
      l.split(/(\[[^\]]+\])/).forEach(p => { const m = p.match(/^\[([^\]]+)\]$/); if (m && RE_AC.test(m[1])){ ac = ac.padEnd(le.length); if (ac.length > le.length) le = le.padEnd(ac.length); ac += mudaAcorde(m[1], n, bem) + ' '; } else le += p; });
      return `<b>${esc(ac)}</b>\n${esc(le)}`;
    }
    if (linhaDeAcordes(l)){
      let out = '';
      for (const m of l.matchAll(/\S+/g)){ const p = m[0], pre = p.match(/^[(|]*/)[0], c = p.slice(pre.length), novo = RE_AC.test(c.replace(/[|]+$/, '')) || RE_AC.test(c.replace(/\)$/, '')) ? pre + mudaAcorde(c, n, bem) : p; out = out.padEnd(Math.max(m.index, out ? out.length + 1 : 0)) + novo; }
      return `<b>${esc(out)}</b>`;
    }
    return /^\s*\[[^\]]+\]\s*$/.test(l) || /^\s*(intro|refr[aã]o|ponte|final|verso|estrofe|solo)\s*:?\s*\d*\s*$/i.test(l) ? `<i>${esc(l)}</i>` : esc(l);
  }).join('\n');
}

/* ---------- modo palco: cifras em tela cheia, na ordem do culto ---------- */
let pal = null;
function abrirPalco(musicas, i, buscaCifra, info = {}){
  let d = document.getElementById('palco');
  if (!d){ d = document.createElement('dialog'); d.id = 'palco'; document.body.appendChild(d); d.addEventListener('close', () => { para(); try { pal.trava?.release(); } catch {} }); }
  pal = { musicas, i, fs: +localStorage.getItem('palco-fs') || 16, n: 0, rol: 0, cache: new Map(), metro: 0 };
  const para = () => { clearInterval(pal.rol); clearInterval(pal.metro); pal.rol = pal.metro = 0; };
  const mostra = async () => {
    para(); const m = pal.musicas[pal.i], inf = info[fold(m.n)] || {}, base = inf.tom || m.tom || '', bpm = +inf.bpm || 0, atual = pal.i;
    pal.n = m.tom && base && semi(m.tom) >= 0 && semi(base) >= 0 ? (semi(m.tom) - semi(base) + 12) % 12 : 0;
    d.innerHTML = `<header><button data-p="-1" aria-label="Música anterior" ${pal.i ? '' : 'disabled'}>‹</button><div><b>${esc(m.n)}</b><small>${pal.musicas.length > 1 ? `${pal.i+1} de ${pal.musicas.length} · ` : ''}${esc(inf.artista || '')}</small></div><button data-p="1" aria-label="Próxima música" ${pal.i < pal.musicas.length-1 ? '' : 'disabled'}>›</button><button data-x aria-label="Fechar">×</button></header>
      <div class="ct2"><div class="gp"><span>Tom</span><button data-t="-1" aria-label="Baixar meio tom">−</button><b id="plT"></b><button data-t="1" aria-label="Subir meio tom">+</button></div>
      <div class="gp"><span>Letra</span><button data-f="-2" aria-label="Diminuir letra">A−</button><button data-f="2" aria-label="Aumentar letra">A+</button></div>
      <button data-r aria-pressed="false">Rolar</button>${bpm ? `<button data-m aria-pressed="false">${bpm} BPM</button><i class="bat" id="plB"></i>` : ''}
      ${http(inf.lvideo) ? `<a class="pl-a" href="${esc(http(inf.lvideo))}" target="_blank" rel="noopener">Vídeo</a>` : ''}${http(inf.lcifra) ? `<a class="pl-a" href="${esc(http(inf.lcifra))}" target="_blank" rel="noopener">Cifra no site</a>` : ''}</div><pre id="plC" tabindex="0">Carregando…</pre>`;
    const pinta = () => { const tom = base ? mudaTom(base, pal.n) : ''; d.querySelector('#plT').textContent = tom || (pal.n ? `+${pal.n}` : '—'); const c = d.querySelector('#plC'); c.style.setProperty('--fs', pal.fs + 'px'); if (pal.txt) c.innerHTML = cifraHtml(pal.txt, pal.n, tom); };
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return; const c = d.querySelector('#plC');
      if ('x' in b.dataset) d.close();
      if (b.dataset.p){ pal.i += +b.dataset.p; mostra(); }
      if (b.dataset.t){ pal.n = (pal.n + +b.dataset.t + 12) % 12; pinta(); }
      if (b.dataset.f){ pal.fs = Math.min(34, Math.max(10, pal.fs + +b.dataset.f)); localStorage.setItem('palco-fs', pal.fs); pinta(); }
      if ('r' in b.dataset){ if (pal.rol){ clearInterval(pal.rol); pal.rol = 0; } else pal.rol = setInterval(() => { c.scrollTop += 1; }, 60); b.setAttribute('aria-pressed', !!pal.rol); }
      if ('m' in b.dataset){ if (pal.metro){ clearInterval(pal.metro); pal.metro = 0; } else { const ac = pal.audio ||= new (window.AudioContext || window.webkitAudioContext)(); const bate = () => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 1000; g.gain.setValueAtTime(.25, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .06); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .07); const p = d.querySelector('#plB'); p?.classList.add('on'); setTimeout(() => p?.classList.remove('on'), 90); }; bate(); pal.metro = setInterval(bate, 60000 / bpm); } b.setAttribute('aria-pressed', !!pal.metro); } };
    pal.txt = ''; pinta();
    let t; try { t = pal.cache.has(m.n) ? pal.cache.get(m.n) : await buscaCifra(m.n); pal.cache.set(m.n, t); } catch (e) { t = null; }
    if (atual !== pal.i) return;
    if (t){ pal.txt = t; pinta(); } else d.querySelector('#plC').textContent = t === null ? 'Não consegui carregar a cifra agora.' : 'Esta música ainda não tem cifra ou letra cadastrada.';
  };
  mostra(); if (!d.open) d.showModal();
  try { navigator.wakeLock?.request('screen').then(w => { pal.trava = w; }).catch(() => {}); } catch {}
}

/* ---------- demonstração ---------- */
const CIFRA_DEMO = '[Intro] G  D/F#  Em7  C9\n\n[Verso]\nG              D/F#\nLetra de exemplo da primeira linha\nEm7            C9\nAqui entra a letra que a igreja cadastrar\n\n[Refrão]\nC        D        G\nCante, igreja, cante outra vez\nAm7      D4  D    G\nEsta é só uma demonstração';
const prox = (dia, k = 0) => { const d = new Date(hoje); d.setDate(d.getDate() + ((dia - d.getDay() + 7) % 7) + 7 * k); return fmt(d); };
const demo = {
  musicas: () => [['Canção de abertura','Ministério Exemplo','G','124','Celebração'],['Hino de gratidão','Ministério Exemplo','D','76','Gratidão'],['Santo lugar','Banda Exemplo','A','68','Adoração'],['Tua graça basta','Banda Exemplo','E','72','Ceia'],['Vem, Espírito','Ministério Exemplo','C','70','Adoração']].map(m => ({ nome: m[0], artista: m[1], tom: m[2], bpm: m[3], tema: m[4], sit: 'Ativa', texto: CIFRA_DEMO, cifra: true, lcifra: '', lvideo: '' })),
  escalas: () => { const me = window.APP.MEIO; return [
    { id: 'Ld1', data: prox(0), hora: '18:30', culto: 'Celebração', equipe: 'Ministro(a): Ana Paula; Back: Carla; Violão: Bruno; Teclado: Elaine; Bateria: Diego', rep: 'Canção de abertura {G}; Santo lugar {B}; Hino de gratidão {D}', edata: '', ehora: '', eloc: '', obs: 'Entrar com o vídeo de abertura.', sit: 'Publicada' },
    { id: 'Ld2', data: prox(me, 1), hora: '20:00', culto: 'Culto de ensino', equipe: 'Ministro(a): Fábio; Violão: Bruno; Back: Ana Paula', rep: 'Vem, Espírito {C}; Tua graça basta {E}', edata: '', ehora: '', eloc: '', obs: '', sit: 'Publicada' }]; },
  respostas: () => [{ escala: 'Ld1', nome: 'Bruno', resp: 'Confirmado', motivo: '' }, { escala: 'Ld1', nome: 'Diego', resp: 'Não posso', motivo: 'Viagem' }],
  indisp: [], equipe: () => [['Ana Paula','Ministro(a), Back'],['Bruno','Violão, Guitarra'],['Carla','Back'],['Diego','Bateria'],['Elaine','Teclado'],['Fábio','Ministro(a), Violão']]
};
const mem = { resp: null, ind: [] };
async function apiDemo(q){
  mem.resp ||= demo.respostas();
  if (q.acao === 'cifra') return { ok: true, texto: CIFRA_DEMO };
  if (q.acao === 'responder'){ mem.resp = mem.resp.filter(r => !(r.escala === q.escala && r.nome === q.nome)); mem.resp.push({ escala: q.escala, nome: q.nome, resp: q.resposta, motivo: q.motivo || '' }); return { ok: true }; }
  if (q.acao === 'indisponivel'){ mem.ind.push({ de: q.de, ate: q.ate || q.de, motivo: q.motivo || '' }); return { ok: true }; }
  if (q.acao === 'disponivel'){ mem.ind = mem.ind.filter(x => !(x.de === q.de && x.ate === q.ate)); return { ok: true }; }
  if (q.acao === 'pedir_oracao') return { ok: true };
  if (/^midia_/.test(q.acao)) return window.MIDIA.demoAcao(q);
  if (q.acao === 'kids_responder') return window.KIDS.demoResp(q);
  const D = k => { const d = new Date(hoje); d.setDate(d.getDate() + k); return d; };
  return { ok: true, ...({
    louvor: () => ({ escalas: demo.escalas(), respostas: mem.resp, musicas: demo.musicas(), indisp: mem.ind, avisos: [{ data: fmt(hoje), texto: 'Ensaio geral no sábado, às 16h, no templo.' }], euEquipe: true }),
    kids: () => window.KIDS.demoServo(),
    midia: () => ({ ...window.MIDIA.demoServo(), indisp: mem.ind }),
    aniversariantes: () => ({ lista: [['Ana Paula',0],['Bruno',3],['Carla',9],['Diego',20],['Elaine',45]].map(([nome, k]) => ({ nome, d: D(k).getDate(), m: D(k).getMonth() + 1 })) }),
    oracao: () => ({ lista: [{ data: fmt(D(-2)), pedido: 'Pela saúde da minha mãe', area: 'Saúde física', nome: 'Carla' }, { data: fmt(D(-4)), pedido: 'Por um emprego novo', area: 'Trabalho', nome: '' }] }),
    agenda: () => ({ lista: [0,1,2,3].flatMap(k => [{ titulo: 'Culto de celebração', data: prox(0, k), hora: '18:30', local: 'Templo' }, { titulo: 'Reunião de líderes', data: prox(6, k), hora: '09:00', local: 'Sala 2' }]) })
  }[q.o_que])() };
}

/* ---------- telas dos servos ---------- */
const S = { d: {}, erro: {}, indo: {}, aba: 'escalas', busca: '', quem: '' };
const CH = 'louvor-cache';
const api = q => { const A = window.APP, x = { ...q, nome: A.eu() }; return A.DEMO ? apiDemo(x) : A.pinApi({ ...x, chave: A.chave() }); };
async function carrega(v, force){
  if (S.indo[v] || (S.d[v] && !force)) return; S.indo[v] = true; S.erro[v] = '';
  const de = window.APP.eu(), o_que = v === 'aniversarios' ? 'aniversariantes' : v;
  try {
    if (!window.APP.DEMO && !window.APP.chave()){ const s = await window.APP.pinApi({ acao: 'status', nome: de }); throw Object.assign(new Error(s.erro || ''), { tipo: s.v >= 2 ? 'pin' : 'script' }); }
    const per = v === 'agenda' ? perAg() : null, r = await api({ acao: 'dados', o_que, ...per?.q });
    if (r.erro) throw Object.assign(new Error(r.erro), { tipo: r.sessao === false ? 'pin' : 'aviso' });
    if (window.APP.eu() !== de) return;
    if (per) Object.assign(r, { k: per.k, em: Date.now() }); if (per && per.k !== perAg().k) return; /* já passou para outro mês */
    S.d[v] = r; if (v === 'louvor' && !window.APP.DEMO) try { localStorage.setItem(CH, JSON.stringify({ de, r })); } catch {}
  } catch (e) {
    if (v === 'louvor' && !e.tipo) try { const c = JSON.parse(localStorage.getItem(CH)); if (c.de === de){ S.d[v] = { ...c.r, velho: true }; } } catch {}
    if (!S.d[v] || (v === 'agenda' && S.d.agenda.k !== perAg().k)) S.erro[v] = e.tipo || 'rede', S.msg = e.message;
  } finally { S.indo[v] = false; window.APP.render(); }
}
const card = (t, p, b = '') => `<div class="card pick"><h2>${t}</h2><p class="note">${p}</p>${b}</div>`;
function tela(v, el){
  if (S.quem !== window.APP.eu()){ S.quem = window.APP.eu(); S.d = {}; S.erro = {}; }
  if (S.erro[v]){ el.innerHTML = { pin: card('Confirme seu PIN', 'Para abrir esta parte, digite seu PIN mais uma vez neste aparelho.', '<button class="btn pri" data-sv-pin>Digitar PIN</button>'), script: card('Falta um passo da liderança', 'O acesso dos servos precisa ser atualizado no Apps Script da igreja.'), aviso: card('Não disponível', esc(S.msg)), rede: card('Sem conexão', 'Não consegui carregar agora.', '<button class="btn pri" data-sv-re>Tentar de novo</button>') }[S.erro[v]]; return; }
  if ((v === 'kids' && !window.KIDS) || (v === 'midia' && !window.MIDIA)){ el.innerHTML = '<div class="card empty">Carregando…</div>'; return; }
  if (v === 'agenda'){ const r = S.d.agenda, ok = r?.k === perAg().k; el.innerHTML = tAgenda(ok ? r : null); if (!ok) carrega(v, true); else if (Date.now() - r.em > 6e4){ r.em = Date.now(); carrega(v, true); } return; }
  if (!S.d[v]){ el.innerHTML = '<div class="card empty">Carregando…</div>'; carrega(v); return; }
  el.innerHTML = { louvor: tLouvor, aniversarios: tAniver, oracao: tOracao, kids: window.KIDS?.tela, midia: window.MIDIA?.tela }[v](S.d[v]);
}
const cabS = (t, p) => `<div class="sv-h"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
const data = (d, on) => `<span class="sv-d${on ? ' on' : ''}"><b>${pad(d.getDate())}</b>${MESES[d.getMonth()].slice(0,3)}</span>`;

function tAniver(r){
  const y = hoje.getFullYear(), l = r.lista.map(p => { const em = a => new Date(a, p.m-1, p.d === 29 && p.m === 2 && a % 4 ? 28 : p.d); let d = em(y); if (d < hoje) d = em(y+1); return { ...p, q: d }; }).sort((a, b) => a.q - b.q || a.nome.localeCompare(b.nome, 'pt'));
  if (!l.length) return cabS('Aniversariantes') + '<div class="card empty">Nenhuma data cadastrada ainda.</div>';
  const g = new Map(); for (const p of l){ const k = `${MESES[p.q.getMonth()]} ${p.q.getFullYear()}`; g.set(k, [...(g.get(k) || []), p]); }
  return cabS('Aniversariantes', 'A partir de hoje, na ordem do calendário') + [...g].map(([k, ps]) => `<section class="card sv-s"><h2>${k}</h2>${ps.map(p => `<div class="sv-l">${data(p.q, +p.q === +hoje)}<div><b>${esc(p.nome)}</b><small>${+p.q === +hoje ? 'Hoje! 🎉' : DIAS[p.q.getDay()]}</small></div></div>`).join('')}</section>`).join('');
}
function tOracao(r){
  return cabS('Pedidos de oração', 'Ore por estas causas durante a semana') + `<section class="card sv-s"><h2>Pedir oração</h2><form id="svOra" class="sv-f"><textarea name="pedido" maxlength="800" required aria-label="Seu pedido" placeholder="Escreva seu pedido"></textarea><p class="note">Vai para a liderança. Só aparece para os outros se ela liberar.</p><button class="btn pri">Enviar pedido</button></form></section>` +
    (r.lista.length ? `<section class="card sv-s">${r.lista.slice().reverse().map(p => `<div class="sv-l"><div><b>${esc(p.pedido)}</b><small>${[p.nome, p.area, p.data].filter(Boolean).map(esc).join(' · ')}</small></div></div>`).join('')}</section>` : '<div class="card empty">Nenhum pedido liberado no momento.</div>');
}
/* agenda do servo: o mesmo mês em quadradinhos que a liderança vê. Lê também os quatro meses seguintes, para a lista "Em seguida" */
const AG = { y: 0, m: 0 };
function perAg(){
  if (!AG.y){ AG.y = hoje.getFullYear(); AG.m = hoje.getMonth(); }
  const ini = new Date(AG.y, AG.m, 1); ini.setDate(1 - ini.getDay()); const fim = new Date(ini); fim.setDate(fim.getDate() + 160);
  return { k: `${AG.y}-${AG.m}`, ini, q: { de: fmt(ini), ate: fmt(fim) } };
}
function tAgenda(r){
  const A = window.APP, { y, m } = AG, { ini } = perAg(), a = new Date(y, m, 1), b = new Date(y, m + 1, 1), g = A.agendaGoogle(), nv = e => e.tipo === 'niver';
  const topo = `<div class="gh">${cabS('Agenda')}<div class="mnv"><button data-sv-ag="-1" aria-label="Mês anterior">‹</button><b>${MESES[m]} ${y}</b><button data-sv-ag="1" aria-label="Próximo mês">›</button></div>${g ? `<a class="btn gag" href="${esc(g)}" target="_blank" rel="noopener">${A.IC.ext}Google Agenda</a>` : ''}</div>`;
  if (!r) return topo + '<div class="card empty">Carregando…</div>';
  const l = r.lista.map(e => { const d = dt(e.data); return d && { ...e, d, f: dt(e.ate) || d }; }).filter(Boolean).sort((p, q) => p.d - q.d || String(p.hora).localeCompare(String(q.hora)));
  let cel = DIAS.map(d => `<div class="dh">${d.slice(0, 3)}</div>`).join('');
  for (let k = 0; k < 42; k++){ const d = new Date(ini); d.setDate(d.getDate() + k); if (k >= 35 && d.getMonth() !== m) break;
    cel += `<div class="dc${d.getMonth() !== m ? ' fora' : ''}${+d === +hoje ? ' hj' : ''}"><span class="dn2">${d.getDate()}</span>${l.filter(e => e.d <= d && e.f >= d).sort((p, q) => nv(p) - nv(q)).map(e => nv(e) ? `<span class="ev niv" title="${esc(e.titulo)}">${A.IC.bolo}${esc(e.titulo.replace(/^Aniversário de /, ''))}</span>` : `<span class="ev${e.hora ? '' : ' dia'}" title="${esc(e.titulo)}">${e.hora ? esc(e.hora) + ' ' : ''}${esc(e.titulo)}</span>`).join('')}</div>`; }
  const linha = e => `<div class="sv-l">${data(e.d, +e.d === +hoje)}<div><b>${esc(e.titulo)}</b><small>${DIAS[e.d.getDay()]}${nv(e) ? '' : ` · ${e.hora || 'Dia todo'}`}${+e.f > +e.d ? ` · até ${fmt(e.f).slice(0, 5)}` : ''}${e.local ? ' · ' + esc(e.local) : ''}</small></div></div>`;
  const mes = l.filter(e => !nv(e) && e.d < b && (e.f >= a || e.f >= hoje)), ani = l.filter(e => nv(e) && e.d < b && e.d >= a), dep = l.filter(e => e.d >= b && e.d >= hoje && !nv(e)).slice(0, 5);
  return topo + `<section class="gcard" style="padding:10px"><div class="cal">${cel}</div>${l.some(nv) ? '<p class="nvg"><span>Evento</span><span class="nv">Aniversário</span></p>' : ''}</section><div class="agl"><section class="card sv-s"><h2>${A.IC.agenda}Eventos de ${MESES[m].toLowerCase()}</h2>${mes.map(linha).join('') || '<p class="note">Nenhum evento neste mês.</p>'}</section>`
    + (ani.length ? `<section class="card sv-s nvc"><h2>${A.IC.bolo}Aniversários de ${MESES[m].toLowerCase()}</h2>${ani.map(e => `<div class="sv-l">${data(e.d, +e.d === +hoje)}<div><b>${esc(e.titulo.replace(/^Aniversário de /, ''))}</b><small>${+e.d === +hoje ? 'Hoje! 🎉' : DIAS[e.d.getDay()]}</small></div></div>`).join('')}</section>` : '') + '</div>' + (dep.length ? `<section class="card sv-s"><h2>Em seguida</h2>${dep.map(linha).join('')}</section>` : '');
}
addEventListener('visibilitychange', () => { if (!document.hidden && document.body.dataset.tela === 'agenda' && document.getElementById('v-servo')?.offsetParent) window.APP.render(); });
const infoMus = ms => Object.fromEntries(ms.map(m => [fold(m.nome), m]));
function tLouvor(r){
  const eu = fold(window.APP.eu()), fut = r.escalas.filter(e => dt(e.data) >= hoje).sort((a, b) => dt(a.data) - dt(b.data)), minhas = fut.filter(e => lerEquipe(e.equipe).some(p => fold(p.n) === eu));
  const abas = [['escalas', 'Minhas escalas'], ['todas', 'Todas'], ['rep', 'Repertório'], ['ind', 'Não posso servir']];
  const cE = e => { const eq = lerEquipe(e.equipe), rep = lerRep(e.rep), d = dt(e.data), rs = n => r.respostas.find(x => x.escala === e.id && fold(x.nome) === fold(n)), meu = rs(eu), sou = eq.some(p => fold(p.n) === eu);
    return `<article class="card sv-s"><div class="sv-l">${data(d, sou)}<div><b class="tt">${esc(e.culto || 'Culto')}</b><small>${DIAS[d.getDay()]}${e.hora ? ' · ' + esc(e.hora) : ''}${e.edata ? ` · Ensaio ${esc(e.edata.slice(0,5))}${e.ehora ? ' às ' + esc(e.ehora) : ''}${e.eloc ? ', ' + esc(e.eloc) : ''}` : ''}</small></div></div>
      ${sou ? `<div class="sv-c ${meu ? (meu.resp === 'Confirmado' ? 'ok' : 'no') : ''}"><span>${meu ? (meu.resp === 'Confirmado' ? '✓ Presença confirmada' : '✕ Você avisou que não pode') : 'Você está nesta escala. Pode servir?'}</span><div class="row">${meu?.resp !== 'Confirmado' ? `<button class="btn pri" data-sv-ok="${esc(e.id)}">Confirmar</button>` : ''}${meu?.resp !== 'Não posso' ? `<button class="btn" data-sv-no="${esc(e.id)}">Não posso</button>` : ''}</div></div>` : ''}
      <div class="sv-2"><div class="eq"><h3>Equipe</h3>${eq.map(p => { const x = rs(p.n); return `<p><span>${esc(p.f)}</span> <b>${fold(p.n) === eu ? `<mark>${esc(p.n)}</mark>` : esc(p.n)}</b> ${x ? (x.resp === 'Confirmado' ? '<em class="ok">confirmado</em>' : '<em class="no">não pode</em>') : ''}</p>`; }).join('')}</div>
      <div><h3>Repertório</h3>${rep.length ? rep.map((m, i) => `<p><button class="lk" data-sv-pal="${esc(e.id)}" data-i="${i}">${i+1}. ${esc(m.n)}</button>${m.tom ? `<em>${esc(m.tom)}</em>` : ''}</p>`).join('') + `<button class="btn" data-sv-pal="${esc(e.id)}" data-i="0">Abrir cifras do culto</button>` : '<p class="note">A definir</p>'}</div></div>${e.obs ? `<p class="ro">${esc(e.obs)}</p>` : ''}</article>`; };
  let c = '';
  if (S.aba === 'escalas') c = minhas.length ? minhas.map(cE).join('') : '<div class="card empty">Você não está em nenhuma escala de louvor publicada.</div>';
  if (S.aba === 'todas') c = fut.length ? fut.map(cE).join('') : '<div class="card empty">Nenhuma escala de louvor publicada ainda.</div>';
  if (S.aba === 'rep') c = `<input class="find" id="svBusca" type="search" placeholder="Buscar música, artista ou tema" aria-label="Buscar música" value="${esc(S.busca)}"><section class="card sv-s" id="svRep">${lRep(r)}</section>`;
  if (S.aba === 'ind') c = `<section class="card sv-s"><h2>Avisar que não posso</h2><form id="svInd" class="sv-f"><div class="sv-2"><label>De<input type="date" name="de" required></label><label>Até (opcional)<input type="date" name="ate"></label></div><label>Motivo (opcional, só a liderança vê)<input name="motivo" maxlength="200"></label><button class="btn pri">Salvar</button></form></section>
    <section class="card sv-s"><h2>Datas já avisadas</h2>${r.indisp.length ? r.indisp.map(x => `<div class="sv-l"><div><b>${esc(x.de)}${x.ate && x.ate !== x.de ? ' a ' + esc(x.ate) : ''}</b><small>${esc(x.motivo || '')}</small></div><button class="btn" data-sv-lib="${esc(x.de)}" data-ate="${esc(x.ate)}">Remover</button></div>`).join('') : '<p class="note">Nenhuma.</p>'}</section>`;
  return cabS('Louvor', r.velho ? 'Sem conexão: mostrando a última versão salva neste aparelho' : '') + r.avisos.map(a => `<div class="card sv-av"><b>Aviso</b> ${esc(a.texto)}</div>`).join('') + `<div class="row chips">${abas.map(([k, t]) => `<button class="chip" data-sv-aba="${k}" aria-pressed="${S.aba === k}">${t}${k === 'escalas' && minhas.length ? ` (${minhas.length})` : ''}</button>`).join('')}</div>${c}`;
}
function lRep(r){ const q = fold(S.busca), l = r.musicas.filter(m => !q || fold([m.nome, m.artista, m.tema].join(' ')).includes(q)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  return l.length ? l.map(m => `<div class="sv-l"><div><b>${esc(m.nome)}</b><small>${[m.artista, m.tema, m.bpm && m.bpm + ' BPM'].filter(Boolean).map(esc).join(' · ')}</small></div>${m.tom ? `<em>${esc(m.tom)}</em>` : ''}<button class="btn" data-sv-mus="${esc(m.nome)}">${m.cifra ? 'Cifra' : 'Abrir'}</button></div>`).join('') : '<p class="note">Nenhuma música encontrada.</p>'; }
const cifraDe = async n => { const k = 'cifra:' + fold(n); try { const r = await api({ acao: 'cifra', musica: n }); if (r.erro){ if (r.sessao === false) throw new Error(); return ''; } if (!window.APP.DEMO) try { localStorage.setItem(k, r.texto); } catch {} return r.texto; } catch (e) { const c = localStorage.getItem(k); if (c) return c; throw e; } };


const envia = async (b, q, ok, v) => { if (b) b.disabled = true; try { const r = await api(q); if (r.erro) throw new Error(r.erro); window.APP.toast(ok); await carrega(v, true); } catch (e) { window.APP.toast('Não deu certo: ' + (e.message || 'sem conexão')); if (b) b.disabled = false; } };
document.addEventListener('click', e => {
  const g = k => e.target.closest(`#v-servo [data-sv-${k}]`); let b;
  if (g('pin')) return window.APP.pedirPin();
  if (g('re')){ S.erro = {}; return window.APP.render(); }
  if (b = g('ag')){ perAg(); const d = new Date(AG.y, AG.m + +b.dataset.svAg, 1); AG.y = d.getFullYear(); AG.m = d.getMonth(); S.erro.agenda = ''; return window.APP.render(); }
  if (b = g('aba')){ S.aba = b.dataset.svAba; return window.APP.render(); }
  if (b = g('ok')) return envia(b, { acao: 'responder', escala: b.dataset.svOk, resposta: 'Confirmado' }, 'Presença confirmada.', 'louvor');
  if (b = g('no')){ if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Toque de novo para avisar'; return; } return envia(b, { acao: 'responder', escala: b.dataset.svNo, resposta: 'Não posso' }, 'A liderança vai ver que você não pode.', 'louvor'); }
  if (b = g('lib')) return envia(b, { acao: 'disponivel', de: b.dataset.svLib, ate: b.dataset.ate }, 'Data removida.', 'louvor');
  const r = S.d.louvor;
  if (b = g('pal')){ const es = r.escalas.find(x => x.id === b.dataset.svPal); return abrirPalco(lerRep(es.rep), +b.dataset.i, cifraDe, infoMus(r.musicas)); }
  if (b = g('mus')){ const m = r.musicas.find(x => x.nome === b.dataset.svMus); return abrirPalco([{ n: m.nome, tom: m.tom }], 0, cifraDe, infoMus(r.musicas)); }
});
document.addEventListener('input', e => { if (e.target.id === 'svBusca'){ S.busca = e.target.value; document.getElementById('svRep').innerHTML = lRep(S.d.louvor); } });
document.addEventListener('submit', e => {
  const f = e.target, v = Object.fromEntries(new FormData(f)), b = f.querySelector('button');
  if (f.id === 'svInd'){ e.preventDefault(); envia(b, { acao: 'indisponivel', de: isoBr(v.de), ate: isoBr(v.ate) || isoBr(v.de), motivo: v.motivo }, 'Data avisada.', 'louvor'); }
  if (f.id === 'svOra'){ e.preventDefault(); envia(b, { acao: 'pedir_oracao', pedido: v.pedido }, 'Pedido enviado para a liderança.', 'oracao'); }
});
const limpa = () => { window.KIDS?.limpa(); window.MIDIA?.limpa(); S.d = {}; S.erro = {}; try { Object.keys(localStorage).filter(k => k === CH || k.startsWith('cifra:')).forEach(k => localStorage.removeItem(k)); } catch {} };
window.SERVO = { tela, limpa, envia, api, dados: v => S.d[v], esqueceErros: () => { S.erro = {}; } };
window.LOUVOR = { lerEquipe, gravaEquipe, lerRep, gravaRep, abrirPalco, cifraHtml, mudaTom, semi, TONS, demo, CIFRA_DEMO, http, limpo };
})();
