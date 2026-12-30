/* =========================================================
   MINISTÉRIO INFANTIL: escala, lições com plano de aula,
   crianças, turmas e presença.
   Este arquivo é IGUAL em todas as igrejas. O nome do menu vem
   de KIDS_NOME no config.js.
   Os servos veem só a escala e as lições publicadas. Nome, idade,
   saúde e responsáveis das crianças ficam na planilha privada e
   só aparecem na área do administrador.
   ========================================================= */
(() => {
const C = window.IGREJA || {}, NOME = String(C.KIDS_NOME || '').trim() || 'Ministério infantil';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const pad = n => String(n).padStart(2,'0');
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const hoje = (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })();
const dt = t => { const m = String(t || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2]-1, +m[1]) : null; };
const fmt = d => `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
const soma = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const LV = window.LOUVOR, http = LV.http;

/* ---------- plano de aula: texto que qualquer pessoa lê na planilha ----------
   ## 10 | Acolhida
   Receba cada criança pelo nome. */
const lerPlano = t => { const o = []; for (const l of String(t || '').split(/\r?\n/)){ const m = l.match(/^##\s*(\d*)\s*\|\s*(.*)$/); if (m) o.push({ min: m[1], tit: m[2].trim(), txt: '' }); else if (o.length) o.at(-1).txt += (o.at(-1).txt ? '\n' : '') + l; else if (l.trim()) o.push({ min: '', tit: '', txt: l }); } return o.map(p => ({ ...p, txt: p.txt.trim() })); };
const gravaPlano = l => l.filter(p => p.tit.trim() || p.txt.trim()).map(p => `## ${String(p.min || '').replace(/\D/g, '')} | ${p.tit.replace(/\s+/g, ' ').trim()}${p.txt.trim() ? '\n' + p.txt.trim().replace(/^##/gm, '#') : ''}`).join('\n');
const tempo = l => lerPlano(l.plano).reduce((s, p) => s + (+p.min || 0), 0);
const PLANO_BASE = [['10', 'Chegada e acolhida', 'Receba cada criança pelo nome e tenha uma brincadeira pronta para quem chega cedo.'], ['10', 'Louvor', 'Duas músicas com gestos.'], ['15', 'História bíblica', ''], ['5', 'Versículo para guardar', ''], ['15', 'Atividade', ''], ['5', 'Oração e recado para casa', '']].map(([min, tit, txt]) => ({ min, tit, txt }));

