(function (root) {
  'use strict';

  function compor(vinculo, inventario, catalogo) {
    // Mesmo com o Google conectado, um catálogo ausente nunca libera controles.
    const negar = () => ({...inventario, total: 0, dispositivos: [], cenas: [],
      cenas_disponiveis: false, catalogoVinci: null});
    if (!vinculo || !inventario || !catalogo || catalogo.ok !== true || catalogo.verificado !== true ||
        catalogo.provider !== 'google_home' || !vinculo.houseId || catalogo.casa_id !== vinculo.houseId ||
        inventario.accountId !== vinculo.accountId || inventario.structureId !== vinculo.structureId ||
        catalogo.googleAccountId !== vinculo.accountId || catalogo.googleStructureId !== vinculo.structureId ||
        !Array.isArray(inventario.dispositivos) || !Array.isArray(catalogo.dispositivos) ||
        !catalogo.dispositivos.length || catalogo.dispositivos.length > 500) return negar();

    const allowed = new Set();
    for (const device of catalogo.dispositivos) {
      const id = device?.id;
      if (typeof id !== 'string' || !id || id !== id.trim() || /[\u0000-\u001f\u007f-\u009f]/.test(id) ||
          new TextEncoder().encode(id).length > 1024 || allowed.has(id) ||
          device.casa_id !== vinculo.houseId || device.provider !== 'google_home') return negar();
      allowed.add(id);
    }

    const devices = new Map();
    for (const device of inventario.dispositivos) {
      if (!allowed.has(device?.id)) continue;
      devices.set(device.id, devices.has(device.id) ? null : device);
    }
    const dispositivos = [...devices.values()].filter(Boolean);
    if (!dispositivos.length) return negar();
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
    return { ...inventario, dispositivos, total: dispositivos.length,
      cenas, cenas_disponiveis: cenas.length > 0,
      catalogoVinci: {casa_id: vinculo.houseId, tecnicoPodeVerCenas: catalogo.tecnicoPodeVerCenas === true} };
  }

  const api = Object.freeze({ compor });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VinciCenasCasaVinci = api;
})(globalThis);
