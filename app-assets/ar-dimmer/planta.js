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
    if(acoes.length)itens.push({id:d.id,nome:d.nome,tipo,comodo,acoes,tile:t});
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
  w.VinciPlantaCasa=Object.freeze({catalogo,executar});
 };
})(window);

