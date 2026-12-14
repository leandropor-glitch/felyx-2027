/* Casa: grade contínua com os próprios controles da casa vinculada. */
(function(){
 'use strict';
 const doc=document,html=doc.documentElement;
 const ativo=()=>html.hasAttribute('data-casa-max');
 const id=s=>doc.getElementById(s);
 let rolagem=0, quadro=0, observador;
 function ajustar(){
  quadro=0;
  if(!ativo())return;
  const grade=id('grid'),largura=grade.clientWidth,altura=grade.clientHeight;
  if(largura<1||altura<1)return;
  const horizontal=largura>altura,curto=Math.min(innerWidth,innerHeight),longo=Math.max(innerWidth,innerHeight);
  const telaGrande=curto>=980&&longo>=1300;
  let colunas=curto<590?(horizontal?8:4):telaGrande?(horizontal?12:8):(horizontal?8:6);
  if(longo>1560)colunas=Math.round(largura/133);
  colunas=Math.max(1,Math.min(colunas,Math.floor(largura/72)));
  const intervalo=Math.min(12,Math.max(5,Math.floor(largura/colunas*.068)));
  const ladoX=(largura-intervalo*(colunas-1))/colunas;
  // Conte apenas linhas completas, sem uma fileira cortada na borda inferior.
  // Distribua os poucos pontos restantes pelos vãos de cada eixo.
  const linhas=Math.max(1,Math.round((altura+intervalo)/(ladoX+intervalo)));
  const lado=Math.floor(100*Math.min(ladoX,(altura-intervalo*(linhas-1))/linhas))/100;
  const s=grade.style;
  s.setProperty('--max-colunas',String(colunas));
  s.setProperty('--cd-lado',lado+'px');
  s.setProperty('--max-x',((largura-lado*colunas)/Math.max(1,colunas-1))+'px');
  s.setProperty('--max-y',((altura-lado*linhas)/Math.max(1,linhas-1))+'px');
  grade.dataset.maxLinhas=String(linhas);
 }
 function agenda(){
  if(ativo()&&!quadro)quadro=requestAnimationFrame(ajustar);
 }
 function redesenhar(){
  if(typeof renderMatrix==='function')renderMatrix();
  window.VinciHouseV2?.afterRender?.();
  window.dispatchEvent(new Event('resize'));
 }
 function entrar(){
  if(ativo()||id('hud').dataset.tab!=='rooms'||window.VinciGoogleHouseAllowed?.()!==true)return;
  const stage=doc.querySelector('#hud>.stage');
  rolagem=stage.scrollTop;
  if(typeof setEdit==='function')setEdit(false);
  html.setAttribute('data-casa-max','');
  stage.scrollTop=0;
  redesenhar();
  id('grid').scrollTop=0;
  ajustar();agenda();
  id('casaMaxSair').focus({preventScroll:true});
 }
 function sair(){
  if(!ativo())return;
  html.removeAttribute('data-casa-max');
  const grade=id('grid');
  for(const key of ['--max-colunas','--cd-lado','--max-x','--max-y'])grade.style.removeProperty(key);
  delete grade.dataset.maxLinhas;
  grade.scrollTop=0;
  redesenhar();
  requestAnimationFrame(()=>{if(!ativo()){
    doc.querySelector('#hud>.stage').scrollTop=rolagem;
    id('casaMaxBtn')?.focus({preventScroll:true});
  }});
 }
 function montar(){
  const m=id('matrix'),hud=id('hud'),grade=id('grid'),ph=m?.querySelector('.ph');
  if(!ph||!grade||!hud||id('casaMaxBtn'))return;
  function botao(parent,key,label,d,acao){
   const b=doc.createElement('button'); b.type='button';b.id=key;
   b.setAttribute('aria-label',label);
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
   b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();acao()});
   parent.appendChild(b);return b;
  }
  const b=botao(ph,'casaMaxBtn','Tela cheia','M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',entrar);
  botao(m,'casaMaxSair','Sair da tela cheia','M6 6l12 12M18 6L6 18',sair).textContent='Sair';
  function conferir(){
    b.hidden=hud.dataset.tab!=='rooms'||window.VinciGoogleHouseAllowed?.()!==true;
    if(ativo()&&b.hidden)sair();
  }
  conferir();
  new MutationObserver(conferir).observe(hud,{attributes:true,attributeFilter:['data-tab']});
  new MutationObserver(conferir).observe(html,{attributes:true,attributeFilter:['data-google-house']});
  new MutationObserver(conferir).observe(grade,{childList:true});
  if(window.ResizeObserver){observador=new ResizeObserver(agenda);observador.observe(grade)}
  window.addEventListener('resize',agenda);
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',montar);else montar();
 window.VinciCasaMax={entrar,sair};
})();
