/* =========================================================
   ÁTRIO APP: área do administrador
   Carregado só no modo admin. Os dados ficam numa planilha
   PRIVADA, lida com o login Google de quem está acessando.
   ========================================================= */
(() => {
/* Este arquivo é IGUAL em todas as igrejas. O que é de cada igreja fica no config.js. */
const APP = window.APP, ANO = APP.ANO, LV = window.LOUVOR;
const { C, VERSAO, RECURSOS, DEMO, ligado, lerAba, PIN_URL, MEIO, MEIO_NOME, IC, folha, grade } = window.APP;
const CHAVE = { IGREJA: 'NOME', GESTAO_ID: 'PLANILHA_GESTAO' };
const cfg = k => String(C[CHAVE[k] || k] || '').trim();
try { localStorage.removeItem('gestao-cfg'); } catch {}
const SCOPES = 'openid email https://www.googleapis.com/auth/spreadsheets' + (ligado('agenda') ? ' https://www.googleapis.com/auth/calendar.readonly' : '');
const TRILHA = C.TRILHA_NOME || 'Trilha de discipulado';
const DIA_MEIO = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][MEIO];
/* LIDER: quem abriu foi um líder de ministério, com nome e PIN. O menu é o dos servos, no index.html; daqui saem só as telas dele. Só existem para ele as telas e abas dos ministérios dele.
   Isto só arruma a tela: quem confere a permissão, em cada leitura e gravação, é o Apps Script da igreja. */
const LIDER = APP.LIDER || null;
const MINS = { louvor: ['Louvor', 'Louvor', 'g-louvor'], start_kids: ['Ministério infantil', C.KIDS_NOME || 'Ministério infantil', 'g-kids'], eventos: ['Eventos', 'Eventos', 'g-eventos'], midia: ['Mídia', C.MIDIA_NOME || 'Mídia', 'g-midia'], secretaria: ['Secretaria', 'Secretaria', 'g-agenda', 'g-aniver', 'g-amigos', 'g-trilha'] }; /* [nome na planilha, nome na tela, telas] */
const minsLigados = () => Object.keys(MINS).filter(m => m === 'secretaria' || ligado(m));
/* de qual recurso depende cada aba da planilha e cada tela */
const ABA_REC = { amigos: 'amigos', oracao: 'oracao', fin: 'financeiro', freq: 'frequencia', trilha: 'trilha', cuidado: 'cuidado', visitas: 'cuidado', dizimos: 'importar_imwplus', lesc: 'louvor', lres: 'louvor', lmus: 'louvor', lequ: 'louvor', lind: 'louvor', lavi: 'louvor', lids: 'lideres', aniv: 'cadastro_aniversariantes' };
const TELA_REC = { 'g-amigos': 'amigos', 'g-oracao': 'oracao', 'g-fin': 'financeiro', 'g-freq': 'frequencia', 'g-trilha': 'trilha', 'g-cuidado': 'cuidado', 'g-agenda': 'agenda', 'g-louvor': 'louvor', 'g-lideres': 'lideres' };
const abaLigada = k => LIDER ? (LIDER.edita.includes(TABS[k].titulo) || LIDER.le.includes(TABS[k].titulo)) && (!ABA_REC[k] || ligado(ABA_REC[k])) : k === 'pins' ? !!PIN_URL || DEMO : !ABA_REC[k] || ligado(ABA_REC[k]) || (k === 'lind' && ligado('midia')); /* as datas avisadas valem para todos os ministérios */
/* o líder vê, mas não altera (a Secretaria só consulta): somem os botões de mudar */
const SO_LE = k => !!LIDER && !LIDER.edita.includes(TABS[k].titulo) || k === 'aniv' && !ligado(ABA_REC.aniv);
const EDITA = !LIDER && ligado('editar_dados') && (DEMO || !!APP.PLANILHA_ID);
const telaLigada = h => LIDER ? LIDER.mins.some(m => MINS[m].slice(2).includes(h)) && (!TELA_REC[h] || ligado(TELA_REC[h])) : ['g-escala', 'g-dados'].includes(h) ? EDITA : h === 'g-acesso' ? !!PIN_URL || DEMO : !TELA_REC[h] || ligado(TELA_REC[h]);

/* ---------- utilidades ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const pad = n => String(n).padStart(2,'0');
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const hoje = (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })();
const brl = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brlC = v => { const a = Math.abs(v); return (v < 0 ? '−' : '') + 'R$ ' + (a >= 1000 ? (a/1000).toLocaleString('pt-BR',{maximumFractionDigits:1}) + ' mil' : a.toLocaleString('pt-BR',{maximumFractionDigits:0})); };
const primeiro = n => String(n || '').trim().split(/\s+/)[0] || '';
const iniciais = n => String(n||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(p => p[0]).join('').toUpperCase() || '?';

function toDate(v){
  if (v === '' || v == null) return null;
  if (typeof v === 'number'){ const d = new Date(Math.round((v - 25569) * 864e5)); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
  const s = String(v).trim();
  let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/);
  if (m){ let y = m[3] ? +m[3] : 1900; if (y < 100) y += 2000; return new Date(y, +m[2]-1, +m[1]); }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2]-1, +m[3]);
  return null;
}
const fmtD = d => d ? `${pad(d.getDate())}/${pad(d.getMonth()+1)}${d.getFullYear() > 1900 ? '/' + d.getFullYear() : ''}` : '';
const isoD = d => d ? `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}` : '';
function toNum(v){
  if (typeof v === 'number') return v;
  let s = String(v ?? '').replace(/[^\d,.-]/g,'');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g,'').replace(',', '.');
  return +s || 0;
}
function fone(v){
  let d = String(v ?? '').replace(/\D/g,'');
  if (!d) return '';
  if (d.length <= 11) d = '55' + d.replace(/^0/,'');
  return d;
}
const zap = (tel, txt) => { const f = fone(tel); return f ? `https://wa.me/${f}?text=${encodeURIComponent(txt)}` : ''; };
const lista = s => String(s ?? '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
const mesmoMes = (d, y, m) => d && d.getFullYear() === y && d.getMonth() === m;

/* ---------- estrutura das abas ---------- */
const NECESSIDADES = ['Relacionamentos','Finanças','Saúde emocional','Vícios','Problemas espirituais'];
const COMO = ['Amigos/Família','Instagram','Facebook','Passando na frente','Outro'];
const SIT_AMIGO = ['Novo','Contatado','Voltou','Virou membro'];
const STATUS_MEMBRO = ['Ativo','Afastado','Inativo','Transferido'];
const CAT = { Entrada: ['Dízimo','Oferta','Missões','Eventos','Doação','Outros'], 'Saída': ['Aluguel','Contas (água, luz, internet)','Manutenção','Ação social','Missões','Eventos','Salários e ajudas de custo','Materiais','Outros'] };
const FORMAS = ['Pix','Dinheiro','Cartão','Transferência','Boleto'];

const TABS = {
  membros: { titulo: 'Membros', cols: [
    ['nome','Nome',['nome']], ['whats','WhatsApp',['whatsapp','celular','telefone']], ['email','E-mail',['e-mail','email']],
    ['nasc','Nascimento',['nascimento','data de nascimento','aniversario']], ['end','Endereço',['endereco']],
    ['mins','Ministérios',['ministerio']], ['status','Status',['status','situacao']], ['desde','Membro desde',['membro desde','data de entrada']],
    ['batismo','Batismo',['batis']], ['obs','Observações',['observ','obs']] ] },
  amigos: { titulo: 'Amigos do coração', form: true, cols: [
    ['data','Data',['data','carimbo']], ['nome','Nome',['nome']], ['whats','WhatsApp',['celular','whatsapp','telefone']],
    ['igreja','Pertence a alguma igreja',['pertence']], ['qual','Qual igreja',['qual']], ['como','Como conheceu',['como conheceu']],
    ['necs','Áreas de necessidade',['areas','necessidade']], ['sit','Situação',['situacao','status']], ['resp','Responsável pelo contato',['responsavel']],
    ['obs','Observações',['observ','obs']] ] },
  aniv: { titulo: 'Aniversariantes', cols: [ ['nome','Nome',['nome']], ['nasc','Nascimento',['nascimento']], ['whats','WhatsApp',['whatsapp']], ['obs','Observações',['observacoes']] ] },
  oracao: { titulo: 'Pedidos de oração', cols: [
    ['data','Data',['data']], ['nome','Nome',['nome']], ['pedido','Pedido',['pedido']], ['area','Área',['area']], ['sit','Situação',['situacao','status']], ['lib','Mostrar aos servos',['mostrar aos servos']] ] },
  fin: { titulo: 'Financeiro', cols: [
    ['data','Data',['data']], ['tipo','Tipo',['tipo']], ['cat','Categoria',['categoria']], ['desc','Descrição',['descricao']],
    ['valor','Valor',['valor']], ['forma','Forma de pagamento',['forma']],
    ['conta','Conta (balancete)',['conta']], ['origem','Origem',['origem']] ] },
  freq: { titulo: 'Frequência', cols: [
    ['data','Data',['data']], ['culto','Culto',['culto']], ['pres','Presentes',['presentes','total']], ['adu','Adultos',['adultos','membros']],
    ['cri','Crianças',['criancas','adolescentes']], ['beb','Bebês',['bebes']], ['vis','Visitantes',['visitantes']], ['obs','Observações',['observ','obs']] ] },
  trilha: { titulo: TRILHA, cols: [
    ['nome','Nome',['nome']], ['whats','WhatsApp',['whatsapp','celular','telefone']], ['origem','Origem',['origem']], ['fase','Fase',['fase','etapa']],
    ['sit','Situação',['situacao','status']], ['inicio','Início',['inicio','data']], ['resp','Responsável',['responsavel']], ['obs','Observações',['observ','obs']] ] },
  cuidado: { titulo: 'Núcleo de cuidado', cols: [
    ['nome','Nome',['nome']], ['whats','WhatsApp',['whatsapp','celular','telefone']], ['end','Endereço',['endereco']], ['motivo','Motivo',['motivo']],
    ['prio','Prioridade',['prioridade']], ['resp','Responsável',['responsavel']], ['sit','Situação',['situacao','status']], ['inicio','Início',['inicio','data']], ['obs','Observações',['observ','obs']] ] },
  visitas: { titulo: 'Visitas', cols: [
    ['data','Data',['data']], ['hora','Horário',['horario','hora']], ['pessoa','Pessoa',['pessoa','nome']], ['tipo','Tipo',['tipo']],
    ['end','Endereço',['endereco']], ['resp','Responsável',['responsavel','quem vai']], ['sit','Situação',['situacao','status']], ['anot','Anotações',['anotac','observ']] ] },
  pins: { titulo: 'PINs da escala', cols: [
    ['nome','Nome',['nome']], ['hash','Hash do PIN',['hash']], ['criado','Criado em',['criado']] ] },
  lids: { titulo: 'Líderes', cols: [ ['nome','Nome',['nome']], ['mins','Ministérios',['ministerios']], ['desde','Desde',['desde']] ] },
  lesc: { titulo: 'Louvor - Escalas', cols: [ ['id','ID',['id']], ['data','Data',['data']], ['hora','Horário',['horario']], ['culto','Culto',['culto']], ['equipe','Equipe',['equipe']], ['rep','Repertório',['repertorio']],
    ['edata','Ensaio (data)',['ensaio (data)']], ['ehora','Ensaio (horário)',['ensaio (horario)']], ['eloc','Ensaio (local)',['ensaio (local)']], ['obs','Observações',['observacoes']], ['sit','Situação',['situacao']] ] },
  lres: { titulo: 'Louvor - Respostas', cols: [ ['escala','Escala',['escala']], ['nome','Nome',['nome']], ['resp','Resposta',['resposta']], ['motivo','Motivo',['motivo']], ['em','Respondido em',['respondido em']] ] },
  lmus: { titulo: 'Louvor - Músicas', cols: [ ['nome','Nome',['nome']], ['artista','Artista',['artista']], ['tom','Tom',['tom']], ['bpm','BPM',['bpm']], ['tema','Temas',['temas']], ['sit','Situação',['situacao']], ['cifra','Cifra e letra',['cifra e letra']],
    ['lcifra','Link da cifra',['link da cifra']], ['lvideo','Link do vídeo',['link do video']], ['obs','Observações',['observacoes']] ] },
  lequ: { titulo: 'Louvor - Equipe', cols: [ ['nome','Nome',['nome']], ['func','Funções',['funcoes']], ['obs','Observações',['observacoes']] ] },
  lind: { titulo: 'Louvor - Indisponibilidade', cols: [ ['nome','Nome',['nome']], ['de','De',['de']], ['ate','Até',['ate']], ['motivo','Motivo',['motivo']] ] },
  lavi: { titulo: 'Louvor - Avisos', cols: [ ['data','Data',['data']], ['aviso','Aviso',['aviso']], ['ate','Mostrar até',['mostrar ate']] ] },
  dizimos: { titulo: 'Dízimos', cols: [
    ['data','Data',['data']], ['pessoa','Pessoa',['pessoa','nome','pagante']], ['valor','Valor',['valor']], ['conta','Conta',['conta']], ['origem','Origem',['origem']] ] }
};

/* ---------- módulos (eventos.js, kids.js…) ----------
   Cada arquivo faz (window.ATRIO_MODULOS ||= []).push({ id, abas, nav, demo, iniciar }). Só entra o que está ligado no config.js. */
const MODS = (window.ATRIO_MODULOS || []).filter(m => ligado(m.id) && (!LIDER || LIDER.mins.includes(m.id)));
for (const m of MODS) Object.assign(TABS, m.abas);
let UI_MODS = [];

/* ---------- camada de dados (Google ou demonstração) ---------- */
let tok = null; try { tok = JSON.parse(sessionStorage.getItem('gestao-tok')); if (tok && tok.exp < Date.now()) tok = null; } catch {}
let quem = sessionStorage.getItem('gestao-quem') || '';
const logado = () => DEMO || !!LIDER || !!tok;

async function gf(url, opt = {}){
  const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json' } });
  if (r.status === 401){ sair(true); throw new Error('Sua sessão expirou. Entre de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok){ const e = new Error(j.error?.message || 'Erro ' + r.status); e.status = r.status; throw e; }
  return j;
}
const SH = () => `https://sheets.googleapis.com/v4/spreadsheets/${cfg('GESTAO_ID')}`;
const rng = (t, a1 = '') => encodeURIComponent(`'${t.replace(/'/g,"''")}'${a1 ? '!' + a1 : ''}`);
const colL = i => { let s = ''; i++; while (i){ const r = (i-1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i-1)/26); } return s; };

/* com mais gente editando, a linha pode ter mudado de lugar: confere se ainda é a mesma antes de gravar ou apagar */
const MUDOU = 'outra pessoa mudou estes dados agora há pouco. Feche, abra de novo e confira.';
const mesmaLinha = (a, b) => { const f = l => (l || []).map(c => String(c ?? '').trim()).join('\u0001').replace(/\u0001+$/, ''); return f(a) === f(b); };
async function confereLinha(t, linha, antes){
  if (!antes) return;
  const j = await gf(`${SH()}/values/${rng(t, `A${linha}:AZ${linha}`)}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`);
  if (!mesmaLinha((j.values || [])[0], antes)){ carregar(true); throw new Error(MUDOU); }
}
const real = {
  async meta(){ const j = await gf(`${SH()}?fields=properties.title,sheets.properties(sheetId,title)`); return { titulo: j.properties.title, abas: j.sheets.map(s => s.properties) }; },
  async ler(titulos){
    if (!titulos.length) return {};
    const q = titulos.map(t => 'ranges=' + rng(t)).join('&');
    const j = await gf(`${SH()}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`);
    const out = {}; j.valueRanges.forEach((v, i) => out[titulos[i]] = v.values || []); return out;
  },
  async gravar(t, linha, vals, antes){ await confereLinha(t, linha, antes); await gf(`${SH()}/values/${rng(t, 'A' + linha)}?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values: [vals] }) }); },
  /* só as células pedidas de uma coluna: [[linha, valor], …] */
  async celulas(t, col, l){ await gf(`${SH()}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: l.map(([n, v]) => ({ range: `'${t.replace(/'/g, "''")}'!${colL(col)}${n}`, values: [[v]] })) }) }); },
  async incluir(t, vals){ await gf(`${SH()}/values/${rng(t, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values: [vals] }) }); },
  async incluirVarias(t, rows){ await gf(`${SH()}/values/${rng(t, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values: rows }) }); },
  async apagarVarias(sheetId, linhas){ await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: [...linhas].sort((a, b) => b - a).map(l => ({ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: l - 1, endIndex: l } } })) }) }); },
  async apagar(sheetId, linha, antes){ if (antes) await confereLinha(db.meta.abas.find(a => a.sheetId === sheetId).title, linha, antes); await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: linha - 1, endIndex: linha } } }] }) }); },
  async criarAbas(lista){
    const r = await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: lista.map(t => ({ addSheet: { properties: { title: t.titulo, gridProperties: { frozenRowCount: 1 } } } })) }) });
    const ids = r.replies.map(x => x.addSheet.properties.sheetId);
    await gf(`${SH()}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: lista.map(t => ({ range: `'${t.titulo}'!A1`, values: [t.cols.map(c => c[1])] })) }) });
    await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: ids.map(id => ({ repeatCell: { range: { sheetId: id, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } }, backgroundColor: { red: .114, green: .169, blue: .325 } } }, fields: 'userEnteredFormat(textFormat,backgroundColor)' } })) }) });
  },
  async eventos(ini, fim){
    const id = encodeURIComponent(cfg('AGENDA_ID') || 'primary');
    const j = await gf(`https://www.googleapis.com/calendar/v3/calendars/${id}/events?singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${ini.toISOString()}&timeMax=${fim.toISOString()}`);
    return (j.items || []).map(e => ({ id: e.id, titulo: e.summary || '(sem título)', ini: e.start.dateTime ? new Date(e.start.dateTime) : toDate(e.start.date), dia: !e.start.dateTime, fim: ultDia(e), local: e.location || '', link: e.htmlLink, desc: e.description || '' }));
  }
};

/* último dia do evento: no Google, o de dia inteiro termina no dia seguinte e o de horário pode terminar à meia-noite */
function ultDia(e){ const x = e.end?.dateTime ? new Date(+new Date(e.end.dateTime) - 1) : toDate(e.end?.date); if (!x) return null; if (!e.end.dateTime) x.setDate(x.getDate() - 1); x.setHours(0, 0, 0, 0); return x; }

/* demonstração: dados fictícios só na memória deste navegador */
function demoStore(){
  const y = hoje.getFullYear(), m = hoje.getMonth();
  const d = (dd, mm = m, yy = y) => `${pad(dd)}/${pad(mm+1)}/${yy}`;
  const nasc = (k, yy) => { const x = new Date(hoje); x.setDate(x.getDate() + k); return `${pad(x.getDate())}/${pad(x.getMonth()+1)}/${yy}`; };
  const S = {
    'Membros': [TABS.membros.cols.map(c => c[1]),
      ['Ana Paula Souza','(11) 98888-1234','ana@exemplo.com',nasc(0,1988),'Rua das Flores, 120','Louvor, Recepção','Ativo','10/03/2019','Sim',''],
      ['Bruno Lima','(11) 97777-2222','',nasc(3,1995),'','Mídia e som','Ativo','02/08/2021','Sim',''],
      ['Carla Mendes','(11) 96666-3333','carla@exemplo.com',nasc(12,1979),'','Diaconia, Intercessão','Ativo','15/01/2015','Sim','Líder de intercessão'],
      ['Diego Alves','(11) 95555-4444','',nasc(-20,2001),'','Start Kids','Ativo','20/05/2023','Não',''],
      ['Elaine Rocha','(11) 94444-5555','','07/09/1966','','Recepção','Afastado','11/11/2012','Sim','Mudou de bairro'],
      ['Fábio Nunes','(11) 93333-6666','',nasc(5,1990),'','Louvor','Ativo','01/02/2020','Sim',''],
      ['Gabriela Torres','(11) 92222-7777','','30/12/1998','','Diaconia','Ativo','14/06/2022','Sim',''],
      ['Henrique Prado','(11) 91111-8888','','18/04/1985','','','Inativo','09/09/2016','Sim','']],
    'Amigos do coração': [TABS.amigos.cols.map(c => c[1]),
      [d(Math.max(1, hoje.getDate()-3)),'Lucas e Renata Martins','(11) 90000-2345','Não','','Amigos/Família','Relacionamentos, Finanças, Saúde emocional, Problemas espirituais','Novo','',''],
      [d(Math.max(1, hoje.getDate()-3)),'Marcos Vieira','(11) 98123-4567','Sim','Batista Central','Instagram','Finanças','Contatado','Carla Mendes',''],
      [d(Math.max(1, hoje.getDate()-10)),'Juliana Freitas','(11) 99876-5432','Não','','Instagram','Saúde emocional, Vícios','Voltou','Ana Paula Souza','Veio 3 domingos seguidos'],
      [d(5, (m+11)%12, m ? y : y-1),'Roberto Dias','(11) 91234-0000','Não','','Facebook','Problemas espirituais','Virou membro','',''],
      [d(18, (m+11)%12, m ? y : y-1),'Patrícia Gomes','(11) 90000-1111','Não','','Amigos/Família','Relacionamentos','Novo','','']],
    'Pedidos de oração': [TABS.oracao.cols.map(c => c[1]),
      [d(Math.max(1, hoje.getDate()-2)),'Carla Mendes','Pela saúde da minha mãe','Saúde emocional','Orando'],
      [d(Math.max(1, hoje.getDate()-6)),'Bruno Lima','Emprego novo','Finanças','Respondido'],
      [d(Math.max(1, hoje.getDate()-1)),'Anônimo','Restauração do casamento','Relacionamentos','Orando']],
    'Financeiro': [TABS.fin.cols.map(c => c[1])]
  };
  for (let k = 0; k < 12; k++){
    const mm = (m - k + 12) % 12, yy = m - k < 0 ? y - 1 : y, f = 1 + (k % 3) * .07;
    S['Financeiro'].push(
      [d(3,mm,yy),'Entrada','Dízimo','Dízimos do mês',Math.round(8200*f),'Pix'],
      [d(3,mm,yy),'Entrada','Oferta','Ofertas dos cultos',Math.round(2100/f),'Dinheiro'],
      [d(10,mm,yy),'Entrada','Missões','Oferta de missões',Math.round(650*f),'Pix'],
      [d(5,mm,yy),'Saída','Aluguel','Aluguel do templo',4500,'Boleto'],
      [d(10,mm,yy),'Saída','Contas (água, luz, internet)','Luz, água e internet',Math.round(980*f),'Boleto'],
      [d(15,mm,yy),'Saída','Ação social','Cestas básicas',Math.round(1200/f),'Pix'],
      [d(20,mm,yy),'Saída','Manutenção','Reparos e limpeza',Math.round(700*f*f),'Pix'],
      [d(25,mm,yy),'Saída','Missões','Envio para missionário',600,'Transferência']);
  }
  S['Aniversariantes'] = [TABS.aniv.cols.map(c => c[1]), ['Lívia Campos', nasc(2).slice(0, 5), '(11) 90000-3333', ''], ['Otávio Reis', nasc(8, 1972), '', '']];
  S['PINs da escala'] = [TABS.pins.cols.map(c => c[1]), ['Ana Paula', 'x', d(3)], ['Carla', 'ok:x', d(5)]];
  S['Líderes'] = [TABS.lids.cols.map(c => c[1]), ['Bruno', 'Louvor', d(3)], ['Carla', 'Ministério infantil, Eventos', d(5)]];
  S['Dízimos'] = [TABS.dizimos.cols.map(c => c[1])];
  const DZ = ['Ana Paula Souza','Bruno Lima','Carla Mendes','Diego Alves','Fábio Nunes','Helena Costa','Igor Ramos','Joana Prado','Lúcia Martins','Marcos Teixeira','Nádia Faria','Otávio Reis'];
  for (let k = 0; k < 12; k++){ const mm = (m - k + 12) % 12, yy = m - k < 0 ? y - 1 : y;
    DZ.forEach((n, i) => { if ((i * 7 + k * 3) % 11 < (i < 6 ? 10 : 6)) S['Dízimos'].push([d(1 + (i * 2) % 27, mm, yy), n, 150 + i * 40, '1.01.01', `Balancete ${pad(mm + 1)}/${yy}`]); }); }
  S['Frequência'] = [TABS.freq.cols.map(c => c[1])];
  for (let k = 1; k < 120; k++){ const x = new Date(hoje); x.setDate(x.getDate() - k); if (x.getFullYear() !== y) break;
    if (x.getDay() === 0) { const a = 90 + (k * 7) % 31, c = 20 + k % 9, b = 4 + k % 3; S['Frequência'].push([fmtD(x), 'Domingo - Celebração', a + c + b, a, c, b, 2 + k % 5, '']); }
    if (x.getDay() === MEIO) { const a = 45 + (k * 5) % 17, c = 6 + k % 4, b = k % 3; S['Frequência'].push([fmtD(x), DIA_MEIO, a + c + b, a, c, b, k % 3, '']); } }
  S[TRILHA] = [TABS.trilha.cols.map(c => c[1]),
    ['Juliana Freitas','(11) 99876-5432','Visitante',FASES[0],'Convidado',d(Math.max(1, hoje.getDate()-5)),'Ana Paula Souza',''],
    ['Roberto Dias','(11) 91234-0000','Visitante',FASES[1],'Participando',d(5,(m+11)%12, m ? y : y-1),'Carla Mendes',''],
    ['Diego Alves','(11) 95555-4444','Membro',FASES[1],'Participando',d(1),'',''],
    ['Fábio Nunes','(11) 93333-6666','Membro',FASES[2] || FASES[0],'Concluiu',d(1, (m+10)%12, m > 1 ? y : y-1),'','']];
  S['Núcleo de cuidado'] = [TABS.cuidado.cols.map(c => c[1]),
    ['Dona Maria Aparecida','(11) 98000-1111','Rua das Acácias, 45','Idosa, mora sozinha','Alta','Carla Mendes','Em acompanhamento',d(2),''],
    ['Elaine Rocha','(11) 94444-5555','','Afastada da igreja','Média','Ana Paula Souza','Em acompanhamento',d(1),''],
    ['Família Prado','(11) 91111-8888','Av. Central, 900','Luto','Alta','Bruno Lima','Em acompanhamento',d(Math.max(1, hoje.getDate()-4)),'']];
  const vd = k => { const x = new Date(hoje); x.setDate(x.getDate() + k); return fmtD(x); };
  S['Visitas'] = [TABS.visitas.cols.map(c => c[1]),
    [vd(2),'15:00','Dona Maria Aparecida','Visita','Rua das Acácias, 45','Carla Mendes','Agendada',''],
    [vd(4),'19:30','Família Prado','Visita','Av. Central, 900','Bruno Lima, Fábio Nunes','Agendada',''],
    [vd(-1),'10:00','Elaine Rocha','Ligação','','Ana Paula Souza','Agendada',''],
    [vd(-6),'16:00','Família Prado','Visita','Av. Central, 900','Bruno Lima','Realizada','Oramos com a família']];
  const X = LV.demo;
  S['Louvor - Escalas'] = [TABS.lesc.cols.map(c => c[1]), ...X.escalas().map(e => TABS.lesc.cols.map(([k]) => e[k] ?? ''))];
  S['Louvor - Respostas'] = [TABS.lres.cols.map(c => c[1]), ...X.respostas().map(e => TABS.lres.cols.map(([k]) => e[k] ?? ''))];
  S['Louvor - Músicas'] = [TABS.lmus.cols.map(c => c[1]), ...X.musicas().map(e => TABS.lmus.cols.map(([k]) => (k === 'cifra' ? e.texto : e[k]) ?? ''))];
  S['Louvor - Equipe'] = [TABS.lequ.cols.map(c => c[1]), ...X.equipe().map(e => [...e, ''])];
  S['Louvor - Indisponibilidade'] = [TABS.lind.cols.map(c => c[1]), ['Elaine', vd(10), vd(16), 'Férias']];
  S['Louvor - Avisos'] = [TABS.lavi.cols.map(c => c[1]), [fmtD(hoje), 'Ensaio geral no sábado, às 16h, no templo.', '']];
  for (const m of MODS){ for (const t of Object.values(m.abas || {})) S[t.titulo] = [t.cols.map(c => c[1])]; m.demo?.(S, vd); }
  return S;
}
const demo = {
  S: null,
  st(){ return this.S || (this.S = demoStore()); },
  async meta(){ return { titulo: 'Gestão da igreja (demonstração)', abas: Object.keys(this.st()).map((t, i) => ({ title: t, sheetId: i })) }; },
  async ler(ts){ const o = {}; for (const t of ts) o[t] = (this.st()[t] || []).map(r => r.slice()); return o; },
  async celulas(t, col, l){ const s = this.st()[t]; for (const [n, v] of l) s[n-1][col] = v; },
  async gravar(t, l, v){ const s = this.st()[t]; while (s.length < l) s.push([]); s[l-1] = v.slice(); },
  async incluir(t, v){ this.st()[t].push(v.slice()); },
  async apagar(id, l){ const t = Object.keys(this.st())[id]; this.st()[t].splice(l-1, 1); },
  async incluirVarias(t, rows){ this.st()[t].push(...rows.map(r => r.slice())); },
  async apagarVarias(id, ls){ for (const l of [...ls].sort((a, b) => b - a)) await this.apagar(id, l); },
  async criarAbas(){},
  async eventos(ini, fim){
    const ev = [], add = (dt, titulo, h, local) => { if (dt >= ini && dt < fim) ev.push({ id: '', titulo, ini: dt, dia: h == null, local: local || '', link: '#', desc: '' }); };
    for (let k = -40; k < 400; k++){
      const x = new Date(hoje); x.setDate(x.getDate() + k);
      if (x.getDay() === 0){ const a = new Date(x); a.setHours(18,30); add(a, 'Culto de celebração', 18, 'Templo'); }
      if (x.getDay() === MEIO){ const a = new Date(x); a.setHours(20); add(a, 'Culto de ensino', 20, 'Templo'); }
      if (x.getDay() === 6 && x.getDate() <= 7){ const a = new Date(x); a.setHours(9); add(a, 'Reunião de líderes', 9, 'Sala 2'); }
      if (x.getDate() === 15 && x.getMonth() % 2 === 0) add(new Date(x), 'Ação social no bairro', null, 'Praça central');
    }
    ev.sort((a, b) => a.ini - b.ini); return ev;
  }
};
/* líder: tudo passa pelo Apps Script, com nome e PIN. A planilha privada nunca é aberta no aparelho dele */
const lider = {
  snap: {},
  async pede(q){
    const r = await APP.pinApi({ acao: 'gestao', nome: LIDER.nome, chave: APP.chave(), ...q });
    if (r.sessao === false || r.lider === false){ APP.sairLider(r); throw new Error('seu acesso mudou.'); }
    if (r.mudou){ this.em = 0; carregar(true); }
    if (q.aba) this.sujas.add(q.aba);
    if (r.agenda) this.agenda = r.agenda;
    if (r.erro) throw new Error(r.erro); return r;
  },
  /* depois de gravar, relê só a aba que mudou; de tempos em tempos, tudo */
  sujas: new Set(), em: LIDER?.em || 0,
  async meta(){ let d = LIDER.dados; LIDER.dados = null;
    if (!d){ const so = Date.now() - this.em < 18e4 ? [...this.sujas] : [], r = await this.pede({ op: 'abrir', ...(so.length ? { abas: so } : {}) }); so.forEach(t => this.sujas.delete(t));
      if (r.mins.join() !== LIDER.todos){ location.reload(); return new Promise(() => {}); }
      d = so.length ? { ...this.snap, ...r.dados } : r.dados; if (!so.length){ this.em = Date.now(); this.sujas.clear(); } }
    this.snap = d; return { titulo: '', abas: Object.keys(d).map(t => ({ title: t, sheetId: t })) }; },
  async ler(ts){ return Object.fromEntries(ts.map(t => [t, this.snap[t] || []])); },
  async gravar(t, linha, valores, antes){ await this.pede({ op: 'gravar', aba: t, linha, valores, antes: antes || (this.snap[t] || [])[linha - 1] || [] }); if (linha === 1) (this.snap[t] ||= [])[0] = valores; },
  async incluirVarias(t, rows){ for (let i = 0; i < rows.length; i += 200) await this.pede({ op: 'incluir', aba: t, cab: (this.snap[t] || [])[0] || [], linhas: rows.slice(i, i + 200) }); },
  async incluir(t, vals){ await this.incluirVarias(t, [vals]); },
  async apagarVarias(t, ls){ await this.pede({ op: 'apagar', aba: t, quais: ls.map(l => ({ linha: l, antes: (this.snap[t] || [])[l - 1] || [] })) }); },
  async apagar(t, linha, antes){ await this.pede({ op: 'apagar', aba: t, quais: [{ linha, antes: antes || (this.snap[t] || [])[linha - 1] || [] }] }); },
  async criarAbas(l){ for (const t of l) await this.pede({ op: 'criar', aba: t.titulo, cab: t.cols.map(c => c[1]) }); },
  async eventos(ini, fim){ const r = await this.pede({ op: 'agenda', de: fmtD(ini), ate: fmtD(fim) }); if (r.trouxe){ this.sujas.add('Eventos'); veioDoGoogle(); }
    return r.lista.map(e => { const d = toDate(e.data), h = String(e.hora || '').split(':'); if (e.hora) d.setHours(+h[0], +h[1]); return { id: e.id || '', titulo: e.titulo, ini: d, dia: !e.hora, fim: toDate(e.ate), local: e.local, link: '', desc: '', niver: e.tipo === 'niver' }; }).filter(e => ateDia(e) >= ini && e.ini < fim); }
};
const api = DEMO ? demo : LIDER ? lider : real;

/* cache das abas lidas, com mapeamento por nome de coluna */
const db = { meta: null, faltando: [], abas: {}, carregado: false, erro: '', carregando: null };
function mapear(cab, def){
  const f = cab.map(h => fold(h).replace(/[?:]/g,'').trim());
  const idx = {};
  for (const [k, , al] of def.cols){
    let i = f.findIndex(h => al.some(a => h === a));
    if (i < 0) i = f.findIndex((h, j) => !Object.values(idx).includes(j) && al.some(a => h.startsWith(a)));
    if (i >= 0 && !Object.values(idx).includes(i)) idx[k] = i;
  }
  return idx;
}
async function carregar(force){
  if (db.carregando) return db.carregando;
  if (db.carregado && !force) return;
  db.carregando = (async () => {
    try {
      db.erro = '';
      db.meta = await api.meta();
      let nomes = db.meta.abas.map(a => a.title);
      db.faltando = Object.entries(TABS).filter(([k, t]) => abaLigada(k) && (!LIDER || LIDER.edita.includes(t.titulo)) && !nomes.includes(t.titulo) && !(t.form && nomes.some(n => /^respostas ao formul/i.test(fold(n))))).map(([k]) => k);
      if ((EDITA || LIDER) && !DEMO && db.faltando.length && !db.tentou){ db.tentou = true; /* cria sozinho as abas novas; se não der, fica o botão "Criar agora" */
        try { await api.criarAbas(db.faltando.map(k => TABS[k])); db.meta = await api.meta(); nomes = db.meta.abas.map(a => a.title); db.faltando = []; } catch {} }
      const ler = [];
      for (const [k, t] of Object.entries(TABS)){
        if (!abaLigada(k)) continue;
        const ts = nomes.filter(n => n === t.titulo || (t.form && /^respostas ao formul/i.test(fold(n))));
        ler.push(...ts.map(n => [k, n]));
      }
      const vals = await api.ler(ler.map(x => x[1]));
      for (const k of Object.keys(TABS)) db.abas[k] = [];
      for (const [k, n] of ler){
        const rows = vals[n] || [], cab = rows[0] || [];
        const idx = mapear(cab, TABS[k]), sheetId = db.meta.abas.find(a => a.title === n).sheetId;
        rows.slice(1).forEach((r, i) => {
          if (!r.some(c => String(c).trim() !== '')) return;
          const o = { _aba: n, _linha: i + 2, _raw: r, _cab: cab, _sid: sheetId, _k: k };
          for (const [c] of TABS[k].cols) o[c] = idx[c] != null ? (r[idx[c]] ?? '') : '';
          db.abas[k].push(o);
        });
      }
      db.carregado = true;
    } catch (e) { db.erro = e.status === 404 ? 'naoachou' : e.status === 403 ? 'semacesso' : (e.message || 'erro'); }
    finally { db.carregando = null; }
  })();
  return db.carregando;
}
/* grava um registro (novo ou existente), criando colunas que faltam */
async function salvar(k, rec, novo){
  const def = TABS[k];
  let aba = rec?._aba || def.titulo, cab = rec?._cab;
  if (!cab){ const v = await api.ler([aba]); cab = (v[aba] || [])[0] || def.cols.map(c => c[1]); }
  cab = cab.slice();
  const idx = mapear(cab, def);
  let mudouCab = false;
  for (const [c, nome] of def.cols) if (idx[c] == null && novo[c] !== undefined && novo[c] !== ''){ idx[c] = cab.length; cab.push(nome); mudouCab = true; }
  if (mudouCab) await api.gravar(aba, 1, cab);
  const linha = (rec?._raw || []).slice();
  while (linha.length < cab.length) linha.push('');
  for (const [c] of def.cols) if (idx[c] != null && novo[c] !== undefined) linha[idx[c]] = novo[c];
  if (rec?._linha) await api.gravar(aba, rec._linha, linha, rec._raw); else await api.incluir(aba, linha);
  await carregar(true);
}

