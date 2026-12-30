/* Átrio App: aviso de instalar, com o passo a passo de cada aparelho.
   Este arquivo é IGUAL em todas as igrejas. Liga com "instalar_app": true no config.js.
   Carrega no topo da página porque o Chrome avisa cedo que o app pode ser instalado. */
window.INSTALAR = (() => {
  const ON = window.IGREJA?.RECURSOS?.instalar_app === true, K = 'atrio-instalar', DIAS = 30;
  const le = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  const grava = x => { try { localStorage.setItem(K, JSON.stringify({ ...le(), ...x })); } catch {} };
  const modo = ['standalone', 'minimal-ui', 'window-controls-overlay'].map(m => matchMedia(`(display-mode:${m})`));
  const noApp = () => navigator.standalone === true || modo.some(m => m.matches);
  /* o aplicativo dos servos e o do admin são dois ícones diferentes */
  const chave = () => /\/admin\/?$/i.test(location.pathname) ? 'admin' : 'servo';
  const pode = () => ON && !noApp() && !le()[chave()];
  const marca = () => document.documentElement.classList.toggle('sem-instalar', !pode());
  let convite = null; // janela de instalar do próprio navegador (Chrome, Edge e Samsung)

  if (ON){
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; grava({ [chave()]: false }); marca(); });
    addEventListener('appinstalled', () => { convite = null; grava({ [chave()]: true }); marca(); window.APP?.toast('Pronto! O Átrio está instalado.'); });
    modo.forEach(m => m.addEventListener?.('change', marca));
  }
  marca();

  const svg = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const BAIXAR = svg('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>'), COMPARTILHAR = svg('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>');
  const PONTOS = '<b>⋮</b>', PC = '<b>⋯</b>', q = t => `<b>“${t}”</b>`;

  function aparelho(){
    const u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), and = /Android/.test(u);
    if (/FBAN|FBAV|Instagram|Messenger|Line\//.test(u) || (and && /; wv\)/.test(u))) return ios ? 'dentro-ios' : 'dentro';
    if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(u) ? 'ios-outro' : 'ios';
    if (and) return /SamsungBrowser/.test(u) ? 'samsung' : 'android';
    if (/Firefox\//.test(u)) return 'firefox';
    if (/Edg\//.test(u)) return 'edge';
    if (/Macintosh/.test(u) && /Version\/\d+.*Safari/.test(u)) return 'mac';
    return 'chrome';
  }
  const FIM_IOS = [`Role a lista e toque em ${q('Adicionar à Tela de Início')}.`, `Toque em ${q('Adicionar')}. Se aparecer a opção de abrir como app, deixe ligada.`];
  const GUIA = {
    ios: ['No iPhone ou iPad', [`Toque em ${COMPARTILHAR} <b>Compartilhar</b>. Se ele não aparecer, toque antes em ${PC}`, ...FIM_IOS]],
    'ios-outro': ['No iPhone ou iPad', [`Toque em ${COMPARTILHAR} <b>Compartilhar</b>, ao lado do endereço do site.`, ...FIM_IOS]],
    android: ['No Android', [`Toque em ${PONTOS} no canto de cima do navegador.`, `Toque em ${q('Adicionar à tela inicial')} ou ${q('Instalar app')}.`, `Confirme em ${q('Instalar')}.`]],
    samsung: ['No Samsung Internet', ['Toque no menu <b>☰</b>, embaixo na tela.', `Toque em ${q('Adicionar página a')} e em ${q('Tela inicial')}.`, 'Confirme para adicionar.']],
    chrome: ['No computador', [`Clique em ${PONTOS} no canto de cima do Chrome.`, `Abra ${q('Transmitir, salvar e compartilhar')}.`, `Clique em ${q('Instalar')} e confirme.`]],
    edge: ['No computador, com o Edge', [`Clique em ${PC} no canto de cima do Edge.`, `Abra ${q('Aplicativos')}.`, 'Escolha instalar este site como aplicativo e confirme.']],
    mac: ['No Mac, com o Safari', [`Abra o menu ${q('Arquivo')}, no alto da tela.`, `Clique em ${q('Adicionar ao Dock')}.`, `Confirme em ${q('Adicionar')}.`]],
    firefox: ['No computador', ['Copie o link abaixo.', 'Abra o Chrome ou o Edge e cole o link.', `Toque de novo em ${q('Instalar o app')}.`], true],
    dentro: ['Abra no navegador', ['Copie o link abaixo.', 'Abra o Chrome e cole o link.', `Toque de novo em ${q('Instalar o app')}.`], true],
    'dentro-ios': ['Abra no Safari', ['Copie o link abaixo.', 'Abra o Safari e cole o link.', `Toque de novo em ${q('Instalar o app')}.`], true]
  };
  const link = () => location.origin + (chave() === 'admin' ? '/admin' : '/');

  function guia(){
    const a = aparelho(), [tit, passos, copiar] = GUIA[a], separado = ['ios', 'ios-outro', 'mac'].includes(a);
    window.APP.folha('Instalar o app', `<div class="ins"><h3>${tit}</h3><ol>${passos.map(p => `<li><span>${p}</span></li>`).join('')}</ol>
      ${copiar ? '<button class="btn pri larg" data-instalar-link>Copiar link</button>' : `<p class="note">${separado ? (chave() === 'admin' ? 'Na primeira vez que abrir pelo ícone, entre de novo com a conta Google.' : 'Na primeira vez que abrir pelo ícone, entre de novo com seu nome e PIN.') : 'Depois é só abrir pelo ícone do Átrio.'}</p>`}</div>`);
  }
  async function abrir(){
    if (!convite) return guia();
    const c = convite; convite = null; // cada convite só pode ser usado uma vez
    document.getElementById('folha').close();
    try { await c.prompt(); await c.userChoice; } catch { guia(); }
  }
  document.addEventListener('click', async e => {
    const t = s => e.target.closest?.(s);
    if (t('[data-instalar]')) abrir();
    else if (t('[data-instalar-nao]')){ grava({ depois: Date.now() }); t('.insc').remove(); }
    else if (t('[data-instalar-link]')){ try { await navigator.clipboard.writeText(link()); t('[data-instalar-link]').textContent = 'Link copiado'; } catch { mostraLink(); } }
  });
  const mostraLink = () => { const b = document.querySelector('[data-instalar-link]'); if (b) b.outerHTML = `<input class="find" readonly value="${link()}" aria-label="Link do app" onfocus="this.select()">`; };

  return {
    /* cartão da tela Início dos servos; "agora não" esconde por 30 dias neste aparelho */
    cartao: () => !pode() || Date.now() - (le().depois || 0) < DIAS * 864e5 ? '' : `<section class="card insc" aria-label="Instalar o app"><img src="/icone-atrio.svg" alt=""><div><b>Tenha o Átrio no aparelho</b><small>Abra sua escala com um toque.</small></div><button class="btn" data-instalar>Instalar</button><button class="insx" data-instalar-nao aria-label="Agora não">×</button></section>`,
    /* linha fixa nos menus */
    linha: () => ON ? `<button data-instalar>${BAIXAR}Instalar o app</button>` : ''
  };
})();
