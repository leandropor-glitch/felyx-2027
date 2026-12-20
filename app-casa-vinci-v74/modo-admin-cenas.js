(function (root) {
  'use strict';

  function criarModo({ escopo, verificar, agora = Date.now, mudou }) {
    let cliques = 0;
    let anterior = 0;
    let atual;
    let rodada = 0;

    function ativo() {
      return atual !== undefined && atual === escopo();
    }

    function encerrar() {
      rodada++;
      cliques = 0;
      atual = undefined;
      mudou(false);
    }

    async function toque() {
      const instante = agora();
      cliques = cliques > 0 && instante - anterior <= 650 ? cliques + 1 : 1;
      anterior = instante;
      if (cliques !== 3) return ativo();
      if (ativo()) {
        encerrar();
        return false;
      }
      cliques = 0;
      const chave = escopo();
      const operacao = ++rodada;
      if (!chave) return false;
      let permissao = false;
      try { permissao = (await verificar(chave)) === true; } catch (_) {}
      if (!permissao || rodada !== operacao || escopo() !== chave) return false;
      atual = chave;
      mudou(true);
      return true;
    }

    return { ativo, toque, encerrar };
  }

  function instalar({ ponto, painel, escopo, consultar, cenas }) {
    const doc = ponto.ownerDocument;
    const janela = doc.createElement('dialog');
    janela.className = 'vinci-detalhe-cena';
    janela.setAttribute('aria-label', 'Ações da cena');
    painel.append(janela);
    const menu = doc.createElement('section');
    menu.className = 'vinci-lista-cenas-tecnico';
    menu.hidden = true;
    painel.append(menu);

    function renderizar(ativo) {
      menu.hidden = !ativo;
      menu.replaceChildren();
      if (!ativo) {
        if (janela.open) janela.close();
        return;
      }
      for (const cena of cenas()) {
        const linha = doc.createElement('div');
        const nome = doc.createElement('span');
        nome.textContent = cena.nome;
        const botao = doc.createElement('button');
        botao.type = 'button';
        botao.textContent = '⋯';
        botao.setAttribute('aria-label', 'Ações de ' + cena.nome);
        botao.addEventListener('click', async () => {
          const chave = escopo();
          if (!modo.ativo() || !chave) return;
          let resposta;
          try { resposta = await consultar(chave, cena.id); } catch (_) { return; }
          if (!modo.ativo() || escopo() !== chave || resposta?.permitido !== true || resposta.cenaId !== cena.id) return;
          const titulo = doc.createElement('h2');
          titulo.textContent = cena.nome;
          const list = doc.createElement('ul');
          for (const acao of resposta.acoes || []) {
            if (typeof acao?.ligar !== 'boolean' || typeof acao.nome !== 'string') continue;
            const item = doc.createElement('li');
            item.textContent = (acao.ligar ? 'Liga ' : 'Desliga ') + acao.nome;
            list.append(item);
          }
          const fechar = doc.createElement('button');
          fechar.type = 'button';
          fechar.textContent = 'Fechar';
          fechar.addEventListener('click', () => janela.close());
          janela.replaceChildren(titulo, list, fechar);
          if (!janela.open) janela.showModal();
        });
        linha.append(nome, botao);
        menu.append(linha);
      }
    }
    const modo = criarModo({
      escopo,
      verificar: async chave => (await consultar(chave))?.permitido === true,
      mudou: renderizar
    });
    ponto.addEventListener('click', () => void modo.toque());
    return modo;
  }

  const api = Object.freeze({ criarModo, instalar });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VinciModoAdminCenas = api;
})(globalThis);