const paras = t => esc(t).replace(/\n/g, '<br>');
function licaoHtml(l){
  const pl = lerPlano(l.plano), t = tempo(l), bl = (h, x) => x ? `<section><h3>${h}</h3><p>${paras(x)}</p></section>` : '', lk = http(l.link);
  return `<div class="kd-lic"><p class="note">${[l.data && dt(l.data) ? `${DIAS[dt(l.data).getDay()]}, ${esc(l.data)}` : '', esc(l.turma || 'Todas as turmas'), l.serie && `Série: ${esc(l.serie)}`].filter(Boolean).join(' · ')}</p>
    ${l.texto ? `<p class="kd-tx"><b>${esc(l.texto)}</b></p>` : ''}${l.versiculo ? `<blockquote>${paras(l.versiculo)}</blockquote>` : ''}
    ${bl('O que a criança vai aprender', l.objetivo)}
    ${pl.length ? `<section><h3>Plano de aula${t ? ` · ${t} minutos` : ''}</h3><ol class="kd-pl">${pl.map(p => `<li><span>${p.min ? `${esc(p.min)}<small>min</small>` : '•'}</span><div>${p.tit ? `<b>${esc(p.tit)}</b>` : ''}${p.txt ? `<p>${paras(p.txt)}</p>` : ''}</div></li>`).join('')}</ol></section>` : ''}
    ${l.materiais ? `<section><h3>Materiais</h3><ul class="kd-ma">${String(l.materiais).split(/[\n;]/).map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${bl('Para fazer em casa', l.casa)}
    <div class="row">${lk ? `<a class="btn" href="${esc(lk)}" target="_blank" rel="noopener">Abrir material</a>` : ''}<button class="btn" data-kd-imp>Imprimir</button></div></div>`;
}
let aberta = null;
function abrirLicao(l){ aberta = l; window.APP.folha(esc(l.titulo || 'Lição'), licaoHtml(l)); document.getElementById('folha').scrollTop = 0; }
function imprimir(l){
  const w = open('', '_blank'); if (!w){ window.APP.toast('O navegador bloqueou a janela de impressão.'); return; }
  w.document.write(`<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>${esc(l.titulo)}</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 20px;color:#121a33}h1{margin:0}h3{margin:20px 0 6px}p{margin:4px 0}blockquote{margin:12px 0;padding:10px 16px;border-left:4px solid #888}ol{list-style:none;padding:0}li{margin:8px 0;break-inside:avoid}ol li{display:flex;gap:14px}ol span{width:56px;flex:none;font-weight:700}small{font-weight:400;margin-left:3px}.row{display:none}</style><h1>${esc(l.titulo)}</h1>${licaoHtml(l)}</html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 200);
}
document.addEventListener('click', e => { if (e.target.closest('#folhaC [data-kd-imp]') && aberta) imprimir(aberta); });

/* ---------- demonstração (tudo fictício) ---------- */
const prox = (dia, k = 0) => fmt(soma(hoje, ((dia - hoje.getDay() + 7) % 7) + 7 * k));
const demoLicoes = () => [
  { id: 'Kl1', data: prox(0), titulo: 'Davi e o gigante', turma: '', serie: 'Heróis da fé', texto: '1 Samuel 17', versiculo: 'O Senhor é a minha luz e a minha salvação; a quem temerei? (Salmos 27:1)', objetivo: 'Deus é maior do que qualquer medo.', plano: gravaPlano(PLANO_BASE.map((p, i) => i === 2 ? { ...p, txt: 'Conte a história com dois bonecos de tamanhos bem diferentes. Pare antes da pedra e pergunte: o que vocês fariam?' } : i === 4 ? { ...p, txt: 'Cada criança escreve um medo numa bola de papel e acerta o gigante desenhado na parede.' } : p)), materiais: 'Papel pardo\nCanetinhas\nPapel usado para as bolinhas', casa: 'Pergunte ao seu filho de que ele tem medo e ore com ele antes de dormir.', link: '', sit: 'Publicada' },
  { id: 'Kl2', data: prox(0, 1), titulo: 'Ester, a rainha corajosa', turma: '', serie: 'Heróis da fé', texto: 'Ester 4', versiculo: 'Seja forte e corajoso. (Josué 1:9)', objetivo: 'Deus nos coloca no lugar certo para ajudar outras pessoas.', plano: gravaPlano(PLANO_BASE), materiais: 'Cartolina\nGlitter\nTesoura sem ponta', casa: '', link: '', sit: 'Publicada' }];
const demoEscalas = () => [
  { id: 'Ke1', data: prox(0), hora: '18:30', culto: 'Celebração', equipe: 'Professora: Ana Paula; Auxiliar: Diego', obs: 'Chegar 20 minutos antes para arrumar a sala.', sit: 'Publicada' },
  { id: 'Ke2', data: prox(0, 1), hora: '18:30', culto: 'Celebração', equipe: 'Professora: Carla; Auxiliar: Ana Paula', obs: '', sit: 'Publicada' }];
const memR = [{ escala: 'Ke1', nome: 'Diego', resp: 'Confirmado', motivo: '' }];

/* ---------- tela dos servos: escala e lições ---------- */
const S = { aba: '' };
const data = (d, on) => `<span class="sv-d${on ? ' on' : ''}"><b>${pad(d.getDate())}</b>${MESES[d.getMonth()].slice(0,3)}</span>`;
const licaoDoDia = (ls, d) => ls.filter(l => l.data === d);
function telaServo(r){
  const eu = fold(window.APP.eu()), fut = r.escalas.filter(e => dt(e.data) >= hoje).sort((a, b) => dt(a.data) - dt(b.data)), minhas = fut.filter(e => LV.lerEquipe(e.equipe).some(p => fold(p.n) === eu));
  if (!S.aba) S.aba = minhas.length ? 'minhas' : fut.length ? 'todas' : 'licoes';
  const cE = e => { const eq = LV.lerEquipe(e.equipe), d = dt(e.data), rs = n => r.respostas.find(x => x.escala === e.id && fold(x.nome) === fold(n)), meu = rs(eu), sou = eq.some(p => fold(p.n) === eu), ls = licaoDoDia(r.licoes, e.data);
    return `<article class="card sv-s"><div class="sv-l">${data(d, sou)}<div><b class="tt">${esc(e.culto || 'Culto')}</b><small>${DIAS[d.getDay()]}${e.hora ? ' · ' + esc(e.hora) : ''}</small></div></div>
      ${sou ? `<div class="sv-c ${meu ? (meu.resp === 'Confirmado' ? 'ok' : 'no') : ''}"><span>${meu ? (meu.resp === 'Confirmado' ? '✓ Presença confirmada' : '✕ Você avisou que não pode') : 'Você está nesta escala. Pode servir?'}</span><div class="row">${meu?.resp !== 'Confirmado' ? `<button class="btn pri" data-ks-ok="${esc(e.id)}">Confirmar</button>` : ''}${meu?.resp !== 'Não posso' ? `<button class="btn" data-ks-no="${esc(e.id)}">Não posso</button>` : ''}</div></div>` : ''}
      <div class="sv-2"><div class="eq"><h3>Equipe</h3>${eq.map(p => { const x = rs(p.n); return `<p><span>${esc(p.f)}</span> <b>${fold(p.n) === eu ? `<mark>${esc(p.n)}</mark>` : esc(p.n)}</b> ${x ? (x.resp === 'Confirmado' ? '<em class="ok">confirmado</em>' : '<em class="no">não pode</em>') : ''}</p>`; }).join('')}</div>
      <div><h3>Lição</h3>${ls.length ? ls.map(l => `<p><button class="lk" data-ks-lic="${esc(l.id)}">${esc(l.titulo)}</button></p>`).join('') : '<p class="note">A definir</p>'}</div></div>${e.obs ? `<p class="ro">${esc(e.obs)}</p>` : ''}</article>`; };
  const li = l => { const d = dt(l.data); return `<div class="sv-l">${d ? data(d, +d === +hoje) : ''}<div><b>${esc(l.titulo)}</b><small>${[l.texto, l.turma || 'Todas as turmas'].filter(Boolean).map(esc).join(' · ')}</small></div><button class="btn" data-ks-lic="${esc(l.id)}">Abrir</button></div>`; };
  const ls = r.licoes.slice().sort((a, b) => (dt(a.data) || 0) - (dt(b.data) || 0)), vem = ls.filter(l => dt(l.data) >= hoje), semD = ls.filter(l => !dt(l.data)), foi = ls.filter(l => dt(l.data) && dt(l.data) < hoje).reverse();
  const bloco = (t, l) => l.length ? `<section class="card sv-s"><h2>${t}</h2>${l.map(li).join('')}</section>` : '';
  const abas = [['minhas', 'Minhas escalas'], ['todas', 'Todas'], ['licoes', 'Lições']], vazio = t => `<div class="card empty">${t}</div>`;
  const c = S.aba === 'licoes' ? bloco('Próximas lições', vem) + bloco('Outras lições', semD) + bloco('Já dadas', foi) || vazio('Nenhuma lição publicada ainda.')
    : S.aba === 'minhas' ? minhas.map(cE).join('') || vazio(`Você não está em nenhuma escala publicada de ${esc(NOME)}.`) : fut.map(cE).join('') || vazio('Nenhuma escala publicada ainda.');
  return `<div class="sv-h"><h1>${esc(NOME)}</h1><p>Escala, lições e planos de aula</p></div><div class="row chips">${abas.map(([k, t]) => `<button class="chip" data-ks-aba="${k}" aria-pressed="${S.aba === k}">${t}${k === 'minhas' && minhas.length ? ` (${minhas.length})` : ''}</button>`).join('')}</div>${c}`;
}
document.addEventListener('click', e => {
  const g = k => e.target.closest(`#v-servo [data-ks-${k}]`), envia = (b, q, ok) => window.SERVO.envia(b, { acao: 'kids_responder', ...q }, ok, 'kids'); let b;
  if (b = g('aba')){ S.aba = b.dataset.ksAba; window.APP.render(); }
  else if (b = g('lic')){ const l = window.SERVO.dados('kids')?.licoes.find(x => x.id === b.dataset.ksLic); if (l) abrirLicao(l); }
  else if (b = g('ok')) envia(b, { escala: b.dataset.ksOk, resposta: 'Confirmado' }, 'Presença confirmada.');
  else if (b = g('no')){ if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Toque de novo para avisar'; return; } envia(b, { escala: b.dataset.ksNo, resposta: 'Não posso' }, 'A liderança vai ver que você não pode.'); }
});
window.KIDS = { NOME, tela: telaServo, limpa: () => { S.aba = ''; },
  demoServo: () => ({ escalas: demoEscalas(), licoes: demoLicoes(), respostas: memR }),
  demoResp: q => { const i = memR.findIndex(r => r.escala === q.escala && r.nome === q.nome); if (i >= 0) memR.splice(i, 1); memR.push({ escala: q.escala, nome: q.nome, resp: q.resposta, motivo: '' }); return { ok: true }; } };

/* =========================== ADMINISTRADOR =========================== */
const T = (titulo, cols) => ({ titulo, cols: cols.map(([k, l]) => [k, l, [fold(l)]]) });
const ABAS = {
  kesc: T('Kids - Escalas', [['id','ID'],['data','Data'],['hora','Horário'],['culto','Culto'],['equipe','Equipe'],['obs','Observações'],['sit','Situação']]),
  kres: T('Kids - Respostas', [['escala','Escala'],['nome','Nome'],['resp','Resposta'],['motivo','Motivo'],['em','Respondido em']]),
  klic: T('Kids - Lições', [['id','ID'],['data','Data'],['titulo','Título'],['turma','Turma'],['serie','Série'],['texto','Texto bíblico'],['versiculo','Versículo'],['objetivo','Objetivo'],['plano','Plano de aula'],['materiais','Materiais'],['casa','Para casa'],['link','Link'],['sit','Situação']]),
  kcri: T('Kids - Crianças', [['id','ID'],['nome','Nome'],['nasc','Nascimento'],['turma','Turma fixa'],['resp','Responsáveis'],['whats','WhatsApp'],['busca','Quem pode buscar'],['cuid','Alergias e cuidados'],['dados','Autorização dos dados'],['img','Autorização de imagem'],['sit','Situação'],['desde','Desde'],['obs','Observações']]),
  ktur: T('Kids - Turmas', [['nome','Nome'],['de','Idade de'],['ate','Idade até'],['sala','Sala'],['prop','Crianças por adulto']]),
  kpre: T('Kids - Presenças', [['data','Data'],['culto','Culto'],['cid','ID da criança'],['nome','Nome'],['turma','Turma'],['ent','Entrada'],['sai','Saída'],['quem','Quem buscou'],['cod','Código'],['sit','Situação']]),
  kequ: T('Kids - Equipe', [['nome','Nome'],['func','Funções'],['trein','Treinamento'],['cert','Antecedentes conferidos em'],['obs','Observações']]),
  koco: T('Kids - Ocorrências', [['data','Data'],['cid','ID da criança'],['nome','Nome'],['oque','O que aconteceu'],['feito','O que foi feito'],['pais','Responsável avisado']])
};
const ICONE = window.APP?.IC?.kids || '';
(window.ATRIO_MODULOS ||= []).push({ id: 'start_kids', abas: ABAS, nav: [['g-kids', NOME, ICONE, 'Ministérios']],
  demo(ST){
    const linhas = (k, l) => ST[ABAS[k].titulo].push(...l.map(o => ABAS[k].cols.map(([c]) => o[c] ?? '')));
    const nasc = (a, k) => fmt(new Date(hoje.getFullYear() - a, hoje.getMonth(), hoje.getDate() + k)), F = '(11) 90000-000';
    const cr = [['Alice Martins', 1, -40, 'Renata Martins', '1', 'Renata, Lucas', 'Alergia a leite'], ['Benjamin Lima', 4, -90, 'Bruno Lima', '2', 'Bruno, Vó Célia', ''], ['Clara Lima', 7, 6, 'Bruno Lima', '2', 'Bruno, Vó Célia', ''], ['Davi Souza', 5, -200, 'Ana Paula Souza', '3', 'Ana Paula', 'Usa bombinha para asma'], ['Esther Nunes', 9, -30, 'Fábio Nunes', '4', 'Fábio', ''], ['Heitor Dias', 10, -120, 'Roberto Dias', '5', '', ''], ['Laura Gomes', 3, 2, 'Patrícia Gomes', '6', 'Patrícia', '']]
      .map(([nome, a, k, resp, f, busca, cuid], i) => ({ id: 'Kc' + i, nome, nasc: nasc(a, k), resp, whats: F + f, busca, cuid, dados: i === 5 ? 'Pendente' : 'Sim', img: i % 3 ? 'Sim' : 'Não', sit: i === 6 ? 'Visitante' : 'Ativa', desde: '01/02/' + hoje.getFullYear() }));
    linhas('kcri', cr); linhas('kesc', demoEscalas()); linhas('klic', demoLicoes()); linhas('kres', memR);
    linhas('kequ', [['Ana Paula', 'Professora, Auxiliar', 'Sim', fmt(soma(hoje, -60))], ['Carla', 'Professora', 'Sim', fmt(soma(hoje, -400))], ['Diego', 'Auxiliar', 'Não', '']].map(([nome, func, trein, cert]) => ({ nome, func, trein, cert })));
    for (let k = 1; k < 70; k++){ const d = soma(hoje, -k); if (d.getDay() === 0) linhas('kpre', cr.filter((c, i) => (i === 4 ? k > 24 : (i * 5 + k) % 4)).map((c, i) => ({ data: fmt(d), culto: 'Celebração', cid: c.id, nome: c.nome, turma: '', ent: '18:25', sai: '20:10', quem: c.resp, cod: String(210 + i * 37) }))); }
  },
  iniciar: G => admin(G) });

const TURMAS = [['Berçário', 0, 2, 4], ['Maternal', 3, 5, 8], ['Primários', 6, 8, 10], ['Juniores', 9, 11, 12]].map(([nome, de, ate, prop]) => ({ nome, de, ate, sala: '', prop }));
function admin(G){
  const { APP, IC, $, db, st, app, cab, lnk, avisoAbas, formulario, salvar, apagarReg, acharA, toDate, fmtD, isoD, toNum, fone, zap, primeiro, lista, toast, api, carregar, incluirMuitos, mesPub, nomesArea, DEMO } = G;
  const kd = st.kd = { aba: 'esc', y: 0, m: 0, q: '', dia: null };
  const L = k => db.abas[k] || [], igreja = C.NOME || 'igreja', chv = r => `${esc(r._aba)}:${r._linha}`, minha = a => /kids|infantil/.test(fold(a)) || fold(a).includes(fold(NOME));
  const novoId = p => p + Date.now().toString(36) + 'x' + Math.random().toString(36).slice(2, 5);
  const agora = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const CULTOS = C.DIAS_DE_CULTO || [0, 3];

  /* ---------- crianças e turmas ---------- */
  const turmas = () => { const l = L('ktur').filter(t => t.nome).map(t => ({ nome: String(t.nome), de: toNum(t.de), ate: t.ate === '' ? 99 : toNum(t.ate), sala: t.sala, prop: toNum(t.prop) || 0, r: t })); return (l.length ? l : TURMAS).slice().sort((a, b) => a.de - b.de); };
  const anos = d => { let a = hoje.getFullYear() - d.getFullYear(); if (hoje.getMonth() < d.getMonth() || (hoje.getMonth() === d.getMonth() && hoje.getDate() < d.getDate())) a--; return a; };
  const idade = r => { const d = toDate(r.nasc); if (!d) return ''; const a = anos(d); if (a >= 2) return `${a} anos`; const m = (hoje.getFullYear() - d.getFullYear()) * 12 + hoje.getMonth() - d.getMonth() - (hoje.getDate() < d.getDate() ? 1 : 0); if (m < 1) return 'recém-nascido'; return a ? `1 ano${m > 12 ? ` e ${m - 12} ${m > 13 ? 'meses' : 'mês'}` : ''}` : `${m} ${m > 1 ? 'meses' : 'mês'}`; };
  const turmaDe = r => { const ts = turmas(), f = r.turma && ts.find(t => fold(t.nome) === fold(r.turma)); if (f) return f; const d = toDate(r.nasc); return d && ts.find(t => anos(d) >= t.de && anos(d) <= t.ate) || null; };
  const sitC = r => ['Visitante', 'Inativa'].find(s => fold(s) === fold(r.sit)) || 'Ativa';
  const criancas = () => L('kcri').filter(r => r.nome && sitC(r) !== 'Inativa').sort((a, b) => String(a.nome).localeCompare(b.nome, 'pt'));
  const porTurma = l => { const m = new Map(turmas().map(t => [t.nome, []])); for (const r of l){ const n = turmaDe(r)?.nome || 'Sem turma'; m.set(n, [...(m.get(n) || []), r]); } return [...m].filter(x => x[1].length); };
  const autorizou = r => fold(r.dados) === 'sim';

  /* ---------- presença: a tela muda na hora e a planilha é gravada em seguida, em lotes ---------- */
  const pend = new Map(); let relogio = 0, indo = false;
  const kp = (d, id) => d + '|' + id, valida = p => fold(p.sit) !== 'desfeita', dataP = p => fmtD(toDate(p.data));
  const linhaP = (d, id) => L('kpre').find(p => String(p.cid) === String(id) && dataP(p) === d);
  const presenca = (d, id) => { const p = pend.get(kp(d, id)) || linhaP(d, id); return p && valida(p) ? p : null; };
  const presentes = d => { const m = new Map(); for (const p of L('kpre')) if (dataP(p) === d) m.set(String(p.cid), p); for (const p of pend.values()) if (p.data === d) m.set(String(p.cid), p); return [...m.values()].filter(valida); };
  function marca(d, r, muda){
    const a = pend.get(kp(d, r.id)) || linhaP(d, r.id), o = {}; for (const [c] of ABAS.kpre.cols) o[c] = a?.[c] ?? '';
    pend.set(kp(d, r.id), Object.assign(o, { data: d, cid: String(r.id), nome: r.nome, turma: turmaDe(r)?.nome || '' }, muda)); clearTimeout(relogio); relogio = setTimeout(grava, 700); pintaPre();
  }
  async function grava(){
    if (indo || !pend.size) return; indo = true; const lote = [...pend];
    try {
      await carregar(true); if (db.erro) throw new Error(db.erro);
      const novos = []; for (const [, p] of lote){ const r = linhaP(p.data, p.cid);
        if (!r){ if (valida(p)) novos.push(p); continue; }
        const l = r._raw.slice(); r._cab.forEach((h, j) => { const c = ABAS.kpre.cols.find(x => fold(x[1]) === fold(h)); if (c) l[j] = p[c[0]]; else l[j] ??= ''; }); await api.gravar(r._aba, r._linha, l, r._raw); }
      if (novos.length) await incluirMuitos('kpre', novos);
      await carregar(true); if (db.erro) throw new Error(db.erro);
      for (const [k, p] of lote) if (pend.get(k) === p) pend.delete(k);
      indo = false; if (pend.size) grava(); else pintaPre();
    } catch (e) { indo = false; toast('Ainda não salvou na planilha. Vou tentar de novo.'); clearTimeout(relogio); relogio = setTimeout(grava, 6000); pintaPre(); }
  }
  addEventListener('beforeunload', e => { if (pend.size) e.preventDefault(); });
  function codigo(d, r){ /* irmãos usam o mesmo código no mesmo dia */
    const ps = presentes(d), f = fone(r.whats), ir = f && ps.find(p => p.cod && fone(L('kcri').find(c => String(c.id) === String(p.cid))?.whats) === f); if (ir) return String(ir.cod);
    let c; do c = String(100 + crypto.getRandomValues(new Uint32Array(1))[0] % 900); while (ps.some(p => String(p.cod) === c)); return c; }
  const msgCod = (r, p) => `Olá! ${primeiro(r.nome)} já está no ${NOME}, com a nossa equipe. Na hora de buscar, diga o código *${p.cod}*.`;
  const msgFalta = r => `Olá, ${primeiro(r.resp) || 'tudo bem'}! Aqui é do ${NOME} da ${igreja}. Sentimos falta de ${primeiro(r.nome)} nos últimos cultos. Está tudo bem? Podemos orar por vocês?`;
  const msgAut = r => `Olá, ${primeiro(r.resp) || 'tudo bem'}! Aqui é do ${NOME} da ${igreja}. Para cuidar bem de ${primeiro(r.nome)}, guardamos nome, data de nascimento, contato do responsável e cuidados de saúde. Só a liderança vê, e você pode pedir para corrigir ou apagar quando quiser.\n\nVocê autoriza guardar esses dados? (sim ou não)\nVocê autoriza fotos nas redes da igreja? (sim ou não)`;
  const msgNiver = r => `Feliz aniversário, ${primeiro(r.nome)}! 🎉 Que Deus abençoe muito a sua vida. Com carinho, ${NOME} da ${igreja}.`;
  const diasKids = () => [...new Set(L('kpre').filter(valida).map(dataP))].map(d => toDate(d)).filter(d => d && d <= hoje).sort((a, b) => b - a);
  function sumidas(){ const ds = diasKids().filter(d => d.getDay() === 0).slice(0, 3); if (ds.length < 3) return []; const veio = new Set(L('kpre').filter(valida).map(p => String(p.cid))), rec = new Set(L('kpre').filter(p => valida(p) && toDate(p.data) >= ds[2]).map(p => String(p.cid))); return criancas().filter(r => veio.has(String(r.id)) && !rec.has(String(r.id))); }

  /* ---------- escala ---------- */
  const eqDe = e => LV.lerEquipe(e.equipe), escalas = () => L('kesc').map(r => ({ ...r, r, d: toDate(r.data), pub: fold(r.sit) === 'publicada' })).filter(e => e.d).sort((a, b) => a.d - b.d);
  const respDe = (id, n) => L('kres').find(r => r.escala === id && fold(r.nome) === fold(n));
  const licoes = () => L('klic').map(r => ({ ...r, r, d: toDate(r.data), data: fmtD(toDate(r.data)), pub: fold(r.sit) === 'publicada' }));
  const baseF = f => fold(String(f).split('·')[0]);
  const levar = (data, eq) => G.levarParaEscala(data, eq.map(p => ({ f: p.f.split('·')[0].trim(), n: p.n })), minha);
  async function salvarEsc(r, o){
    await salvar('kesc', r, o); if (fold(o.sit) !== 'publicada'){ toast('Rascunho salvo. Os servos ainda não veem.'); return; }
    try { const f = await levar(o.data, eqDe(o)); toast(f.length ? `Publicada. Sem linha na escala do mês: ${f.join(', ')}.` : 'Escala publicada para todos os servos.'); } catch (e) { toast('Publicada para os servos, mas não atualizei a escala do mês: ' + e.message); }
  }
  const textoEsc = e => [`*${NOME.toUpperCase()} · ${DIAS[e.d.getDay()].toUpperCase()} ${fmtD(e.d).slice(0,5)}*${e.hora ? ' às ' + e.hora : ''}`, e.culto, '', ...eqDe(e).map(p => `${p.f}: ${p.n}`), ...licoes().filter(l => l.pub && +l.d === +e.d).map(l => `\nLição: ${l.titulo}`), e.obs ? `\n${e.obs}` : '', `\nConfirme sua presença e veja o plano de aula: ${location.origin}/#kids`].filter((x, i) => x !== '' || i === 2).join('\n');
  const textoCasa = l => [`*${NOME}: ${l.titulo}*`, l.texto, l.versiculo && `\n_${l.versiculo}_`, l.objetivo && `\n${l.objetivo}`, l.casa && `\n*Para fazer em casa*\n${l.casa}`].filter(Boolean).join('\n');
  const waTexto = t => 'https://wa.me/?text=' + encodeURIComponent(t);

  /* ---------- telas ---------- */
  const ABK = [['esc', 'Escala'], ['lic', 'Lições'], ['cri', 'Crianças'], ['pre', 'Presença'], ['aju', 'Turmas e equipe']];
  const navMes = () => `<div class="mnv"><button data-km="-1" aria-label="Mês anterior">‹</button><b>${MESES[kd.m]} ${kd.y}</b><button data-km="1" aria-label="Próximo mês">›</button></div>`;
  const diaB = (d, on) => `<span class="dl${on ? ' on' : ''}"><b>${pad(d.getDate())}</b>${DIAS[d.getDay()].slice(0,3)}</span>`;
  async function tela(){
    if (!kd.y){ const d = G.ANO > hoje.getFullYear() && hoje.getMonth() === 11 && hoje.getDate() > 24 ? new Date(G.ANO, 0, 1) : hoje; kd.y = d.getFullYear(); kd.m = d.getMonth(); }
    if (!kd.dia){ let d = hoje; for (let i = 0; i < 7 && !CULTOS.includes(d.getDay()); i++) d = soma(d, -1); kd.dia = d; }
    const bt = { esc: ['kesc', 'Nova escala'], lic: ['klic', 'Nova lição'], cri: ['kcri', 'Nova criança'], pre: ['kvis', 'Criança visitante'], aju: ['kequ', 'Adicionar à equipe'] }[kd.aba];
    const topo = cab(esc(NOME), '', `<button class="btn pri" data-kn="${bt[0]}">${IC.mais}${bt[1]}</button>`) + avisoAbas() + `<div class="flt"><div class="seg" role="group" aria-label="Partes do ministério">${ABK.map(([k, t]) => `<button data-kaba="${k}" aria-pressed="${kd.aba === k}">${t}</button>`).join('')}</div>${kd.aba === 'esc' || (kd.aba === 'lic' && !kd.q) ? navMes() : ''}</div>`;
    await { esc: tEsc, lic: tLic, cri: tCri, pre: tPre, aju: tAju }[kd.aba](topo);
    document.querySelector('#gSide a[aria-current]')?.scrollIntoView?.({ block: 'center' }); const s = app().querySelector('.seg [aria-pressed=true]'); s?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }
  async function tEsc(topo){
    const k = `${kd.y}-${kd.m}`, md = await mesPub(kd.y, kd.m); if (st.v !== 'g-kids' || kd.aba !== 'esc' || k !== `${kd.y}-${kd.m}`) return;
    const es = escalas().filter(e => e.d.getFullYear() === kd.y && e.d.getMonth() === kd.m), sem = (md?.cultos || []).filter(c => !es.some(e => +e.d === +c.data));
    const it = [...es.map(e => ({ d: e.d, h: cartao(e, md) })), ...sem.map(c => { const n = md.areas.filter(a => minha(a.nome)).flatMap(a => nomesArea(a, c)); return { d: c.data, h: `<article class="gcard lvs">${diaB(c.data)}<div class="tx"><b>${esc(c.tipo)}</b><small>${n.length ? 'Na planilha: ' + esc(n.join(', ')) : 'Ainda sem escala'}</small></div><button class="btn" data-kenovo="${fmtD(c.data)}">Montar</button></article>` }; })].sort((a, b) => a.d - b.d);
    app().innerHTML = topo + (it.map(i => i.h).join('') || '<div class="gcard vazio">Nenhum culto neste mês. Use “Nova escala” para criar uma.</div>');
  }
  function avisosEq(eq, e, md){
    const c = md?.cultos.find(c => +c.data === +e.d);
    return eq.flatMap(p => { const r = respDe(e.id, p.n); return [r?.resp === 'Não posso' && `${p.n} respondeu que não pode${r.motivo ? ` (${r.motivo})` : ''}`, G.foraEm(p.n, e.d) && `${p.n} avisou que não pode nesta data`, c && md.areas.filter(a => !minha(a.nome) && nomesArea(a, c).some(x => fold(x) === fold(p.n))).map(a => `${p.n} também está em ${a.nome}`)[0]]; }).filter(Boolean);
  }
  function cartao(e, md){
    const eq = eqDe(e), av = avisosEq(eq, e, md), conf = eq.filter(p => respDe(e.id, p.n)?.resp === 'Confirmado').length, ls = licoes().filter(l => +l.d === +e.d);
    return `<article class="gcard lve"><header>${diaB(e.d, 1)}<div class="tx"><b>${esc(e.culto || 'Culto')}</b><small>${esc(e.hora || '')}</small></div>${e.pub ? `<span class="tag ${conf && conf === eq.length ? 'ok' : 'az'}">${conf} de ${eq.length} confirmados</span>` : '<span class="tag am">Rascunho</span>'}</header>
      ${av.length ? `<div class="aviso">${av.map(esc).join('<br>')}</div>` : ''}<div class="g2"><div><h3>Equipe</h3>${eq.map(p => { const r = respDe(e.id, p.n)?.resp; return `<p><span>${esc(p.f)}</span><b>${esc(p.n)}</b>${e.pub ? (r === 'Confirmado' ? '<em class="up">✓ confirmado</em>' : r ? '<em class="dn">✕ não pode</em>' : '<em>aguardando</em>') : ''}</p>`; }).join('')}</div>
      <div><h3>Lição</h3>${ls.map(l => `<p><button class="lk" data-klver="${chv(l)}">${esc(l.titulo)}</button></p>`).join('') || `<p><button class="lk" data-klnova="${fmtD(e.d)}">Preparar lição</button></p>`}</div></div>${e.obs ? `<p class="ro">${esc(e.obs)}</p>` : ''}
      <div class="row">${e.pub ? '' : `<button class="btn pri" data-kepub="${chv(e)}">Publicar</button>`}<button class="btn" data-ed="kesc:${chv(e)}">Editar</button>${e.pub ? lnk(waTexto(textoEsc(e)), 'Enviar', 'bz') : ''}<button class="btn" data-kecop="${chv(e)}">Copiar para outra data</button></div></article>`;
  }
  function tLic(topo){
    const q = fold(kd.q), t = licoes(), noMes = d => d && d.getFullYear() === kd.y && d.getMonth() === kd.m, busca = `<input class="find" type="search" id="kQ" placeholder="Buscar em todas as lições" aria-label="Buscar lição" value="${esc(kd.q)}">`;
    const li = l => `<article class="gcard lvs cheia">${l.d ? diaB(l.d, 1) : ''}<div class="tx"><b>${esc(l.titulo)}</b><small>${[l.texto, l.turma || 'Todas as turmas', tempo(l) && tempo(l) + ' min'].filter(Boolean).map(esc).join(' · ')}</small>${l.pub ? '' : '<span class="tag am">Rascunho</span>'}</div><button class="btn" data-klver="${chv(l)}">Abrir</button></article>`;
    let c;
    if (q) c = t.filter(l => fold([l.titulo, l.texto, l.serie, l.objetivo, l.versiculo].join(' ')).includes(q)).sort((a, b) => (b.d || 0) - (a.d || 0)).map(li).join('') || '<div class="gcard vazio">Nenhuma lição encontrada.</div>';
    else { const l = t.filter(x => noMes(x.d)), dom = []; for (let d = new Date(kd.y, kd.m, 1); d.getMonth() === kd.m; d = soma(d, 1)) if (d.getDay() === 0 && !l.some(x => +x.d === +d)) dom.push(d);
      const it = [...l.map(x => ({ d: x.d, h: li(x) })), ...dom.map(d => ({ d, h: `<article class="gcard lvs">${diaB(d)}<div class="tx"><b>Domingo sem lição</b><small>${d < hoje ? 'Já passou' : 'Prepare com antecedência'}</small></div><button class="btn" data-klnova="${fmtD(d)}">Preparar</button></article>` }))].sort((a, b) => a.d - b.d), sd = t.filter(x => !x.d);
      c = it.map(i => i.h).join('') + (sd.length ? `<h2 class="pt">Guardadas, sem data</h2>${sd.map(li).join('')}` : ''); }
    app().innerHTML = topo + busca + `<div class="kd-g">${c}</div>`;
    const i = $('kQ'); i.oninput = () => { clearTimeout(i.t); i.t = setTimeout(() => { const p = i.selectionStart; kd.q = i.value; tela().then(() => { $('kQ')?.focus(); $('kQ')?.setSelectionRange(p, p); }); }, 250); };
  }
  function tCri(topo){
    const t = criancas(), niv = t.filter(r => toDate(r.nasc)?.getMonth() === hoje.getMonth()).sort((a, b) => toDate(a.nasc).getDate() - toDate(b.nasc).getDate()), falta = t.filter(r => !autorizou(r)), cui = t.filter(r => r.cuid);
    const li = r => `<button class="lid" data-kfi="${chv(r)}"><i class="av2">${esc(APPini(r.nome))}</i><span><b>${esc(r.nome)}</b><small>${[idade(r) || 'idade não informada', r.resp].filter(Boolean).map(esc).join(' · ')}</small>${r.cuid ? `<small class="kd-al">⚠ ${esc(r.cuid)}</small>` : ''}</span>${sitC(r) === 'Visitante' ? '<em class="tag az">Visitante</em>' : ''}<i>›</i></button>`;
    app().innerHTML = topo + `<div class="kpis"><div class="kpi"><span>Crianças</span><b>${t.length}</b><small>${(n => n ? n + (n > 1 ? ' visitantes' : ' visitante') : 'nenhuma visitante')(t.filter(r => sitC(r) === 'Visitante').length)}</small></div><div class="kpi"><span>Com cuidados</span><b>${cui.length}</b><small>alergia ou saúde</small></div><div class="kpi"><span>Aniversários</span><b>${niv.length}</b><small>em ${MESES[hoje.getMonth()].toLowerCase()}</small></div><div class="kpi"><span>Sem autorização</span><b>${falta.length}</b><small>do responsável</small></div></div>
      ${niv.length ? `<details class="gcard dmais"><summary>Aniversários de ${MESES[hoje.getMonth()].toLowerCase()}</summary>${niv.map(r => `<div class="li"><span class="dt"><b>${pad(toDate(r.nasc).getDate())}</b>${MESES[hoje.getMonth()].slice(0,3)}</span><div class="tx"><b>${esc(r.nome)}</b><small>Faz ${hoje.getFullYear() - toDate(r.nasc).getFullYear()} ${hoje.getFullYear() - toDate(r.nasc).getFullYear() === 1 ? 'ano' : 'anos'}</small></div>${lnk(zap(r.whats, msgNiver(r)), 'Parabéns')}</div>`).join('')}</details>` : ''}
      <input class="find" type="search" id="kQc" placeholder="Buscar criança ou responsável" aria-label="Buscar criança"><div id="kCr" class="kd-g"></div>`;
    const pinta = () => { const q = fold($('kQc').value), l = q ? L('kcri').filter(r => fold(r.nome + ' ' + r.resp).includes(q)) : t; $('kCr').innerHTML = porTurma(l).map(([n, rs]) => `<section class="gcard"><h2>${esc(n)}<span class="ct">${rs.length}</span></h2>${rs.map(li).join('')}</section>`).join('') || `<div class="gcard vazio">${q ? 'Nenhuma criança encontrada.' : 'Nenhuma criança cadastrada. Toque em “Nova criança” para começar.'}</div>`; };
    $('kQc').oninput = pinta; pinta();
  }
  const APPini = G.iniciais;
  function tPre(topo){
    const fal = sumidas(), dms = diasKids().filter(d => d.getDay() === 0).slice(0, 8).reverse(), n = dms.map(d => presentes(fmtD(d)).length), mx = Math.max(1, ...n);
    app().innerHTML = topo + `<div class="flt kd-dia"><label>Data do culto<input class="find" type="date" id="kDia" value="${isoD(kd.dia)}" max="${isoD(hoje)}"></label><input class="find" type="search" id="kQp" placeholder="Buscar criança" aria-label="Buscar criança"></div><div id="kPre" class="kd-g"></div>
      ${dms.length > 1 ? `<section class="gcard gr1"><h2>Crianças aos domingos</h2><div class="cols" role="group" aria-label="Crianças por domingo">${dms.map((d, i) => `<div tabindex="0" aria-label="${fmtD(d).slice(0,5)}: ${n[i]} crianças" class="${i === dms.length - 1 ? 'on' : ''}"><i style="--h:${n[i] / mx * 100}%"><em>${n[i]}</em></i><small>${fmtD(d).slice(0,5)}</small></div>`).join('')}</div></section>` : ''}
      ${fal.length ? `<section class="gcard"><h2>Sentimos falta<span class="ct">${fal.length}</span></h2><p class="note">Não vieram nos últimos 3 domingos.</p>${fal.map(r => `<div class="li"><i class="av2">${esc(APPini(r.nome))}</i><div class="tx"><b>${esc(r.nome)}</b><small>${esc(r.resp)}</small></div>${lnk(zap(r.whats, msgFalta(r)), 'Mandar mensagem')}</div>`).join('')}</section>` : ''}`;
    $('kDia').onchange = e => { const d = toDate(e.target.value); if (d && d <= hoje){ kd.dia = d; pintaPre(); } }; $('kQp').oninput = pintaPre; pintaPre();
  }
  function pintaPre(){
    const el = $('kPre'); if (!el || kd.aba !== 'pre') return;
    const d = fmtD(kd.dia), eh = +kd.dia === +hoje, ps = presentes(d), q = fold($('kQp').value), todas = criancas(), l = todas.filter(r => !q || fold(r.nome + ' ' + r.resp).includes(q)), dentro = ps.filter(p => !p.sai);
    const e = escalas().find(x => +x.d === +kd.dia), ad = e ? eqDe(e).length : 0, cont = new Map(); for (const p of eh ? dentro : ps) cont.set(p.turma, (cont.get(p.turma) || 0) + 1);
    let prec = 0; for (const [n, c] of cont){ const pr = turmas().find(t => fold(t.nome) === fold(n))?.prop; prec += pr ? c / pr : 0; } prec = Math.ceil(prec - 1e-9);
    const li = r => { const p = presenca(d, r.id), saiu = p && p.sai; return `<div class="kd-p${p ? saiu ? ' foi' : ' on' : ''}"><button class="kd-n" data-kpf="${chv(r)}"><i class="av2">${esc(APPini(r.nome))}</i><span><b>${esc(r.nome)}</b><small>${p ? [p.ent && `Entrou ${p.ent}`, saiu ? `saiu ${p.sai}${p.quem ? ' com ' + p.quem : ''}` : eh && p.cod && `código ${p.cod}`].filter(Boolean).map(esc).join(' · ') || 'Presente' : esc(idade(r))}</small>${r.cuid ? `<small class="kd-al">⚠ ${esc(r.cuid)}</small>` : ''}</span></button>${!p ? `<button class="btn" data-kpin="${chv(r)}">${eh ? 'Chegou' : 'Veio'}</button>` : saiu ? '<span class="tag ok">Entregue</span>' : eh ? `<button class="btn pri" data-kpout="${chv(r)}">Saiu</button>` : '<span class="tag ok">Presente</span>'}</div>`; };
    el.innerHTML = `<div class="gcard kd-res"><b>${eh ? dentro.length : ps.length}</b><div><strong>${eh ? (dentro.length === 1 ? 'criança na sala' : 'crianças na sala') : ps.length === 1 ? 'criança presente' : 'crianças presentes'}</strong><small>${[eh && ps.length !== dentro.length && `${ps.length} vieram hoje`, prec && (ad ? (ad < prec ? `Precisa de ${prec} adultos e há ${ad} na escala` : `${ad} ${ad > 1 ? 'adultos' : 'adulto'} na escala, suficiente`) : `Precisa de pelo menos ${prec} ${prec > 1 ? 'adultos' : 'adulto'}`), pend.size && 'salvando…'].filter(Boolean).join(' · ') || DIAS[kd.dia.getDay()] + ', ' + d}</small></div></div>
      ${porTurma(l).map(([n, rs]) => `<section class="gcard"><h2>${esc(n)}<span class="ct">${rs.filter(r => presenca(d, r.id)).length} de ${rs.length}</span></h2>${rs.map(li).join('')}</section>`).join('') || `<div class="gcard vazio">${todas.length ? 'Nenhuma criança encontrada.' : 'Cadastre as crianças para fazer a chamada.'}</div>`}`;
  }
  const venceu = r => { const d = toDate(r.cert); return !d ? 'Antecedentes a conferir' : d < soma(hoje, -365) ? 'Antecedentes conferidos há mais de 1 ano' : ''; };
  function tAju(topo){
    const eq = L('kequ').slice().sort((a, b) => String(a.nome).localeCompare(b.nome, 'pt'));
    app().innerHTML = topo + `<div class="g2"><section class="gcard"><h2>Turmas</h2><p class="note">A criança muda de turma sozinha quando faz aniversário.</p>${turmas().map((t, i) => `<div class="li"><div class="tx"><b>${esc(t.nome)}</b><small>${t.ate >= 99 ? `A partir de ${t.de} anos` : `${t.de} a ${t.ate} anos`}${t.prop ? ` · 1 adulto para ${t.prop}` : ''}${t.sala ? ' · ' + esc(t.sala) : ''}</small></div><button class="bl" data-ktur="${i}">Editar</button></div>`).join('')}<div class="row" style="margin-top:14px"><button class="btn" data-kn="ktur">${IC.mais}Nova turma</button></div></section>
      <section class="gcard"><h2>Equipe</h2>${eq.map(r => { const v = venceu(r); return `<div class="li"><i class="av2">${esc(APPini(r.nome))}</i><div class="tx"><b>${esc(r.nome)}</b><small>${esc(r.func || 'Sem função')}</small>${v || fold(r.trein) !== 'sim' ? `<small class="kd-al">${[v, fold(r.trein) !== 'sim' && 'Falta treinamento'].filter(Boolean).join(' · ')}</small>` : ''}</div><button class="bl" data-ed="kequ:${chv(r)}">Editar</button></div>`; }).join('') || '<p class="vazio">Ninguém na equipe ainda. Com a equipe aqui, o app sugere quem escalar.</p>'}<div class="row" style="margin-top:14px"><button class="btn" data-kn="traz">Trazer da lista de pessoas</button></div></section></div>`;
  }

  /* ---------- janelas ---------- */
  const presD = id => { const ds = diasKids().slice(0, 8); return [ds.filter(d => presenca(fmtD(d), id)).length, ds.length]; };
  function ficha(r, d){
    const p = d && presenca(d, r.id), [v, n] = presD(r.id), oc = L('koco').filter(o => String(o.cid) === String(r.id)).reverse(), t = turmaDe(r), k = chv(r), dl = (a, b) => b ? `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>` : '', fo = fone(r.whats);
    APP.folha(esc(r.nome), `<div class="kd-fi">${r.cuid ? `<div class="aviso vm"><b>Atenção:</b> ${esc(r.cuid)}</div>` : ''}${p && !p.sai && p.cod ? `<div class="kd-cod"><small>Código para buscar</small><b>${esc(p.cod)}</b></div>` : ''}
      <dl>${dl('Idade', [idade(r), toDate(r.nasc) && fmtD(toDate(r.nasc))].filter(Boolean).join(', '))}${dl('Turma', t?.nome)}${dl('Responsáveis', r.resp)}${dl('Pode buscar', r.busca || r.resp)}${dl('Fotos', fold(r.img) === 'sim' ? 'Autorizadas' : 'Não autorizadas')}${dl('Presença', n ? `Veio em ${v} dos últimos ${n} cultos` : '')}${dl('Observações', r.obs)}</dl>
      ${autorizou(r) ? '' : `<div class="aviso">Falta o responsável autorizar o cadastro.${fo ? ` <a href="${esc(zap(r.whats, msgAut(r)))}" target="_blank" rel="noopener">Pedir pelo WhatsApp</a>` : ''}</div>`}
      ${oc.length ? `<section><h3>Ocorrências</h3>${oc.map(o => `<button class="lid" data-kfoc="${chv(o)}"><span><b>${esc(o.oque)}</b><small>${fmtD(toDate(o.data))}</small></span><i>›</i></button>`).join('')}</section>` : ''}
      <div class="fl">${fo ? `<a href="${esc(zap(r.whats, p && !p.sai && p.cod ? msgCod(r, p) : `Olá, ${primeiro(r.resp)}! `))}" target="_blank" rel="noopener">${IC.zap}${p && !p.sai && p.cod ? 'Enviar código ao responsável' : 'Falar com o responsável'}</a>` : ''}<button data-kfed="${k}">${IC.lapis}Editar cadastro</button><button data-kfno="${k}">${IC.mais}Registrar ocorrência</button>${p ? `<button data-kfdes="${k}">${IC.sair}Desfazer esta presença</button>` : ''}</div></div>`);
  }
  function saida(r){
    const d = fmtD(kd.dia), p = presenca(d, r.id), ns = [...new Set([...lista(r.busca), ...lista(String(r.resp).replace(/ e /g, ', '))])];
    APP.folha(`${esc(primeiro(r.nome))} vai embora`, `<div class="kd-cod"><small>Peça o código</small><b>${esc(p?.cod || '—')}</b></div><p class="note">${ns.length ? 'Quem veio buscar?' : 'Nenhuma pessoa autorizada no cadastro. Confirme com a liderança antes de entregar.'}</p><div class="kd-q">${ns.map(n => `<button class="btn" data-kfs="${chv(r)}" data-q="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <form id="kOut" data-r="${chv(r)}" class="frm" style="padding:0"><label>Outra pessoa<input name="q" maxlength="80" placeholder="Nome de quem veio buscar" required></label><p class="note">Só entregue a outra pessoa depois de falar com o responsável.</p><button class="btn">Entregar para esta pessoa</button></form>`);
  }
  const sai = (r, q) => { $('folha').close(); marca(fmtD(kd.dia), r, { sai: agora(), quem: q }); toast(`${primeiro(r.nome)} saiu com ${q}.`); };
  const chega = async r => { const d = fmtD(kd.dia), eh = +kd.dia === +hoje, md = await mesPub(kd.dia.getFullYear(), kd.dia.getMonth()), cod = codigo(d, r); marca(d, r, { sit: '', sai: '', quem: '', ent: eh ? agora() : '', cod: eh ? cod : '', culto: md?.cultos.find(c => +c.data === +kd.dia)?.tipo || DIAS[kd.dia.getDay()] }); toast(eh ? `${primeiro(r.nome)} entrou. Código ${cod}.` : `${primeiro(r.nome)}: presença marcada.`); };
  document.addEventListener('click', e => { const g = k => e.target.closest(`#folhaC [data-${k}]`); let b;
    if (b = g('kfed')){ $('folha').close(); fCri(acharA(b.dataset.kfed)); }
    else if (b = g('kfno')){ $('folha').close(); fOco(null, acharA(b.dataset.kfno)); }
    else if (b = g('kfoc')){ $('folha').close(); fOco(acharA(b.dataset.kfoc)); }
    else if (b = g('kfs')) sai(acharA(b.dataset.kfs), b.dataset.q);
    else if (b = g('kfdes')){ const r = acharA(b.dataset.kfdes); $('folha').close(); marca(fmtD(kd.dia), r, { sit: 'Desfeita', ent: '', sai: '', quem: '', cod: '' }); toast('Presença desfeita.'); }
    else if (b = g('kfle')){ $('folha').close(); fLic(acharA(b.dataset.kfle)); }
    else if (b = g('kflc')){ const r = acharA(b.dataset.kflc); $('folha').close(); fLic(null, { ...Object.fromEntries(ABAS.klic.cols.map(([c]) => [c, r[c]])), id: '', data: '', sit: '' }); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'kOut'){ e.preventDefault(); const q = e.target.q.value.trim(); if (q) sai(acharA(e.target.dataset.r), q); } });

  /* ---------- formulários ---------- */
  const AUTO = 'Automática, pela idade';
  function fCri(r, pre, depois){
    formulario({ titulo: r ? 'Editar criança' : pre?.sit === 'Visitante' ? 'Criança visitante' : 'Nova criança', nota: 'Só a liderança vê este cadastro. Peça a autorização do responsável antes de guardar os dados.',
      valores: { sit: 'Ativa', dados: 'Pendente', img: 'Não', ...(r || pre || {}), turma: r?.turma || AUTO, nasc: r?.nasc || pre?.nasc || '' },
      campos: [{ k: 'nome', l: 'Nome da criança', req: 1 }, { k: 'nasc', l: 'Data de nascimento', t: 'date', meia: 1 }, { k: 'turma', l: 'Turma', t: 'select', o: [AUTO, ...turmas().map(t => t.nome)], meia: 1 },
        { k: 'resp', l: 'Responsáveis', req: 1, list: G.nomesMembros() }, { k: 'whats', l: 'WhatsApp do responsável', t: 'tel' }, { k: 'busca', l: 'Quem pode buscar (separe por vírgula)' }, { k: 'cuid', l: 'Alergias, remédios e cuidados' },
        { k: 'dados', l: 'Autorizou guardar os dados', t: 'select', o: ['Pendente', 'Sim'], meia: 1 }, { k: 'img', l: 'Autorizou fotos', t: 'select', o: ['Não', 'Sim'], meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Ativa', 'Visitante', 'Inativa'] }, { k: 'obs', l: 'Observações', t: 'area' }],
      onSalvar: async o => { if (o.turma === AUTO) o.turma = ''; if (toDate(o.nasc) > hoje) throw new Error('confira a data de nascimento.'); if (!r){ o.id = novoId('C'); o.desde = fmtD(hoje); if (L('kcri').some(x => fold(x.nome) === fold(o.nome) && fone(x.whats) === fone(o.whats))) throw new Error('essa criança já está cadastrada.'); }
        await salvar('kcri', r, o); if (depois){ const n = L('kcri').find(x => x.id === o.id); if (n) await depois(n); } else toast('Cadastro salvo.'); },
      onApagar: r && (async () => { const pr = L('kpre').filter(p => String(p.cid) === String(r.id)), oc = L('koco').filter(p => String(p.cid) === String(r.id)); for (const l of [pr, oc]) if (l.length) await api.apagarVarias(l[0]._sid, l.map(x => x._linha)); await apagarReg(r)(); }) });
    if (r) $('gFrm').querySelector('[data-apagar]')?.setAttribute('title', 'Apaga também a presença e as ocorrências');
  }
  const fOco = (o, c) => formulario({ titulo: o ? 'Editar ocorrência' : `Ocorrência: ${c ? primeiro(c.nome) : ''}`, nota: 'Machucado, mal-estar ou qualquer situação que o responsável precisa saber.', valores: o || { data: fmtD(hoje), nome: c?.nome, pais: 'Não' },
    campos: [{ k: 'data', l: 'Data', t: 'date', req: 1, meia: 1 }, { k: 'pais', l: 'Responsável avisado', t: 'select', o: ['Não', 'Sim'], meia: 1 }, { k: 'nome', l: 'Criança', req: 1, list: criancas().map(x => x.nome) }, { k: 'oque', l: 'O que aconteceu', t: 'area', req: 1 }, { k: 'feito', l: 'O que foi feito', t: 'area' }],
    onSalvar: async v => { const q = L('kcri').find(x => fold(x.nome) === fold(v.nome)); if (!q && !o) throw new Error('escolha uma criança cadastrada.'); v.cid = q?.id || o.cid; await salvar('koco', o, v); toast('Ocorrência registrada.'); }, onApagar: o && apagarReg(o) });
  async function fTur(t){
    if (t && !t.r){ await incluirMuitos('ktur', TURMAS); await carregar(true); t = turmas().find(x => x.nome === t.nome); }
    formulario({ titulo: t ? 'Editar turma' : 'Nova turma', valores: t ? { ...t.r } : {}, campos: [{ k: 'nome', l: 'Nome', req: 1 }, { k: 'de', l: 'Idade a partir de', t: 'num', meia: 1 }, { k: 'ate', l: 'Até que idade', t: 'num', meia: 1 }, { k: 'prop', l: 'Crianças para cada adulto', t: 'num', meia: 1 }, { k: 'sala', l: 'Sala', meia: 1 }],
      onSalvar: async o => { if (o.de === '') o.de = 0; if (o.ate !== '' && o.ate < o.de) throw new Error('a idade final é menor que a inicial.'); if (turmas().some(x => x.r && x.r !== t?.r && fold(x.nome) === fold(o.nome))) throw new Error('já existe uma turma com esse nome.');
        if (!t && !L('ktur').length) await incluirMuitos('ktur', TURMAS); const velho = t?.nome; await salvar('ktur', t?.r || null, o);
        if (velho && velho !== o.nome) for (const k of ['kcri', 'klic']) for (let i = 0; i < L(k).length; i++) if (fold(L(k)[i].turma) === fold(velho)) await salvar(k, L(k)[i], { turma: o.nome }); toast('Turma salva.'); },
      onApagar: t && (async () => { if (turmas().length === 1) throw new Error('deixe pelo menos uma turma.'); await apagarReg(t.r)(); }) });
  }
  const funcoes = () => { const s = new Set(C.KIDS_FUNCOES || ['Professora', 'Auxiliar']); for (const r of L('kequ')) lista(r.func).forEach(f => s.add(f)); return [...s]; };
  const fEqu = r => APP.pessoas().then(ps => formulario({ titulo: r ? 'Editar pessoa' : 'Adicionar à equipe', nota: 'Use o mesmo nome da escala. É assim que o servo vê a própria escala.', valores: r || { trein: 'Não' },
    campos: [{ k: 'nome', l: 'Nome', req: 1, list: ps }, { k: 'func', l: 'Funções', t: 'checks', o: funcoes() }, { k: 'trein', l: 'Fez o treinamento', t: 'select', o: ['Não', 'Sim'], meia: 1 }, { k: 'cert', l: 'Antecedentes conferidos em', t: 'date', meia: 1 }, { k: 'obs', l: 'Observações' }],
    onSalvar: async o => { o.nome = LV.limpo(o.nome); if (!r && L('kequ').some(x => fold(x.nome) === fold(o.nome))) throw new Error('essa pessoa já está na equipe.'); await salvar('kequ', r, o); toast('Equipe atualizada.'); }, onApagar: r && apagarReg(r) }));
  async function traz(){
    const ps = (await G.lerPessoas()).filter(p => lista(p.mins).some(minha)).map(p => p.nome), novos = ps.filter(n => !L('kequ').some(x => fold(x.nome) === fold(n)));
    if (!novos.length){ toast(ps.length ? 'Todos já estão na equipe.' : 'Ninguém está marcado neste ministério na lista de pessoas da escala.'); G.render(); return; }
    await incluirMuitos('kequ', novos.map(nome => ({ nome, trein: 'Não' }))); await carregar(true); toast(`${novos.length} ${novos.length > 1 ? 'pessoas adicionadas' : 'pessoa adicionada'}. Marque a função de cada uma.`); G.render();
  }

  /* botões, rascunho/publicar e apagar das duas janelas maiores */
  function janela({ titulo, corpo, r, k, junta, antes, clique }){
    const F = $('gFrm'); F.innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">${titulo}</h2>${corpo}<div class="bt">${r ? '<button type="button" class="bl esq" data-apagar>Apagar</button>' : ''}<button type="button" class="bl" data-rasc>Salvar rascunho</button><button type="submit" class="btn pri" data-ok>Publicar</button></div>`;
    const salva = async (sit, b) => { const o = junta(sit); if (!o) return; b.disabled = true; const tx = b.textContent; b.textContent = 'Salvando…';
      try { await (k === 'kesc' ? salvarEsc(r, o) : salvar(k, r, o).then(() => toast(sit === 'Publicada' ? 'Lição publicada para todos os servos.' : 'Rascunho salvo. Os servos ainda não veem.'))); $('gDlg').close(); const d = toDate(o.data); if (d){ kd.y = d.getFullYear(); kd.m = d.getMonth(); } G.render(); } catch (e) { toast('Não salvou: ' + e.message); b.disabled = false; b.textContent = tx; } };
    G.aoSalvar(() => salva('Publicada', F.querySelector('[data-ok]')));
    F.onclick = async ev => { const g = s => ev.target.closest(s);
      if (g('[data-fechar]')) return $('gDlg').close(); if (g('[data-rasc]')) return salva('Rascunho', g('[data-rasc]'));
      const b = g('[data-apagar]'); if (b){ if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Toque de novo para apagar'; return; } b.disabled = true; try { await antes?.(); await apagarReg(r)(); $('gDlg').close(); G.render(); toast('Apagado.'); } catch (e) { toast('Não apagou: ' + e.message); b.disabled = false; } return; }
      clique(g); };
    return F;
  }
  async function fEsc(r, pre = {}){
    const e = r || pre, ps = await APP.pessoas(), nomes = [...new Set([...L('kequ').map(x => String(x.nome)), ...ps])]; let eq = eqDe(e), md = null, c = null;
    const acha = async v => { const d = toDate(v); md = d ? await mesPub(d.getFullYear(), d.getMonth()) : null; c = md?.cultos.find(x => +x.data === +d) || null; }; await acha(e.data);
    const daPl = () => c ? md.areas.filter(a => minha(a.nome)).flatMap(a => a.roles.map(([k, lab]) => ({ f: lab || 'Equipe', n: c.slots[a.id + '.' + k] || '' }))) : [];
    if (!eq.length) eq = daPl(); if (!eq.length) eq = funcoes().slice(0, 2).map(f => ({ f, n: '' }));
    const fs = funcoes(), combos = [...fs, ...(turmas().length > 1 ? fs.flatMap(f => turmas().map(t => `${f} · ${t.nome}`)) : [])], F0 = $('gFrm'), dia = () => toDate(F0.querySelector('[name=data]').value);
    const alerta = p => { const d = dia(); if (!p.n || !d) return ''; const a = []; if (G.foraEm(p.n, d)) a.push('não pode nesta data'); if (c) for (const x of md.areas) if (!minha(x.nome) && nomesArea(x, c).some(n => fold(n) === fold(p.n))) a.push('já está em ' + x.nome); if (eq.filter(x => fold(x.n) === fold(p.n)).length > 1) a.push('repetido na equipe'); return a.join(' · '); };
    const pinta = () => { $('keE').innerHTML = eq.map((p, i) => `<div class="le" data-i="${i}"><input value="${esc(p.f)}" data-c="f" list="keF" aria-label="Função" placeholder="Função"><input value="${esc(p.n)}" data-c="n" list="keN" aria-label="Nome" placeholder="Nome"><button type="button" data-tk aria-label="Remover">×</button><small>${esc(alerta(p))}</small></div>`).join(''); };
    const opt = l => l.map(n => `<option value="${esc(n)}">`).join('');
    const F = janela({ titulo: r ? 'Editar escala' : 'Nova escala', r, k: 'kesc', antes: () => fold(r.sit) === 'publicada' ? levar(r.data, []).catch(() => {}) : null,
      corpo: `<div class="g"><label>Data *<input name="data" type="date" value="${isoD(toDate(e.data))}"></label><label>Horário<input name="hora" type="time" value="${esc(e.hora || '')}"></label></div><label>Culto<input name="culto" value="${esc(e.culto || c?.tipo || '')}"></label>
        <fieldset><legend>Equipe</legend><div id="keE" class="lel"></div><div class="row"><button type="button" class="bl" data-mk>${IC.mais}Pessoa</button><button type="button" class="bl" data-sk>Sugerir equipe</button></div></fieldset><label>Recado para a equipe<textarea name="obs">${esc(e.obs || '')}</textarea></label><datalist id="keN">${opt(nomes)}</datalist><datalist id="keF">${opt(combos)}</datalist>`,
      junta: sit => { const d = dia(); if (!d){ toast('Preencha a data.'); return; } if (sit === 'Publicada' && !eq.some(p => p.n)){ toast('Coloque pelo menos uma pessoa na equipe.'); return; }
        const o = { id: r?.id || novoId('K'), sit, data: fmtD(d), equipe: LV.gravaEquipe(eq) }; for (const k of ['hora', 'culto', 'obs']) o[k] = F0.querySelector(`[name=${k}]`).value.trim();
        if (escalas().some(x => +x.d === +d && x.id !== o.id && (x.hora || '') === o.hora)){ toast('Já existe uma escala nesse dia e horário.'); return; } return o; },
      clique: g => { const i = +g('.le')?.dataset.i;
        if (g('[data-mk]')) eq.push({ f: '', n: '' }); else if (g('[data-tk]')) eq.splice(i, 1);
        else if (g('[data-sk]')){ const d = dia(); if (!d){ toast('Escolha a data primeiro.'); return; } const vz = n => escalas().filter(x => Math.abs(x.d - d) < 45 * 864e5 && eqDe(x).some(p => fold(p.n) === fold(n))).length; let n = 0;
          for (const p of eq) if (!p.n){ const x = L('kequ').filter(q => lista(q.func).some(f => fold(f) === baseF(p.f)) && !eq.some(z => fold(z.n) === fold(q.nome)) && !alerta({ n: q.nome })).sort((a, b) => vz(a.nome) - vz(b.nome))[0]; if (x){ p.n = String(x.nome); n++; } }
          toast(n ? `${n} ${n > 1 ? 'sugeridos' : 'sugerido'}, começando por quem serviu menos.` : 'Ninguém livre com essas funções na Equipe.'); } else return; pinta(); } });
    F.onchange = async ev => { const t = ev.target, li = t.closest('.le'); if (t.name === 'data'){ await acha(t.value); const cu = F.querySelector('[name=culto]'); if (!cu.value && c) cu.value = c.tipo; if (!eq.some(p => p.n)){ const x = daPl(); if (x.length) eq = x; } return pinta(); } if (li){ eq[+li.dataset.i][t.dataset.c] = t.value.trim(); pinta(); } };
    pinta(); $('gDlg').showModal();
  }
  function fLic(r, pre = {}){
    const e = r || pre; let pl = lerPlano(e.plano); if (!pl.length && !r) pl = PLANO_BASE.map(p => ({ ...p })); if (!pl.length) pl = [{ min: '', tit: '', txt: '' }];
    const cp = (k, l, t = 'text', x = '') => `<label>${l}<input name="${k}" type="${t}" value="${esc(t === 'date' ? isoD(toDate(e[k])) : e[k] ?? '')}"${x}></label>`, ar = (k, l, ph = '') => `<label>${l}<textarea name="${k}" placeholder="${ph}">${esc(e[k] || '')}</textarea></label>`, series = [...new Set(L('klic').map(l => l.serie).filter(Boolean))], F0 = $('gFrm');
    const pinta = () => { $('klP').innerHTML = pl.map((p, i) => `<div class="kd-pe" data-i="${i}"><input data-c="min" type="number" min="0" inputmode="numeric" value="${esc(p.min)}" aria-label="Minutos" placeholder="min"><input data-c="tit" value="${esc(p.tit)}" aria-label="Momento" placeholder="Momento"><button type="button" data-us aria-label="Subir"${i ? '' : ' disabled'}>↑</button><button type="button" data-ts aria-label="Remover">×</button><textarea data-c="txt" aria-label="O que fazer" placeholder="O que fazer neste momento">${esc(p.txt)}</textarea></div>`).join(''); soma2(); };
    const soma2 = () => { const t = pl.reduce((s, p) => s + (+p.min || 0), 0); $('klT').textContent = t ? `Tempo total: ${t} minutos` : ''; };
    const F = janela({ titulo: r ? 'Editar lição' : 'Nova lição', r, k: 'klic',
      corpo: `${cp('titulo', 'Título *')}<div class="g">${cp('data', 'Data (pode deixar vazia)', 'date')}<label>Turma<select name="turma"><option value="">Todas as turmas</option>${turmas().map(t => `<option${fold(t.nome) === fold(e.turma) ? ' selected' : ''}>${esc(t.nome)}</option>`).join('')}</select></label></div><div class="g">${cp('texto', 'Texto bíblico')}${cp('serie', 'Série', 'text', ' list="klS"')}</div><datalist id="klS">${series.map(s => `<option value="${esc(s)}">`).join('')}</datalist>
        ${ar('versiculo', 'Versículo para guardar')}${ar('objetivo', 'O que a criança vai aprender')}<fieldset><legend>Plano de aula</legend><div id="klP" class="lel"></div><p class="note" id="klT"></p><div class="row"><button type="button" class="bl" data-ms>${IC.mais}Momento</button></div></fieldset>
        ${ar('materiais', 'Materiais (um por linha)')}${ar('casa', 'Para fazer em casa', 'Uma pergunta ou atividade para a família')}${cp('link', 'Link do material (vídeo, PDF, Drive)', 'url')}`,
      junta: sit => { const o = { id: r?.id || novoId('A'), sit, plano: gravaPlano(pl) }; for (const k of ['titulo', 'turma', 'texto', 'serie', 'versiculo', 'objetivo', 'materiais', 'casa', 'link']) o[k] = F0.querySelector(`[name=${k}]`).value.trim(); o.data = fmtD(toDate(F0.querySelector('[name=data]').value)); if (!o.titulo){ toast('Preencha o título.'); return; } if (o.link && !http(o.link)){ toast('O link precisa começar com http.'); return; } return o; },
      clique: g => { const i = +g('.kd-pe')?.dataset.i; if (g('[data-ms]')) pl.push({ min: '', tit: '', txt: '' }); else if (g('[data-ts]')) pl.splice(i, 1); else if (g('[data-us]')) [pl[i-1], pl[i]] = [pl[i], pl[i-1]]; else return; pinta(); } });
    F.onchange = null; $('klP').oninput = ev => { const p = ev.target.closest('.kd-pe'); if (p){ pl[+p.dataset.i][ev.target.dataset.c] = ev.target.value; soma2(); } };
    pinta(); $('gDlg').showModal();
  }
  function verLic(r){ const l = { ...r, data: fmtD(toDate(r.data)) }; abrirLicao(l); $('folhaC').insertAdjacentHTML('beforeend', `<div class="fl"><button data-kfle="${chv(r)}">${IC.lapis}Editar lição</button><button data-kflc="${chv(r)}">${IC.mais}Usar de novo em outra data</button><a href="${esc(waTexto(textoCasa(l)))}" target="_blank" rel="noopener">${IC.zap}Enviar resumo para os pais</a></div>`); }

  /* ---------- cliques ---------- */
  function clique(t){
    if (st.v !== 'g-kids') return false;
    const g = k => t.closest(`[data-${k}]`), falha = b => e => { toast('Não deu certo: ' + e.message); b.disabled = false; }; let b;
    if (b = g('kaba')){ kd.aba = b.dataset.kaba; kd.q = ''; G.render(); }
    else if (b = g('km')){ const d = new Date(kd.y, kd.m + +b.dataset.km, 1); kd.y = d.getFullYear(); kd.m = d.getMonth(); G.render(); }
    else if (b = g('kenovo')) fEsc(null, { data: b.dataset.kenovo });
    else if (b = g('kecop')){ const r = acharA(b.dataset.kecop); fEsc(null, { equipe: r.equipe, hora: r.hora, obs: r.obs }); }
    else if (b = g('kepub')){ const r = acharA(b.dataset.kepub); b.disabled = true; salvarEsc(r, { ...Object.fromEntries(ABAS.kesc.cols.map(([c]) => [c, r[c]])), sit: 'Publicada' }).then(G.render).catch(falha(b)); }
    else if (b = g('klver')) verLic(acharA(b.dataset.klver));
    else if (b = g('klnova')) fLic(null, { data: b.dataset.klnova });
    else if (b = g('kfi')) ficha(acharA(b.dataset.kfi));
    else if (b = g('kpf')) ficha(acharA(b.dataset.kpf), fmtD(kd.dia));
    else if (b = g('kpin')){ b.disabled = true; chega(acharA(b.dataset.kpin)).catch(falha(b)); }
    else if (b = g('kpout')) saida(acharA(b.dataset.kpout));
    else if (b = g('ktur')){ b.disabled = true; fTur(turmas()[+b.dataset.ktur]).then(() => { b.disabled = false; }).catch(falha(b)); }
    else if (b = g('kn')){ const k = b.dataset.kn; if (k === 'traz'){ b.disabled = true; traz().catch(falha(b)); } else ({ kesc: () => fEsc(null), klic: () => fLic(null), kcri: () => fCri(null), kvis: () => fCri(null, { sit: 'Visitante' }, chega), kequ: () => fEqu(null), ktur: () => fTur(null) })[k](); }
    else return false;
    return true;
  }
  const livre = k => r => formulario({ titulo: (r ? 'Editar' : 'Novo') + ': ' + ABAS[k].titulo, valores: r || {}, campos: ABAS[k].cols.map(([c, l]) => ({ k: c, l, t: c === 'data' ? 'date' : 'text' })), onSalvar: async o => { await salvar(k, r, o); toast('Salvo.'); }, onApagar: r && apagarReg(r) });
  function atencao(acao){
    const lim = soma(hoje, 7), dom = soma(hoje, (7 - hoje.getDay()) % 7), es = escalas();
    for (const e of es.filter(e => e.pub && e.d >= hoje)) for (const p of eqDe(e)) if (respDe(e.id, p.n)?.resp === 'Não posso') acao('#c02d1c', ICONE, `${esc(p.n)} não pode no ${esc(NOME)}`, `${DIAS[e.d.getDay()]}, ${fmtD(e.d).slice(0,5)}. Falta trocar`, '#g-kids');
    if (dom <= lim && !es.some(e => e.pub && +e.d === +dom)) acao('#8a5200', ICONE, `${esc(NOME)} de domingo sem escala`, fmtD(dom), '#g-kids');
    else if (L('klic').length && !licoes().some(l => l.pub && +l.d === +dom)) acao('#8a5200', ICONE, `${esc(NOME)} de domingo sem lição`, fmtD(dom), '#g-kids');
  }
  /* quando o nome de alguém muda na escala */
  async function trocaNome(velho, novo){
    const eh = v => fold(v) === fold(velho);
    for (const k of ['kequ', 'kres']) for (let i = 0; i < L(k).length; i++) if (eh(L(k)[i].nome)) await salvar(k, L(k)[i], { nome: novo });
    for (let i = 0; i < L('kesc').length; i++){ const r = L('kesc')[i], q = eqDe(r); if (q.some(p => eh(p.n))) await salvar('kesc', r, { equipe: LV.gravaEquipe(q.map(p => eh(p.n) ? { ...p, n: novo } : p)) }); }
  }
  return { telas: { 'g-kids': tela }, clique, atencao, trocaNome,
    forms: { kesc: fEsc, klic: fLic, kcri: r => fCri(r), kequ: fEqu, ktur: r => fTur(r ? turmas().find(t => t.r === r) : null), koco: r => fOco(r), kres: livre('kres'), kpre: livre('kpre') },
    criar: { crianca: () => fCri(null), licao: () => fLic(null) }, novos: [['crianca', 'Criança', ICONE, 'start_kids'], ['licao', 'Lição infantil', IC.trilha, 'start_kids']],
    colunas: { kesc: ['data', 'culto', 'equipe', 'sit'], klic: ['titulo', 'data', 'texto', 'sit'], kcri: ['nome', 'nasc', 'resp', 'sit'], kpre: ['nome', 'data', 'turma', 'quem'], koco: ['nome', 'data', 'oque', 'pais'], kres: ['nome', 'resp', 'motivo', 'em'] },
    busca: tem => [...criancas().filter(r => tem(r.nome, r.resp)).map(r => ({ ic: esc(G.iniciais(r.nome)), t: r.nome, s: NOME, f: () => ficha(r) })), ...L('klic').filter(l => tem(l.titulo, l.texto)).map(l => ({ ic: ICONE, t: l.titulo, s: 'Lição', f: () => verLic(l) }))] };
}
if (document.getElementById('v-servo') && window.APP) window.APP.render?.();
})();