/* ---------- login Google ---------- */
let gisP = null;
const gis = () => gisP || (gisP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { gisP = null; no(new Error('Não consegui carregar o login do Google.')); }; document.head.appendChild(s); }));
async function entrar(){
  try {
    await gis();
    const cli = google.accounts.oauth2.initTokenClient({ client_id: cfg('CLIENT_ID'), scope: SCOPES, callback: async r => {
      if (r.error){ toast('Login cancelado.'); return; }
      tok = { access_token: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 };
      sessionStorage.setItem('gestao-tok', JSON.stringify(tok));
      try { const u = await gf('https://openidconnect.googleapis.com/v1/userinfo'); quem = u.email || ''; sessionStorage.setItem('gestao-quem', quem); } catch {}
      db.carregado = false; ev.cache.clear(); render();
    }});
    cli.requestAccessToken({ prompt: '' });
  } catch (e) { toast(e.message); }
}
function sair(silencioso){
  if (tok && window.google?.accounts?.oauth2) try { google.accounts.oauth2.revoke(tok.access_token); } catch {}
  tok = null; quem = ''; sessionStorage.removeItem('gestao-tok'); sessionStorage.removeItem('gestao-quem'); sessionStorage.removeItem('gestao-fin'); sessionStorage.removeItem('gestao-ag');
  db.carregado = false; db.abas = {}; ev.cache.clear();
  if (!silencioso) toast('Você saiu da conta Google.');
  render();
}

/* ---------- ícones ---------- */
/* menu: [tela, nome, ícone, grupo] */
const NAV = [
  ['g-painel', 'Painel', IC.painel, ''],
  ['mes', 'Escalas', IC.escala, 'Cultos'], ['g-escala', 'Montar escala', IC.lapis, 'Cultos'], ['g-louvor', 'Louvor', IC.louvor, 'Cultos'], ['g-freq', 'Frequência', IC.freq, 'Cultos'], ['g-agenda', 'Agenda', IC.agenda, 'Cultos'],
  ['g-membros', 'Membresia', IC.membros, 'Pessoas'], ['g-aniver', 'Aniversariantes', IC.bolo, 'Pessoas'], ['g-amigos', 'Amigos do coração', IC.coracao, 'Pessoas'],
  ['g-trilha', TRILHA, IC.trilha, 'Pessoas'], ['g-cuidado', 'Núcleo de cuidado', IC.cuidado, 'Pessoas'], ['g-oracao', 'Pedidos de oração', IC.oracao, 'Pessoas'],
  ...MODS.flatMap(m => m.nav || []),
  ['g-fin', 'Financeiro', IC.fin, 'Administração'], ['g-acesso', 'PINs da escala', IC.chave, 'Administração'], ['g-lideres', 'Líderes', IC.membros, 'Administração'], ['g-dados', 'Todos os dados', IC.planilha, 'Administração'], ['g-config', 'Configurar', IC.config, 'Administração']
].filter(n => telaLigada(n[0]));
/* líder: o ministério dele vem antes das telas que ele só consulta */
const PESO = h => ['g-agenda', 'g-amigos', 'g-trilha', 'g-aniver'].indexOf(h);
const ABAS_CEL = LIDER ? NAV.map(n => n[0]).sort((a, b) => PESO(a) - PESO(b)).slice(0, 3) : ['g-painel', 'mes', ligado('louvor') ? 'g-louvor' : 'g-membros'];
const INI = LIDER ? ABAS_CEL[0] : NAV[0][0]; /* a primeira tela de quem entrou */

/* ---------- casca: menu lateral ---------- */
if (!LIDER) document.body.classList.add('adm');
const PONTOS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
const linkNav = ([h, t, ic]) => `<a href="#${h}" data-h="${h}">${ic}${esc(t)}</a>`, IGR = cfg('IGREJA') || 'Minha igreja';
const abaCel = h => { const n = NAV.find(x => x[0] === h); return n ? linkNav(n) : ''; };
document.body.insertAdjacentHTML('afterbegin', `${LIDER ? '' : `
<aside class="side" id="gSide" aria-label="Menu do administrador">
  <div class="marca"><img src="/icone-atrio.svg" alt=""><span>Átrio<small>${esc(IGR)}</small></span></div>
  <nav>${['', 'Cultos', 'Pessoas', 'Ministérios', 'Administração'].filter(gr => NAV.some(n => n[3] === gr)).map(gr => (gr ? `<h6>${gr}</h6>` : '') + NAV.filter(n => n[3] === gr).map(linkNav).join('')).join('')}</nav>
  <div class="foot">${window.INSTALAR?.linha() || ''}<div class="eu">${C.LOGO ? `<img src="${esc(C.LOGO)}" alt="">` : `<i class="av2">${esc(iniciais(IGR))}</i>`}<span>Administrador<small class="gConta"></small></span></div>
    <button data-sair class="gSairT" aria-label="Sair" title="Sair">${IC.sair}</button></div>
</aside>`}
<div class="topo noprint" id="gTop"><span class="marca"><img src="/icone-atrio.svg" alt=""><span>Átrio<small>${esc(IGR)}${DEMO ? ' · demonstração' : ''}</small></span></span>
  <button class="busca" data-busca aria-label="Buscar">${IC.busca}<span>Buscar pessoa, música ou tela</span><kbd>Ctrl K</kbd></button>
  <button class="busca opc" data-opcoes aria-label="Mais opções desta tela" hidden>${PONTOS}</button>
  <button class="btn novo" data-mais-novo>${IC.mais}Novo registro</button></div>
${LIDER ? '' : `<nav class="tabs" id="gTabs" aria-label="Menu principal">${abaCel(ABAS_CEL[0])}${abaCel(ABAS_CEL[1])}<button class="fab" data-mais-novo aria-label="Novo registro">${IC.mais}</button>${abaCel(ABAS_CEL[2])}<button data-g-mais>${IC.grade}Mais</button></nav>`}`);
document.querySelector('.app').insertAdjacentHTML('afterend', `<main id="gApp" aria-live="polite"></main>
<dialog id="gDlg" aria-labelledby="gDlgT"><form class="frm" id="gFrm" method="dialog"></form></dialog>`);
const urlGestao = () => cfg('GESTAO_ID') && !DEMO ? `https://docs.google.com/spreadsheets/d/${cfg('GESTAO_ID')}/edit` : '';
const conta = () => DEMO ? 'Modo demonstração' : quem || 'Sem conta Google', rotSair = () => tok ? 'Sair da conta Google' : 'Sair do modo admin';
const menuMais = () => folha('Menu', `<button class="find fbusca" data-busca>${IC.busca}Buscar pessoa, música ou tela</button>` + grade(NAV) + `<div class="fl">${urlGestao() && !EDITA ? `<a href="${urlGestao()}" target="_blank" rel="noopener">${IC.planilha}Planilha da gestão</a>` : ''}${window.INSTALAR?.linha() || ''}<button data-sair>${IC.sair}${rotSair()}</button></div>`);
function sairAdmin(){ $('folha').close(); if (tok) sair(); else { location.href = location.pathname.replace(/\/admin\/?$/i, '/'); } }

/* novo registro: o mesmo menu no botão do computador e no + do celular */
const NOVOS = [['membro', 'Membro', IC.membros], ...(SO_LE('aniv') ? [] : [['aniv', 'Aniversariante', IC.bolo, 'cadastro_aniversariantes', 'secretaria']]), ['amigo', 'Visitante', IC.coracao, 'amigos'], ['freq', 'Frequência', IC.freq, 'frequencia'], ['lesc', 'Escala de louvor', IC.louvor, 'louvor'], ['oracao', 'Pedido de oração', IC.oracao, 'oracao'], ['visita', 'Visita', IC.cuidado, 'cuidado'], ['entrada', 'Entrada', IC.fin, 'financeiro'], ['saida', 'Saída', IC.fin, 'financeiro']];
const CRIAR = { membro: () => formMembro(), aniv: () => formAniv(), amigo: () => formAmigo(), oracao: () => formOracao(), entrada: () => formFin(null, 'Entrada'), saida: () => formFin(null, 'Saída'), freq: () => formFreq(), trilha: () => formTrilha(), cuidado: () => formCuidado(), visita: () => formVisita(), lesc: () => formEscala(null) };
const pronto = async () => { if (logado() && !db.carregado) await carregar(); if (logado() && db.carregado) return true; location.hash = '#' + INI; toast('Entre com a conta Google para continuar.'); return false; };
const menuNovo = async () => { if (await pronto()) folha('Novo registro', (priTela() ? `<button class="btn pri larg so-cel" data-pri-tela>${priTela().innerHTML}</button>` : '') + `<div class="gr">${NOVOS.filter(n => (!LIDER || LIDER.mins.includes(n[4] || n[3])) && (innerWidth > 900 || n[0] !== priTela()?.dataset.novo) && (!n[3] || ligado(n[3])) && (n[3] !== 'financeiro' || finLiberado())).map(([k, t, ic]) => `<button data-criar="${k}"><i>${ic}</i>${t}</button>`).join('')}</div>`); };

/* No celular cada linha mostra só o essencial: o WhatsApp vira um ícone e as outras ações vão para "⋯".
   Os botões originais continuam na página (só ficam escondidos) e são eles que recebem o clique. */
const visGh = () => document.querySelector(document.body.classList.contains('gv') ? '#gApp .gh' : '#topoEsc');
const priTela = () => document.body.classList.contains('gv') ? visGh()?.querySelector('.btn.pri') : null;
const opcTela = () => [...(visGh()?.querySelectorAll('.btn:not(.pri):not(.gag)') || []), ...(document.body.classList.contains('gv') ? app().querySelectorAll('.flt>.btn') : document.querySelectorAll('#tiles [data-rec]:not([hidden]),#planilha'))];
const guardadas = new WeakMap();
let opcoes = [];
function abreOpcoes(l, tit = 'Opções'){ opcoes = l; folha(esc(tit), `<div class="fl solta">${l.map((b, i) => `<button data-op="${i}">${b.innerHTML}</button>`).join('')}</div>`); }
function enxuga(){
  const BT = ':is(.bl,.bz,.btn)';
  const ponto = (l, tit) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bl pts so-cel'; b.setAttribute('aria-label', 'Mais ações: ' + tit); b.innerHTML = PONTOS; guardadas.set(b, { l, tit }); return b; };
  for (const li of app().querySelectorAll('.li:not([data-ex])')){ li.dataset.ex = 1;
    const bs = [...li.querySelectorAll(`:scope>${BT},:scope>.row ${BT},:scope>.tx .row ${BT}`)]; const tg = li.querySelector(':scope>.tag'); if (bs.length < 2 && !(bs.length && tg)) continue;
    if (tg){ const c = tg.cloneNode(true); c.classList.add('so-cel'); tg.classList.add('so-pc'); li.querySelector('.tx').append(c); }
    const wa = bs.find(b => b.matches('.bz')), tit = li.querySelector('.tx b')?.textContent || 'Opções'; bs.forEach(b => b.classList.add('so-pc'));
    for (const r of li.querySelectorAll('.row')) if ([...r.children].every(c => c.matches(BT))) r.classList.add('so-pc');
    if (wa){ const c = wa.cloneNode(true); c.classList.replace('so-pc', 'so-cel'); li.append(c); }
    li.append(ponto(bs.filter(b => b !== wa), tit)); }
  for (const c of app().querySelectorAll('.acs:not([data-ex]),.kc>.row:last-child:not([data-ex]),.lve>.row:not([data-ex])')){ c.dataset.ex = 1;
    const bs = [...c.querySelectorAll(`:scope>${BT}`)]; if (bs.length < 2) continue;
    const kc = c.matches('.kc>.row'), wa = bs.find(b => b.matches('.bz')), fica = bs.find(b => b.matches('.pri')) || (!kc && wa) || bs.find(b => b !== wa), l = bs.filter(b => b !== fica && !(kc && b === wa)); l.forEach(b => b.classList.add('so-pc'));
    fica.classList.add('fica'); c.append(ponto(l, c.closest('article')?.querySelector('h3,.tx b,b')?.textContent || 'Opções')); }
  document.querySelector('[data-opcoes]').hidden = !opcTela().length;
}

/* busca geral: telas, pessoas, visitantes e músicas */
let achados = [];
async function abrirBusca(){
  folha('Buscar', `<input class="find" id="bQ" type="search" placeholder="Nome, música ou tela" aria-label="Buscar" autocomplete="off"><div id="bRes"></div>`);
  $('bQ').oninput = listaBusca; listaBusca(); $('bQ').focus();
  if (logado() && !db.carregado){ await carregar(); if ($('bQ')) listaBusca(); }
}
function listaBusca(){
  const q = fold($('bQ').value), tem = (...t) => fold(t.join(' ')).includes(q), l = [];
  for (const n of NAV) if (tem(n[1])) l.push({ ic: n[2], t: n[1], s: 'Abrir tela', f: () => { location.hash = n[0]; } });
  if (q && db.carregado){
    if (!SO_LE('membros')) for (const m of db.abas.membros || []) if (tem(m.nome, m.whats)) l.push({ ic: esc(iniciais(m.nome)), t: m.nome, s: 'Membresia', f: () => formMembro(m) });
    for (const m of SO_LE('aniv') ? [] : db.abas.aniv || []) if (tem(m.nome, m.whats)) l.push({ ic: IC.bolo, t: m.nome, s: 'Aniversariantes', f: () => formAniv(m) });
    if (ligado('amigos')) for (const m of db.abas.amigos || []) if (tem(m.nome, m.whats)) l.push({ ic: esc(iniciais(m.nome)), t: m.nome, s: 'Amigos do coração', f: () => { if (!SO_LE('amigos')) return formAmigo(m); st.amPer = 'tudo'; st.amSit = ''; location.hash === '#g-amigos' ? render() : location.hash = '#g-amigos'; } });
    if (ligado('louvor')) for (const m of db.abas.lmus || []) if (tem(m.nome, m.artista)) l.push({ ic: IC.louvor, t: m.nome, s: m.artista || 'Música', f: () => LV.abrirPalco([{ n: String(m.nome), tom: '' }], 0, cifraLv, infoLv()) });
  }
  if (q && db.carregado) for (const m of UI_MODS) l.push(...(m.busca?.(tem) || []));
  achados = l.slice(0, 20);
  $('bRes').innerHTML = achados.map((x, i) => `<button data-achado="${i}"><i class="av2">${x.ic}</i><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></button>`).join('') || `<p class="vazio">${logado() ? 'Nada encontrado.' : 'Nada encontrado. Entre com a conta Google para buscar pessoas.'}</p>`;
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !$('gDlg').open){ e.preventDefault(); abrirBusca(); } if (e.key === 'Enter' && e.target.id === 'bQ' && achados[0]){ e.preventDefault(); $('folha').close(); achados[0].f(); } });
document.addEventListener('click', e => { const t = k => e.target.closest(`[data-${k}]`); let b;
  if (b = t('op')){ const o = opcoes[+b.dataset.op]; $('folha').close(); o.click(); return; }
  if (t('pri-tela')){ const o = priTela(); $('folha').close(); o?.click(); return; }
  if (t('opcoes')) return abreOpcoes(opcTela()); if (b = e.target.closest('.pts')){ const g = guardadas.get(b); return abreOpcoes(g.l, g.tit); }
  if (t('busca')) abrirBusca(); else if (t('mais-novo')) menuNovo(); else if (t('g-mais')) menuMais(); else if (t('sair')) sairAdmin();
  else if (b = t('criar')){ $('folha').close(); CRIAR[b.dataset.criar](); } else if (b = t('achado')){ $('folha').close(); achados[+b.dataset.achado].f(); } });
function toast(t){ const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3200); }

/* ---------- estado ---------- */
const st = {
  v: INI, y: hoje.getFullYear(), m: hoje.getMonth(),
  busca: '', status: 'Ativo', min: '', falta: '', sel: null, amSit: '', amPer: 'mes', orArea: '', agModo: 'mes', finSel: null
};

