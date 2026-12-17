/* Um único controle para o painel e para as duas marcas. Sem dependências de DOM. */
(function(root){
'use strict';
const chave=x=>String(x??'').split('.').pop().replace(/[-_ ]/g,'').toLowerCase();
const lista=a=>Array.isArray(a)?a:[];
const opcoes=a=>[...new Set((typeof a==='string'?a.split(','):lista(a))
 .map(x=>typeof x==='object'?x?.speed_name??x?.value:x)
 .filter(x=>typeof x==='string'&&x.trim()||Number.isFinite(x)))];
const rotulos={cool:'Resfriar',heat:'Aquecer',heatcool:'Automático',auto:'Automático',dry:'Desumidificar',
 fanonly:'Ventilar',fan:'Ventilar',eco:'Eco',off:'Desligado',low:'Baixa',medium:'Média',mid:'Média',high:'Alta'};
const rotulo=(x,fan=false)=>fan&&chave(x)==='auto'?'Auto':rotulos[chave(x)]||String(x);
const cor=x=>({cool:'#62baff',heat:'#ff914c',heatcool:'#62daa0',auto:'#62daa0',dry:'#47e2ee',
 eco:'#a6de70',off:'#969da6',fanonly:'#80ccd9',fan:'#80ccd9'})[chave(x)]||'var(--acento)';
function tipo(d){
 if(!d)return '';
 const t=chave(d.tipo||d.type||d.category),c=new Set([...lista(d.acoes),...lista(d.traits),...lista(d.capabilities)]
  .map(x=>chave(typeof x==='string'?x:x?.interface||x?.name)));
 if(/^(tv|television|receiver|avreceiver|streaming|streamingdevice|streamingstick|settopbox|mediaplayer|speaker|audiovideoreceiver|tvstreamingstick|audiovideoreceiverdevice)$/.test(t))return 'tv';
 if(/curtain|shade|blind|window|shutter|brise|flap|persiana|cortina|lock|door|camera|security|garage|alarm/.test(t)||c.has('openclose'))return '';
 if(/^(ar|ac|airconditioner|roomairconditioner|thermostat)$/.test(t)||c.has('thermostatcontroller')||c.has('temperaturesetting'))return 'ar';
 if(t==='dimmer'||(/^(light|lightbulb|dimmerswitch|bulb|luz|switch|dimmablelight|other|outlet|lightswitch|smartplug)?$/.test(t)&&
  (c.has('brightnesscontroller')||c.has('brightness')||c.has('levelcontrol')||d.ajuste?.tipo==='dimmer')))return 'dimmer';
 if(c.has('playbackcontroller')||c.has('inputcontroller')||c.has('channelcontroller')||c.has('stepspeaker'))return 'tv';
 return '';
}
function capacidades(d,meta=d?.ajuste||{}){
 const t=tipo(d),a=d?.attributes||{},faixa=a.thermostatTemperatureRange||{};
 const min=meta.min??faixa.minThresholdCelsius??16,max=meta.max??faixa.maxThresholdCelsius??30;
 const passo=meta.passo??a.thermostatTemperatureStepCelsius??0.5;
 if(!['ar','dimmer'].includes(t)||meta.tipo&&meta.tipo!==t)return null;
 if(t==='ar'&&(![min,max].every(Number.isFinite)||min>=max||![0.5,1].includes(passo)))return null;
 const modos=opcoes(meta.modos??a.availableThermostatModes);
 const velocidades=opcoes(meta.velocidades??a.availableFanSpeeds?.speeds);
 return {tipo:t,min:t==='ar'?min:0,max:t==='ar'?max:100,passo:t==='ar'?passo:1,
  modos,velocidades,acoes:opcoes(meta.acoes),energia:meta.energia===true};
}
const ajustar=(v,c)=>c.min+Math.min(Math.floor((c.max-c.min)/c.passo),Math.max(0,Math.round((v-c.min)/c.passo)))*c.passo;
function noArco(x,y,c){
 // Centro na origem. A abertura de 90° embaixo fica presa à extremidade mais próxima.
 const graus=(Math.atan2(y,x)*180/Math.PI+225)%360;
 return ajustar(c.min+(c.max-c.min)*(graus>315?0:Math.min(270,graus))/270,c);
}
function criar({cap:c,canal,vigente,mudar,memoria={},agora=Date.now,agendar=setTimeout,cancelar=clearTimeout}){
 const ar=c.tipo==='ar',campo=ar?'temperatura_alvo':'brilho',acao=ar?'temperatura':'brilho';
 let lido=null,previa=null,pedido=null,aviso='',fim=false,seq=0,leitura=0,arrastando=false;
 let prazo,mais,consulta,vencimento,pausa=false;
 const valido=()=>!fim&&vigente()&&canal.vigente();
 const tem=(op,v)=>valido()&&canal.disponivel(op,v);
 const valor=()=>ar?lido?.temperatura_alvo:lido?.ligado===false?0:lido?.brilho;
 const estado=()=>({lido,previa,pedido,aviso,valor:valor(),atual:previa??pedido?.[campo]??valor(),
   bloqueado:!valido()||!lido||!!pedido||agora()-leitura>=60000});
 function render(){if(valido())mudar(estado())}
 function limpar(){cancelar(mais);cancelar(consulta);cancelar(prazo);arrastando=false;previa=null}
 function concluir(msg){limpar();pedido=null;aviso=msg;render()}
 const conhecido=v=>Number.isFinite(v)&&v>=c.min&&v<=c.max;
 function receber(r){
  if(!valido()||!r||(r.ligado!==null&&typeof r.ligado!=='boolean')||!Number.isFinite(r.em)||r.em<=leitura||
     r.em>agora()+30000||agora()-r.em>=60000)return false;
  if(r.capAtual){
   if(c.tipo!==r.capAtual.tipo||r[campo]!=null&&(r[campo]<r.capAtual.min||r[campo]>r.capAtual.max))return false;
   Object.assign(c,r.capAtual);
  }
  if(r[campo]!=null&&!conhecido(r[campo]))return false;
  leitura=r.em;
  const {ligado,brilho,temperatura_alvo,modo,ventilacao,em}=r;
  lido={ligado,brilho,temperatura_alvo,modo,ventilacao,em};
  // Uma leitura desligada não apaga os ajustes confirmados em uso.
  const ultimo={...memoria.ler?.()};
  if(ligado===true){
   if(conhecido(r[campo])&&(ar||brilho>0))ultimo[acao]=r[campo];
   if(ar&&c.modos.includes(modo)&&chave(modo)!=='off')ultimo.modo=modo;
   if(ar&&c.velocidades.includes(ventilacao))ultimo.ventilacao=ventilacao;
   memoria.salvar?.(ultimo);
  }else if(ligado===false&&!Object.keys(ultimo).length&&conhecido(r[campo])&&(ar||brilho>0)){
   memoria.salvar?.({[acao]:r[campo]});
  }
  cancelar(vencimento);
  vencimento=agendar(()=>{if(!pedido)concluir('Atualize a leitura do aparelho.')},Math.max(1,60000+leitura-agora()));
  vencimento?.unref?.();
  if(pedido&&leitura>pedido.inicio&&Object.entries(pedido).every(([k,v])=>k==='inicio'||r[k]===v))concluir('');
  else {if(!pedido)aviso='';render()}
  return true;
 }
 async function ler(id=seq){
  if(!valido())return false;
  try{
   const leitura=await canal.ler();
   if(id!==seq||!valido())return false;
   return receber(leitura);
  }catch(e){
   if(id!==seq||!valido())return false;
   if(e?.limite){pausa=true;cancelar(consulta);if(!pedido)concluir('A central pediu uma pausa. Tente mais tarde.')}
   else if(!pedido)concluir('Não foi possível ler o aparelho.');
   return false;
  }
 }
 function enviar(op,v){
  if(estado().bloqueado||arrastando)return false;
  if(op==='energia'&&typeof v!=='boolean')return false;
  const alvo={};let corpo;
  if(op==='modo'&&(!ar||!c.modos.includes(v))||op==='brilho'&&ar)return false;
  if(op==='energia'||op==='brilho'&&v===0||op==='modo'&&chave(v)==='off'){
   const ligar=op==='energia'&&v===true;
   if(!tem('energia',ligar)||ligar===lido.ligado){
    if(!tem('energia',ligar))concluir('Sem cena para este ajuste.');
    return false;
   }
   alvo.ligado=ligar;corpo={op:'energia',valor:ligar};
   if(ligar){
    const salvo=memoria.ler?.()||{};
    for(const k of ar?['temperatura','modo','ventilacao']:['brilho']){
     const v=salvo[k];
     if(v==null||!tem(k,v))continue;
     if(k===acao&&(!conhecido(v)||ajustar(v,c)!==v||!ar&&!v))continue;
     if(k==='modo'&&(!c.modos.includes(v)||chave(v)==='off'))continue;
     if(k==='ventilacao'&&!c.velocidades.includes(v))continue;
     alvo[k===acao?campo:k]=v;corpo[k]=v;
    }
   }
  }else{
   if(!tem(op,v)||lido.ligado!==true)return false;
   if(op===acao){
    if(!conhecido(v)||ajustar(v,c)!==v||v===valor())return false;
    alvo[campo]=v;alvo.ligado=true;
   }else if(ar&&(op==='modo'||op==='ventilacao')){
    if(!(op==='modo'?c.modos:c.velocidades).includes(v)||v===lido[op])return false;
    alvo[op]=v;alvo.ligado=true;
   }else return false;
   corpo={op,valor:v};
  }
  limpar();pausa=false;const id=++seq;pedido={...alvo,inicio:agora()};aviso='';render();
  const espera=()=>valido()&&id===seq&&pedido!==null;
  prazo=agendar(()=>{if(espera())concluir('O aparelho não confirmou em 8 s.')},8000);
  // A aceitação do pedido nunca alimenta o mostrador. Só duas consultas, sem reenviar.
  consulta=agendar(async()=>{
   if(!espera())return;
   await ler(id);
   if(!pausa&&espera())consulta=agendar(()=>{if(espera())void ler(id)},Math.max(1150,6000-(agora()-pedido.inicio)));
  },2300);
  try{
   Promise.resolve(canal.enviar(corpo,espera)).catch(e=>{
    if(!espera())return;
    if(e?.limite||e?.recusado)concluir(e.limite?'A central pediu uma pausa. Tente mais tarde.':'Pedido recusado. Atualize a leitura.');
   });
  }catch{if(espera())concluir('Não foi possível enviar o pedido.')}
  return true;
 }
 function pode(){return !estado().bloqueado&&lido.ligado===true&&conhecido(valor())}
 function mover(v){
  if(!pode()||!Number.isFinite(v))return;
  cancelar(mais);arrastando=true;previa=ajustar(v,c);aviso='';render();
 }
 function soltar(cancelado=false){
  if(!arrastando)return;
  const v=previa;arrastando=false;previa=null;
  if(!cancelado&&!tem(acao,v))aviso='Sem cena para este ajuste.';
  if(cancelado||!enviar(acao,v))render();
 }
 function passo(n){
  if(!pode()||arrastando||![-1,1].includes(n)||!conhecido(valor()))return;
  const v=ajustar((previa??valor())+n*c.passo,c);
  if(!tem(acao,v))return;
  previa=v;aviso='';render();
  cancelar(mais);
  mais=agendar(()=>{const v=previa;previa=null;if(!enviar(acao,v))render()},1000);
 }
 function fechar(){fim=true;++seq;limpar();cancelar(vencimento)}
 return {estado,receber,ler,enviar,mover,soltar,passo,fechar};
}
const api={tipo,capacidades,rotulo,cor,ajustar,noArco,criar};
if(root)root.VinciAjuste=api;
if(typeof module==='object')module.exports=api;
})(typeof window==='object'?window:null);
