/* 13/12/2026 (Leandro): a câmera do Duo ocupa só o canto de cima à direita. Mede essa faixa uma vez por mudança de tela.
   Aparelho com margem igual dos dois lados (iPhone deitado) não entra aqui. */
(function(){
 'use strict';
 var d=document,h=d.documentElement,s=d.createElement('div');
 s.style.cssText='position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)';
 function medir(){
  if(!s.isConnected)d.body.appendChild(s);
  var c=getComputedStyle(s),r=(parseFloat(c.paddingRight)||0)-(parseFloat(c.paddingLeft)||0),tem=r>20;
  if(tem)h.style.setProperty('--cam',Math.round(r)+'px');
  if(h.hasAttribute('data-cam')!==tem){h.toggleAttribute('data-cam',tem);try{dispatchEvent(new Event('resize'));}catch(_){}}
 }
 function ligar(){medir();addEventListener('resize',medir);addEventListener('orientationchange',function(){setTimeout(medir,200);});addEventListener('vinci:postura',medir);setTimeout(medir,600);setTimeout(medir,2500);}
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',ligar);else ligar();
})();