/* ---------- formulário genérico ---------- */
let dlgSalvar = null;
function campo(f, v){
  const id = 'gf_' + f.k, val = v ?? '';
  const lbl = f.l + (f.req ? ' *' : '');
  if (f.t === 'select') return `<label for="${id}">${lbl}<select id="${id}" name="${f.k}">${(f.o.includes(val) || !val ? f.o : [val, ...f.o]).map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  if (f.t === 'radio') return `<fieldset><legend>${lbl}</legend><div class="ops">${f.o.map(o => `<label><input type="radio" name="${f.k}" value="${esc(o)}"${fold(o) === fold(val) ? ' checked' : ''}>${esc(o)}</label>`).join('')}</div></fieldset>`;
  if (f.t === 'checks'){ const sel = lista(val).map(fold); const extra = lista(val).filter(x => !f.o.some(o => fold(o) === fold(x)));
    return `<fieldset><legend>${lbl}</legend><div class="ops">${[...f.o, ...extra].map(o => `<label><input type="checkbox" name="${f.k}" value="${esc(o)}"${sel.includes(fold(o)) ? ' checked' : ''}>${esc(o)}</label>`).join('')}</div></fieldset>`; }
  if (f.t === 'area') return `<label for="${id}">${lbl}<textarea id="${id}" name="${f.k}">${esc(val)}</textarea></label>`;
  if (f.t === 'date') return `<label for="${id}">${lbl}<input id="${id}" name="${f.k}" type="date" value="${isoD(toDate(val))}"${f.req ? ' required' : ''}></label>`;
  if (f.t === 'num') return `<label for="${id}">${lbl}<input id="${id}" name="${f.k}" type="number" inputmode="numeric" step="1" min="0" value="${val === '' ? '' : toNum(val)}"${f.req ? ' required' : ''}></label>`;
  if (f.t === 'money') return `<label for="${id}">${lbl}<input id="${id}" name="${f.k}" type="number" inputmode="decimal" step="0.01" min="0" value="${val === '' ? '' : toNum(val)}"${f.req ? ' required' : ''}></label>`;
  return `<label for="${id}">${lbl}<input id="${id}" name="${f.k}" type="${f.t || 'text'}" value="${esc(val)}"${f.req ? ' required' : ''}${f.t === 'tel' ? ' inputmode="tel" placeholder="(11) 90000-0000"' : ''}${f.list ? ` list="${id}_l"` : ''}>${f.list ? `<datalist id="${id}_l">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}</label>`;
}
function formulario({ titulo, campos, valores = {}, onSalvar, onApagar, nota }){
  const linhas = []; let par = [];
  for (const f of campos){ if (f.meia){ par.push(campo(f, valores[f.k])); if (par.length === 2){ linhas.push(`<div class="g">${par.join('')}</div>`); par = []; } } else { if (par.length){ linhas.push(`<div class="g">${par.join('')}</div>`); par = []; } linhas.push(campo(f, valores[f.k])); } }
  if (par.length) linhas.push(`<div class="g">${par.join('')}</div>`);
  $('gFrm').innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">${esc(titulo)}</h2>${nota ? `<p class="note">${nota}</p>` : ''}${linhas.join('')}
    <div class="bt">${onApagar ? `<button type="button" class="bl esq" data-apagar>Apagar</button>` : ''}<button type="button" class="bl" data-fechar>Cancelar</button><button type="submit" class="btn pri" data-ok>Salvar</button></div>`;
  dlgSalvar = async () => {
    const fd = new FormData($('gFrm')), o = {};
    for (const f of campos){
      if (f.t === 'checks') o[f.k] = fd.getAll(f.k).join(', ');
      else if (f.t === 'date'){ const v = fd.get(f.k); o[f.k] = v ? fmtD(toDate(v)) : ''; }
      else if (f.t === 'money') o[f.k] = Math.round(toNum(fd.get(f.k)) * 100) / 100;
      else if (f.t === 'num'){ const v = String(fd.get(f.k) ?? '').trim(); o[f.k] = v === '' ? '' : Math.round(toNum(v)); }
      else o[f.k] = String(fd.get(f.k) ?? '').trim();
    }
    for (const f of campos) if (f.req && (o[f.k] === '' || o[f.k] === 0)){ toast(`Preencha: ${f.l}.`); return; }
    const b = $('gFrm').querySelector('[data-ok]'); b.disabled = true; b.textContent = 'Salvando…';
    try { await onSalvar(o); $('gDlg').close(); render(); }
    catch (e) { toast('Não salvou: ' + e.message); b.disabled = false; b.textContent = 'Salvar'; }
  };
  $('gFrm').onclick = async e => {
    if (e.target.closest('[data-fechar]')) $('gDlg').close();
    const ap = e.target.closest('[data-apagar]');
    if (ap){
      if (ap.dataset.c !== '1'){ ap.dataset.c = '1'; ap.textContent = 'Toque de novo para apagar'; return; }
      ap.disabled = true; ap.textContent = 'Apagando…';
      try { await onApagar(); $('gDlg').close(); render(); toast('Apagado.'); } catch (er) { toast('Não apagou: ' + er.message); ap.disabled = false; }
    }
  };
  $('gDlg').showModal();
  $('gFrm').querySelector('input,select,textarea')?.focus();
}
document.addEventListener('submit', e => { if (e.target.id === 'gFrm'){ e.preventDefault(); dlgSalvar && dlgSalvar(); } });
const apagarReg = r => async () => { await api.apagar(r._sid, r._linha, r._raw); await carregar(true); };

/* formulários de cada área */
const nomesMembros = () => (db.abas.membros || []).map(r => String(r.nome)).filter(Boolean);
const todosMin = () => [...new Set((db.abas.membros || []).flatMap(r => lista(r.mins)))].sort((a, b) => a.localeCompare(b, 'pt'));
function formMembro(r, pre){
  formulario({ titulo: r ? 'Editar membro' : 'Novo membro', valores: r || pre || { status: 'Ativo' },
    campos: [ { k: 'nome', l: 'Nome completo', req: 1 }, { k: 'whats', l: 'WhatsApp', t: 'tel', meia: 1 }, { k: 'email', l: 'E-mail', t: 'email', meia: 1 },
      { k: 'nasc', l: 'Data de nascimento', t: 'date', meia: 1 }, { k: 'desde', l: 'Membro desde', t: 'date', meia: 1 },
      { k: 'status', l: 'Status', t: 'select', o: STATUS_MEMBRO, meia: 1 }, { k: 'batismo', l: 'Batizado(a)', t: 'select', o: ['', 'Sim', 'Não'], meia: 1 },
      { k: 'mins', l: 'Ministérios', t: 'checks', o: [...new Set(['Louvor','Diaconia','Intercessão','Recepção','Start Kids','Mídia e som', ...todosMin()])] },
      { k: 'end', l: 'Endereço' }, { k: 'obs', l: 'Observações', t: 'area' } ],
    onSalvar: async o => { await salvar('membros', r, o); if (pre?._amigo) await salvar('amigos', pre._amigo, { sit: 'Virou membro' }); toast(r ? 'Membro atualizado.' : 'Membro cadastrado.'); },
    onApagar: r && apagarReg(r) });
}
function formAmigo(r){
  formulario({ titulo: r ? 'Editar cartão' : 'Novo cartão de visitante', nota: r ? '' : 'Os mesmos campos do cartão “Dados de contato”.', valores: r || { data: fmtD(hoje), sit: 'Novo' },
    campos: [ { k: 'nome', l: 'Nome', req: 1 }, { k: 'whats', l: 'Celular / WhatsApp', t: 'tel', meia: 1 }, { k: 'data', l: 'Data da visita', t: 'date', meia: 1 },
      { k: 'igreja', l: 'Pertence a alguma igreja?', t: 'radio', o: ['Sim', 'Não'] }, { k: 'qual', l: 'Se sim, qual?' },
      { k: 'como', l: 'Como conheceu a nossa igreja?', t: 'radio', o: COMO },
      { k: 'necs', l: 'Áreas de maior necessidade', t: 'checks', o: NECESSIDADES },
      { k: 'sit', l: 'Acompanhamento', t: 'select', o: SIT_AMIGO, meia: 1 }, { k: 'resp', l: 'Responsável pelo contato', list: nomesMembros(), meia: 1 },
      { k: 'obs', l: 'Observações', t: 'area' } ],
    onSalvar: async o => { await salvar('amigos', r, o); toast(r ? 'Cartão atualizado.' : 'Cartão cadastrado.'); },
    onApagar: r && apagarReg(r) });
}
function formOracao(r){
  formulario({ titulo: r ? 'Editar pedido' : 'Novo pedido de oração', valores: r ? { ...r, lib: r.lib || 'Não' } : { data: fmtD(hoje), sit: 'Orando', area: st.orArea || '', lib: 'Não' },
    campos: [ { k: 'nome', l: 'Quem pediu', list: [...nomesMembros(), 'Anônimo'], meia: 1 }, { k: 'data', l: 'Data', t: 'date', meia: 1 },
      { k: 'pedido', l: 'Pedido', t: 'area', req: 1 }, { k: 'area', l: 'Área', t: 'select', o: ['', ...NECESSIDADES, 'Saúde física', 'Família', 'Trabalho', 'Outros'], meia: 1 },
      { k: 'sit', l: 'Situação', t: 'select', o: ['Orando', 'Respondido'], meia: 1 }, ...(ligado('servo_oracao') ? [{ k: 'lib', l: 'Mostrar aos servos no site', t: 'select', o: ['Não', 'Sim, sem o nome', 'Sim, com o nome'] }] : []) ],
    onSalvar: async o => { await salvar('oracao', r, o); toast('Pedido salvo.'); }, onApagar: r && apagarReg(r) });
}
function formFin(r, tipo){
  const t = r?.tipo || tipo || 'Entrada';
  formulario({ titulo: r ? 'Editar lançamento' : (t === 'Saída' ? 'Nova saída' : 'Nova entrada'),
    valores: r || { tipo: t, data: fmtD(st.y === hoje.getFullYear() && st.m === hoje.getMonth() ? hoje : new Date(st.y, st.m, 1)), forma: 'Pix' },
    campos: [ { k: 'tipo', l: 'Tipo', t: 'radio', o: ['Entrada', 'Saída', 'Transferência'] }, { k: 'data', l: 'Data', t: 'date', req: 1, meia: 1 }, { k: 'valor', l: 'Valor (R$)', t: 'money', req: 1, meia: 1 },
      { k: 'cat', l: 'Categoria', list: [...new Set([...CAT.Entrada, ...CAT['Saída']])], req: 1, meia: 1 }, { k: 'forma', l: 'Forma de pagamento', t: 'select', o: FORMAS, meia: 1 },
      { k: 'desc', l: 'Descrição' } ],
    onSalvar: async o => { await salvar('fin', r, o); toast('Lançamento salvo.'); }, onApagar: r && apagarReg(r) });
}

/* ---------- agenda (Google Agenda) ---------- */
const ev = { cache: new Map(), erro: '', em: 0 };
const soDia = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), ateDia = e => e.fim && e.fim > e.ini ? e.fim : soDia(e.ini);
const noDia = (e, d) => soDia(e.ini) <= d && ateDia(e) >= d;
/* os quadradinhos do mês mostram também os dias vizinhos: a agenda é lida para todos eles */
const grade6 = (y, m) => { const a = new Date(y, m, 1); a.setDate(1 - a.getDay()); const b = new Date(a); b.setDate(b.getDate() + 42); return [a, b]; };
/* na lista do mês entra também o que falta acontecer nos últimos dias do mês anterior */
const doMes = (es, y, m) => es.filter(e => e.ini < new Date(y, m + 1, 1) && (ateDia(e) >= new Date(y, m, 1) || (!e.niver && ateDia(e) >= hoje)));
/* evento mudado direto no Google: o Apps Script atualiza a aba "Eventos" e o app relê. Para o líder, o script confere sozinho a cada leitura */
const livre = () => !$('gDlg').open && !$('folha').open && !app().contains(document.activeElement?.closest('input,textarea,select'));
async function veioDoGoogle(){ await carregar(true); if (['g-eventos', 'g-agenda'].includes(st.v) && livre()) render(); }
async function confereGoogle(){
  if (LIDER || DEMO || !ligado('eventos') || !APP.PIN_URL) return;
  try { if ((await APP.pinApi({ acao: 'alinhar_agenda' })).agenda?.trouxe){ ev.cache.clear(); await veioDoGoogle(); } } catch {}
}
addEventListener('visibilitychange', () => { if (!document.hidden && ['g-eventos', 'g-agenda'].includes(st.v) && logado() && Date.now() - ev.em > 6e4 && livre()) render(); });
async function eventos(ini, fim){
  const k = ini.toISOString() + fim.toISOString();
  if (Date.now() - ev.em > 6e4){ ev.cache.clear(); ev.em = Date.now(); confereGoogle(); } /* a agenda lida vale por um minuto */
  if (!ev.cache.has(k)) ev.cache.set(k, api.eventos(ini, fim).then(x => { ev.erro = ''; return x; }).catch(e => { ev.cache.delete(k); ev.erro = e.status === 404 ? 'Não encontrei essa agenda. Confira o ID em Configurar.' : e.status === 403 ? 'Sua conta não tem acesso a essa agenda.' : e.message; return null; }));
  return ev.cache.get(k);
}
const hora = e => e.dia ? 'Dia todo' : `${pad(e.ini.getHours())}:${pad(e.ini.getMinutes())}`;
const novoEvento = () => 'https://calendar.google.com/calendar/render?action=TEMPLATE' + (cfg('AGENDA_ID') ? '&src=' + encodeURIComponent(cfg('AGENDA_ID')) : '');
const btAgenda = () => ligado('agenda') ? lnk(APP.agendaGoogle(), 'Google Agenda', 'btn gag', IC.ext) : ''; /* sempre à vista, também no celular */

/* ---------- cálculos ---------- */
/* aniversários: a data de nascimento dos membros mais a aba "Aniversariantes", que a Secretaria preenche. Quem está nos dois aparece uma vez, com a data da Membresia */
const bissexto = y => new Date(y, 1, 29).getMonth() === 1;
const numMes = s => { const f = fold(s).replace(/[^a-z]/g, ''), i = MESES.findIndex(m => fold(m) === f || fold(m).slice(0, 3) === f); return i + 1; }; /* só o nome do mês: “Maria” não é março */
/* lê a data como a pessoa escreveu: 15/03/1990, 15/03, 15-mar, 15 de março, 1990-03-15 ou a data do Excel. Devolve { d, m, y }, com y 0 quando não há ano */
function lerNiver(v){
  if (v === '' || v == null) return null;
  let d, m, y = 0;
  if (typeof v === 'number'){ if (v < 366 || v > 80000) return null; const x = toDate(Math.floor(v)); d = x.getDate(); m = x.getMonth() + 1; y = x.getFullYear(); }
  else { const s = fold(v); let q;
    if (q = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/)){ y = +q[1]; m = +q[2]; d = +q[3]; }
    else if (q = s.match(/^(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{4}|\d{2}))?(?!\d)/)){ d = +q[1]; m = +q[2]; y = q[3] || 0; }
    else if (q = s.match(/^(\d{1,2})[ºo]?\s*(?:de\s+|[\/.-]\s*)?([a-z]{3,})\.?(?:\s*(?:de\s+|[\/.-]\s*)?(\d{4}|\d{2}))?(?!\d)/)){ d = +q[1]; m = numMes(q[2]); y = q[3] || 0; }
    else return null;
    if (typeof y === 'string') y = y.length === 2 ? +y + (+y >= hoje.getFullYear() % 100 ? 1900 : 2000) : +y; }
  if (y >= hoje.getFullYear() || y <= 1900) y = 0; /* o Excel põe o ano atual em quem digita só dia e mês */
  return m >= 1 && m <= 12 && d >= 1 && d <= new Date(y || 2000, m, 0).getDate() ? { d, m, y } : null;
}
const txNiver = n => `${pad(n.d)}/${pad(n.m)}${n.y ? '/' + n.y : ''}`;
function comNiver(){
  const ok = l => (l || []).map(r => ({ r, n: lerNiver(r.nasc) })).filter(x => x.n && String(x.r.nome).trim());
  const m = ok((db.abas.membros || []).filter(r => !fold(r.status) || ['ativo', 'afastado'].includes(fold(r.status)))), ja = new Set(m.map(x => fold(x.r.nome)));
  return m.concat(ok(db.abas.aniv).filter(x => !ja.has(fold(x.r.nome))));
}
/* agenda completa: Google Agenda mais os aniversários. Para o líder, os dois já vêm juntos do Apps Script */
async function agendaToda(ini, fim){
  const es = await eventos(ini, fim); if (!es || !ligado('cadastro_aniversariantes')) return es;
  if (LIDER && !DEMO) return es.slice().sort((a, b) => a.ini - b.ini);
  const ja = a => es.some(e => +new Date(e.ini.getFullYear(), e.ini.getMonth(), e.ini.getDate()) === +a.d && /niver/.test(fold(e.titulo)) && fold(e.titulo).includes(fold(primeiro(a.r.nome)))); /* já marcado à mão no Google */
  return [...es, ...aniversariantes(ini, Math.round((fim - ini) / 864e5)).filter(a => !ja(a)).map(a => ({ id: '', titulo: 'Aniversário de ' + a.r.nome, ini: a.d, dia: true, local: '', link: '', desc: '', niver: true }))].sort((a, b) => a.ini - b.ini);
}
const celNiver = t => `<span class="ev niv" title="${esc(t)}">${IC.bolo}${esc(t.replace(/^Aniversário de /, ''))}</span>`;
const notaNiver = n => n ? `<p class="nvn">${IC.bolo}${n} ${n > 1 ? 'aniversários' : 'aniversário'}</p>` : '';
/* eventos e aniversários nunca na mesma lista: dois quadros, cada um com a sua cor. l = [{ d, t }] */
const quadroNiver = (l, m) => l.length ? `<section class="gcard nvc"><h2>${IC.bolo}Aniversários de ${MESES[m].toLowerCase()}<span class="n">${l.length}</span></h2>${l.map(a => `<div class="li"><span class="dt"><b>${pad(a.d.getDate())}</b>${MESES[a.d.getMonth()].slice(0, 3)}</span><div class="tx"><b>${esc(a.t.replace(/^Aniversário de /, ''))}</b><small>${+soDia(a.d) === +hoje ? 'Hoje! 🎉' : DIAS[a.d.getDay()]}</small></div></div>`).join('')}</section>` : '';
const legNiver = tem => tem ? '<p class="nvg"><span>Evento</span><span class="nv">Aniversário</span></p>' : '';
function aniversariantes(ini, dias){
  const out = [], fim = new Date(ini); fim.setDate(fim.getDate() + dias);
  for (const { r, n } of comNiver()) for (let y = ini.getFullYear(); y <= fim.getFullYear(); y++){
    const d = new Date(y, n.m - 1, n.d === 29 && n.m === 2 && !bissexto(y) ? 28 : n.d);
    if (d >= ini && d < fim) out.push({ r, d, idade: n.y ? y - n.y : null });
  }
  return out.sort((a, b) => a.d - b.d || String(a.r.nome).localeCompare(String(b.r.nome), 'pt'));
}
function finMes(y, m){
  const l = (db.abas.fin || []).filter(r => mesmoMes(toDate(r.data), y, m));
  const ent = l.filter(r => !/^(s|t)/i.test(fold(r.tipo)));
  const sai = l.filter(r => /^s/i.test(fold(r.tipo)));
  const soma = a => a.reduce((s, r) => s + toNum(r.valor), 0);
  return { l, ent, sai, e: soma(ent), s: soma(sai), saldo: soma(ent) - soma(sai) };
}
const sitAmigo = r => { const f = fold(r.sit); return SIT_AMIGO.find(s => fold(s) === f) || (f ? r.sit : 'Novo'); };
const tagSit = s => `<span class="tag ${{ 'Novo': 'am', 'Contatado': 'az', 'Voltou': 'ok', 'Virou membro': 'ok' }[s] || 'cz'}">${esc(s)}</span>`;
const tagStatus = s => `<span class="tag ${{ ativo: 'ok', afastado: 'am', inativo: 'cz', transferido: 'cz' }[fold(s)] || 'cz'}">${esc(s || 'Ativo')}</span>`;
const msgBoasVindas = n => `Olá, ${primeiro(n)}! Aqui é da ${cfg('IGREJA') || 'igreja'}. Foi uma alegria receber você no nosso culto! Se precisar de oração ou quiser conversar, conte com a gente. Deus abençoe!`;
const msgAniver = n => `Feliz aniversário, ${primeiro(n)}! 🎉 Que Deus abençoe sua vida com saúde, paz e muita alegria neste novo ano. Com carinho, ${cfg('IGREJA') || 'sua igreja'}.`;

/* ---------- telas ---------- */
const app = () => $('gApp');
const cab = (t, sub, dir = '') => `<div class="gh"><h1>${t}${sub ? `<small>${sub}</small>` : ''}</h1>${DEMO ? '<span class="demo-b">Demonstração</span>' : ''}${dir}</div>`;
const mnav = (lab, id = 'mn') => `<div class="mnv noprint" data-mnv="${id}"><button data-mv="-1" aria-label="Mês anterior">‹</button><b>${lab}</b><button data-mv="1" aria-label="Próximo mês">›</button></div>`;
const lnk = (u, t, cls = 'bz', ic = IC.zap) => u ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${ic}${t}</a>` : '';

function telaLogin(){
  const semCfg = !DEMO && (!cfg('CLIENT_ID') || !cfg('GESTAO_ID'));
  app().innerHTML = `<div class="gcard login">
    <img src="/icone-atrio.svg" alt="">
    <h1>Área do administrador</h1>
    ${semCfg ? `<p>Falta ligar o site à sua conta Google e à planilha privada. É feito uma vez só.</p><a class="btn pri" href="#g-config">Configurar agora</a>`
    : `<p>Membresia, visitantes e finanças ficam numa planilha privada. Entre com a conta Google que tem acesso a ela.</p>
       <button class="gbtn" id="gEntrar"><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Entrar com Google</button>`}
    <p class="note">A escala continua aberta para todos. Só esta área pede login.</p></div>`;
  const b = $('gEntrar'); if (b) b.onclick = entrar;
}

function telaErro(){
  if (LIDER){ app().innerHTML = cab('Não consegui abrir os dados') + `<div class="aviso vm">Confira a internet e tente de novo.</div><div class="row"><button class="btn pri" id="gTentar">Tentar de novo</button></div>`; $('gTentar').onclick = () => { db.carregado = false; render(); }; return; }
  const m = { naoachou: 'Não encontrei a planilha da gestão. Confira o link em Configurar.', semacesso: `A conta ${esc(quem)} não tem acesso à planilha da gestão. Peça para o dono compartilhar a planilha com esse e-mail.` }[db.erro] || esc(db.erro);
  app().innerHTML = cab('Não consegui abrir os dados') + `<div class="aviso vm">${m}</div><div class="row"><button class="btn" id="gTentar">Tentar de novo</button><a class="btn" href="#g-config">Configurar</a><button class="btn" id="gTroca">Entrar com outra conta</button></div>`;
  $('gTentar').onclick = () => { db.carregado = false; render(); };
  $('gTroca').onclick = () => sair(true);
}

function avisoAbas(){
  if (!db.faltando.length) return '';
  return `<div class="aviso noprint">A planilha ainda não tem ${db.faltando.length > 1 ? 'as abas' : 'a aba'} ${db.faltando.map(k => `“${TABS[k].titulo}”`).join(', ')}. <button class="btn pri" id="gCriarAbas" style="margin-left:8px;min-height:38px">Criar agora</button></div>`;
}

/* PAINEL */
const mesesPub = new Map();
const mesPub = async (y, m) => { if (y !== ANO || m < 0 || m > 11) return null; const k = `${y}-${m}`; if (!mesesPub.has(k)) mesesPub.set(k, APP.mes(m).catch(() => { mesesPub.delete(k); return null; })); return mesesPub.get(k); };
async function proximoCulto(){
  const y = hoje.getFullYear(), m0 = y < ANO ? 0 : y > ANO ? 12 : hoje.getMonth();
  for (let m = m0; m < Math.min(12, m0 + 3); m++){ const md = await mesPub(ANO, m); const cu = md?.cultos.find(c => c.data >= hoje); if (cu) return { cu, areas: md.areas }; }
  return null;
}
const nomesArea = (a, cu) => a.roles.map(([r]) => cu.slots[a.id + '.' + r]).filter(Boolean);
const quando = d => { const n = Math.round((d - hoje) / 864e5); return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n < 7 ? `Em ${n} dias` : `${DIAS[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth()+1)}`; };
const secP = (ic, t, href, corpo, n = '') => `<section class="gcard ps"><h2>${ic}${t}${n !== '' ? `<span class="ct">${n}</span>` : ''}<a class="mais" href="${href}">Ver tudo</a></h2>${corpo}</section>`;
const secCel = (...a) => secP(...a).replace('gcard ps', 'gcard ps so-pc'); /* no celular fica no menu */
async function telaPainel(){
  const y = hoje.getFullYear(), m = hoje.getMonth(), L = ligado;
  const mem = db.abas.membros || [], am = db.abas.amigos || [], vis = db.abas.visitas || [];
  const ativos = mem.filter(r => !fold(r.status) || fold(r.status) === 'ativo').length;
  const visM = am.filter(r => mesmoMes(toDate(r.data), y, m)).length, pm = m ? m - 1 : 11, py = m ? y : y - 1;
  const dd = visM - am.filter(r => mesmoMes(toDate(r.data), py, pm)).length;
  const f = finMes(y, m), anivs = aniversariantes(hoje, 7);
  const contatar = am.filter(r => sitAmigo(r) === 'Novo').sort((a, b) => (toDate(b.data) || 0) - (toDate(a.data) || 0));
  const freq = (db.abas.freq || []).filter(r => toDate(r.data)).sort((a, b) => toDate(b.data) - toDate(a.data)), ultD = freq.find(r => grupoCulto(r) === 'Domingo');
  const orando = (db.abas.oracao || []).filter(r => fold(r.sit) !== 'respondido');
  const abertas = vis.filter(r => fold(r.sit || 'agendada') === 'agendada').sort((a, b) => (dataHora(a) || 0) - (dataHora(b) || 0));

  /* o que pede ação, do mais urgente para o menos */
  const at = [], acao = (cor, ic, t, s, href, bt = '') => at.push(`<div class="at"><i style="--c:${cor}">${ic}</i><a href="${href}"><b>${t}</b><small>${s}</small></a>${bt}</div>`);
  const atras = abertas.filter(r => toDate(r.data) && toDate(r.data) < hoje);
  if (L('cuidado') && atras.length) acao('#c02d1c', IC.cuidado, `${atras.length} ${atras.length > 1 ? 'visitas atrasadas' : 'visita atrasada'}`, esc(atras.map(r => r.pessoa).slice(0, 3).join(', ')), '#g-cuidado');
  if (L('louvor')) for (const e of escalasLouvor().filter(e => e.d >= hoje && e.pub)) for (const r of respostasDe(e.id).filter(r => r.resp === 'Não posso' && lvEquipe(e).some(p => fold(p.n) === fold(r.nome)))) acao('#c02d1c', IC.louvor, `${esc(r.nome)} não pode no louvor`, `${DIAS[e.d.getDay()]}, ${fmtD(e.d).slice(0,5)}. Falta trocar`, '#g-louvor');
  const nh = anivs.filter(a => +a.d === +hoje);
  if (nh.length === 1) acao('#8a5200', IC.bolo, `${esc(nh[0].r.nome)} faz aniversário hoje`, nh[0].idade ? `${nh[0].idade} anos` : 'Mande uma mensagem', '#g-aniver', lnk(zap(nh[0].r.whats, msgAniver(nh[0].r.nome)), 'Parabéns'));
  else if (nh.length) acao('#8a5200', IC.bolo, `${nh.length} aniversários hoje`, esc(nh.map(a => primeiro(a.r.nome)).join(', ')), '#g-aniver');
  if (L('amigos') && contatar.length) acao('#8a5200', IC.coracao, `${contatar.length} ${contatar.length > 1 ? 'visitantes aguardam' : 'visitante aguarda'} contato`, esc(contatar.slice(0, 3).map(r => primeiro(r.nome)).join(', ')) + (contatar.length > 3 ? ` e mais ${contatar.length - 3}` : ''), '#g-amigos');
  if (L('frequencia') && freq.length){ const d = new Date(hoje); d.setDate(d.getDate() - (d.getDay() || 7)); if (!freq.some(r => +toDate(r.data) === +d)) acao('#5a6581', IC.freq, 'Frequência de domingo sem registro', fmtD(d), '#g-freq'); }

  for (const u of UI_MODS) u.atencao?.(acao);

  const kpi = (href, cor, ic, rot, v, sub) => `<a href="${href}"><i style="--c:${cor}">${ic}</i><span>${rot}</span><b>${v}</b><small>${sub}</small></a>`;
  const mp = MESES[pm].toLowerCase(), kp = [ kpi('#g-membros', 'var(--pri)', IC.membros, 'Membros ativos', ativos, `${mem.length} no cadastro`),
    L('amigos') && kpi('#g-amigos', '#c23a72', IC.coracao, `Visitantes em ${MESES[m].toLowerCase()}`, visM, dd === 0 ? `igual a ${mp}` : `<span class="${dd > 0 ? 'up' : 'dn'}">${dd > 0 ? '+' : '−'}${Math.abs(dd)}</span> que ${mp}`),
    L('frequencia') && kpi('#g-freq', '#0b7f81', IC.freq, 'Último domingo', ultD ? toNum(ultD.pres) : '0', ultD ? `presentes em ${fmtD(toDate(ultD.data)).slice(0,5)}` : 'sem registro'),
    L('financeiro') && (finLiberado() ? kpi('#g-fin', '#15803d', IC.fin, `Saldo de ${MESES[m].toLowerCase()}`, brlC(f.saldo), `${brlC(f.e)} entraram`) : kpi('#g-fin', '#15803d', IC.cadeado, 'Financeiro', 'Protegido', 'abrir com PIN')) ].filter(Boolean);
  /* presença nos últimos domingos */
  const doms = freq.filter(r => grupoCulto(r) === 'Domingo').slice(0, 8).reverse(), pr = doms.map(r => toNum(r.pres)), mxD = Math.max(1, ...pr);
  const graf = !L('frequencia') ? '' : `<section class="gcard ps gr1"><h2>Presença aos domingos<a class="mais" href="#g-freq">Ver tudo</a></h2>${doms.length ? `<div class="num"><b>${media(pr)}</b><span>pessoas em média, nos últimos ${doms.length} domingos</span></div>
    <div class="cols" role="group" aria-label="Presença por domingo">${doms.map((r, i) => `<div tabindex="0" aria-label="${fmtD(toDate(r.data)).slice(0,5)}: ${pr[i]} presentes" class="${i === doms.length - 1 ? 'on' : ''}"><i style="--h:${pr[i] / mxD * 100}%"><em>${pr[i]}</em></i><small>${fmtD(toDate(r.data)).slice(0,5)}</small></div>`).join('')}</div>` : '<p class="vazio">Registre a frequência dos cultos para ver o gráfico aqui.</p>'}</section>`;

  const visNovos = L('amigos') && secP(IC.coracao, 'Novos visitantes', '#g-amigos', contatar.length ? contatar.slice(0, 4).map(r => `<div class="li"><span class="av2">${esc(iniciais(r.nome))}</span><div class="tx"><b>${esc(r.nome)}</b><small>${fmtD(toDate(r.data)) || ''}</small></div>${lnk(zap(r.whats, msgBoasVindas(r.nome)), '', 'bz').replace('<a ', '<a aria-label="Mandar boas-vindas" title="Mandar boas-vindas" ')}</div>`).join('') : '<p class="vazio">Todos já receberam contato.</p>', contatar.length);
  const semana = [ L('agenda') && secP(IC.agenda, 'Agenda', '#g-agenda', '<div id="pEv" class="evl"><p class="vazio">Carregando…</p></div>'),
    secP(IC.bolo, 'Aniversariantes', '#g-aniver', anivs.length ? anivs.slice(0, 4).map(a => `<div class="li"><span class="av2">${esc(iniciais(a.r.nome))}</span><div class="tx"><b>${esc(a.r.nome)}</b><small>${quando(a.d)}</small></div></div>`).join('') : '<p class="vazio">Ninguém nos próximos 7 dias.</p>', anivs.length) ].filter(Boolean);

  const porArea = {}; for (const r of orando) porArea[r.area || 'Outros'] = (porArea[r.area || 'Outros'] || 0) + 1;
  for (const r of am.filter(r => sitAmigo(r) !== 'Virou membro')) for (const n of lista(r.necs)) porArea[n] = (porArea[n] || 0) + 1;
  const ars = Object.entries(porArea).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const nf = FASES.map((_, i) => (db.abas.trilha || []).filter(r => faseIdx(r) === i && sitTrilha(r) !== 'Concluiu').length);
  const cuidado = [ visNovos, L('trilha') && secCel(IC.trilha, esc(TRILHA), '#g-trilha', `<ol class="fs">${FASES.map((n, i) => `<li class="${nf[i] ? 'on' : ''}"><i>${nf[i]}</i><span>${esc(n)}</span></li>`).join('')}</ol>`),
    L('cuidado') && secCel(IC.cuidado, 'Próximas visitas', '#g-cuidado', abertas.length ? abertas.slice(0, 4).map(r => { const d = toDate(r.data); return `<div class="li"><div class="tx"><b>${esc(r.pessoa)}</b><small>${esc(r.tipo || 'Visita')}${d ? ` · ${d < hoje ? 'atrasada, ' + fmtD(d).slice(0,5) : quando(d)}` : ''}${r.hora ? ', ' + esc(r.hora) : ''}</small></div></div>`; }).join('') : '<p class="vazio">Nenhuma visita agendada.</p>'),
    (L('oracao') || L('amigos')) && secCel(IC.oracao, 'Oração por área', L('oracao') ? '#g-oracao' : '#g-amigos', ars.length ? `<ul class="arl">${ars.map(([a, n]) => `<li><span>${esc(a)}</span><b>${n}</b></li>`).join('')}</ul>` : '<p class="vazio">Nenhum pedido ainda.</p>') ].filter(Boolean);

  const q = cuidado.length % 3 ? 'q' : '';
  app().innerHTML = cab('Visão geral', `${DIAS[hoje.getDay()]}, ${hoje.getDate()} de ${MESES[m].toLowerCase()} de ${y}`) + avisoAbas() + `<div class="dash">
  <nav class="card kps" aria-label="Números">${kp.join('')}</nav>
  ${graf}<section class="capa${graf ? '' : ' larga'}" id="pCu"><small>Próximo culto</small><p>Carregando a escala…</p></section>
  <section class="gcard ps at1"><h2>Precisa de atenção${at.length ? `<span class="ct vm">${at.length}</span>` : ''}</h2><div class="ats">${at.slice(0, 3).join('') + (at.length > 3 ? `<details class="dmais"><summary>Ver mais ${at.length - 3}</summary>${at.slice(3).join('')}</details>` : '') || '<p class="vazio">Tudo em dia por aqui.</p>'}</div></section>
  ${semana.join('')}
  ${cuidado.length ? `<h2 class="pt so-pc">Cuidado com as pessoas</h2>${cuidado.map(c => c.replace('gcard ps', 'gcard ps ' + q)).join('')}` : ''}</div>`;
  proximoCulto().then(p => { const el = $('pCu'); if (!el || st.v !== 'g-painel') return;
    if (!p){ el.innerHTML = '<small>Próximo culto</small><p>Nenhum culto futuro na planilha da escala.</p>'; return; }
    const { cu, areas } = p, pri = areas.filter(a => /prega|palavra|oferta|diacon|louvor/.test(a.id)).slice(0, 4), faltam = areas.filter(a => !nomesArea(a, cu).length);
    el.innerHTML = `<div class="hd"><span class="hdt"><b>${pad(cu.data.getDate())}</b>${MESES[cu.data.getMonth()].slice(0,3)}</span><div><small>Próximo culto: ${quando(cu.data).toLowerCase()}</small><h2>${esc(cu.tipo)}</h2></div></div>
      <dl>${pri.map(a => { const n = nomesArea(a, cu); return `<div><dt>${esc(a.nome)}</dt><dd>${n.length ? esc(n.slice(0, 3).join(', ')) + (n.length > 3 ? ` e mais ${n.length - 3}` : '') : '<i>a definir</i>'}</dd></div>`; }).join('')}</dl>
      <div class="hf"><p>${faltam.length ? `${faltam.length} de ${areas.length} áreas ainda sem ninguém` : 'Todas as áreas preenchidas'}</p><a href="#enviar">Enviar no WhatsApp</a><a href="#mes">Ver escala</a></div>`; });
  if (!L('agenda')) return;
  const fim = new Date(hoje); fim.setDate(fim.getDate() + 30);
  const es = await eventos(hoje, fim); if (st.v !== 'g-painel' || !$('pEv')) return;
  $('pEv').innerHTML = !es ? `<p class="vazio">${esc(ev.erro || 'Agenda indisponível.')}</p>` : es.length ? es.slice(0, 4).map(itemEv).join('') : '<p class="vazio">Nada nos próximos 30 dias.</p>';
}
const itemEv = e => `<div class="li"><span class="dt"><b>${pad(e.ini.getDate())}</b>${MESES[e.ini.getMonth()].slice(0,3)}</span><div class="tx"><b>${esc(e.titulo)}</b><small>${DIAS[e.ini.getDay()]}${e.niver ? '' : ` · ${hora(e)}`}${+ateDia(e) > +soDia(e.ini) ? ` · até ${fmtD(ateDia(e)).slice(0, 5)}` : ''}${e.local ? ' · ' + esc(e.local) : ''}</small></div></div>`;

/* MEMBRESIA */
const SIT_RAPIDA = ligado('situacao_rapida');
const FALTA = { zap: ['Sem WhatsApp', r => !String(r.whats || '').trim()], nasc: ['Sem data de nascimento', r => !toDate(r.nasc)] };
const sitMembro = r => String(r.status || '').trim() || 'Ativo';
const sitsMembros = () => { const l = [...STATUS_MEMBRO]; for (const r of db.abas.membros || []) if (!l.some(s => fold(s) === fold(sitMembro(r)))) l.push(sitMembro(r)); return l; };
let mVis = []; /* as pessoas que estão na tela, na ordem da lista */
function telaMembros(){
  const mem = db.abas.membros || [], mins = todosMin();
  st.sel = null;
  app().innerHTML = cab('Membresia', `${mem.length} pessoas no cadastro`, `<button class="btn pri" data-novo="membro">${IC.mais}Novo membro</button>`) + avisoAbas() + `
  <div class="flt"><input type="search" id="mBusca" placeholder="Buscar por nome, telefone ou ministério" value="${esc(st.busca)}" aria-label="Buscar membros">
    ${mins.length || !SIT_RAPIDA ? `<select id="mMin" aria-label="Ministério"><option value="">Todos os ministérios</option>${mins.map(x => `<option${x === st.min ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}
    ${SIT_RAPIDA ? `<select id="mFalta" aria-label="Dados do cadastro"><option value="">Todos os cadastros</option>${Object.entries(FALTA).map(([k, [t]]) => `<option value="${k}"${k === st.falta ? ' selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div>
  <div class="row chips" role="group" aria-label="Situação">${['Todos', ...sitsMembros()].map(s => `<button class="chip" data-st="${esc(s)}" aria-pressed="${fold(st.status || 'Todos') === fold(s)}">${esc(s)} <span style="color:var(--mute)"></span></button>`).join('')}</div>
  <section class="gcard tabela">${SIT_RAPIDA ? '<div class="m-top" id="mTopo"></div>' : ''}<div class="scroll"><table class="tb tl${SIT_RAPIDA ? ' tsit' : ''}"><thead><tr><th>Nome</th><th>WhatsApp</th><th class="hm">Aniversário</th><th class="hm">Ministérios</th><th>${SIT_RAPIDA ? 'Situação' : 'Status'}</th></tr></thead><tbody id="mLista" class="${!SIT_RAPIDA && fold(st.status) === 'ativo' ? 'um' : ''}"></tbody></table></div></section>
  ${SIT_RAPIDA ? '<div class="m-bar" id="mBar" hidden></div>' : ''}`;
  listaMembros();
  $('mBusca').oninput = e => { st.busca = e.target.value; listaMembros(); };
  if ($('mMin')) $('mMin').onchange = e => { st.min = e.target.value; listaMembros(); };
  if ($('mFalta')) $('mFalta').onchange = e => { st.falta = e.target.value; listaMembros(); };
}
function listaMembros(){
  const q = fold(st.busca), min = $('mMin') ? st.min : '', falta = SIT_RAPIDA && FALTA[st.falta];
  const base = (db.abas.membros || []).filter(r => (!min || lista(r.mins).includes(min)) && (!falta || falta[1](r))
    && (!q || fold([r.nome, r.whats, r.mins, r.email].join(' ')).includes(q) || String(r.whats).replace(/\D/g,'').includes(q.replace(/\D/g,'') || '¬')));
  const da = s => fold(s || 'Todos') === 'todos' ? base : base.filter(r => fold(sitMembro(r)) === fold(s));
  /* a contagem de cada situação acompanha a busca e os outros filtros */
  for (const c of app().querySelectorAll('.chip[data-st]')) c.querySelector('span').textContent = da(c.dataset.st).length;
  mVis = da(st.status).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  const sel = st.sel;
  $('mLista').innerHTML = mVis.length ? mVis.map((r, i) => { const n = toDate(r.nasc), on = sel?.has(r); return `<tr ${sel ? `data-msel="${i}" class="${on ? 'on' : ''}"` : `data-ed="membros:${esc(r._aba)}:${r._linha}"`}><td class="nm">${sel ? `<input type="checkbox" class="m-ck" aria-label="Selecionar ${esc(r.nome)}"${on ? ' checked' : ''}>` : `<i class="av2 so-cel">${esc(iniciais(r.nome))}</i>`}<span>${esc(r.nome)}</span>${r.whats && !sel ? `<a class="bz so-cel" href="https://wa.me/${fone(r.whats)}" target="_blank" rel="noopener" aria-label="WhatsApp de ${esc(r.nome)}" onclick="event.stopPropagation()">${IC.zap}</a>` : ''}</td><td class="s2">${r.whats && sel ? esc(r.whats) : r.whats ? `<a href="https://wa.me/${fone(r.whats)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(r.whats)}</a>` : '—'}</td><td class="hm">${n ? `${pad(n.getDate())}/${pad(n.getMonth()+1)}` : '—'}</td><td class="hm"><div class="tags">${lista(r.mins).map(x => `<span class="tag az">${esc(x)}</span>`).join('')}</div></td><td class="d2">${SIT_RAPIDA && !sel ? `<button class="m-sit" data-msit="${i}" aria-label="Mudar a situação de ${esc(r.nome)}. Agora: ${esc(sitMembro(r))}">${tagStatus(sitMembro(r))}</button>` : tagStatus(r.status)}</td></tr>`; }).join('')
    : `<tr><td colspan="5" class="vazio" style="text-align:center;padding:30px">Nenhum membro encontrado.</td></tr>`;
  if (SIT_RAPIDA) barraMembros();
}
function barraMembros(){
  const sel = st.sel, n = sel?.size || 0, pes = k => `${k} ${k === 1 ? 'pessoa' : 'pessoas'}`, todos = mVis.length && mVis.every(r => sel?.has(r));
  $('mTopo').innerHTML = `<span>${pes(mVis.length)}</span>${sel ? `<button class="bl" data-mtodos${mVis.length ? '' : ' disabled'}>${todos ? 'Desmarcar todos' : 'Marcar todos'}</button><button class="bl" data-mfim>Cancelar</button>` : `<button class="bl" data-mini${mVis.length ? '' : ' disabled'}>Selecionar vários</button>`}`;
  $('mBar').hidden = !n;
  $('mBar').innerHTML = n ? `<b>${pes(n)}</b><button class="btn pri" data-mlote>Mudar situação</button>` : '';
}
let mAlvo = [];
function escolheSit(regs){
  mAlvo = regs; const uma = regs.length === 1 && fold(sitMembro(regs[0]));
  folha(regs.length === 1 ? esc(regs[0].nome) : `Mudar ${regs.length} pessoas para`, `<div class="fl solta">${sitsMembros().map(s => `<button data-mpara="${esc(s)}"${uma === fold(s) ? ' aria-current="true"' : ''}>${tagStatus(s)}${uma === fold(s) ? '<small>situação atual</small>' : ''}</button>`).join('')}</div>`);
}
/* muda só a coluna da situação. Antes de gravar confere se cada linha ainda é da mesma pessoa */
async function gravaSit(pares){
  for (const aba of new Set(pares.map(p => p.r._aba))){
    const meus = pares.filter(p => p.r._aba === aba), linhas = (await api.ler([aba]))[aba] || [], cab = (linhas[0] || []).slice();
    if (meus.some(({ r }) => !mesmaLinha(linhas[r._linha - 1], r._raw))){ await carregar(true); throw new Error('outra pessoa mudou o cadastro agora há pouco. A lista foi atualizada, tente de novo.'); }
    let col = mapear(cab, TABS.membros).status;
    if (col == null){ col = cab.length; cab.push('Status'); await api.gravar(aba, 1, cab); for (const r of db.abas.membros) if (r._aba === aba) r._cab = cab; }
    await api.celulas(aba, col, meus.map(({ r, v }) => [r._linha, v]));
    for (const { r, v } of meus){ const l = r._raw.slice(); while (l.length <= col) l.push(''); l[col] = v; r._raw = l; r.status = v; }
  }
}
let mGravando = false;
async function mudaSit(pares, msg, desfaz){
  if (mGravando || !pares.length) return;
  mGravando = true; toast('Salvando…');
  const antes = pares.map(({ r }) => ({ r, v: r.status }));
  try { await gravaSit(pares); toast(msg); if (desfaz){ const b = document.createElement('button'); b.textContent = 'Desfazer'; b.onclick = () => mudaSit(antes, 'Pronto, voltou como estava.'); $('toast').append(b); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('on'), 8000); } }
  catch (e) { toast('Não salvou: ' + e.message); }
  finally { mGravando = false; if (st.v === 'g-membros' && $('mLista')) telaMembros(); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-mpara]'); if (!b) return;
  const v = b.dataset.mpara, regs = mAlvo.filter(r => fold(sitMembro(r)) !== fold(v)); $('folha').close();
  if (!regs.length){ if (st.sel) telaMembros(); return toast('Já estava assim. Nada mudou.'); }
  mudaSit(regs.map(r => ({ r, v })), regs.length === 1 ? `${primeiro(regs[0].nome)}: ${v.toLowerCase()}.` : `${regs.length} pessoas: ${v.toLowerCase()}.`, true); });
function cliqueMembros(t){
  let b;
  if (b = t.closest('[data-msit]')){ escolheSit([mVis[+b.dataset.msit]]); return true; }
  if (b = t.closest('[data-msel]')){ const r = mVis[+b.dataset.msel], on = !st.sel.has(r); st.sel[on ? 'add' : 'delete'](r); b.classList.toggle('on', on); b.querySelector('.m-ck').checked = on; barraMembros(); return true; }
  if (t.closest('[data-mini]')){ st.sel = new Set(); listaMembros(); return true; }
  if (t.closest('[data-mfim]')){ st.sel = null; listaMembros(); return true; }
  if (t.closest('[data-mtodos]')){ const todos = mVis.every(r => st.sel.has(r)); mVis.forEach(r => st.sel[todos ? 'delete' : 'add'](r)); listaMembros(); return true; }
  if (t.closest('[data-mlote]')){ escolheSit([...st.sel]); return true; }
}

/* ANIVERSARIANTES */
function telaAniver(){
  const ini = new Date(st.y, st.m, 1), dias = new Date(st.y, st.m + 1, 0).getDate(), cad = !SO_LE('aniv');
  const l = aniversariantes(ini, dias);
  const item = a => { const hj = a.d.getTime() === hoje.getTime(), z = !LIDER || a.r._k === 'aniv' ? lnk(zap(a.r.whats, msgAniver(a.r.nome)), 'Parabéns') : '';
    return `<div class="li"><span class="dt${hj ? ' on' : ''}"><b>${pad(a.d.getDate())}</b>${DIAS[a.d.getDay()].slice(0,3)}</span><div class="tx"><b>${esc(a.r.nome)}</b><small>${hj ? '<strong style="color:var(--pri)">Hoje · </strong>' : ''}${LIDER ? DIAS[a.d.getDay()] : `${a.idade ? `${a.idade} anos` : 'Idade não informada'}${a.r.mins ? ' · ' + esc(a.r.mins) : ''}`}</small></div>${z}${cad && !SO_LE(a.r._k) ? `<button class="bl" data-ed="${a.r._k}:${esc(a.r._aba)}:${a.r._linha}">Editar</button>` : ''}</div>`; };
  app().innerHTML = cab('Aniversariantes', `${l.length} em ${MESES[st.m].toLowerCase()}`, mnav(`${MESES[st.m]} ${st.y}`) + (cad ? `<button class="btn" id="anImp">${IC.planilha}Importar planilha</button><button class="btn pri" data-novo="aniv">${IC.mais}Novo aniversariante</button>` : '')) + avisoAbas() + `
  <section class="gcard">${l.length ? l.map(item).join('') : `<p class="vazio">Nenhum aniversariante neste mês. ${cad ? 'Cadastre um por um ou importe uma planilha com todos.' : 'Confira se a data de nascimento está preenchida na Membresia.'}</p>`}</section>
  ${cad && ligado('agenda') ? '<p class="note">Os aniversários aparecem sozinhos na Agenda e na agenda de Eventos.</p>' : ''}`;
  if (cad) $('anImp').onclick = importarAniv;
}
/* quem já tem data, menos o próprio registro que está sendo editado */
const niverDe = (nome, fora) => comNiver().find(x => fold(x.r.nome) === fold(nome) && !(fora && x.r._k === 'aniv' && x.r._linha === fora._linha));
function formAniv(r){
  const n = r && lerNiver(r.nasc), M = n ? n.m : (st.v === 'g-aniver' ? st.m : hoje.getMonth()) + 1;
  formulario({ titulo: r ? 'Editar aniversariante' : 'Novo aniversariante', nota: 'O ano e o WhatsApp são opcionais. Na agenda aparece só o nome, no dia.',
    valores: { nome: r?.nome, dia: n ? String(n.d) : '', mes: MESES[M - 1], ano: n?.y || '', whats: r?.whats, obs: r?.obs },
    campos: [{ k: 'nome', l: 'Nome completo', req: 1 }, { k: 'dia', l: 'Dia', t: 'select', o: ['', ...Array.from({ length: 31 }, (_, i) => String(i + 1))], req: 1, meia: 1 }, { k: 'mes', l: 'Mês', t: 'select', o: MESES, meia: 1 },
      { k: 'ano', l: 'Ano de nascimento', t: 'num', meia: 1 }, { k: 'whats', l: 'WhatsApp', t: 'tel', meia: 1 }, { k: 'obs', l: 'Observações', t: 'area' }],
    onSalvar: async o => {
      const m = MESES.indexOf(o.mes) + 1, a = +o.ano || 0;
      if (a && (a <= 1900 || a > hoje.getFullYear())) throw new Error('confira o ano, com quatro números.');
      if (+o.dia > new Date(a || 2000, m, 0).getDate()) throw new Error(`${o.mes.toLowerCase()} não tem dia ${o.dia}${a && m === 2 ? ' em ' + a : ''}.`);
      const ja = niverDe(o.nome, r); if (ja) throw new Error(`${o.nome} já está na lista, em ${pad(ja.n.d)}/${pad(ja.n.m)}.`);
      await salvar('aniv', r, { nome: o.nome, nasc: txNiver({ d: +o.dia, m, y: a }), whats: o.whats, obs: o.obs });
      ev.cache.clear(); if (st.v === 'g-aniver') st.m = m - 1; toast(r ? 'Aniversariante atualizado.' : 'Aniversariante cadastrado.');
    }, onApagar: r && (async () => { await apagarReg(r)(); ev.cache.clear(); }) });
}

/* ---------- importar aniversariantes: Excel, CSV ou colar da planilha ----------
   O arquivo é lido no próprio aparelho. Nada é gravado antes de a pessoa conferir. */
async function abreZip(buf){
  const v = new DataView(buf), u8 = new Uint8Array(buf), arq = {}; let f = buf.byteLength - 22;
  while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) throw new Error('não consegui abrir esse arquivo. Salve como .xlsx ou .csv.');
  let p = v.getUint32(f + 16, true);
  for (let n = v.getUint16(f + 10, true); n > 0 && v.getUint32(p, true) === 0x02014b50; n--){
    const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), i = v.getUint32(p + 42, true);
    arq[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln))] = async () => { const a = i + 30 + v.getUint16(i + 26, true) + v.getUint16(i + 28, true), d = u8.subarray(a, a + tam);
      return new TextDecoder().decode(met ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : d); };
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  return arq;
}
/* devolve as abas da planilha: [{ nome, linhas }] */
async function lerXlsx(buf){
  const z = await abreZip(buf), xml = async n => z[n] ? new DOMParser().parseFromString(await z[n](), 'application/xml') : null, tags = (e, t) => e ? [...e.getElementsByTagNameNS('*', t)] : [];
  const wb = await xml('xl/workbook.xml'); if (!wb) throw new Error('esse arquivo não é uma planilha do Excel.');
  const texto = e => tags(e, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const comuns = tags(await xml('xl/sharedStrings.xml'), 'si').map(texto), rel = Object.fromEntries(tags(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const d1904 = /^(1|true)$/.test(tags(wb, 'workbookPr')[0]?.getAttribute('date1904') || '') ? 1462 : 0, abas = [];
  for (const s of tags(wb, 'sheet')){
    const alvo = rel[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id')] || '', doc = await xml(alvo[0] === '/' ? alvo.slice(1) : 'xl/' + alvo); if (!doc) continue;
    abas.push({ nome: s.getAttribute('name'), linhas: tags(doc, 'row').map(r => { const l = []; for (const c of tags(r, 'c')){
      const ref = (c.getAttribute('r') || '').match(/^[A-Z]+/), j = ref ? [...ref[0]].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : l.length, t = c.getAttribute('t'), v = tags(c, 'v')[0]?.textContent ?? '';
      l[j] = t === 's' ? comuns[+v] ?? '' : t === 'inlineStr' ? texto(c) : t === 'e' ? '' : t === 'str' || t === 'd' || v === '' ? v : +v + (+v > 366 ? d1904 : 0); }
      return Array.from(l, x => x ?? ''); }) }); }
  return abas;
}
function lerTexto(t){
  t = t.replace(/^\ufeff/, ''); const l0 = t.split(/\r?\n/).slice(0, 10).join('\n'), n = c => l0.split(c).length, sep = ['\t', ';', ','].sort((a, b) => n(b) - n(a))[0], linhas = [[]]; let c = '', asp = false;
  for (let i = 0; i < t.length; i++){ const x = t[i];
    if (asp){ if (x !== '"') c += x; else if (t[i + 1] === '"'){ c += '"'; i++; } else asp = false; }
    else if (x === '"' && !c.trim()){ asp = true; c = ''; }
    else if (x === sep){ linhas.at(-1).push(c); c = ''; }
    else if (x === '\n'){ linhas.at(-1).push(c); c = ''; linhas.push([]); }
    else if (x !== '\r') c += x; }
  linhas.at(-1).push(c); return [{ nome: '', linhas }];
}
async function lerArquivo(f){
  if (f.size > 8e6) throw new Error('o arquivo é grande demais. Deixe só a lista de aniversariantes.');
  const b = await f.arrayBuffer(), u = new Uint8Array(b);
  if (u[0] === 0x50 && u[1] === 0x4b) return lerXlsx(b);
  if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('esse é o formato antigo do Excel (.xls). Abra e salve como .xlsx.');
  if (!/\.(csv|tsv|txt)$/i.test(f.name)) throw new Error('envie um arquivo .xlsx ou .csv.');
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); }
  return lerTexto(t);
}
/* acha as colunas pelo título. Sem título, procura em cada linha um nome e uma data */
function acharNivers(abas){
  const out = [], tx = v => String(v ?? '').replace(/\s+/g, ' ').trim(), temNome = v => typeof v !== 'number' && /[a-z]{2}/.test(fold(v)) && !lerNiver(v);
  const C1 = { nome: /^(nome|aniversariantes?$|membros?$|pessoas?$|irmaos?$)/, nasc: /nasc|^aniversario|niver$|^data$/, dia: /^dia$/, mes: /^mes$/, ano: /^ano$/, whats: /whats|celular|telefone|^fone/ };
  for (const { nome: aba, linhas } of abas){
    let col = null, ini = 0, achou = false; const doMes = numMes(aba);
    for (let i = 0; i < Math.min(15, linhas.length); i++){ const f = linhas[i].map(x => fold(x)), c = Object.fromEntries(Object.entries(C1).map(([k, re]) => [k, f.findIndex(x => re.test(x))]));
      if (c.nome >= 0 && (c.nasc >= 0 || c.dia >= 0)){ col = c; ini = i + 1; break; } }
    linhas.slice(ini).forEach((l, i) => {
      if (!l.some(x => tx(x))) return; let nome, v, n, whats = '';
      if (col){ nome = tx(l[col.nome]); whats = col.whats >= 0 ? tx(l[col.whats]) : ''; v = col.nasc >= 0 ? l[col.nasc] : '';
        if (typeof v === 'string' && /^\d{5}$/.test(v.trim())) v = +v;
        n = lerNiver(v); if (!n && col.dia >= 0){ const dia = l[col.dia], mes = col.mes >= 0 ? l[col.mes] : doMes; v = tx(dia) && [dia, mes].map(tx).filter(Boolean).join('/');
          n = lerNiver(dia) || lerNiver(`${tx(dia)}/${+mes || numMes(mes)}/${col.ano >= 0 && /^\d{4}$/.test(tx(l[col.ano])) ? tx(l[col.ano]) : ''}`.replace(/\/$/, '')); }
        if (!nome && !tx(v)) return; }
      else { const cs = l.filter(x => tx(x)); nome = tx(cs.find(temNome)); v = cs.find(x => lerNiver(x)); n = lerNiver(v);
        if (!n && cs.length === 1){ const s = tx(cs[0]), q = s.match(/^(.*?[A-Za-zÀ-ÿ.])[\s:,–(-]+(\d{1,2}\s*(?:[\/.-]\s*\d|de\s|[\/.-]?\s*[a-zç]{3}).*)$/i); if (q){ n = lerNiver(q[2]); if (n) nome = q[1]; } }
        else if (n && cs.length === 1){ nome = tx(cs[0]).replace(/^\d{1,2}[ºo]?\s*(?:[\/.-]\s*\d{1,2}(?:\s*[\/.-]\s*\d{2,4})?|(?:de\s+|[\/.-]\s*)?[a-zç]{3,}\.?(?:\s*(?:de\s+|[\/.-]\s*)?\d{2,4})?)[\s:,–-]*/i, ''); }
        if (!n && cs.length === 1 && (!achou || /:$/.test(tx(cs[0])) || numMes(cs[0]))) return; /* título da lista ou nome do mês */
        if (!n) v = cs.find(x => tx(x) !== nome); else achou = true; }
      out.push({ nome, n, whats, onde: `${aba && abas.length > 1 ? aba + ', ' : ''}linha ${ini + i + 1}`, v: typeof v === 'number' ? String(v) : tx(v) });
    });
  }
  return out;
}
function separaNivers(l){
  const r = { novos: [], ja: [], dif: [], erro: [] }, vistos = new Map(comNiver().map(x => [fold(x.r.nome), x.n]));
  for (const x of l){
    if (!/[a-z]/.test(fold(x.nome))){ r.erro.push({ ...x, p: 'falta o nome' }); continue; }
    if (!x.n){ r.erro.push({ ...x, p: x.v ? `não entendi a data “${x.v}”` : 'falta a data' }); continue; }
    const k = fold(x.nome), a = vistos.get(k);
    if (!a){ vistos.set(k, x.n); r.novos.push(x); } else (a.d === x.n.d && a.m === x.n.m ? r.ja : r.dif).push({ ...x, a });
  }
  return r;
}
function importarAniv(){
  let r = null, vez = 0;
  $('gFrm').innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">Importar aniversariantes</h2>
    <p class="note">A planilha precisa ter uma coluna com o nome e outra com a data do aniversário. O ano é opcional.</p>
    <label class="solta-arq">${IC.planilha}<span id="anNome">Escolher planilha (Excel ou CSV)</span><input type="file" id="anF" accept=".xlsx,.csv,.tsv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
    <label for="anT">Ou copie as colunas da planilha e cole aqui<textarea id="anT" placeholder="Ana Paula Souza    15/03/1990&#10;Bruno Lima    22/07"></textarea></label>
    <div id="anP" class="vis" aria-live="polite"></div>
    <div class="bt"><button type="button" class="bl" data-fechar>Cancelar</button><button type="submit" class="btn pri" id="anOk" data-ok disabled>Adicionar</button></div>`;
  $('gFrm').onclick = e => { if (e.target.closest('[data-fechar]')) $('gDlg').close(); };
  const ul = (t, l, f, aberto) => l.length ? `<details${aberto ? ' open' : ''}><summary>${t}</summary><ul class="nvl">${l.map(x => `<li>${f(x)}</li>`).join('')}</ul></details>` : '';
  const n1 = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const mostra = async ler => {
    const eu = ++vez; let html = ''; r = null; $('anOk').disabled = true; $('anOk').textContent = 'Adicionar'; $('anP').innerHTML = '<p class="note">Lendo…</p>';
    try { const l = acharNivers(await ler()); if (eu !== vez) return;
      if (!l.length) throw new Error('não encontrei nomes com data de aniversário.');
      r = separaNivers(l);
      html = ul(n1(r.novos.length, 'pessoa nova', 'pessoas novas'), r.novos, x => `<b>${pad(x.n.d)}/${pad(x.n.m)}</b>${esc(x.nome)}`, r.novos.length <= 8)
        + ul(`${n1(r.erro.length, 'linha', 'linhas')} para corrigir, não ${r.erro.length === 1 ? 'entra' : 'entram'}`, r.erro, x => `${esc(x.nome || 'Sem nome')}: ${esc(x.p)} (${esc(x.onde)})`, true)
        + ul(`${n1(r.dif.length, 'nome já existe', 'nomes já existem')} com outra data, não ${r.dif.length === 1 ? 'muda' : 'mudam'}`, r.dif, x => `${esc(x.nome)}: na lista está ${pad(x.a.d)}/${pad(x.a.m)}, na planilha ${pad(x.n.d)}/${pad(x.n.m)}`, true)
        + (r.ja.length ? `<p class="note">${n1(r.ja.length, 'pessoa já estava', 'pessoas já estavam')} na lista e não ${r.ja.length === 1 ? 'será repetida' : 'serão repetidas'}.</p>` : '');
      $('anOk').disabled = !r.novos.length; if (r.novos.length) $('anOk').textContent = `Adicionar ${r.novos.length}`;
    } catch (er) { if (eu !== vez) return; html = `<div class="aviso vm">Não deu certo: ${esc(er.message || 'não consegui ler')}</div>`; }
    $('anP').innerHTML = html;
  };
  $('anF').onchange = e => { const f = e.target.files[0]; if (!f) return; $('anNome').textContent = f.name; $('anT').value = ''; mostra(() => lerArquivo(f)); };
  let esp; $('anT').oninput = e => { clearTimeout(esp); const v = e.target.value; $('anF').value = ''; $('anNome').textContent = 'Escolher planilha (Excel ou CSV)'; if (!v.trim()){ vez++; r = null; $('anP').innerHTML = ''; $('anOk').disabled = true; $('anOk').textContent = 'Adicionar'; return; } $('anOk').disabled = true; esp = setTimeout(() => mostra(async () => lerTexto(v)), 350); };
  dlgSalvar = async () => {
    const b = $('anOk'); if (b.disabled || !r?.novos.length) return; let l = r.novos; b.disabled = true; b.textContent = 'Adicionando…';
    /* relê antes: se uma tentativa anterior gravou uma parte, ela não se repete */
    try { await carregar(true); l = separaNivers(l).novos; if (l.length) await incluirMuitos('aniv', l.map(x => ({ nome: x.nome.slice(0, 120), nasc: txNiver(x.n), whats: x.whats.slice(0, 40) }))); await carregar(true); ev.cache.clear();
      $('gDlg').close(); toast(`${n1(l.length, 'aniversariante adicionado', 'aniversariantes adicionados')}.`); render(); }
    catch (er) { toast('Não adicionou: ' + er.message); b.disabled = false; b.textContent = 'Tentar de novo'; }
  };
  $('gDlg').showModal();
}

/* AMIGOS DO CORAÇÃO */
function telaAmigos(){
  const am = db.abas.amigos || [];
  const per = st.amPer === 'mes' ? am.filter(r => mesmoMes(toDate(r.data), st.y, st.m)) : st.amPer === 'ano' ? am.filter(r => toDate(r.data)?.getFullYear() === st.y) : am;
  const cnt = s => per.filter(r => sitAmigo(r) === s).length;
  const l = per.filter(r => !st.amSit || sitAmigo(r) === st.amSit).sort((a, b) => (toDate(b.data) || 0) - (toDate(a.data) || 0));
  const como = {}; for (const r of per) if (r.como) como[r.como] = (como[r.como] || 0) + 1;
  const comoL = Object.entries(como).sort((a, b) => b[1] - a[1]), maxC = Math.max(1, ...comoL.map(c => c[1]));
  const temForm = (db.meta?.abas || []).some(a => /^respostas ao formul/i.test(fold(a.title)));
  app().innerHTML = cab('Amigos do coração', 'Visitantes que preencheram o cartão', SO_LE('amigos') ? '' : `<button class="btn pri" data-novo="amigo">${IC.mais}Novo cartão</button>`) + avisoAbas() + `
  <div class="flt"><div class="seg" role="group" aria-label="Período">${[['mes','Mês'],['ano','Ano'],['tudo','Tudo']].map(([k, t]) => `<button data-per="${k}" aria-pressed="${st.amPer === k}">${t}</button>`).join('')}</div>${st.amPer !== 'tudo' ? (st.amPer === 'mes' ? mnav(`${MESES[st.m]} ${st.y}`) : `<div class="mnv" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${st.y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div>`) : ''}</div>
  <div class="funil" role="group" aria-label="Filtrar por acompanhamento">
    <button data-sit="" aria-pressed="${!st.amSit}"><b>${per.length}</b><span>Visitantes</span></button>
    ${SIT_AMIGO.map(s => `<button data-sit="${s}" aria-pressed="${st.amSit === s}"><b>${cnt(s)}</b><span>${{ 'Novo': 'Aguardando contato', 'Contatado': 'Já contatados', 'Voltou': 'Voltaram', 'Virou membro': 'Viraram membros' }[s]}</span></button>`).join('')}
  </div>
  <div class="g2 g21">
    <div class="vis">${l.length ? l.map(r => { const s = sitAmigo(r); return `<article class="gcard vc"><span class="av2">${esc(iniciais(r.nome))}</span>
      <div><h3>${esc(r.nome)}</h3><p class="meta">Visitou em ${fmtD(toDate(r.data)) || '—'}${r.whats ? ' · ' + esc(r.whats).replace(/-/g, '\u2011').replace(/ /g, '\u00a0') : ''}${r.como ? ' · conheceu por ' + esc(r.como) : ''}${fold(r.igreja) === 'sim' ? ` · frequenta ${esc(r.qual || 'outra igreja')}` : ''}${r.resp ? ' · contato: ' + esc(r.resp) : ''}</p>
      <div class="tags">${lista(r.necs).map(n => `<span class="tag">${esc(n)}</span>`).join('')}</div>${r.obs ? `<p class="note" style="margin-top:8px">${esc(r.obs)}</p>` : ''}</div>
      <div class="acs">${SO_LE('amigos') ? `<span class="tag">${esc(s)}</span>` : `<select data-sitsel="${esc(r._aba)}:${r._linha}" aria-label="Acompanhamento de ${esc(r.nome)}">${SIT_AMIGO.map(x => `<option${x === s ? ' selected' : ''}>${x}</option>`).join('')}</select>`}
      ${lnk(zap(r.whats, msgBoasVindas(r.nome)), 'WhatsApp')}${s !== 'Virou membro' && !SO_LE('membros') ? `<button class="bl" data-membro="${esc(r._aba)}:${r._linha}">Tornar membro</button>` : ''}${SO_LE('amigos') ? '' : `<button class="bl" data-ed="amigos:${esc(r._aba)}:${r._linha}">Editar</button>`}</div></article>`; }).join('')
      : `<div class="gcard vazio">Nenhum visitante ${st.amSit ? 'nessa etapa ' : ''}neste período.</div>`}</div>
    <div class="vis">
      <section class="gcard"><h2>Como conheceram a igreja</h2>${comoL.length ? `<div class="barras">${comoL.map(([c, n]) => `<div class="barra" style="--w:${n / maxC * 100}%;--c:var(--pri)"><span>${esc(c)}</span><b>${n}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Sem dados no período.</p>'}</section>
      ${LIDER ? '' : `<section class="gcard"><h2>Cartão pelo celular</h2><p class="note">${temForm ? 'As respostas do Formulário Google já aparecem aqui junto com os cartões digitados.' : 'Dá para trocar o cartão de papel por um Formulário Google com as mesmas perguntas, ligado a esta planilha. As respostas aparecem aqui sozinhas. Veja como em Configurar.'}</p></section>`}
    </div>
  </div>`;
}

/* PEDIDOS DE ORAÇÃO */
function telaOracao(){
  const ped = db.abas.oracao || [], am = (db.abas.amigos || []).filter(r => sitAmigo(r) !== 'Virou membro');
  const areas = [...new Set([...NECESSIDADES, ...ped.map(r => r.area).filter(Boolean)])];
  const grupo = a => ({ p: ped.filter(r => (r.area || 'Outros') === a), v: am.filter(r => lista(r.necs).some(n => fold(n) === fold(a))) });
  const lst = (st.orArea ? [st.orArea] : [...areas, 'Outros']).map(a => [a, grupo(a)]).filter(([, g]) => g.p.length || g.v.length);
  app().innerHTML = cab('Pedidos de oração', 'Agrupados pelas áreas de necessidade do cartão', `<button class="btn pri" data-novo="oracao">${IC.mais}Novo pedido</button>`) + avisoAbas() + `
  <div class="row chips" role="group" aria-label="Área">${['', ...areas].map(a => `<button class="chip" data-ar="${esc(a)}" aria-pressed="${st.orArea === a}">${esc(a || 'Todas')}</button>`).join('')}</div>
  <div class="g2">${lst.length ? lst.map(([a, g]) => `<section class="gcard"><h2>${esc(a)}<span class="n">${g.p.filter(r => fold(r.sit) !== 'respondido').length} orando · ${g.v.length} do cartão</span></h2>
    ${g.p.sort((x, y) => (toDate(y.data) || 0) - (toDate(x.data) || 0)).map(r => { const resp = fold(r.sit) === 'respondido'; return `<div class="li"><div class="tx"><b style="white-space:normal">${esc(r.pedido)}</b><small>${esc(r.nome || 'Anônimo')} · ${fmtD(toDate(r.data)) || ''}${ligado('servo_oracao') && /^sim/i.test(r.lib) ? ` · visível aos servos (${/com o nome/i.test(r.lib) ? 'com' : 'sem'} nome)` : ''}</small></div>${resp ? '<span class="tag ok">Respondido 🙌</span>' : `<button class="bl" data-resp="${esc(r._aba)}:${r._linha}">Respondido</button>`}<button class="bl" data-ed="oracao:${esc(r._aba)}:${r._linha}" aria-label="Editar">Editar</button></div>`; }).join('')}
    ${g.v.map(r => `<div class="li"><div class="tx"><b>${esc(r.nome)}</b><small>Do cartão de visitante · ${fmtD(toDate(r.data)) || ''}</small></div>${lnk(zap(r.whats, `Olá, ${primeiro(r.nome)}! Aqui é da ${cfg('IGREJA') || 'igreja'}. Estamos orando por você. Tem algum pedido especial que gostaria de compartilhar?`), 'WhatsApp')}</div>`).join('')}
  </section>`).join('') : '<div class="gcard vazio">Nenhum pedido nessa área.</div>'}</div>`;
}

/* FINANCEIRO */
const segFin = () => `<div class="seg noprint" role="group" aria-label="Visão"><button data-fv="mes" aria-pressed="${st.finModo !== 'ano'}">Mês</button><button data-fv="ano" aria-pressed="${st.finModo === 'ano'}">Ano</button></div>`;
function telaFinAno(){
  const y = st.y, meses = MESES.map((_, i) => ({ y, m: i, ...finMes(y, i) })), com = meses.filter(x => x.l.length);
  const ent = meses.flatMap(x => x.ent), sai = meses.flatMap(x => x.sai), E = ent.reduce((s, r) => s + toNum(r.valor), 0), S = sai.reduce((s, r) => s + toNum(r.valor), 0);
  const top = (l, tot, n) => { const o = new Map(); for (const r of l){ const k = r.conta || r.desc || r.cat; const g = o.get(k) || { nome: r.desc || r.cat || 'Outros', cat: r.cat, v: 0 }; g.v += toNum(r.valor); o.set(k, g); }
    return [...o.values()].sort((a, b) => b.v - a.v).slice(0, n).map(g => ({ ...g, p: tot ? g.v / tot * 100 : 0 })); };
  const te = top(ent, E, 6), ts = top(sai, S, 8), mxT = Math.max(1, ...te.map(g => g.v), ...ts.map(g => g.v));
  const grp = r => { const c = fold(r.cat), d = fold(r.desc); return c.startsWith('dizim') ? 'Dízimos' : c.startsWith('miss') || d.includes('missoes') ? 'Ofertas para missões' : c.startsWith('oferta') ? 'Ofertas de culto' : 'Outras entradas'; };
  const comp = ['Dízimos', 'Ofertas de culto', 'Ofertas para missões', 'Outras entradas'].map(k => { const v = ent.filter(r => grp(r) === k).reduce((s, r) => s + toNum(r.valor), 0); return { k, v, p: E ? v / E * 100 : 0 }; }).filter(c => c.v > 0);
  const pc = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%';
  const bar = (g, c) => `<div class="barra" style="--w:${g.v / mxT * 100}%;--c:${c}"><span>${esc(g.nome)}<small class="note"> · ${esc(g.cat || '')}</small></span><b>${brl(g.v)} <small class="note">${pc(g.p)}</small></b><i></i></div>`;
  const dz = m => m.ent.filter(r => grp(r) === 'Dízimos').reduce((s, r) => s + toNum(r.valor), 0), of = m => m.ent.filter(r => grp(r) !== 'Dízimos').reduce((s, r) => s + toNum(r.valor), 0);
  const ultM = com.length ? MESES[com[com.length - 1].m].toLowerCase() : '';
  app().innerHTML = cab('Relatório financeiro', `Resumo de ${y}${com.length ? ` · ${com.length} ${com.length > 1 ? 'meses' : 'mês'} com lançamentos` : ''}`, `${segFin()}<div class="mnv noprint" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div>${ligado('importar_imwplus') ? `<button class="btn noprint" id="fImp">${IC.planilha}Importar PDF</button>` : ''}<button class="btn noprint" id="fPrint">${IC.print}Imprimir</button>${FIN_PIN_HASH ? `<button class="btn noprint" data-bloq>Bloquear</button>` : ''}`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Entradas no ano</span><b>${brl(E)}</b><small>${com.length ? `janeiro a ${ultM}` : 'nenhum lançamento'}</small></div>
    <div class="kpi"><span>Saídas no ano</span><b>${brl(S)}</b><small>${sai.length} lançamentos</small></div>
    <div class="kpi"><span>Saldo do ano</span><b class="${E - S < 0 ? 'dn' : ''}">${brl(E - S)}</b><small>entradas menos saídas</small></div>
    <div class="kpi"><span>Média mensal</span><b>${brl(com.length ? E / com.length : 0)}</b><small>de entradas · saídas ${brl(com.length ? S / com.length : 0)}</small></div>
  </div>
  <section class="gcard"><h2>Entradas e saídas em ${y}</h2><div class="lg"><span><i style="--c:var(--pri)"></i>Entradas</span><span><i style="--c:var(--serie2)"></i>Saídas</span></div><div class="chart" id="fChart">${grafico(meses)}<div class="tip" id="fTip"></div></div><p class="note" style="margin:6px 0 0">Toque num mês para ver o detalhe.</p></section>
  <section class="gcard"><h2>De onde vêm as entradas<span class="n">${brl(E)}</span></h2>${comp.length ? `<div class="barras">${comp.map(c => `<div class="barra" style="--w:${c.p}%;--c:var(--pri)"><span>${c.k}</span><b>${brl(c.v)} <small class="note">${pc(c.p)}</small></b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhuma entrada neste ano.</p>'}</section>
  <div class="g2">
    <section class="gcard"><h2>Principais entradas</h2>${te.length ? `<div class="barras">${te.map(g => bar(g, 'var(--pri)')).join('')}</div>` : '<p class="vazio">Nenhuma entrada neste ano.</p>'}</section>
    <section class="gcard"><h2>Principais gastos</h2>${ts.length ? `<div class="barras">${ts.map(g => bar(g, 'var(--serie2)')).join('')}</div>` : '<p class="vazio">Nenhuma saída neste ano.</p>'}</section>
  </div>
  ${ligado('importar_imwplus') ? secaoDizimistas(y) : ''}
  <section class="gcard tabela"><div class="scroll"><table class="tb"><thead><tr><th>Mês</th><th class="num">Dízimos</th><th class="num hm">Ofertas e outras</th><th class="num">Entradas</th><th class="num">Saídas</th><th class="num">Saldo</th></tr></thead><tbody>
    ${meses.map(x => x.l.length ? `<tr data-fm="${x.m}" style="cursor:pointer"><td class="nm">${MESES[x.m]}</td><td class="num">${brl(dz(x))}</td><td class="num hm">${brl(of(x))}</td><td class="num">${brl(x.e)}</td><td class="num">${brl(x.s)}</td><td class="num ${x.saldo < 0 ? 'dn' : 'up'}">${brl(x.saldo)}</td></tr>` : `<tr><td class="nm">${MESES[x.m]}</td><td colspan="5" class="note">sem lançamentos</td></tr>`).join('')}
    <tr style="font-weight:800"><td>Total</td><td class="num">${brl(meses.reduce((s, x) => s + dz(x), 0))}</td><td class="num hm">${brl(meses.reduce((s, x) => s + of(x), 0))}</td><td class="num">${brl(E)}</td><td class="num">${brl(S)}</td><td class="num ${E - S < 0 ? 'dn' : 'up'}">${brl(E - S)}</td></tr>
  </tbody></table></div></section>`;
  $('fPrint').onclick = () => print();
  if ($('fImp')) $('fImp').onclick = abrirImport;
  const ch = $('fChart'), tip = $('fTip');
  ch.onpointermove = e => { const g = e.target.closest('[data-i]'); if (!g){ tip.classList.remove('on'); return; } const s = meses[+g.dataset.i], b = ch.getBoundingClientRect();
    tip.innerHTML = `<b>${MESES[s.m]} ${y}</b><br>Entradas: ${brl(s.e)}<br>Saídas: ${brl(s.s)}<br>Saldo: ${brl(s.saldo)}`; tip.style.left = Math.min(Math.max(e.clientX - b.left, 90), b.width - 90) + 'px'; tip.style.top = (e.clientY - b.top - 12) + 'px'; tip.classList.add('on'); };
  ch.onpointerleave = () => tip.classList.remove('on');
  const abre = i => { st.m = i; st.finModo = 'mes'; render(); };
  ch.onclick = e => { const g = e.target.closest('[data-i]'); if (g) abre(+g.dataset.i); };
  app().querySelectorAll('[data-fm]').forEach(tr => tr.onclick = () => abre(+tr.dataset.fm));
}
const nomeBonito = n => String(n || '').toLowerCase().replace(/(^|\s)(\p{L})/gu, (a, b, c) => b + c.toUpperCase()).replace(/ (Da|De|Do|Das|Dos|E) /g, x => x.toLowerCase());
function secaoDizimistas(y){
  const l = (db.abas.dizimos || []).filter(r => toDate(r.data)?.getFullYear() === y && r.pessoa);
  if (!l.length) return `<section class="gcard"><h2>Dizimistas</h2><p class="vazio">Ainda não há dízimos com nome em ${y}. Eles entram quando você importa o PDF de <b>Movimento financeiro</b> do IMW Plus (o Balancete não traz nomes).</p></section>`;
  const meses = [...new Set(l.map(r => toDate(r.data).getMonth()))].sort((a, b) => a - b), N = meses.length;
  const p = new Map();
  for (const r of l){ const k = fold(r.pessoa).replace(/\s+/g, ' '); const g = p.get(k) || { nome: nomeBonito(r.pessoa), ms: new Set(), v: 0, n: 0 }; g.ms.add(toDate(r.data).getMonth()); g.v += toNum(r.valor); g.n++; p.set(k, g); }
  const lista = [...p.values()].sort((a, b) => b.ms.size - a.ms.size || b.v - a.v);
  const corte = Math.max(1, Math.ceil(N * .8)), ass = lista.filter(g => g.ms.size >= corte);
  const porMes = meses.map(m => new Set(l.filter(r => toDate(r.data).getMonth() === m).map(r => fold(r.pessoa))).size);
  const semNome = MESES.map((_, i) => i).filter(i => !meses.includes(i) && finMes(y, i).ent.some(r => fold(r.cat).startsWith('dizim')));
  const pontos = g => meses.map(m => `<i title="${MESES[m]}" style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:3px;background:${g.ms.has(m) ? 'var(--pri)' : 'var(--pill)'}"></i>`).join('');
  const linha = g => `<tr><td class="nm">${esc(g.nome)}</td><td>${pontos(g)}</td><td class="num">${g.ms.size}/${N}</td><td class="num hm">${brl(g.v)}</td></tr>`;
  return `<section class="gcard"><h2>Dizimistas<span class="n">${N} ${N > 1 ? 'meses' : 'mês'} com nomes</span></h2>
    <div class="kpis" style="margin:4px 0 14px">
      <div class="kpi"><span>Dizimistas no ano</span><b>${lista.length}</b><small>pessoas diferentes</small></div>
      <div class="kpi"><span>Por mês, em média</span><b>${media(porMes)}</b><small>de ${Math.min(...porMes)} a ${Math.max(...porMes)}</small></div>
      <div class="kpi"><span>Assíduos</span><b>${ass.length}</b><small>deram em ${corte} ou mais dos ${N} meses</small></div>
      <div class="kpi"><span>Assíduos no total</span><b>${lista.length ? pcN(ass.length / lista.length * 100) : '—'}</b><small>${brl(ass.reduce((s, g) => s + g.v, 0))} em dízimos</small></div>
    </div>
    <div class="scroll"><table class="tb"><thead><tr><th>Nome</th><th>${meses.map(m => MESES[m].slice(0, 1)).join(' ')}</th><th class="num">Meses</th><th class="num hm">Total</th></tr></thead><tbody>
      ${lista.slice(0, 15).map(linha).join('')}
    </tbody></table></div>
    ${lista.length > 15 ? `<details style="margin-top:8px"><summary class="note" style="cursor:pointer">Ver os outros ${lista.length - 15}</summary><div class="scroll"><table class="tb">${lista.slice(15).map(linha).join('')}</table></div></details>` : ''}
    ${semNome.length ? `<p class="note" style="margin-top:10px">Sem nomes: ${semNome.map(i => MESES[i].toLowerCase()).join(', ')}. Esses meses vieram como Balancete. Importe o Movimento financeiro deles para completar.</p>` : ''}
    <p class="note" style="margin-top:6px">Dados sensíveis: ficam só na planilha privada, na aba Dízimos.</p></section>`;
}
/* ---------- PINs DA ESCALA ----------
   Cada servo cria o próprio PIN no primeiro acesso ao site da escala. Quem grava é o Apps Script da igreja,
   na aba "PINs da escala" desta planilha (só o hash, nunca o PIN). Aqui a liderança vê quem já criou e zera quem esqueceu. */
async function lerPessoasPub(){
  if (EDITA) return (await lerPessoas(true)).reduce((l, p) => (l.push([p.nome]), l), [['Nome']]);
  if (DEMO) return [['Nome'], ['Ana Paula'], ['Bruno'], ['Carla'], ['Diego'], ['Fábio']];
  return (await lerAba('Pessoas')).map(r => [r[0] || '']); // planilha pública: lê do mesmo jeito que o site
}
async function telaAcesso(){
  app().innerHTML = cab('PINs da escala') + `<div class="carreg">Lendo a lista de pessoas da escala…</div>`;
  let pub; try { pub = await lerPessoasPub(); } catch (e) { app().innerHTML = cab('PINs da escala') + `<div class="aviso">Não consegui ler a aba Pessoas da planilha da escala (${esc(e.message || 'erro')}).</div>`; return; }
  const nomes = pub.slice(1).map(r => String(r[0] || '').trim()).filter(Boolean);
  const pins = new Map((db.abas.pins || []).filter(r => r.hash).map(r => [fold(r.nome), r]));
  const n = nomes.filter(x => pins.has(fold(x))).length;
  const urlOk = PIN_URL || DEMO;
  app().innerHTML = cab('PINs da escala', `${n} de ${nomes.length} pessoas já criaram o PIN`) + (urlOk ? '' : `<div class="aviso">O PIN ainda não está ligado no site. Falta publicar o Apps Script da igreja e colocar o endereço dele no site.</div>`) + `
  <section class="gcard"><p class="note" style="margin:0">No primeiro acesso, cada pessoa informa o nome e cria um PIN de 4 números. Depois o celular lembra. ${ligado('definir_pin') ? 'Esqueceu? Toque em <b>Novo PIN</b>, veja o número e envie para a pessoa. O PIN atual não aparece porque o site não guarda o número. Se alguém entrou com o nome errado, toque em <b>Zerar</b>.' : 'Se alguém esquecer o PIN ou entrar com o nome errado, toque em <b>Zerar</b>: no próximo acesso a pessoa cria um novo.'}
  ${EDITA ? 'Para incluir alguém, use <a href="#g-escala" data-ea="pes">Montar escala › Pessoas</a>.' : 'Para incluir alguém, adicione o nome na aba <b>Pessoas</b> da planilha da escala.'}</p></section>
  <section class="gcard tabela"><div class="scroll"><table class="tb pins"><thead><tr><th>Nome na escala</th><th>PIN</th><th></th></tr></thead><tbody>
    ${nomes.map(x => { const r = pins.get(fold(x)); return `<tr><td class="nm">${esc(x)}</td><td>${r ? `<span class="tag ok">criado${toDate(r.criado) ? ' em ' + fmtD(toDate(r.criado)).slice(0, 5) : ''}</span>` : '<span class="tag cz">ainda não criou</span>'}</td><td style="text-align:right">${ligado('definir_pin') && urlOk ? `<button class="bl" data-defpin="${esc(x)}">Novo PIN</button> ` : ''}${r ? `<button class="bl" data-zerar="${esc(r._aba)}:${r._linha}">Zerar</button>` : ''}</td></tr>`; }).join('')}
  </tbody></table></div></section>`;
  app().querySelectorAll('[data-defpin]').forEach(b => b.onclick = () => formPin(b.dataset.defpin));
  app().querySelectorAll('[data-zerar]').forEach(b => b.onclick = async () => {
    const r = acharA(b.dataset.zerar); if (!r) return; b.disabled = true; b.textContent = 'Zerando…';
    try { await api.apagar(r._sid, r._linha); await carregar(true); toast(`PIN de ${r.nome} zerado.`); telaAcesso(); }
    catch (e) { toast('Não zerou: ' + e.message); b.disabled = false; b.textContent = 'Zerar'; }
  });
}
/* Novo PIN dado pela liderança. O admin grava direto na planilha privada (precisa do login Google com acesso a ela),
   só como código embaralhado: adm:<sal>:<sha-256>. No primeiro acesso o Apps Script troca pelo código definitivo. */
const hex256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const pinAleatorio = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 9000 + 1000);
const liderDe = nome => (db.abas.lids || []).find(r => fold(r.nome) === fold(nome));
const pinFraco = p => /^(\d)\1{3}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p) || /^(19|20)\d\d$/.test(p);
function formPin(nome){
  const lid = liderDe(nome); let novo; do novo = pinAleatorio(); while (pinFraco(novo));
  formulario({ titulo: `Novo PIN de ${nome}`, valores: { pin: novo }, nota: 'Sugerimos um número. Pode trocar se quiser. O PIN antigo deixa de valer.' + (lid ? ' <b>Com este PIN a pessoa também abre a gestão do ministério dela.</b>' : ''), campos: [{ k: 'pin', l: 'PIN de 4 números', req: 1 }],
    onSalvar: async ({ pin }) => {
      if (!/^\d{4}$/.test(pin)) throw new Error('o PIN precisa ter 4 números.');
      if (lid && pinFraco(pin)) throw new Error('esse número é fácil de adivinhar. Escolha outro.');
      if (!DEMO){ const s = await window.APP.pinApi({ acao: 'status', nome }); if (s.erro) throw new Error(s.erro); if (!(s.v >= 3)) throw new Error('falta atualizar o Apps Script da igreja.'); }
      const sal = crypto.randomUUID(), r = (db.abas.pins || []).find(x => fold(x.nome) === fold(nome));
      await salvar('pins', r, { nome, hash: `adm:${sal}:${await hex256(`${sal}|${fold(nome)}|${pin}`)}`, criado: fmtD(hoje) });
      setTimeout(() => mostraPin(nome, pin));
    } });
}
function mostraPin(nome, pin){
  const ms = (db.abas.membros || []).filter(m => fold(m.nome) === fold(nome)), t = `Olá, ${nome}! Seu novo PIN da escala é ${pin}. ${liderDe(nome) ? `Abra ${location.origin}/lider e entre com seu nome e esse PIN para cuidar de: ${nomesMin(liderDe(nome))}. Não passe este número para ninguém.` : `Entre em ${location.origin} com seu nome e esse PIN.`}`;
  const link = (ms.length === 1 && zap(ms[0].whats, t)) || `https://wa.me/?text=${encodeURIComponent(t)}`;
  folha('Novo PIN de ' + esc(nome), `<div class="pinv">${esc(pin)}</div><p class="note">Envie agora: depois de fechar, este número não aparece mais.</p><div class="fl"><a class="btn pri" href="${esc(link)}" target="_blank" rel="noopener">Enviar no WhatsApp</a><button class="btn" data-copiapin>Copiar mensagem</button></div>`);
  $('folhaC').querySelector('[data-copiapin]').onclick = async () => { try { await navigator.clipboard.writeText(t); toast('Mensagem copiada.'); } catch { toast('Não consegui copiar. Anote o número.'); } };
}
/* ---------- LÍDERES: quem cuida de cada ministério pelo próprio nome e PIN ---------- */
const minsDe = r => lista(r.mins).map(fold), nomesMin = r => minsLigados().filter(m => minsDe(r).includes(fold(MINS[m][0]))).map(m => MINS[m][1]).join(', ');
const pinLider = nome => { const h = String((db.abas.pins || []).find(r => fold(r.nome) === fold(nome))?.hash || ''); return /^adm:/.test(h) ? 'enviado' : /^ok:/.test(h) ? 'ok' : ''; };
const PODE = { louvor: 'escalas, repertório, equipe e avisos', start_kids: 'escala, lições, crianças e presença', midia: 'escala, roteiro, checklists, pedidos de arte, equipamentos e equipe', eventos: 'eventos, tarefas, custos, parceiros e ideias' }, PODE_SEC = () => [ligado('agenda') && 'agenda', 'aniversariantes (nome e dia)', ligado('amigos') && 'amigos do coração', ligado('trilha') && TRILHA].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' e $1');
function telaLideres(){
  const l = (db.abas.lids || []).filter(r => r.nome).slice().sort((a, b) => String(a.nome).localeCompare(b.nome, 'pt')), pt = db.abas.pins ? pinLider : () => '';
  const li = r => { const p = pt(r.nome); return `<div class="li"><i class="av2">${esc(iniciais(r.nome))}</i><div class="tx"><b>${esc(r.nome)}</b><small>${esc(nomesMin(r) || 'Nenhum ministério marcado')}</small></div><span class="tag ${p === 'ok' ? 'ok' : p ? 'az' : 'am'}">${p === 'ok' ? 'Acesso ativo' : p ? 'Falta o primeiro acesso' : 'Falta enviar o PIN'}</span><button class="btn${p ? '' : ' pri'}" data-lidpin="${esc(r.nome)}">${p ? 'Novo PIN' : 'Criar PIN'}</button><button class="bl" data-ed="lids:${esc(r._aba)}:${r._linha}">Editar</button></div>`; };
  app().innerHTML = cab('Líderes', 'Quem cuida de cada ministério pelo app', `<button class="btn pri" data-novolider>${IC.mais}Novo líder</button>`) + avisoAbas() + `
  <section class="gcard">${l.map(li).join('') || '<p class="vazio">Nenhum líder ainda. Toque em “Novo líder” e escolha a pessoa e o ministério.</p>'}</section>
  <section class="gcard"><h2>O que cada um pode fazer</h2>${minsLigados().map(m => `<p class="note"><b>${esc(MINS[m][1])}:</b> ${m === 'secretaria' ? `${ligado('cadastro_aniversariantes') ? 'cadastra aniversariantes. O resto só consulta: ' : 'só vê '}${esc(PODE_SEC())}` : `edita ${PODE[m]}`}.</p>`).join('')}<p class="note">Financeiro, membresia, pedidos de oração e PINs continuam só com o administrador.</p></section>`;
  app().querySelector('[data-novolider]').onclick = () => formLider(null);
  app().querySelectorAll('[data-lidpin]').forEach(b => b.onclick = () => formPin(b.dataset.lidpin));
}
async function formLider(r){
  const ps = await APP.pessoas(), ms = minsLigados(), marc = r ? ms.filter(m => minsDe(r).includes(fold(MINS[m][0]))).map(m => MINS[m][1]).join(', ') : '';
  formulario({ titulo: r ? `Acesso de ${r.nome}` : 'Novo líder', valores: r ? { mins: marc } : {}, nota: r ? 'Apagar retira o acesso na hora. A pessoa continua vendo a própria escala.' : 'Ao salvar, você cria um PIN novo de 4 números para a pessoa e envia pelo WhatsApp.',
    campos: [...(r ? [] : [{ k: 'nome', l: 'Nome na escala', req: 1, list: ps }]), { k: 'mins', l: 'Cuida de', t: 'checks', o: ms.map(m => MINS[m][1]) }],
    onSalvar: async o => {
      const nome = r ? r.nome : ps.find(p => fold(p) === fold(o.nome)); if (!nome) throw new Error('escolha um nome que já está na escala.');
      if (!r && liderDe(nome)) throw new Error('essa pessoa já está na lista de líderes.');
      const sel = lista(o.mins).map(fold), mins = ms.filter(m => sel.includes(fold(MINS[m][1]))).map(m => MINS[m][0]).join(', '); if (!mins) throw new Error('marque pelo menos um ministério.');
      if (!DEMO){ const s = await APP.pinApi({ acao: 'status', nome }); if (!(s.v >= (/Mídia/.test(mins) ? 7 : /Secretaria/.test(mins) ? 6 : 5))) throw new Error('falta atualizar o Apps Script da igreja.'); }
      await salvar('lids', r, r ? { mins } : { nome, mins, desde: fmtD(hoje) });
      if (pinLider(nome)) toast('Acesso atualizado.'); else setTimeout(() => formPin(nome));
    }, onApagar: r && apagarReg(r) });
}
const pcN = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%';
function telaFin(){
  if (st.finModo === 'ano') return telaFinAno();
  const y = st.y, m = st.m, f = finMes(y, m);
  const pm = m ? m - 1 : 11, py = m ? y : y - 1, a = finMes(py, pm);
  const serie = []; for (let k = 11; k >= 0; k--){ const d = new Date(y, m - k, 1); serie.push({ y: d.getFullYear(), m: d.getMonth(), ...finMes(d.getFullYear(), d.getMonth()) }); }
  const anoAc = Array.from({ length: m + 1 }, (_, i) => finMes(y, i).saldo).reduce((s, v) => s + v, 0);
  const porCat = l => { const o = {}; for (const r of l) o[r.cat || 'Outros'] = (o[r.cat || 'Outros'] || 0) + toNum(r.valor); return Object.entries(o).sort((x, z) => z[1] - x[1]); };
  const ce = porCat(f.ent), cs = porCat(f.sai), mx = Math.max(1, ...ce.map(c => c[1]), ...cs.map(c => c[1]));
  const dif = (v, ant, inv) => { if (!ant) return ''; const p = (v - ant) / Math.abs(ant) * 100; const bom = inv ? p <= 0 : p >= 0; return `<span class="${bom ? 'up' : 'dn'}">${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(0)}%</span> vs ${MESES[pm].toLowerCase()}`; };
  const linhas = f.l.slice().sort((x, z) => (toDate(x.data) || 0) - (toDate(z.data) || 0));
  app().innerHTML = cab('Relatório financeiro', `${MESES[m]} de ${y}`, `${segFin()}${mnav(`${MESES[m]} ${y}`)}${ligado('importar_imwplus') ? `<button class="btn noprint" id="fImp">${IC.planilha}Importar PDF</button>` : ''}<button class="btn noprint" data-novo="saida">${IC.mais}Saída</button><button class="btn pri noprint" data-novo="entrada">${IC.mais}Entrada</button><button class="btn noprint" id="fPrint">${IC.print}Imprimir</button>${FIN_PIN_HASH ? `<button class="btn noprint" data-bloq>Bloquear</button>` : ''}`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Entradas</span><b>${brl(f.e)}</b><small>${dif(f.e, a.e) || `${f.ent.length} lançamentos`}</small></div>
    <div class="kpi"><span>Saídas</span><b>${brl(f.s)}</b><small>${dif(f.s, a.s, true) || `${f.sai.length} lançamentos`}</small></div>
    <div class="kpi"><span>Saldo do mês</span><b class="${f.saldo < 0 ? 'dn' : ''}">${brl(f.saldo)}</b><small>${MESES[pm]}: ${brl(a.saldo)}</small></div>
    <div class="kpi"><span>Acumulado em ${y}</span><b class="${anoAc < 0 ? 'dn' : ''}">${brl(anoAc)}</b><small>de janeiro a ${MESES[m].toLowerCase()}</small></div>
  </div>
  <section class="gcard"><h2>Últimos 12 meses</h2><div class="lg"><span><i style="--c:var(--pri)"></i>Entradas</span><span><i style="--c:var(--serie2)"></i>Saídas</span></div><div class="chart" id="fChart">${grafico(serie)}<div class="tip" id="fTip"></div></div></section>
  <div class="g2">
    <section class="gcard"><h2>Entradas por categoria<span class="n">${brl(f.e)}</span></h2>${ce.length ? `<div class="barras">${ce.map(([c, v]) => `<div class="barra" style="--w:${v / mx * 100}%;--c:var(--pri)"><span>${esc(c)}</span><b>${brl(v)}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhuma entrada neste mês.</p>'}</section>
    <section class="gcard"><h2>Saídas por categoria<span class="n">${brl(f.s)}</span></h2>${cs.length ? `<div class="barras">${cs.map(([c, v]) => `<div class="barra" style="--w:${v / mx * 100}%;--c:var(--serie2)"><span>${esc(c)}</span><b>${brl(v)}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhuma saída neste mês.</p>'}</section>
  </div>
  <section class="gcard tabela"><div class="scroll"><table class="tb"><thead><tr><th>Data</th><th>Descrição</th><th class="hm">Categoria</th><th class="hm">Forma</th><th class="num">Valor</th></tr></thead><tbody>
    ${linhas.length ? linhas.map(r => { const s = /^s/i.test(fold(r.tipo)), tr = /^t/i.test(fold(r.tipo)); return `<tr data-ed="fin:${esc(r._aba)}:${r._linha}"><td>${fmtD(toDate(r.data)).slice(0,5)}</td><td class="nm">${esc(r.desc || r.cat)}</td><td class="hm">${esc(r.cat)}</td><td class="hm">${esc(r.forma || (r.conta ? 'Conta ' + r.conta : ''))}</td><td class="num ${tr ? '' : s ? 'dn' : 'up'}">${tr ? '⇄' : s ? '−' : '+'} ${brl(toNum(r.valor))}</td></tr>`; }).join('')
    : `<tr><td colspan="5" class="vazio" style="text-align:center;padding:30px">Nenhum lançamento em ${MESES[m].toLowerCase()}.</td></tr>`}
  </tbody></table></div></section>`;
  $('fPrint').onclick = () => print();
  if ($('fImp')) $('fImp').onclick = abrirImport;
  const ch = $('fChart'), tip = $('fTip');
  ch.onpointermove = e => { const g = e.target.closest('[data-i]'); if (!g){ tip.classList.remove('on'); return; } const s = serie[+g.dataset.i], b = ch.getBoundingClientRect();
    tip.innerHTML = `<b>${MESES[s.m]} ${s.y}</b><br>Entradas: ${brl(s.e)}<br>Saídas: ${brl(s.s)}<br>Saldo: ${brl(s.saldo)}`; tip.style.left = Math.min(Math.max(e.clientX - b.left, 90), b.width - 90) + 'px'; tip.style.top = (e.clientY - b.top - 12) + 'px'; tip.classList.add('on'); };
  ch.onpointerleave = () => tip.classList.remove('on');
  ch.onclick = e => { const g = e.target.closest('[data-i]'); if (g){ const s = serie[+g.dataset.i]; st.y = s.y; st.m = s.m; render(); } };
}
function grafico(serie){
  const W = innerWidth < 700 ? 360 : 760, H = 240, L = 52, B = 26, T = 8, pw = (W - L) / serie.length, bw = Math.min(16, pw / 2 - 4);
  const mx = Math.max(1, ...serie.map(s => Math.max(s.e, s.s)));
  const passo = [100, 200, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000].find(p => mx / p <= 4) || Math.ceil(mx / 4);
  const topo = Math.ceil(mx / passo) * passo, yv = v => T + (H - B - T) * (1 - v / topo);
  const bar = (x, v, c) => { if (v <= 0) return ''; const y0 = yv(v), h = H - B - y0, r = Math.min(4, h); return `<path d="M${x},${H - B} V${y0 + r} q0,-${r} ${r},-${r} h${bw - 2*r} q${r},0 ${r},${r} V${H - B} Z" fill="${c}"/>`; };
  let g = '';
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${L}" x2="${W}" y1="${yv(v)}" y2="${yv(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${yv(v) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${v >= 1000 ? (v/1000).toLocaleString('pt-BR') + ' mil' : v}</text>`;
  serie.forEach((s, i) => { const cx = L + pw * i + pw / 2, sel = st.finModo !== 'ano' && s.y === st.y && s.m === st.m;
    g += `<g data-i="${i}" style="cursor:pointer"><rect x="${L + pw * i}" y="${T}" width="${pw}" height="${H - T}" fill="${sel ? 'var(--pri-s)' : 'transparent'}" rx="8"/>${bar(cx - bw - 1, s.e, 'var(--pri)')}${bar(cx + 1, s.s, 'var(--serie2)')}<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="${sel ? 800 : 600}" fill="${sel ? 'var(--ink)' : 'var(--mute)'}">${MESES[s.m].slice(0,3)}</text></g>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Entradas e saídas dos últimos 12 meses">${g}</svg>`;
}

/* ---------- FREQUÊNCIA, TRILHA DO RECOMEÇO, NÚCLEO DE CUIDADO ---------- */
const grupoCulto = r => { const f = fold(r.culto), d = toDate(r.data); if (f.includes(fold(DIA_MEIO)) || (d && d.getDay() === MEIO)) return DIA_MEIO; if (f.includes('domingo') || f.includes('celebra') || f.includes('ceia') || d?.getDay() === 0) return 'Domingo'; return 'Outros'; };
const media = a => a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : 0;

function formFreq(r){
  const d = hoje.getDay();
  formulario({ titulo: r ? 'Editar registro' : 'Registrar culto', valores: r || { data: fmtD(hoje), culto: d === MEIO ? DIA_MEIO : 'Domingo - Celebração' },
    campos: [ { k: 'data', l: 'Data', t: 'date', req: 1, meia: 1 }, { k: 'culto', l: 'Culto', list: ['Domingo - Celebração', DIA_MEIO, 'Ceia', 'Evento especial'], meia: 1 },
      { k: 'adu', l: 'Adultos', t: 'num', meia: 1 }, { k: 'cri', l: 'Crianças / adolescentes', t: 'num', meia: 1 },
      { k: 'beb', l: 'Bebês', t: 'num', meia: 1 }, { k: 'vis', l: 'Visitantes', t: 'num', meia: 1 },
      { k: 'pres', l: 'Total (se vazio, soma adultos + crianças + bebês)', t: 'num' }, { k: 'obs', l: 'Observações', t: 'area' } ],
    onSalvar: async o => { const soma = ['adu','cri','beb'].reduce((s, c) => s + (o[c] === '' ? 0 : toNum(o[c])), 0);
      if (o.pres === '' || o.pres == null){ if (!soma) throw new Error('Informe os adultos, as crianças e os bebês, ou o total.'); o.pres = soma; }
      await salvar('freq', r, o); toast('Frequência registrada.'); }, onApagar: r && apagarReg(r) });
}
function telaFreq(){
  const y = st.y, l = (db.abas.freq || []).filter(r => toDate(r.data)?.getFullYear() === y).sort((a, b) => toDate(b.data) - toDate(a.data));
  const dom = l.filter(r => grupoCulto(r) === 'Domingo'), qua = l.filter(r => grupoCulto(r) === DIA_MEIO);
  const ult = l[0], totVis = l.reduce((s, r) => s + toNum(r.vis), 0);
  const serie = MESES.map((_, m) => { const lm = l.filter(r => toDate(r.data).getMonth() === m);
    return { m, d: media(lm.filter(r => grupoCulto(r) === 'Domingo').map(r => toNum(r.pres))), q: media(lm.filter(r => grupoCulto(r) === DIA_MEIO).map(r => toNum(r.pres))), v: lm.reduce((s, r) => s + toNum(r.vis), 0), n: lm.length }; });
  app().innerHTML = cab('Frequência dos cultos', `${l.length} cultos registrados em ${y}`, `<div class="mnv" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div><button class="btn pri" data-novo="freq">${IC.mais}Registrar culto</button>`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Média aos domingos</span><b>${media(dom.map(r => toNum(r.pres)))}</b><small>${dom.length} cultos</small></div>
    <div class="kpi"><span>${esc(MEIO_NOME)}: média</span><b>${media(qua.map(r => toNum(r.pres)))}</b><small>${qua.length} cultos</small></div>
    <div class="kpi"><span>Visitantes no ano</span><b>${totVis}</b><small>contados nos cultos</small></div>
    <div class="kpi"><span>Último culto</span><b>${ult ? toNum(ult.pres) : '—'}</b><small>${ult ? `${fmtD(toDate(ult.data)).slice(0,5)} · ${esc(ult.culto || grupoCulto(ult))}` : 'nenhum registro'}</small></div>
  </div>
  <section class="gcard"><h2>Média de presentes por mês</h2><div class="lg"><span><i style="--c:var(--pri)"></i>Domingo</span><span><i style="--c:var(--serie2)"></i>${DIA_MEIO}</span></div><div class="chart" id="frChart">${graficoFreq(serie)}<div class="tip" id="frTip"></div></div></section>
  <section class="gcard tabela"><div class="scroll"><table class="tb tl tf"><thead><tr><th>Data</th><th>Culto</th><th class="num">Presentes</th><th class="num hm">Adultos</th><th class="num hm">Crianças</th><th class="num hm">Bebês</th><th class="num so-pc">Visitantes</th><th class="hm">Observações</th></tr></thead><tbody>
    ${l.length ? l.map(r => `<tr data-ed="freq:${esc(r._aba)}:${r._linha}"><td class="s2">${fmtD(toDate(r.data))}</td><td class="nm"><span>${esc(r.culto || grupoCulto(r))}</span></td><td class="num d2">${toNum(r.pres)}</td>${['adu','cri','beb'].map(c => `<td class="num hm">${r[c] === '' || r[c] == null ? '—' : toNum(r[c])}</td>`).join('')}<td class="num so-pc">${r.vis === '' || r.vis == null ? '—' : toNum(r.vis)}</td><td class="hm">${esc(r.obs)}</td></tr>`).join('')
    : `<tr><td colspan="8" class="vazio" style="text-align:center;padding:30px">Nenhum culto registrado em ${y}. Toque em “Registrar culto” depois de cada culto.</td></tr>`}
  </tbody></table></div></section>`;
  const ch = $('frChart'), tip = $('frTip');
  ch.onpointermove = e => { const g = e.target.closest('[data-i]'); if (!g){ tip.classList.remove('on'); return; } const s = serie[+g.dataset.i], b = ch.getBoundingClientRect();
    tip.innerHTML = `<b>${MESES[s.m]} ${y}</b><br>Domingo: ${s.d || '—'}<br>${DIA_MEIO}: ${s.q || '—'}<br>Visitantes: ${s.v}`; tip.style.left = Math.min(Math.max(e.clientX - b.left, 80), b.width - 80) + 'px'; tip.style.top = (e.clientY - b.top - 12) + 'px'; tip.classList.add('on'); };
  ch.onpointerleave = () => tip.classList.remove('on');
}
function graficoFreq(serie){
  const W = innerWidth < 700 ? 360 : 760, H = 220, L = 40, B = 26, T = 8, pw = (W - L) / 12, bw = Math.min(16, pw / 2 - 4);
  const mx = Math.max(10, ...serie.map(s => Math.max(s.d, s.q)));
  const passo = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(p => mx / p <= 4) || Math.ceil(mx / 4);
  const topo = Math.ceil(mx / passo) * passo, yv = v => T + (H - B - T) * (1 - v / topo);
  const bar = (x, v, c) => { if (v <= 0) return ''; const y0 = yv(v), h = H - B - y0, r = Math.min(4, h); return `<path d="M${x},${H - B} V${y0 + r} q0,-${r} ${r},-${r} h${bw - 2*r} q${r},0 ${r},${r} V${H - B} Z" fill="${c}"/>`; };
  let g = '';
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${L}" x2="${W}" y1="${yv(v)}" y2="${yv(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${yv(v) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${v}</text>`;
  serie.forEach((s, i) => { const cx = L + pw * i + pw / 2;
    g += `<g data-i="${i}"><rect x="${L + pw * i}" y="${T}" width="${pw}" height="${H - T}" fill="transparent"/>${bar(cx - bw - 1, s.d, 'var(--pri)')}${bar(cx + 1, s.q, 'var(--serie2)')}<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--mute)">${MESES[s.m].slice(0,3)}</text></g>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Média de presentes por mês, domingos e meio de semana">${g}</svg>`;
}

/* TRILHA DO RECOMEÇO */
const TF = C.TRILHA_FASES?.length ? C.TRILHA_FASES : [{ nome: 'Boas-vindas' }, { nome: 'Primeiros passos' }, { nome: 'Discipulado' }];
const FASES = TF.map(f => f.nome);
const faseIdx = r => { const f = fold(r.fase); const i = FASES.findIndex(x => fold(x) === f || f.startsWith(fold(x).slice(0, 6))); return i < 0 ? 0 : i; };
const sitTrilha = r => ['Convidado', 'Participando', 'Concluiu'].find(s => fold(s) === fold(r.sit)) || 'Convidado';
const msgTrilha = (n, i) => `Olá, ${primeiro(n)}! Aqui é da ${cfg('IGREJA') || 'igreja'}. ${TF[i]?.convite || `Queremos te convidar para a próxima etapa: ${FASES[i]}. Posso te passar as datas?`}`;
function formTrilha(r, pre){
  formulario({ titulo: r ? 'Editar participante' : `Adicionar: ${TRILHA}`, valores: r || pre || { fase: FASES[0], sit: 'Convidado', origem: 'Visitante', inicio: fmtD(hoje) },
    campos: [ { k: 'nome', l: 'Nome', req: 1, list: [...nomesMembros(), ...(db.abas.amigos || []).map(a => String(a.nome))] }, { k: 'whats', l: 'WhatsApp', t: 'tel', meia: 1 }, { k: 'origem', l: 'Origem', t: 'select', o: ['Visitante', 'Membro'], meia: 1 },
      { k: 'fase', l: 'Fase', t: 'select', o: FASES, meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Convidado', 'Participando', 'Concluiu'], meia: 1 },
      { k: 'inicio', l: 'Início', t: 'date', meia: 1 }, { k: 'resp', l: 'Responsável', list: nomesMembros(), meia: 1 }, { k: 'obs', l: 'Observações', t: 'area' } ],
    onSalvar: async o => { await salvar('trilha', r, o); toast(r ? 'Participante atualizado.' : 'Adicionado à trilha.'); }, onApagar: r && apagarReg(r) });
}
function telaTrilha(){
  const tr = db.abas.trilha || [];
  const naTrilha = new Set(tr.map(r => fold(r.nome)));
  const pend = (db.abas.amigos || []).filter(a => sitAmigo(a) !== 'Virou membro' && a.nome && !naTrilha.has(fold(a.nome)));
  app().innerHTML = cab(esc(TRILHA), `${tr.filter(r => !(faseIdx(r) === FASES.length - 1 && sitTrilha(r) === 'Concluiu')).length} pessoas na trilha`, `${ligado('programas') && !LIDER ? '<a class="btn" href="#programas">Página pública</a>' + (EDITA ? '<button class="btn" data-irprog>Editar programas</button>' : '') : ''}${SO_LE('trilha') ? '' : `<button class="btn pri" data-novo="trilha">${IC.mais}Adicionar pessoa</button>`}`) + avisoAbas() + `
  ${pend.length ? `<section class="gcard"><h2>${IC.coracao}Visitantes ainda não convidados: ${esc(FASES[0])}<span class="n">${pend.length}</span></h2>${pend.slice(0, 8).map(a => `<div class="li"><span class="av2">${esc(iniciais(a.nome))}</span><div class="tx"><b>${esc(a.nome)}</b><small>Visitou em ${fmtD(toDate(a.data)) || '—'} · ${esc(sitAmigo(a))}</small></div>${lnk(zap(a.whats, msgTrilha(a.nome, 0)), 'Convite')}${SO_LE('trilha') ? '' : `<button class="bl" data-conv="${esc(a._aba)}:${a._linha}">Marcar convidado</button>`}</div>`).join('')}${pend.length > 8 ? `<p class="note" style="margin-top:8px">+ ${pend.length - 8} visitantes</p>` : ''}</section>` : ''}
  <div class="kanban">${FASES.map((f, i) => { const l = tr.filter(r => faseIdx(r) === i).sort((a, b) => ['Participando', 'Convidado', 'Concluiu'].indexOf(sitTrilha(a)) - ['Participando', 'Convidado', 'Concluiu'].indexOf(sitTrilha(b)));
    return `<section class="gcard kb"><h2><span class="fn">${i + 1}</span>${esc(f)}<span class="n">${l.length}</span></h2>${l.length ? l.map(r => { const s = sitTrilha(r);
      return `<article class="kc"><div class="row" style="justify-content:space-between;gap:6px"><b>${esc(r.nome)}</b><span class="tag ${{ Convidado: 'am', Participando: 'az', Concluiu: 'ok' }[s]}">${s}</span></div><small>${esc(r.origem || 'Visitante')}${r.resp ? ' · ' + esc(r.resp) : ''}</small>
      <div class="row" style="margin-top:8px;gap:6px">${SO_LE('trilha') ? '' : (s !== 'Participando' && s !== 'Concluiu' ? `<button class="bl" data-tsit="${esc(r._aba)}:${r._linha}" data-v="Participando">Participando</button>` : '') + (s !== 'Concluiu' ? `<button class="bl" data-tsit="${esc(r._aba)}:${r._linha}" data-v="Concluiu">Concluiu</button>` : (i < FASES.length - 1 ? `<button class="btn pri" style="min-height:40px" data-tav="${esc(r._aba)}:${r._linha}">Próxima fase ›</button>` : ''))}${lnk(zap(r.whats, msgTrilha(r.nome, i)), '', 'bz')}${SO_LE('trilha') ? '' : `<button class="bl" data-ed="trilha:${esc(r._aba)}:${r._linha}">Editar</button>`}</div></article>`; }).join('') : '<p class="vazio">Ninguém nesta fase.</p>'}</section>`; }).join('')}</div>
  ${!LIDER && FASES.some(f => /a definir/i.test(f)) ? '<p class="note">Há uma fase sem nome. Quando definir, troque o nome no config.js e em “Programas”, dentro de “Todos os dados”.</p>' : ''}`;
}

/* NÚCLEO DE CUIDADO */
const PRIO = { alta: 0, media: 1, baixa: 2 };
const tagPrio = p => `<span class="tag ${{ alta: 'vm', media: 'am', baixa: 'cz' }[fold(p)] || 'cz'}">${esc(p || 'Média')}</span>`;
const dataHora = r => { const d = toDate(r.data); if (!d) return null; const m = String(r.hora || '').match(/(\d{1,2})[:h](\d{2})?/); if (m) d.setHours(+m[1], +(m[2] || 0)); return d; };
const linkAgendaVisita = r => { const d = dataHora(r); if (!d) return ''; const f = new Date(d.getTime() + 3600e3), z = x => `${x.getFullYear()}${pad(x.getMonth()+1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${r.tipo || 'Visita'}: ${r.pessoa}`)}&dates=${z(d)}/${z(f)}&ctz=America/Sao_Paulo&location=${encodeURIComponent(r.end || '')}${cfg('AGENDA_ID') ? '&src=' + encodeURIComponent(cfg('AGENDA_ID')) : ''}`; };
function formCuidado(r){
  formulario({ titulo: r ? 'Editar pessoa em cuidado' : 'Nova pessoa no Núcleo de cuidado', valores: r || { prio: 'Média', sit: 'Em acompanhamento', inicio: fmtD(hoje) },
    campos: [ { k: 'nome', l: 'Nome', req: 1, list: [...nomesMembros(), ...(db.abas.amigos || []).map(a => String(a.nome))] }, { k: 'whats', l: 'WhatsApp', t: 'tel', meia: 1 }, { k: 'prio', l: 'Prioridade', t: 'select', o: ['Alta', 'Média', 'Baixa'], meia: 1 },
      { k: 'end', l: 'Endereço' }, { k: 'motivo', l: 'Motivo do cuidado', list: ['Luto', 'Doença', 'Hospitalizado', 'Crise familiar', 'Desemprego', 'Afastado da igreja', 'Idoso', 'Gestante / recém-nascido'] },
      { k: 'resp', l: 'Responsável', list: nomesMembros(), meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Em acompanhamento', 'Concluído'], meia: 1 },
      { k: 'inicio', l: 'Início', t: 'date', meia: 1 }, { k: 'obs', l: 'Observações (sigilosas)', t: 'area' } ],
    onSalvar: async o => { await salvar('cuidado', r, o); toast('Salvo.'); }, onApagar: r && apagarReg(r) });
}
function formVisita(r, pre){
  formulario({ titulo: r ? 'Editar visita' : 'Agendar visita', valores: r || pre || { tipo: 'Visita', sit: 'Agendada', data: fmtD(hoje) },
    campos: [ { k: 'pessoa', l: 'Pessoa', req: 1, list: (db.abas.cuidado || []).map(c => String(c.nome)) }, { k: 'data', l: 'Data', t: 'date', req: 1, meia: 1 }, { k: 'hora', l: 'Horário', t: 'time', meia: 1 },
      { k: 'tipo', l: 'Tipo', t: 'select', o: ['Visita', 'Ligação', 'Hospital', 'Oração'], meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Agendada', 'Realizada', 'Cancelada'], meia: 1 },
      { k: 'end', l: 'Endereço' }, { k: 'resp', l: 'Quem vai', list: nomesMembros() }, { k: 'anot', l: 'Anotações', t: 'area' } ],
    onSalvar: async o => { await salvar('visitas', r, o); toast(r ? 'Visita atualizada.' : 'Visita agendada.'); }, onApagar: r && apagarReg(r) });
}
function telaCuidado(){
  const pes = (db.abas.cuidado || []), vis = (db.abas.visitas || []);
  const ativos = pes.filter(r => fold(r.sit) !== 'concluido').sort((a, b) => (PRIO[fold(a.prio)] ?? 1) - (PRIO[fold(b.prio)] ?? 1));
  const prox = vis.filter(r => fold(r.sit || 'agendada') === 'agendada').sort((a, b) => (dataHora(a) || 0) - (dataHora(b) || 0));
  const atras = prox.filter(r => dataHora(r) && dataHora(r) < hoje);
  const feitas = vis.filter(r => fold(r.sit) === 'realizada').sort((a, b) => (dataHora(b) || 0) - (dataHora(a) || 0));
  const feitasMes = feitas.filter(r => mesmoMes(toDate(r.data), hoje.getFullYear(), hoje.getMonth())).length;
  const ultVisita = n => feitas.find(v => fold(v.pessoa) === fold(n));
  const itemV = r => { const d = dataHora(r), at = d && d < hoje; return `<div class="li"><span class="dt${at ? ' vm' : ''}"><b>${d ? pad(d.getDate()) : '?'}</b>${d ? MESES[d.getMonth()].slice(0,3) : ''}</span>
    <div class="tx"><b>${esc(r.tipo || 'Visita')}: ${esc(r.pessoa)}</b><small>${d ? DIAS[d.getDay()] : ''}${r.hora ? ' · ' + esc(r.hora) : ''}${r.resp ? ' · ' + esc(r.resp) : ''}${at ? ' · <strong style="color:var(--warn)">atrasada</strong>' : ''}</small>${r.end ? `<small><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.end)}" target="_blank" rel="noopener">${esc(r.end)}</a></small>` : ''}</div>
    <div class="row" style="gap:6px;justify-content:flex-end">${lnk(linkAgendaVisita(r), 'Agenda', 'bl', IC.agenda)}<button class="bl" data-vfeita="${esc(r._aba)}:${r._linha}">Realizada</button><button class="bl" data-ed="visitas:${esc(r._aba)}:${r._linha}">Editar</button></div></div>`; };
  app().innerHTML = cab('Núcleo de cuidado', 'Pessoas em acompanhamento e agenda de visitas', `<button class="btn" data-novo="cuidado">${IC.mais}Nova pessoa</button><button class="btn pri" data-novo="visita">${IC.mais}Agendar visita</button>`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Em acompanhamento</span><b>${ativos.length}</b><small>${ativos.filter(r => fold(r.prio) === 'alta').length} com prioridade alta</small></div>
    <div class="kpi"><span>Visitas agendadas</span><b>${prox.length}</b><small>${atras.length ? `<span class="dn">${atras.length} atrasada${atras.length > 1 ? 's' : ''}</span>` : 'nenhuma atrasada'}</small></div>
    <div class="kpi"><span>Realizadas em ${MESES[hoje.getMonth()].toLowerCase()}</span><b>${feitasMes}</b><small>visitas e ligações</small></div>
    <div class="kpi"><span>Sem visita há 30+ dias</span><b>${ativos.filter(r => { const u = ultVisita(r.nome); return !u || (hoje - toDate(u.data)) > 30 * 864e5; }).length}</b><small>pessoas em cuidado</small></div>
  </div>
  <div class="g2">
    <section class="gcard"><h2>${IC.agenda}Próximas visitas<span class="n">${prox.length}</span></h2>${prox.length ? prox.map(itemV).join('') : '<p class="vazio">Nenhuma visita agendada.</p>'}
      ${feitas.length ? `<details style="margin-top:10px"><summary class="note" style="cursor:pointer">Últimas visitas realizadas (${feitas.length})</summary>${feitas.slice(0, 10).map(r => `<div class="li"><div class="tx"><b>${esc(r.tipo || 'Visita')}: ${esc(r.pessoa)}</b><small>${fmtD(toDate(r.data))}${r.resp ? ' · ' + esc(r.resp) : ''}${r.anot ? ' · ' + esc(r.anot) : ''}</small></div><button class="bl" data-ed="visitas:${esc(r._aba)}:${r._linha}">Editar</button></div>`).join('')}</details>` : ''}</section>
    <section class="gcard"><h2>${IC.membros}Pessoas em cuidado<span class="n">${ativos.length}</span></h2>${ativos.length ? ativos.map(r => { const u = ultVisita(r.nome);
      return `<div class="li" style="align-items:flex-start"><span class="av2">${esc(iniciais(r.nome))}</span><div class="tx"><b>${esc(r.nome)}</b><small>${esc(r.motivo || 'Sem motivo informado')}${r.resp ? ' · ' + esc(r.resp) : ''}</small><small>${u ? `Última visita: ${fmtD(toDate(u.data))}` : 'Ainda sem visita'}</small><div class="row" style="gap:6px;margin-top:8px">${tagPrio(r.prio)}<button class="bl" data-agv="${esc(r._aba)}:${r._linha}">Agendar visita</button>${lnk(zap(r.whats, `Olá, ${primeiro(r.nome)}! Aqui é da ${cfg('IGREJA') || 'igreja'}. Estamos pensando em você e orando por você. Como você está?`), '', 'bz')}<button class="bl" data-ed="cuidado:${esc(r._aba)}:${r._linha}">Editar</button></div></div></div>`; }).join('') : '<p class="vazio">Ninguém em acompanhamento.</p>'}
      ${pes.length > ativos.length ? `<p class="note" style="margin-top:10px">${pes.length - ativos.length} acompanhamentos concluídos ficam guardados na planilha.</p>` : ''}</section>
  </div>`;
}

/* ---------- importação do balancete (PDF do IMW Plus) ---------- */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
async function paginasPdf(buf, lib){
  const pdfjs = lib || await import(PDFJS + 'pdf.min.mjs');
  if (!lib) pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: buf }).promise, pags = [];
  for (let p = 1; p <= doc.numPages; p++){
    const tc = await (await doc.getPage(p)).getTextContent();
    pags.push(juntarNegrito(tc.items.filter(it => it.str && it.str.trim()).map(it => ({ x: it.transform[4], y: it.transform[5], s: it.str }))));
  }
  return pags;
}
/* Alguns navegadores (Firefox) gravam o negrito como pedaços de 1–3 letras sobrepostos ("D","DA","AT","TA","A").
   Junta esses pedaços de volta numa palavra só ("DATA"). */
function juntarNegrito(its){
  const ord = its.slice().sort((a, b) => Math.round(b.y) - Math.round(a.y) || a.x - b.x), out = [];
  let cur = null, ult = null;
  for (const it of ord){
    if (cur && Math.abs(it.y - cur.y) < 1 && it.s.length <= 6 && ult.s.length <= 6 && it.x - ult.x >= 0 && it.x - ult.x < 12){ cur.partes.push(it.s); ult = it; continue; }
    cur = { x: it.x, y: it.y, partes: [it.s] }; out.push(cur); ult = it;
  }
  const desdobra = t => { let r = ''; for (let k = 0; k < t.length;){ if (t[k] !== ' ' && t[k + 1] === t[k]){ r += t[k]; k += 2; } else { r += t[k]; k++; } } return r.replace(/\s+/g, ' '); };
  return out.map(c => ({ x: c.x, y: c.y, s: (c.partes.length >= 3 ? desdobra(c.partes.join('')) : c.partes.join(' ')).trim() })).filter(i => i.s);
}
function linhasDe(pags){
  const out = [];
  for (const its of pags){ const ln = new Map();
    for (const it of its){ const y = Math.round(it.y / 3); if (!ln.has(y)) ln.set(y, []); ln.get(y).push(it); }
    [...ln.entries()].sort((a, b) => b[0] - a[0]).forEach(([, l]) => out.push(l.sort((a, b) => a.x - b.x).map(i => i.s).join(' ').replace(/\s+/g, ' ').trim()));
  }
  return out;
}
async function linhasPdf(buf, lib){ return linhasDe(await paginasPdf(buf, lib)); }
/* Lê o PDF do IMW Plus: "Balancete" (totais por conta) ou "Movimento financeiro" (lançamento por lançamento).
   Do movimento, só os códigos de conta e os valores são lidos; a coluna de pagante/favorecido é ignorada. */
async function lerRelatorioPdf(buf, nomeArq, lib){
  const pags = await paginasPdf(buf, lib), linhas = linhasDe(pags);
  return /MOVIMENTO FINANCEIRO/i.test(linhas.slice(0, 12).join(' ')) ? lerMovimento(pags, linhas, nomeArq) : lerBalancete(linhas, nomeArq);
}
const MESES_EN = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const mesNome = t => { const f = fold(t); let i = MESES_F.indexOf(f); return i >= 0 ? i : MESES_EN.indexOf(f); };
function lerMovimento(pags, linhas, nomeArq){
  const txt = linhas.join(' ').replace(/\s+/g, ' ');
  let m, y;
  const pn = txt.match(/Per[ií]odo de (\d{1,2}) de ([A-Za-zÀ-ú]+) de (\d{4}) (?:à|a|at[ée]) (\d{1,2}) de ([A-Za-zÀ-ú]+) de (\d{4})/i);
  const pd = txt.match(/Per[ií]odo de (\d{2})\/(\d{2})\/(\d{4}) (?:à|a|at[ée]) (\d{2})\/(\d{2})\/(\d{4})/i);
  if (pn){ m = mesNome(pn[2]); y = +pn[3]; if (m < 0 || mesNome(pn[5]) !== m || pn[6] !== pn[3]) throw new Error('O relatório precisa ser de um mês só (do dia 1 ao último dia).'); }
  else if (pd){ m = +pd[2] - 1; y = +pd[3]; if (pd[5] !== pd[2] || pd[6] !== pd[3]) throw new Error('O relatório precisa ser de um mês só (do dia 1 ao último dia).'); }
  else { const p2 = periodoDoNome(nomeArq); if (!p2) throw new Error('Não achei o mês do relatório. Coloque o mês e o ano no nome do arquivo (ex.: Julho 2026).'); [m, y] = p2; }
  const COD = /^(\d(?:\.\d{2}){1,3})\s*-\s*(.*)$/, VAL = /\d{1,3}(?:\.\d{3})*,\d{2}/;
  const lanc = [], DATA = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  let xPag = null, dataAtual = null;
  for (const its of pags){
    const hp = its.find(i => /^PAGANTE/i.test(i.s)); if (hp) xPag = hp.x;
    const cods = its.filter(i => COD.test(i.s)); if (!cods.length) continue;
    const xa = Math.min(...cods.map(i => i.x)), vals = its.filter(i => i.x > xa + 80 && (VAL.test(i.s) || /^R\$$/.test(i.s)));
    const xv = vals.length ? Math.min(...vals.map(i => i.x)) : Infinity;
    const yData = new Set(its.filter(i => i.x < xa - 5).map(i => Math.round(i.y / 3)));
    const uteis = its.filter(i => !yData.has(Math.round(i.y / 3)) && ((i.x >= xa - 5 && i.x < xv - 5) || vals.includes(i))).sort((a, b) => Math.round(b.y / 3) - Math.round(a.y / 3) || a.x - b.x);
    const datas = its.filter(i => i.x < xa - 5 && DATA.test(i.s));
    const seq = uteis.concat(datas).sort((a, b) => Math.round(b.y / 3) - Math.round(a.y / 3) || a.x - b.x);
    const daPag = [];
    let cur = null;
    for (const it of seq){
      if (datas.includes(it)){ dataAtual = it.s; continue; }
      const c = it.s.match(COD);
      if (c && it.x < xv - 5){ cur = { cod: c[1], nome: c[2], val: null, y: it.y, data: dataAtual, pag: [] }; lanc.push(cur); daPag.push(cur); continue; }
      if (!cur) continue;
      if (it.x >= xv - 5){ const v = it.s.match(VAL); if (v && cur.val == null) cur.val = brNum(v[0]); }
      else cur.nome += ' ' + it.s;
    }
    if (xPag != null) for (const it of its.filter(i => i.x >= xPag - 5 && !/^PAGANTE/i.test(i.s) && !yData.has(Math.round(i.y / 3)))){
      let best = null; for (const l of daPag){ const d = Math.abs(l.y - it.y); if (d <= 14 && (!best || d < Math.abs(best.y - it.y))) best = l; }
      if (best) best.pag.push(it);
    }
  }
  const pessoas = lanc.filter(l => l.val != null && l.cod.startsWith('1.01') && l.pag.length).map(l => ({
    data: l.data || '', pessoa: l.pag.sort((a, b) => b.y - a.y || a.x - b.x).map(i => i.s).join(' ').replace(/\s+/g, ' ').trim(), valor: l.val, conta: l.cod }));
  const semValor = lanc.filter(l => l.val == null).length, esperado = +(txt.match(/Total de Lan[çc]amentos encontrados (\d+)/i) || [])[1] || null;
  const porConta = new Map();
  for (const l of lanc.filter(l => l.val != null)){
    const nome = l.nome.replace(/R\$/g, '').replace(/\s+/g, ' ').replace(/\s*-\s*$/, '').trim();
    const g = porConta.get(l.cod) || { cod: l.cod, nome, v: 0, n: 0 }; g.v += l.val; g.n++; if (nome.length > g.nome.length) g.nome = nome; porConta.set(l.cod, g);
  }
  const ultimo = new Date(y, m + 1, 0), origem = `Balancete ${pad(m + 1)}/${y}`;
  const out = [...porConta.values()].sort((a, b) => a.cod.localeCompare(b.cod, 'pt', { numeric: true })).map(g => {
    const tipo = g.cod.startsWith('1.') ? 'Entrada' : g.cod.startsWith('2.') ? 'Saída' : 'Transferência';
    return { conta: g.cod, nomeConta: g.nome, data: fmtD(ultimo), tipo, cat: tipo === 'Transferência' ? 'Transferência' : categoriaConta(g.cod, g.nome), desc: g.nome.split(' - ').pop(), valor: Math.round(g.v * 100) / 100, forma: '', origem, n: g.n }; });
  const soma = t => Math.round(out.filter(l => l.tipo === t).reduce((s, l) => s + l.valor, 0) * 100) / 100;
  return { m, y, origem, lanc: out.map(({ n, ...r }) => r), e: soma('Entrada'), s: soma('Saída'), tipoRel: 'movimento', pessoas, nLanc: lanc.length, esperado, semValor,
    confere: esperado != null && esperado === lanc.length && !semValor };
}
const MOEDA = /-?\d{1,3}(?:\.\d{3})*,\d{2}/g;
const brNum = s => +String(s).replace(/\./g, '').replace(',', '.');
function categoriaConta(cod, nome){
  const c = cod, n = fold(nome);
  if (c.startsWith('1.01')) return 'Dízimo';
  if (c.startsWith('1.02')) return n.includes('missoes') ? 'Missões' : 'Oferta';
  if (c.startsWith('1.05')) return 'Eventos';
  if (c.startsWith('1.08')) return 'Rendimentos';
  if (c.startsWith('1.')) return 'Outros';
  if (c.startsWith('2.01')) return n.includes('agua') || n.includes('luz') || n.includes('internet') || n.includes('telefone') || n.includes('gas') ? 'Contas (água, luz, internet)' : 'Administrativas';
  if (c.startsWith('2.04')) return 'Aluguel';
  if (c.startsWith('2.05') || c.startsWith('2.10')) return 'Manutenção';
  if (c.startsWith('2.11')) return 'Tarifas bancárias';
  if (c.startsWith('2.13')) return 'Eventos';
  if (c.startsWith('2.18')) return n.includes('missoes') || n.includes('missionari') ? 'Missões' : 'Repasses à Regional';
  if (c.startsWith('2.19')) return 'Empréstimos';
  return 'Outros';
}
const MESES_F = ['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function periodoDoNome(nome){
  const f = fold(nome || ''), y = (f.match(/20\d{2}/) || [])[0];
  const mi = MESES_F.findIndex(n => f.includes(n)) >= 0 ? MESES_F.findIndex(n => f.includes(n)) : MESES_F.findIndex(n => new RegExp('\\b' + n.slice(0, 3) + '\\b').test(f));
  return y && mi >= 0 ? [mi, +y] : null;
}
function lerBalancete(linhas, nomeArq){
  const txt = linhas.join(' ').replace(/\s+/g, ' ');
  if (!/\d(?:\.\d{2}){1,3}\s*-/.test(txt) && !/balancete/i.test(txt)) throw new Error('Este PDF não tem texto (parece uma imagem ou digitalização). Exporte de novo pelo IMW Plus em PDF.');
  const D = '(?:\\d{1,2}\\s*\\/\\s*)?(\\d{1,2})\\s*\\/\\s*(\\d{4})';
  const per = txt.match(new RegExp('Per[ií]odo\\s*:?\\s*(?:de\\s*)?' + D + '\\s*(?:A|At[ée]|-|–)\\s*' + D, 'i'));
  let m, y;
  if (per){ m = +per[1] - 1; y = +per[2]; if (+per[1] !== +per[3] || per[2] !== per[4]) throw new Error('O balancete precisa ser de um mês só.'); }
  else { const pn = periodoDoNome(nomeArq); if (!pn) throw new Error('Não achei o mês do balancete. Coloque o mês e o ano no nome do arquivo (ex.: Julho 2026) e tente de novo.'); [m, y] = pn; }
  const tot = linhas.find(l => /^Totais dos Caixas/i.test(l)), tn = tot ? (tot.match(MOEDA) || []).map(brNum) : [];
  const ruido = l => /^https?:|Dashbo/i.test(l) || /^(CAIXA|SALDO|TOTAIS|ANTERIOR|ENTRADAS|SA[IÍ]DAS|TRANSF|DE|ATUAL)\b/.test(l);
  const lanc = [];
  for (let i = 0; i < linhas.length; i++){
    const mm = linhas[i].match(/^(\d(?:\.\d{2}){1,3})\s*-\s*(.+)$/);
    if (!mm) continue;
    let resto = mm[2], val = (resto.match(MOEDA) || []).pop();
    let nome = resto.replace(MOEDA, '').trim();
    for (let j = i + 1; !val && j < Math.min(i + 8, linhas.length); j++){
      if (/^\d(?:\.\d{2}){1,3}\s*-/.test(linhas[j])) break;
      if (ruido(linhas[j])) continue;
      val = (linhas[j].match(MOEDA) || []).pop();
    }
    if (!val) continue;
    const cod = mm[1], ultimo = new Date(y, m + 1, 0);
    const tipo = cod.startsWith('1.') ? 'Entrada' : cod.startsWith('2.') ? 'Saída' : 'Transferência';
    lanc.push({ conta: cod, nomeConta: nome, data: fmtD(ultimo), tipo, cat: tipo === 'Transferência' ? 'Transferência' : categoriaConta(cod, nome), desc: nome.split(' - ').pop(), valor: Math.round(brNum(val) * 100) / 100, forma: '', origem: `Balancete ${pad(m + 1)}/${y}` });
  }
  const soma = t => Math.round(lanc.filter(l => l.tipo === t).reduce((s, l) => s + l.valor, 0) * 100) / 100;
  return { m, y, origem: `Balancete ${pad(m + 1)}/${y}`, lanc, e: soma('Entrada'), s: soma('Saída'), te: tn[1], ts: tn[2], confere: tn.length >= 3 && Math.abs(soma('Entrada') - tn[1]) < .01 && Math.abs(soma('Saída') - tn[2]) < .01 };
}

async function incluirMuitos(k, objs){
  const def = TABS[k], aba = def.titulo, v = await api.ler([aba]);
  const cab = ((v[aba] || [])[0] || def.cols.map(c => c[1])).slice(), idx = mapear(cab, def);
  let mud = false;
  for (const [c, nome] of def.cols) if (idx[c] == null && objs.some(o => o[c] !== undefined && o[c] !== '')){ idx[c] = cab.length; cab.push(nome); mud = true; }
  if (mud) await api.gravar(aba, 1, cab);
  await api.incluirVarias(aba, objs.map(o => { const l = new Array(cab.length).fill(''); for (const [c] of def.cols) if (idx[c] != null && o[c] !== undefined) l[idx[c]] = o[c]; return l; }));
}
let impLidos = [];
function abrirImport(){
  impLidos = [];
  $('gFrm').innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">Importar balancete em PDF</h2>
    <p class="note">Envie o <b>Balancete</b> ou o <b>Movimento financeiro</b> do IMW Plus, um arquivo por mês. Pode escolher vários de uma vez. Antes de gravar, o site confere a soma com os totais do próprio relatório.</p>
    <label class="bl" style="display:flex;justify-content:center;min-height:56px;border-style:dashed;cursor:pointer">${IC.mais}Escolher PDFs<input type="file" id="impF" accept="application/pdf,.pdf" multiple hidden></label>
    <div id="impP" class="vis"></div>
    <div class="bt"><button type="button" class="bl" data-fechar>Cancelar</button><button type="button" class="btn pri" id="impOk" disabled>Importar</button></div>`;
  $('gFrm').onclick = e => { if (e.target.closest('[data-fechar]')) $('gDlg').close(); };
  $('impF').onchange = async e => {
    const fs = [...e.target.files]; if (!fs.length) return;
    $('impP').innerHTML = '<p class="note">Lendo os arquivos…</p>'; $('impOk').disabled = true;
    impLidos = [];
    for (const f of fs){
      try { impLidos.push({ nome: f.name, ...await lerRelatorioPdf(new Uint8Array(await f.arrayBuffer()), f.name) }); }
      catch (er) { impLidos.push({ nome: f.name, erro: er.message || 'Não consegui ler este PDF.' }); }
    }
    impLidos.sort((a, b) => (a.y || 0) - (b.y || 0) || (a.m || 0) - (b.m || 0));
    const ja = o => (db.abas.fin || []).filter(r => String(r.origem) === o).length;
    $('impP').innerHTML = impLidos.map(r => r.erro ? `<div class="aviso vm"><b>${esc(r.nome)}</b>: ${esc(r.erro)}</div>` : `<section class="gcard" style="padding:14px">
      <h2 style="margin-bottom:6px">${MESES[r.m]} de ${r.y}<span class="n">${r.lanc.length} contas</span></h2>
      <p style="margin:0;font-size:14.5px">Entradas <b>${brl(r.e)}</b> · Saídas <b>${brl(r.s)}</b> · Saldo <b>${brl(r.e - r.s)}</b></p>
      ${r.tipoRel === 'movimento'
        ? (r.confere ? `<p class="up" style="margin:6px 0 0;font-size:14px">✓ Movimento financeiro: li os ${r.nLanc} lançamentos do relatório e somei por conta</p>`
          : `<p class="dn" style="margin:6px 0 0;font-size:14px">Movimento financeiro: li ${r.nLanc - r.semValor} lançamentos${r.esperado ? ` de ${r.esperado}` : ''}. Confira os totais depois de importar.</p>`)
        : r.confere ? `<p class="up" style="margin:6px 0 0;font-size:14px">✓ Confere com os totais do balancete</p>` : `<p class="dn" style="margin:6px 0 0;font-size:14px">A soma não bateu com os totais do relatório (${brl(r.te || 0)} / ${brl(r.ts || 0)}). Confira depois de importar.</p>`}
      ${ja(r.origem) ? `<p class="note" style="margin-top:6px">Este mês já foi importado. Os ${ja(r.origem)} lançamentos antigos serão substituídos.</p>` : ''}
      <details style="margin-top:8px"><summary class="note" style="cursor:pointer">Ver lançamentos</summary><table class="tb" style="margin-top:6px">${r.lanc.map(l => `<tr><td>${esc(l.conta)}</td><td>${esc(l.desc)}<br><small class="note">${esc(l.cat)}</small></td><td class="num ${l.tipo === 'Saída' ? 'dn' : l.tipo === 'Entrada' ? 'up' : ''}">${l.tipo === 'Saída' ? '−' : l.tipo === 'Entrada' ? '+' : '⇄'} ${brl(l.valor)}</td></tr>`).join('')}</table></details></section>`).join('');
    const ok = impLidos.filter(r => !r.erro);
    $('impOk').disabled = !ok.length; $('impOk').textContent = ok.length ? `Importar ${ok.length} ${ok.length > 1 ? 'meses' : 'mês'}` : 'Importar';
  };
  $('impOk').onclick = async () => {
    const b = $('impOk'), ok = impLidos.filter(r => !r.erro); b.disabled = true; b.textContent = 'Importando…';
    try {
      for (const r of ok){
        const velhos = (db.abas.fin || []).filter(x => String(x.origem) === r.origem);
        if (velhos.length) await api.apagarVarias(velhos[0]._sid, velhos.map(x => x._linha));
        await incluirMuitos('fin', r.lanc);
        if (r.pessoas?.length){
          const vd = (db.abas.dizimos || []).filter(x => String(x.origem) === r.origem);
          if (vd.length) await api.apagarVarias(vd[0]._sid, vd.map(x => x._linha));
          await incluirMuitos('dizimos', r.pessoas.map(p => ({ ...p, origem: r.origem })));
        }
        await carregar(true);
      }
      const u = ok[ok.length - 1]; st.y = u.y; st.m = u.m;
      $('gDlg').close(); toast(`${ok.length > 1 ? ok.length + ' meses importados' : MESES[u.m] + ' importado'}.`); render();
    } catch (er) { toast('Não importou: ' + er.message); b.disabled = false; b.textContent = 'Tentar de novo'; }
  };
  $('gDlg').showModal();
}

/* AGENDA */
async function telaAgenda(){
  const y = st.y, m = st.m;
  const ano = st.agModo === 'ano';
  const ini = ano ? new Date(y, 0, 1) : new Date(y, m, 1), fim = ano ? new Date(y + 1, 0, 1) : new Date(y, m + 1, 1);
  app().innerHTML = cab('Agenda', ano ? `Planejamento de ${y}` : `${MESES[m]} de ${y}`, `<div class="seg" role="group" aria-label="Visão"><button data-ag="mes" aria-pressed="${!ano}">Mês</button><button data-ag="ano" aria-pressed="${ano}">Ano</button></div>${ano ? `<div class="mnv" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div>` : mnav(`${MESES[m]} ${y}`)}${btAgenda()}${LIDER ? '' : lnk(novoEvento(), 'Novo evento', 'btn pri', IC.mais)}`) + `<div id="agC" class="carreg">Carregando a agenda…</div>`;
  const es = await agendaToda(...(ano ? [ini, fim] : grade6(y, m)));
  if (st.v !== 'g-agenda' || !$('agC')) return;
  const c = $('agC'); c.className = '';
  if (!es){ c.innerHTML = `<div class="aviso vm">${esc(ev.erro)}</div>`; return; }
  if (ano){
    c.innerHTML = `<div class="ano">${MESES.map((nm, i) => { const l = es.filter(e => e.ini < new Date(y, i + 1, 1) && ateDia(e) >= new Date(y, i, 1)); const nv = l.filter(e => e.niver).length, ev2 = l.filter(e => !e.niver), esp = ev2.filter(e => !/^culto/i.test(fold(e.titulo)));
      return `<section class="gcard"><h3><a href="#" data-irmes="${i}" style="color:inherit;text-decoration:none">${nm}</a><span class="note">${ev2.length} eventos</span></h3><ul>${(esp.length ? esp : ev2).slice(0, 8).map(e => `<li><b>${pad(e.ini.getDate())}</b><span>${esc(e.titulo)}</span></li>`).join('') || '<li class="note">Nada marcado.</li>'}${(esp.length ? esp : ev2).length > 8 ? `<li class="note">+ ${(esp.length ? esp : ev2).length - 8} eventos</li>` : ''}</ul>${esp.length && esp.length < ev2.length ? `<p class="note" style="margin-top:6px">+ ${ev2.length - esp.length} cultos regulares</p>` : ''}${notaNiver(nv)}</section>`; }).join('')}</div>`;
    return;
  }
  const pri = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  let cel = DIAS.map(d => `<div class="dh">${d.slice(0,3)}</div>`).join('');
  for (let k = 0; k < 42; k++){
    const d = new Date(pri); d.setDate(pri.getDate() + k);
    if (k >= 35 && d.getMonth() !== m) break;
    const l = es.filter(e => noDia(e, d)).sort((a, b) => !!a.niver - !!b.niver);
    cel += `<div class="dc${d.getMonth() !== m ? ' fora' : ''}${d.getTime() === hoje.getTime() ? ' hj' : ''}"><span class="dn2">${d.getDate()}</span>${l.map(e => e.niver ? celNiver(e.titulo) : `<a class="ev${e.dia ? ' dia' : ''}"${e.link ? ` href="${esc(e.link)}" target="_blank" rel="noopener"` : ''} title="${esc(e.titulo)} · ${hora(e)}">${e.dia ? '' : hora(e) + ' '}${esc(e.titulo)}</a>`).join('')}</div>`;
  }
  const lt = doMes(es, y, m), lm = lt.filter(e => !e.niver), ln = lt.filter(e => e.niver);
  c.innerHTML = `<section class="gcard" style="padding:10px"><div class="cal">${cel}</div>${legNiver(es.some(e => e.niver))}</section>
    <div class="agl"><section class="gcard"><h2>${IC.agenda}Eventos de ${MESES[m].toLowerCase()}<span class="n">${lm.length}</span></h2><div class="evl">${lm.length ? lm.map(itemEv).join('') : '<p class="vazio">Nenhum evento neste mês.</p>'}</div></section>${quadroNiver(ln.map(e => ({ d: e.ini, t: e.titulo })), m)}</div>`;
}

/* =========================== LOUVOR =========================== */
const lvEquipe = e => LV.lerEquipe(e.equipe), lvRep = e => LV.lerRep(e.rep);
const escalasLouvor = () => (db.abas.lesc || []).map(r => ({ ...r, r, d: toDate(r.data), pub: fold(r.sit) === 'publicada' })).filter(e => e.d).sort((a, b) => a.d - b.d);
const respostasDe = id => (db.abas.lres || []).filter(r => r.escala === id);
const respDe = (id, n) => respostasDe(id).find(r => fold(r.nome) === fold(n))?.resp || '';
const foraEm = (n, d) => (db.abas.lind || []).find(x => { const a = toDate(x.de), b = toDate(x.ate) || a; return fold(x.nome) === fold(n) && a && d >= a && d <= b; });
const musicaDe = n => (db.abas.lmus || []).find(m => fold(m.nome) === fold(n));
const infoLv = () => Object.fromEntries((db.abas.lmus || []).map(m => [fold(m.nome), m]));
const cifraLv = async n => musicaDe(n)?.cifra || '';
const FUNC_PADRAO = ['Ministro(a)', 'Back', 'Violão', 'Guitarra', 'Teclado', 'Baixo', 'Bateria', 'Sax', 'Técnico de som'];
const ehLouvor = a => fold(a.nome).includes('louvor');
const funcoesLv = () => [...new Set([...(C.LOUVOR_FUNCOES || FUNC_PADRAO), ...(db.abas.lequ || []).flatMap(r => lista(r.func))])];
function usoMusicas(){ const u = new Map(); for (const e of escalasLouvor()) for (const m of lvRep(e)){ const k = fold(m.n), x = u.get(k) || { ano: 0, ult: null }; if (e.d <= hoje){ if (!x.ult || e.d > x.ult) x.ult = e.d; } if (e.d.getFullYear() === st.ly) x.ano++; u.set(k, x); } return u; }
const vezesPessoa = (n, ini, fim) => escalasLouvor().filter(e => e.d >= ini && e.d <= fim && lvEquipe(e).some(p => fold(p.n) === fold(n))).length;
const novoId = () => 'L' + Date.now().toString(36) + 'x' + Math.random().toString(36).slice(2, 5);

/* também serve a outros ministérios: daArea diz quais linhas da escala são dele */
/* leva os nomes para as linhas de Louvor da planilha da escala, para o Meu painel, a Escala do mês e o Quadro mostrarem o mesmo */
async function levarParaEscala(data, equipe, daArea = a => fold(a).includes('louvor')){
  const d = toDate(data); if (DEMO || !APP.PLANILHA_ID || !d || d.getFullYear() !== ANO) return [];
  if (LIDER){ const r = await lider.pede({ op: 'escala', min: daArea('louvor') ? 'louvor' : daArea('midia') ? 'midia' : 'start_kids', data: fmtD(d), equipe }); mesesPub.clear(); APP.releMes(d.getMonth()); return r.falta; }
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${APP.PLANILHA_ID}`, aba = MESES[d.getMonth()];
  const v = (await gf(`${base}/values/${rng(aba, 'A1:AZ300')}?valueRenderOption=FORMATTED_VALUE`)).values || [];
  const ld = v.slice(0, 6).findIndex(r => r.some(c => /^\d{1,2}\/\d{1,2}(\/\d{4})?$/.test(String(c).trim())));
  const col = ld < 0 ? -1 : v[ld].findIndex(c => { const m = String(c).trim().match(/^(\d{1,2})\/(\d{1,2})/); return m && +m[1] === d.getDate() && +m[2] === d.getMonth() + 1; });
  if (col < 0) return ['a data não está na planilha da escala'];
  const falta = equipe.map(p => ({ ...p })), dados = []; let area = '';
  for (let i = ld + 2; i < v.length; i++){ if (String(v[i][0] || '').trim()) area = v[i][0]; const f = fold(v[i][1]); if (!f || !daArea(area)) continue;
    const k = falta.findIndex(p => fold(p.f) === f), n = k < 0 ? '' : falta.splice(k, 1)[0].n;
    if (String(v[i][col] || '').trim() !== n) dados.push({ range: `'${aba}'!${colL(col)}${i + 1}`, values: [[n]] }); }
  if (dados.length) await gf(`${base}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: dados }) });
  mesesPub.clear(); edMes.clear(); APP.poeMes(d.getMonth(), aplica(v, dados.map(x => { const r = x.range.match(/!([A-Z]+)(\d+)$/); return { cel: [+r[2] - 1, [...r[1]].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1, x.values[0][0]] }; })));
  return falta.map(p => p.f);
}
async function salvarEscala(r, o){
  await salvar('lesc', r, o);
  if (fold(o.sit) !== 'publicada'){ toast('Rascunho salvo. Os servos ainda não veem.'); return; }
  try { const f = await levarParaEscala(o.data, LV.lerEquipe(o.equipe)); toast(f.length ? `Publicada. Sem linha na escala do mês: ${f.join(', ')}.` : 'Escala de louvor publicada.'); }
  catch (e) { toast('Publicada para os servos, mas não atualizei a escala do mês: ' + e.message); }
}
function textoEscala(e){
  const eq = lvEquipe(e), rep = lvRep(e);
  return [`*LOUVOR · ${DIAS[e.d.getDay()].toUpperCase()} ${fmtD(e.d).slice(0,5)}*${e.hora ? ' às ' + e.hora : ''}`, e.culto, '', '*Equipe*', ...eq.map(p => `${p.f}: ${p.n}`), rep.length ? '\n*Repertório*' : '', ...rep.map((m, i) => { const x = musicaDe(m.n), l = LV.http(x?.lvideo); return `${i+1}. ${m.n}${m.tom ? ` (${m.tom})` : ''}${l ? '\n' + l : ''}`; }), e.edata ? `\n*Ensaio:* ${fmtD(toDate(e.edata)).slice(0,5)}${e.ehora ? ' às ' + e.ehora : ''}${e.eloc ? ', ' + e.eloc : ''}` : '', e.obs ? `\n${e.obs}` : '', `\nConfirme sua presença: ${location.origin}/#louvor`].filter((x, i) => x !== '' || i === 2).join('\n');
}

const ABAS_LV = [['esc', 'Escalas'], ['rep', 'Repertório'], ['equ', 'Equipe'], ['avi', 'Avisos']];
async function telaLouvor(){
  if (st.ly == null){ st.ly = Math.max(hoje.getFullYear(), Math.min(ANO, hoje.getFullYear() + 1)); st.lm = st.ly === hoje.getFullYear() ? hoje.getMonth() : 0; st.lv = 'esc'; st.lvB = ''; }
  const bt = { esc: ['lesc', 'Nova escala'], rep: ['lmus', 'Nova música'], equ: ['lequ', 'Adicionar pessoa'], avi: ['lavi', 'Novo aviso'] }[st.lv];
  const topo = cab('Louvor', '', `<button class="btn pri" data-lv="${bt[0]}">${IC.mais}${bt[1]}</button>`) + avisoAbas() + `<div class="flt"><div class="seg" role="group" aria-label="Partes do louvor">${ABAS_LV.map(([k, t]) => `<button data-lvaba="${k}" aria-pressed="${st.lv === k}">${t}</button>`).join('')}</div>${st.lv === 'esc' ? `<div class="mnv"><button data-lvm="-1" aria-label="Mês anterior">‹</button><b>${MESES[st.lm]} ${st.ly}</b><button data-lvm="1" aria-label="Próximo mês">›</button></div>` : ''}</div>`;
  if (st.lv === 'rep') return telaRep(topo);
  if (st.lv === 'equ') return telaEqu(topo);
  if (st.lv === 'avi'){ const l = (db.abas.lavi || []).slice().reverse(); app().innerHTML = topo + `<section class="gcard">${l.length ? l.map(a => `<div class="li"><div class="tx"><b style="white-space:normal">${esc(a.aviso)}</b><small>${fmtD(toDate(a.data))}${a.ate ? ` · aparece até ${fmtD(toDate(a.ate))}` : ''}</small></div><button class="bl" data-ed="lavi:${esc(a._aba)}:${a._linha}">Editar</button></div>`).join('') : '<p class="vazio">Nenhum aviso. O que você escrever aqui aparece no Louvor de todos os servos.</p>'}</section>`; return; }
  const chave = `${st.ly}-${st.lm}`, md = await mesPub(st.ly, st.lm); if (st.v !== 'g-louvor' || chave !== `${st.ly}-${st.lm}` || st.lv !== 'esc') return;
  const es = escalasLouvor().filter(e => mesmoMes(e.d, st.ly, st.lm)), sem = (md?.cultos || []).filter(c => !es.some(e => +e.d === +c.data));
  const itens = [...es.map(e => ({ d: e.d, h: cartaoEscala(e, md) })), ...sem.map(c => ({ d: c.data, h: `<article class="gcard lvs"><span class="dl"><b>${pad(c.data.getDate())}</b>${DIAS[c.data.getDay()].slice(0,3)}</span><div class="tx"><b>${esc(c.tipo)}</b><small>${(() => { const n = md.areas.filter(ehLouvor).flatMap(a => nomesArea(a, c)); return n.length ? 'Na planilha: ' + esc(n.join(', ')) : 'Louvor ainda sem escala'; })()}</small></div><button class="btn" data-lvnovo="${fmtD(c.data)}">Montar</button></article>` }))].sort((a, b) => a.d - b.d);
  app().innerHTML = topo + (itens.map(i => i.h).join('') || '<div class="gcard vazio">Nenhum culto neste mês na planilha da escala. Use “Nova escala” para criar uma.</div>');
}
function cartaoEscala(e, md){
  const eq = lvEquipe(e), rep = lvRep(e), k = `${esc(e._aba)}:${e._linha}`, c = md?.cultos.find(c => +c.data === +e.d);
  const outras = n => c ? md.areas.filter(a => !ehLouvor(a) && nomesArea(a, c).some(x => fold(x) === fold(n))).map(a => a.nome) : [];
  const av = eq.flatMap(p => [foraEm(p.n, e.d) && `${p.n} avisou que não pode nesta data`, respDe(e.id, p.n) === 'Não posso' && `${p.n} respondeu que não pode${(m => m ? ` (${m})` : '')(respostasDe(e.id).find(r => fold(r.nome) === fold(p.n))?.motivo)}`]).filter(Boolean);
  const dup = eq.filter(p => outras(p.n).length).map(p => `${p.n} (${outras(p.n).join(', ')})`); 
  const conf = eq.filter(p => respDe(e.id, p.n) === 'Confirmado').length;
  return `<article class="gcard lve"><header><span class="dl on"><b>${pad(e.d.getDate())}</b>${DIAS[e.d.getDay()].slice(0,3)}</span><div class="tx"><b>${esc(e.culto || 'Culto')}</b><small>${[e.hora, e.edata && `ensaio ${fmtD(toDate(e.edata)).slice(0,5)}${e.ehora ? ' às ' + e.ehora : ''}`].filter(Boolean).map(esc).join(' · ')}</small></div>${e.pub ? `<span class="tag ${conf === eq.length && conf ? 'ok' : 'az'}">${conf} de ${eq.length} confirmados</span>` : '<span class="tag am">Rascunho</span>'}</header>
    ${av.length ? `<div class="aviso vm">${av.map(esc).join('<br>')}</div>` : ''}${dup.length ? `<details class="dmais"><summary>${dup.length > 1 ? `${dup.length} pessoas servem` : '1 pessoa serve'} em outra área neste culto</summary><p class="note">${dup.map(esc).join('<br>')}</p></details>` : ''}
    <div class="g2"><div><h3>Equipe</h3>${eq.map(p => { const r = respDe(e.id, p.n); return `<p><span>${esc(p.f)}</span><b>${esc(p.n)}</b>${e.pub ? (r === 'Confirmado' ? '<em class="up">✓ confirmado</em>' : r ? '<em class="dn">✕ não pode</em>' : '<em>aguardando</em>') : ''}</p>`; }).join('') || '<p class="vazio">Sem equipe.</p>'}</div>
    <div><h3>Repertório</h3>${rep.map((m, i) => `<p><button class="lk" data-lvpal="${k}" data-i="${i}">${i+1}. ${esc(m.n)}</button>${m.tom ? `<span class="tag">${esc(m.tom)}</span>` : ''}</p>`).join('') || '<p class="vazio">Sem músicas.</p>'}</div></div>${e.obs ? `<p class="note">${esc(e.obs)}</p>` : ''}
    <div class="row"><button class="btn" data-ed="lesc:${k}">Editar</button>${e.pub ? '' : `<button class="btn pri" data-lvpub="${k}">Publicar</button>`}<a class="bz" href="https://wa.me/?text=${encodeURIComponent(textoEscala(e))}" target="_blank" rel="noopener">${IC.zap}Enviar no grupo</a>${rep.length ? `<button class="btn" data-lvpal="${k}" data-i="0">Abrir cifras</button>` : ''}<button class="btn" data-lvcop="${k}">Duplicar</button></div></article>`;
}
function telaRep(topo){
  const l = db.abas.lmus || [], u = usoMusicas(), temas = [...new Set(l.flatMap(m => lista(m.tema)))].sort((a, b) => a.localeCompare(b, 'pt'));
  app().innerHTML = topo + `<div class="flt"><input type="search" id="lvB" placeholder="Buscar música, artista ou tema" value="${esc(st.lvB)}" aria-label="Buscar música"><select id="lvT" aria-label="Tema"><option value="">Todos os temas</option>${temas.map(t => `<option${t === st.lvT ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><select id="lvO" aria-label="Ordem"><option value="nome">Por nome</option><option value="tempo"${st.lvO === 'tempo' ? ' selected' : ''}>Há mais tempo sem tocar</option><option value="mais"${st.lvO === 'mais' ? ' selected' : ''}>Mais tocadas no ano</option></select><button class="btn" data-lv="imp">Colar lista</button></div>
  <section class="gcard tabela"><div class="scroll"><table class="tb"><thead><tr><th>Música</th><th>Tom</th><th class="hm">BPM</th><th class="hm">Temas</th><th class="hm">Última vez</th><th class="num hm">Em ${st.ly}</th><th></th></tr></thead><tbody id="lvL"></tbody></table></div></section>`;
  const pinta = () => { const q = fold(st.lvB), x = m => u.get(fold(m.nome)) || { ano: 0, ult: null };
    const f = l.filter(m => (!q || fold([m.nome, m.artista, m.tema].join(' ')).includes(q)) && (!st.lvT || lista(m.tema).includes(st.lvT))).sort((a, b) => st.lvO === 'tempo' ? (x(a).ult || 0) - (x(b).ult || 0) : st.lvO === 'mais' ? x(b).ano - x(a).ano : String(a.nome).localeCompare(String(b.nome), 'pt'));
    $('lvL').innerHTML = f.map(m => `<tr data-ed="lmus:${esc(m._aba)}:${m._linha}"><td class="nm">${esc(m.nome)}${m.artista ? `<small class="note" style="display:block;font-weight:500">${esc(m.artista)}</small>` : ''}${fold(m.sit) && fold(m.sit) !== 'ativa' ? ` <span class="tag am">${esc(m.sit)}</span>` : ''}</td><td>${esc(m.tom) || '—'}</td><td class="hm">${esc(m.bpm) || '—'}</td><td class="hm"><div class="tags">${lista(m.tema).map(t => `<span class="tag az">${esc(t)}</span>`).join('')}</div></td><td class="hm">${x(m).ult ? fmtD(x(m).ult) : 'nunca'}</td><td class="num hm">${x(m).ano}</td><td style="text-align:right"><button class="bl" data-lvver="${esc(m.nome)}">${m.cifra ? 'Cifra' : 'Abrir'}</button></td></tr>`).join('') || `<tr><td colspan="7" class="vazio" style="text-align:center;padding:30px">${l.length ? 'Nenhuma música encontrada.' : 'Repertório vazio. Use “Colar lista” para trazer várias de uma vez.'}</td></tr>`; };
  pinta(); $('lvB').oninput = e => { st.lvB = e.target.value; pinta(); }; $('lvT').onchange = e => { st.lvT = e.target.value; pinta(); }; $('lvO').onchange = e => { st.lvO = e.target.value; pinta(); };
}
function telaEqu(topo){
  const l = (db.abas.lequ || []).slice().sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt')), a = new Date(hoje), b = new Date(hoje); a.setDate(a.getDate() - 60); b.setDate(b.getDate() + 60);
  const ind = (db.abas.lind || []).filter(x => (toDate(x.ate) || toDate(x.de)) >= hoje).sort((x, y) => toDate(x.de) - toDate(y.de)), mx = Math.max(1, ...l.map(p => vezesPessoa(p.nome, a, b)));
  app().innerHTML = topo + `<div class="g2 g21"><section class="gcard"><h2>Equipe<span class="n so-pc">escalas em 120 dias (60 antes e 60 depois de hoje)</span></h2>${l.length ? l.map(p => { const n = vezesPessoa(p.nome, a, b); return `<div class="li"><span class="av2">${esc(iniciais(p.nome))}</span><div class="tx"><b>${esc(p.nome)}</b><small>${esc(p.func) || 'Sem função'}</small></div><div class="barra" style="--w:${n / mx * 100}%;--c:var(--pri);width:110px"><span></span><b>${n}</b><i></i></div><button class="bl" data-ed="lequ:${esc(p._aba)}:${p._linha}">Editar</button></div>`; }).join('') : '<p class="vazio">Ninguém cadastrado ainda.</p><button class="btn" data-lv="traz">Trazer quem já está na escala do ano</button>'}</section>
    <section class="gcard"><h2>Não podem servir</h2>${ind.length ? ind.map(x => `<div class="li"><div class="tx"><b>${esc(x.nome)}</b><small>${fmtD(toDate(x.de)).slice(0,5)}${x.ate && +toDate(x.ate) !== +toDate(x.de) ? ' a ' + fmtD(toDate(x.ate)).slice(0,5) : ''}${x.motivo ? ' · ' + esc(x.motivo) : ''}</small></div><button class="bl" data-ed="lind:${esc(x._aba)}:${x._linha}">Editar</button></div>`).join('') : '<p class="vazio">Nenhuma data avisada.</p>'}<button class="btn" data-lv="lind" style="margin-top:8px">Marcar data</button></section></div>`;
}

/* formulários */
function formMusica(r){
  formulario({ titulo: r ? 'Editar música' : 'Nova música', valores: r || { sit: 'Ativa' }, campos: [ { k: 'nome', l: 'Nome', req: 1 }, { k: 'artista', l: 'Artista ou ministério', meia: 1 }, { k: 'tema', l: 'Temas (separados por vírgula)', meia: 1 },
      { k: 'tom', l: 'Tom da cifra', list: LV.TONS.flatMap(t => [t, t + 'm']), meia: 1 }, { k: 'bpm', l: 'BPM', t: 'num', meia: 1 }, { k: 'cifra', l: 'Cifra e letra (acordes na linha de cima)', t: 'area' },
      { k: 'lcifra', l: 'Link da cifra', t: 'url', meia: 1 }, { k: 'lvideo', l: 'Link do vídeo', t: 'url', meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Ativa', 'Ensaiando', 'Arquivada'], meia: 1 }, { k: 'obs', l: 'Observações', meia: 1 } ],
    onSalvar: async o => { o.nome = LV.limpo(o.nome); const j = musicaDe(o.nome); if (j && j._linha !== r?._linha) throw new Error('já existe uma música com esse nome.');
      const velho = r && String(r.nome); await salvar('lmus', r, o);
      if (velho && fold(velho) !== fold(o.nome)) for (const e of escalasLouvor()) if (lvRep(e).some(m => fold(m.n) === fold(velho))) await salvar('lesc', e.r, { rep: LV.gravaRep(lvRep(e).map(m => fold(m.n) === fold(velho) ? { ...m, n: o.nome } : m)) });
      toast('Música salva.'); }, onApagar: r && apagarReg(r) });
  const t = $('gf_cifra'); t.style.cssText = 'font:14px/1.45 ui-monospace,Menlo,Consolas,monospace;min-height:220px;white-space:pre;overflow:auto';
}
function formEquipe(r){ APP.pessoas().then(ps => formulario({ titulo: r ? 'Editar pessoa' : 'Adicionar à equipe de louvor', nota: 'Use o mesmo nome da aba Pessoas da escala. É assim que o servo vê a própria escala.', valores: r || {}, campos: [ { k: 'nome', l: 'Nome', req: 1, list: ps }, { k: 'func', l: 'Funções', t: 'checks', o: funcoesLv() }, { k: 'obs', l: 'Observações' } ],
  onSalvar: async o => { o.nome = LV.limpo(o.nome); if (!r && (db.abas.lequ || []).some(x => fold(x.nome) === fold(o.nome))) throw new Error('essa pessoa já está na equipe.'); await salvar('lequ', r, o); toast('Equipe atualizada.'); }, onApagar: r && apagarReg(r) })); }
const formInd = r => formulario({ titulo: 'Data em que não pode servir', valores: r || {}, campos: [ { k: 'nome', l: 'Nome', req: 1, list: (db.abas.lequ || []).map(x => String(x.nome)) }, { k: 'de', l: 'De', t: 'date', req: 1, meia: 1 }, { k: 'ate', l: 'Até', t: 'date', meia: 1 }, { k: 'motivo', l: 'Motivo' } ], onSalvar: async o => { o.ate ||= o.de; await salvar('lind', r, o); toast('Data salva.'); }, onApagar: r && apagarReg(r) });
const formAvisoLv = r => formulario({ titulo: r ? 'Editar aviso' : 'Novo aviso', valores: r || { data: fmtD(hoje) }, campos: [ { k: 'aviso', l: 'Aviso', t: 'area', req: 1 }, { k: 'data', l: 'Data', t: 'date', meia: 1 }, { k: 'ate', l: 'Mostrar até (vazio = sempre)', t: 'date', meia: 1 } ], onSalvar: async o => { await salvar('lavi', r, o); toast('Aviso salvo.'); }, onApagar: r && apagarReg(r) });
const formColar = () => formulario({ titulo: 'Colar lista de músicas', nota: 'Uma por linha, no formato <b>Nome | Artista | Tom</b>. Artista e tom são opcionais. As que já existem são ignoradas.', campos: [ { k: 'txt', l: 'Músicas', t: 'area', req: 1 } ], onSalvar: async o => { const ja = new Set((db.abas.lmus || []).map(m => fold(m.nome))), n = [];
  for (const l of o.txt.split('\n')){ const [nome, artista = '', tom = ''] = l.split('|').map(LV.limpo); if (!nome || ja.has(fold(nome))) continue; ja.add(fold(nome)); n.push({ nome, artista, tom, sit: 'Ativa' }); }
  if (!n.length) throw new Error('nenhuma música nova na lista.'); await incluirMuitos('lmus', n); await carregar(true); toast(`${n.length} músicas adicionadas.`); } });

async function formEscala(r, pre = {}){
  const e = r || pre, ps = await APP.pessoas(), nomes = [...new Set([...(db.abas.lequ || []).map(x => String(x.nome)), ...ps])];
  let eq = LV.lerEquipe(e.equipe), rep = LV.lerRep(e.rep), md = null, c = null;
  const acha = async data => { const d = toDate(data); md = d ? await mesPub(d.getFullYear(), d.getMonth()) : null; c = md?.cultos.find(x => +x.data === +d) || null; };
  await acha(e.data);
  const daPlanilha = () => c ? md.areas.filter(ehLouvor).flatMap(a => a.roles.map(([k, lab]) => ({ f: lab || 'Equipe', n: c.slots[a.id + '.' + k] || '' }))) : [];
  if (!r && !eq.length) eq = daPlanilha(); if (!eq.length) eq = ['Ministro(a)', 'Back', 'Violão', 'Teclado', 'Baixo', 'Bateria'].map(f => ({ f, n: '' })); if (!rep.length) rep = [{ n: '', tom: '' }];
  const cp = (k, l, t = 'text', v = e[k]) => `<label>${l}<input name="${k}" type="${t}" value="${esc(t === 'date' ? isoD(toDate(v)) : v ?? '')}"></label>`;
  $('gFrm').innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">${r ? 'Editar escala de louvor' : 'Nova escala de louvor'}</h2>
    <div class="g">${cp('data', 'Data *', 'date')}${cp('hora', 'Horário', 'time')}</div>${cp('culto', 'Culto', 'text', e.culto || c?.tipo)}
    <fieldset><legend>Equipe</legend><div id="leE" class="lel"></div><div class="row"><button type="button" class="bl" data-mE>${IC.mais}Função</button><button type="button" class="bl" data-sE>Sugerir equipe</button></div></fieldset>
    <fieldset><legend>Repertório</legend><div id="leR" class="lel"></div><div class="row"><button type="button" class="bl" data-mR>${IC.mais}Música</button><button type="button" class="bl" data-sR>Sugerir músicas</button></div></fieldset>
    <div class="g">${cp('edata', 'Data do ensaio', 'date')}${cp('ehora', 'Horário do ensaio', 'time')}</div>${cp('eloc', 'Local do ensaio')}<label>Observações<textarea name="obs">${esc(e.obs || '')}</textarea></label>
    <datalist id="leN">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="leF">${funcoesLv().map(n => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="leM">${(db.abas.lmus || []).filter(m => fold(m.sit) !== 'arquivada').map(m => `<option value="${esc(m.nome)}">${esc(m.artista || '')}</option>`).join('')}</datalist><datalist id="leT">${LV.TONS.map(t => `<option value="${t}">`).join('')}</datalist>
    <div class="bt">${r ? '<button type="button" class="bl esq" data-apagar>Apagar</button>' : ''}<button type="button" class="bl" data-rasc>Salvar rascunho</button><button type="submit" class="btn pri" data-ok>Publicar</button></div>`;
  const F = $('gFrm'), dia = () => toDate(F.querySelector('[name=data]').value);
  const alerta = p => { const d = dia(); if (!p.n || !d) return ''; const a = [];
    if (foraEm(p.n, d)) a.push('não pode nesta data'); if (c) for (const x of md.areas) if (!ehLouvor(x) && nomesArea(x, c).some(n => fold(n) === fold(p.n))) a.push('já está em ' + x.nome);
    if (eq.filter(x => fold(x.n) === fold(p.n)).length > 1) a.push('repetido na equipe'); return a.join(' · '); };
  const pinta = () => {
    $('leE').innerHTML = eq.map((p, i) => `<div class="le" data-i="${i}"><input value="${esc(p.f)}" data-c="f" list="leF" aria-label="Função" placeholder="Função"><input value="${esc(p.n)}" data-c="n" list="leN" aria-label="Nome" placeholder="Nome"><button type="button" data-tE aria-label="Remover">×</button><small>${esc(alerta(p))}</small></div>`).join('');
    $('leR').innerHTML = rep.map((m, i) => `<div class="le m" data-i="${i}"><input value="${esc(m.n)}" data-c="n" list="leM" aria-label="Música" placeholder="Música"><input value="${esc(m.tom)}" data-c="tom" list="leT" aria-label="Tom" placeholder="Tom"><button type="button" data-uR aria-label="Subir" ${i ? '' : 'disabled'}>↑</button><button type="button" data-tR aria-label="Remover">×</button><small>${m.n && !musicaDe(m.n) ? 'ainda não está no repertório' : ''}</small></div>`).join(''); };
  pinta();
  F.onchange = async ev => { const t = ev.target, li = t.closest('.le');
    if (t.name === 'data'){ await acha(t.value); const cu = F.querySelector('[name=culto]'); if (!cu.value && c) cu.value = c.tipo; if (!eq.some(p => p.n)){ const x = daPlanilha(); if (x.length) eq = x; } return pinta(); }
    if (!li) return; const l = li.classList.contains('m') ? rep : eq, o = l[+li.dataset.i]; o[t.dataset.c] = t.value.trim(); if (l === rep && t.dataset.c === 'n' && !o.tom) o.tom = String(musicaDe(o.n)?.tom || ''); pinta(); };
  const salva = async (sit, b) => { const d = dia(); if (!d){ toast('Preencha a data.'); return; } if (sit === 'Publicada' && !eq.some(p => p.n)){ toast('Coloque pelo menos uma pessoa na equipe.'); return; }
    const o = { id: e.id || novoId(), sit, equipe: LV.gravaEquipe(eq), rep: LV.gravaRep(rep) }; for (const k of ['hora', 'culto', 'eloc', 'obs', 'ehora']) o[k] = F.querySelector(`[name=${k}]`).value.trim(); o.data = fmtD(d); o.edata = fmtD(toDate(F.querySelector('[name=edata]').value));
    if (!r) delete o._; if (escalasLouvor().some(x => +x.d === +d && x.id !== o.id && (x.hora || '') === o.hora)){ toast('Já existe uma escala nesse dia e horário.'); return; }
    b.disabled = true; const tx = b.textContent; b.textContent = 'Salvando…';
    try { await salvarEscala(r, o); $('gDlg').close(); st.ly = d.getFullYear(); st.lm = d.getMonth(); render(); } catch (er) { toast('Não salvou: ' + er.message); b.disabled = false; b.textContent = tx; } };
  dlgSalvar = () => salva('Publicada', F.querySelector('[data-ok]'));
  F.onclick = async ev => { const g = s => ev.target.closest(s), i = +g('.le')?.dataset.i;
    if (g('[data-fechar]')) return $('gDlg').close(); if (g('[data-rasc]')) return salva('Rascunho', g('[data-rasc]'));
    if (g('[data-mE]')) eq.push({ f: '', n: '' }); else if (g('[data-tE]')) eq.splice(i, 1); else if (g('[data-mR]')) rep.push({ n: '', tom: '' }); else if (g('[data-tR]')) rep.splice(i, 1); else if (g('[data-uR]')) [rep[i-1], rep[i]] = [rep[i], rep[i-1]];
    else if (g('[data-sE]')){ const d = dia(); if (!d){ toast('Escolha a data primeiro.'); return; } const a = new Date(d), b = new Date(d); a.setDate(a.getDate() - 45); b.setDate(b.getDate() + 45); let n = 0;
      for (const p of eq) if (!p.n){ const x = (db.abas.lequ || []).filter(q => lista(q.func).some(f => fold(f) === fold(p.f)) && !eq.some(z => fold(z.n) === fold(q.nome)) && !alerta({ n: q.nome })).sort((s, t) => vezesPessoa(s.nome, a, b) - vezesPessoa(t.nome, a, b))[0]; if (x){ p.n = String(x.nome); n++; } }
      toast(n ? `${n} sugeridos, começando por quem serviu menos.` : 'Ninguém livre com essas funções na Equipe.'); }
    else if (g('[data-sR]')){ const u = usoMusicas(), lim = new Date(hoje); lim.setDate(lim.getDate() - 30); rep = rep.filter(m => m.n); const x = (db.abas.lmus || []).filter(m => (!fold(m.sit) || fold(m.sit) === 'ativa') && !rep.some(z => fold(z.n) === fold(m.nome)) && !(u.get(fold(m.nome))?.ult > lim)).sort((s, t) => (u.get(fold(s.nome))?.ult || 0) - (u.get(fold(t.nome))?.ult || 0)).slice(0, Math.max(1, 4 - rep.length)); rep.push(...x.map(m => ({ n: String(m.nome), tom: String(m.tom || '') }))); toast(x.length ? 'Músicas que não tocam há mais de 30 dias.' : 'Nenhuma música parada há mais de 30 dias.'); if (!rep.length) rep = [{ n: '', tom: '' }]; }
    else if (g('[data-apagar]')){ const b = g('[data-apagar]'); if (b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Toque de novo para apagar'; return; } b.disabled = true; try { if (fold(r.sit) === 'publicada') await levarParaEscala(r.data, []).catch(() => {}); await api.apagar(r._sid, r._linha, r._raw); await carregar(true); $('gDlg').close(); render(); toast('Escala apagada.'); } catch (er) { toast('Não apagou: ' + er.message); b.disabled = false; } return; }
    else return; pinta(); };
  $('gDlg').showModal();
}
function cliqueLouvor(t){
  const g = k => t.closest(`[data-${k}]`); let b;
  if (b = g('lvaba')){ st.lv = b.dataset.lvaba; render(); return true; }
  if (b = g('lvm')){ const d = new Date(st.ly, st.lm + +b.dataset.lvm, 1); st.ly = d.getFullYear(); st.lm = d.getMonth(); render(); return true; }
  if (b = g('lvver')){ const m = musicaDe(b.dataset.lvver); LV.abrirPalco([{ n: String(m.nome), tom: '' }], 0, cifraLv, infoLv()); return true; }
  if (b = g('lvpal')){ const r = acharA(b.dataset.lvpal); LV.abrirPalco(lvRep(r), +b.dataset.i, cifraLv, infoLv()); return true; }
  if (b = g('lvnovo')){ formEscala(null, { data: b.dataset.lvnovo }); return true; }
  if (b = g('lvcop')){ const r = acharA(b.dataset.lvcop); formEscala(null, { equipe: r.equipe, rep: r.rep, hora: r.hora, culto: '', data: '' }); return true; }
  if (b = g('lvpub')){ const r = acharA(b.dataset.lvpub); b.disabled = true; salvarEscala(r, { ...Object.fromEntries(TABS.lesc.cols.map(([k]) => [k, r[k]])), sit: 'Publicada' }).then(render).catch(e => { toast('Não publicou: ' + e.message); b.disabled = false; }); return true; }
  if (b = g('lv')){ const k = b.dataset.lv; if (k === 'traz'){ b.disabled = true; trazerEquipe().catch(e => { toast('Não trouxe: ' + e.message); b.disabled = false; }); } else ({ lesc: () => formEscala(null), lmus: () => formMusica(), lequ: () => formEquipe(), lavi: () => formAvisoLv(), lind: () => formInd(), imp: formColar })[k](); return true; }
  return false;
}
async function trazerEquipe(){
  const p = new Map(); for (let m = 0; m < 12; m++){ const md = await mesPub(ANO, m); if (md) for (const a of md.areas.filter(ehLouvor)) for (const [k, lab] of a.roles) for (const c of md.cultos){ const n = c.slots[a.id + '.' + k]; if (!n) continue; const x = p.get(fold(n)) || { nome: n, f: new Set() }; x.f.add(lab || 'Equipe'); p.set(fold(n), x); } }
  if (!p.size){ toast('Ninguém escalado em Louvor na planilha ainda.'); render(); return; }
  await incluirMuitos('lequ', [...p.values()].map(x => ({ nome: x.nome, func: [...x.f].join(', ') }))); await carregar(true); toast(`${p.size} pessoas adicionadas.`); render();
}

/* CONFIGURAR */
function telaConfig(){
const v = k => esc(C[k] || '');
  const origem = location.origin;
  const campoC = (k, l, ph = '') => `<label>${l}<input name="${k}" value="${v(k)}" placeholder="${esc(ph)}"></label>`;
  const DN = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'], dc = C.DIAS_DE_CULTO || [0, 3];
  const chk = (n, val, on, rot) => `<label style="display:flex;align-items:center;gap:10px;font-weight:600"><input type="checkbox" name="${n}" value="${val}" ${on ? 'checked' : ''} style="width:20px;height:20px;min-height:0;flex:none">${rot}</label>`;
  app().innerHTML = cab('Configurar', `Versão do app: ${VERSAO}`) + `
  ${DEMO ? '<div class="aviso">Você está no modo demonstração, com dados fictícios. Para usar os dados reais, abra o endereço sem <code>?demo</code>.</div>' : ''}
  <form class="gcard frm" id="cfgF" style="padding:20px">
    <p class="note">Preencha, toque em <b>Baixar config.js</b> e envie o arquivo para o GitHub desta igreja. Nada muda no site até o arquivo novo ser enviado.</p>
    <h2>A igreja</h2>
    ${campoC('NOME', 'Nome da igreja', 'Ex.: Igreja da Paz')}
    ${campoC('ANO', 'Ano da escala', '2027')}
    <div><b>Dias de culto</b><div class="row" style="margin-top:8px;gap:14px">${DN.map((d, i) => chk('DIA', i, dc.includes(i), d)).join('')}</div></div>
    ${campoC('LOGO', 'Logo da igreja (nome do arquivo enviado junto, opcional)', '/logo.png')}
    <label>Cor de apoio (cultos de meio de semana)<input type="color" name="COR_MENU" value="${v('COR_MENU') || '#1d2b53'}"></label>
    <label>Cor principal<input type="color" name="COR_DESTAQUE" value="${v('COR_DESTAQUE') || '#2b5cf0'}"></label>
    <h2>Ligações</h2>
    ${campoC('PLANILHA_ESCALA', 'Link da planilha da escala', 'https://docs.google.com/spreadsheets/d/…')}
    ${campoC('PIN_URL', 'Endereço do Apps Script (PIN dos servos)', 'https://script.google.com/macros/s/…/exec')}
    ${campoC('PLANILHA_GESTAO', 'Link da planilha privada da gestão', 'https://docs.google.com/spreadsheets/d/…')}
    ${campoC('CLIENT_ID', 'ID do cliente Google (login do admin)', '123456-abc.apps.googleusercontent.com')}
    ${campoC('AGENDA_ID', 'ID do Google Agenda da igreja', 'Vazio = agenda principal de quem entrou')}
    <h2>O que esta igreja usa</h2>
    <div style="display:grid;gap:10px">${RECURSOS.map(x => chk('REC', x.id, ligado(x.id), `<span>${esc(x.nome)}<small class="note"> · desde ${esc(x.desde)}</small></span>`)).join('')}</div>
    <h2>PIN do Financeiro</h2>
    <label>${C.FIN_PIN_HASH ? 'Novo PIN (vazio = manter o atual)' : 'PIN (vazio = sem PIN)'}<input name="PIN_FIN" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12"></label>
    <div class="bt"><button class="btn pri" type="submit">Baixar config.js</button></div>
  </form>
  <section class="gcard"><h2>Como ligar o login Google</h2>
    <div class="passo"><b>1. Crie o projeto no Google Cloud</b><ol><li>Abra <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">console.cloud.google.com</a> com a sua conta e crie um projeto (ex.: “Gestão da igreja”).</li><li>Em <b>APIs e serviços › Biblioteca</b>, ative a <b>Google Sheets API</b> e a <b>Google Calendar API</b>.</li></ol></div>
    <div class="passo"><b>2. Tela de consentimento</b><ol><li>Em <b>APIs e serviços › Tela de consentimento OAuth</b> (Google Auth Platform), escolha <b>Externo</b> e preencha nome e e-mail.</li><li>Em <b>Público-alvo › Usuários de teste</b>, adicione o e-mail de cada administrador. Só esses e-mails conseguem entrar.</li></ol></div>
    <div class="passo"><b>3. ID do cliente</b><ol><li>Em <b>Clientes › Criar cliente</b>, tipo <b>Aplicativo da Web</b>.</li><li>Em <b>Origens JavaScript autorizadas</b>, coloque <code>${esc(origem)}</code> (e o domínio próprio, se tiver).</li><li>Copie o <b>ID do cliente</b> e cole no campo acima.</li></ol></div>
    <div class="passo"><b>4. Quem pode ver os dados</b><ol><li>Compartilhe a planilha da gestão só com os administradores, como Editor. Nunca use “Qualquer pessoa com o link”.</li><li>Na primeira entrada, o Google mostra “O Google não verificou este app”. Clique em <b>Avançado › Acessar</b>. É esperado num app de uso interno.</li></ol></div>
    <div class="passo"><b>5. Agenda (opcional)</b><ol><li>No Google Agenda, em <b>Configurações › (sua agenda) › Integrar agenda</b>, copie o <b>ID da agenda</b> e cole acima. Compartilhe essa agenda com os outros administradores.</li></ol></div>
    <div class="passo"><b>6. Cartão pelo celular (opcional)</b><ol><li>Crie um Formulário Google com as perguntas do cartão: Nome, Celular - WhatsApp, Pertence a alguma igreja?, Qual igreja?, Como conheceu a nossa igreja?, Áreas de maior necessidade.</li><li>Em <b>Respostas › Vincular ao Planilhas</b>, escolha a planilha da gestão. A aba “Respostas ao formulário” entra sozinha em Amigos do coração.</li></ol></div>
  </section>`;
$('cfgF').onsubmit = async e => { e.preventDefault(); const fd = new FormData(e.target), o = { ...C };
    const soId = s => s.match(/\/d\/([\w-]{20,})/)?.[1] || s;
    for (const k of ['NOME','LOGO','COR_MENU','COR_DESTAQUE','PIN_URL','CLIENT_ID','AGENDA_ID']) o[k] = String(fd.get(k) || '').trim();
    for (const k of ['PLANILHA_ESCALA','PLANILHA_GESTAO']) o[k] = soId(String(fd.get(k) || '').trim());
    o.ANO = +fd.get('ANO') || new Date().getFullYear();
    o.DIAS_DE_CULTO = fd.getAll('DIA').map(Number);
    o.RECURSOS = { ...C.RECURSOS }; const on = fd.getAll('REC'); for (const x of RECURSOS) o.RECURSOS[x.id] = on.includes(x.id);
    const pin = String(fd.get('PIN_FIN') || '').trim();
    if (pin){ o.FIN_PIN_SAL = crypto.randomUUID(); o.FIN_PIN_HASH = await hashPin(pin, o.FIN_PIN_SAL); }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`/* Configuração desta igreja. É o único arquivo diferente entre as igrejas.\n   Ao atualizar o app, NÃO substitua este arquivo. */\nwindow.IGREJA = ${JSON.stringify(o, null, 2)};\n`], { type: 'text/javascript' }));
    a.download = 'config.js'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Arquivo baixado. Agora envie para o GitHub desta igreja.'); };
}

/* ---------- render e rotas ---------- */
const TELAS = { 'g-painel': telaPainel, 'g-lideres': telaLideres, 'g-membros': telaMembros, 'g-aniver': telaAniver, 'g-amigos': telaAmigos, 'g-oracao': telaOracao, 'g-fin': telaFin, 'g-agenda': telaAgenda, 'g-config': telaConfig, 'g-freq': telaFreq, 'g-trilha': telaTrilha, 'g-cuidado': telaCuidado, 'g-acesso': telaAcesso, 'g-louvor': telaLouvor, 'g-escala': telaEscala, 'g-dados': telaDados };
/* ---------- EDITAR TUDO PELO APP ----------
   A planilha da escala continua sendo onde os dados ficam, mas ninguém precisa abri-la.
   Toda gravação relê a aba antes e confere se o que está lá é o que estava na tela, para não passar por cima de outra pessoa. */
const URL_ESC = `https://sheets.googleapis.com/v4/spreadsheets/${APP.PLANILHA_ID}`;
const txc = v => String(v ?? '').trim().replace(/\s+/g, ' ');
/* operações: {cel:[l,c,v]} {ins:'ROWS'|'COLUMNS',i,herda} {del:'ROWS'|'COLUMNS',i} {junta:[l0,l1]} */
function aplica(rows, ops){
  const r = rows.map(x => x.slice());
  for (const o of ops){
    if (o.cel){ const [l, c, v] = o.cel; while (r.length <= l) r.push([]); while (r[l].length <= c) r[l].push(''); r[l][c] = v; }
    else if (o.ins === 'ROWS'){ while (r.length < o.i) r.push([]); r.splice(o.i, 0, []); }
    else if (o.ins) for (const x of r){ if (x.length > o.i) x.splice(o.i, 0, ''); }
    else if (o.del === 'ROWS') r.splice(o.i, 1);
    else if (o.del) for (const x of r) if (x.length > o.i) x.splice(o.i, 1);
  }
  return r;
}
const demoEsc = {};
const PL = {
  ids: null,
  async id(aba){ if (!this.ids) this.ids = Object.fromEntries((await gf(`${URL_ESC}?fields=sheets.properties(sheetId,title)`)).sheets.map(s => [s.properties.title, s.properties.sheetId])); return this.ids[aba]; },
  async lerVarias(abas){
    if (LIDER && !DEMO){ const o = {}; for (const a of abas) o[a] = await lerAba(a); return o; } /* só leitura, da lista pública de nomes */
    if (DEMO){ const o = {}; for (const a of abas) o[a] = (demoEsc[a] ||= (await lerAba(a)).map(r => r.slice())).map(r => r.slice()); return o; }
    const j = await gf(`${URL_ESC}/values:batchGet?${abas.map(a => 'ranges=' + rng(a, 'A1:AZ1000')).join('&')}&valueRenderOption=FORMATTED_VALUE`);
    return Object.fromEntries(abas.map((a, i) => [a, j.valueRanges[i].values || []]));
  },
  async ler(aba){ return (await this.lerVarias([aba]))[aba]; },
  /* tudo num pedido só: ou grava tudo, ou não grava nada */
  async grava(lote){
    const l = lote.filter(x => x.ops.length); if (!l.length) return;
    if (DEMO){ for (const { aba, ops } of l) demoEsc[aba] = aplica(demoEsc[aba] || [], ops); return; }
    const requests = [];
    for (const { aba, ops } of l){
      const sheetId = await this.id(aba); if (sheetId == null) throw new Error(`não encontrei a aba ${aba}`);
      for (const o of ops){
        if (o.cel) requests.push({ updateCells: { start: { sheetId, rowIndex: o.cel[0], columnIndex: o.cel[1] }, rows: [{ values: [String(o.cel[2]) === '' ? {} : { userEnteredValue: { stringValue: String(o.cel[2]) } }] }], fields: 'userEnteredValue' } });
        else if (o.ins) requests.push({ insertDimension: { range: { sheetId, dimension: o.ins, startIndex: o.i, endIndex: o.i + 1 }, inheritFromBefore: !!o.herda } });
        else if (o.del) requests.push({ deleteDimension: { range: { sheetId, dimension: o.del, startIndex: o.i, endIndex: o.i + 1 } } });
        else if (o.junta){ const range = { sheetId, startRowIndex: o.junta[0], endRowIndex: o.junta[1] + 1, startColumnIndex: 0, endColumnIndex: 1 }; requests.push({ unmergeCells: { range } }, { mergeCells: { range, mergeType: 'MERGE_ALL' } }); }
      }
    }
    await gf(`${URL_ESC}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests }) });
  }
};
/* uma gravação por vez, na ordem em que foram pedidas */
let filaP = Promise.resolve();
const naFila = fn => { const p = filaP.then(fn); filaP = p.catch(() => {}); return p; };
const erroEsc = e => e.status === 403 ? `a conta ${quem || 'Google'} não pode editar a planilha da escala. Peça para o dono compartilhar com ela como Editor` : e.message;

/* lê a aba do mês guardando a posição de cada linha e coluna */
const RE_DIA = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/;
function lerGrade(rows){
  let ld = rows.slice(0, 6).findIndex(r => r.some(v => RE_DIA.test(txc(v)))); if (ld < 0) ld = rows.slice(0, 6).findIndex(r => fold(r[1]) === 'data'); if (ld < 0) ld = 1;
  const cols = [], linhas = [], conta = {};
  (rows[ld] || []).forEach((v, j) => { const m = txc(v).match(RE_DIA); if (!m) return; const data = new Date(+(m[3] || ANO), +m[2] - 1, +m[1]); cols.push({ j, data, k: isoD(data), tipo: txc((rows[ld + 1] || [])[j]) }); });
  let ult = '';
  for (let i = ld + 2; i < rows.length; i++){ const a = txc(rows[i][0]), lab = txc(rows[i][1]); if (!a && !lab) continue; const area = a || ult; if (!area) continue; ult = area;
    const b = fold(area) + '|' + fold(lab), n = conta[b] = (conta[b] || 0) + 1; linhas.push({ i, area, lab, id: b + '|' + n }); }
  return { ld, cols, linhas, v: (l, c) => txc((rows[l.i] || [])[c.j]) };
}
const rotulo = l => l.lab && fold(l.lab) !== fold(l.area) ? `${l.area} · ${l.lab}` : l.area;
const edMes = new Map();
async function abreMes(m, force){ if (force || !edMes.has(m)) poeMes(m, await PL.ler(MESES[m])); return lerGrade(edMes.get(m)); }
function poeMes(m, rows){ edMes.set(m, rows); mesesPub.delete(`${ANO}-${m}`); APP.poeMes(m, rows); }
/* faz(rows) devolve as operações. Vale para um mês ou vários */
const mudaMeses = (ms, faz) => naFila(async () => {
  const lidas = await PL.lerVarias(ms.map(m => MESES[m])), lote = ms.map(m => ({ m, aba: MESES[m], ops: faz(lidas[MESES[m]], m) }));
  await PL.grava(lote); for (const x of lote) poeMes(x.m, aplica(lidas[x.aba], x.ops)); });
/* mudancas: [{ k: data, id: linha ('tipo' = nome do culto), antes, v }] */
const gravaCelulas = (m, mudancas) => mudaMeses([m], rows => { const g = lerGrade(rows);
  return mudancas.map(x => { const c = g.cols.find(q => q.k === x.k), l = x.id === 'tipo' ? { i: g.ld + 1 } : g.linhas.find(q => q.id === x.id);
    if (!c || !l || g.v(l, c) !== x.antes){ poeMes(m, rows); throw new Error('outra pessoa mudou esta escala agora há pouco. Já atualizei a tela, confira e tente de novo'); }
    return { cel: [l.i, c.j, x.v] }; }); });

function opsCultos(rows, novos){ /* novos: [{ data, tipo }] */
  const g = lerGrade(rows), ops = [], cs = g.cols.slice();
  for (const n of novos.slice().sort((a, b) => b.data - a.data)){ if (cs.some(c => +c.data === +n.data)) continue;
    const dep = cs.filter(c => c.data > n.data).map(c => c.j), j = dep.length ? Math.min(...dep) : Math.max(1, ...cs.map(c => c.j)) + 1;
    ops.push({ ins: 'COLUMNS', i: j, herda: j > 2 }); if (g.ld > 0) ops.push({ cel: [g.ld - 1, j, DIAS[n.data.getDay()].toUpperCase()] });
    ops.push({ cel: [g.ld, j, `${pad(n.data.getDate())}/${pad(n.data.getMonth() + 1)}`] }, { cel: [g.ld + 1, j, n.tipo] }); }
  return ops;
}
const opsTiraCulto = (rows, k) => { const c = lerGrade(rows).cols.find(x => x.k === k); return c ? [{ del: 'COLUMNS', i: c.j }] : []; };
function opsFuncao(rows, area, lab){
  const g = lerGrade(rows), ls = g.linhas.filter(l => fold(l.area) === fold(area)), ult = (ls.length ? ls : g.linhas).at(-1)?.i ?? g.ld + 1, i = ult + 1;
  const ops = [{ ins: 'ROWS', i, herda: true }, { cel: [i, 1, lab] }];
  if (ls.length) ops.push({ junta: [ls[0].i, i] }); else ops.push({ cel: [i, 0, area] });
  return ops;
}
function opsTiraFuncao(rows, id){
  const g = lerGrade(rows), l = g.linhas.find(x => x.id === id); if (!l) return [];
  const ls = g.linhas.filter(x => fold(x.area) === fold(l.area)), ops = [{ del: 'ROWS', i: l.i }];
  if (ls[0] === l && ls.length > 1) ops.push({ cel: [l.i, 0, l.area] });
  return ops;
}
const opsNomeFuncao = (rows, id, lab) => { const l = lerGrade(rows).linhas.find(x => x.id === id); return l ? [{ cel: [l.i, 1, lab] }] : []; };

/* pessoas da escala: aba Pessoas da planilha da escala */
let pesEsc = null;
async function lerPessoas(force){
  if (pesEsc && !force) return pesEsc;
  const rows = await PL.ler('Pessoas'), cab = (rows[0] || []).map(fold), cm = cab.findIndex(c => c.startsWith('minist')), cz = cab.findIndex(c => c.startsWith('whats'));
  pesEsc = rows.slice(1).map((r, i) => ({ i: i + 1, nome: txc(r[0]), mins: cm < 0 ? '' : txc(r[cm]), whats: cz < 0 ? '' : txc(r[cz]) })).filter(p => p.nome);
  pesEsc.cm = cm; pesEsc.cz = cz; pesEsc.fim = rows.length; APP.poePessoas(pesEsc.map(p => p.nome)); return pesEsc;
}
const mudaPessoas = faz => naFila(async () => { const p = await lerPessoas(true); await PL.grava([{ aba: 'Pessoas', ops: faz(p) }]); await lerPessoas(true); });
const dePessoa = (p, l, o) => [{ cel: [l, 0, o.nome] }, ...(p.cm >= 0 ? [{ cel: [l, p.cm, o.mins || ''] }] : []), ...(p.cz >= 0 && o.whats !== undefined ? [{ cel: [l, p.cz, o.whats] }] : [])];
async function todosMeses(){ const ls = await PL.lerVarias(MESES); MESES.forEach((n, m) => edMes.set(m, ls[n])); return MESES.map((n, m) => ({ m, g: lerGrade(ls[n]) })); }
const areasEsc = () => [...new Set([...edMes.values()].flatMap(r => lerGrade(r).linhas.map(l => l.area)))];
function formPessoa(p, pre){
  const memb = [...new Set(nomesMembros())];
  formulario({ titulo: p ? 'Editar pessoa' : 'Nova pessoa na escala', valores: p || pre || {}, nota: p ? 'Se mudar o nome, ele muda também em todas as escalas do ano. A pessoa cria um PIN novo no próximo acesso.' : 'O nome aparece no site para a pessoa entrar com o PIN.',
    campos: [{ k: 'nome', l: 'Nome na escala', req: 1, list: p ? null : memb }, ...(pesEsc.cm >= 0 ? [{ k: 'mins', l: 'Onde pode servir', t: 'checks', o: areasEsc() }] : []), ...(p?.whats ? [{ k: 'whats', l: 'WhatsApp (esta lista é pública, prefira apagar)' }] : [])],
    onSalvar: async o => { o.nome = txc(o.nome);
      if (pesEsc.some(x => x !== p && fold(x.nome) === fold(o.nome))) throw new Error('já existe alguém com esse nome');
      if (!p){ await mudaPessoas(q => { if (q.some(x => fold(x.nome) === fold(o.nome))) throw new Error('já existe alguém com esse nome'); return dePessoa(q, q.fim, o); }); toast(`${o.nome} entrou na lista.`); return; }
      const velho = p.nome;
      await mudaPessoas(q => { const x = q.find(y => y.nome === velho); if (!x) throw new Error('outra pessoa mudou esta lista. Abra de novo'); return dePessoa(q, x.i, o); });
      if (velho !== o.nome) await trocaNome(velho, o.nome); toast('Pessoa atualizada.'); },
    onApagar: p && (() => mudaPessoas(q => { const x = q.find(y => y.nome === p.nome); return x ? [{ del: 'ROWS', i: x.i }] : []; })) });
}
/* leva o nome novo para as escalas do ano, o louvor e a lista de PINs */
async function trocaNome(velho, novo){
  const eh = v => fold(v) === fold(velho);
  await mudaMeses(MESES.map((_, m) => m), rows => { const g = lerGrade(rows); return g.linhas.flatMap(l => g.cols.filter(c => eh(g.v(l, c))).map(c => ({ cel: [l.i, c.j, novo] }))); });
  for (const k of ['lequ', 'lind', 'lres', 'lids']) for (let n = 0; n < (db.abas[k] || []).length; n++){ const r = db.abas[k][n]; if (eh(r.nome)) await salvar(k, r, { nome: novo }); }
  for (let n = 0; n < (db.abas.lesc || []).length; n++){ const r = db.abas.lesc[n], eq = LV.lerEquipe(r.equipe); if (eq.some(p => eh(p.n))) await salvar('lesc', r, { equipe: LV.gravaEquipe(eq.map(p => eh(p.n) ? { ...p, n: novo } : p)) }); }
  for (const u of UI_MODS) await u.trocaNome?.(velho, novo);
  const pin = (db.abas.pins || []).find(r => eh(r.nome)); if (pin && fold(velho) !== fold(novo)){ await api.apagar(pin._sid, pin._linha); await carregar(true); }
}

/* sugestões: quem já fez a função neste ano (ou marcou a área em Pessoas), está livre e serviu menos */
async function sugestoes(m){
  const [meses, pes] = [await todosMeses(), await lerPessoas()], g = meses[m].g, out = [], usos = new Map(), noMes = new Map(), hist = new Map(), feitos = new Map(), chL = l => fold(l.area) + '|' + fold(l.lab);
  const val = new Map(pes.map(p => [fold(p.nome), p.nome])), soma = (mp, k) => mp.set(k, (mp.get(k) || 0) + 1);
  for (const x of meses) for (const l of x.g.linhas) for (const c of x.g.cols){ const n = fold(x.g.v(l, c)); if (!val.has(n)) continue;
    soma(usos, n); if (x.m === m) soma(noMes, n); (hist.get(chL(l)) || hist.set(chL(l), new Set()).get(chL(l))).add(n); (feitos.get(n) || feitos.set(n, new Set()).get(n)).add(c.k); }
  const dist = (n, c) => Math.min(999, ...[...(feitos.get(n) || [])].map(k => Math.abs(toDate(k) - c.data) / 864e5));
  for (const c of g.cols){ if (c.data < hoje) continue;
    const ocup = new Set(g.linhas.map(l => fold(g.v(l, c))).filter(Boolean));
    for (const l of g.linhas){ if (g.v(l, c) || (ligado('louvor') && ehLouvor({ nome: l.area }))) continue;
      const cand = new Set([...(hist.get(chL(l)) || []), ...pes.filter(p => lista(p.mins).some(x => fold(x) === fold(l.area))).map(p => fold(p.nome))]);
      const n = [...cand].filter(x => !ocup.has(x) && !foraEm(val.get(x), c.data)).sort((a, b) => (noMes.get(a) || 0) - (noMes.get(b) || 0) || dist(b, c) - dist(a, c) || (usos.get(a) || 0) - (usos.get(b) || 0) || a.localeCompare(b))[0];
      if (!n) continue; ocup.add(n); soma(noMes, n); soma(usos, n); (feitos.get(n) || feitos.set(n, new Set()).get(n)).add(c.k);
      out.push({ k: c.k, data: c.data, id: l.id, area: l.area, rot: rotulo(l), v: val.get(n), on: !/prega|palavra/.test(fold(l.area)) }); } }
  return out;
}
async function formPreencher(m){
  const s = await sugestoes(m);
  if (!s.length) return folha('Preencher vagas', `<p class="note">Não encontrei ninguém para sugerir. Em <b>Pessoas</b>, marque onde cada um pode servir. As sugestões também usam quem já apareceu em cada função neste ano.</p><button class="btn pri" data-ea="pes" data-fecha-folha>Abrir Pessoas</button>`);
  const areas = [...new Set(s.map(x => x.area))];
  const pinta = () => { $('gFrm').innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button><h2 id="gDlgT">Preencher vagas de ${MESES[m].toLowerCase()}</h2><p class="note">Sugestões só para as vagas vazias, começando por quem serviu menos. Nada é salvo antes de você confirmar.</p>
    <fieldset><legend>Áreas</legend><div class="ops">${areas.map((a, i) => `<label><input type="checkbox" data-sa="${i}"${s.some(x => x.area === a && x.on) ? ' checked' : ''}>${esc(a)}</label>`).join('')}</div></fieldset>
    <div class="sug">${[...new Set(s.map(x => x.k))].map(k => { const l = s.filter(x => x.k === k && x.on), d = toDate(k); return l.length ? `<section><h3>${DIAS[d.getDay()]}, ${fmtD(d).slice(0, 5)}</h3>${l.map(x => `<label><span>${esc(x.rot)}</span><input value="${esc(x.v)}" data-si="${s.indexOf(x)}" list="sugP"></label>`).join('')}</section>` : ''; }).join('') || '<p class="vazio">Escolha pelo menos uma área.</p>'}</div>
    <datalist id="sugP">${pesEsc.map(p => `<option value="${esc(p.nome)}">`).join('')}</datalist>
    <div class="bt"><button type="button" class="bl" data-fechar>Cancelar</button><button type="submit" class="btn pri" data-ok>Salvar na escala</button></div>`; };
  pinta(); const F = $('gFrm');
  F.onclick = e => { if (e.target.closest('[data-fechar]')) $('gDlg').close(); };
  F.onchange = e => { const t = e.target; if (t.dataset.si) s[+t.dataset.si].v = txc(t.value); if (t.dataset.sa){ for (const x of s) if (x.area === areas[+t.dataset.sa]) x.on = t.checked; pinta(); } };
  dlgSalvar = async () => { const l = s.filter(x => x.on && x.v); if (!l.length){ toast('Nada para salvar.'); return; } const b = F.querySelector('[data-ok]'); b.disabled = true; b.textContent = 'Salvando…';
    try { await gravaCelulas(m, l.map(x => ({ k: x.k, id: x.id, antes: '', v: x.v }))); $('gDlg').close(); toast(`${l.length} ${l.length > 1 ? 'vagas preenchidas' : 'vaga preenchida'}.`); }
    catch (e) { $('gDlg').close(); toast('Não salvou: ' + erroEsc(e)); } render(); };
  $('gDlg').showModal();
}

/* um culto inteiro, para o celular e para os detalhes */
async function formCulto(m, k){
  const [g, pes] = [await abreMes(m), await lerPessoas()], c = g.cols.find(x => x.k === k); if (!c) return;
  const nomes = pes.map(p => p.nome), val = { tipo: c.tipo }; g.linhas.forEach((l, i) => { val['c' + i] = g.v(l, c); });
  formulario({ titulo: `${DIAS[c.data.getDay()]}, ${fmtD(c.data).slice(0, 5)}`, valores: val,
    campos: [{ k: 'tipo', l: 'Nome do culto' }, ...g.linhas.map((l, i) => ({ k: 'c' + i, l: rotulo(l), list: nomes, meia: 1 }))],
    onSalvar: async o => { const mud = [{ k, id: 'tipo', antes: c.tipo, v: txc(o.tipo) }, ...g.linhas.map((l, i) => ({ k, id: l.id, antes: val['c' + i], v: txc(o['c' + i]) }))].filter(x => x.v !== x.antes);
      if (mud.length) await gravaCelulas(m, mud).catch(e => { throw new Error(erroEsc(e)); }); toast(mud.length ? 'Escala salva.' : 'Nada mudou.'); },
    onApagar: () => mudaMeses([m], rows => opsTiraCulto(rows, k)) });
  const ap = $('gFrm').querySelector('[data-apagar]'); if (ap) ap.textContent = 'Apagar culto';
}
const cultosQueFaltam = (m, g) => { const o = []; for (let d = new Date(ANO, m, 1); d.getMonth() === m; d.setDate(d.getDate() + 1)) if ((C.DIAS_DE_CULTO || [0, 3]).includes(d.getDay()) && !g.cols.some(c => +c.data === +d)) o.push(new Date(d)); return o; };
const tipoPadrao = (g, d) => g.cols.length ? (d.getDay() === 0 ? 'Celebração' : 'Culto de ' + DIAS[d.getDay()].toLowerCase()) : (d.getDay() === 0 ? 'Celebração' : 'Culto');
function formNovoCulto(m, g){
  formulario({ titulo: 'Novo culto', nota: 'Para cultos especiais ou uma data que ainda não está na escala.', valores: {}, campos: [{ k: 'data', l: 'Data', t: 'date', req: 1 }, { k: 'tipo', l: 'Nome do culto', list: [...new Set(g.cols.map(c => c.tipo).filter(Boolean))] }],
    onSalvar: async o => { const d = toDate(o.data); if (!d || d.getFullYear() !== ANO) throw new Error(`a data precisa ser de ${ANO}`); const x = d.getMonth();
      await mudaMeses([x], rows => { if (lerGrade(rows).cols.some(c => +c.data === +d)) throw new Error('já existe um culto nessa data'); return opsCultos(rows, [{ data: d, tipo: txc(o.tipo) || tipoPadrao(g, d) }]); }).catch(e => { throw new Error(erroEsc(e)); }); st.em = x; toast('Culto criado.'); } });
}
const ALCANCE = m => m === 11 ? ['Só em Dezembro'] : [`De ${MESES[m]} até Dezembro`, `Só em ${MESES[m]}`];
const mesesDe = (m, a) => /^Só/.test(a) ? [m] : MESES.map((_, i) => i).filter(i => i >= m);
function formFuncao(m, l, area){
  const alc = { k: 'alc', l: 'Vale para', t: 'select', o: ALCANCE(m) };
  formulario({ titulo: l ? 'Editar função' : area ? `Nova função em ${area}` : 'Nova área', valores: l ? { lab: l.lab } : {}, nota: l ? 'Apagar a função apaga também os nomes já escalados nela, nos meses escolhidos em "Vale para".' : '',
    campos: [...(l || area ? [] : [{ k: 'area', l: 'Nome da área', req: 1 }]), { k: 'lab', l: 'Nome da função', req: l || area ? 1 : 0 }, alc],
    onSalvar: async o => { const ar = l?.area || area || txc(o.area), lab = txc(o.lab) || ar;
      await mudaMeses(mesesDe(m, o.alc), rows => l ? opsNomeFuncao(rows, l.id, lab) : opsFuncao(rows, ar, lab)).catch(e => { throw new Error(erroEsc(e)); }); toast(l ? 'Função atualizada.' : 'Função criada.'); },
    onApagar: l && (() => mudaMeses(mesesDe(m, new FormData($('gFrm')).get('alc')), rows => opsTiraFuncao(rows, l.id))) });
}

const ABAS_ESC = [['mes', 'Cultos'], ['pes', 'Pessoas'], ['fun', 'Funções']];
async function telaEscala(){
  if (st.em == null) st.em = APP.mesAtual(); st.ea ||= 'mes';
  const m = st.em, ea = st.ea, veio = telaEscala.v !== `${ea}${m}`; telaEscala.v = `${ea}${m}`;
  const bt = { mes: ['ecnovo', 'Novo culto'], pes: ['epnova', 'Nova pessoa'], fun: ['efarea', 'Nova área'] }[ea];
  const topo = cab('Montar escala', ea === 'pes' ? 'Quem aparece na escala e entra no site' : 'O que você muda aqui já aparece para os servos', `<button class="btn pri" data-${bt[0]}>${IC.mais}${bt[1]}</button>`) +
    `<div class="flt"><div class="seg" role="group" aria-label="Partes da escala">${ABAS_ESC.map(([k, t]) => `<button data-ea="${k}" aria-pressed="${ea === k}">${t}</button>`).join('')}</div>${ea === 'pes' ? '' : `<div class="mnv"><button data-em="-1" aria-label="Mês anterior"${m ? '' : ' disabled'}>‹</button><b>${MESES[m]} ${ANO}</b><button data-em="1" aria-label="Próximo mês"${m < 11 ? '' : ' disabled'}>›</button></div>`}</div>`;
  if (veio) app().innerHTML = topo + '<div class="carreg">Abrindo a escala…</div>';
  let g, pes; try { [g, pes] = [await abreMes(m, veio), await lerPessoas(veio)]; if (ea === 'pes' && veio) await todosMeses(); } catch (e) { if (st.v === 'g-escala') app().innerHTML = topo + `<div class="aviso vm">Não consegui abrir a escala: ${esc(erroEsc(e))}.</div>`; telaEscala.v = ''; return; }
  if (st.v !== 'g-escala' || !location.hash.includes('g-escala') || telaEscala.v !== `${ea}${m}`) return;
  app().innerHTML = topo + ({ mes: corpoCultos, pes: corpoPessoas, fun: corpoFuncoes })[ea](m, g, pes);
}
function corpoCultos(m, g){
  const falta = cultosQueFaltam(m, g), vagas = c => g.linhas.filter(l => !g.v(l, c)).length;
  const alerta = (l, c) => { const n = fold(g.v(l, c)); if (!n) return ''; if (g.linhas.filter(x => fold(g.v(x, c)) === n).length > 1) return 'Já está em outra função neste culto'; return foraEm(g.v(l, c), c.data) ? 'Avisou que não pode nesta data' : ''; };
  const avisos = g.cols.flatMap(c => { const ja = new Set(); return g.linhas.flatMap(l => { const a = alerta(l, c), n = g.v(l, c); if (!a || ja.has(fold(n))) return []; ja.add(fold(n)); return [`<li>${fmtD(c.data).slice(0, 5)}: ${esc(n)}. ${a}.</li>`]; }); });
  let ult = '';
  const corpo = g.linhas.map((l, i) => { const nova = fold(l.area) !== fold(ult); ult = l.area; return `${nova ? `<tr class="ar"><th colspan="${g.cols.length + 1}"><span>${esc(l.area)}</span></th></tr>` : ''}<tr><th scope="row">${esc(l.lab || l.area)}</th>${g.cols.map(c => { const v = g.v(l, c), a = alerta(l, c); return `<td><input value="${esc(v)}" data-cel="${c.k}" data-l="${i}" list="escP" aria-label="${esc(rotulo(l))}, ${fmtD(c.data).slice(0, 5)}"${a ? ` class="cf" title="${a}"` : ''} autocomplete="off"></td>`; }).join('')}</tr>`; }).join('');
  return `<div class="row"><button class="btn" data-epre>${IC.membros}Preencher vagas</button>${falta.length ? `<button class="btn" data-efal>${IC.mais}Incluir ${falta.length} ${falta.length > 1 ? 'cultos que faltam' : 'culto que falta'}</button>` : ''}<a class="btn" href="#enviar">${IC.enviar}Enviar no WhatsApp</a></div>
  ${avisos.length ? `<div class="aviso"><b>Confira</b><ul class="cfl">${avisos.join('')}</ul></div>` : ''}
  ${g.cols.length ? `<section class="gcard tabela so-pc"><div class="scroll grade"><table><thead><tr><th></th>${g.cols.map(c => `<th><button data-ec="${c.k}" title="Editar este culto"><b>${DIAS[c.data.getDay()].slice(0, 3)} ${fmtD(c.data).slice(0, 5)}</b><small>${esc(c.tipo || 'Sem nome')}</small></button></th>`).join('')}</tr></thead><tbody>${corpo}</tbody></table></div></section>
  <p class="note so-pc">Digite direto no quadro. Cada nome é salvo ao sair do campo.</p>
  <section class="so-cel ecs">${g.cols.map(c => { const v = vagas(c), t = g.linhas.length; return `<button class="gcard ec" data-ec="${c.k}"><span class="dl"><b>${pad(c.data.getDate())}</b>${DIAS[c.data.getDay()].slice(0, 3)}</span><span class="tx"><b>${esc(c.tipo || 'Sem nome')}</b><small>${v === 0 ? 'Completo' : v === t ? 'Ninguém escalado' : `${t - v} de ${t} funções preenchidas`}</small></span>${IC.lapis}</button>`; }).join('')}</section>
  <datalist id="escP">${pesEsc.map(p => `<option value="${esc(p.nome)}">`).join('')}</datalist>` : '<div class="gcard vazio">Este mês ainda não tem cultos. Toque em “Incluir cultos que faltam” para criar todos de uma vez.</div>'}`;
}
function corpoPessoas(m, g, pes){
  const vezes = new Map(), nomes = new Map(); for (const r of edMes.values()){ const x = lerGrade(r); for (const l of x.linhas) for (const c of x.cols){ const n = x.v(l, c); if (n){ vezes.set(fold(n), (vezes.get(fold(n)) || 0) + 1); nomes.set(fold(n), n); } } }
  const tem = new Set(pes.map(p => fold(p.nome))), fora = [...nomes].filter(([k]) => !tem.has(k)).map(x => x[1]);
  return `${fora.length ? `<section class="gcard"><h2>Estão na escala, mas não na lista</h2><p class="note">Convidados podem ficar como estão. Quem serve sempre precisa estar na lista para entrar no site.</p><div class="row" style="margin-top:12px">${fora.map(n => `<button class="bl" data-epinc="${esc(n)}">${IC.mais}${esc(n)}</button>`).join('')}</div></section>` : ''}
  <section class="gcard">${pes.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt')).map(p => `<div class="li"><span class="av2">${esc(iniciais(p.nome))}</span><div class="tx"><b>${esc(p.nome)}</b><small>${(n => `${n} ${n === 1 ? 'vez' : 'vezes'}`)(vezes.get(fold(p.nome)) || 0)} em ${ANO}${p.mins ? ' · ' + esc(p.mins) : ''}</small></div><button class="bl" data-ep="${p.i}">Editar</button></div>`).join('') || '<p class="vazio">Ninguém na lista ainda.</p>'}</section>`;
}
function corpoFuncoes(m, g){
  const areas = [...new Map(g.linhas.map(l => [fold(l.area), l.area])).values()];
  return `<div class="g2">${areas.map(a => `<section class="gcard"><h2>${esc(a)}</h2>${g.linhas.filter(l => fold(l.area) === fold(a)).map(l => `<div class="li"><div class="tx"><b>${esc(l.lab || l.area)}</b></div><button class="bl" data-ef="${g.linhas.indexOf(l)}">Editar</button></div>`).join('')}<button class="bl" style="margin-top:12px" data-efn="${esc(a)}">${IC.mais}Função</button></section>`).join('')}</div>`;
}
async function cliqueEscala(t){
  const q = k => t.closest(`[data-${k}]`); let b;
  if (b = q('ea')){ st.ea = b.dataset.ea; if (location.hash !== '#g-escala') location.hash = '#g-escala'; else render(); return; }
  if (b = q('em')){ st.em = Math.max(0, Math.min(11, st.em + +b.dataset.em)); render(); return; }
  if (b = q('ec')) return formCulto(st.em, b.dataset.ec);
  const g = lerGrade(edMes.get(st.em) || []);
  if (q('ecnovo')) return formNovoCulto(st.em, g);
  if (q('epnova')) return formPessoa(null);
  if (q('efarea')) return formFuncao(st.em, null, '');
  if (b = q('ep')) return formPessoa(pesEsc.find(p => p.i === +b.dataset.ep));
  if (b = q('epinc')) return formPessoa(null, { nome: b.dataset.epinc });
  if (b = q('ef')) return formFuncao(st.em, g.linhas[+b.dataset.ef]);
  if (b = q('efn')) return formFuncao(st.em, null, b.dataset.efn);
  if (b = q('epre') || q('efal')){ b.disabled = true;
    try { if (q('epre')) await formPreencher(st.em); else { const m = st.em; await mudaMeses([m], rows => { const x = lerGrade(rows); return opsCultos(rows, cultosQueFaltam(m, x).map(d => ({ data: d, tipo: tipoPadrao(x, d) }))); }); toast('Cultos incluídos.'); render(); } }
    catch (e) { toast('Não deu certo: ' + erroEsc(e)); } b.disabled = false; }
}
async function mudouCelula(i){
  const m = st.em, g = lerGrade(edMes.get(m)), l = g.linhas[+i.dataset.l], c = g.cols.find(x => x.k === i.dataset.cel), v = txc(i.value), antes = g.v(l, c); if (v === antes) return;
  i.classList.add('sv');
  try { await gravaCelulas(m, [{ k: c.k, id: l.id, antes, v }]); i.classList.remove('sv'); i.classList.add('ok'); setTimeout(() => i.classList.remove('ok'), 1200); }
  catch (e) { toast('Não salvou: ' + erroEsc(e)); i.classList.remove('sv'); if (document.activeElement?.dataset?.cel) i.value = antes; else render(); }
}

/* programas (página pública) */
const PRG = [['prog', 'Programa', 'programa'], ['etapa', 'Etapa', 'etapa'], ['ordem', 'Ordem', 'ordem'], ['desc', 'Descrição', 'descri'], ['datas', 'Próximas datas', 'proximas'], ['hora', 'Horário', 'horario'], ['local', 'Local', 'local'], ['como', 'Como participar', 'como'], ['zap', 'WhatsApp de contato', 'whatsapp']];
let prgs = null;
async function lerProgramas(){ const rows = await PL.ler('Programas'), cab = (rows[0] || []).map(fold); prgs = rows.slice(1).map((r, i) => ({ i: i + 1, ...Object.fromEntries(PRG.map(([k, , p]) => { const j = cab.findIndex(c => c.startsWith(p)); return [k, j < 0 ? '' : String(r[j] ?? '').trim()]; })) })).filter(p => p.prog); prgs.rows = rows; return prgs; }
const mudaProgramas = faz => naFila(async () => { await lerProgramas(); await PL.grava([{ aba: 'Programas', ops: faz(prgs) }]); APP.esqueceProgramas(); await lerProgramas(); });
function formPrograma(p){
  const igual = q => q.find(x => x.prog === p.prog && x.etapa === p.etapa);
  formulario({ titulo: p ? 'Editar programa' : 'Nova etapa', valores: p || {}, nota: 'Sem etapa, o texto vira a apresentação do programa.',
    campos: [{ k: 'prog', l: 'Programa', req: 1, list: [...new Set(prgs.map(x => x.prog))] }, { k: 'etapa', l: 'Etapa', meia: 1 }, { k: 'ordem', l: 'Ordem', t: 'num', meia: 1 }, { k: 'desc', l: 'Descrição', t: 'area' }, { k: 'datas', l: 'Próximas datas', meia: 1 }, { k: 'hora', l: 'Horário', meia: 1 }, { k: 'local', l: 'Local' }, { k: 'como', l: 'Como participar', t: 'area' }, { k: 'zap', l: 'WhatsApp de contato (aparece no site)', t: 'tel' }],
    onSalvar: o => mudaProgramas(q => { const x = p ? igual(q) : { i: Math.max(1, q.rows.length) }; if (!x) throw new Error('outra pessoa mudou esta lista. Abra de novo');
      const cb = (q.rows[0] || []).map(fold), ops = []; let fim = cb.length;
      for (const [k, nome, pre] of PRG){ let j = cb.findIndex(c => c.startsWith(pre)); if (j < 0){ if (!o[k]) continue; j = fim++; ops.push({ cel: [0, j, nome] }); } ops.push({ cel: [x.i, j, o[k]] }); } return ops; }).then(() => toast('Programa salvo.')),
    onApagar: p && (() => mudaProgramas(q => { const x = igual(q); return x ? [{ del: 'ROWS', i: x.i }] : []; })) });
}

/* todos os dados: um lugar só para ver, corrigir e apagar qualquer registro */
const formLivre = k => r => formulario({ titulo: (r ? 'Editar' : 'Novo') + ': ' + TABS[k].titulo, valores: r || {}, campos: TABS[k].cols.map(([c, l]) => ({ k: c, l, t: c === 'data' ? 'date' : c === 'valor' ? 'money' : 'text' })), onSalvar: async o => { await salvar(k, r, o); toast('Salvo.'); }, onApagar: r && apagarReg(r) });
const FORMS = { membros: formMembro, amigos: formAmigo, oracao: formOracao, aniv: formAniv, fin: formFin, freq: formFreq, trilha: formTrilha, cuidado: formCuidado, visitas: formVisita, lesc: formEscala, lmus: formMusica, lequ: formEquipe, lind: formInd, lavi: formAvisoLv, dizimos: formLivre('dizimos'), lres: formLivre('lres'), lids: r => formLider(r) };
const COLS_D = { fin: ['data', 'desc', 'cat', 'valor'], dizimos: ['data', 'pessoa', 'valor', 'origem'], lesc: ['data', 'culto', 'equipe', 'sit'], lres: ['nome', 'resp', 'motivo', 'em'], freq: ['data', 'culto', 'pres', 'obs'], amigos: ['nome', 'data', 'whats', 'sit'], visitas: ['data', 'pessoa', 'resp', 'sit'], membros: ['nome', 'whats', 'mins', 'status'] };
const nReg = k => { const n = (db.abas[k] || []).length; return `${n} ${n === 1 ? 'registro' : 'registros'}`; };
const abasDados = () => Object.keys(TABS).filter(k => k !== 'pins' && abaLigada(k));
async function telaDados(){
  const k = st.dk;
  if (k === 'programas'){
    app().innerHTML = cab('Programas', 'O que aparece na página pública', `<button class="btn" data-dk="">‹ Todos os dados</button><button class="btn pri" data-pgn>${IC.mais}Nova etapa</button>`) + '<div id="dL"><div class="carreg">Abrindo…</div></div>';
    try { await lerProgramas(); } catch (e) { if ($('dL')) $('dL').innerHTML = `<div class="aviso vm">Não consegui abrir: ${esc(erroEsc(e))}.</div>`; return; }
    if (st.v === 'g-dados' && st.dk === k && $('dL')) $('dL').innerHTML = `<section class="gcard">${prgs.map((p, i) => `<div class="li"><div class="tx"><b>${esc(p.etapa || p.prog)}</b><small>${p.etapa ? esc(p.prog) : 'Apresentação do programa'}</small></div><button class="bl" data-pg="${i}">Editar</button></div>`).join('') || '<p class="vazio">Nenhum programa ainda.</p>'}</section>`;
    return;
  }
  if (k && TABS[k] && abaLigada(k)){
    if (['fin', 'dizimos'].includes(k) && !finLiberado()) return telaPin();
    app().innerHTML = cab(esc(TABS[k].titulo), nReg(k), `<button class="btn" data-dk="">‹ Todos os dados</button><button class="btn pri" data-dn>${IC.mais}Novo</button>`) + `<div class="flt"><input type="search" id="dQ" placeholder="Buscar" aria-label="Buscar" autocomplete="off"></div><section class="gcard tabela" id="dL"></section>`;
    let lim = 100; const cs = (COLS_D[k] || TABS[k].cols.slice(0, 4).map(c => c[0])).map(c => TABS[k].cols.find(x => x[0] === c));
    const mostra = (c, v) => c === 'nasc' ? (lerNiver(v) ? txNiver(lerNiver(v)) : String(v ?? '')) : /^(data|de|ate|inicio|edata|nasc)$/.test(c) ? fmtD(toDate(v)) || String(v ?? '') : c === 'valor' ? brl(toNum(v)) : String(v ?? '').slice(0, 90);
    const pinta = () => { const q = fold($('dQ').value), l = (db.abas[k] || []).filter(r => !q || TABS[k].cols.some(([c]) => fold(mostra(c, r[c])).includes(q))).slice().reverse();
      $('dL').innerHTML = l.length ? `<div class="scroll"><table class="tb"><thead><tr>${cs.map((c, i) => `<th${i > 1 ? ' class="hm"' : ''}>${esc(c[1])}</th>`).join('')}</tr></thead><tbody>${l.slice(0, lim).map(r => `<tr tabindex="0" data-ed="${k}:${esc(r._aba)}:${r._linha}">${cs.map((c, i) => `<td class="${i ? '' : 'nm'}${i > 1 ? 'hm' : ''}">${esc(mostra(c[0], r[c[0]]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${l.length > lim ? `<button class="bl" id="dM" style="margin:12px">Mostrar mais (${l.length - lim})</button>` : ''}` : '<p class="vazio" style="padding:20px">Nenhum registro.</p>';
      if ($('dM')) $('dM').onclick = () => { lim += 200; pinta(); }; };
    $('dQ').oninput = () => { lim = 100; pinta(); }; pinta(); return;
  }
  const li = (at, t, s) => `<button class="lid" ${at}><span><b>${esc(t)}</b><small>${esc(s)}</small></span><i>›</i></button>`, prot = x => ['fin', 'dizimos'].includes(x) && !finLiberado();
  app().innerHTML = cab('Todos os dados', 'Veja, corrija ou apague qualquer registro sem sair do app') + avisoAbas() + `<div class="g2">
    <section class="gcard"><h2>Escala</h2>${li('data-ea="mes"', 'Cultos do mês', 'Nomes, datas e cultos')}${li('data-ea="pes"', 'Pessoas', 'Quem serve e onde')}${li('data-ea="fun"', 'Funções', 'Áreas e funções de cada mês')}${ligado('programas') ? li('data-dk="programas"', 'Programas', 'Página pública') : ''}${telaLigada('g-acesso') ? li('data-irpin', 'PINs da escala', 'Zerar o PIN de quem esqueceu') : ''}</section>
    <section class="gcard"><h2>Gestão</h2>${abasDados().map(x => li(`data-dk="${x}"`, TABS[x].titulo, prot(x) ? 'Pede o PIN do Financeiro' : nReg(x))).join('')}</section></div>
    ${DEMO ? '' : `<p class="note">Só em último caso: abrir a <a href="https://docs.google.com/spreadsheets/d/${esc(APP.PLANILHA_ID)}/edit" target="_blank" rel="noopener">planilha da escala</a> ou a <a href="${urlGestao()}" target="_blank" rel="noopener">planilha da gestão</a>.</p>`}`;
}
async function cliqueDados(t){
  const q = k => t.closest(`[data-${k}]`); let b;
  if (b = q('dk')){ st.dk = b.dataset.dk; render(); scrollTo(0, 0); }
  else if (q('irpin')) location.hash = '#g-acesso';
  else if (q('dn')) FORMS[st.dk](null);
  else if (q('pgn')) formPrograma(null);
  else if (b = q('pg')) formPrograma(prgs[+b.dataset.pg]);
}
if (EDITA){
  const a = $('planilha'); a.href = '#g-escala'; a.removeAttribute('target'); a.textContent = 'Editar escala';
  a.addEventListener('click', () => { st.em = APP.mesAtual(); st.ea = 'mes'; });
  document.addEventListener('click', async e => { const b = e.target.closest('[data-edculto]'); if (b && await pronto()){ const m = +b.dataset.edculto.slice(5, 7) - 1; b.disabled = true; try { await abreMes(m, true); await formCulto(m, b.dataset.edculto); } catch (er) { toast('Não abriu: ' + erroEsc(er)); } b.disabled = false; } });
  app().addEventListener('change', e => { if (e.target.dataset.cel) mudouCelula(e.target); });
  app().addEventListener('keydown', e => { const i = e.target; if (e.key !== 'Enter' || !i.dataset?.cel) return; e.preventDefault(); const l = [...app().querySelectorAll(`[data-cel="${i.dataset.cel}"]`)]; (l[l.indexOf(i) + 1] || i).focus(); if (l.at(-1) === i) i.blur(); });
}

async function render(){
  const h = location.hash.slice(1);
  const g = h.startsWith('g-');
  if (LIDER && !g) return; /* tela dos servos: quem desenha é o index.html */
  if (LIDER) $('lidA')?.remove();
  if (LIDER && !telaLigada(h)){ location.replace('#' + INI); return; }
  document.body.classList.toggle('gv', g);
  if (!LIDER){
  const at = g ? (NAV.some(n => n[0] === h) ? h : INI) : 'mes';
  for (const a of document.querySelectorAll('#gSide a[data-h],#gTabs a')) a.dataset.h === at ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const mais = document.querySelector('[data-g-mais]'); ABAS_CEL.includes(at) ? mais.removeAttribute('aria-current') : mais.setAttribute('aria-current', 'page');
  document.querySelector('.gConta').textContent = conta(); document.querySelector('.gSairT').title = rotSair(); document.querySelector('.gSairT').setAttribute('aria-label', rotSair());
  }
  document.body.classList.add('interna'); document.querySelector('[data-opcoes]').hidden = !opcTela().length;
  if (!g) return;
  st.v = TELAS[h] && telaLigada(h) ? h : INI;
  document.body.dataset.tela = st.v; document.body.classList.toggle('interna', st.v !== 'g-painel');
  if (st.v === 'g-config') return telaConfig();
  if (!logado()) return telaLogin();
  if (!db.carregado){
    app().innerHTML = `<div class="carreg">Abrindo os dados da gestão…</div>`;
    await carregar();
    if (LIDER && location.hash.slice(1) !== h) return; /* já foi para outra tela */
    if (!db.carregado) return telaErro();
  }
  /* dados com mais de 2 minutos: mostra o que tem e atualiza por trás */
  if (LIDER && !DEMO && Date.now() - lider.em > 12e4 && !$('gDlg').open){ lider.em = Date.now(); lider.sujas.clear(); carregar(true).then(() => { if (location.hash.slice(1) === h && !$('gDlg').open && !$('folha').open && !app().contains(document.activeElement?.closest('input,textarea,select'))) render(); }); }
  if (st.v === 'g-fin' && !finLiberado()) return telaPin();
  const mudou = render.v !== st.v; render.v = st.v;
  await TELAS[st.v]();
  if (mudou) scrollTo({ top: 0 });
}
/* PIN do Financeiro: uma barreira a mais na tela. Só o hash fica no config.js (o PIN não aparece lá).
   A proteção real dos dados continua sendo o login Google e o compartilhamento da planilha privada. */
const FIN_PIN_HASH = DEMO ? '' : cfg('FIN_PIN_HASH');
const finLiberado = () => !FIN_PIN_HASH || sessionStorage.getItem('gestao-fin') === FIN_PIN_HASH.slice(0, 16);
async function hashPin(pin, sal = cfg('FIN_PIN_SAL')){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function telaPin(){
  app().innerHTML = cab('Relatório financeiro', 'Área protegida') + `<section class="gcard" style="max-width:420px;margin:24px auto;text-align:center">
    <h2 style="justify-content:center">Digite o PIN do Financeiro</h2><p class="note">Estes dados são sensíveis. O acesso fica liberado até você fechar o navegador ou tocar em Bloquear.</p>
    <form id="pinF" style="display:grid;gap:12px;margin-top:10px"><input id="pinI" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="PIN" class="pin" autofocus>
    <p id="pinE" class="dn" style="margin:0;min-height:20px;font-size:14px" role="alert"></p><button class="btn pri" style="justify-content:center">Entrar</button></form></section>`;
  $('pinF').onsubmit = async e => { e.preventDefault(); const v = $('pinI').value.trim();
    if (await hashPin(v) === FIN_PIN_HASH){ sessionStorage.setItem('gestao-fin', FIN_PIN_HASH.slice(0, 16)); render(); }
    else { $('pinE').textContent = 'PIN incorreto.'; $('pinI').value = ''; $('pinI').focus(); } };
  $('pinI').focus();
}
const acharA = s => { const i = s.lastIndexOf(':'); const aba = s.slice(0, i), l = +s.slice(i + 1); for (const k of Object.keys(db.abas)) { const r = db.abas[k].find(x => x._aba === aba && x._linha === l); if (r) return r; } };

/* cliques dentro da gestão */
app().addEventListener('click', async e => {
  const t = e.target;
  const mv = t.closest('[data-mv]');
  if (mv){ const n = +mv.dataset.mv; const d = new Date(st.y, st.m + n, 1); st.y = d.getFullYear(); st.m = d.getMonth(); return render(); }
  if (st.v === 'g-louvor' && cliqueLouvor(t)) return;
  if (st.v === 'g-escala' || t.closest('[data-ea]')) return cliqueEscala(t);
  if (st.v === 'g-dados' && !t.closest('[data-ed]')) return cliqueDados(t);
  if (st.v === 'g-membros' && cliqueMembros(t)) return;
  for (const m of UI_MODS) if (m.clique?.(t, e)) return;
  if (t.closest('[data-irprog]')){ st.dk = 'programas'; location.hash = '#g-dados'; return; }
  const nv = t.closest('[data-novo]');
  if (nv) return CRIAR[nv.dataset.novo]();
  const ed = t.closest('[data-ed]');
  if (ed){ const s = ed.dataset.ed, k = s.slice(0, s.indexOf(':')), r = acharA(s.slice(s.indexOf(':') + 1)); if (!r) return;
    return FORMS[k](r); }
  const acao = async (b, fn, msg) => { b.disabled = true; try { await fn(); if (msg) toast(msg); render(); } catch (er) { toast('Não salvou: ' + er.message); b.disabled = false; } };
  const cv = t.closest('[data-conv]'); if (cv){ const a = acharA(cv.dataset.conv); return acao(cv, () => salvar('trilha', null, { nome: a.nome, whats: a.whats, origem: 'Visitante', fase: FASES[0], sit: 'Convidado', inicio: fmtD(hoje) }), `${primeiro(a.nome)} entrou na trilha.`); }
  const ts = t.closest('[data-tsit]'); if (ts){ const r = acharA(ts.dataset.tsit); return acao(ts, () => salvar('trilha', r, { sit: ts.dataset.v }), `${primeiro(r.nome)}: ${ts.dataset.v.toLowerCase()}.`); }
  const ta = t.closest('[data-tav]'); if (ta){ const r = acharA(ta.dataset.tav); const i = faseIdx(r) + 1; return acao(ta, () => salvar('trilha', r, { fase: FASES[i], sit: 'Convidado' }), `${primeiro(r.nome)} foi para ${FASES[i]}.`); }
  const vf = t.closest('[data-vfeita]'); if (vf){ const r = acharA(vf.dataset.vfeita); return acao(vf, () => salvar('visitas', r, { sit: 'Realizada' }), 'Visita marcada como realizada.'); }
  const av = t.closest('[data-agv]'); if (av){ const r = acharA(av.dataset.agv); return formVisita(null, { pessoa: r.nome, end: r.end, resp: r.resp, tipo: 'Visita', sit: 'Agendada', data: fmtD(hoje) }); }
  const sb = t.closest('[data-st]'); if (sb){ st.status = sb.dataset.st; for (const c of app().querySelectorAll('.chip[data-st]')) c.setAttribute('aria-pressed', c === sb); if (!SIT_RAPIDA) return telaMembros(); return listaMembros(); }
  const sit = t.closest('[data-sit]'); if (sit){ st.amSit = sit.dataset.sit; return telaAmigos(); }
  const per = t.closest('[data-per]'); if (per){ st.amPer = per.dataset.per; st.amSit = ''; return telaAmigos(); }
  const ar = t.closest('[data-ar]'); if (ar){ st.orArea = ar.dataset.ar; return telaOracao(); }
  const ag = t.closest('[data-ag]'); if (ag){ st.agModo = ag.dataset.ag; return render(); }
  if (t.closest('[data-bloq]')){ sessionStorage.removeItem('gestao-fin'); return render(); }
  const fv = t.closest('[data-fv]'); if (fv){ st.finModo = fv.dataset.fv; return render(); }
  const im = t.closest('[data-irmes]'); if (im){ e.preventDefault(); st.m = +im.dataset.irmes; st.agModo = 'mes'; return render(); }
  const mb = t.closest('[data-membro]');
  if (mb){ const r = acharA(mb.dataset.membro); if (r) formMembro(null, { nome: r.nome, whats: r.whats, status: 'Ativo', desde: fmtD(hoje), obs: r.necs ? 'Necessidades no cartão: ' + r.necs : '', _amigo: r }); return; }
  const rp = t.closest('[data-resp]');
  if (rp){ const r = acharA(rp.dataset.resp); rp.disabled = true; try { await salvar('oracao', r, { sit: 'Respondido' }); toast('Glória a Deus! Marcado como respondido.'); render(); } catch (er) { toast('Não salvou: ' + er.message); rp.disabled = false; } return; }
  if (t.closest('#gCriarAbas')){ const b = t.closest('#gCriarAbas'); b.disabled = true; b.textContent = 'Criando…';
    try { await api.criarAbas(db.faltando.map(k => TABS[k])); await carregar(true); toast('Abas criadas na planilha.'); render(); } catch (er) { toast('Não criou: ' + er.message); b.disabled = false; } }
});
app().addEventListener('change', async e => {
  const s = e.target.closest('[data-sitsel]'); if (!s) return;
  const r = acharA(s.dataset.sitsel); s.disabled = true;
  try { await salvar('amigos', r, { sit: s.value }); toast(`${primeiro(r.nome)}: ${s.value.toLowerCase()}.`); telaAmigos(); } catch (er) { toast('Não salvou: ' + er.message); s.disabled = false; }
});

/* liga os módulos: cada um recebe a caixa de ferramentas e devolve telas, formulários e cliques */
const CAIXA = { LIDER, APP, C, ANO, IC, DEMO, ligado, cfg, $, esc, fold, pad, MESES, DIAS, hoje, toDate, fmtD, isoD, toNum, brl, fone, zap, lista, mesmoMes, primeiro, iniciais,
  TABS, FORMS, CRIAR, db, api, st, app, cab, lnk, mnav, quando, hora, avisoAbas, formulario, campo, carregar, salvar, incluirMuitos, apagarReg, acharA, nomesMembros, pronto, toast, folha,
  render: () => render(), eventos: agendaToda, celNiver, notaNiver, quadroNiver, legNiver, limpaAgenda: () => ev.cache.clear(), btAgenda, grade6, ateDia, gis, quem: () => quem, mesPub, nomesArea,
  foraEm, levarParaEscala, lerPessoas: () => lerPessoas(), aoSalvar: f => { dlgSalvar = f; } };
if (LIDER && LIDER.mins.every(m => m === 'secretaria') && SO_LE('aniv')) document.querySelectorAll('[data-mais-novo]').forEach(b => { b.hidden = true; b.style.display = 'none'; }); /* só consulta: nada para criar */
UI_MODS = MODS.map(m => { const u = m.iniciar(CAIXA) || {};
  Object.assign(TELAS, u.telas); Object.assign(FORMS, u.forms); Object.assign(CRIAR, u.criar); Object.assign(COLS_D, u.colunas); NOVOS.push(...(u.novos || [])); return u; });

new MutationObserver(enxuga).observe(app(), { childList: true, subtree: true });
addEventListener('hashchange', render);
if (!LIDER && (!location.hash || location.hash === '#')) history.replaceState(null, '', '#' + INI);
render();
/* carrega o login antes do toque: o iPhone bloqueia a janela do Google se ela demora a abrir */
if (!DEMO && !LIDER && !tok && cfg('CLIENT_ID')) gis().catch(() => {});
})();
