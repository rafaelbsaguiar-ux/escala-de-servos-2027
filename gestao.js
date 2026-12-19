/* =========================================================
   GESTÃO DA IGREJA — área do administrador
   Carregado só no modo admin. Os dados ficam numa planilha
   PRIVADA, lida com o login Google de quem está acessando.
   ========================================================= */
(() => {
/* ---------- CONFIGURAÇÃO — preencha uma vez ---------- */
const CONFIG = {
  CLIENT_ID: '782189509303-j2fll05voih4c9hu78kee5vdgkoan18l.apps.googleusercontent.com',// ID do cliente OAuth do Google Cloud (termina em .apps.googleusercontent.com)
  GESTAO_ID: '1pvmNLY545N3qQm0F8ocIenG-srNf1bANQQa3NMdgQn4',      // código da planilha privada (entre /d/ e /edit no endereço)
  AGENDA_ID: 'imwengenhocotia@gmail.com',      // ID do Google Agenda da igreja (vazio = agenda principal de quem entrou)
  IGREJA: 'IMW Engenho'// nome da igreja, usado nas mensagens de WhatsApp
};
/* ----------------------------------------------------- */

const DEMO = /[?&#]demo\b/i.test(location.href);
let local = {}; try { local = JSON.parse(localStorage.getItem('gestao-cfg')) || {}; } catch {}
const cfg = k => (local[k] || CONFIG[k] || '').trim();
const SCOPES = 'openid email https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/calendar.readonly';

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
  oracao: { titulo: 'Pedidos de oração', cols: [
    ['data','Data',['data']], ['nome','Nome',['nome']], ['pedido','Pedido',['pedido']], ['area','Área',['area']], ['sit','Situação',['situacao','status']] ] },
  fin: { titulo: 'Financeiro', cols: [
    ['data','Data',['data']], ['tipo','Tipo',['tipo']], ['cat','Categoria',['categoria']], ['desc','Descrição',['descricao']],
    ['valor','Valor',['valor']], ['forma','Forma de pagamento',['forma']],
    ['conta','Conta (balancete)',['conta']], ['origem','Origem',['origem']] ] },
  freq: { titulo: 'Frequência', cols: [
    ['data','Data',['data']], ['culto','Culto',['culto']], ['pres','Presentes',['presentes','total']], ['adu','Adultos',['adultos','membros']],
    ['cri','Crianças',['criancas','adolescentes']], ['beb','Bebês',['bebes']], ['vis','Visitantes',['visitantes']], ['obs','Observações',['observ','obs']] ] },
  trilha: { titulo: 'Trilha do Recomeço', cols: [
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
  dizimos: { titulo: 'Dízimos', cols: [
    ['data','Data',['data']], ['pessoa','Pessoa',['pessoa','nome','pagante']], ['valor','Valor',['valor']], ['conta','Conta',['conta']], ['origem','Origem',['origem']] ] }
};

/* ---------- camada de dados (Google ou demonstração) ---------- */
let tok = null; try { tok = JSON.parse(sessionStorage.getItem('gestao-tok')); if (tok && tok.exp < Date.now()) tok = null; } catch {}
let quem = sessionStorage.getItem('gestao-quem') || '';
const logado = () => DEMO || !!tok;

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

const real = {
  async meta(){ const j = await gf(`${SH()}?fields=properties.title,sheets.properties(sheetId,title)`); return { titulo: j.properties.title, abas: j.sheets.map(s => s.properties) }; },
  async ler(titulos){
    if (!titulos.length) return {};
    const q = titulos.map(t => 'ranges=' + rng(t)).join('&');
    const j = await gf(`${SH()}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`);
    const out = {}; j.valueRanges.forEach((v, i) => out[titulos[i]] = v.values || []); return out;
  },
  async gravar(t, linha, vals){ await gf(`${SH()}/values/${rng(t, 'A' + linha)}?valueInputOption=RAW`, { method: 'PUT', body: JSON.stringify({ values: [vals] }) }); },
  async incluir(t, vals){ await gf(`${SH()}/values/${rng(t, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values: [vals] }) }); },
  async incluirVarias(t, rows){ await gf(`${SH()}/values/${rng(t, 'A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { method: 'POST', body: JSON.stringify({ values: rows }) }); },
  async apagarVarias(sheetId, linhas){ await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: [...linhas].sort((a, b) => b - a).map(l => ({ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: l - 1, endIndex: l } } })) }) }); },
  async apagar(sheetId, linha){ await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: linha - 1, endIndex: linha } } }] }) }); },
  async criarAbas(lista){
    const r = await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: lista.map(t => ({ addSheet: { properties: { title: t.titulo, gridProperties: { frozenRowCount: 1 } } } })) }) });
    const ids = r.replies.map(x => x.addSheet.properties.sheetId);
    await gf(`${SH()}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data: lista.map(t => ({ range: `'${t.titulo}'!A1`, values: [t.cols.map(c => c[1])] })) }) });
    await gf(`${SH()}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: ids.map(id => ({ repeatCell: { range: { sheetId: id, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } }, backgroundColor: { red: .114, green: .169, blue: .325 } } }, fields: 'userEnteredFormat(textFormat,backgroundColor)' } })) }) });
  },
  async eventos(ini, fim){
    const id = encodeURIComponent(cfg('AGENDA_ID') || 'primary');
    const j = await gf(`https://www.googleapis.com/calendar/v3/calendars/${id}/events?singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${ini.toISOString()}&timeMax=${fim.toISOString()}`);
    return (j.items || []).map(e => ({ titulo: e.summary || '(sem título)', ini: e.start.dateTime ? new Date(e.start.dateTime) : toDate(e.start.date), dia: !e.start.dateTime, local: e.location || '', link: e.htmlLink, desc: e.description || '' }));
  }
};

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
  S['PINs da escala'] = [TABS.pins.cols.map(c => c[1]), ['Ana Paula', 'x', d(3)], ['Carla', 'x', d(5)]];
  S['Dízimos'] = [TABS.dizimos.cols.map(c => c[1])];
  const DZ = ['Ana Paula Souza','Bruno Lima','Carla Mendes','Diego Alves','Fábio Nunes','Helena Costa','Igor Ramos','Joana Prado','Lúcia Martins','Marcos Teixeira','Nádia Faria','Otávio Reis'];
  for (let k = 0; k < 12; k++){ const mm = (m - k + 12) % 12, yy = m - k < 0 ? y - 1 : y;
    DZ.forEach((n, i) => { if ((i * 7 + k * 3) % 11 < (i < 6 ? 10 : 6)) S['Dízimos'].push([d(1 + (i * 2) % 27, mm, yy), n, 150 + i * 40, '1.01.01', `Balancete ${pad(mm + 1)}/${yy}`]); }); }
  S['Frequência'] = [TABS.freq.cols.map(c => c[1])];
  for (let k = 1; k < 120; k++){ const x = new Date(hoje); x.setDate(x.getDate() - k); if (x.getFullYear() !== y) break;
    if (x.getDay() === 0) { const a = 90 + (k * 7) % 31, c = 20 + k % 9, b = 4 + k % 3; S['Frequência'].push([fmtD(x), 'Domingo - Celebração', a + c + b, a, c, b, 2 + k % 5, '']); }
    if (x.getDay() === 3) { const a = 45 + (k * 5) % 17, c = 6 + k % 4, b = k % 3; S['Frequência'].push([fmtD(x), 'Quarta', a + c + b, a, c, b, k % 3, '']); } }
  S['Trilha do Recomeço'] = [TABS.trilha.cols.map(c => c[1]),
    ['Juliana Freitas','(11) 99876-5432','Visitante','Café de boas-vindas','Convidado',d(Math.max(1, hoje.getDate()-5)),'Ana Paula Souza',''],
    ['Roberto Dias','(11) 91234-0000','Visitante','Primeiros passos','Participando',d(5,(m+11)%12, m ? y : y-1),'Carla Mendes',''],
    ['Diego Alves','(11) 95555-4444','Membro','Primeiros passos','Participando',d(1),'',''],
    ['Fábio Nunes','(11) 93333-6666','Membro','Oficina da alma','Concluiu',d(1, (m+10)%12, m > 1 ? y : y-1),'','']];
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
  return S;
}
const demo = {
  S: null,
  st(){ return this.S || (this.S = demoStore()); },
  async meta(){ return { titulo: 'Gestão da igreja (demonstração)', abas: Object.keys(this.st()).map((t, i) => ({ title: t, sheetId: i })) }; },
  async ler(ts){ const o = {}; for (const t of ts) o[t] = (this.st()[t] || []).map(r => r.slice()); return o; },
  async gravar(t, l, v){ const s = this.st()[t]; while (s.length < l) s.push([]); s[l-1] = v.slice(); },
  async incluir(t, v){ this.st()[t].push(v.slice()); },
  async apagar(id, l){ const t = Object.keys(this.st())[id]; this.st()[t].splice(l-1, 1); },
  async incluirVarias(t, rows){ this.st()[t].push(...rows.map(r => r.slice())); },
  async apagarVarias(id, ls){ for (const l of [...ls].sort((a, b) => b - a)) await this.apagar(id, l); },
  async criarAbas(){},
  async eventos(ini, fim){
    const ev = [], add = (dt, titulo, h, local) => { if (dt >= ini && dt < fim) ev.push({ titulo, ini: dt, dia: h == null, local: local || '', link: '#', desc: '' }); };
    for (let k = -40; k < 400; k++){
      const x = new Date(hoje); x.setDate(x.getDate() + k);
      if (x.getDay() === 0){ const a = new Date(x); a.setHours(18,30); add(a, 'Culto de celebração', 18, 'Templo'); }
      if (x.getDay() === 3){ const a = new Date(x); a.setHours(20); add(a, 'Culto de quarta', 20, 'Templo'); }
      if (x.getDay() === 6 && x.getDate() <= 7){ const a = new Date(x); a.setHours(9); add(a, 'Reunião de líderes', 9, 'Sala 2'); }
      if (x.getDate() === 15 && x.getMonth() % 2 === 0) add(new Date(x), 'Ação social no bairro', null, 'Praça central');
    }
    ev.sort((a, b) => a.ini - b.ini); return ev;
  }
};
const api = DEMO ? demo : real;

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
      const nomes = db.meta.abas.map(a => a.title);
      db.faltando = Object.entries(TABS).filter(([k, t]) => !nomes.includes(t.titulo) && !(t.form && nomes.some(n => /^respostas ao formul/i.test(fold(n))))).map(([k]) => k);
      const ler = [];
      for (const [k, t] of Object.entries(TABS)){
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
  if (rec?._linha) await api.gravar(aba, rec._linha, linha); else await api.incluir(aba, linha);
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
  tok = null; quem = ''; sessionStorage.removeItem('gestao-tok'); sessionStorage.removeItem('gestao-quem'); sessionStorage.removeItem('gestao-fin');
  db.carregado = false; db.abas = {}; ev.cache.clear();
  if (!silencioso) toast('Você saiu da conta Google.');
  render();
}

