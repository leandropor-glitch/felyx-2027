/* Estado da casa atual em memória, nunca deduzido da cor ou da posição do cartão. */
(function(root){
 'use strict';
 const leituras=new Map();
 const percentual=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
 function resumo(d){
  const desconectado=d?.online===false||/^(offline|disconnected)$/i.test(d?.online);
  const on=desconectado||typeof d?.ligado!=='boolean'?null:d.ligado;
  const brilho=d?.brilho??d?.brightnessPercent;
  const dimmer=percentual(brilho)||root.VinciAjuste?.tipo?.(d)==='dimmer'||/^(dimmer|dimmablelight)$/i.test(d?.tipo);
  if(on===null)return {estado:'incerto',texto:'—',leitor:'Estado indisponível'};
  if(!on)return {estado:'off',texto:dimmer?'0%':'OFF',leitor:'Desligado'};
  const valor=dimmer&&percentual(brilho)&&brilho>0?Math.max(1,Math.round(brilho))+'%':'';
  return {estado:'on',texto:valor||'ON',leitor:valor?'Ligado, brilho '+valor:'Ligado'};
 }
 function importar(dispositivos){
  leituras.clear();
  for(const d of dispositivos||[]){
   if(d?.id==null)continue;
   const k=String(d.id);
   leituras.set(k,leituras.has(k)?null:d);
  }
 }
 // O clique só ganha retorno depois de validar a casa e recusar comandos duplicados.
 const pulsos=new WeakMap();
 function fase(b,cor){
  b.classList.toggle('cd-pulso',!!cor);
  if(cor)b.dataset.fase=cor;else delete b.dataset.fase;
 }
 function toque(b,t,e){
  if(!b||!t)return;
  const reduzir=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(!reduzir){
   const rect=b.getBoundingClientRect();
   const ponteiro=e&&e.detail>0&&rect.width>0&&rect.height>0;
   const onda=b.ownerDocument.createElement('i');
   onda.className='cd-onda';onda.setAttribute('aria-hidden','true');
   onda.style.left=(ponteiro?(e.clientX-rect.left)*100/rect.width:50)+'%';
   onda.style.top=(ponteiro?(e.clientY-rect.top)*100/rect.height:50)+'%';
   b.querySelector('.cd-onda')?.remove();
   b.append(onda);
   root.setTimeout(()=>onda.remove(),540);
  }
  if(b.dataset.scene!=='1')return;
  const pulso={botao:b,cor:'preto'};
  pulsos.set(t,pulso);fase(b,pulso.cor);
  function mudar(cor){
   if(pulsos.get(t)!==pulso)return;
   pulso.cor=cor;fase(pulso.botao,cor);
   if(!cor)pulsos.delete(t);
  }
  root.setTimeout(()=>mudar('amarelo'),255);
  root.setTimeout(()=>mudar(''),640);
 }
 function pintar(b,t){
  if(t?.googleSceneId||b.dataset.scene==='1'||t?.houseKind==='scene'){
   const pulso=pulsos.get(t);
   if(pulso){pulso.botao=b;fase(b,pulso.cor);}
   if(!b.querySelector('.cd-cena')){
    const label=b.ownerDocument.createElement('span');
    label.className='cd-cena';
    label.textContent='CENA';
    b.append(label);
   }
   return;
  }
  if(!t?.googleDeviceId)return;
  const dados=leituras.get(String(t.googleDeviceId));
  const {estado,texto,leitor}=resumo(dados);
  b.dataset.energia=estado;
  let s=b.querySelector('.cd-estado');
  if(!s){s=b.ownerDocument.createElement('span');s.className='cd-estado';b.append(s);}
  if(s.textContent!==texto)s.textContent=texto;
  s.setAttribute('aria-label',leitor);
  b.setAttribute('aria-label',t.n+', '+leitor);
 }
 function atualizar(id,on,leitura){
  const k=String(id),d=leituras.get(k);
  if(!d)return;
  const brilho=leitura?.brilho??leitura?.brightnessPercent;
  const dimmer=percentual(d.brilho)||percentual(d.brightnessPercent)||d.tipo==='dimmer';
  leituras.set(k,{...d,ligado:on,online:typeof on==='boolean',brilho,brightnessPercent:undefined,
   tipo:dimmer?'dimmer':d.tipo});
 }
 root.VinciEstadoCartoes={importar,atualizar,pintar,resumo,toque,limpar:()=>leituras.clear()};
})(typeof window==='object'?window:globalThis);
