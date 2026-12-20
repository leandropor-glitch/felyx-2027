/* User-controlled house layout. No network calls or device commands. */
(function(root){
'use strict';
function move(list,from,to){const a=list.slice();if(from<0||to<0||from>=a.length||to>=a.length)return a;const [item]=a.splice(from,1);a.splice(to,0,item);return a;}
function applyDrop(source,target,b){
 if(!source||!target)return false;
 if(source.type==='tile'&&target.type==='tile'){b.reorder(source.index,target.index);b.save();return true;}
 if(source.type==='tile'&&target.type==='room'){
  const tile=b.getTiles()[source.index];if(!tile)return false;
  if(target.name==='Favoritos')tile.fav=true;else tile.s=target.name;
  b.save();b.setRoom(target.name);b.render();return true;
 }
 if(source.type==='room'&&target.type==='room'){
  if(source.name==='Favoritos'||target.name==='Favoritos')return false;
  const rooms=b.getRooms();b.preferences.setRoomOrder(move(rooms,rooms.indexOf(source.name),rooms.indexOf(target.name)));b.save();b.render();return true;
 }
 if(source.type==='room'&&target.type==='floor'){
  if(source.name==='Favoritos')return false;
  const s=b.getSalas();s.pavDe=s.pavDe||{};
  if(target.name)s.pavDe[source.name]=target.name;else delete s.pavDe[source.name];
  b.save();b.setFloor(target.name);b.render();return true;
 }
 if(source.type==='floor'&&target.type==='floor'&&source.name&&target.name){
  const s=b.getSalas(),p=s.pavimentos||[];s.pavimentos=move(p,p.indexOf(source.name),p.indexOf(target.name));b.save();b.render();return true;
 }
 return false;
}
function bind(b){
 const doc=root.document,matrix=doc.getElementById('matrix');if(!matrix||matrix.dataset.houseEditor)return;
 matrix.dataset.houseEditor='1';
 const css=doc.createElement('style');css.textContent=`
 #hud .matrix[data-edit="1"] .dicaOrdem{display:block!important;padding:8px 12px!important;letter-spacing:.02em!important;text-transform:none!important;line-height:1.4}
 #hud .matrix[data-edit="1"] .tile,#hud .matrix[data-edit="1"] #roomBar button,#hud .matrix[data-edit="1"] #pavBar button{touch-action:none!important;user-select:none;-webkit-user-select:none}
 #houseEditActions{position:sticky;top:0;z-index:35;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px;padding:8px 12px;background:var(--panel,#171717);border:1px solid var(--line,#555);border-radius:12px;font:inherit;color:var(--text,#eee)}
 #houseEditActions[hidden]{display:none!important}#houseEditActions button{min-height:44px;padding:8px 16px;border:1px solid var(--accent,#E7FD53);border-radius:10px;background:var(--accent,#E7FD53);color:#111;font:inherit;font-weight:600;cursor:pointer}
 #houseEditStatus{font-size:.75rem;line-height:1.4}#houseEditActions button:focus-visible{outline:3px solid #7fcfff;outline-offset:3px}
 @keyframes house-card-wiggle{from{rotate:-.65deg}to{rotate:.65deg}}
 @media(prefers-reduced-motion:no-preference){
 #hud .matrix[data-edit="1"] #grid .tile:not(.house-drag-source){animation:house-card-wiggle 160ms ease-in-out infinite alternate}
 }
 .house-drag-target{outline:2px solid var(--accent,#E7FD53)!important;outline-offset:2px}.house-drag-source{opacity:.65!important}
 `;doc.head.appendChild(css);
 const actions=doc.createElement('div');actions.id='houseEditActions';actions.hidden=true;
 const status=doc.createElement('span');status.id='houseEditStatus';status.setAttribute('role','status');status.textContent='Organize do seu jeito';
 const done=doc.createElement('button');done.type='button';done.textContent='Concluir';done.id='houseEditDone';
 actions.append(status,done);matrix.querySelector('.ph').insertAdjacentElement('afterend',actions);
 const hint=doc.getElementById('dicaOrdem');if(hint)hint.textContent=window.VINCI_DICA_ORDEM||'Arraste para ordenar. Leve um botão ao ambiente, ou um ambiente ao pavimento. Toque para editar. Depois, Concluir.';
 done.onclick=()=>{
  // Explicitly save any open field editor before leaving edit mode.
  const tileEditor=doc.getElementById('editor'),roomEditor=doc.getElementById('roomEditor');
  if(tileEditor&&!tileEditor.hidden){doc.getElementById('edSave').click();if(!tileEditor.hidden)return;}
  if(roomEditor&&!roomEditor.hidden){doc.getElementById('rmSave').click();if(!roomEditor.hidden){status.textContent='Preencha o nome do ambiente antes de concluir.';return;}}
  try{b.save();b.closeEditors();b.setEdit(false);}catch(e){status.textContent='Não foi possível salvar. Tente novamente.';return;}
  const button=doc.getElementById('editBtn');if(button)button.focus();
 };
 function refresh(){actions.hidden=!b.getEdit();const button=doc.getElementById('editBtn');if(button){const label=b.getEdit()?'Concluir':'edit';if(button.textContent!==label)button.textContent=label;button.setAttribute('aria-label',(b.getEdit()?'Concluir':'Editar')+' organização da casa');button.setAttribute('aria-pressed',String(b.getEdit()));}}
 // Header Concluir uses the same save semantics as the persistent action.
 doc.addEventListener('click',e=>{if(e.target.closest('#editBtn')&&b.getEdit()){e.preventDefault();e.stopImmediatePropagation();done.click();}},true);
 new root.MutationObserver(refresh).observe(matrix,{attributes:true,attributeFilter:['data-edit']});
 const header=doc.getElementById('editBtn');if(header)new root.MutationObserver(refresh).observe(header,{childList:true});
 function describe(el){
  if(!el)return null;const tile=el.closest('#grid .tile[data-i]');if(tile)return {type:'tile',index:Number(tile.dataset.i),el:tile};
  const room=el.closest('#roomBar [data-house-room]');if(room)return {type:'room',name:room.dataset.houseRoom,el:room};
  const floor=el.closest('#pavBar [data-house-floor]');if(floor)return {type:'floor',name:floor.dataset.houseFloor,el:floor};return null;
 }
 function valid(a,t){return a.type==='tile'&&(t.type==='tile'||t.type==='room')||a.type==='room'&&(t.type==='room'||t.type==='floor')||a.type==='floor'&&t.type==='floor'&&a.name&&t.name;}
 let drag=null,hold=null,suppress=false;
 function cancelHold(){
  if(!hold)return;
  root.clearTimeout(hold.timer);
  hold=null;
 }
 function preventCardClick(){
  suppress=true;
  root.clearTimeout(releaseClick);
  releaseClick=root.setTimeout(()=>{suppress=false;},350);
 }
 let releaseClick;
 doc.addEventListener('pointerdown',e=>{
  if(e.button>0||!e.isPrimary||root.VinciCards?.cuida?.(e))return;
  const source=describe(e.target);
  if(!source||source.type==='room'&&source.name==='Favoritos'||source.type==='floor'&&!source.name)return;
  const control=e.target.closest('button,a,input,select,textarea,[role="button"],[role="slider"]');
  if(source.type==='tile'&&control&&control!==source.el)return;
  if(!b.getEdit()){
   if(source.type!=='tile'||source.el.dataset.add==='1')return;
   cancelHold();
   b.cancelPress();
   e.stopPropagation();
   const next={index:source.index,x:e.clientX,y:e.clientY,id:e.pointerId};
   next.timer=root.setTimeout(()=>{
    if(hold!==next)return;
    hold=null;
    b.cancelPress();
    b.setEdit(true);
    if(!b.getEdit())return;
    const newTile=doc.querySelector('#grid .tile[data-i="'+next.index+'"]');
    if(!newTile)return;
    drag={source:describe(newTile),x:next.x,y:next.y,id:next.id,on:false,target:null,fromHold:true};
    preventCardClick();
   },485);
   hold=next;
   return;
  }
  b.cancelPress();e.stopPropagation();drag={source,x:e.clientX,y:e.clientY,id:e.pointerId,on:false,target:null};
 },true);
 doc.addEventListener('pointermove',e=>{
  if(hold?.id===e.pointerId&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>=8)cancelHold();
  if(!drag||drag.id!==e.pointerId)return;const d=drag;
  if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;
  if(!d.on){d.on=true;d.source.el.classList.add('house-drag-source');try{d.source.el.setPointerCapture(e.pointerId);}catch(_){} }
  e.preventDefault();b.cancelPress();
  const target=doc.elementsFromPoint(e.clientX,e.clientY).map(describe).find(t=>t&&t.el!==d.source.el&&valid(d.source,t))||null;
  if(d.target)d.target.el.classList.remove('house-drag-target');d.target=target;if(target)target.el.classList.add('house-drag-target');
  // Scroll the dashboard while dragging near its edge; side rails remain droppable.
  const scroller=matrix.closest('.stage');if(scroller){const r=scroller.getBoundingClientRect();if(e.clientY<r.top+45)scroller.scrollTop-=12;else if(e.clientY>r.bottom-45)scroller.scrollTop+=12;}
 },{capture:true,passive:false});
 function finish(e){
  if(hold?.id===e.pointerId)cancelHold();
  if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;d.source.el.classList.remove('house-drag-source');if(d.target)d.target.el.classList.remove('house-drag-target');
  try{d.source.el.releasePointerCapture(e.pointerId);}catch(_){}
  if(!d.on&&!d.fromHold)return;preventCardClick();e.preventDefault();e.stopPropagation();
  if(!d.on)return;
  if(e.type==='pointercancel')return;
  try{const applied=applyDrop(d.source,d.target,b);status.textContent=applied?'Posição salva para esta conta neste aparelho.':'Solte sobre outro botão, ambiente ou pavimento.';}catch(err){status.textContent='Não foi possível salvar. Mantenha a edição aberta e tente Concluir novamente.';}
 }
 doc.addEventListener('pointerup',finish,true);doc.addEventListener('pointercancel',finish,true);
 doc.addEventListener('click',e=>{if(suppress&&describe(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 refresh();
}
const api={move,applyDrop,bind};if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.VinciHouseEditor=api;
})(typeof window==='object'?window:null);
