(function (root) {
  'use strict';
  const doc = root.document;
  const ponto = doc.getElementById('houseLabel');
  const painel = doc.getElementById('matrix');
  if (!ponto || !painel || !root.VinciModoAdminCenas) return;
  const vinculo = () => root.VinciGoogleHouseBridge;
  function escopo() {
    if (root.VinciGoogleHouseAllowed?.() !== true) return undefined;
    const identidade = root.VinciGoogleHouse.identity(vinculo()?.getState());
    const conta = root.VinciGoogleHouseOwner?.();
    return identidade && conta ? JSON.stringify([conta, identidade.accountId, identidade.structureId]) : undefined;
  }
  const modo = root.VinciModoAdminCenas.instalar({
    ponto, painel, escopo,
    cenas: () => vinculo()?.getInventory()?.cenas || [],
    async consultar(chave, cenaId) {
      const retrato = await vinculo()?.list();
      if (chave !== escopo() || retrato?.catalogoVinci?.tecnicoPodeVerCenas !== true) return {permitido: false};
      if (cenaId === undefined) return {permitido: true};
      const cena = retrato.cenas.find(item => item.id === cenaId && item.importada === true);
      if (!cena) return {permitido: false};
      const aparelhos = new Map(retrato.dispositivos.map(item => [item.id, item.nome]));
      return {permitido: true, cenaId, acoes: cena.acoes.map(({id, ligar}) => ({nome: aparelhos.get(id), ligar}))};
    }
  });
  let anterior = escopo();
  const observar = new MutationObserver(() => {
    const atual = escopo();
    if (anterior !== atual) {
      anterior = atual;
      modo.encerrar();
    }
  });
  observar.observe(painel, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'data-has-house'] });
  root.addEventListener('pagehide', () => modo.encerrar());
})(window);
