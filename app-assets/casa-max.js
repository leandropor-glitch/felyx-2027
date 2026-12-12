/* 12/12 (Leandro): maximizar o card Casa (tablet na parede, em pé ou deitado).
   Entra pelo botão no canto do card; sai só pelo X. Notícia, receita e cotação não maximizam. */
(function(){
 const doc=document,html=doc.documentElement;
 function avisar(){try{dispatchEvent(new Event('resize'));}catch(_){}}
 function entrar(){
  const hud=doc.getElementById('hud');
  if(hud&&hud.dataset.tab!=='rooms'){const b=doc.querySelector('[data-tab-target="rooms"]');if(b)b.click();}
  try{if(typeof setEdit==='function')setEdit(false);}catch(_){}
  html.setAttribute('data-casa-max','');avisar();setTimeout(avisar,120);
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
 function iniciar(){montar();visivel();const hud=doc.getElementById('hud');if(hud)new MutationObserver(visivel).observe(hud,{attributes:true,attributeFilter:['data-tab']});}
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',iniciar);else iniciar();
 window.VinciCasaMax={entrar,sair};
})();
