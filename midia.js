/* =========================================================
   MINISTÉRIO DA MÍDIA: escala de som, projeção, transmissão,
   imagem e luz, com roteiro do culto, checklist por função,
   pedidos de arte, equipamentos e equipe.
   Este arquivo é IGUAL em todas as igrejas. O nome do menu vem
   de MIDIA_NOME e as funções, de MIDIA_FUNCOES no config.js
   (ou das linhas da área de mídia na escala do mês).
   ========================================================= */
(() => {
const C = window.IGREJA || {}, NOME = String(C.MIDIA_NOME || '').trim() || 'Mídia';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const pad = n => String(n).padStart(2,'0');
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const hoje = (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })();
const dt = t => { const m = String(t || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2]-1, +m[1]) : null; };
const fmt = d => `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
const isoBr = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const soma = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const LV = window.LOUVOR, http = LV.http, paras = t => esc(t).replace(/\n/g, '<br>');
const linhasDe = t => String(t || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const itens = t => String(t || '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
const TIPOS = ['Post', 'Stories', 'Cartaz ou convite', 'Vídeo', 'Slide ou projeção', 'Fotos', 'Transmissão', 'Outro'];
const SITS = ['Novo', 'Fazendo', 'Para aprovar', 'Pronto', 'Cancelado'];
const fechado = p => ['pronto', 'cancelado'].includes(fold(p.sit)), sitP = p => SITS.find(s => fold(s) === fold(p.sit)) || 'Novo';
const COR_SIT = { 'Novo': 'az', 'Fazendo': 'am', 'Para aprovar': 'am', 'Pronto': 'ok', 'Cancelado': '' };

/* ---------- roteiro do culto: texto que qualquer pessoa lê na planilha ----------
   ## 10 | Avisos
   Soltar o vídeo de avisos. Microfone de mão ligado. */
const lerRot = t => { const o = []; for (const l of String(t || '').split(/\r?\n/)){ const m = l.match(/^##\s*(\d*)\s*\|\s*(.*)$/); if (m) o.push({ min: m[1], tit: m[2].trim(), txt: '' }); else if (o.length) o.at(-1).txt += (o.at(-1).txt ? '\n' : '') + l; else if (l.trim()) o.push({ min: '', tit: '', txt: l }); } return o.map(p => ({ ...p, txt: p.txt.trim() })); };
const gravaRot = l => l.filter(p => p.tit.trim() || p.txt.trim()).map(p => `## ${String(p.min || '').replace(/\D/g, '')} | ${p.tit.replace(/\s+/g, ' ').trim()}${p.txt.trim() ? '\n' + p.txt.trim().replace(/^##/gm, '#') : ''}`).join('\n');
const ROT_BASE = [['5', 'Abertura', 'Contagem regressiva na tela. Música de fundo baixa.'], ['30', 'Louvor', 'Letras na tela. Conferir os microfones das vozes.'], ['10', 'Avisos e ofertas', 'Vídeo ou artes dos avisos.'], ['40', 'Palavra', 'Microfone do pregador. Versículos na tela.'], ['5', 'Encerramento', 'Música de fundo e tela final.']].map(([min, tit, txt]) => ({ min, tit, txt }));
/* com o horário do culto, cada momento ganha a hora prevista */
function comHora(rot, hora){ const m = String(hora || '').match(/^(\d{1,2}):(\d{2})/); let t = m ? +m[1] * 60 + +m[2] : null; return rot.map(p => { const h = t == null ? '' : `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`; if (t != null) t = +p.min ? t + +p.min : null; return { ...p, h }; }); }
const rotHtml = e => `<ol class="kd-pl md-r">${comHora(lerRot(e.rot), e.hora).map(p => `<li><span>${p.h || (p.min ? esc(p.min) + '<small>min</small>' : '•')}</span><div>${p.tit ? `<b>${esc(p.tit)}</b>` : ''}${p.h && p.min ? `<small>${esc(p.min)} min</small>` : ''}${p.txt ? `<p>${paras(p.txt)}</p>` : ''}</div></li>`).join('')}</ol>`;
const verRoteiro = e => { window.APP.folha('Roteiro do culto', `<div class="kd-lic"><p class="note">${[e.culto, e.data, e.hora].filter(Boolean).map(esc).join(' · ')}</p>${rotHtml(e)}${e.rep ? `<section><h3>Músicas</h3><ol class="md-m">${LV.lerRep(e.rep).map(m => `<li>${esc(m.n)}</li>`).join('')}</ol></section>` : ''}</div>`); document.getElementById('folha').scrollTop = 0; };

/* ---------- checklists: valem estes até a liderança editar ---------- */
const CK = [
  [/projec|slide|letra|telao/, { antes: ['Ligar computador, projetor e telas', 'Conferir as letras com a equipe de louvor', 'Testar vídeos com som', 'Conferir versículos e slides da palavra', 'Desligar notificações do computador'], durante: ['Passar a letra um pouco antes da frase seguinte', 'Deixar a próxima mídia pronta'], depois: ['Desligar projetor e telas', 'Fechar os programas e guardar o controle'] }],
  [/som|audio|sonoplast/, { antes: ['Ligar a mesa primeiro e as caixas por último', 'Trocar ou carregar as pilhas dos microfones', 'Testar cada microfone e instrumento', 'Passar o som com o louvor', 'Testar o som dos vídeos', 'Deixar um microfone reserva pronto'], durante: ['Fechar os canais que não estão em uso', 'Acompanhar o volume e a clareza da voz', 'Preparar o microfone do pregador antes da palavra'], depois: ['Desligar as caixas primeiro e a mesa por último', 'Guardar microfones, pilhas e cabos', 'Avisar se algo apresentou defeito'] }],
  [/live|transmiss|stream/, { antes: ['Testar a internet', 'Conferir título, capa e horário da transmissão', 'Testar imagem e som em outro aparelho', 'Colocar a tela de espera no ar 10 minutos antes'], durante: ['Acompanhar o som com fone', 'Observar os comentários', 'Conferir se a transmissão continua no ar'], depois: ['Encerrar a transmissão', 'Conferir se a gravação ficou salva', 'Enviar o link para a liderança'] }],
  [/film|camera|video/, { antes: ['Carregar as baterias', 'Liberar espaço no cartão', 'Montar o tripé e ajustar o enquadramento', 'Conferir foco e luz'], durante: ['Acompanhar quem está falando', 'Evitar movimentos bruscos'], depois: ['Copiar os arquivos', 'Guardar câmera, baterias e tripé'] }],
  [/foto/, { antes: ['Carregar a bateria e liberar o cartão', 'Ver com a liderança os momentos importantes'], durante: ['Fotografar louvor, palavra e igreja', 'Não fotografar crianças sem autorização', 'Evitar flash durante a oração'], depois: ['Escolher as melhores fotos', 'Enviar as fotos para a pasta da igreja'] }],
  [/luz|ilumin/, { antes: ['Ligar e testar as luzes', 'Conferir a luz no rosto de quem fala', 'Combinar as mudanças com o louvor'], durante: ['Seguir o roteiro do culto'], depois: ['Desligar todas as luzes do palco'] }],
  [/./, { antes: ['Chegar no horário combinado', 'Conferir o roteiro do culto', 'Testar o equipamento'], durante: ['Seguir o roteiro do culto'], depois: ['Guardar o equipamento', 'Avisar se algo apresentou defeito'] }]
];
const FASES = [['antes', 'Antes do culto'], ['durante', 'Durante o culto'], ['depois', 'Depois do culto']];
function checklist(rows, f){ const r = rows.find(x => fold(x.func) === fold(f)); return r ? { antes: linhasDe(r.antes), durante: linhasDe(r.durante), depois: linhasDe(r.depois), r } : CK.find(c => c[0].test(fold(f)))[1]; }
const feitosDe = (rows, id, f) => linhasDe(rows.find(x => x.escala === id && fold(x.func) === fold(f))?.feitos);
function andamento(ck, rows, id, f){ const c = checklist(ck, f), fe = feitosDe(rows, id, f), t = FASES.flatMap(([k]) => c[k]); return [t.filter(i => fe.includes(i)).length, t.length]; }

/* ---------- demonstração (tudo fictício) ---------- */
const prox = (dia, k = 0) => fmt(soma(hoje, ((dia - hoje.getDay() + 7) % 7) + 7 * k));
const demoEscalas = () => [
  { id: 'Me1', data: prox(0), hora: '18:30', culto: 'Celebração', chega: '17:30', equipe: 'Som: Bruno; Projeção: Ana Paula; Transmissão: Carla; Câmera: Diego', vagas: 'Fotografia', rot: gravaRot(ROT_BASE), link: '', mat: '', obs: 'Teremos um vídeo de testemunho antes da palavra.', sit: 'Publicada', rep: 'Canção de abertura {G}; Santo lugar {B}; Hino de gratidão {D}' },
  { id: 'Me2', data: prox(0, 1), hora: '18:30', culto: 'Celebração', chega: '17:30', equipe: 'Som: Elaine; Projeção: Fábio; Transmissão: Ana Paula', vagas: '', rot: gravaRot(ROT_BASE), link: '', mat: '', obs: '', sit: 'Publicada', rep: '' }];
const demoPedidos = () => [
  { id: 'Mp1', ped: 'Arte do culto da família', tipo: 'Post', prazo: fmt(soma(hoje, 3)), quem: 'Elaine', resp: '', det: 'Culto no domingo, às 18h30. Usar uma foto da igreja.', link: '', sit: 'Novo', em: fmt(soma(hoje, -1)) },
  { id: 'Mp2', ped: 'Vídeo de avisos da semana', tipo: 'Vídeo', prazo: fmt(soma(hoje, 5)), quem: 'Fábio', resp: 'Ana Paula', det: 'Até um minuto.', link: '', sit: 'Fazendo', em: fmt(soma(hoje, -4)) },
  { id: 'Mp3', ped: 'Convite do café de boas-vindas', tipo: 'Cartaz ou convite', prazo: fmt(soma(hoje, -6)), quem: 'Carla', resp: 'Diego', det: '', link: '', sit: 'Pronto', em: fmt(soma(hoje, -14)) }];
