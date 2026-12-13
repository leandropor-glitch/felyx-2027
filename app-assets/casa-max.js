/* 12/12 (Leandro): maximizar o card Casa (tablet na parede, em pé ou deitado).
   Entra pelo botão no canto do card; sai só pelo X. Notícia, receita e cotação não maximizam. */
(function(){
 const doc=document,html=doc.documentElement;
 function avisar(){try{dispatchEvent(new Event('resize'));}catch(_){}}

 /* 13/12 (Leandro): maximizado, em cima só as abas (como no Chrome), uma por ambiente, mais "Sem ambiente", e o X à direita.
    As abas repetem as da barra de ambientes e acionam as mesmas: nenhum dado da casa muda aqui. */
 function abas(){
  const bar=doc.getElementById('roomBar'),m=doc.getElementById('matrix');if(!bar||!m)return;
  let t=doc.getElementById('casaMaxAbas');
  if(!t){t=doc.createElement('nav');t.id='casaMaxAbas';t.setAttribute('role','tablist');t.setAttribute('aria-label','Ambientes');m.prepend(t);}
  const orig=[...bar.querySelectorAll('button')].filter(b=>!b.classList.contains('addSala'));
  const ult=b=>/^sem ambiente$/i.test(b.textContent.trim())?1:0;orig.sort((a,b)=>ult(a)-ult(b));
  t.replaceChildren(...orig.map(o=>{const b=doc.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=o.textContent.trim();
   b.setAttribute('aria-selected',o.getAttribute('aria-selected')==='true'?'true':'false');b.addEventListener('click',()=>{o.click();m.scrollTop=0;});return b;}));
  const a=t.querySelector('[aria-selected="true"]');if(a&&html.hasAttribute('data-casa-max')){const d=a.offsetLeft-(t.clientWidth-a.offsetWidth)/2;t.scrollLeft=Math.max(0,d);}
 }
 function entrar(){
  const hud=doc.getElementById('hud');
  if(hud&&hud.dataset.tab!=='rooms'){const b=doc.querySelector('[data-tab-target="rooms"]');if(b)b.click();}
  try{if(typeof setEdit==='function')setEdit(false);}catch(_){}
  try{const pv=doc.querySelector('#pavBar button[data-house-floor=""]');if(pv)pv.click();const c=doc.querySelector('#catBar [data-cat="Tudo"]');if(c)c.click();}catch(_){}
  html.setAttribute('data-casa-max','');abas();avisar();setTimeout(avisar,120);
 }
 function sair(){html.removeAttribute('data-casa-max');avisar();setTimeout(avisar,120);}
 function montar(){
  const m=doc.getElementById('matrix');if(!m||doc.getElementById('casaMaxBtn'))return;
  const ph=m.querySelector('.ph');if(!ph)return;
  const b=doc.createElement('button');b.id='casaMaxBtn';b.type='button';b.setAttribute('aria-label','Tela cheia');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();entrar();});
  ph.appendChild(b);
  const x=doc.createElement('button');x.id='casaMaxSair';x.type='button';x.setAttribute('aria-label','Sair da tela cheia');
  x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();sair();});
  m.appendChild(x);
 }
 // o botão só aparece na aba Casa (Ambientes), nunca no card de favoritos do Hoje
 function visivel(){const b=doc.getElementById('casaMaxBtn'),hud=doc.getElementById('hud');if(b)b.hidden=!(hud&&hud.dataset.tab==='rooms');}
 function iniciar(){montar();visivel();abas();const rb=doc.getElementById('roomBar');if(rb)new MutationObserver(abas).observe(rb,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected']});const hud=doc.getElementById('hud');if(hud)new MutationObserver(visivel).observe(hud,{attributes:true,attributeFilter:['data-tab']});}
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',iniciar);else iniciar();
 window.VinciCasaMax={entrar,sair};
})();
