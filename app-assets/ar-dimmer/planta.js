/* Somente o aplicativo pai resolve alvos. A planta nunca fornece um comando livre. */
(function(w) {
 'use strict';
 const A=w.VinciAjuste;
 const invalido=()=>{throw Error('Confira a casa e o aparelho antes de continuar.')};
 const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 const unico=(l,id)=>{const xs=l.filter(d=>d.id===id);return xs.length===1?xs[0]:null};
 const tipos={switch:'switch',lightswitch:'switch',smartplug:'switch',outlet:'switch',light:'luz',lightbulb:'luz',bulb:'luz',luz:'luz',fan:'ventilador',ventilador:'ventilador',speaker:'som',curtain:'cortina',blind:'cortina',cortina:'cortina',shade:'cortina'};
 const omitidos=new Set(['sem ambiente','sem comodo','cenas','favoritos','todos']);
 const sala=s=>typeof s==='string'&&!omitidos.has(normal(s))?s.trim():'';
 const idEscopo=async valores=>Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(valores)))),v=>v.toString(16).padStart(2,'0')).join('');
 A.planta=function({produto,grade,abrir,consulta,comando}){
  if(!['felyx','leda'].includes(produto))return;
  function contexto(){
   const b=w.VinciGoogleHouseBridge,v=b?.getState?.(),owner=w.VinciGoogleHouseOwner?.();
   if(!owner||owner==='signed-out'||!w.VinciCasaServidor?.ativo()||!w.VinciGoogleHouseAllowed?.()||
      v?.verified!==true||!v.structureId?.startsWith('ponte:')||!(v.accountId||v.email))invalido();
   const inv=b.getInventory();
   if(!inv||inv.structureId!==v.structureId||!w.VinciGoogleHouse.sameIdentity(v,inv))invalido();
   return {v,inv,owner,key:[produto,owner,v.accountId||v.email,v.structureId]};
  }
  const itensAtuais=ctx=>{
   const itens=[],l=grade().filter(t=>!t.houseRemoved&&w.VinciGoogleHousePermittedTile?.(t)===true);
   const ds=ctx.inv.dispositivos||[],cs=ctx.inv.cenas||[],todos=[...ds,...cs];
   for(const d of todos){
    if(!d.id||!d.nome||unico(todos,d.id)!==d||d.origem==='google'||d.id.startsWith('g:')||d.importada)continue;
    const cena=cs.includes(d);
    const tile=l.filter(t=>(cena?t.googleSceneId:t.googleDeviceId)===d.id);
    if(tile.length!==1||cena&&(d.executavel===false||tile[0].googleExecutable===false))continue;
    const t=tile[0],comodo=sala(d.comodo)||sala(d.ambiente)||sala(t.s);
    const tipo=cena?'cena':A.tipo(d)||tipos[normal(d.tipo).replace(/[_ -]/g,'')];
    if(!tipo||(!cena&&!comodo)||/^(camera|door|lock|garage|security|alarm)/.test(normal(d.tipo)))continue;
    const acoes=[];
    if(cena)acoes.push('executar');
    if(['dimmer','ar'].includes(tipo))acoes.push('controle');
    if(!cena&&tipo!=='cortina'&&d.liga_desliga===true&&d.acoes?.includes('PowerController'))acoes.push('ligar','desligar');
    if(acoes.length){
     const pode=op=>Array.isArray(d.ajuste_direto)&&d.ajuste_direto.includes(op);
     const cap=['dimmer','ar'].includes(tipo)&&A.capacidades?.(d);
     itens.push({id:d.id,nome:d.nome,tipo,comodo,acoes,...(cap?{capacidades:tipo==='ar'?
      {...(pode('temperatura')?{temperatura:{min:cap.min,max:cap.max,passo:cap.passo}}:{}),modos:pode('modo')?cap.modos:[],velocidades:pode('ventilacao')?cap.velocidades:[]}:
      {brilho:pode('brilho')}}:{}),tile:t});
    }
   }
   return itens;
  };
  const catalogo=async()=>{
   try{
    const c=contexto(),escopo=await idEscopo(c.key);
    if(JSON.stringify(c.key)!==JSON.stringify(contexto().key))return null;
    return {escopo,itens:itensAtuais(contexto()).map(({tile,...d})=>d)};
   }catch{return null}
  };
  let pendente=false;
  async function executar({escopo,id,tipo,acao}){
   if(pendente||!escopo||!id||!tipo||!acao)invalido();
   pendente=true;
   try{
    const c=contexto(),origem=JSON.stringify(c.key),inicial=unico(itensAtuais(c),id);
    if(!inicial||inicial.tipo!==tipo||!inicial.acoes.includes(acao)||escopo!==await idEscopo(c.key))invalido();
    const validar=()=>{
     const agora=contexto(),item=unico(itensAtuais(agora),id);
     if(origem!==JSON.stringify(agora.key)||!item||item.tipo!==tipo||item.comodo!==inicial.comodo||item.nome!==inicial.nome||!item.acoes.includes(acao))invalido();
     return item;
    };
    validar();
    const {dados,mesmaSessao}=await consulta(c.v.structureId);
    const item=validar(),alvo=unico([...(dados.cenas||[]),...(dados.aparelhos||[])],id);
    if(!mesmaSessao()||!alvo||alvo.casa_id!==dados.casa_id||alvo.nome!==item.nome||
       (sala(alvo.comodo)&&sala(alvo.comodo)!==item.comodo)||
       (tipo==='cena')!==(alvo.tipo==='CENA')||alvo.executavel===false)invalido();
    const base={escopo,id,tipo,ok:true,confirmado:false};
    if(acao==='controle'){
     if(A.tipo(alvo)!==tipo)invalido();
     abrir(item.tile);
     return {...base,aberto:!!w.document.getElementById('controleCasa')?.open};
    }
    if(tipo!=='cena'&&(!alvo.acoes?.includes('PowerController')||!['ligar','desligar'].includes(acao)))invalido();
    const r=await comando(dados,id,acao==='executar'?'ativar':acao,mesmaSessao);
    validar();if(!mesmaSessao())invalido();
    return {...base,ok:r.ok===true,confirmado:r.ok===true&&r.confirmado===true,enviado:r.enviado===true};
   }finally{pendente=false}
  }
  /* Valor escolhido na planta ou por voz. Usa o mesmo canal do painel: só vai o que a central liberou
     para este ID e cômodo, e só volta confirmado=true com a leitura do aparelho batendo com o pedido. */
  async function ajustar({escopo,id,tipo,op,valor}){
   if(pendente||!escopo||!id||!A.canal||!A.criar||!['ar','dimmer'].includes(tipo)||!['energia','brilho','temperatura','modo','ventilacao'].includes(op))invalido();
   pendente=true;let controle;
   try{
    const c=contexto(),origem=JSON.stringify(c.key),item=unico(itensAtuais(c),id);
    if(!item||item.tipo!==tipo||escopo!==await idEscopo(c.key))invalido();
    const vigente=()=>{
     try{const x=contexto(),n=unico(itensAtuais(x),id);
      return origem===JSON.stringify(x.key)&&n?.tipo===tipo&&n.comodo===item.comodo&&n.nome===item.nome}catch{return false}
    };
    const cenas=()=>grade().filter(t=>t.googleSceneId&&!t.houseRemoved&&w.VinciGoogleHousePermittedTile?.(t)===true);
    const chave='felyx.rc.botoes.v2.'+JSON.stringify([w.document.documentElement.dataset.produto2027,c.owner,c.v.accountId||c.v.email,c.v.structureId,id]);
    const api={id,produto,tipo,chave,sala:item.comodo,scenes:cenas,find:(n,ref)=>{const l=cenas().filter(t=>ref?t.googleSceneId===ref:t.n===n);return l.length===1?l[0]:null}};
    const canal=await A.canal(api,vigente),base={escopo,id,tipo,ok:false,confirmado:false,enviado:false};
    if(!canal||canal.cap?.tipo!==tipo)return {...base,mensagem:'A central ainda não liberou este ajuste.'};
    const esperado=x=>op==='energia'?x?.ligado===valor:op==='brilho'?x?.ligado===true&&x.brilho===valor:
      op==='temperatura'?x?.ligado===true&&x.temperatura_alvo===valor:x?.ligado===true&&x[op]===valor;
    let mudou=()=>{};
    controle=A.criar({cap:canal.cap,canal,vigente,mudar:()=>mudou()});
    if(!await controle.ler())return {...base,mensagem:'Sem leitura do aparelho agora. Nada foi enviado.'};
    const enviar=(o,v)=>new Promise(resolve=>{
     mudou=()=>{const e=controle.estado();if(!e.pedido)resolve(e)};
     const t=setInterval(()=>{if(!vigente()){clearInterval(t);resolve(null)}},250);
     const r=resolve;resolve=x=>{clearInterval(t);mudou=()=>{};r(x)};
     if(!controle.enviar(o,v))resolve(controle.estado());
    });
    const lido=()=>{const l=controle.estado().lido||{};return {...(typeof l.ligado==='boolean'?{ligado:l.ligado}:{}),
      ...(Number.isFinite(l.brilho)?{brilho:l.brilho}:{}),...(Number.isFinite(l.temperatura_alvo)?{temperatura:l.temperatura_alvo}:{}),
      ...(l.modo?{modo:l.modo}:{}),...(l.ventilacao?{velocidade:l.ventilacao}:{})}};
    if(esperado(controle.estado().lido))return {...base,ok:true,confirmado:true,estado:lido()};
    if(!canal.disponivel(op,valor))return {...base,estado:lido(),mensagem:'Este valor não está liberado para o aparelho.'};
    if(op!=='energia'&&controle.estado().lido?.ligado!==true){
     await enviar('energia',true);
     if(!vigente()||controle.estado().lido?.ligado!==true)return {...base,enviado:true,estado:lido(),mensagem:'O aparelho não confirmou que ligou.'};
    }
    if(!esperado(controle.estado().lido))await enviar(op,valor);
    if(!vigente())return {...base,enviado:true,mensagem:'A casa mudou antes da confirmação.'};
    const certo=esperado(controle.estado().lido);
    return {...base,ok:certo,enviado:true,confirmado:certo,estado:lido(),mensagem:certo?'':'O aparelho não confirmou o ajuste.'};
   }finally{controle?.fechar();pendente=false}
  }
  w.VinciPlantaCasa=Object.freeze({catalogo,executar,ajustar});
 };
})(window);