const demoEquip = () => [['Mesa de som digital', 'Som', 'Cabine', 'Funcionando', ''], ['Microfone sem fio 2', 'Som', 'Armário da cabine', 'Com defeito', 'Corta o som quando a pilha está fraca'], ['Projetor', 'Projeção', 'Templo', 'Funcionando', ''], ['Câmera principal', 'Imagem', 'Armário da cabine', 'Funcionando', '']].map(([nome, tipo, onde, sit, obs], i) => ({ id: 'Mq' + i, nome, tipo, onde, sit, obs, em: fmt(soma(hoje, -10)) }));
const demoTime = () => [['Ana Paula', 'Projeção, Transmissão, Fotografia', ''], ['Bruno', 'Som', ''], ['Carla', 'Transmissão', 'Som'], ['Diego', 'Câmera, Fotografia', ''], ['Elaine', 'Som', ''], ['Fábio', 'Projeção', '']].map(([nome, func, apr]) => ({ nome, func, apr }));
const D = { esc: demoEscalas(), res: [{ escala: 'Me1', nome: 'Bruno', resp: 'Confirmado', motivo: '' }, { escala: 'Me1', nome: 'Diego', resp: 'Não posso', motivo: 'Viagem' }], ped: demoPedidos(), equip: demoEquip(), conf: [{ escala: 'Me1', func: 'Som', feitos: 'Ligar a mesa primeiro e as caixas por último\nTestar cada microfone e instrumento', quem: 'Bruno', em: '' }] };
const eqTxt = (e, muda) => { e.equipe = LV.gravaEquipe(muda(LV.lerEquipe(e.equipe))); };
function demoAcao(q){
  const e = D.esc.find(x => x.id === q.escala), p = D.ped.find(x => x.id === q.id), r = (n, resp) => { D.res = D.res.filter(x => !(x.escala === q.escala && x.nome === n)); D.res.push({ escala: q.escala, nome: n, resp, motivo: '' }); };
  if (q.acao === 'midia_responder') r(q.nome, q.resposta);
  else if (q.acao === 'midia_assumir'){ if (q.de) eqTxt(e, l => l.map(x => fold(x.f) === fold(q.funcao) && fold(x.n) === fold(q.de) ? { ...x, n: q.nome } : x)); else { e.vagas = itens(e.vagas).filter(v => fold(v) !== fold(q.funcao)).join(', '); eqTxt(e, l => [...l, { f: q.funcao, n: q.nome }]); } r(q.nome, 'Confirmado'); }
  else if (q.acao === 'midia_marcar'){ let c = D.conf.find(x => x.escala === q.escala && fold(x.func) === fold(q.funcao)); if (!c) D.conf.push(c = { escala: q.escala, func: q.funcao, feitos: '' }); c.feitos = [...linhasDe(c.feitos).filter(i => i !== q.item), ...(q.feito ? [q.item] : [])].join('\n'); }
  else if (q.acao === 'midia_pedir') D.ped.push({ id: 'Mp' + Date.now(), ped: q.pedido, tipo: q.tipo, prazo: q.prazo, det: q.detalhes, quem: q.nome, resp: '', link: '', sit: 'Novo', em: fmt(hoje) });
  else if (q.acao === 'midia_pedido') Object.assign(p, q.op === 'pegar' ? { resp: q.nome, sit: 'Fazendo' } : { link: q.link, sit: 'Para aprovar' });
  else if (q.acao === 'midia_defeito') Object.assign(D.equip.find(x => x.id === q.id), { sit: 'Com defeito', obs: q.texto });
  return { ok: true };
}

/* =========================== SERVOS =========================== */
const S = { aba: '' };
const selo = (d, on) => `<span class="sv-d${on ? ' on' : ''}"><b>${pad(d.getDate())}</b>${MESES[d.getMonth()].slice(0,3)}</span>`;
const dados = () => window.SERVO.dados('midia');
const souEu = n => fold(n) === fold(window.APP.eu());
function telaServo(r){
  const fut = r.escalas.filter(e => dt(e.data) >= hoje).sort((a, b) => dt(a.data) - dt(b.data)), minhas = fut.filter(e => LV.lerEquipe(e.equipe).some(p => souEu(p.n)));
  const vagas = fut.flatMap(e => livresPara(r, e).map(v => ({ e, ...v })));
  const abas = [['minhas', 'Minhas escalas'], ['todas', 'Todas'], ['ped', 'Pedidos'], ...(r.daEquipe ? [['equ', 'Equipamentos'], ['ind', 'Não posso servir']] : [])];
  if (!abas.some(a => a[0] === S.aba)) S.aba = minhas.length ? 'minhas' : fut.length ? 'todas' : 'ped';
  const vazio = t => `<div class="card empty">${t}</div>`, cE = e => cartaoServo(r, e);
  const cV = vagas.length ? `<section class="card sv-s"><h2>Precisa de alguém</h2>${vagas.map(v => { const d = dt(v.e.data); return `<div class="sv-l">${selo(d)}<div><b>${esc(v.f)}</b><small>${DIAS[d.getDay()]}${v.e.hora ? ' · ' + esc(v.e.hora) : ''}${v.de ? ` · no lugar de ${esc(v.de)}` : ''}</small></div><button class="btn" data-ms-ass="${esc(v.e.id)}" data-f="${esc(v.f)}" data-de="${esc(v.de)}">Eu posso</button></div>`; }).join('')}</section>` : '';
  const c = S.aba === 'ped' ? servoPedidos(r) : S.aba === 'equ' ? servoEquip(r) : S.aba === 'ind' ? servoInd(r)
    : S.aba === 'minhas' ? cV + (minhas.map(cE).join('') || vazio(`Você não está em nenhuma escala publicada de ${esc(NOME)}.`)) : fut.map(cE).join('') || vazio('Nenhuma escala publicada ainda.');
  return `<div class="sv-h"><h1>${esc(NOME)}</h1></div><div class="row chips">${abas.map(([k, t]) => `<button class="chip" data-ms-aba="${k}" aria-pressed="${S.aba === k}">${t}${k === 'minhas' && minhas.length ? ` (${minhas.length})` : ''}</button>`).join('')}</div>${c}`;
}
/* funções que a pessoa pode cobrir: vagas abertas e colegas que avisaram que não podem */
function livresPara(r, e){
  const eq = LV.lerEquipe(e.equipe), sei = (r.minhasFuncoes || []).map(fold); if (!sei.length || eq.some(p => souEu(p.n)) || (r.indisp || []).some(x => dt(x.de) <= dt(e.data) && (dt(x.ate) || dt(x.de)) >= dt(e.data))) return [];
  const no = n => r.respostas.some(x => x.escala === e.id && fold(x.nome) === fold(n) && x.resp === 'Não posso');
  return [...itens(e.vagas).map(f => ({ f, de: '' })), ...eq.filter(p => no(p.n)).map(p => ({ f: p.f, de: p.n }))].filter(v => sei.includes(fold(v.f)));
}
function cartaoServo(r, e){
  const eq = LV.lerEquipe(e.equipe), d = dt(e.data), rs = n => r.respostas.find(x => x.escala === e.id && fold(x.nome) === fold(n)), meu = rs(window.APP.eu()), fs = eq.filter(p => souEu(p.n)).map(p => p.f), sou = fs.length > 0, li = http(e.link), ma = http(e.mat);
  return `<article class="card sv-s"><div class="sv-l">${selo(d, sou)}<div><b class="tt">${esc(e.culto || 'Culto')}</b><small>${DIAS[d.getDay()]}${e.hora ? ' · ' + esc(e.hora) : ''}${e.chega ? ` · Chegar às ${esc(e.chega)}` : ''}</small></div></div>
    ${sou ? `<div class="sv-c ${meu ? (meu.resp === 'Confirmado' ? 'ok' : 'no') : ''}"><span>${meu ? (meu.resp === 'Confirmado' ? '✓ Presença confirmada' : '✕ Você avisou que não pode') : `Você está em ${esc(fs.join(' e '))}. Pode servir?`}</span><div class="row">${meu?.resp !== 'Confirmado' ? `<button class="btn pri" data-ms-ok="${esc(e.id)}">Confirmar</button>` : ''}${meu?.resp !== 'Não posso' ? `<button class="btn" data-ms-no="${esc(e.id)}">Não posso</button>` : ''}</div></div>` : ''}
    ${sou && meu?.resp !== 'Não posso' ? fs.map(f => { const [a, t] = andamento(r.checklists, r.conferidos, e.id, f); return `<button class="lid" data-ms-ck="${esc(e.id)}" data-f="${esc(f)}"><span><b>Checklist de ${esc(f)}</b><small>${a === t ? 'Tudo conferido' : `${a} de ${t} itens conferidos`}</small></span><i>›</i></button>`; }).join('') : ''}
    ${e.rot ? `<button class="lid" data-ms-rot="${esc(e.id)}"><span><b>Roteiro do culto</b><small>${lerRot(e.rot).length} momentos${e.rep ? ` · ${LV.lerRep(e.rep).length} músicas` : ''}</small></span><i>›</i></button>` : ''}
    <div class="eq md-eq"><h3>Equipe</h3>${eq.map(p => { const x = rs(p.n); return `<p><span>${esc(p.f)}</span> <b>${souEu(p.n) ? `<mark>${esc(p.n)}</mark>` : esc(p.n)}</b> ${x ? (x.resp === 'Confirmado' ? '<em class="ok">confirmado</em>' : '<em class="no">não pode</em>') : ''}</p>`; }).join('')}${itens(e.vagas).map(f => `<p><span>${esc(f)}</span> <em class="no">falta alguém</em></p>`).join('')}</div>
    ${li || ma ? `<div class="row">${ma ? `<a class="btn" href="${esc(ma)}" target="_blank" rel="noopener">Slides e vídeos</a>` : ''}${li ? `<a class="btn" href="${esc(li)}" target="_blank" rel="noopener">Transmissão</a>` : ''}</div>` : ''}${e.obs ? `<p class="ro">${paras(e.obs)}</p>` : ''}</article>`;
}
const tagSit = p => `<span class="tag ${COR_SIT[sitP(p)]}">${sitP(p)}</span>`;
function servoPedidos(r){
  const l = r.pedidos.slice().sort((a, b) => fechado(a) - fechado(b) || (dt(a.prazo) || 9e15) - (dt(b.prazo) || 9e15));
  const bt = p => !r.daEquipe ? '' : sitP(p) === 'Novo' && !p.resp ? `<button class="btn" data-ms-peg="${esc(p.id)}">Vou fazer</button>` : souEu(p.resp) && ['Novo', 'Fazendo'].includes(sitP(p)) ? `<button class="btn pri" data-ms-ent="${esc(p.id)}">Entregar</button>` : '', lk = p => http(p.link);
  return `<section class="card sv-s md-n"><div><h2>Precisa de uma arte ou vídeo?</h2><p class="note">O pedido vai direto para a equipe de ${esc(NOME)}.</p></div><button class="btn pri" data-ms-novo>Fazer um pedido</button></section>` +
    (l.length ? `<section class="card sv-s"><h2>${r.daEquipe ? 'Pedidos' : 'Meus pedidos'}</h2>${l.map(p => `<div class="md-p"><div class="md-pt"><b>${esc(p.ped)}</b>${tagSit(p)}</div><small>${[p.tipo, p.prazo && `para ${p.prazo.slice(0,5)}`, r.daEquipe && p.quem && `pedido por ${p.quem}`, p.resp && `com ${p.resp}`].filter(Boolean).map(esc).join(' · ')}</small>${p.det ? `<p>${paras(p.det)}</p>` : ''}${bt(p) || lk(p) ? `<div class="row">${bt(p)}${lk(p) ? `<a class="btn" href="${esc(lk(p))}" target="_blank" rel="noopener">Abrir arquivo</a>` : ''}</div>` : ''}</div>`).join('')}</section>` : '<div class="card empty">Nenhum pedido por enquanto.</div>');
}
const servoEquip = r => r.equipamentos.length ? `<section class="card sv-s"><h2>Equipamentos</h2>${r.equipamentos.map(q => { const ok = fold(q.sit || 'funcionando') === 'funcionando'; return `<div class="sv-l"><div><b>${esc(q.nome)}</b><small>${ok ? esc(q.onde || 'Funcionando') : `${esc(q.sit)}${q.obs ? ': ' + esc(q.obs) : ''}`}</small></div>${ok ? `<button class="btn" data-ms-def="${esc(q.id)}">Avisar defeito</button>` : `<span class="tag am">${esc(q.sit)}</span>`}</div>`; }).join('')}</section>` : '<div class="card empty">Nenhum equipamento cadastrado ainda.</div>';
const servoInd = r => `<section class="card sv-s"><h2>Avisar que não posso</h2><form id="msInd" class="sv-f"><div class="sv-2"><label>De<input type="date" name="de" required></label><label>Até (opcional)<input type="date" name="ate"></label></div><label>Motivo (opcional, só a liderança vê)<input name="motivo" maxlength="200"></label><button class="btn pri">Salvar</button></form><p class="note">Vale para todos os ministérios em que você serve.</p></section>
  <section class="card sv-s"><h2>Datas já avisadas</h2>${(r.indisp || []).map(x => `<div class="sv-l"><div><b>${esc(x.de)}${x.ate && x.ate !== x.de ? ' a ' + esc(x.ate) : ''}</b><small>${esc(x.motivo || '')}</small></div><button class="btn" data-ms-lib="${esc(x.de)}" data-ate="${esc(x.ate)}">Remover</button></div>`).join('') || '<p class="note">Nenhuma.</p>'}</section>`;

