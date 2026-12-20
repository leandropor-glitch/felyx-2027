(function (root) {
  'use strict';

  function compor(vinculo, inventario, catalogo) {
    if (!vinculo || !catalogo || catalogo.ok !== true || catalogo.verificado !== true ||
        catalogo.provider !== 'google_home' || !vinculo.houseId || catalogo.casa_id !== vinculo.houseId ||
        inventario.accountId !== vinculo.accountId || inventario.structureId !== vinculo.structureId ||
        catalogo.googleAccountId !== vinculo.accountId || catalogo.googleStructureId !== vinculo.structureId) {
      return { ...inventario, cenas: [] };
    }

    const devices = new Map();
    for (const device of inventario.dispositivos) {
      devices.set(device.id, devices.has(device.id) ? null : device);
    }
    const allowed = new Set((catalogo.dispositivos || [])
      .filter(device => device.casa_id === vinculo.houseId && device.provider === 'google_home')
      .map(device => device.id));
    const scenes = Array.isArray(catalogo.cenas) ? catalogo.cenas : [];
    const counts = new Map();
    for (const scene of scenes) counts.set(scene?.id, (counts.get(scene?.id) || 0) + 1);
    const cenas = [];
    for (const scene of scenes) {
      if (!scene?.id || counts.get(scene.id) !== 1 || typeof scene.id !== 'string' ||
          scene.casaId !== vinculo.houseId || typeof scene.nome !== 'string' || !scene.nome.trim() ||
          !Array.isArray(scene.acoes) || scene.acoes.length === 0 || scene.acoes.length > 100) continue;
      if (!scene.acoes.every(action => action && allowed.has(action.id) &&
          devices.get(action.id)?.liga_desliga === true && typeof action.ligar === 'boolean')) continue;
      cenas.push({ id: 'userVinci:' + scene.id, nome: scene.nome, executavel: true, importada: true,
        acoes: scene.acoes.map(({id, ligar}) => ({id, ligar})) });
    }
    return { ...inventario, cenas };
  }

  const api = Object.freeze({ compor });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VinciCenasCasaVinci = api;
})(globalThis);