/* ---------- ícones ---------- */
const I = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  painel: I('<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>'),
  escala: I('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  membros: I('<circle cx="9" cy="8" r="4"/><path d="M2 21c1-4 4-6 7-6s6 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c-.6-2.6-2-4.4-4-5.3"/>'),
  bolo: I('<path d="M4 21h16v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><path d="M4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 3 1 4 .5M12 11V7M12 4.5V4"/>'),
  coracao: I('<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>'),
  oracao: I('<path d="M12 3v6M9 6h6"/><path d="M5 21v-6a7 7 0 0 1 14 0v6z"/>'),
  fin: I('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>'),
  agenda: I('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 18h2"/>'),
  config: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  zap: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>',
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  sair: I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  planilha: I('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18"/>'),
  menu: I('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  print: I('<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>'),
  freq: I('<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="6" width="3" height="12" rx="1"/><rect x="16" y="9" width="3" height="9" rx="1"/>'),
  trilha: I('<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>'),
  cuidado: I('<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.8-2.8L14.4 13"/><path d="m2 15 6 6"/>'),
  ext: I('<path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>')
};
const NAV = [
  ['g-painel','Painel',IC.painel], ['inicio','Escalas',IC.escala], ['g-freq','Frequência',IC.freq], ['g-membros','Membresia',IC.membros], ['g-aniver','Aniversariantes',IC.bolo],
  ['g-amigos','Amigos do coração',IC.coracao], ['g-trilha','Trilha do Recomeço',IC.trilha], ['g-cuidado','Núcleo de cuidado',IC.cuidado],
  ['g-oracao','Pedidos de oração',IC.oracao], ['g-fin','Financeiro',IC.fin], ['g-agenda','Agenda',IC.agenda], ['g-acesso','PINs da escala',IC.membros]
];

/* ---------- estilos ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
body.adm{padding-left:260px}
#gSide{position:fixed;inset:0 auto 0 0;width:260px;background:#1d2b53;color:#e8ecf6;display:flex;flex-direction:column;padding:18px 12px;z-index:20;overflow-y:auto}
#gSide .brand{display:flex;align-items:center;gap:10px;padding:4px 10px 18px;font-weight:800;font-size:17px;color:#fff;line-height:1.2}
#gSide .brand small{display:block;font-weight:600;font-size:12.5px;color:#a9b4d6}
#gSide .logo{width:38px;height:38px;border-radius:12px;background:#2a5bd7;display:grid;place-items:center;flex:none;color:#fff}
#gSide nav{display:grid;gap:2px}
#gSide a,#gSide button.it{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:12px;color:#d5dbef;text-decoration:none;font-weight:600;font-size:15px;border:0;background:none;width:100%;text-align:left}
#gSide a:hover,#gSide button.it:hover{background:rgba(255,255,255,.08);color:#fff}
#gSide a[aria-current=page]{background:#fff;color:#1d2b53}
#gSide .sep{height:1px;background:rgba(255,255,255,.12);margin:12px 6px}
#gSide .foot{margin-top:auto;display:grid;gap:2px;padding-top:12px}
#gSide .conta{font-size:12.5px;color:#a9b4d6;padding:6px 12px;word-break:break-all}
#gTop{display:none;position:fixed;inset:0 0 auto 0;height:56px;background:#1d2b53;color:#fff;align-items:center;gap:8px;padding:0 8px;z-index:19}
#gTop button{min-width:44px;min-height:44px;border:0;background:none;color:#fff;display:grid;place-items:center;border-radius:10px}
#gTop b{font-size:16px}
#gVeu{display:none}
@media(max-width:900px){
  body.adm{padding-left:0;padding-top:56px}
  #gTop{display:flex}
  #gSide{transform:translateX(-102%);transition:transform .2s;box-shadow:0 0 40px rgba(0,0,0,.3)}
  #gSide.open{transform:none}
  #gVeu.on{display:block;position:fixed;inset:0;background:rgba(8,12,30,.45);z-index:18}
}
body.gv .app{display:none}
body:not(.gv) #gApp{display:none}
#gApp{width:100%;max-width:1180px;margin:0 auto;padding:20px 18px 70px;display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
.gh{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.gh h1{font-size:26px;font-weight:800;flex:1;min-width:200px}
.gh h1 small{display:block;font-size:14.5px;font-weight:600;color:var(--mute);margin-top:4px}
.gcard{background:var(--card);border:1px solid var(--line);border-radius:20px;box-shadow:var(--sh);padding:18px}
.gcard>h2{font-size:17px;font-weight:800;display:flex;align-items:center;gap:8px;margin-bottom:12px}
.gcard>h2 .n{margin-left:auto;font-size:13px;color:var(--mute);font-weight:700}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
@media(max-width:980px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:var(--sh);padding:16px;display:grid;gap:4px;text-decoration:none;color:var(--ink)}
.kpi span{font-size:13.5px;font-weight:700;color:var(--mute)}
.kpi b{font-size:clamp(19px,2.1vw,28px);white-space:nowrap;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}
.kpi small{font-size:13px;color:var(--mute)}
.up{color:#15803d;font-weight:700}.dn{color:#c2361a;font-weight:700}
.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}
@media(max-width:980px){.g3{grid-template-columns:1fr 1fr}}
.g21{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}
#agC{display:grid;gap:18px}
@media(max-width:760px){.g2,.g3,.g21{grid-template-columns:1fr}.gh h1{font-size:22px}.kpi b{font-size:21px}#gApp{padding:16px 12px 60px}}
.li{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line)}
.li:first-of-type{border-top:0}
.li .av2{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;background:var(--pri-s);color:var(--pri);flex:none}
.li .tx{flex:1;min-width:0}
.li .tx b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.li .tx small{display:block;color:var(--mute);font-size:13.5px}
.vazio{color:var(--mute);font-size:14.5px;padding:8px 0}
.bz{min-height:40px;padding:0 12px;border-radius:10px;border:0;background:#16a34a;color:#fff;font-weight:700;font-size:14px;display:inline-flex;align-items:center;gap:6px;text-decoration:none;flex:none}
.bl{min-height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-weight:700;font-size:14px;display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:var(--ink);flex:none}
.tag{display:inline-flex;align-items:center;border-radius:99px;padding:3px 10px;font-size:12.5px;font-weight:700;background:var(--pill);color:var(--ink);white-space:nowrap}
.tag.ok{background:var(--ok-s);color:#15803d}.tag.az{background:var(--pri-s);color:var(--pri)}.tag.am{background:#fef3c7;color:#92400e}.tag.cz{background:#eef0f4;color:#5a6478}.tag.vm{background:var(--warn-s);color:var(--warn)}
.tags{display:flex;gap:6px;flex-wrap:wrap}
.flt{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.flt input[type=search],.flt select{min-height:44px;border:1px solid var(--line);border-radius:12px;padding:0 14px;background:var(--card)}
.flt input[type=search]{flex:1;min-width:200px}
.tb{width:100%;border-collapse:collapse;font-size:14.5px}
.tb th{text-align:left;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--mute);font-weight:700;padding:10px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.tb td{padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
.tb tr[data-ed]{cursor:pointer}
.tb tr[data-ed]:hover td{background:var(--soft)}
.tb .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.tb .nm{font-weight:700}
@media(max-width:760px){.tb .hm{display:none}}
.mnv{display:flex;align-items:center;gap:4px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:4px}
.mnv button{min-width:40px;min-height:40px;border:0;background:none;border-radius:10px;font-size:20px;font-weight:700}
.mnv button:hover{background:var(--soft)}
.mnv b{min-width:130px;text-align:center;font-size:15px}
.seg{display:inline-flex;background:var(--pill);border-radius:12px;padding:4px;gap:2px}
.seg button{min-height:36px;padding:0 14px;border:0;border-radius:9px;background:none;font-weight:700;font-size:14px;color:var(--mute)}
.seg button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.08)}
.funil{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
@media(max-width:760px){.funil{grid-template-columns:repeat(2,minmax(0,1fr))}}
.funil button{border:1px solid var(--line);background:var(--card);border-radius:16px;padding:12px 14px;text-align:left;display:grid;gap:2px;box-shadow:var(--sh)}
.funil button[aria-pressed=true]{border-color:var(--pri);box-shadow:0 0 0 2px var(--pri) inset}
.funil b{font-size:26px;font-weight:800}
.funil span{font-size:13px;font-weight:700;color:var(--mute)}
.vis{display:grid;gap:12px}
.vc{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 14px;align-items:start}
.vc .acs{grid-column:2}
@media(max-width:760px){.vc .acs{grid-column:1/-1}}
.vc h3{font-size:17px;font-weight:800}
.vc .meta{color:var(--mute);font-size:13.5px;margin:2px 0 8px}
.vc .acs{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.vc select{min-height:40px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--card);font-weight:700;font-size:14px}
.barras{display:grid;gap:10px}
.barra{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;font-size:14px}
.barra i{grid-column:1/-1;height:10px;border-radius:5px;background:var(--pill);position:relative;overflow:hidden}
.barra i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);background:var(--c);border-radius:5px}
.barra b{font-variant-numeric:tabular-nums}
.chart{position:relative}
.chart svg{width:100%;height:auto;display:block;overflow:visible}
.chart .tip{position:absolute;pointer-events:none;background:var(--ink);color:#fff;border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.4;white-space:nowrap;transform:translate(-50%,-100%);opacity:0;transition:opacity .1s}
.chart .tip.on{opacity:1}
.lg{display:flex;gap:16px;font-size:13.5px;font-weight:600;color:var(--mute);margin-bottom:8px}
.lg i{display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--c);margin-right:6px;vertical-align:-1px}
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid var(--line);border-left:1px solid var(--line);border-radius:14px;overflow:hidden}
.cal .dh{font-size:12px;font-weight:800;color:var(--mute);text-transform:uppercase;padding:8px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--soft);text-align:center}
.cal .dc{min-height:104px;padding:6px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:3px}
.cal .dc.fora{background:var(--soft)}
.cal .dc.fora .dn2{opacity:.4}
.cal .dn2{font-size:13px;font-weight:800;width:26px;height:26px;display:grid;place-items:center;border-radius:50%}
.cal .dc.hj .dn2{background:var(--pri);color:#fff}
.cal .ev{font-size:12px;line-height:1.25;border-radius:6px;padding:3px 6px;background:var(--pri-s);color:var(--pri);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none;display:block}
.cal .ev.dia{background:#2a5bd7;color:#fff}
@media(max-width:760px){.cal .dc{min-height:64px;padding:3px}.cal .ev{font-size:0;height:6px;padding:0;border-radius:3px}.cal .dh{padding:6px 2px;font-size:11px}}
.evl{display:grid;gap:0}
.evl .li .dt{width:52px;text-align:center;flex:none;border-radius:12px;background:var(--pri-s);color:var(--pri);padding:6px 0;line-height:1.1}
.evl .li .dt b{display:block;font-size:20px;font-weight:800}
.evl .li .dt span{font-size:11.5px;font-weight:800;text-transform:uppercase}
.ano{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
@media(max-width:980px){.ano{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.ano{grid-template-columns:1fr}}
.ano .gcard h3{font-size:16px;font-weight:800;margin-bottom:6px;display:flex;justify-content:space-between}
.ano ul{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-size:13.5px}
.ano li{display:flex;gap:8px}
.ano li b{width:30px;flex:none;color:var(--mute);font-variant-numeric:tabular-nums}
.kanban{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:start}
@media(max-width:1100px){.kanban{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.kanban{grid-template-columns:1fr}}
.kb{padding:14px;background:var(--soft)}
.kb>h2{font-size:15.5px}
.fn{width:26px;height:26px;border-radius:50%;background:var(--pri);color:#fff;display:grid;place-items:center;font-size:13px;flex:none}
.kc{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:8px;display:grid;gap:2px}
.kc small{color:var(--mute);font-size:13px}
.kc .bl,.kc .bz{min-height:36px;padding:0 10px;font-size:13px}
.login{max-width:520px;margin:40px auto;text-align:center;display:grid;gap:14px;justify-items:center;padding:30px 24px}
.login h1{font-size:24px;font-weight:800}
.login p{color:var(--mute);margin:0}
.gbtn{min-height:48px;padding:0 20px;border-radius:12px;border:1px solid #dadce0;background:#fff;font-weight:700;display:inline-flex;align-items:center;gap:10px;font-size:15px}
.aviso{background:#fef3c7;border:1px solid #fde68a;color:#78350f;border-radius:14px;padding:12px 14px;font-size:14.5px}
.aviso.vm{background:var(--warn-s);border-color:#fbd5c9;color:var(--warn)}
.ok-box{background:var(--ok-s);border:1px solid #bbf7d0;color:#14532d;border-radius:14px;padding:12px 14px;font-size:14.5px}
.frm{padding:22px;display:grid;gap:14px}
.frm h2{font-size:21px;font-weight:800;padding-right:40px}
.frm label{display:grid;gap:6px;font-weight:700;font-size:14px}
.frm input:not([type=checkbox]):not([type=radio]),.frm select,.frm textarea{min-height:44px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--card);font-weight:500;font-size:15px;width:100%}
.frm textarea{min-height:84px;resize:vertical}
.frm .g{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:520px){.frm .g{grid-template-columns:1fr}}
.frm fieldset{border:0;padding:0;margin:0;display:grid;gap:8px}
.frm legend{font-weight:700;font-size:14px;margin-bottom:6px;padding:0}
.ops{display:flex;gap:8px;flex-wrap:wrap}
.ops label{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:99px;font-weight:600;cursor:pointer}
.ops label:has(input:checked){background:var(--pri-s);border-color:var(--pri);color:var(--pri)}
.frm .bt{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:4px}
.frm .bt .esq{margin-right:auto;color:var(--warn)}
#gDlg{width:min(620px,96vw)}
#gDlg form{max-height:88vh;overflow:auto}
.carreg{display:grid;place-items:center;padding:60px;color:var(--mute)}
.passo{display:grid;gap:6px;padding:14px 0;border-top:1px solid var(--line)}
.passo:first-of-type{border-top:0}
.passo b{font-size:15.5px}
.passo ol{margin:4px 0 0;padding-left:20px;color:var(--ink);font-size:14.5px;display:grid;gap:4px}
code{background:var(--pill);border-radius:6px;padding:1px 6px;font-size:13px;word-break:break-all}
.demo-b{background:#fef3c7;color:#92400e;font-size:12px;font-weight:800;border-radius:99px;padding:3px 10px}
@media print{
  body.adm{padding:0!important}
  #gSide,#gTop,#gVeu,.noprint,#toast{display:none!important}
  #gApp{padding:0;max-width:none}
  .gcard,.kpi{box-shadow:none;break-inside:avoid}
  body{background:#fff}
}
</style>`);

/* ---------- casca: menu lateral ---------- */
document.body.classList.add('adm');
document.body.insertAdjacentHTML('afterbegin', `
<div id="gTop"><button id="gAbrir" aria-label="Abrir menu" aria-expanded="false" aria-controls="gSide">${IC.menu}</button><b id="gTit">Painel</b></div>
<div id="gVeu"></div>
<aside id="gSide" aria-label="Menu do administrador">
  <div class="brand"><span class="logo">${IC.coracao}</span><span>${esc(cfg('IGREJA') || 'Gestão da igreja')}<small>Área do administrador</small></span></div>
  <nav>${NAV.map(([h, t, ic]) => `<a href="#${h}" data-h="${h}">${ic}${t}</a>`).join('')}</nav>
  <div class="foot">
    <div class="sep"></div>
    <a href="#g-config" data-h="g-config">${IC.config}Configurar</a>
    <a id="gPlan" href="#" target="_blank" rel="noopener">${IC.planilha}Planilha da gestão</a>
    <button class="it" id="gSair">${IC.sair}<span>Sair</span></button>
    <div class="conta" id="gConta"></div>
  </div>
</aside>`);
document.querySelector('.app').insertAdjacentHTML('afterend', `<main id="gApp" aria-live="polite"></main>
<dialog id="gDlg" aria-labelledby="gDlgT"><form class="frm" id="gFrm" method="dialog"></form></dialog>`);
const menu = abrir => { $('gSide').classList.toggle('open', abrir); $('gVeu').classList.toggle('on', abrir); $('gAbrir').setAttribute('aria-expanded', abrir); };
$('gAbrir').onclick = () => menu(true);
$('gVeu').onclick = () => menu(false);
$('gSide').addEventListener('click', e => { if (e.target.closest('a[data-h]')) menu(false); });
$('gSair').onclick = () => {
  if (tok) sair();
  else { try { localStorage.removeItem('escala-admin'); } catch {} location.href = location.pathname.replace(/\/admin\/?$/i, '/'); }
};
function toast(t){ const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3200); }

