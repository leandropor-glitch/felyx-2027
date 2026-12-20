(function () {
  'use strict';
  const hud = document.getElementById('hud');
  const palco = hud.querySelector('.stage');
  const seletor = document.getElementById('dashboardSeletor');
  const matriz = document.getElementById('matrix');
  const noticias = document.getElementById('newsPol');
  const cotacoes = document.getElementById('market');
  hud.querySelector('.appTabs').style.setProperty('grid-template-columns', 'repeat(3,minmax(0,1fr))', 'important');
  const receitas = document.getElementById('homeRecipes');
  const tabAutomacao = hud.querySelector('[data-tab-target="rooms"]');
  if (!palco || !seletor || !noticias || !cotacoes || !tabAutomacao) return;

  const produtos = receitas ? 'cozinha' : 'tech';
  const destaque = document.createElement('div');
  destaque.id = 'dashboardOrdem';
  destaque.setAttribute('aria-label', 'Cards do dashboard');
  const externo = (nome, abrir, id) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'atalho-dashboard';
    botao.textContent = nome;
    botao.id = id;
    botao.addEventListener('click', abrir);
    return botao;
  };
  const automacao = externo('Automações', () => tabAutomacao.click(), 'dashboardAutomacoes');
  const ambiente = externo('Ambiente Casa', () => {
    document.getElementById('dashboardCasa')?.scrollIntoView({ block: 'start' });
  }, 'dashboardAmbiente');
  const casa = document.createElement('section');
  casa.id = 'dashboardCasa';
  casa.setAttribute('aria-label', 'Casa e ambientes');
  casa.append(ambiente);

  const painelFinal = externo(receitas ? 'Receitas' : 'Notícia Tech',
    () => seletor.querySelector('[value="' + produtos + '"]').click(), 'dashboardMais');
  const localMatriz = document.createComment('Posição da matriz na tela de automação');
  matriz.before(localMatriz);
  const visibilidadeNoticias = [noticias.style.getPropertyValue('display'), noticias.style.getPropertyPriority('display')];
  const posicoes = [noticias, cotacoes].map(painel => {
    const marcador = document.createComment('Posição original em outras telas');
    painel.before(marcador);
    return [painel, marcador];
  });
  palco.append(destaque);

  function atualizar() {
    const resumo = hud.dataset.tab === 'dashboard' && hud.dataset.dashboardPanel === 'resumo';
    destaque.hidden = !resumo;
    if (resumo && matriz.parentNode !== casa) {
      casa.append(matriz);
      destaque.append(noticias, cotacoes, automacao, casa, painelFinal);
      noticias.style.setProperty('display', 'flex', 'important');
      window.VinciAtualizarNoticiasDashboard?.();
    } else if (!resumo && matriz.parentNode === casa) {
      localMatriz.after(matriz);
      noticias.style.setProperty('display', ...visibilidadeNoticias);
      for (const [painel, marcador] of posicoes) marcador.after(painel);
    }
  }
  new MutationObserver(atualizar).observe(hud, {attributes: true, attributeFilter: ['data-tab','data-dashboard-panel']});
  atualizar();
})();
