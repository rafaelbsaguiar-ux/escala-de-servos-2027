/* =========================================================
   ÁTRIO APP: menu Eventos (só para o administrador).
   Módulo do gestao.js. Este arquivo é IGUAL em todas as igrejas.
   ========================================================= */
(() => {
const IC_EV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m12 12.5 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z"/></svg>';
const TIPOS = ['Culto especial', 'Conferência', 'Retiro', 'Evangelismo', 'Ação social', 'Confraternização', 'Casais', 'Mulheres', 'Homens', 'Jovens', 'Kids', 'Curso ou palestra', 'Reunião', 'Outro'];
const SITS = ['Planejando', 'Confirmado', 'Realizado', 'Cancelado'];
const TIPOS_P = ['Fornecedor', 'Patrocinador', 'Preletor', 'Música', 'Local', 'Igreja parceira', 'Apoio voluntário', 'Outro'];
const SIT_I = ['Nova', 'Em análise', 'Aprovada', 'Virou evento', 'Guardada'];
const EPOCAS = ['Qualquer época', 'Verão', 'Páscoa', 'Dia das Mães', 'Festa junina', 'Férias de julho', 'Dia dos Pais', 'Dia das Crianças', 'Aniversário da igreja', 'Natal', 'Ano-novo'];
const NA_AGENDA = ['Não', 'Sim, os servos também veem', 'Sim, só para a liderança'];
/* tarefas prontas: [tarefa, dias antes do evento (negativo = depois), só para estes tipos] */
const VIAGEM = ['Retiro'], CONVIDADO = ['Conferência', 'Culto especial', 'Curso ou palestra', 'Casais', 'Mulheres', 'Homens', 'Jovens'], RUA = ['Evangelismo', 'Ação social'];
const MODELO = [
  ['Definir objetivo, público e responsável', 60], ['Reservar o local', 60], ['Aprovar o orçamento', 50], ['Convidar preletor ou ministério de música', 50, CONVIDADO],
  ['Fechar transporte e hospedagem', 45, VIAGEM], ['Recolher autorização dos menores de idade', 15, [...VIAGEM, 'Kids']], ['Pedir autorização para usar o espaço público', 30, RUA], ['Arrecadar doações e materiais', 20, RUA],
  ['Criar a arte de divulgação', 35], ['Divulgar no WhatsApp, no Instagram e nos cultos', 28], ['Montar a equipe de voluntários', 25], ['Confirmar parceiros e fornecedores', 14],
  ['Combinar som, mídia e fotos', 10], ['Comprar alimentação e materiais', 5], ['Reunir a equipe e revisar o roteiro', 2], ['Agradecer voluntários, parceiros e visitantes', -2], ['Anotar o que funcionou e o que melhorar', -5]
];

(window.ATRIO_MODULOS ||= []).push({
  id: 'eventos',
  nav: [['g-eventos', 'Eventos', IC_EV, 'Ministérios']],
  abas: {
    evt: { titulo: 'Eventos', cols: [ ['id','ID',['id']], ['nome','Evento',['evento']], ['tipo','Tipo',['tipo']], ['data','Data',['data']], ['hora','Horário',['horario']], ['fim','Termina em',['termina em']], ['hfim','Termina às',['termina as']],
      ['local','Local',['local']], ['resp','Responsável',['responsavel']], ['pub','Público',['publico']], ['meta','Público esperado',['publico esperado']], ['pres','Presentes',['presentes']], ['orc','Orçamento',['orcamento']], ['sit','Situação',['situacao']],
      ['parc','Parceiros',['parceiros']], ['link','Link de inscrição',['link de inscricao']], ['desc','Descrição',['descricao']], ['aval','Avaliação',['avaliacao']], ['ag','Na agenda',['na agenda']], ['agid','ID na agenda',['id na agenda']] ] },
    etar: { titulo: 'Eventos - Tarefas', cols: [ ['ev','ID do evento',['id do evento']], ['tarefa','Tarefa',['tarefa']], ['resp','Responsável',['responsavel']], ['prazo','Prazo',['prazo']], ['sit','Situação',['situacao']], ['obs','Observações',['observacoes']] ] },
    eequ: { titulo: 'Eventos - Equipe', cols: [ ['ev','ID do evento',['id do evento']], ['nome','Nome',['nome']], ['func','Função',['funcao']], ['sit','Situação',['situacao']] ] },
    ecus: { titulo: 'Eventos - Custos', cols: [ ['ev','ID do evento',['id do evento']], ['item','Item',['item']], ['parc','Parceiro',['parceiro']], ['prev','Previsto',['previsto']], ['pago','Pago',['pago']], ['obs','Observações',['observacoes']] ] },
    epar: { titulo: 'Eventos - Parceiros', cols: [ ['nome','Nome',['nome']], ['tipo','Tipo',['tipo']], ['contato','Pessoa de contato',['pessoa de contato']], ['whats','WhatsApp',['whatsapp']], ['email','E-mail',['e-mail']], ['rede','Instagram ou site',['instagram ou site']],
      ['oferece','O que oferece',['o que oferece']], ['valor','Valor de referência',['valor de referencia']], ['nota','Avaliação',['avaliacao']], ['obs','Observações',['observacoes']] ] },
    eide: { titulo: 'Eventos - Ideias', cols: [ ['ideia','Ideia',['ideia']], ['desc','Descrição',['descricao']], ['tipo','Tipo',['tipo']], ['epoca','Época',['epoca']], ['quem','Quem sugeriu',['quem sugeriu']], ['votos','Apoios',['apoios']], ['sit','Situação',['situacao']], ['data','Data',['data']] ] }
  },
  demo(S, vd){
    S['Eventos'].push(
      ['D1','Noite de louvor','Culto especial',vd(18),'19:30','','22:00','Templo','Ana Paula Souza','Todos',180,'',2500,'Confirmado','Som & Luz Eventos','','Uma noite inteira de adoração, com participação de igrejas vizinhas.','','Não',''],
      ['D2','Retiro de casais','Retiro',vd(52),'18:00',vd(54),'14:00','Sítio Recanto','Bruno Lima','Casais',40,'',9800,'Planejando','Sítio Recanto, Pr. Marcelo Reis','','','','Não',''],
      ['D3','Ação social no bairro','Ação social',vd(33),'09:00','','13:00','Praça central','Carla Mendes','Comunidade',250,'',1500,'Planejando','','','','','Não',''],
      ['D4','Café das mulheres','Mulheres',vd(-20),'09:00','','11:30','Salão social','Gabriela Torres','Mulheres',60,72,900,'Realizado','','','','A decoração simples funcionou. Começar 15 minutos antes.','Não','']);
    S['Eventos - Tarefas'].push(['D1','Criar a arte de divulgação','Bruno Lima',vd(-2),'A fazer',''],['D1','Confirmar banda convidada','Fábio Nunes',vd(3),'A fazer',''],['D1','Reservar o som','Ana Paula Souza',vd(-9),'Feito',''],['D1','Montar a equipe de recepção','',vd(8),'A fazer',''],
      ['D2','Reservar o local','Bruno Lima',vd(-6),'Feito',''],['D2','Fechar transporte e hospedagem','Bruno Lima',vd(6),'A fazer',''],['D3','Pedir autorização para usar o espaço público','Carla Mendes',vd(4),'A fazer','']);
    S['Eventos - Equipe'].push(['D1','Gabriela Torres','Recepção','Confirmado'],['D1','Diego Alves','Mídia','Aguardando'],['D2','Carla Mendes','Intercessão','Confirmado']);
    S['Eventos - Custos'].push(['D1','Aluguel de som','Som & Luz Eventos',1400,700,'Metade adiantada'],['D1','Lanche da equipe','',350,'',''],['D2','Hospedagem','Sítio Recanto',7200,2000,'Sinal'],['D4','Café da manhã','',800,765,'']);
    S['Eventos - Parceiros'].push(['Som & Luz Eventos','Fornecedor','Renato','(11) 90000-7001','','@someluz','Som, luz e palco',1400,'Ótimo','Montam na véspera'],['Sítio Recanto','Local','Dona Célia','(11) 90000-7002','','','Hospedagem para 60 pessoas',7200,'Bom',''],['Pr. Marcelo Reis','Preletor','','(11) 90000-7003','','','Família e casamento','','Ótimo','Precisa de 60 dias de antecedência']);
    S['Eventos - Ideias'].push(['Cinema ao ar livre','Filme cristão no estacionamento, com pipoca','Evangelismo','Verão','Diego Alves',5,'Aprovada',vd(-12)],['Feira de talentos','Barracas com o que cada membro faz','Confraternização','Qualquer época','Elaine Rocha',2,'Nova',vd(-4)],['Cantata de Natal','','Culto especial','Natal','Ana Paula Souza',7,'Em análise',vd(-30)]);
  },
  iniciar(G){
    const { C, IC, DEMO, ligado, cfg, $, esc, fold, pad, MESES, DIAS, hoje, toDate, fmtD, toNum, brl, zap, fone, lista, mesmoMes, primeiro, TABS, db, api, st, app, cab, lnk, quando, avisoAbas, formulario, carregar, salvar, incluirMuitos, acharA, apagarReg, nomesMembros, toast, folha, render } = G;
    const T = k => db.abas[k] || [], chave = r => `${esc(r._aba)}:${r._linha}`, igual = (a, b) => fold(a) === fold(b);
    const soma = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const novoId = () => 'E' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const semVirgula = s => String(s).replace(/[,;\n]+/g, ' ').replace(/\s+/g, ' ').trim(); /* os parceiros do evento ficam numa lista separada por vírgula */
    const S0 = { v: 'prox', id: null, y: hoje.getFullYear(), m: hoje.getMonth(), ano: false, pq: '', pt: '', td: false };

    /* ---------- leitura ---------- */
    const evs = () => T('evt').map(r => ({ r, id: String(r.id), nome: String(r.nome || 'Sem nome'), d: toDate(r.data), f: toDate(r.fim) || toDate(r.data), sit: SITS.find(s => igual(s, r.sit)) || 'Planejando' }));
    const evDe = id => evs().find(e => e.id && e.id === String(id));
    const doEv = (k, id) => T(k).filter(r => String(r.ev) === String(id));
    const vivo = e => e.sit !== 'Cancelado' && e.sit !== 'Realizado';
    const proximos = () => evs().filter(e => vivo(e) && (!e.f || e.f >= hoje)).sort((a, b) => (a.d || 9e15) - (b.d || 9e15));
    const semFechar = () => evs().filter(e => vivo(e) && e.f && e.f < hoje).sort((a, b) => b.d - a.d);
    const feita = t => igual(t.sit, 'Feito');
    const abertas = () => T('etar').filter(t => !feita(t)).map(t => ({ t, e: evDe(t.ev), p: toDate(t.prazo) })).filter(x => x.e && x.e.sit !== 'Cancelado').sort((a, b) => (a.p || 9e15) - (b.p || 9e15));
    const atrasada = x => x.p && x.p < hoje;
    const custo = id => { const l = doEv('ecus', id); return { l, prev: l.reduce((s, c) => s + toNum(c.prev), 0), pago: l.reduce((s, c) => s + toNum(c.pago), 0) }; };
    const dias = d => { const n = Math.round((d - hoje) / 864e5); return n === 0 ? 'é hoje' : n === 1 ? 'é amanhã' : n > 0 ? `faltam ${n} dias` : `há ${-n} ${n === -1 ? 'dia' : 'dias'}`; };
    const quandoEv = e => !e.d ? 'Data a definir' : `${DIAS[e.d.getDay()]}, ${fmtD(e.d)}${+e.f !== +e.d ? ` a ${fmtD(e.f)}` : ''}${e.r.hora ? ` · ${esc(e.r.hora)}${e.r.hfim ? ` às ${esc(e.r.hfim)}` : ''}` : ''}`;
    const tagSit = s => `<span class="tag ${{ Planejando: 'am', Confirmado: 'ok', Realizado: 'az', Cancelado: 'cz' }[s]}">${s}</span>`;
    const bloco = d => d ? `<b>${pad(d.getDate())}</b>${MESES[d.getMonth()].slice(0, 3)}` : '<b>?</b>data';
    const telDe = n => { const l = T('membros').filter(m => igual(m.nome, n)); return l.length === 1 ? l[0].whats : ''; };
    const site = s => { s = String(s || '').trim(); if (!s) return ''; if (/^https?:\/\//i.test(s)) return s; if (/^@[\w.]+$/.test(s)) return 'https://www.instagram.com/' + s.slice(1); return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s) ? 'https://' + s : ''; };

    /* ---------- Google Agenda ----------
       A permissão de escrever só é pedida quando alguém escolhe pôr um evento na agenda. */
    const ESCOPO = 'https://www.googleapis.com/auth/calendar.events', podeAgenda = !DEMO && !G.LIDER && ligado('agenda');
    if (podeAgenda) G.gis().catch(() => {}); /* deixa o login pronto: a janela do Google só abre logo depois do toque */
    let tk = null; try { tk = JSON.parse(sessionStorage.getItem('gestao-ag')); } catch {}
    async function permissao(){
      if (!sessionStorage.getItem('gestao-ag')) tk = null; /* saiu da conta */
      if (tk && tk.exp > Date.now()) return tk.t;
      await G.gis();
      return new Promise((ok, no) => {
        google.accounts.oauth2.initTokenClient({ client_id: cfg('CLIENT_ID'), scope: ESCOPO, login_hint: G.quem() || undefined,
          callback: r => { if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, ESCOPO)) return no(new Error('o Google não liberou a escrita na agenda. Tente de novo e marque a permissão, ou escolha "Não" em Google Agenda.'));
            tk = { t: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 }; sessionStorage.setItem('gestao-ag', JSON.stringify(tk)); ok(tk.t); },
          error_callback: () => no(new Error('a janela do Google foi fechada ou bloqueada. Tente de novo.')) }).requestAccessToken({ prompt: '' }); });
    }
    async function agenda(metodo, id, corpo){
      const t = await permissao(), r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg('AGENDA_ID') || 'primary')}/events${id ? '/' + encodeURIComponent(id) : ''}`, { method: metodo, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
      if (metodo === 'DELETE' && [404, 410].includes(r.status)) return {};
      if (r.status === 401){ tk = null; sessionStorage.removeItem('gestao-ag'); }
      if (!r.ok){ const e = new Error(r.status === 403 ? 'sua conta não pode escrever na agenda da igreja. Peça para a conta da igreja compartilhar a agenda com permissão de fazer alterações.' : 'o Google Agenda respondeu com erro ' + r.status + '.'); e.status = r.status; throw e; }
      G.limpaAgenda(); return r.status === 204 ? {} : r.json();
    }
    const quer = v => /^sim/i.test(String(v || ''));
    function corpoAgenda(o){
      const d = toDate(o.data), f = toDate(o.fim) || d, iso = G.isoD, fuso = Intl.DateTimeFormat().resolvedOptions().timeZone, hm = /^(\d{1,2}):(\d{2})/, h = String(o.hora || '').match(hm);
      const c = { summary: o.nome, location: o.local || '', description: o.desc || '', visibility: /lideran/i.test(o.ag) ? 'private' : 'default', status: 'confirmed' };
      if (!h) return { ...c, start: { date: iso(d), dateTime: null }, end: { date: iso(soma(f, 1)), dateTime: null } };
      const a = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +h[1], +h[2]), h2 = String(o.hfim || '').match(hm);
      let b = h2 ? new Date(f.getFullYear(), f.getMonth(), f.getDate(), +h2[1], +h2[2]) : new Date(+a + 2 * 36e5);
      if (b <= a) b = new Date(+a + 2 * 36e5);
      return { ...c, start: { dateTime: a.toISOString(), timeZone: fuso, date: null }, end: { dateTime: b.toISOString(), timeZone: fuso, date: null } };
    }
    /* deixa a agenda igual ao evento e devolve o ID que fica na planilha */
    async function sincroniza(r, o){
      const id = r?.agid || '', por = quer(o.ag) && o.sit !== 'Cancelado' && o.data;
      if (!podeAgenda) return id;
      if (!por){ if (id) await agenda('DELETE', id); return ''; }
      const c = corpoAgenda(o);
      if (id && JSON.stringify(c) === JSON.stringify(corpoAgenda({ ...r, desc: String(r.desc ?? '') }))) return id; /* nada mudou para a agenda */
      if (id) try { return (await agenda('PATCH', id, c)).id; } catch (e) { if (![404, 410].includes(e.status)) throw e; }
      return (await agenda('POST', '', c)).id;
    }

    /* ---------- formulários ---------- */
    const tarefasDe = (id, tipo, data, resp) => MODELO.filter(m => !m[2] || m[2].includes(tipo)).map(([tarefa, n]) => { const p = data && soma(data, -n); return { ev: id, tarefa, resp: n >= 50 ? resp || '' : '', prazo: p ? fmtD(p < hoje && n > 0 ? hoje : p) : '', sit: 'A fazer' }; });
    function formEvento(r, pre = {}){
      const parc = T('epar').map(p => String(p.nome)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt')), v = r || { sit: 'Planejando', ag: 'Não', tar: 'Sim', ...pre };
      formulario({ titulo: r ? 'Editar evento' : 'Novo evento', nota: G.LIDER && r?.agid ? 'Este evento também está no Google Agenda. Se mudar a data ou apagar, avise o administrador para acertar lá.' : '', valores: { ...v, ag: NA_AGENDA.find(x => igual(x, v.ag)) || 'Não' },
        campos: [ { k: 'nome', l: 'Nome do evento', req: 1 }, { k: 'tipo', l: 'Tipo', t: 'select', o: ['', ...TIPOS], meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: SITS, meia: 1 },
          { k: 'data', l: 'Começa em', t: 'date', meia: 1 }, { k: 'hora', l: 'Horário', t: 'time', meia: 1 }, { k: 'fim', l: 'Termina em (se for outro dia)', t: 'date', meia: 1 }, { k: 'hfim', l: 'Termina às', t: 'time', meia: 1 },
          { k: 'local', l: 'Local', meia: 1 }, { k: 'resp', l: 'Responsável', list: nomesMembros(), meia: 1 }, { k: 'pub', l: 'Para quem', list: ['Todos', 'Casais', 'Mulheres', 'Homens', 'Jovens', 'Crianças', 'Comunidade'], meia: 1 }, { k: 'meta', l: 'Público esperado', t: 'num', meia: 1 },
          { k: 'orc', l: 'Orçamento (R$)', t: 'money', meia: 1 }, { k: 'link', l: 'Link de inscrição', meia: 1 }, ...(parc.length ? [{ k: 'parc', l: 'Parceiros', t: 'checks', o: parc }] : []), { k: 'desc', l: 'Descrição', t: 'area' },
          ...(podeAgenda ? [{ k: 'ag', l: 'Google Agenda', t: 'select', o: NA_AGENDA }] : []),
          ...(r ? [{ k: 'pres', l: 'Quantas pessoas vieram', t: 'num' }, { k: 'aval', l: 'O que funcionou e o que melhorar', t: 'area' }] : pre._copia ? [] : [{ k: 'tar', l: 'Criar a lista de tarefas sugerida', t: 'select', o: ['Sim', 'Não'] }]) ],
        onSalvar: async o => {
          const d = toDate(o.data), f = toDate(o.fim), tar = o.tar; delete o.tar;
          if (f && !d) throw new Error('falta a data de início.');
          if (f && f < d) throw new Error('o evento termina antes de começar.');
          if (o.link && !site(o.link)) throw new Error('o link de inscrição não parece um endereço de site.');
          if (quer(o.ag) && !d) throw new Error('para ir ao Google Agenda o evento precisa de data.');
          if (!o.orc) o.orc = '';
          o.id = r?.id || novoId();
          if (podeAgenda) o.agid = await sincroniza(r, o);
          try { await salvar('evt', r, o); } catch (e) { if (o.agid && !r?.agid) await agenda('DELETE', o.agid).catch(() => {}); throw e; }
          S0.id = o.id;
          let aviso = r ? 'Evento atualizado.' : 'Evento criado.';
          try {
            if (!r){ const novas = pre._copia ? copiaTarefas(pre._copia, o.id, d) : tar === 'Sim' ? tarefasDe(o.id, o.tipo, d, o.resp) : []; if (novas.length) await incluirMuitos('etar', novas); }
            if (pre._ideia) await salvar('eide', T('eide').find(i => i._linha === pre._ideia._linha && i.ideia === pre._ideia.ideia) || pre._ideia, { sit: 'Virou evento' });
            if (!r) await carregar(true);
          } catch (e) { aviso = 'O evento foi criado, mas faltou gravar as tarefas ou a ideia: ' + e.message; }
          toast(aviso); if (location.hash !== '#g-eventos') location.hash = '#g-eventos';
        },
        onApagar: r && (async () => { if (podeAgenda && r.agid) await agenda('DELETE', r.agid);
          for (const k of ['etar', 'eequ', 'ecus']){ const l = doEv(k, r.id); if (r.id && l.length) await api.apagarVarias(l[0]._sid, l.map(x => x._linha)); }
          await api.apagar(r._sid, r._linha, r._raw); S0.id = null; await carregar(true); }) });
    }
    const copiaTarefas = (e, id, d) => doEv('etar', e.id).map(t => { const p = toDate(t.prazo); return { ev: id, tarefa: t.tarefa, resp: t.resp, prazo: p && e.d && d ? fmtD(soma(d, Math.round((p - e.d) / 864e5))) : '', sit: 'A fazer', obs: t.obs }; });
    const duplicar = e => { const { nome, tipo, hora, hfim, local, resp, pub, meta, orc, parc, desc } = e.r; formEvento(null, { nome, tipo, hora, hfim, local, resp, pub, meta, orc, parc, desc, _copia: e }); };
    const comEvento = r => r ? [] : [{ k: 'ev', l: 'Evento', t: 'select', o: evs().filter(vivo).map(rot), req: 1 }];
    const rot = e => `${e.nome}${e.d ? ' · ' + fmtD(e.d) : ''}`, idDoRot = s => evs().filter(vivo).find(e => rot(e) === s)?.id;
    /* tarefa, pessoa e custo pertencem a um evento; fora da ficha, o formulário pergunta qual */
    function formFilho(k, titulo, campos, ok, extra = {}){ return (r, pre = {}) => {
      const id = r?.ev || pre.ev; if (!id && !evs().some(vivo)) return toast('Crie um evento primeiro.');
      formulario({ titulo: (r ? 'Editar ' : 'Novo registro: ') + titulo, valores: r || { ...extra, ...pre }, campos: [...(id ? [] : comEvento()), ...campos()],
        onSalvar: async o => { o.ev = id || idDoRot(o.ev); if (!o.ev) throw new Error('escolha o evento.'); await salvar(k, r, o); toast(ok); }, onApagar: r && apagarReg(r) }); }; }
    const formTarefa = formFilho('etar', 'tarefa', () => [{ k: 'tarefa', l: 'Tarefa', req: 1 }, { k: 'resp', l: 'Responsável', list: nomesMembros(), meia: 1 }, { k: 'prazo', l: 'Prazo', t: 'date', meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['A fazer', 'Feito'] }, { k: 'obs', l: 'Observações', t: 'area' }], 'Tarefa salva.', { sit: 'A fazer' });
    const formEquipeEv = formFilho('eequ', 'pessoa da equipe', () => [{ k: 'nome', l: 'Nome', req: 1, list: nomesMembros() }, { k: 'func', l: 'Função', list: ['Recepção', 'Louvor', 'Mídia', 'Som', 'Cozinha', 'Limpeza', 'Intercessão', 'Kids', 'Segurança', 'Transporte'], meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: ['Aguardando', 'Confirmado', 'Não pode'], meia: 1 }], 'Equipe atualizada.', { sit: 'Aguardando' });
    const formCusto = formFilho('ecus', 'custo', () => [{ k: 'item', l: 'Item', req: 1 }, { k: 'parc', l: 'Parceiro ou fornecedor', list: T('epar').map(p => String(p.nome)) }, { k: 'prev', l: 'Valor previsto (R$)', t: 'money', meia: 1 }, { k: 'pago', l: 'Já pago (R$)', t: 'money', meia: 1 }, { k: 'obs', l: 'Observações', t: 'area' }], 'Custo salvo.');
    const formParceiro = r => formulario({ titulo: r ? 'Editar parceiro' : 'Novo parceiro', valores: r || { tipo: 'Fornecedor' },
      campos: [ { k: 'nome', l: 'Nome', req: 1 }, { k: 'tipo', l: 'Tipo', t: 'select', o: TIPOS_P, meia: 1 }, { k: 'nota', l: 'Como foi trabalhar junto', t: 'select', o: ['', 'Ótimo', 'Bom', 'Regular', 'Não chamar de novo'], meia: 1 }, { k: 'contato', l: 'Pessoa de contato', meia: 1 }, { k: 'whats', l: 'WhatsApp', t: 'tel', meia: 1 },
        { k: 'email', l: 'E-mail', t: 'email', meia: 1 }, { k: 'rede', l: 'Instagram ou site', meia: 1 }, { k: 'oferece', l: 'O que oferece' }, { k: 'valor', l: 'Valor de referência (R$)', t: 'money' }, { k: 'obs', l: 'Observações', t: 'area' } ],
      onSalvar: async o => { o.nome = semVirgula(o.nome); if (!o.valor) o.valor = '';
        if (T('epar').some(p => p !== r && igual(p.nome, o.nome))) throw new Error('já existe um parceiro com esse nome.');
        await salvar('epar', r, o);
        if (r && r.nome !== o.nome){ /* o nome novo vale também nos eventos e custos */
          for (const { r: e } of evs()) if (lista(e.parc).some(n => igual(n, r.nome))) await salvar('evt', e, { parc: lista(e.parc).map(n => igual(n, r.nome) ? o.nome : n).join(', ') });
          for (const c of T('ecus').filter(c => igual(c.parc, r.nome))) await salvar('ecus', c, { parc: o.nome }); }
        toast('Parceiro salvo.'); }, onApagar: r && apagarReg(r) });
    const formIdeia = r => formulario({ titulo: r ? 'Editar ideia' : 'Nova ideia', valores: r || { sit: 'Nova', data: fmtD(hoje), votos: 0 },
      campos: [ { k: 'ideia', l: 'Ideia', req: 1 }, { k: 'desc', l: 'Conte um pouco mais', t: 'area' }, { k: 'tipo', l: 'Tipo', t: 'select', o: ['', ...TIPOS], meia: 1 }, { k: 'epoca', l: 'Melhor época', t: 'select', o: ['', ...EPOCAS], meia: 1 }, { k: 'quem', l: 'Quem sugeriu', list: nomesMembros(), meia: 1 }, { k: 'sit', l: 'Situação', t: 'select', o: SIT_I, meia: 1 } ],
      onSalvar: async o => { await salvar('eide', r, r ? o : { ...o, data: fmtD(hoje), votos: 0 }); toast('Ideia salva.'); }, onApagar: r && apagarReg(r) });

    /* ---------- mensagens ---------- */
    const textoEv = e => [`*${e.nome}*`, e.d && `📅 ${quandoTxt(e)}`, e.r.local && `📍 ${e.r.local}`, e.r.pub && `👥 ${e.r.pub}`, e.r.desc && `\n${e.r.desc}`, e.r.link && `\nInscrição: ${site(e.r.link)}`, `\n${cfg('IGREJA')}`].filter(Boolean).join('\n');
    const quandoTxt = e => `${DIAS[e.d.getDay()]}, ${fmtD(e.d)}${+e.f !== +e.d ? ` a ${fmtD(e.f)}` : ''}${e.r.hora ? `, às ${e.r.hora}` : ''}`;
    const textoTar = (t, e) => `Olá, ${primeiro(t.resp)}! Passando para lembrar da tarefa do evento ${e.nome}: ${t.tarefa}${t.prazo ? `, até ${fmtD(toDate(t.prazo))}` : ''}. Conseguimos contar com você?`;
    const textoEq = (p, e) => `Olá, ${primeiro(p.nome)}! Queremos contar com você no evento ${e.nome}${e.d ? ` (${quandoTxt(e)})` : ''}${p.func ? `, na função ${p.func}` : ''}. Você pode confirmar?`;

    /* ---------- pedaços de tela ---------- */
    const progresso = id => { const l = doEv('etar', id), n = l.filter(feita).length; return l.length ? `${n} de ${l.length} tarefas feitas` : 'Sem tarefas ainda'; };
    const barra = id => { const l = doEv('etar', id); return l.length ? `<span class="evb" role="img" aria-label="${progresso(id)}"><i style="width:${l.filter(feita).length / l.length * 100}%"></i></span>` : ''; };
    const itemTarefa = (x, comEv) => `<div class="li"><button class="evk${feita(x.t) ? ' on' : ''}" data-evt-feita="${chave(x.t)}" aria-pressed="${feita(x.t)}" aria-label="${feita(x.t) ? 'Reabrir' : 'Concluir'}: ${esc(x.t.tarefa)}"></button><div class="tx"><b>${esc(x.t.tarefa)}</b><small>${[comEv && esc(x.e.nome), esc(x.t.resp || 'Sem responsável')].filter(Boolean).join(' · ')}</small>${x.p ? `<small${!feita(x.t) && atrasada(x) ? ' class="dn"' : ''}>${!feita(x.t) && atrasada(x) ? 'Atrasada, era para ' : 'Até '}${fmtD(x.p)}</small>` : ''}</div>${!feita(x.t) ? lnk(zap(telDe(x.t.resp), textoTar(x.t, x.e)), 'Lembrar') : ''}<button class="bl" data-ed="etar:${chave(x.t)}">Editar</button></div>`;
    const cartao = e => { const at = abertas().filter(x => x.e.id === e.id && atrasada(x)).length;
      return `<button class="gcard evc" data-ev-abre="${esc(e.id)}"><span class="dt">${bloco(e.d)}</span><span class="tx"><b>${esc(e.nome)}</b><small>${quandoEv(e)}</small>${e.r.local ? `<small>${esc(e.r.local)}</small>` : ''}<span class="tags">${tagSit(e.sit)}${e.d && vivo(e) ? `<span class="tag cz">${dias(e.d)}</span>` : ''}${at ? `<span class="tag vm">${at} ${at > 1 ? 'tarefas atrasadas' : 'tarefa atrasada'}</span>` : ''}</span>${vivo(e) ? barra(e.id) + `<small>${progresso(e.id)}</small>` : ''}</span></button>`; };
    const grupo = (t, l) => l.length ? `<details class="dmais"><summary>${t} (${l.length})</summary><div class="evs">${l.map(cartao).join('')}</div></details>` : '';

    /* ---------- telas ---------- */
    const PARTES = [['prox', 'Próximos'], ['agenda', 'Agenda'], ['tar', 'Tarefas'], ['parc', 'Parceiros'], ['ideias', 'Ideias']];
    const BOTAO = { prox: ['evt', 'Novo evento'], agenda: ['evt', 'Novo evento'], tar: ['etar', 'Nova tarefa'], parc: ['epar', 'Novo parceiro'], ideias: ['eide', 'Nova ideia'] };
    async function tela(){
      const e = S0.id && evDe(S0.id); if (S0.id && !e) S0.id = null;
      if (e) return ficha(e);
      const [k, t] = BOTAO[S0.v], topo = cab('Eventos', '', `<button class="btn pri" data-ev-novo="${k}">${IC.mais}${t}</button>`) + avisoAbas() + `<div class="flt"><div class="seg evn" role="group" aria-label="Partes de Eventos">${PARTES.map(([v, n]) => `<button data-ev-v="${v}" aria-pressed="${S0.v === v}">${n}</button>`).join('')}</div></div>`;
      await { prox: telaProx, agenda: telaAg, tar: telaTar, parc: telaParc, ideias: telaIdeias }[S0.v](topo);
    }
    function telaProx(topo){
      const p = proximos(), sf = semFechar(), all = evs(), re = all.filter(e => e.sit === 'Realizado').sort((a, b) => (b.d || 0) - (a.d || 0)), ca = all.filter(e => e.sit === 'Cancelado');
      app().innerHTML = topo + (sf.length ? `<section class="gcard"><h2>Já aconteceram. Como foi?</h2>${sf.map(e => `<div class="li"><span class="dt">${bloco(e.d)}</span><div class="tx"><b>${esc(e.nome)}</b><small>Registre quantas pessoas vieram e o que aprenderam</small></div><button class="btn" data-ev-fecha="${esc(e.id)}">Registrar</button></div>`).join('')}</section>` : '')
        + (p.length ? `<div class="evs">${p.map(cartao).join('')}</div>` : '<section class="gcard empty">Nenhum evento à frente. Crie o primeiro em “Novo evento” ou aproveite uma ideia.</section>') + grupo('Realizados', re) + grupo('Cancelados', ca);
    }
    function ficha(e){
      const r = e.r, tar = doEv('etar', e.id).map(t => ({ t, e, p: toDate(t.prazo) })).sort((a, b) => feita(a.t) - feita(b.t) || (a.p || 9e15) - (b.p || 9e15)), eq = doEv('eequ', e.id), c = custo(e.id), orc = toNum(r.orc), prev = c.prev || orc, passou = orc && Math.max(c.prev, c.pago) > orc;
      const parc = lista(r.parc).map(n => T('epar').find(p => igual(p.nome, n)) || { nome: n }), mesmoDia = e.d ? evs().filter(o => o.id !== e.id && o.sit !== 'Cancelado' && o.d && o.d <= e.f && o.f >= e.d) : [];
      const sec = (t, k, l, corpo, n = '') => `<section class="gcard"><h2>${t}<span class="n">${n}</span></h2>${corpo}<button class="bl evm" data-ev-novo="${k}">${IC.mais}${l}</button></section>`;
      const kpi = (a, b, s, k = '') => `<div class="kpi"><span>${a}</span><b${k}>${b}</b><small>${s}</small></div>`, conf = eq.filter(p => igual(p.sit, 'Confirmado')).length, fez = tar.filter(x => feita(x.t)).length;
      app().innerHTML = cab(esc(e.nome), quandoEv(e), `<button class="btn" data-ev-volta>‹ Eventos</button><button class="btn" data-ev-copia>Duplicar</button><button class="btn" data-ed="evt:${chave(r)}">${IC.lapis}Editar</button><a class="btn pri" href="https://wa.me/?text=${encodeURIComponent(textoEv(e))}" target="_blank" rel="noopener">${IC.zap}Divulgar no WhatsApp</a>`) + `
      <button class="lk so-cel evv" data-ev-volta>‹ Todos os eventos</button>
      ${mesmoDia.length ? `<div class="aviso">Na mesma data: ${mesmoDia.map(o => esc(o.nome)).join(', ')}.</div>` : ''}
      <section class="gcard evi"><div class="tags">${tagSit(e.sit)}${r.tipo ? `<span class="tag cz">${esc(r.tipo)}</span>` : ''}${e.d && vivo(e) ? `<span class="tag cz">${dias(e.d)}</span>` : ''}${r.agid ? '<span class="tag az">No Google Agenda</span>' : ''}</div>
        ${r.desc ? `<p class="evd">${esc(r.desc)}</p>` : ''}<dl>${[['Local', esc(r.local)], ['Responsável', esc(r.resp)], ['Para quem', esc(r.pub)], ['Inscrição', site(r.link) ? `<a href="${esc(site(r.link))}" target="_blank" rel="noopener">Abrir link</a>` : '']].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <div class="row">${vivo(e) ? (e.f && e.f < hoje ? `<button class="btn pri" data-ev-fecha="${esc(e.id)}">Registrar como foi</button>` : e.sit === 'Planejando' ? `<button class="btn" data-ev-conf>Confirmar evento</button>` : '') : ''}</div>
        ${r.aval ? `<p class="evd"><b>O que aprendemos:</b> ${esc(r.aval)}</p>` : ''}</section>
      <div class="kpis">${kpi('Tarefas', `${fez}/${tar.length}`, tar.some(x => !feita(x.t) && atrasada(x)) ? '<span class="dn">há tarefa atrasada</span>' : 'feitas')}${kpi('Equipe', eq.length, `${conf} ${conf === 1 ? 'confirmado' : 'confirmados'}`)}${kpi('Custos previstos', brl(prev), orc ? (passou ? '<span class="dn">acima do orçamento</span>' : `orçamento de ${brl(orc)}`) : `${brl(c.pago)} pagos`, passou ? ' class="dn"' : '')}${kpi(r.pres !== '' ? 'Presentes' : 'Público esperado', toNum(r.pres !== '' ? r.pres : r.meta) || '0', r.pres !== '' && toNum(r.meta) ? `esperados ${toNum(r.meta)}` : 'pessoas')}</div>
      <div class="g2">${sec('Tarefas', 'etar', 'Nova tarefa', tar.length ? tar.map(x => itemTarefa(x)).join('') : `<p class="vazio">Nenhuma tarefa.</p><button class="bl" data-ev-modelo>Usar a lista sugerida</button>`)}
      ${sec('Equipe', 'eequ', 'Adicionar pessoa', eq.map(p => `<div class="li"><div class="tx"><b>${esc(p.nome)}</b><small>${esc(p.func || 'Função a definir')} · ${esc(p.sit || 'Aguardando')}</small></div>${lnk(zap(telDe(p.nome), textoEq(p, e)), 'Convidar')}<button class="bl" data-ed="eequ:${chave(p)}">Editar</button></div>`).join('') || '<p class="vazio">Ninguém na equipe ainda.</p>')}
      ${sec('Custos', 'ecus', 'Novo custo', c.l.map(x => `<div class="li"><div class="tx"><b>${esc(x.item)}</b><small>Previsto ${brl(toNum(x.prev))} · pago ${brl(toNum(x.pago))}</small>${x.parc ? `<small>${esc(x.parc)}</small>` : ''}</div><button class="bl" data-ed="ecus:${chave(x)}">Editar</button></div>`).join('') || '<p class="vazio">Nenhum custo lançado.</p>', c.l.length ? `${brl(c.pago)} pagos` : '')}
      <section class="gcard"><h2>Parceiros</h2>${parc.map(p => `<div class="li"><div class="tx"><b>${esc(p.nome)}</b><small>${esc([p.tipo, p.contato].filter(Boolean).join(' · ') || 'Fora do cadastro')}</small></div>${lnk(zap(p.whats, `Olá, ${primeiro(p.contato || p.nome)}! Aqui é da ${cfg('IGREJA')}. Queria falar sobre o evento ${e.nome}${e.d ? ` (${quandoTxt(e)})` : ''}.`), 'WhatsApp')}</div>`).join('') || '<p class="vazio">Nenhum parceiro neste evento.</p>'}<button class="bl evm" data-ed="evt:${chave(r)}">Escolher parceiros</button></section></div>`;
    }
    async function telaAg(topo){
      const { y, m, ano } = S0, ini = ano ? new Date(y, 0, 1) : new Date(y, m, 1), fim = ano ? new Date(y + 1, 0, 1) : new Date(y, m + 1, 1);
      const nav = `<div class="flt"><div class="mnv"><button data-ev-m="-1" aria-label="Anterior">‹</button><b>${ano ? y : `${MESES[m]} ${y}`}</b><button data-ev-m="1" aria-label="Próximo">›</button></div><div class="seg" role="group" aria-label="Visão"><button data-ev-ano="" aria-pressed="${!ano}">Mês</button><button data-ev-ano="1" aria-pressed="${ano}">Ano</button></div></div>`;
      app().innerHTML = topo + nav + '<div class="carreg" id="evA">Carregando a agenda…</div>';
      const g = ligado('agenda') ? await G.eventos(ini, fim) : [];
      if (st.v !== 'g-eventos' || S0.v !== 'agenda' || S0.id || S0.y !== y || S0.m !== m || S0.ano !== ano || !$('evA')) return;
      const meus = evs().filter(e => e.d && e.sit !== 'Cancelado' && e.d < fim && e.f >= ini), ids = new Set(evs().map(e => String(e.r.agid)).filter(Boolean));
      const l = [...meus.map(e => ({ ini: e.d, fim: e.f, t: e.nome, h: e.r.hora, id: e.id, s: e.sit })), ...(g || []).filter(x => !ids.has(String(x.id)) && x.ini).map(x => ({ ini: new Date(x.ini.getFullYear(), x.ini.getMonth(), x.ini.getDate()), t: x.titulo, h: x.dia ? '' : `${pad(x.ini.getHours())}:${pad(x.ini.getMinutes())}`, link: x.link }))].map(x => ({ ...x, fim: x.fim || x.ini })).sort((a, b) => a.ini - b.ini || String(a.h).localeCompare(String(b.h)));
      const c = $('evA'); c.className = 'evg';
      const av = g ? '' : '<div class="aviso">Não consegui ler o Google Agenda agora. Aqui estão só os eventos cadastrados neste menu.</div>';
      const linha = x => `<div class="li"><span class="dt${x.id ? ' on' : ''}">${bloco(x.ini)}</span><div class="tx"><b>${esc(x.t)}</b><small>${DIAS[x.ini.getDay()]}${x.h ? ' · ' + esc(x.h) : ''}${x.id ? ` · ${x.s}` : ' · Google Agenda'}</small></div>${x.id ? `<button class="bl" data-ev-abre="${esc(x.id)}">Abrir</button>` : ''}</div>`;
      if (ano){ c.innerHTML = av + `<div class="ano">${MESES.map((n, i) => { const a = new Date(y, i, 1), b = new Date(y, i + 1, 1), q = l.filter(x => x.ini < b && x.fim >= a), esp = q.filter(x => x.id || !/^culto/i.test(fold(x.t)));
        return `<section class="gcard"><h3>${n}<span class="note">${esp.length || ''}</span></h3><ul>${esp.slice(0, 8).map(x => `<li><b>${pad(x.ini.getDate())}</b>${x.id ? `<button class="lk" data-ev-abre="${esc(x.id)}">${esc(x.t)}</button>` : `<span>${esc(x.t)}</span>`}</li>`).join('') || '<li class="note">Mês livre</li>'}${esp.length > 8 ? `<li class="note">e mais ${esp.length - 8}</li>` : ''}</ul></section>`; }).join('')}</div>`; return; }
      const pri = soma(ini, -ini.getDay()); let cel = DIAS.map(d => `<div class="dh">${d.slice(0, 3)}</div>`).join('');
      for (let k = 0; k < 42; k++){ const d = soma(pri, k); if (k >= 35 && d.getMonth() !== m) break;
        cel += `<div class="dc${d.getMonth() !== m ? ' fora' : ''}${+d === +hoje ? ' hj' : ''}"><span class="dn2">${d.getDate()}</span>${l.filter(x => x.ini <= d && x.fim >= d).map(x => x.id ? `<a class="ev dia" href="#g-eventos" data-ev-abre="${esc(x.id)}" title="${esc(x.t)}">${esc(x.t)}</a>` : `<span class="ev" title="${esc(x.t)}">${x.h ? esc(x.h) + ' ' : ''}${esc(x.t)}</span>`).join('')}</div>`; }
      c.innerHTML = av + `<section class="gcard" style="padding:10px"><div class="cal">${cel}</div></section><section class="gcard"><h2>${MESES[m]}</h2>${l.map(linha).join('') || '<p class="vazio">Nada marcado neste mês.</p>'}</section>`;
    }
    function telaTar(topo){
      const l = abertas(), at = l.filter(atrasada), lim = soma(hoje, 7), sem = l.filter(x => !atrasada(x) && x.p && x.p <= lim), dep = l.filter(x => !atrasada(x) && !(x.p && x.p <= lim));
      const s = (t, q) => q.length ? `<section class="gcard"><h2>${t}<span class="n">${q.length}</span></h2>${q.map(x => itemTarefa(x, 1)).join('')}</section>` : '';
      app().innerHTML = topo + (s('Atrasadas', at) + s('Próximos 7 dias', sem) + s('Depois', dep) || '<section class="gcard empty">Nenhuma tarefa aberta.</section>');
    }
    function telaParc(topo){
      const tipos = [...new Set(T('epar').map(p => p.tipo).filter(Boolean))];
      app().innerHTML = topo + `<div class="flt"><input type="search" id="evQ" placeholder="Buscar parceiro ou serviço" aria-label="Buscar parceiro" value="${esc(S0.pq)}" autocomplete="off"><select id="evT" aria-label="Tipo de parceiro"><option value="">Todos os tipos</option>${tipos.map(t => `<option${t === S0.pt ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div><section class="gcard" id="evP"></section>`;
      const pinta = () => { const q = fold(S0.pq), l = T('epar').filter(p => (!S0.pt || p.tipo === S0.pt) && (!q || fold([p.nome, p.contato, p.oferece, p.tipo].join(' ')).includes(q))).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
        $('evP').innerHTML = l.map(p => { const n = evs().filter(e => lista(e.r.parc).some(x => igual(x, p.nome))).length, u = site(p.rede);
          return `<div class="li"><div class="tx"><b>${esc(p.nome)}</b><small>${esc([p.tipo, p.contato].filter(Boolean).join(' · '))}</small>${p.oferece ? `<small>${esc(p.oferece)}${toNum(p.valor) ? `, cerca de ${brl(toNum(p.valor))}` : ''}</small>` : ''}<small>${n ? `Em ${n} ${n > 1 ? 'eventos' : 'evento'}` : 'Ainda sem evento'}${p.nota ? ` · ${esc(p.nota)}` : ''}</small></div>${lnk(zap(p.whats, `Olá, ${primeiro(p.contato || p.nome)}! Aqui é da ${cfg('IGREJA')}. Tudo bem?`), 'WhatsApp')}${u ? lnk(u, 'Página', 'bl', IC.ext) : ''}<button class="bl" data-ed="epar:${chave(p)}">Editar</button></div>`; }).join('') || `<p class="vazio">${T('epar').length ? 'Nenhum parceiro encontrado.' : 'Cadastre fornecedores, preletores, patrocinadores e locais para reaproveitar nos próximos eventos.'}</p>`; };
      $('evQ').oninput = x => { S0.pq = x.target.value; pinta(); }; $('evT').onchange = x => { S0.pt = x.target.value; pinta(); }; pinta();
    }
    function telaIdeias(topo){
      const sit = i => SIT_I.find(s => igual(s, i.sit)) || 'Nova', l = T('eide').slice().sort((a, b) => toNum(b.votos) - toNum(a.votos)), vivas = l.filter(i => !['Virou evento', 'Guardada'].includes(sit(i))), resto = l.filter(i => !vivas.includes(i));
      const c = i => `<article class="gcard evid"><div class="tx"><b>${esc(i.ideia)}</b>${i.desc ? `<p>${esc(i.desc)}</p>` : ''}<small>${esc([i.tipo, i.epoca, i.quem && `ideia de ${i.quem}`].filter(Boolean).join(' · '))}</small></div><div class="tags"><span class="tag ${{ Nova: 'am', Aprovada: 'ok', 'Em análise': 'az' }[sit(i)] || 'cz'}">${sit(i)}</span></div><div class="acs row">${sit(i) !== 'Virou evento' ? `<button class="btn pri" data-ev-vira="${chave(i)}">Virar evento</button><button class="btn" data-ev-voto="${chave(i)}">Apoiar (${toNum(i.votos)})</button>` : ''}<button class="btn" data-ed="eide:${chave(i)}">Editar</button></div></article>`;
      app().innerHTML = topo + (vivas.length ? `<div class="evs">${vivas.map(c).join('')}</div>` : '<section class="gcard empty">Guarde aqui as sugestões de eventos. Quando chegar a hora, uma ideia vira evento com um toque.</section>') + (resto.length ? `<details class="dmais"><summary>Guardadas e realizadas (${resto.length})</summary><div class="evs">${resto.map(c).join('')}</div></details>` : '');
    }
    const formFecha = e => formulario({ titulo: 'Como foi: ' + e.nome, valores: { pres: e.r.pres, aval: e.r.aval }, campos: [{ k: 'pres', l: 'Quantas pessoas vieram', t: 'num' }, { k: 'aval', l: 'O que funcionou e o que melhorar', t: 'area' }], onSalvar: async o => { await salvar('evt', e.r, { ...o, sit: 'Realizado' }); toast('Evento concluído.'); } });

    /* ---------- cliques ---------- */
    async function faz(b, fn, msg){ b.disabled = true; try { await fn(); toast(msg); render(); } catch (er) { toast('Não salvou: ' + er.message); b.disabled = false; } }
    function clique(t, e){
      const q = k => t.closest(`[data-ev-${k}]`); let b;
      if (st.v !== 'g-eventos') return false;
      if (b = q('v')){ S0.v = b.dataset.evV; render(); return true; }
      if (b = q('abre')){ e.preventDefault(); S0.id = b.dataset.evAbre; Promise.resolve(render()).then(() => scrollTo(0, 0)); return true; }
      if (q('volta')){ S0.id = null; Promise.resolve(render()).then(() => scrollTo(0, 0)); return true; }
      if (b = q('novo')){ const k = b.dataset.evNovo, pre = S0.id ? { ev: S0.id } : {}; ({ evt: () => formEvento(null), etar: () => formTarefa(null, pre), eequ: () => formEquipeEv(null, pre), ecus: () => formCusto(null, pre), epar: () => formParceiro(null), eide: () => formIdeia(null) })[k](); return true; }
      if (b = q('m')){ const n = +b.dataset.evM; if (S0.ano) S0.y += n; else { const d = new Date(S0.y, S0.m + n, 1); S0.y = d.getFullYear(); S0.m = d.getMonth(); } render(); return true; }
      if (b = q('ano')){ S0.ano = !!b.dataset.evAno; render(); return true; }
      if (b = q('fecha')){ formFecha(evDe(b.dataset.evFecha)); return true; }
      if (q('copia')){ duplicar(evDe(S0.id)); return true; }
      if (b = q('conf')){ const x = evDe(S0.id); faz(b, () => salvar('evt', x.r, { sit: 'Confirmado' }), 'Evento confirmado.'); return true; }
      if (b = q('modelo')){ const x = evDe(S0.id); faz(b, async () => { await incluirMuitos('etar', tarefasDe(x.id, x.r.tipo, x.d, x.r.resp)); await carregar(true); }, 'Lista de tarefas criada.'); return true; }
      if (b = q('vira')){ const i = acharA(b.dataset.evVira); formEvento(null, { nome: i.ideia, tipo: i.tipo, desc: i.desc, _ideia: i }); return true; }
      if (b = q('voto')){ const i = acharA(b.dataset.evVoto); faz(b, () => salvar('eide', i, { votos: toNum(i.votos) + 1 }), 'Apoio registrado.'); return true; }
      if (b = t.closest('[data-evt-feita]')){ const x = acharA(b.dataset.evtFeita), f = feita(x); faz(b, () => salvar('etar', x, { sit: f ? 'A fazer' : 'Feito' }), f ? 'Tarefa reaberta.' : 'Tarefa concluída.'); return true; }
      return false;
    }
    document.addEventListener('click', e => { if (e.target.closest('a[data-h="g-eventos"],.gr a[href="#g-eventos"]')){ S0.id = null; if (st.v === 'g-eventos') render(); } });

    return {
      telas: { 'g-eventos': tela },
      forms: { evt: r => formEvento(r), etar: r => formTarefa(r), eequ: r => formEquipeEv(r), ecus: r => formCusto(r), epar: formParceiro, eide: formIdeia },
      criar: { evt: () => formEvento(null), eide: () => formIdeia(null) },
      novos: [['evt', 'Evento', IC_EV, 'eventos'], ['eide', 'Ideia de evento', IC_EV, 'eventos']],
      colunas: { evt: ['nome', 'data', 'resp', 'sit'], etar: ['tarefa', 'resp', 'prazo', 'sit'], eequ: ['nome', 'func', 'sit'], ecus: ['item', 'prev', 'pago', 'parc'], epar: ['nome', 'tipo', 'contato', 'whats'], eide: ['ideia', 'tipo', 'epoca', 'sit'] },
      clique,
      atencao(acao){
        const at = abertas().filter(atrasada), sf = semFechar(), p = proximos().find(e => e.d && e.d <= soma(hoje, 7));
        if (at.length) acao('#c02d1c', IC_EV, `${at.length} ${at.length > 1 ? 'tarefas de eventos atrasadas' : 'tarefa de evento atrasada'}`, esc(at.slice(0, 2).map(x => x.t.tarefa).join(', ')), '#g-eventos');
        if (p) acao('#2b5cf0', IC_EV, esc(p.nome), `${quando(p.d)} · ${progresso(p.id)}`, '#g-eventos');
        if (sf.length) acao('#5a6581', IC_EV, `Registrar como foi: ${esc(sf[0].nome)}`, fmtD(sf[0].d), '#g-eventos');
      },
      busca: tem => [...evs().filter(e => tem(e.nome, e.r.tipo, e.r.local)).map(e => ({ ic: IC_EV, t: e.nome, s: e.d ? `Evento · ${fmtD(e.d)}` : 'Evento', f: () => { S0.id = e.id; location.hash === '#g-eventos' ? render() : location.hash = '#g-eventos'; } })),
        ...T('epar').filter(p => tem(p.nome, p.contato, p.oferece)).map(p => ({ ic: IC_EV, t: p.nome, s: 'Parceiro de eventos', f: () => formParceiro(p) }))]
    };
  }
});
})();