/* ---------- estado ---------- */
const st = {
  v: 'g-painel', y: hoje.getFullYear(), m: hoje.getMonth(),
  busca: '', status: 'Ativo', min: '', amSit: '', amPer: 'mes', orArea: '', agModo: 'mes', finSel: null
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
const apagarReg = r => async () => { await api.apagar(r._sid, r._linha); await carregar(true); };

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
  formulario({ titulo: r ? 'Editar pedido' : 'Novo pedido de oração', valores: r || { data: fmtD(hoje), sit: 'Orando', area: st.orArea || '' },
    campos: [ { k: 'nome', l: 'Quem pediu', list: [...nomesMembros(), 'Anônimo'], meia: 1 }, { k: 'data', l: 'Data', t: 'date', meia: 1 },
      { k: 'pedido', l: 'Pedido', t: 'area', req: 1 }, { k: 'area', l: 'Área', t: 'select', o: ['', ...NECESSIDADES, 'Saúde física', 'Família', 'Trabalho', 'Outros'], meia: 1 },
      { k: 'sit', l: 'Situação', t: 'select', o: ['Orando', 'Respondido'], meia: 1 } ],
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
const ev = { cache: new Map(), erro: '' };
async function eventos(ini, fim){
  const k = ini.toISOString() + fim.toISOString();
  if (!ev.cache.has(k)) ev.cache.set(k, api.eventos(ini, fim).then(x => { ev.erro = ''; return x; }).catch(e => { ev.cache.delete(k); ev.erro = e.status === 404 ? 'Não encontrei essa agenda. Confira o ID em Configurar.' : e.status === 403 ? 'Sua conta não tem acesso a essa agenda.' : e.message; return null; }));
  return ev.cache.get(k);
}
const hora = e => e.dia ? 'Dia todo' : `${pad(e.ini.getHours())}:${pad(e.ini.getMinutes())}`;
const novoEvento = () => 'https://calendar.google.com/calendar/render?action=TEMPLATE' + (cfg('AGENDA_ID') ? '&src=' + encodeURIComponent(cfg('AGENDA_ID')) : '');
const abrirAgenda = () => 'https://calendar.google.com/calendar/r' + (cfg('AGENDA_ID') ? '?cid=' + encodeURIComponent(cfg('AGENDA_ID')) : '');

/* ---------- cálculos ---------- */
function aniversariantes(ini, dias){
  const out = [];
  for (const r of (db.abas.membros || [])){
    if (fold(r.status) && !['ativo', 'afastado'].includes(fold(r.status))) continue;
    const n = toDate(r.nasc); if (!n) continue;
    for (let k = 0; k < dias; k++){ const d = new Date(ini); d.setDate(d.getDate() + k);
      if (d.getDate() === n.getDate() && d.getMonth() === n.getMonth()){ out.push({ r, d, idade: n.getFullYear() > 1900 ? d.getFullYear() - n.getFullYear() : null }); break; } }
  }
  return out.sort((a, b) => a.d - b.d);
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
    <span class="logo" style="width:56px;height:56px;border-radius:16px;background:var(--pri);color:#fff;display:grid;place-items:center">${IC.coracao}</span>
    <h1>Área do administrador</h1>
    ${semCfg ? `<p>Falta ligar o site à sua conta Google e à planilha privada. É feito uma vez só.</p><a class="btn pri" href="#g-config">Configurar agora</a>`
    : `<p>Membresia, visitantes e finanças ficam numa planilha privada. Entre com a conta Google que tem acesso a ela.</p>
       <button class="gbtn" id="gEntrar"><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Entrar com Google</button>`}
    <p class="note">A escala continua aberta para todos. Só esta área pede login.</p></div>`;
  const b = $('gEntrar'); if (b) b.onclick = entrar;
}

function telaErro(){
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
async function telaPainel(){
  const y = hoje.getFullYear(), m = hoje.getMonth();
  const mem = db.abas.membros || [], am = db.abas.amigos || [];
  const ativos = mem.filter(r => !fold(r.status) || fold(r.status) === 'ativo').length;
  const visM = am.filter(r => mesmoMes(toDate(r.data), y, m)).length;
  const pm = m ? m - 1 : 11, py = m ? y : y - 1;
  const visA = am.filter(r => mesmoMes(toDate(r.data), py, pm)).length;
  const f = finMes(y, m);
  const anivs = aniversariantes(hoje, 7);
  const contatar = am.filter(r => sitAmigo(r) === 'Novo').sort((a, b) => (toDate(b.data) || 0) - (toDate(a.data) || 0));
  const orando = (db.abas.oracao || []).filter(r => fold(r.sit) !== 'respondido');
  const porArea = {};
  for (const r of orando) porArea[r.area || 'Outros'] = (porArea[r.area || 'Outros'] || 0) + 1;
  for (const r of am.filter(r => sitAmigo(r) !== 'Virou membro')) for (const n of lista(r.necs)) porArea[n] = (porArea[n] || 0) + 1;
  const areas = Object.entries(porArea).sort((a, b) => b[1] - a[1]);
  const maxA = Math.max(1, ...areas.map(a => a[1]));
  const dd = visM - visA;
  app().innerHTML = cab('Visão geral', `${DIAS[hoje.getDay()]}, ${hoje.getDate()} de ${MESES[m].toLowerCase()} de ${y}`) + avisoAbas() + `
  <div class="kpis">
    <a class="kpi" href="#g-membros"><span>Membros ativos</span><b>${ativos}</b><small>${mem.length} no cadastro</small></a>
    <a class="kpi" href="#g-amigos"><span>Visitantes em ${MESES[m].toLowerCase()}</span><b>${visM}</b><small>${dd === 0 ? 'igual a' : `<span class="${dd > 0 ? 'up' : 'dn'}">${dd > 0 ? '+' : '−'}${Math.abs(dd)}</span> em relação a`} ${MESES[pm].toLowerCase()}</small></a>
    ${finLiberado() ? `<a class="kpi" href="#g-fin"><span>Saldo de ${MESES[m].toLowerCase()}</span><b class="${f.saldo < 0 ? 'dn' : ''}">${brlC(f.saldo)}</b><small>${brlC(f.e)} entraram · ${brlC(f.s)} saíram</small></a>` : `<a class="kpi" href="#g-fin"><span>Financeiro</span><b>🔒</b><small>protegido por PIN</small></a>`}
    <a class="kpi" href="#g-agenda" id="kEv"><span>Próximos 7 dias</span><b>…</b><small>eventos na agenda</small></a>
  </div>
  <div class="g3">
    <section class="gcard"><h2>${IC.bolo}Aniversariantes da semana<span class="n">${anivs.length}</span></h2>
      ${anivs.length ? anivs.map(a => `<div class="li"><span class="av2">${esc(iniciais(a.r.nome))}</span><div class="tx"><b>${esc(a.r.nome)}</b><small>${a.d.getTime() === hoje.getTime() ? '<strong style="color:var(--pri)">Hoje!</strong>' : `${DIAS[a.d.getDay()]}, ${pad(a.d.getDate())}/${pad(a.d.getMonth()+1)}`}${a.idade ? ` · ${a.idade} anos` : ''}</small></div>${lnk(zap(a.r.whats, msgAniver(a.r.nome)), 'Parabéns')}</div>`).join('') : '<p class="vazio">Ninguém faz aniversário nos próximos 7 dias.</p>'}
      <a class="bl" href="#g-aniver" style="margin-top:8px">Ver o mês todo</a></section>
    <section class="gcard"><h2>${IC.coracao}Visitantes para contatar<span class="n">${contatar.length}</span></h2>
      ${contatar.length ? contatar.slice(0, 6).map(r => `<div class="li"><span class="av2">${esc(iniciais(r.nome))}</span><div class="tx"><b>${esc(r.nome)}</b><small>Visitou em ${fmtD(toDate(r.data)) || '—'}</small></div>${lnk(zap(r.whats, msgBoasVindas(r.nome)), 'Boas-vindas')}</div>`).join('') : '<p class="vazio">Todos os visitantes já receberam contato. 👏</p>'}
      <a class="bl" href="#g-amigos" style="margin-top:8px">Acompanhar visitantes</a></section>
    <section class="gcard"><h2>${IC.agenda}Próximos eventos</h2><div id="pEv" class="evl"><p class="vazio">Carregando a agenda…</p></div><a class="bl" href="#g-agenda" style="margin-top:8px">Abrir agenda</a></section>
  </div>
  <div class="g2">
    <section class="gcard"><h2>${IC.trilha}Trilha do Recomeço</h2><div class="barras">${FASES.map((f, i) => { const n = (db.abas.trilha || []).filter(r => faseIdx(r) === i && sitTrilha(r) !== 'Concluiu').length; const mxT = Math.max(1, ...FASES.map((_, j) => (db.abas.trilha || []).filter(r => faseIdx(r) === j && sitTrilha(r) !== 'Concluiu').length)); return `<div class="barra" style="--w:${n / mxT * 100}%;--c:#2a5bd7"><span>${esc(f)}</span><b>${n}</b><i></i></div>`; }).join('')}</div><a class="bl" href="#g-trilha" style="margin-top:12px">Abrir trilha</a></section>
    <section class="gcard"><h2>${IC.cuidado}Próximas visitas do Núcleo</h2>${(() => { const pv = (db.abas.visitas || []).filter(r => fold(r.sit || 'agendada') === 'agendada').sort((a, b) => (dataHora(a) || 0) - (dataHora(b) || 0)).slice(0, 4);
      return pv.length ? pv.map(r => { const d = dataHora(r); return `<div class="li"><div class="tx"><b>${esc(r.tipo || 'Visita')}: ${esc(r.pessoa)}</b><small>${d ? `${DIAS[d.getDay()]}, ${fmtD(d).slice(0,5)}` : ''}${r.hora ? ' · ' + esc(r.hora) : ''}${r.resp ? ' · ' + esc(r.resp) : ''}${d && d < hoje ? ' · <strong style="color:var(--warn)">atrasada</strong>' : ''}</small></div></div>`; }).join('') : '<p class="vazio">Nenhuma visita agendada.</p>'; })()}<a class="bl" href="#g-cuidado" style="margin-top:8px">Abrir Núcleo de cuidado</a></section>
  </div>
  <section class="gcard"><h2>${IC.oracao}Pedidos de oração por área<span class="n">${orando.length} pedidos ativos + necessidades dos cartões</span></h2>
    ${areas.length ? `<div class="barras">${areas.map(([a, n]) => `<div class="barra" style="--w:${n / maxA * 100}%;--c:#2a5bd7"><span>${esc(a)}</span><b>${n}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhum pedido ainda.</p>'}
    <a class="bl" href="#g-oracao" style="margin-top:12px">Ver pedidos</a></section>`;
  const fim = new Date(hoje); fim.setDate(fim.getDate() + 30);
  const es = await eventos(hoje, fim);
  if (st.v !== 'g-painel' || !$('pEv')) return;
  if (!es){ $('pEv').innerHTML = `<p class="vazio">${esc(ev.erro || 'Agenda indisponível.')}</p>`; $('kEv').querySelector('b').textContent = '—'; return; }
  const s7 = new Date(hoje); s7.setDate(s7.getDate() + 7);
  $('kEv').querySelector('b').textContent = es.filter(e => e.ini < s7).length;
  $('pEv').innerHTML = es.length ? es.slice(0, 5).map(itemEv).join('') : '<p class="vazio">Nenhum evento nos próximos 30 dias.</p>';
}
const itemEv = e => `<div class="li"><span class="dt"><b>${pad(e.ini.getDate())}</b><span>${MESES[e.ini.getMonth()].slice(0,3)}</span></span><div class="tx"><b>${esc(e.titulo)}</b><small>${DIAS[e.ini.getDay()]} · ${hora(e)}${e.local ? ' · ' + esc(e.local) : ''}</small></div></div>`;

/* MEMBRESIA */
function telaMembros(){
  const mem = db.abas.membros || [];
  const sts = [...new Set([...STATUS_MEMBRO, ...mem.map(r => r.status).filter(Boolean)])];
  const cont = s => mem.filter(r => fold(r.status || 'Ativo') === fold(s)).length;
  app().innerHTML = cab('Membresia', `${mem.length} pessoas no cadastro`, `<button class="btn pri" data-novo="membro">${IC.mais}Novo membro</button>`) + avisoAbas() + `
  <div class="flt"><input type="search" id="mBusca" placeholder="Buscar por nome, telefone ou ministério" value="${esc(st.busca)}" aria-label="Buscar membros">
    <select id="mMin" aria-label="Ministério"><option value="">Todos os ministérios</option>${todosMin().map(x => `<option${x === st.min ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
  <div class="row" role="group" aria-label="Status">${['Todos', ...sts].map(s => `<button class="chip" data-st="${esc(s)}" aria-pressed="${(st.status || 'Todos') === s}">${esc(s)} <span style="color:var(--mute)">${s === 'Todos' ? mem.length : cont(s)}</span></button>`).join('')}</div>
  <section class="gcard" style="padding:6px 8px"><div class="scroll"><table class="tb"><thead><tr><th>Nome</th><th>WhatsApp</th><th class="hm">Aniversário</th><th class="hm">Ministérios</th><th>Status</th></tr></thead><tbody id="mLista"></tbody></table></div></section>`;
  listaMembros();
  $('mBusca').oninput = e => { st.busca = e.target.value; listaMembros(); };
  $('mMin').onchange = e => { st.min = e.target.value; listaMembros(); };
}
function listaMembros(){
  const q = fold(st.busca);
  const l = (db.abas.membros || []).filter(r => (st.status === 'Todos' || !st.status || fold(r.status || 'Ativo') === fold(st.status))
    && (!st.min || lista(r.mins).includes(st.min))
    && (!q || fold([r.nome, r.whats, r.mins, r.email].join(' ')).includes(q) || String(r.whats).replace(/\D/g,'').includes(q.replace(/\D/g,'') || '¬')))
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  $('mLista').innerHTML = l.length ? l.map(r => { const n = toDate(r.nasc); return `<tr data-ed="membros:${r._aba}:${r._linha}"><td class="nm">${esc(r.nome)}</td><td>${r.whats ? `<a href="https://wa.me/${fone(r.whats)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(r.whats)}</a>` : '—'}</td><td class="hm">${n ? `${pad(n.getDate())}/${pad(n.getMonth()+1)}` : '—'}</td><td class="hm"><div class="tags">${lista(r.mins).map(x => `<span class="tag az">${esc(x)}</span>`).join('')}</div></td><td>${tagStatus(r.status)}</td></tr>`; }).join('')
    : `<tr><td colspan="5" class="vazio" style="text-align:center;padding:30px">Nenhum membro encontrado.</td></tr>`;
}

/* ANIVERSARIANTES */
function telaAniver(){
  const ini = new Date(st.y, st.m, 1), dias = new Date(st.y, st.m + 1, 0).getDate();
  const l = aniversariantes(ini, dias);
  app().innerHTML = cab('Aniversariantes', `${l.length} em ${MESES[st.m].toLowerCase()}`, mnav(`${MESES[st.m]} ${st.y}`)) + `
  <section class="gcard">${l.length ? l.map(a => { const hj = a.d.getTime() === hoje.getTime(); return `<div class="li"><span class="dt" style="width:52px;text-align:center;border-radius:12px;padding:6px 0;line-height:1.1;background:${hj ? 'var(--pri)' : 'var(--pri-s)'};color:${hj ? '#fff' : 'var(--pri)'}"><b style="display:block;font-size:20px;font-weight:800">${pad(a.d.getDate())}</b><span style="font-size:11.5px;font-weight:800;text-transform:uppercase">${DIAS[a.d.getDay()].slice(0,3)}</span></span><div class="tx"><b>${esc(a.r.nome)}</b><small>${hj ? '<strong style="color:var(--pri)">Hoje · </strong>' : ''}${a.idade ? `${a.idade} anos` : 'Idade não informada'}${a.r.mins ? ' · ' + esc(a.r.mins) : ''}</small></div>${lnk(zap(a.r.whats, msgAniver(a.r.nome)), 'Parabéns')}</div>`; }).join('')
    : '<p class="vazio">Nenhum aniversariante neste mês. Confira se a data de nascimento está preenchida na Membresia.</p>'}</section>`;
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
  app().innerHTML = cab('Amigos do coração', 'Visitantes que preencheram o cartão', `<button class="btn pri" data-novo="amigo">${IC.mais}Novo cartão</button>`) + avisoAbas() + `
  <div class="flt"><div class="seg" role="group" aria-label="Período">${[['mes','Mês'],['ano','Ano'],['tudo','Tudo']].map(([k, t]) => `<button data-per="${k}" aria-pressed="${st.amPer === k}">${t}</button>`).join('')}</div>${st.amPer !== 'tudo' ? (st.amPer === 'mes' ? mnav(`${MESES[st.m]} ${st.y}`) : `<div class="mnv" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${st.y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div>`) : ''}</div>
  <div class="funil" role="group" aria-label="Filtrar por acompanhamento">
    <button data-sit="" aria-pressed="${!st.amSit}"><b>${per.length}</b><span>Visitantes</span></button>
    ${SIT_AMIGO.map(s => `<button data-sit="${s}" aria-pressed="${st.amSit === s}"><b>${cnt(s)}</b><span>${{ 'Novo': 'Aguardando contato', 'Contatado': 'Já contatados', 'Voltou': 'Voltaram', 'Virou membro': 'Viraram membros' }[s]}</span></button>`).join('')}
  </div>
  <div class="g2 g21">
    <div class="vis">${l.length ? l.map(r => { const s = sitAmigo(r); return `<article class="gcard vc"><span class="av2" style="width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--pri-s);color:var(--pri)">${esc(iniciais(r.nome))}</span>
      <div><h3>${esc(r.nome)}</h3><p class="meta">Visitou em ${fmtD(toDate(r.data)) || '—'}${r.whats ? ' · ' + esc(r.whats) : ''}${r.como ? ' · conheceu por ' + esc(r.como) : ''}${fold(r.igreja) === 'sim' ? ` · frequenta ${esc(r.qual || 'outra igreja')}` : ''}${r.resp ? ' · contato: ' + esc(r.resp) : ''}</p>
      <div class="tags">${lista(r.necs).map(n => `<span class="tag">${esc(n)}</span>`).join('')}</div>${r.obs ? `<p class="note" style="margin-top:8px">${esc(r.obs)}</p>` : ''}</div>
      <div class="acs"><select data-sitsel="${esc(r._aba)}:${r._linha}" aria-label="Acompanhamento de ${esc(r.nome)}">${SIT_AMIGO.map(x => `<option${x === s ? ' selected' : ''}>${x}</option>`).join('')}</select>
      ${lnk(zap(r.whats, msgBoasVindas(r.nome)), 'WhatsApp')}${s !== 'Virou membro' ? `<button class="bl" data-membro="${esc(r._aba)}:${r._linha}">Tornar membro</button>` : ''}<button class="bl" data-ed="amigos:${esc(r._aba)}:${r._linha}">Editar</button></div></article>`; }).join('')
      : `<div class="gcard vazio">Nenhum visitante ${st.amSit ? 'nessa etapa ' : ''}neste período.</div>`}</div>
    <div class="vis">
      <section class="gcard"><h2>Como conheceram a igreja</h2>${comoL.length ? `<div class="barras">${comoL.map(([c, n]) => `<div class="barra" style="--w:${n / maxC * 100}%;--c:#2a5bd7"><span>${esc(c)}</span><b>${n}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Sem dados no período.</p>'}</section>
      <section class="gcard"><h2>Cartão pelo celular</h2><p class="note">${temForm ? 'As respostas do Formulário Google já aparecem aqui junto com os cartões digitados.' : 'Dá para trocar o cartão de papel por um Formulário Google com as mesmas perguntas, ligado a esta planilha. As respostas aparecem aqui sozinhas. Veja como em Configurar.'}</p></section>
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
  <div class="row" role="group" aria-label="Área">${['', ...areas].map(a => `<button class="chip" data-ar="${esc(a)}" aria-pressed="${st.orArea === a}">${esc(a || 'Todas')}</button>`).join('')}</div>
  <div class="g2">${lst.length ? lst.map(([a, g]) => `<section class="gcard"><h2>${esc(a)}<span class="n">${g.p.filter(r => fold(r.sit) !== 'respondido').length} orando · ${g.v.length} do cartão</span></h2>
    ${g.p.sort((x, y) => (toDate(y.data) || 0) - (toDate(x.data) || 0)).map(r => { const resp = fold(r.sit) === 'respondido'; return `<div class="li"><div class="tx"><b style="white-space:normal">${esc(r.pedido)}</b><small>${esc(r.nome || 'Anônimo')} · ${fmtD(toDate(r.data)) || ''}</small></div>${resp ? '<span class="tag ok">Respondido 🙌</span>' : `<button class="bl" data-resp="${esc(r._aba)}:${r._linha}">Respondido</button>`}<button class="bl" data-ed="oracao:${esc(r._aba)}:${r._linha}" aria-label="Editar">Editar</button></div>`; }).join('')}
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
  app().innerHTML = cab('Relatório financeiro', `Resumo de ${y}${com.length ? ` · ${com.length} ${com.length > 1 ? 'meses' : 'mês'} com lançamentos` : ''}`, `${segFin()}<div class="mnv noprint" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div><button class="btn noprint" id="fImp">${IC.planilha}Importar PDF</button><button class="btn noprint" id="fPrint">${IC.print}Imprimir</button><button class="btn noprint" data-bloq>Bloquear</button>`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Entradas no ano</span><b>${brl(E)}</b><small>${com.length ? `janeiro a ${ultM}` : 'nenhum lançamento'}</small></div>
    <div class="kpi"><span>Saídas no ano</span><b>${brl(S)}</b><small>${sai.length} lançamentos</small></div>
    <div class="kpi"><span>Saldo do ano</span><b class="${E - S < 0 ? 'dn' : ''}">${brl(E - S)}</b><small>entradas menos saídas</small></div>
    <div class="kpi"><span>Média mensal</span><b>${brl(com.length ? E / com.length : 0)}</b><small>de entradas · saídas ${brl(com.length ? S / com.length : 0)}</small></div>
  </div>
  <section class="gcard"><h2>Entradas e saídas em ${y}</h2><div class="lg"><span><i style="--c:#2a5bd7"></i>Entradas</span><span><i style="--c:#e07b39"></i>Saídas</span></div><div class="chart" id="fChart">${grafico(meses)}<div class="tip" id="fTip"></div></div><p class="note" style="margin:6px 0 0">Toque num mês para ver o detalhe.</p></section>
  <section class="gcard"><h2>De onde vêm as entradas<span class="n">${brl(E)}</span></h2>${comp.length ? `<div class="barras">${comp.map(c => `<div class="barra" style="--w:${c.p}%;--c:#2a5bd7"><span>${c.k}</span><b>${brl(c.v)} <small class="note">${pc(c.p)}</small></b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhuma entrada neste ano.</p>'}</section>
  <div class="g2">
    <section class="gcard"><h2>Principais entradas</h2>${te.length ? `<div class="barras">${te.map(g => bar(g, '#2a5bd7')).join('')}</div>` : '<p class="vazio">Nenhuma entrada neste ano.</p>'}</section>
    <section class="gcard"><h2>Principais gastos</h2>${ts.length ? `<div class="barras">${ts.map(g => bar(g, '#e07b39')).join('')}</div>` : '<p class="vazio">Nenhuma saída neste ano.</p>'}</section>
  </div>
  ${secaoDizimistas(y)}
  <section class="gcard" style="padding:6px 8px"><div class="scroll"><table class="tb"><thead><tr><th>Mês</th><th class="num">Dízimos</th><th class="num hm">Ofertas e outras</th><th class="num">Entradas</th><th class="num">Saídas</th><th class="num">Saldo</th></tr></thead><tbody>
    ${meses.map(x => x.l.length ? `<tr data-fm="${x.m}" style="cursor:pointer"><td class="nm">${MESES[x.m]}</td><td class="num">${brl(dz(x))}</td><td class="num hm">${brl(of(x))}</td><td class="num">${brl(x.e)}</td><td class="num">${brl(x.s)}</td><td class="num ${x.saldo < 0 ? 'dn' : 'up'}">${brl(x.saldo)}</td></tr>` : `<tr><td class="nm">${MESES[x.m]}</td><td colspan="5" class="note">sem lançamentos</td></tr>`).join('')}
    <tr style="font-weight:800"><td>Total</td><td class="num">${brl(meses.reduce((s, x) => s + dz(x), 0))}</td><td class="num hm">${brl(meses.reduce((s, x) => s + of(x), 0))}</td><td class="num">${brl(E)}</td><td class="num">${brl(S)}</td><td class="num ${E - S < 0 ? 'dn' : 'up'}">${brl(E - S)}</td></tr>
  </tbody></table></div></section>`;
  $('fPrint').onclick = () => print();
  $('fImp').onclick = abrirImport;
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
  const pontos = g => meses.map(m => `<i title="${MESES[m]}" style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:3px;background:${g.ms.has(m) ? '#2a5bd7' : 'var(--pill)'}"></i>`).join('');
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
const PUB = () => `https://sheets.googleapis.com/v4/spreadsheets/${typeof PLANILHA_ID !== 'undefined' ? PLANILHA_ID : ''}`;
async function lerPessoasPub(){
  if (DEMO) return [['Nome'], ['Ana Paula'], ['Bruno'], ['Carla'], ['Diego'], ['Fábio']];
  /* A planilha da escala é pública: lê do mesmo jeito que o site (sem depender da conta logada ter acesso a ela). */
  if (typeof lerAba === 'function'){ try { return (await lerAba('Pessoas')).map(r => [r[0] || '']); } catch (e) {} }
  const j = await gf(`${PUB()}/values/${rng('Pessoas', 'A1:A')}`); return j.values || [];
}
async function telaAcesso(){
  app().innerHTML = cab('PINs da escala') + `<div class="carreg">Lendo a lista de pessoas da escala…</div>`;
  let pub; try { pub = await lerPessoasPub(); } catch (e) { app().innerHTML = cab('PINs da escala') + `<div class="aviso">Não consegui ler a aba Pessoas da planilha da escala (${esc(e.message || 'erro')}).</div>`; return; }
  const nomes = pub.slice(1).map(r => String(r[0] || '').trim()).filter(Boolean);
  const pins = new Map((db.abas.pins || []).filter(r => r.hash).map(r => [fold(r.nome), r]));
  const n = nomes.filter(x => pins.has(fold(x))).length;
  const urlOk = typeof PIN_URL !== 'undefined' && PIN_URL;
  app().innerHTML = cab('PINs da escala', `${n} de ${nomes.length} pessoas já criaram o PIN`) + (urlOk ? '' : `<div class="aviso">O PIN ainda não está ligado no site. Falta publicar o Apps Script da igreja e colocar o endereço dele no site.</div>`) + `
  <section class="gcard"><p class="note" style="margin:0">No primeiro acesso, cada pessoa escolhe o nome e cria um PIN de 4 números. Depois o celular lembra. Se alguém esquecer o PIN ou escolher o nome errado, toque em <b>Zerar</b>: no próximo acesso a pessoa cria um novo.
  Para incluir alguém, adicione o nome na aba <b>Pessoas</b> da planilha da escala.</p></section>
  <section class="gcard" style="padding:6px 8px"><div class="scroll"><table class="tb"><thead><tr><th>Nome na escala</th><th>PIN</th><th></th></tr></thead><tbody>
    ${nomes.map(x => { const r = pins.get(fold(x)); return `<tr><td class="nm">${esc(x)}</td><td>${r ? `<span class="tag ok">criado${toDate(r.criado) ? ' em ' + fmtD(toDate(r.criado)) : ''}</span>` : '<span class="tag cz">ainda não criou</span>'}</td><td style="text-align:right">${r ? `<button class="bl" data-zerar="${esc(r._aba)}:${r._linha}">Zerar</button>` : ''}</td></tr>`; }).join('')}
  </tbody></table></div></section>`;
  app().querySelectorAll('[data-zerar]').forEach(b => b.onclick = async () => {
    const r = acharA(b.dataset.zerar); if (!r) return; b.disabled = true; b.textContent = 'Zerando…';
    try { await api.apagar(r._sid, r._linha); await carregar(true); toast(`PIN de ${r.nome} zerado.`); telaAcesso(); }
    catch (e) { toast('Não zerou: ' + e.message); b.disabled = false; b.textContent = 'Zerar'; }
  });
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
  app().innerHTML = cab('Relatório financeiro', `${MESES[m]} de ${y}`, `${segFin()}${mnav(`${MESES[m]} ${y}`)}<button class="btn noprint" id="fImp">${IC.planilha}Importar PDF</button><button class="btn noprint" data-novo="saida">${IC.mais}Saída</button><button class="btn pri noprint" data-novo="entrada">${IC.mais}Entrada</button><button class="btn noprint" id="fPrint">${IC.print}Imprimir</button><button class="btn noprint" data-bloq>Bloquear</button>`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Entradas</span><b>${brl(f.e)}</b><small>${dif(f.e, a.e) || `${f.ent.length} lançamentos`}</small></div>
    <div class="kpi"><span>Saídas</span><b>${brl(f.s)}</b><small>${dif(f.s, a.s, true) || `${f.sai.length} lançamentos`}</small></div>
    <div class="kpi"><span>Saldo do mês</span><b class="${f.saldo < 0 ? 'dn' : ''}">${brl(f.saldo)}</b><small>${MESES[pm]}: ${brl(a.saldo)}</small></div>
    <div class="kpi"><span>Acumulado em ${y}</span><b class="${anoAc < 0 ? 'dn' : ''}">${brl(anoAc)}</b><small>de janeiro a ${MESES[m].toLowerCase()}</small></div>
  </div>
  <section class="gcard"><h2>Últimos 12 meses</h2><div class="lg"><span><i style="--c:#2a5bd7"></i>Entradas</span><span><i style="--c:#e07b39"></i>Saídas</span></div><div class="chart" id="fChart">${grafico(serie)}<div class="tip" id="fTip"></div></div></section>
  <div class="g2">
    <section class="gcard"><h2>Entradas por categoria<span class="n">${brl(f.e)}</span></h2>${ce.length ? `<div class="barras">${ce.map(([c, v]) => `<div class="barra" style="--w:${v / mx * 100}%;--c:#2a5bd7"><span>${esc(c)}</span><b>${brl(v)}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhuma entrada neste mês.</p>'}</section>
    <section class="gcard"><h2>Saídas por categoria<span class="n">${brl(f.s)}</span></h2>${cs.length ? `<div class="barras">${cs.map(([c, v]) => `<div class="barra" style="--w:${v / mx * 100}%;--c:#e07b39"><span>${esc(c)}</span><b>${brl(v)}</b><i></i></div>`).join('')}</div>` : '<p class="vazio">Nenhuma saída neste mês.</p>'}</section>
  </div>
  <section class="gcard" style="padding:6px 8px"><div class="scroll"><table class="tb"><thead><tr><th>Data</th><th>Descrição</th><th class="hm">Categoria</th><th class="hm">Forma</th><th class="num">Valor</th></tr></thead><tbody>
    ${linhas.length ? linhas.map(r => { const s = /^s/i.test(fold(r.tipo)), tr = /^t/i.test(fold(r.tipo)); return `<tr data-ed="fin:${esc(r._aba)}:${r._linha}"><td>${fmtD(toDate(r.data)).slice(0,5)}</td><td class="nm">${esc(r.desc || r.cat)}</td><td class="hm">${esc(r.cat)}</td><td class="hm">${esc(r.forma || (r.conta ? 'Conta ' + r.conta : ''))}</td><td class="num ${tr ? '' : s ? 'dn' : 'up'}">${tr ? '⇄' : s ? '−' : '+'} ${brl(toNum(r.valor))}</td></tr>`; }).join('')
    : `<tr><td colspan="5" class="vazio" style="text-align:center;padding:30px">Nenhum lançamento em ${MESES[m].toLowerCase()}.</td></tr>`}
  </tbody></table></div></section>`;
  $('fPrint').onclick = () => print();
  $('fImp').onclick = abrirImport;
  const ch = $('fChart'), tip = $('fTip');
  ch.onpointermove = e => { const g = e.target.closest('[data-i]'); if (!g){ tip.classList.remove('on'); return; } const s = serie[+g.dataset.i], b = ch.getBoundingClientRect();
    tip.innerHTML = `<b>${MESES[s.m]} ${s.y}</b><br>Entradas: ${brl(s.e)}<br>Saídas: ${brl(s.s)}<br>Saldo: ${brl(s.saldo)}`; tip.style.left = Math.min(Math.max(e.clientX - b.left, 90), b.width - 90) + 'px'; tip.style.top = (e.clientY - b.top - 12) + 'px'; tip.classList.add('on'); };
  ch.onpointerleave = () => tip.classList.remove('on');
  ch.onclick = e => { const g = e.target.closest('[data-i]'); if (g){ const s = serie[+g.dataset.i]; st.y = s.y; st.m = s.m; render(); } };
}
function grafico(serie){
  const W = 760, H = 240, L = 52, B = 26, T = 8, pw = (W - L) / serie.length, bw = Math.min(16, pw / 2 - 4);
  const mx = Math.max(1, ...serie.map(s => Math.max(s.e, s.s)));
  const passo = [100, 200, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000].find(p => mx / p <= 4) || Math.ceil(mx / 4);
  const topo = Math.ceil(mx / passo) * passo, yv = v => T + (H - B - T) * (1 - v / topo);
  const bar = (x, v, c) => { if (v <= 0) return ''; const y0 = yv(v), h = H - B - y0, r = Math.min(4, h); return `<path d="M${x},${H - B} V${y0 + r} q0,-${r} ${r},-${r} h${bw - 2*r} q${r},0 ${r},${r} V${H - B} Z" fill="${c}"/>`; };
  let g = '';
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${L}" x2="${W}" y1="${yv(v)}" y2="${yv(v)}" stroke="#eee5dc"/><text x="${L - 8}" y="${yv(v) + 4}" text-anchor="end" font-size="11" fill="#6b6f80">${v >= 1000 ? (v/1000).toLocaleString('pt-BR') + ' mil' : v}</text>`;
  serie.forEach((s, i) => { const cx = L + pw * i + pw / 2, sel = st.finModo !== 'ano' && s.y === st.y && s.m === st.m;
    g += `<g data-i="${i}" style="cursor:pointer"><rect x="${L + pw * i}" y="${T}" width="${pw}" height="${H - T}" fill="${sel ? '#e8ecf6' : 'transparent'}" rx="8"/>${bar(cx - bw - 1, s.e, '#2a5bd7')}${bar(cx + 1, s.s, '#e07b39')}<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="${sel ? 800 : 600}" fill="${sel ? '#1a2238' : '#6b6f80'}">${MESES[s.m].slice(0,3)}</text></g>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Entradas e saídas dos últimos 12 meses">${g}</svg>`;
}

/* ---------- FREQUÊNCIA, TRILHA DO RECOMEÇO, NÚCLEO DE CUIDADO ---------- */
const grupoCulto = r => { const f = fold(r.culto), d = toDate(r.data); if (f.includes('quarta') || d?.getDay() === 3) return 'Quarta'; if (f.includes('domingo') || f.includes('celebra') || f.includes('ceia') || d?.getDay() === 0) return 'Domingo'; return 'Outros'; };
const media = a => a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : 0;

function formFreq(r){
  const d = hoje.getDay();
  formulario({ titulo: r ? 'Editar registro' : 'Registrar culto', valores: r || { data: fmtD(hoje), culto: d === 3 ? 'Quarta' : 'Domingo - Celebração' },
    campos: [ { k: 'data', l: 'Data', t: 'date', req: 1, meia: 1 }, { k: 'culto', l: 'Culto', list: ['Domingo - Celebração', 'Quarta', 'Ceia', 'Evento especial'], meia: 1 },
      { k: 'adu', l: 'Adultos', t: 'num', meia: 1 }, { k: 'cri', l: 'Crianças / adolescentes', t: 'num', meia: 1 },
      { k: 'beb', l: 'Bebês', t: 'num', meia: 1 }, { k: 'vis', l: 'Visitantes', t: 'num', meia: 1 },
      { k: 'pres', l: 'Total (se vazio, soma adultos + crianças + bebês)', t: 'num' }, { k: 'obs', l: 'Observações', t: 'area' } ],
    onSalvar: async o => { const soma = ['adu','cri','beb'].reduce((s, c) => s + (o[c] === '' ? 0 : toNum(o[c])), 0);
      if (o.pres === '' || o.pres == null){ if (!soma) throw new Error('Informe os adultos, as crianças e os bebês, ou o total.'); o.pres = soma; }
      await salvar('freq', r, o); toast('Frequência registrada.'); }, onApagar: r && apagarReg(r) });
}
function telaFreq(){
  const y = st.y, l = (db.abas.freq || []).filter(r => toDate(r.data)?.getFullYear() === y).sort((a, b) => toDate(b.data) - toDate(a.data));
  const dom = l.filter(r => grupoCulto(r) === 'Domingo'), qua = l.filter(r => grupoCulto(r) === 'Quarta');
  const ult = l[0], totVis = l.reduce((s, r) => s + toNum(r.vis), 0);
  const serie = MESES.map((_, m) => { const lm = l.filter(r => toDate(r.data).getMonth() === m);
    return { m, d: media(lm.filter(r => grupoCulto(r) === 'Domingo').map(r => toNum(r.pres))), q: media(lm.filter(r => grupoCulto(r) === 'Quarta').map(r => toNum(r.pres))), v: lm.reduce((s, r) => s + toNum(r.vis), 0), n: lm.length }; });
  app().innerHTML = cab('Frequência dos cultos', `${l.length} cultos registrados em ${y}`, `<div class="mnv" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div><button class="btn pri" data-novo="freq">${IC.mais}Registrar culto</button>`) + avisoAbas() + `
  <div class="kpis">
    <div class="kpi"><span>Média aos domingos</span><b>${media(dom.map(r => toNum(r.pres)))}</b><small>${dom.length} cultos</small></div>
    <div class="kpi"><span>Média às quartas</span><b>${media(qua.map(r => toNum(r.pres)))}</b><small>${qua.length} cultos</small></div>
    <div class="kpi"><span>Visitantes no ano</span><b>${totVis}</b><small>contados nos cultos</small></div>
    <div class="kpi"><span>Último culto</span><b>${ult ? toNum(ult.pres) : '—'}</b><small>${ult ? `${fmtD(toDate(ult.data)).slice(0,5)} · ${esc(ult.culto || grupoCulto(ult))}` : 'nenhum registro'}</small></div>
  </div>
  <section class="gcard"><h2>Média de presentes por mês</h2><div class="lg"><span><i style="--c:#2a5bd7"></i>Domingo</span><span><i style="--c:#e07b39"></i>Quarta</span></div><div class="chart" id="frChart">${graficoFreq(serie)}<div class="tip" id="frTip"></div></div></section>
  <section class="gcard" style="padding:6px 8px"><div class="scroll"><table class="tb"><thead><tr><th>Data</th><th>Culto</th><th class="num">Presentes</th><th class="num hm">Adultos</th><th class="num hm">Crianças</th><th class="num hm">Bebês</th><th class="num">Visitantes</th><th class="hm">Observações</th></tr></thead><tbody>
    ${l.length ? l.map(r => `<tr data-ed="freq:${esc(r._aba)}:${r._linha}"><td>${fmtD(toDate(r.data))}</td><td class="nm">${esc(r.culto || grupoCulto(r))}</td><td class="num">${toNum(r.pres)}</td>${['adu','cri','beb'].map(c => `<td class="num hm">${r[c] === '' || r[c] == null ? '—' : toNum(r[c])}</td>`).join('')}<td class="num">${r.vis === '' || r.vis == null ? '—' : toNum(r.vis)}</td><td class="hm">${esc(r.obs)}</td></tr>`).join('')
    : `<tr><td colspan="8" class="vazio" style="text-align:center;padding:30px">Nenhum culto registrado em ${y}. Toque em “Registrar culto” depois de cada culto.</td></tr>`}
  </tbody></table></div></section>`;
  const ch = $('frChart'), tip = $('frTip');
  ch.onpointermove = e => { const g = e.target.closest('[data-i]'); if (!g){ tip.classList.remove('on'); return; } const s = serie[+g.dataset.i], b = ch.getBoundingClientRect();
    tip.innerHTML = `<b>${MESES[s.m]} ${y}</b><br>Domingo: ${s.d || '—'}<br>Quarta: ${s.q || '—'}<br>Visitantes: ${s.v}`; tip.style.left = Math.min(Math.max(e.clientX - b.left, 80), b.width - 80) + 'px'; tip.style.top = (e.clientY - b.top - 12) + 'px'; tip.classList.add('on'); };
  ch.onpointerleave = () => tip.classList.remove('on');
}
function graficoFreq(serie){
  const W = 760, H = 220, L = 40, B = 26, T = 8, pw = (W - L) / 12, bw = Math.min(16, pw / 2 - 4);
  const mx = Math.max(10, ...serie.map(s => Math.max(s.d, s.q)));
  const passo = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(p => mx / p <= 4) || Math.ceil(mx / 4);
  const topo = Math.ceil(mx / passo) * passo, yv = v => T + (H - B - T) * (1 - v / topo);
  const bar = (x, v, c) => { if (v <= 0) return ''; const y0 = yv(v), h = H - B - y0, r = Math.min(4, h); return `<path d="M${x},${H - B} V${y0 + r} q0,-${r} ${r},-${r} h${bw - 2*r} q${r},0 ${r},${r} V${H - B} Z" fill="${c}"/>`; };
  let g = '';
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${L}" x2="${W}" y1="${yv(v)}" y2="${yv(v)}" stroke="#eee5dc"/><text x="${L - 8}" y="${yv(v) + 4}" text-anchor="end" font-size="11" fill="#6b6f80">${v}</text>`;
  serie.forEach((s, i) => { const cx = L + pw * i + pw / 2;
    g += `<g data-i="${i}"><rect x="${L + pw * i}" y="${T}" width="${pw}" height="${H - T}" fill="transparent"/>${bar(cx - bw - 1, s.d, '#2a5bd7')}${bar(cx + 1, s.q, '#e07b39')}<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#6b6f80">${MESES[s.m].slice(0,3)}</text></g>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Média de presentes por mês, domingos e quartas">${g}</svg>`;
}

/* TRILHA DO RECOMEÇO */
const FASES = ['Café de boas-vindas', 'Primeiros passos', 'Oficina da alma', '4ª fase (a definir)'];
const faseIdx = r => { const f = fold(r.fase); const i = FASES.findIndex(x => fold(x) === f || f.startsWith(fold(x).slice(0, 6))); return i < 0 ? 0 : i; };
const sitTrilha = r => ['Convidado', 'Participando', 'Concluiu'].find(s => fold(s) === fold(r.sit)) || 'Convidado';
const msgTrilha = (n, i) => `Olá, ${primeiro(n)}! Aqui é da ${cfg('IGREJA') || 'igreja'}. ` + [
  'Queremos te convidar para o nosso Café de boas-vindas, um momento para você conhecer os pastores e a nossa família. Posso te passar a data?',
  'Queremos te convidar para o Primeiros passos, nossas aulas de discipulado. Posso te passar as datas?',
  'Queremos te convidar para a Oficina da alma, encontros de cuidado e restauração. Posso te passar as datas?',
  `Queremos te convidar para a próxima etapa da Trilha do Recomeço. Posso te passar as datas?`][i];
function formTrilha(r, pre){
  formulario({ titulo: r ? 'Editar participante' : 'Adicionar à Trilha do Recomeço', valores: r || pre || { fase: FASES[0], sit: 'Convidado', origem: 'Visitante', inicio: fmtD(hoje) },
    campos: [ { k: 'nome', l: 'Nome', req: 1, list: [...nomesMembros(), ...(db.abas.amigos || []).map(a => String(a.nome))] }, { k: 'whats', l: 'WhatsApp', t: 'tel', meia: 1 }, { k: 'origem', l: 'Origem', t: 'select', o: ['Visitante', 'Membro'], meia: 1 },
      { k: 'fase', l: 'Fase', t: 'select', o: FASES, meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Convidado', 'Participando', 'Concluiu'], meia: 1 },
      { k: 'inicio', l: 'Início', t: 'date', meia: 1 }, { k: 'resp', l: 'Responsável', list: nomesMembros(), meia: 1 }, { k: 'obs', l: 'Observações', t: 'area' } ],
    onSalvar: async o => { await salvar('trilha', r, o); toast(r ? 'Participante atualizado.' : 'Adicionado à trilha.'); }, onApagar: r && apagarReg(r) });
}
function telaTrilha(){
  const tr = db.abas.trilha || [];
  const naTrilha = new Set(tr.map(r => fold(r.nome)));
  const pend = (db.abas.amigos || []).filter(a => sitAmigo(a) !== 'Virou membro' && a.nome && !naTrilha.has(fold(a.nome)));
  app().innerHTML = cab('Trilha do Recomeço', `${tr.filter(r => !(faseIdx(r) === FASES.length - 1 && sitTrilha(r) === 'Concluiu')).length} pessoas na trilha`, `<a class="btn" href="#programas">Página pública</a><button class="btn pri" data-novo="trilha">${IC.mais}Adicionar pessoa</button>`) + avisoAbas() + `
  ${pend.length ? `<section class="gcard"><h2>${IC.coracao}Visitantes ainda não convidados para o café<span class="n">${pend.length}</span></h2>${pend.slice(0, 8).map(a => `<div class="li"><span class="av2">${esc(iniciais(a.nome))}</span><div class="tx"><b>${esc(a.nome)}</b><small>Visitou em ${fmtD(toDate(a.data)) || '—'} · ${esc(sitAmigo(a))}</small></div>${lnk(zap(a.whats, msgTrilha(a.nome, 0)), 'Convite')}<button class="bl" data-conv="${esc(a._aba)}:${a._linha}">Marcar convidado</button></div>`).join('')}${pend.length > 8 ? `<p class="note" style="margin-top:8px">+ ${pend.length - 8} visitantes</p>` : ''}</section>` : ''}
  <div class="kanban">${FASES.map((f, i) => { const l = tr.filter(r => faseIdx(r) === i).sort((a, b) => ['Participando', 'Convidado', 'Concluiu'].indexOf(sitTrilha(a)) - ['Participando', 'Convidado', 'Concluiu'].indexOf(sitTrilha(b)));
    return `<section class="gcard kb"><h2><span class="fn">${i + 1}</span>${esc(f)}<span class="n">${l.length}</span></h2>${l.length ? l.map(r => { const s = sitTrilha(r);
      return `<article class="kc"><div class="row" style="justify-content:space-between;gap:6px"><b>${esc(r.nome)}</b><span class="tag ${{ Convidado: 'am', Participando: 'az', Concluiu: 'ok' }[s]}">${s}</span></div><small>${esc(r.origem || 'Visitante')}${r.resp ? ' · ' + esc(r.resp) : ''}</small>
      <div class="row" style="margin-top:8px;gap:6px">${s !== 'Participando' && s !== 'Concluiu' ? `<button class="bl" data-tsit="${esc(r._aba)}:${r._linha}" data-v="Participando">Participando</button>` : ''}${s !== 'Concluiu' ? `<button class="bl" data-tsit="${esc(r._aba)}:${r._linha}" data-v="Concluiu">Concluiu</button>` : (i < FASES.length - 1 ? `<button class="btn pri" style="min-height:40px" data-tav="${esc(r._aba)}:${r._linha}">Próxima fase ›</button>` : '')}${lnk(zap(r.whats, msgTrilha(r.nome, i)), '', 'bz')}<button class="bl" data-ed="trilha:${esc(r._aba)}:${r._linha}">Editar</button></div></article>`; }).join('') : '<p class="vazio">Ninguém nesta fase.</p>'}</section>`; }).join('')}</div>
  <p class="note">A 4ª fase ainda está sem nome. Quando definir, troque o nome na lista da aba “Trilha do Recomeço” e na aba “Programas” da planilha da escala.</p>`;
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
  const itemV = r => { const d = dataHora(r), at = d && d < hoje; return `<div class="li"><span class="dt" style="width:52px;text-align:center;border-radius:12px;padding:6px 0;line-height:1.1;background:${at ? 'var(--warn-s)' : 'var(--pri-s)'};color:${at ? 'var(--warn)' : 'var(--pri)'}"><b style="display:block;font-size:20px;font-weight:800">${d ? pad(d.getDate()) : '?'}</b><span style="font-size:11.5px;font-weight:800;text-transform:uppercase">${d ? MESES[d.getMonth()].slice(0,3) : ''}</span></span>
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
  app().innerHTML = cab('Agenda', ano ? `Planejamento de ${y}` : `${MESES[m]} de ${y}`, `<div class="seg" role="group" aria-label="Visão"><button data-ag="mes" aria-pressed="${!ano}">Mês</button><button data-ag="ano" aria-pressed="${ano}">Ano</button></div>${ano ? `<div class="mnv" data-mnv="ano"><button data-mv="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button data-mv="12" aria-label="Próximo ano">›</button></div>` : mnav(`${MESES[m]} ${y}`)}${lnk(novoEvento(), 'Novo evento', 'btn pri', IC.mais)}${lnk(abrirAgenda(), 'Google Agenda', 'btn', IC.ext)}`) + `<div id="agC" class="carreg">Carregando a agenda…</div>`;
  const es = await eventos(ini, fim);
  if (st.v !== 'g-agenda' || !$('agC')) return;
  const c = $('agC'); c.className = '';
  if (!es){ c.innerHTML = `<div class="aviso vm">${esc(ev.erro)}</div>`; return; }
  if (ano){
    c.innerHTML = `<div class="ano">${MESES.map((nm, i) => { const l = es.filter(e => e.ini.getMonth() === i); const esp = l.filter(e => !/^culto/i.test(fold(e.titulo)));
      return `<section class="gcard"><h3><a href="#" data-irmes="${i}" style="color:inherit;text-decoration:none">${nm}</a><span class="note">${l.length} eventos</span></h3><ul>${(esp.length ? esp : l).slice(0, 8).map(e => `<li><b>${pad(e.ini.getDate())}</b><span>${esc(e.titulo)}</span></li>`).join('') || '<li class="note">Nada marcado.</li>'}${(esp.length ? esp : l).length > 8 ? `<li class="note">+ ${(esp.length ? esp : l).length - 8} eventos</li>` : ''}</ul>${esp.length && esp.length < l.length ? `<p class="note" style="margin-top:6px">+ ${l.length - esp.length} cultos regulares</p>` : ''}</section>`; }).join('')}</div>`;
    return;
  }
  const pri = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  let cel = DIAS.map(d => `<div class="dh">${d.slice(0,3)}</div>`).join('');
  for (let k = 0; k < 42; k++){
    const d = new Date(pri); d.setDate(pri.getDate() + k);
    if (k >= 35 && d.getMonth() !== m) break;
    const l = es.filter(e => e.ini.getFullYear() === d.getFullYear() && e.ini.getMonth() === d.getMonth() && e.ini.getDate() === d.getDate());
    cel += `<div class="dc${d.getMonth() !== m ? ' fora' : ''}${d.getTime() === hoje.getTime() ? ' hj' : ''}"><span class="dn2">${d.getDate()}</span>${l.map(e => `<a class="ev${e.dia ? ' dia' : ''}" href="${esc(e.link)}" target="_blank" rel="noopener" title="${esc(e.titulo)} · ${hora(e)}">${e.dia ? '' : hora(e) + ' '}${esc(e.titulo)}</a>`).join('')}</div>`;
  }
  c.innerHTML = `<section class="gcard" style="padding:10px"><div class="cal">${cel}</div></section>
    <section class="gcard"><h2>Eventos de ${MESES[m].toLowerCase()}<span class="n">${es.length}</span></h2><div class="evl">${es.length ? es.map(itemEv).join('') : '<p class="vazio">Nada marcado neste mês.</p>'}</div></section>`;
}

/* CONFIGURAR */
function telaConfig(){
  const v = k => esc(local[k] || CONFIG[k] || '');
  const origem = location.origin;
  app().innerHTML = cab('Configurar', 'Ligação com o Google. Feito uma vez só.') + `
  ${DEMO ? '<div class="aviso">Você está no modo demonstração, com dados fictícios. Para usar os dados reais, abra o endereço sem <code>?demo</code>.</div>' : ''}
  <form class="gcard frm" id="cfgF" style="padding:20px">
    <label>Link da planilha privada da gestão<input name="GESTAO_ID" value="${v('GESTAO_ID')}" placeholder="https://docs.google.com/spreadsheets/d/…"></label>
    <label>ID do cliente Google (OAuth)<input name="CLIENT_ID" value="${v('CLIENT_ID')}" placeholder="123456-abc.apps.googleusercontent.com"></label>
    <label>ID do Google Agenda da igreja<input name="AGENDA_ID" value="${v('AGENDA_ID')}" placeholder="Vazio = agenda principal de quem entrou"></label>
    <label>Nome da igreja (para as mensagens)<input name="IGREJA" value="${v('IGREJA')}" placeholder="Ex.: Igreja Engenho"></label>
    <div class="bt"><button class="btn pri" type="submit">Salvar neste aparelho</button></div>
    <p class="note">Isso fica salvo só neste aparelho. Para valer em todos, peça para colocar os mesmos valores no topo do arquivo <code>gestao.js</code>.</p>
  </form>
  <section class="gcard"><h2>Como ligar o login Google</h2>
    <div class="passo"><b>1. Crie o projeto no Google Cloud</b><ol><li>Abra <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">console.cloud.google.com</a> com a sua conta e crie um projeto (ex.: “Gestão da igreja”).</li><li>Em <b>APIs e serviços › Biblioteca</b>, ative a <b>Google Sheets API</b> e a <b>Google Calendar API</b>.</li></ol></div>
    <div class="passo"><b>2. Tela de consentimento</b><ol><li>Em <b>APIs e serviços › Tela de consentimento OAuth</b> (Google Auth Platform), escolha <b>Externo</b> e preencha nome e e-mail.</li><li>Em <b>Público-alvo › Usuários de teste</b>, adicione o e-mail de cada administrador. Só esses e-mails conseguem entrar.</li></ol></div>
    <div class="passo"><b>3. ID do cliente</b><ol><li>Em <b>Clientes › Criar cliente</b>, tipo <b>Aplicativo da Web</b>.</li><li>Em <b>Origens JavaScript autorizadas</b>, coloque <code>${esc(origem)}</code> (e o domínio próprio, se tiver).</li><li>Copie o <b>ID do cliente</b> e cole no campo acima.</li></ol></div>
    <div class="passo"><b>4. Quem pode ver os dados</b><ol><li>Compartilhe a planilha da gestão só com os administradores, como Editor. Nunca use “Qualquer pessoa com o link”.</li><li>Na primeira entrada, o Google mostra “O Google não verificou este app”. Clique em <b>Avançado › Acessar</b>. É esperado num app de uso interno.</li></ol></div>
    <div class="passo"><b>5. Agenda (opcional)</b><ol><li>No Google Agenda, em <b>Configurações › (sua agenda) › Integrar agenda</b>, copie o <b>ID da agenda</b> e cole acima. Compartilhe essa agenda com os outros administradores.</li></ol></div>
    <div class="passo"><b>6. Cartão pelo celular (opcional)</b><ol><li>Crie um Formulário Google com as perguntas do cartão: Nome, Celular - WhatsApp, Pertence a alguma igreja?, Qual igreja?, Como conheceu a nossa igreja?, Áreas de maior necessidade.</li><li>Em <b>Respostas › Vincular ao Planilhas</b>, escolha a planilha da gestão. A aba “Respostas ao formulário” entra sozinha em Amigos do coração.</li></ol></div>
  </section>`;
  $('cfgF').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); const o = {};
    for (const [k, val] of fd) { let s = String(val).trim(); if (k === 'GESTAO_ID'){ const mm = s.match(/\/d\/([\w-]{20,})/); if (mm) s = mm[1]; } if (s) o[k] = s; }
    local = o; localStorage.setItem('gestao-cfg', JSON.stringify(o)); db.carregado = false; ev.cache.clear(); toast('Configuração salva.'); location.hash = '#g-painel'; };
}

/* ---------- render e rotas ---------- */
const TELAS = { 'g-painel': telaPainel, 'g-membros': telaMembros, 'g-aniver': telaAniver, 'g-amigos': telaAmigos, 'g-oracao': telaOracao, 'g-fin': telaFin, 'g-agenda': telaAgenda, 'g-config': telaConfig, 'g-freq': telaFreq, 'g-trilha': telaTrilha, 'g-cuidado': telaCuidado, 'g-acesso': telaAcesso };
async function render(){
  const h = location.hash.slice(1);
  const g = h.startsWith('g-');
  document.body.classList.toggle('gv', g);
  for (const a of document.querySelectorAll('#gSide a[data-h]')){ const on = a.dataset.h === h || (!g && a.dataset.h === 'inicio'); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
  $('gTit').textContent = g ? (NAV.find(n => n[0] === h)?.[1] || 'Configurar') : 'Escalas';
  $('gConta').textContent = DEMO ? 'Modo demonstração' : quem ? 'Conectado: ' + quem : '';
  $('gSair').querySelector('span').textContent = tok ? 'Sair da conta Google' : 'Sair do modo admin';
  const pid = cfg('GESTAO_ID'); $('gPlan').hidden = !pid || DEMO; $('gPlan').href = `https://docs.google.com/spreadsheets/d/${pid}/edit`;
  if (!g) return;
  st.v = TELAS[h] ? h : 'g-painel';
  if (st.v === 'g-config') return telaConfig();
  if (!logado()) return telaLogin();
  if (!db.carregado){
    app().innerHTML = `<div class="carreg">Abrindo os dados da gestão…</div>`;
    await carregar();
    if (!db.carregado) return telaErro();
  }
  if (st.v === 'g-fin' && !finLiberado()) return telaPin();
  await TELAS[st.v]();
  scrollTo({ top: 0 });
}
/* PIN do Financeiro: uma barreira a mais na tela. Só o hash fica no código (o PIN não aparece aqui).
   A proteção real dos dados continua sendo o login Google e o compartilhamento da planilha privada. */
const FIN_PIN_HASH = 'c8102e188acfe39333e6af02fcc2f95d0c643e7a2172d23c804089f960417693';
const finLiberado = () => sessionStorage.getItem('gestao-fin') === FIN_PIN_HASH.slice(0, 16);
async function hashPin(pin){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('imw-engenho-fin:' + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function telaPin(){
  app().innerHTML = cab('Relatório financeiro', 'Área protegida') + `<section class="gcard" style="max-width:420px;margin:24px auto;text-align:center">
    <h2 style="justify-content:center">Digite o PIN do Financeiro</h2><p class="note">Estes dados são sensíveis. O acesso fica liberado até você fechar o navegador ou tocar em Bloquear.</p>
    <form id="pinF" style="display:grid;gap:12px;margin-top:10px"><input id="pinI" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="PIN" style="font-size:26px;text-align:center;letter-spacing:.4em;min-height:56px;border:1px solid var(--line);border-radius:14px" autofocus>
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
  const nv = t.closest('[data-novo]');
  if (nv) return ({ membro: () => formMembro(), amigo: () => formAmigo(), oracao: () => formOracao(), entrada: () => formFin(null, 'Entrada'), saida: () => formFin(null, 'Saída'), freq: () => formFreq(), trilha: () => formTrilha(), cuidado: () => formCuidado(), visita: () => formVisita() })[nv.dataset.novo]();
  const ed = t.closest('[data-ed]');
  if (ed){ const s = ed.dataset.ed, k = s.slice(0, s.indexOf(':')), r = acharA(s.slice(s.indexOf(':') + 1)); if (!r) return;
    return ({ membros: formMembro, amigos: formAmigo, oracao: formOracao, fin: formFin, freq: formFreq, trilha: formTrilha, cuidado: formCuidado, visitas: formVisita })[k](r); }
  const acao = async (b, fn, msg) => { b.disabled = true; try { await fn(); if (msg) toast(msg); render(); } catch (er) { toast('Não salvou: ' + er.message); b.disabled = false; } };
  const cv = t.closest('[data-conv]'); if (cv){ const a = acharA(cv.dataset.conv); return acao(cv, () => salvar('trilha', null, { nome: a.nome, whats: a.whats, origem: 'Visitante', fase: FASES[0], sit: 'Convidado', inicio: fmtD(hoje) }), `${primeiro(a.nome)} entrou na trilha.`); }
  const ts = t.closest('[data-tsit]'); if (ts){ const r = acharA(ts.dataset.tsit); return acao(ts, () => salvar('trilha', r, { sit: ts.dataset.v }), `${primeiro(r.nome)}: ${ts.dataset.v.toLowerCase()}.`); }
  const ta = t.closest('[data-tav]'); if (ta){ const r = acharA(ta.dataset.tav); const i = faseIdx(r) + 1; return acao(ta, () => salvar('trilha', r, { fase: FASES[i], sit: 'Convidado' }), `${primeiro(r.nome)} foi para ${FASES[i]}.`); }
  const vf = t.closest('[data-vfeita]'); if (vf){ const r = acharA(vf.dataset.vfeita); return acao(vf, () => salvar('visitas', r, { sit: 'Realizada' }), 'Visita marcada como realizada.'); }
  const av = t.closest('[data-agv]'); if (av){ const r = acharA(av.dataset.agv); return formVisita(null, { pessoa: r.nome, end: r.end, resp: r.resp, tipo: 'Visita', sit: 'Agendada', data: fmtD(hoje) }); }
  const sb = t.closest('[data-st]'); if (sb){ st.status = sb.dataset.st; return telaMembros(); }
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

addEventListener('hashchange', render);
if (!location.hash || location.hash === '#') history.replaceState(null, '', '#g-painel');
render();
})();
