/* O controle só executa IDs de cenas da seleção confirmada pelo servidor. */
(function(w){
'use strict';
const A=w.VinciAjuste;
const lista=v=>Array.isArray(v)?v:[];
const unica=(a,id)=>{const l=lista(a).filter(x=>x?.id===id);return l.length===1?l[0]:null};
const negar=()=>{throw Object.assign(Error('Cena ou vínculo indisponível'),{recusado:true})};
const endpoint=w.VINCI_CASA_URL||'https://ia.uservinci.com/api/felyx-pre-vps/felix/app';
function sessao(){
 try{return typeof SESSAO==='string'&&SESSAO||localStorage.getItem('felyx_sessao')||JSON.parse(localStorage.getItem('felyx.sessao'))?.token||''}catch{return ''}
}
async function requisitar(token,produto,dados){
 if(!token||token!==sessao()||!w.VinciCasaServidor?.ativo())negar();
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),7500);
 try{
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,
   body:JSON.stringify({token,produto,...dados})});
  if(r.status===429)throw Object.assign(Error(),{limite:true});
  const j=await r.json();
  if(token!==sessao()||!r.ok||j.ok!==true)negar();
  return j;
 }finally{clearTimeout(t)}
}
async function catalogo(token,produto,vinculo){
 const j=await requisitar(token,produto,{acao:'casa',origem:'casa4d'});
 if(j.vinculada!==true||j.vinculo_servidor!==true||j.executor!=='amazon'||!j.conta_id||
    j.produto!==produto||!j.casa_id||j.vinculo_id!==vinculo||vinculo!=='ponte:'+j.casa_id)negar();
 return j;
}
// O adaptador antigo omite as capacidades. Expor apenas os metadados dos mesmos IDs.
A.integrar=function(produto){
 const srv=w.VinciCasaServidor;if(!srv)return;
 const original=srv.request;
 let cache=null;
 srv.request=async function(op,args){
  if(op==='desconectar'){cache=null;A.limparWidget(produto)}
  const token=sessao(),r=await original.call(srv,op,args);
  if(op!=='listar'||!r?.ok||!r.structureId?.startsWith('ponte:'))return r;
  if(token!==sessao())negar();
  if(cache?.token!==token||cache.vinculo!==r.structureId||cache.ate<Date.now()){
   const j=await catalogo(token,produto,r.structureId);
   if(!srv.ativo()||token!==sessao())negar();
   cache={token,vinculo:r.structureId,ate:Date.now()+60000,itens:j.aparelhos.filter(d=>d.casa_id===j.casa_id)
    .map(d=>({id:d.id,tipo:d.tipo,acoes:lista(d.acoes),comodo:d.comodo}))};
  }
  for(const d of lista(r.dispositivos)){
   if(d.origem==='google')continue;
   const item=unica(cache.itens,d.id);
   if(!item){d.liga_desliga=false;continue}
   d.tipo=String(item.tipo||'').toLowerCase();d.acoes=item.acoes;d.ambiente=item.comodo||d.ambiente;
  }
  return r;
 };
};
function chave(op,v){return op==='energia'?(v?'on':'off'):op+':'+v}
A.chaveCena=chave;
function lerObjeto(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
function leitura(d){
 const ligado=typeof d.ligado==='boolean'?d.ligado:null;
 return {ligado,brilho:d.brilho,temperatura_alvo:d.temperatura_alvo,modo:d.modo,ventilacao:d.ventilacao,
  em:d.lido_em?Date.parse(d.lido_em):Date.now()};
}
A.vinculoGoogle=function(){
 if(!w.VinciGoogleExtra?.ligado())return null;
 const v=lerObjeto('felyx.googleExtra.v1:'+w.VinciGoogleHouseOwner());
 return v.provider==='google'?w.VinciGoogleHouse.identity(v):null;
};
A.canal=async function(api,vigente){
 const {id,produto,tipo}=api,token=sessao(),bridge=w.VinciGoogleHouseBridge;
 const original=bridge.getState(),vinculo=original.structureId,google=id.startsWith('g:');
 const extra=google?A.vinculoGoogle():null;
 if(google&&!extra)return null;
 let revogado=false;
 function atual(){
  const s=bridge.getState();
  return !revogado&&(!google||w.VinciGoogleHouse.sameIdentity(extra,A.vinculoGoogle()))&&vigente()&&s.verified===true&&s.structureId===vinculo&&s.email===original.email&&
   s.accountId===original.accountId&&token===sessao()&&w.VinciGoogleHouseAllowed?.()===true&&w.VinciCasaServidor?.ativo();
 }
 if(!atual())return null;
 const j=await catalogo(token,produto,vinculo);
 if(!atual())return null;
 const dono=j.conta_id,casa=j.casa_id;
 const obter=c=>{
  if(!atual()||c.conta_id!==dono||c.casa_id!==casa){revogado=true;negar()}
  const d=google?A.aparelho(id):unica(c.aparelhos,id);
  if(!d||(!google&&d.casa_id!==casa)||A.tipo(d)!==tipo){revogado=true;negar()}
  const pares=lista(c.casa4d?.pares).filter(x=>x.aparelho_id===id);
  if(pares.length>1)negar();
  const par=pares[0]||{};
  if(par.controle&&par.controle.tipo!==tipo)negar();
  return {par,d};
 };
 const {par,d}=obter(j);
 const cap=A.capacidades(d,par.controle||d.ajustes||d.ajuste);
 const nativo=!!(par.controle&&j.casa4d?.ar_dimmer===1&&!google);
 if(!cap)return null;
 const escopo='vinci.ajuste.v1.'+JSON.stringify([produto,dono,casa,vinculo,id,tipo,extra?.accountId||extra?.email,extra?.structureId]);
 const salvarEm=escopo+'.cenas';
 const visiveis=new Map();
 for(const tile of api.scenes()){
  const k=tile.googleSceneId;visiveis.set(k,visiveis.has(k)?null:tile);
 }
 const valida=(cat,ref)=>{
  if(typeof ref!=='string'||!ref||!atual())return false;
  const s=unica(cat.cenas,ref),tile=cat===j?visiveis.get(ref):api.find('',ref);
  return !!(s&&s.casa_id===casa&&s.tipo==='CENA'&&s.executavel!==false&&tile&&
    tile.googleSceneId===ref&&tile.googleExecutable!==false&&!tile.houseRemoved&&!unica(cat.aparelhos,ref));
 };
 function cena(cat,par,op,v){
  if((op==='brilho'&&v===0)||(op==='modo'&&String(v).toLowerCase()==='off'))return cena(cat,par,'energia',false);
  const locais=lerObjeto(salvarEm),legado=lerObjeto(api.chave+'.atalhos');
  const ref=(k,padrao)=>Object.hasOwn(locais,k)?locais[k]:padrao??(legado.version===1?legado.bindings?.[k]?.id:null);
  if(op==='energia'){
   if(typeof v!=='boolean')return null;
   const on=ref('on',par.cena_on),off=ref('off',par.cena_off);
   if(on===off)return null;
   const r=v?on:off;return valida(cat,r)?r:null;
  }
  if(!['brilho','temperatura','modo','ventilacao'].includes(op))return null;
  const r=ref(chave(op,v),par.cenas?.[op]?.[String(v)]);
  return valida(cat,r)?r:null;
 }
 const ids=new Map();
 function vinculoCena(op,v){
  const k=chave(op,v);
  if(!ids.has(k))ids.set(k,cena(j,par,op,v));
  return ids.get(k);
 }
 const disponivel=(op,v)=>!!vinculoCena(op,v);
 function associar(op,v,ref){
  if(!atual()||ref&&!valida(j,ref))return false;
  const k=chave(op,v);
  if(op==='energia'&&ref&&ref===vinculoCena('energia',!v))return false;
  try{
   const novo=JSON.stringify({...lerObjeto(salvarEm),[k]:ref||null});
   localStorage.setItem(salvarEm,novo);ids.clear();return localStorage.getItem(salvarEm)===novo;
  }catch{return false}
 }
 async function conferir(){
  if(!atual())negar();
  try{
   const c=await catalogo(token,produto,vinculo);
   return {c,...obter(c)};
  }catch(e){if(e.recusado)revogado=true;throw e}
 }
 
 async function ler(){
  if(!atual())negar();
  if(google)return leitura(A.aparelho(id));
  if(!nativo){
   // A central antiga fornece um retrato da casa, sem ID por linha. Exigir correspondência única.
   const r=await requisitar(token,produto,{acao:'estados',casa_id:casa,vinculo_id:vinculo});
   if(!atual()||r.casa_id!==casa||r.vinculo_id&&r.vinculo_id!==vinculo)negar();
   const mesmo=x=>x.nome===d.nome&&x.tipo===d.tipo;
   const linhas=lista(r.estados).filter(mesmo);
   const em=Date.parse(r.lido_em);
   if(linhas.length!==1||j.aparelhos.filter(mesmo).length!==1||!Number.isFinite(em)||
      Date.now()-em>=60000||em>Date.now()+30000)return leitura({ligado:null});
   const registro=leitura(linhas[0]);registro.em=em;return registro;
  }
  const r=await requisitar(token,produto,{acao:'estados',origem:'casa4d',casa_id:casa,vinculo_id:vinculo,aparelho_id:id});
  if(!atual()||r.casa_id!==casa||r.vinculo_id!==vinculo||r.aparelho_id!==id||r.fonte!=='amazon'||!r.lido_em)negar();
  return leitura(r);
 }
 async function enviar(pedido,pendente){
  const itens=[[pedido.op,pedido.valor]];
  if(pedido.op==='energia'&&pedido.valor===true){
   for(const k of ['modo','temperatura','ventilacao','brilho'])if(pedido[k]!=null)itens.push([k,pedido[k]]);
  }
  const ids=itens.map(([op,v])=>vinculoCena(op,v));
  if(ids.some(id=>!id))negar();
  for(let i=0;i<ids.length;i++){
   if(!pendente()||!atual())negar();
   const {c,par:p}=await conferir();
   if(!pendente()||!atual()||itens.some(([op,v],k)=>ids[k]!==cena(c,p,op,v)))negar();
   const r=await requisitar(token,produto,{acao:'comando',acao_alvo:'ativar',alvo_id:ids[i],casa_id:casa,vinculo_id:vinculo});
   if(!atual()||r.confirmado!==true)negar();
  }
 }
 return {cap,executor:google?'google':'amazon',comodo:par.comodo||d.comodo,escopo,vinculo_id:extra?.structureId||vinculo,aparelho_id:google?id.slice(2):id,
  vigente:atual,disponivel,vinculoCena,associar,cenas:()=>api.scenes().filter(t=>valida(j,t.googleSceneId)),
  inicial:google?leitura(d):null,ler,enviar};
};
})(window);
