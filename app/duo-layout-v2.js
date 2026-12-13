/* Presentation only: reuse existing controls and their handlers; never change house data. */
(() => {
  'use strict';
  const hud = document.getElementById('hud');
  if (!hud || hud.dataset.duoLayoutV2) return;
  hud.dataset.duoLayoutV2 = '1';
  const matrix = document.getElementById('matrix');
  const roomBar = document.getElementById('roomBar');
  if (!matrix || !roomBar) return;
  const floors = document.getElementById('pavBar');
  const connection = document.getElementById('ghome');
  const top = document.createElement('div'); top.className = 'duo-house-top';
  const navigation = document.createElement('div');
  navigation.className = 'duo-house-navigation';
  (floors || roomBar).before(top);
  top.append(navigation);
  if (floors) navigation.append(floors);
  navigation.append(roomBar);
  if(connection) top.append(connection);
  const categories = document.getElementById('catBar'); if(categories) top.after(categories);
  // Sem ambiente permanece no próprio seletor junto com os demais cômodos.
})();