/* checklist: marca na hora e grava em seguida, um item por vez */
let ckAberta = null, filaCk = Promise.resolve();
function pintaCk(){
  const { id, f } = ckAberta, r = dados(), c = checklist(r.checklists, f), fe = feitosDe(r.conferidos, id, f), [a, t] = andamento(r.checklists, r.conferidos, id, f);
  document.getElementById('msCk').innerHTML = `<p class="note">${a === t ? 'Tudo conferido. Bom culto!' : `${a} de ${t} itens conferidos`}</p><span class="evb"><i style="width:${t ? a / t * 100 : 0}%"></i></span>${FASES.filter(([k]) => c[k].length).map(([k, n]) => `<section><h3>${n}</h3>${c[k].map(i => `<label class="md-ck"><input type="checkbox" data-ck="${esc(i)}"${fe.includes(i) ? ' checked' : ''}><span>${esc(i)}</span></label>`).join('')}</section>`).join('')}`;
}
function marcaCk(item, feito){
  const { id, f } = ckAberta, r = dados(), poe = on => { let c = r.conferidos.find(x => x.escala === id && fold(x.func) === fold(f)); if (!c) r.conferidos.push(c = { escala: id, func: f, feitos: '' }); c.feitos = [...linhasDe(c.feitos).filter(i => i !== item), ...(on ? [item] : [])].join('\n'); if (ckAberta?.id === id && ckAberta.f === f && document.getElementById('msCk')) pintaCk(); };
  poe(feito);
  filaCk = filaCk.then(() => window.SERVO.api({ acao: 'midia_marcar', escala: id, funcao: f, item, feito })).then(x => { if (x.erro) throw new Error(x.erro); }).catch(e => { poe(!feito); window.APP.toast('Não salvou: ' + (e.message || 'sem conexão')); });
}
document.addEventListener('change', e => { if (e.target.dataset.ck && e.target.closest('#msCk')) marcaCk(e.target.dataset.ck, e.target.checked); });
document.getElementById('folha')?.addEventListener('close', () => { if (ckAberta){ ckAberta = null; window.APP.render(); } });
const min2 = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const F = { fecha: () => document.getElementById('folha').close(), envia: (b, q, ok) => window.SERVO.envia(b, q, ok, 'midia') };
document.addEventListener('click', e => {
  const g = k => e.target.closest(`#v-servo [data-ms-${k}]`), acha = id => dados().escalas.find(x => x.id === id); let b;
  if (b = g('aba')){ S.aba = b.dataset.msAba; window.APP.render(); document.querySelector('#v-servo [data-ms-aba][aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  else if (b = g('ok')) F.envia(b, { acao: 'midia_responder', escala: b.dataset.msOk, resposta: 'Confirmado' }, 'Presença confirmada.');
  else if (b = g('no')){ if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Toque de novo para avisar'; return; } F.envia(b, { acao: 'midia_responder', escala: b.dataset.msNo, resposta: 'Não posso' }, 'Avisado. Quem sabe a função já pode assumir.'); }
  else if (b = g('ass')){ if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Confirmar'; return; } F.envia(b, { acao: 'midia_assumir', escala: b.dataset.msAss, funcao: b.dataset.f, de: b.dataset.de }, 'Obrigado! Você entrou na escala.'); }
  else if (b = g('ck')){ window.APP.folha(`Checklist de ${esc(b.dataset.f)}`, '<div id="msCk" class="md-cks"></div>'); ckAberta = { id: b.dataset.msCk, f: b.dataset.f }; pintaCk(); document.getElementById('folha').scrollTop = 0; }
  else if (b = g('rot')) verRoteiro(acha(b.dataset.msRot));
  else if (g('novo')) window.APP.folha('Novo pedido', `<form id="msPed" class="sv-f"><label>O que você precisa?<input name="pedido" maxlength="120" required placeholder="Ex.: arte do culto de jovens"></label><label>Tipo<select name="tipo">${TIPOS.map(t => `<option>${t}</option>`).join('')}</select></label><label>Para quando?<input type="date" name="prazo" min="${min2()}" required></label><label>Detalhes<textarea name="detalhes" maxlength="1500" placeholder="Data, horário, local e o texto que precisa aparecer"></textarea></label><button class="btn pri">Enviar pedido</button></form>`);
  else if (b = g('peg')) F.envia(b, { acao: 'midia_pedido', op: 'pegar', id: b.dataset.msPeg }, 'Pedido com você.');
  else if (b = g('ent')) window.APP.folha('Entregar pedido', `<form id="msEnt" class="sv-f" data-id="${esc(b.dataset.msEnt)}"><p class="note">A liderança confere e libera.</p><label>Link do arquivo (Drive, Canva, YouTube)<input type="url" name="link" required placeholder="https://"></label><button class="btn pri">Enviar para aprovação</button></form>`);
  else if (b = g('def')) window.APP.folha('Avisar defeito', `<form id="msDef" class="sv-f" data-id="${esc(b.dataset.msDef)}"><label>O que aconteceu?<textarea name="texto" maxlength="400" required></textarea></label><button class="btn pri">Avisar a liderança</button></form>`);
  else if (b = g('lib')) F.envia(b, { acao: 'disponivel', de: b.dataset.msLib, ate: b.dataset.ate }, 'Data removida.');
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!/^ms(Ped|Ent|Def|Ind)$/.test(f.id)) return; e.preventDefault();
  const v = Object.fromEntries(new FormData(f)), b = f.querySelector('button');
  if (f.id === 'msEnt' && !http(v.link)) return window.APP.toast('O link precisa começar com http.');
  const [q, ok] = { msPed: () => [{ acao: 'midia_pedir', pedido: v.pedido, tipo: v.tipo, prazo: isoBr(v.prazo), detalhes: v.detalhes }, 'Pedido enviado para a equipe.'], msEnt: () => [{ acao: 'midia_pedido', op: 'entregar', id: f.dataset.id, link: v.link }, 'Enviado para aprovação.'], msDef: () => [{ acao: 'midia_defeito', id: f.dataset.id, texto: v.texto }, 'A liderança já pode ver o defeito.'], msInd: () => [{ acao: 'indisponivel', de: isoBr(v.de), ate: isoBr(v.ate) || isoBr(v.de), motivo: v.motivo }, 'Data avisada.'] }[f.id]();
  await F.envia(b, q, ok); if (f.id !== 'msInd' && b.disabled) F.fecha(); /* em caso de erro o botão volta e o que foi escrito continua ali */
});
window.MIDIA = { NOME, tela: telaServo, limpa: () => { S.aba = ''; ckAberta = null; }, demoAcao,
  demoServo: () => ({ escalas: D.esc.map(e => ({ ...e })), respostas: D.res.slice(), pedidos: D.ped.map(p => ({ ...p })), equipamentos: D.equip.map(q => ({ ...q })), checklists: [], conferidos: D.conf.map(c => ({ ...c })), daEquipe: true, minhasFuncoes: itens(demoTime().find(p => souEu(p.nome))?.func || 'Fotografia') }) };

/* =========================== ADMINISTRADOR E LÍDER =========================== */
const T = (titulo, cols) => ({ titulo, cols: cols.map(([k, l]) => [k, l, [fold(l)]]) });
const ABAS = {
  mesc: T('Mídia - Escalas', [['id','ID'],['data','Data'],['hora','Horário'],['culto','Culto'],['chega','Chegada'],['equipe','Equipe'],['vagas','Vagas'],['rot','Roteiro'],['mat','Slides e vídeos'],['link','Transmissão'],['obs','Observações'],['sit','Situação']]),
  mres: T('Mídia - Respostas', [['escala','Escala'],['nome','Nome'],['resp','Resposta'],['motivo','Motivo'],['em','Respondido em']]),
  mequ: T('Mídia - Equipe', [['nome','Nome'],['func','Funções'],['apr','Aprendendo'],['obs','Observações']]),
  mchk: T('Mídia - Checklists', [['func','Função'],['antes','Antes'],['durante','Durante'],['depois','Depois']]),
  mcon: T('Mídia - Conferências', [['escala','Escala'],['func','Função'],['feitos','Itens conferidos'],['quem','Quem conferiu'],['em','Atualizado em']]),
  mped: T('Mídia - Pedidos', [['id','ID'],['ped','Pedido'],['tipo','Tipo'],['prazo','Prazo'],['quem','Quem pediu'],['resp','Responsável'],['det','Detalhes'],['link','Link'],['sit','Situação'],['em','Pedido em']]),
  mequip: T('Mídia - Equipamentos', [['id','ID'],['nome','Equipamento'],['tipo','Tipo'],['onde','Onde fica'],['sit','Situação'],['obs','Observações'],['em','Atualizado em']])
};
const ICONE = window.APP?.IC?.midia || '';
(window.ATRIO_MODULOS ||= []).push({ id: 'midia', abas: ABAS, nav: [['g-midia', NOME, ICONE, 'Ministérios']],
  demo(ST){ const linhas = (k, l) => ST[ABAS[k].titulo].push(...l.map(o => ABAS[k].cols.map(([c]) => o[c] ?? ''))); linhas('mesc', demoEscalas()); linhas('mres', D.res); linhas('mequ', demoTime()); linhas('mped', demoPedidos()); linhas('mequip', demoEquip()); linhas('mcon', D.conf); },
  iniciar: G => admin(G) });

function admin(G){
  const { APP, IC, $, db, st, app, cab, lnk, avisoAbas, formulario, salvar, apagarReg, acharA, toDate, fmtD, isoD, zap, fone, primeiro, lista, toast, api, carregar, incluirMuitos, mesPub, nomesArea } = G;
  const md = st.md = { aba: 'esc', y: 0, m: 0 };
  const L = k => db.abas[k] || [], chv = r => `${esc(r._aba)}:${r._linha}`, minha = a => /midia|audiovisual|sonoplast|projec|transmiss|\bsom\b/.test(fold(a)) || fold(a) === fold(NOME);
  const novoId = p => p + Date.now().toString(36) + 'x' + Math.random().toString(36).slice(2, 5);
  const waTexto = t => 'https://wa.me/?text=' + encodeURIComponent(t);
  const nl = r => Object.fromEntries(ABAS[r._k].cols.map(([c]) => [c, r[c]]));

  /* ---------- leitura ---------- */
  const eqDe = e => LV.lerEquipe(e.equipe), escalas = () => L('mesc').map(r => ({ ...r, r, d: toDate(r.data), pub: fold(r.sit) === 'publicada' })).filter(e => e.d).sort((a, b) => a.d - b.d);
  const respDe = (id, n) => L('mres').find(r => r.escala === id && fold(r.nome) === fold(n));
  const repDe = e => { const l = L('lesc').filter(x => fold(x.sit) === 'publicada' && +toDate(x.data) === +e.d); return String((l.find(x => (x.hora || '') === (e.hora || '')) || (l.length === 1 ? l[0] : null))?.rep || ''); };
  /* as funções de cada culto são as linhas da área de mídia na escala do mês */
  const daEscala = m => (m?.areas || []).filter(a => minha(a.nome)).flatMap(a => a.roles.map(([k, lab]) => ({ f: lab || a.nome, k: a.id + '.' + k })));
  let doMes = [];
  const padrao = m => { const l = [...new Set(daEscala(m).map(x => x.f))]; if (l.length) doMes = l; return C.MIDIA_FUNCOES || (l.length ? l : doMes.length ? doMes : ['Som', 'Projeção', 'Transmissão', 'Câmera', 'Iluminação', 'Fotografia']); };
  const funcoes = () => { const m = new Map(); for (const f of [...padrao(null), ...L('mequ').flatMap(r => [...lista(r.func), ...lista(r.apr)]), ...L('mchk').map(r => String(r.func))]) if (f && !m.has(fold(f))) m.set(fold(f), f); return [...m.values()]; };
  const emOutra = (m, d, n) => { const c = m?.cultos.find(c => +c.data === +d); return c ? m.areas.filter(a => !minha(a.nome) && nomesArea(a, c).some(x => fold(x) === fold(n))).map(a => a.nome) : []; };
  const vezes = (n, d, extra = []) => [...escalas(), ...extra].filter(x => Math.abs(x.d - d) < 45 * 864e5 && eqDe(x).some(p => fold(p.n) === fold(n))).length;
  const perto = (n, d, extra = []) => Math.min(999, ...[...escalas(), ...extra].filter(x => +x.d !== +d && eqDe(x).some(p => fold(p.n) === fold(n))).map(x => Math.abs(x.d - d) / 864e5));
  /* quem sabe a função e está livre: primeiro quem serviu menos, depois quem descansou mais */
  const livres = (f, d, m, eq, extra, sai) => L('mequ').filter(q => lista(q.func).some(x => fold(x) === fold(f)) && !eq.some(p => fold(p.n) === fold(q.nome)) && fold(q.nome) !== fold(sai) && !G.foraEm(q.nome, d) && !emOutra(m, d, q.nome).length).map(q => ({ n: String(q.nome), v: vezes(q.nome, d, extra), p: perto(q.nome, d, extra) })).sort((a, b) => a.v - b.v || b.p - a.p);
  const levar = (data, eq) => G.levarParaEscala(data, eq, minha);
  async function salvarEsc(r, o){
    await salvar('mesc', r, o); if (fold(o.sit) !== 'publicada') return 'Rascunho salvo. Os servos ainda não veem.';
    try { const f = await levar(o.data, eqDe(o)); return f.length ? `Publicada. Sem linha na escala do mês: ${f.join(', ')}.` : 'Escala publicada para todos os servos.'; } catch (e) { return 'Publicada para os servos, mas não atualizei a escala do mês: ' + e.message; }
  }
  const textoEsc = e => [`*${NOME.toUpperCase()} · ${DIAS[e.d.getDay()].toUpperCase()} ${fmtD(e.d).slice(0,5)}*${e.hora ? ' às ' + e.hora : ''}`, e.culto, e.chega && `Chegar às ${e.chega}`, '', ...eqDe(e).map(p => `${p.f}: ${p.n}`), ...itens(e.vagas).map(f => `${f}: *falta alguém*`), e.obs ? `\n${e.obs}` : '', `\nConfirme sua presença e veja o roteiro e a checklist: ${location.origin}/#midia`].filter((x, i) => x || i === 3).join('\n');

  /* ---------- telas ---------- */
  const ABM = [['esc', 'Escala'], ['ped', 'Pedidos'], ['chk', 'Checklists'], ['equip', 'Equipamentos'], ['equ', 'Equipe']];
  const diaB = (d, on) => `<span class="dl${on ? ' on' : ''}"><b>${pad(d.getDate())}</b>${DIAS[d.getDay()].slice(0,3)}</span>`;
  async function tela(){
    if (!whats.size) carregaWhats();
    if (!md.y){ const d = G.ANO > hoje.getFullYear() && hoje.getMonth() === 11 && hoje.getDate() > 24 ? new Date(G.ANO, 0, 1) : hoje; md.y = d.getFullYear(); md.m = d.getMonth(); }
    const bt = { esc: ['mesc', 'Nova escala'], ped: ['mped', 'Novo pedido'], chk: ['mchk', 'Nova função'], equip: ['mequip', 'Novo equipamento'], equ: ['mequ', 'Adicionar à equipe'] }[md.aba];
    const topo = cab(esc(NOME), '', `<button class="btn pri" data-mn="${bt[0]}">${IC.mais}${bt[1]}</button>`) + avisoAbas() + `<div class="flt"><div class="seg" role="group" aria-label="Partes do ministério">${ABM.map(([k, t]) => `<button data-maba="${k}" aria-pressed="${md.aba === k}">${t}</button>`).join('')}</div>${md.aba === 'esc' ? `<div class="mnv"><button data-mm="-1" aria-label="Mês anterior">‹</button><b>${MESES[md.m]} ${md.y}</b><button data-mm="1" aria-label="Próximo mês">›</button></div>` : ''}</div>`;
    await { esc: tEsc, ped: tPed, chk: tChk, equip: tEquip, equ: tEqu }[md.aba](topo);
    document.querySelector('#gSide a[aria-current]')?.scrollIntoView?.({ block: 'center' }); app().querySelector('.seg [aria-pressed=true]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }
  const noMes = d => d.getFullYear() === md.y && d.getMonth() === md.m;
  const semEscala = m => (m?.cultos || []).filter(c => !escalas().some(e => +e.d === +c.data));
  async function tEsc(topo){
    const k = `${md.y}-${md.m}`, m = await mesPub(md.y, md.m); if (st.v !== 'g-midia' || md.aba !== 'esc' || k !== `${md.y}-${md.m}`) return; padrao(m);
    const es = escalas().filter(e => noMes(e.d)), sem = semEscala(m), fut = sem.filter(c => c.data >= hoje), rasc = es.filter(e => !e.pub && e.d >= hoje);
    const it = [...es.map(e => ({ d: e.d, h: cartao(e, m) })), ...sem.map(c => { const n = m.areas.filter(a => minha(a.nome)).flatMap(a => nomesArea(a, c)); return { d: c.data, h: `<article class="gcard lvs">${diaB(c.data)}<div class="tx"><b>${esc(c.tipo)}</b><small>${n.length ? 'Na planilha: ' + esc(n.join(', ')) : 'Ainda sem escala'}</small></div><button class="btn" data-menovo="${fmtD(c.data)}">Montar</button></article>` }; })].sort((a, b) => a.d - b.d);
    const auto = fut.length > 1 || rasc.length > 1 ? `<section class="gcard md-n"><div><h2>${fut.length > 1 ? `${fut.length} cultos sem escala` : `${rasc.length} rascunhos para publicar`}</h2><p class="note">${fut.length > 1 ? 'O app reveza a equipe e respeita quem não pode. Você confere antes de publicar.' : 'Confira as escalas abaixo e publique todas de uma vez.'}</p></div>${fut.length > 1 ? '<button class="btn pri" data-mauto>Montar o mês</button>' : '<button class="btn pri" data-mpubt>Publicar todas</button>'}</section>` : '';
    app().innerHTML = topo + auto + (it.map(i => i.h).join('') || '<div class="gcard vazio">Nenhum culto neste mês. Use “Nova escala” para criar uma.</div>');
  }
  function cartao(e, m){
    const eq = eqDe(e), rs = p => respDe(e.id, p.n)?.resp, conf = eq.filter(p => rs(p) === 'Confirmado').length, k = chv(e), falta = eq.filter(p => !rs(p));
    const av = eq.flatMap(p => [!rs(p) && G.foraEm(p.n, e.d) && `${p.n} avisou que não pode nesta data`]).filter(Boolean), dup = eq.map(p => [p.n, emOutra(m, e.d, p.n)]).filter(x => x[1].length).map(([n, a]) => `${n} (${a.join(', ')})`);
    const fs = [...new Set(eq.map(p => p.f))].map(f => andamento(L('mchk'), L('mcon'), e.id, f)), ok = fs.reduce((s, x) => s + x[0], 0), tot = fs.reduce((s, x) => s + x[1], 0), passou = e.d < hoje;
    return `<article class="gcard lve"><header>${diaB(e.d, 1)}<div class="tx"><b>${esc(e.culto || 'Culto')}</b><small>${[e.hora, e.chega && `chegar às ${e.chega}`].filter(Boolean).map(esc).join(' · ')}</small></div>${e.pub ? `<span class="tag ${conf && conf === eq.length ? 'ok' : 'az'}">${conf} de ${eq.length} confirmados</span>` : '<span class="tag am">Rascunho</span>'}</header>
      ${av.length ? `<div class="aviso">${av.map(esc).join('<br>')}</div>` : ''}${dup.length ? `<details class="dmais"><summary>${dup.length > 1 ? `${dup.length} pessoas servem` : '1 pessoa serve'} em outra área neste culto</summary><p class="note">${dup.map(esc).join('<br>')}</p></details>` : ''}<div class="g2"><div><h3>Equipe</h3>${eq.map(p => `<p><span>${esc(p.f)}</span><b>${esc(p.n)}</b>${!e.pub ? '' : rs(p) === 'Confirmado' ? '<em class="up">✓ confirmado</em>' : rs(p) ? (passou ? '<em class="dn">✕ não pôde</em>' : `<button class="lk dn" data-mtroca="${k}" data-f="${esc(p.f)}" data-de="${esc(p.n)}">Não pode. Trocar</button>`) : '<em>aguardando</em>'}</p>`).join('')}${passou ? '' : itens(e.vagas).map(f => `<p><span>${esc(f)}</span><button class="lk dn" data-mtroca="${k}" data-f="${esc(f)}" data-de="">Escolher pessoa</button></p>`).join('')}</div>
      <div><h3>Para o culto</h3><p><button class="lk" data-mrot="${k}">${e.rot ? 'Ver roteiro' : 'Criar roteiro'}</button></p><p><button class="lk" data-mcon="${k}">Checklist: ${ok} de ${tot}</button></p></div></div>${e.obs ? `<p class="ro">${paras(e.obs)}</p>` : ''}
      <div class="row">${e.pub ? '' : `<button class="btn pri" data-mepub="${k}">Publicar</button>`}<button class="btn" data-ed="mesc:${k}">Editar</button>${e.pub ? lnk(waTexto(textoEsc(e)), 'Enviar', 'bz') : ''}${e.pub && falta.length && !passou ? `<button class="btn" data-mlemb="${k}">Lembrar quem não respondeu</button>` : ''}<button class="btn" data-mecop="${k}">Copiar para outra data</button></div></article>`;
  }
  const atrasado = p => !fechado(p) && toDate(p.prazo) && toDate(p.prazo) < hoje;
  function tPed(topo){
    const l = L('mped').slice().sort((a, b) => (toDate(a.prazo) || 9e15) - (toDate(b.prazo) || 9e15)), ab = l.filter(p => !fechado(p)), fe = l.filter(fechado).reverse();
    const li = p => { const k = chv(p), s = sitP(p), lk = http(p.link), d = toDate(p.prazo); return `<article class="gcard md-p"><div class="md-pt"><b>${esc(p.ped)}</b>${tagSit(p)}</div><small${atrasado(p) ? ' class="kd-al"' : ''}>${[p.tipo, d && `${atrasado(p) ? 'atrasado, era para' : 'para'} ${fmtD(d).slice(0,5)}`].filter(Boolean).map(esc).join(' · ')}</small><small>${[p.quem && `Pedido por ${p.quem}`, p.resp ? `com ${p.resp}` : !fechado(p) && 'sem responsável'].filter(Boolean).map(esc).join(' · ')}</small>${p.det ? `<p>${paras(p.det)}</p>` : ''}
      <div class="row">${s === 'Para aprovar' ? `<button class="btn pri" data-mpsit="${k}" data-s="Pronto">Aprovar</button><button class="btn" data-mpsit="${k}" data-s="Fazendo">Pedir ajuste</button>` : ''}${lk ? `<a class="btn" href="${esc(lk)}" target="_blank" rel="noopener">Abrir arquivo</a>` : ''}<button class="btn" data-ed="mped:${k}">${!fechado(p) && !p.resp ? 'Escolher responsável' : 'Editar'}</button>${s === 'Pronto' && p.quem ? lnk(waPed(p), 'Avisar quem pediu', 'bz') : ''}</div></article>`; };
    app().innerHTML = topo + (ab.map(li).join('') || '<div class="gcard vazio">Nenhum pedido aberto. Os servos fazem pedidos de arte e vídeo pelo app e eles aparecem aqui.</div>') + (fe.length ? `<details class="dmais"><summary>Encerrados (${fe.length})</summary><div class="kd-g">${fe.slice(0, 40).map(li).join('')}</div></details>` : '');
  }
  let whats = new Map(); const carregaWhats = async () => { try { whats = new Map((await G.lerPessoas()).map(p => [fold(p.nome), p.whats])); } catch {} };
  const telDe = n => whats.get(fold(n)) || L('membros').find(m => fold(m.nome) === fold(n))?.whats || '';
  const waPara = (n, t) => fone(telDe(n)) ? zap(telDe(n), t) : waTexto(t);
  const waPed = p => waPara(p.quem, `Olá, ${primeiro(p.quem)}! Seu pedido para a ${NOME} está pronto: ${p.ped}.${http(p.link) ? '\n' + http(p.link) : ''}`);
  function tChk(topo){
    const usadas = funcoes();
    app().innerHTML = topo + `<section class="gcard"><h2>Checklist de cada função</h2><p class="note">Quem está na escala marca os itens pelo celular.</p>${usadas.map(f => { const c = checklist(L('mchk'), f), n = FASES.reduce((s, [k]) => s + c[k].length, 0); return `<button class="lid" data-mck="${esc(f)}"><span><b>${esc(f)}</b><small>${n} ${n === 1 ? 'item' : 'itens'}</small></span><i>›</i></button>`; }).join('')}</section>`;
  }
  const okEq = q => fold(q.sit || 'funcionando') === 'funcionando';
  function tEquip(topo){
    const l = L('mequip').slice().sort((a, b) => okEq(a) - okEq(b) || String(a.nome).localeCompare(b.nome, 'pt')), g = [['Precisam de atenção', l.filter(q => !okEq(q))], ['Funcionando', l.filter(okEq)]].filter(x => x[1].length);
    app().innerHTML = topo + (g.map(([t, qs]) => `<section class="gcard"><h2>${t}<span class="ct">${qs.length}</span></h2>${qs.map(q => `<div class="li"><div class="tx"><b>${esc(q.nome)}</b><small>${[q.tipo, q.onde].filter(Boolean).map(esc).join(' · ')}</small>${okEq(q) ? '' : `<small class="kd-al">${esc(q.sit)}${q.obs ? ': ' + esc(q.obs) : ''}</small>`}</div><button class="bl" data-ed="mequip:${chv(q)}">Editar</button></div>`).join('')}</section>`).join('') || '<div class="gcard vazio">Cadastre microfones, câmeras, projetor e computadores. A equipe avisa defeitos pelo celular.</div>');
  }
  function tEqu(topo){
    const l = L('mequ').slice().sort((a, b) => String(a.nome).localeCompare(b.nome, 'pt')), n = new Map(l.map(p => [p, escalas().filter(e => Math.abs(e.d - hoje) < 60 * 864e5 && eqDe(e).some(x => fold(x.n) === fold(p.nome))).length])), mx = Math.max(1, ...n.values()), ind = L('lind').filter(x => (toDate(x.ate) || toDate(x.de)) >= hoje && l.some(p => fold(p.nome) === fold(x.nome))).sort((a, b) => toDate(a.de) - toDate(b.de));
    app().innerHTML = topo + `<div class="g2 g21"><section class="gcard"><h2>Equipe<span class="n so-pc">escalas em 120 dias (60 antes e 60 depois de hoje)</span></h2>${l.map(p => `<div class="li"><i class="av2">${esc(G.iniciais(p.nome))}</i><div class="tx"><b>${esc(p.nome)}</b><small>${esc(p.func || 'Sem função')}</small>${p.apr ? `<small>Aprendendo: ${esc(p.apr)}</small>` : ''}</div><div class="barra so-pc" style="--w:${n.get(p) / mx * 100}%;--c:var(--pri);width:110px"><span></span><b>${n.get(p)}</b><i></i></div><button class="bl" data-ed="mequ:${chv(p)}">Editar</button></div>`).join('') || '<p class="vazio">Ninguém na equipe ainda. Com a equipe aqui, o app monta a escala sozinho.</p>'}<div class="row" style="margin-top:14px"><button class="btn" data-mn="traz">Trazer da escala e da lista de pessoas</button></div></section>
      <section class="gcard"><h2>Não podem servir</h2>${ind.map(x => `<div class="li"><div class="tx"><b>${esc(x.nome)}</b><small>${fmtD(toDate(x.de)).slice(0,5)}${x.ate && +toDate(x.ate) !== +toDate(x.de) ? ' a ' + fmtD(toDate(x.ate)).slice(0,5) : ''}</small></div></div>`).join('') || '<p class="vazio">Nenhuma data avisada.</p>'}</section></div>`;
  }

  /* ---------- automações ---------- */
  const rotAnterior = d => { const l = escalas().filter(e => e.rot && e.d < d); return (l.filter(e => e.d.getDay() === d.getDay()).at(-1) || l.at(-1)); };
  async function montarMes(){
    if (!L('mequ').length) throw new Error('cadastre a equipe primeiro, na aba Equipe.');
    const m = await mesPub(md.y, md.m), novos = [], cs = semEscala(m).filter(c => c.data >= hoje); let vagas = 0;
    for (const c of cs){
      const pl = daEscala(m), eq = (pl.length ? pl.map(x => ({ f: x.f, n: c.slots[x.k] || '' })) : padrao(m).map(f => ({ f, n: '' })));
      /* primeiro as funções com menos gente disponível */
      for (const p of eq.filter(p => !p.n).map(p => [p, livres(p.f, c.data, m, eq, novos).length]).sort((a, b) => a[1] - b[1]).map(x => x[0])) p.n = livres(p.f, c.data, m, eq, novos)[0]?.n || '';
      const a = rotAnterior(c.data), v = eq.filter(p => !p.n).map(p => p.f); vagas += v.length;
      novos.push({ id: novoId('M') + novos.length, d: c.data, data: fmtD(c.data), hora: a?.d.getDay() === c.data.getDay() ? a.hora : '', chega: a?.d.getDay() === c.data.getDay() ? a.chega : '', culto: c.tipo, equipe: LV.gravaEquipe(eq), vagas: v.join(', '), rot: a?.rot || gravaRot(ROT_BASE), sit: 'Rascunho' });
    }
    await incluirMuitos('mesc', novos.map(({ d, ...o }) => o)); await carregar(true);
    toast(`${novos.length} rascunhos criados.${vagas ? ` ${vagas} ${vagas > 1 ? 'funções ficaram' : 'função ficou'} sem ninguém livre.` : ''}`); G.render();
  }
  async function publicarTodas(){ const ids = escalas().filter(e => !e.pub && e.d >= hoje && noMes(e.d) && eqDe(e).length).map(e => e.id); let n = 0, ult = '';
    for (const id of ids){ const r = L('mesc').find(x => x.id === id); if (r){ ult = await salvarEsc(r, { ...nl(r), sit: 'Publicada' }); n++; } } toast(n > 1 ? `${n} escalas publicadas.${/não atualizei|Sem linha/.test(ult) ? ' ' + ult : ''}` : ult || 'Nenhum rascunho com equipe.'); G.render(); }
  async function trocar(r, f, de){
    const e = escalas().find(x => x.id === r.id), m = await mesPub(e.d.getFullYear(), e.d.getMonth()), l = livres(f, e.d, m, eqDe(e), [], de);
    APP.folha(de ? `Quem fica no lugar de ${esc(primeiro(de))}?` : `Quem fica em ${esc(f)}?`, `<p class="note">${l.length ? `Livres em ${fmtD(e.d).slice(0,5)} e que sabem ${esc(f)}. Quem serviu menos vem primeiro.` : `Ninguém livre com a função ${esc(f)}. Escolha outra pessoa em Editar.`}</p><div class="kd-q">${l.map(x => `<button class="btn" data-mtr="${chv(r)}" data-id="${esc(e.id)}" data-f="${esc(f)}" data-de="${esc(de)}" data-n="${esc(x.n)}">${esc(x.n)} · ${x.v ? `${x.v} ${x.v > 1 ? 'escalas' : 'escala'}` : 'sem escala'}</button>`).join('')}</div>`);
  }
  async function fazTroca(b){
    const { id, f, de, n } = b.dataset, r = L('mesc').find(x => x.id === id); let eq = eqDe(r), vagas = itens(r.vagas);
    if (de) eq = eq.map(p => fold(p.f) === fold(f) && fold(p.n) === fold(de) ? { ...p, n } : p); else { vagas = vagas.filter(v => fold(v) !== fold(f)); eq.push({ f, n }); }
    b.disabled = true; const t = await salvarEsc(r, { ...nl(r), equipe: LV.gravaEquipe(eq), vagas: vagas.join(', ') }), e = escalas().find(x => x.id === id); G.render();
    APP.folha(`${esc(primeiro(n))} entrou na escala`, `<p class="note">${esc(t)}</p><div class="fl"><a href="${esc(waPara(n, convite(e, n)))}" target="_blank" rel="noopener">${IC.zap}Avisar ${esc(primeiro(n))}</a></div>`);
  }
  const convite = (e, n) => `Olá, ${primeiro(n)}! Você está na escala de ${NOME} em ${DIAS[e.d.getDay()].toLowerCase()}, ${fmtD(e.d).slice(0,5)}${e.hora ? ' às ' + e.hora : ''}: ${eqDe(e).filter(p => fold(p.n) === fold(n)).map(p => p.f).join(' e ')}.${e.chega ? ` Chegar às ${e.chega}.` : ''} Você pode confirmar? ${location.origin}/#midia`;
  function lembrar(r){ const e = escalas().find(x => x.id === r.id), l = [...new Set(eqDe(e).filter(p => !respDe(e.id, p.n)).map(p => p.n))]; APP.folha('Ainda não responderam', `<div class="fl">${l.map(n => `<a href="${esc(waPara(n, convite(e, n)))}" target="_blank" rel="noopener">${IC.zap}${esc(n)}</a>`).join('')}</div>`); }
  function conferencia(r){ const e = escalas().find(x => x.id === r.id); APP.folha('Checklist do culto', `<div class="md-cks">${[...new Set(eqDe(e).map(p => p.f))].map(f => { const c = checklist(L('mchk'), f), fe = feitosDe(L('mcon'), e.id, f), t = FASES.flatMap(([k]) => c[k]); return `<section><h3>${esc(f)} · ${t.filter(i => fe.includes(i)).length} de ${t.length}</h3>${t.map(i => `<p class="md-i${fe.includes(i) ? ' on' : ''}">${fe.includes(i) ? '✓' : '○'} ${esc(i)}</p>`).join('')}</section>`; }).join('')}</div>`); }
  document.addEventListener('click', e => { const b = e.target.closest('#folhaC [data-mtr]'); if (b && !b.disabled) fazTroca(b).catch(er => { b.disabled = false; toast('Não trocou: ' + er.message); }); });

  /* ---------- formulários ---------- */
  const fEqu = r => APP.pessoas().then(async ps => { await mesPub(md.y || G.ANO, md.m || 0).then(padrao).catch(() => {}); formulario({ titulo: r ? 'Editar pessoa' : 'Adicionar à equipe', nota: 'Use o mesmo nome da escala. É assim que o servo vê a própria escala.', valores: r || {},
    campos: [{ k: 'nome', l: 'Nome', req: 1, list: ps }, { k: 'func', l: 'Funções que já faz sozinho', t: 'checks', o: funcoes() }, { k: 'apr', l: 'Está aprendendo', t: 'checks', o: funcoes() }, { k: 'obs', l: 'Observações' }],
    onSalvar: async o => { o.nome = LV.limpo(o.nome); const ja = lista(o.func).map(fold); o.apr = lista(o.apr).filter(f => !ja.includes(fold(f))).join(', '); if (L('mequ').some(x => x._linha !== r?._linha && fold(x.nome) === fold(o.nome))) throw new Error('essa pessoa já está na equipe.'); await salvar('mequ', r, o); toast('Equipe atualizada.'); }, onApagar: r && apagarReg(r) }); });
  async function traz(){
    const p = new Map(), poe = (n, f) => { const x = p.get(fold(n)) || { nome: n, f: new Set() }; if (f) x.f.add(f); p.set(fold(n), x); };
    for (let i = 0; i < 12; i++){ const m = await mesPub(G.ANO, i); if (m) for (const c of m.cultos) for (const x of daEscala(m)) if (c.slots[x.k]) poe(c.slots[x.k], x.f); }
    for (const x of await G.lerPessoas()) if (lista(x.mins).some(minha)) poe(x.nome);
    const novos = [...p.values()].filter(x => !L('mequ').some(q => fold(q.nome) === fold(x.nome)));
    if (!novos.length){ toast(p.size ? 'Todos já estão na equipe.' : 'Ninguém está escalado nem marcado neste ministério ainda.'); return G.render(); }
    await incluirMuitos('mequ', novos.map(x => ({ nome: x.nome, func: [...x.f].join(', ') }))); await carregar(true); toast(`${novos.length} ${novos.length > 1 ? 'pessoas adicionadas' : 'pessoa adicionada'}. Confira as funções de cada uma.`); G.render();
  }
  function fChk(r, f = ''){
    const c = r ? checklist([r], r.func) : f ? checklist(L('mchk'), f) : null; r ||= c?.r || null;
    formulario({ titulo: f || r ? `Checklist de ${f || r.func}` : 'Nova função', nota: 'Um item por linha.', valores: { func: f || r?.func || '', ...Object.fromEntries(FASES.map(([k]) => [k, (c?.[k] || []).join('\n')])) },
      campos: [...(f || r ? [] : [{ k: 'func', l: 'Função', req: 1 }]), ...FASES.map(([k, l]) => ({ k, l, t: 'area' }))],
      onSalvar: async o => { o.func = LV.limpo(f || r?.func || o.func).replace(/[:,]/g, ' ').trim(); if (!r && L('mchk').some(x => fold(x.func) === fold(o.func))) throw new Error('essa função já existe.'); for (const [k] of FASES) o[k] = [...new Set(linhasDe(o[k]).map(i => i.slice(0, 200)))].join('\n'); await salvar('mchk', r, o); toast('Checklist salva.'); }, onApagar: r && apagarReg(r) });
    if (r) $('gFrm').querySelector('[data-apagar]').textContent = 'Voltar ao padrão';
  }
  const fPed = r => formulario({ titulo: r ? 'Editar pedido' : 'Novo pedido', valores: r ? { ...r, sit: sitP(r) } : { sit: 'Novo' },
    campos: [{ k: 'ped', l: 'Pedido', req: 1 }, { k: 'tipo', l: 'Tipo', t: 'select', o: TIPOS, meia: 1 }, { k: 'prazo', l: 'Para quando', t: 'date', meia: 1 }, { k: 'resp', l: 'Responsável', list: L('mequ').map(x => String(x.nome)), meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: SITS, meia: 1 }, { k: 'quem', l: 'Quem pediu' }, { k: 'det', l: 'Detalhes', t: 'area' }, { k: 'link', l: 'Link do arquivo', t: 'url' }],
    onSalvar: async o => { if (o.link && !http(o.link)) throw new Error('o link precisa começar com http.'); if (!r){ o.id = novoId('P'); o.em = fmtD(hoje); } if (o.resp && o.sit === 'Novo') o.sit = 'Fazendo'; await salvar('mped', r, o); toast('Pedido salvo.'); }, onApagar: r && apagarReg(r) });
  const fEquip = r => formulario({ titulo: r ? 'Editar equipamento' : 'Novo equipamento', valores: r || { sit: 'Funcionando' },
    campos: [{ k: 'nome', l: 'Equipamento', req: 1 }, { k: 'tipo', l: 'Tipo', t: 'select', o: ['Som', 'Projeção', 'Imagem', 'Iluminação', 'Computador', 'Cabos e pilhas', 'Outro'], meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Funcionando', 'Com defeito', 'No conserto', 'Emprestado', 'Precisa comprar'], meia: 1 }, { k: 'onde', l: 'Onde fica' }, { k: 'obs', l: 'Observações', t: 'area' }],
    onSalvar: async o => { if (!r) o.id = novoId('Q'); o.em = fmtD(hoje); await salvar('mequip', r, o); toast('Equipamento salvo.'); }, onApagar: r && apagarReg(r) });

  async function fEsc(r, pre = {}){
    const e = r || pre, ps = await APP.pessoas(), nomes = [...new Set([...L('mequ').map(x => String(x.nome)), ...ps])]; let m = null, c = null;
    const acha = async v => { const d = toDate(v); m = d ? await mesPub(d.getFullYear(), d.getMonth()) : null; c = m?.cultos.find(x => +x.data === +d) || null; padrao(m); }; await acha(e.data);
    const daPl = () => { const l = daEscala(m); return l.length ? l.map(x => ({ f: x.f, n: c?.slots[x.k] || '' })) : padrao(m).map(f => ({ f, n: '' })); };
    let eq = [...eqDe(e), ...itens(e.vagas).map(f => ({ f, n: '' }))]; if (!eq.length) eq = daPl();
    const ant = !r && toDate(e.data) ? rotAnterior(toDate(e.data)) : null, igual = ant?.d.getDay() === toDate(e.data)?.getDay() ? ant : null;
    let rot = lerRot(e.rot || (r ? '' : ant?.rot)); if (!rot.length) rot = ROT_BASE.map(p => ({ ...p }));
    const F0 = $('gFrm'), dia = () => toDate(F0.querySelector('[name=data]').value), opt = l => l.map(n => `<option value="${esc(n)}">`).join('');
    const alerta = p => { const d = dia(); if (!p.n || !d) return ''; const a = []; if (G.foraEm(p.n, d)) a.push('não pode nesta data'); for (const x of emOutra(m, d, p.n)) a.push('já está em ' + x); if (eq.filter(x => fold(x.n) === fold(p.n)).length > 1) a.push('está em mais de uma função'); if (lista(L('mequ').find(x => fold(x.nome) === fold(p.n))?.apr).some(f => fold(f) === fold(p.f))) a.push('ainda está aprendendo'); return a.join(' · '); };
    const cp = (k, l, t = 'text', v = e[k]) => `<label>${l}<input name="${k}" type="${t}" value="${esc(v ?? '')}"></label>`;
    F0.innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">${r ? 'Editar escala' : 'Nova escala'}</h2>
      ${cp('data', 'Data *', 'date', isoD(toDate(e.data)))}<div class="g">${cp('hora', 'Início do culto', 'time', e.hora || igual?.hora)}${cp('chega', 'Equipe chega às', 'time', e.chega || igual?.chega)}</div>${cp('culto', 'Culto', 'text', e.culto || c?.tipo)}
      <fieldset><legend>Equipe</legend><p class="note">Função sem nome fica aberta para a equipe se oferecer. Se não precisar dela neste culto, remova.</p><div id="mdE" class="lel"></div><div class="row"><button type="button" class="bl" data-mk>${IC.mais}Função</button><button type="button" class="bl" data-sk>Preencher vagas</button></div></fieldset>
      <label>Recado para a equipe<textarea name="obs">${esc(e.obs || '')}</textarea></label>
      <details class="dmais"${pre.abreRot || e.abreRot ? ' open' : ''}><summary>Roteiro do culto</summary><div id="mdR" class="lel"></div><p class="note" id="mdT"></p><div class="row"><button type="button" class="bl" data-ms>${IC.mais}Momento</button></div></details>
      <details class="dmais"${e.mat || e.link ? ' open' : ''}><summary>Links</summary>${cp('mat', 'Slides e vídeos (pasta do Drive)', 'url')}${cp('link', 'Transmissão', 'url')}</details>
      <datalist id="mdN">${opt(nomes)}</datalist><datalist id="mdF">${opt(funcoes())}</datalist>
      <div class="bt">${r ? '<button type="button" class="bl esq" data-apagar>Apagar</button>' : ''}<button type="button" class="bl" data-rasc>Salvar rascunho</button><button type="submit" class="btn pri" data-ok>Publicar</button></div>`;
    const total = () => { const h = comHora(rot, F0.querySelector('[name=hora]').value), t = rot.reduce((s, p) => s + (+p.min || 0), 0); $('mdT').textContent = t ? `Tempo total: ${t} minutos${h[0]?.h ? `, começando às ${h[0].h}` : ''}` : ''; };
    const pinta = () => {
      $('mdE').innerHTML = eq.map((p, i) => `<div class="le" data-i="${i}"><input value="${esc(p.f)}" data-c="f" list="mdF" aria-label="Função" placeholder="Função"><input value="${esc(p.n)}" data-c="n" list="mdN" aria-label="Nome" placeholder="Nome"><button type="button" data-tk aria-label="Remover">×</button><small>${esc(alerta(p))}</small></div>`).join('');
      $('mdR').innerHTML = rot.map((p, i) => `<div class="kd-pe" data-i="${i}"><input data-c="min" type="number" min="0" inputmode="numeric" value="${esc(p.min)}" aria-label="Minutos" placeholder="min"><input data-c="tit" value="${esc(p.tit)}" aria-label="Momento" placeholder="Momento"><button type="button" data-us aria-label="Subir"${i ? '' : ' disabled'}>↑</button><button type="button" data-ts aria-label="Remover">×</button><textarea data-c="txt" aria-label="O que a mídia faz" placeholder="O que a mídia faz neste momento">${esc(p.txt)}</textarea></div>`).join(''); total(); };
    const junta = sit => {
      const d = dia(), V = k => F0.querySelector(`[name=${k}]`).value.trim(); if (!d){ toast('Preencha a data.'); return; } if (sit === 'Publicada' && !eq.some(p => p.n)){ toast('Coloque pelo menos uma pessoa na equipe.'); return; }
      const o = { id: r?.id || novoId('M'), sit, data: fmtD(d), equipe: LV.gravaEquipe(eq.map(p => ({ ...p, f: p.f || 'Equipe' }))), vagas: eq.filter(p => p.f && !p.n).map(p => LV.limpo(p.f).replace(/[:,]/g, ' ').trim()).join(', '), rot: gravaRot(rot) }; for (const k of ['hora', 'chega', 'culto', 'obs', 'mat', 'link']) o[k] = V(k);
      if ([o.mat, o.link].some(x => x && !http(x))){ toast('O link precisa começar com http.'); return; } if (escalas().some(x => +x.d === +d && x.id !== o.id && (x.hora || '') === o.hora)){ toast('Já existe uma escala nesse dia e horário.'); return; } return o; };
    const salva = async (sit, b) => { const o = junta(sit); if (!o) return; b.disabled = true; const tx = b.textContent; b.textContent = 'Salvando…';
      try { const pubAntes = r && fold(r.sit) === 'publicada', dAntes = r && fmtD(toDate(r.data)), t = await salvarEsc(r, o);
        /* mudou de data ou voltou a rascunho: tira os nomes da data antiga na escala do mês */
        if (pubAntes && (dAntes !== o.data || sit !== 'Publicada')) await levar(dAntes, []).catch(() => {});
        toast(t); $('gDlg').close(); const d = toDate(o.data); md.y = d.getFullYear(); md.m = d.getMonth(); G.render(); } catch (er) { toast('Não salvou: ' + er.message); b.disabled = false; b.textContent = tx; } };
    G.aoSalvar(() => salva('Publicada', F0.querySelector('[data-ok]')));
    F0.onclick = async ev => { const g = s => ev.target.closest(s), i = +g('[data-i]')?.dataset.i;
      if (g('[data-fechar]')) return $('gDlg').close(); if (g('[data-rasc]')) return salva('Rascunho', g('[data-rasc]'));
      const b = g('[data-apagar]'); if (b){ if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Toque de novo para apagar'; return; } b.disabled = true; try { if (fold(r.sit) === 'publicada') await levar(fmtD(toDate(r.data)), []).catch(() => {}); await apagarReg(r)(); $('gDlg').close(); G.render(); toast('Apagado.'); } catch (er) { toast('Não apagou: ' + er.message); b.disabled = false; } return; }
      if (g('[data-mk]')) eq.push({ f: '', n: '' }); else if (g('[data-tk]')) eq.splice(i, 1); else if (g('[data-ms]')) rot.push({ min: '', tit: '', txt: '' }); else if (g('[data-ts]')) rot.splice(i, 1); else if (g('[data-us]')) [rot[i-1], rot[i]] = [rot[i], rot[i-1]];
      else if (g('[data-sk]')){ const d = dia(); if (!d){ toast('Escolha a data primeiro.'); return; } let n = 0; for (const p of eq) if (!p.n && p.f){ const x = livres(p.f, d, m, eq)[0]; if (x){ p.n = x.n; n++; } } toast(n ? `${n} ${n > 1 ? 'pessoas sugeridas' : 'pessoa sugerida'}, começando por quem serviu menos.` : 'Ninguém livre com essas funções na Equipe.'); }
      else return; pinta(); };
    F0.onchange = async ev => { const t = ev.target, li = t.closest('.le'); if (t.name === 'hora') return total(); if (t.name === 'data'){ await acha(t.value); const cu = F0.querySelector('[name=culto]'); if (!cu.value && c) cu.value = c.tipo; if (!eq.some(p => p.n)) eq = daPl(); return pinta(); } if (li){ eq[+li.dataset.i][t.dataset.c] = t.value.trim(); pinta(); } };
    $('mdR').oninput = ev => { const p = ev.target.closest('.kd-pe'); if (p){ rot[+p.dataset.i][ev.target.dataset.c] = ev.target.value; total(); } };
    pinta(); $('gDlg').showModal(); if (pre.abreRot) F0.querySelector('#mdR').scrollIntoView({ block: 'center' });
  }

  /* ---------- cliques ---------- */
  function clique(t){
    if (st.v !== 'g-midia') return false;
    const g = k => t.closest(`[data-${k}]`), falha = b => e => { toast('Não deu certo: ' + e.message); b.disabled = false; }, faz = (b, f) => { b.disabled = true; f().catch(falha(b)); }; let b;
    if (b = g('maba')){ md.aba = b.dataset.maba; G.render(); }
    else if (b = g('mm')){ const d = new Date(md.y, md.m + +b.dataset.mm, 1); md.y = d.getFullYear(); md.m = d.getMonth(); G.render(); }
    else if (b = g('mauto')) faz(b, montarMes);
    else if (b = g('mpubt')) faz(b, publicarTodas);
    else if (b = g('menovo')) fEsc(null, { data: b.dataset.menovo });
    else if (b = g('mecop')){ const r = acharA(b.dataset.mecop); fEsc(null, { equipe: r.equipe, vagas: r.vagas, hora: r.hora, chega: r.chega, rot: r.rot, obs: r.obs }); }
    else if (b = g('mepub')){ const r = acharA(b.dataset.mepub); faz(b, async () => { toast(await salvarEsc(r, { ...nl(r), sit: 'Publicada' })); G.render(); }); }
    else if (b = g('mtroca')) trocar(acharA(b.dataset.mtroca), b.dataset.f, b.dataset.de).catch(e => toast('Não deu certo: ' + e.message));
    else if (b = g('mlemb')) lembrar(acharA(b.dataset.mlemb));
    else if (b = g('mcon')) conferencia(acharA(b.dataset.mcon));
    else if (b = g('mrot')){ const r = acharA(b.dataset.mrot), e = escalas().find(x => x.id === r.id); if (!r.rot) fEsc(r, { abreRot: 1 }); else verRoteiro({ ...e, data: fmtD(e.d), rep: repDe(e) }); }
    else if (b = g('mck')) fChk(null, b.dataset.mck);
    else if (b = g('mpsit')){ const r = acharA(b.dataset.mpsit), s = b.dataset.s; faz(b, async () => { await salvar('mped', r, { sit: s }); toast(s === 'Pronto' ? 'Pedido aprovado.' : 'Voltou para quem está fazendo.'); G.render(); }); }
    else if (b = g('mn')){ const k = b.dataset.mn; if (k === 'traz') faz(b, traz); else ({ mesc: () => fEsc(null), mped: () => fPed(null), mchk: () => fChk(null), mequip: () => fEquip(null), mequ: () => fEqu(null) })[k](); }
    else return false;
    return true;
  }
  const livre = k => r => formulario({ titulo: (r ? 'Editar' : 'Novo') + ': ' + ABAS[k].titulo, valores: r || {}, campos: ABAS[k].cols.map(([c, l]) => ({ k: c, l, t: c === 'feitos' ? 'area' : 'text' })), onSalvar: async o => { await salvar(k, r, o); toast('Salvo.'); }, onApagar: r && apagarReg(r) });
  function atencao(acao){
    const dom = soma(hoje, (7 - hoje.getDay()) % 7), es = escalas(), pl = (n, s, p) => `${n} ${n > 1 ? p : s}`;
    for (const e of es.filter(e => e.pub && e.d >= hoje)) for (const p of eqDe(e)) if (respDe(e.id, p.n)?.resp === 'Não posso') acao('#c02d1c', ICONE, `${esc(p.n)} não pode em ${esc(NOME)}`, `${esc(p.f)}, ${fmtD(e.d).slice(0,5)}. Falta trocar`, '#g-midia');
    const pd = L('mped'), at = pd.filter(atrasado).length, ap = pd.filter(p => sitP(p) === 'Para aprovar').length, df = L('mequip').filter(q => fold(q.sit) === 'com defeito').length;
    if (L('mequ').length && !es.some(e => e.pub && +e.d === +dom)) acao('#8a5200', ICONE, `${esc(NOME)} de domingo sem escala`, fmtD(dom), '#g-midia');
    if (ap) acao('#8a5200', ICONE, pl(ap, 'arte para aprovar', 'artes para aprovar'), esc(NOME), '#g-midia'); if (at) acao('#c02d1c', ICONE, pl(at, 'pedido de arte atrasado', 'pedidos de arte atrasados'), esc(NOME), '#g-midia'); if (df) acao('#8a5200', ICONE, pl(df, 'equipamento com defeito', 'equipamentos com defeito'), esc(NOME), '#g-midia');
  }
  /* quando o nome de alguém muda na escala */
  async function trocaNome(velho, novo){
    const eh = v => fold(v) === fold(velho);
    for (const [k, cs] of [['mequ', ['nome']], ['mres', ['nome']], ['mped', ['quem', 'resp']]]) for (let i = 0; i < L(k).length; i++) for (const c of cs) if (eh(L(k)[i][c])) await salvar(k, L(k)[i], { [c]: novo });
    for (let i = 0; i < L('mesc').length; i++){ const r = L('mesc')[i], q = eqDe(r); if (q.some(p => eh(p.n))) await salvar('mesc', r, { equipe: LV.gravaEquipe(q.map(p => eh(p.n) ? { ...p, n: novo } : p)) }); }
  }
  return { telas: { 'g-midia': tela }, clique, atencao, trocaNome,
    forms: { mesc: fEsc, mped: fPed, mequip: fEquip, mequ: fEqu, mchk: r => fChk(r), mres: livre('mres'), mcon: livre('mcon') },
    criar: { arte: () => fPed(null) }, novos: [['arte', 'Pedido de arte', ICONE, 'midia']],
    colunas: { mesc: ['data', 'culto', 'equipe', 'sit'], mres: ['nome', 'resp', 'motivo', 'em'], mequ: ['nome', 'func', 'apr', 'obs'], mchk: ['func', 'antes', 'durante', 'depois'], mcon: ['func', 'feitos', 'quem', 'em'], mped: ['ped', 'prazo', 'resp', 'sit'], mequip: ['nome', 'tipo', 'onde', 'sit'] },
    busca: tem => [...L('mped').filter(p => tem(p.ped, p.quem)).map(p => ({ ic: ICONE, t: p.ped, s: 'Pedido de arte', f: () => fPed(p) })), ...L('mequip').filter(q => tem(q.nome)).map(q => ({ ic: ICONE, t: q.nome, s: 'Equipamento', f: () => fEquip(q) }))] };
}
if (document.getElementById('v-servo') && window.APP) window.APP.render?.();
})();
