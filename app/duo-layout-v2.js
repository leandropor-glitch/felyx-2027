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
  const header=matrix.querySelector(':scope > .ph');
  if(connection && header) {
    const heading=header.querySelector('.k');
    header.classList.add('linha-casa');
    heading.after(connection);
    // Os mesmos controles, com os mesmos eventos, ficam disponíveis durante a edição.
    const tools=document.createElement('div');
    tools.id='houseTools';
    header.after(tools);
    function organize(){
      for(const id of ['cdQtd','atualizarBtn','googleExtraInfo','googleExtraBtn']){
        const el=document.getElementById(id);
        if(el && el.parentNode!==tools)tools.append(el);
      }
    }
    new MutationObserver(organize).observe(header,{subtree:true,childList:true});
    organize();
  }
  const categories = document.getElementById('catBar'); if(categories) top.after(categories);
  // Sem ambiente permanece no próprio seletor junto com os demais cômodos.
})();
