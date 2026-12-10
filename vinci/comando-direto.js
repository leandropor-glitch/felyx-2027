/* Comandos simples: sessão existente validada pelo servidor, sem repetição após envio. */
(function(root){
'use strict';
const PRODUCTS=new Set(['felyx','leda','leo']);
const TIMING=Symbol('vinci-command-timing');
function simpleCommand(text){
 if(typeof text!=='string'||text.length>256||/[\r\n;,.:!?/&]/.test(text))return false;
 const match=/^(ligar|liga|acender|acende|desligar|desliga|apagar|apaga|ativar|ativa)\s+(\S.*)$/i.exec(text.trim());
 if(!match)return false;
 const target=match[2].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 // Só uma ação imediata e um alvo. Frase temporal, condicional ou composta fica na rota original.
 if(/\b(?:e|ou|nem|se|caso|quando|enquanto|depois|antes|entao|amanha|hoje|ontem|agora|sempre|nunca|em|daqui|dentro|durante|ate|apos|desde|cada|todo|toda|todos|todas|as|amanhecer|anoitecer|madrugada)\b/.test(target))return false;
 if(/\b(?:a|na|pela)\s+(?:noite|manha|tarde)\b/.test(target))return false;
 if(/\b(?:as?|pelas?)\s*\d|\b\d+\s*(?:h|horas?|minutos?|min|segundos?|s)\b/.test(target))return false;
 return !/\s\+\s/.test(target);
}
function uncertainResult(){
 return {ok:false,erro:'confirmacao_indisponivel',enviado:null,confirmado:false,sem_confirmacao:true,nao_repetir:true,text:'Não recebi confirmação da central. O comando pode ter sido recebido.',responda:'Informe que não recebeu confirmação. Não repita nem use outro caminho; só execute novamente se o usuário fizer um novo pedido explícito.'};
}
function toolResult(response,data){
 if(!data||typeof data!=='object')data=uncertainResult();
 const ok=response?.ok!==false&&data.ok===true&&data.confirmado!==false&&data.sem_confirmacao!==true;
 return {ok,resposta:String(data.text||data.mensagem||data.resposta||data.erro||'A central não confirmou o comando.').replace(/\balexa\b/gi,'Vinci'),enviado:typeof data.enviado==='boolean'?data.enviado:null,confirmado:typeof data.confirmado==='boolean'?data.confirmado:null,sem_confirmacao:data.sem_confirmacao===true,nao_repetir:true,responda:ok?'Confirme uma vez. Não execute novamente sem um novo pedido explícito do usuário.':'Informe que não recebeu confirmação; não afirme que o comando foi concluído. Não repita nem use outro caminho, mesmo em timeout ou erro; só execute novamente com um novo pedido explícito do usuário.'};
}
function commandText(name,action,scenes=[]){
 const target=String(name||'').trim(),verb=String(action||'').trim().toLowerCase();
 if(!target)throw Error('Escolha o dispositivo ou a cena.');
 if(/^(desligar|desliga|apagar|apaga)$/.test(verb))return 'desligar '+target;
 if(/^(ligar|liga|acender|acende)$/.test(verb))return 'ligar '+target;
 if(/^(ativar|ativa)$/.test(verb)){
  const scene=scenes.map(c=>typeof c==='string'?c:String(c?.nome||'')).find(c=>c.toLocaleLowerCase()===target.toLocaleLowerCase());
  return 'ativar cena '+(scene||target);
 }
 throw Error('Use ligar, desligar ou ativar.');
}
// Só relógios e resultados em memória; não guarda fala, token, nome ou identificador da casa.
function createMetrics(now=()=>performance.now()){
 let sequence=0;const records=new Map();
 function begin(product){
  if(!PRODUCTS.has(product))return null;
  const id=++sequence;records.set(id,{id,produto:product,inicio:now(),eventos:{},ok:null});
  while(records.size>50)records.delete(records.keys().next().value);
  return id;
 }
 function mark(id,event){
  if(!['http_inicio','http_fim','ferramenta_retorno','ui_pronto','tool_response','primeiro_audio_recebido'].includes(event))return;
  const row=records.get(id);if(row&&row.eventos[event]===undefined)row.eventos[event]=Math.max(0,now()-row.inicio);
 }
 function result(id,ok){const row=records.get(id);if(row){row.ok=ok===true;if(!row.ok)row.closed=true;}mark(id,'ferramenta_retorno');}
 function response(ids){for(const id of ids)mark(id,'tool_response');}
 function audio(product){
  for(const row of records.values())if(row.produto===product&&!row.closed&&row.ok===true&&row.eventos.tool_response!==undefined&&now()-row.inicio-row.eventos.tool_response<60000&&row.eventos.primeiro_audio_recebido===undefined)mark(row.id,'primeiro_audio_recebido');
 }
 function endTurn(product){for(const row of records.values())if(row.produto===product)row.closed=true;}
 function snapshot(){return Array.from(records.values(),row=>({id:row.id,produto:row.produto,ok:row.ok,marcos_ms_desde_tool_call:{...row.eventos},limite:'Não mede início da fala humana nem reprodução audível; UI = callback Pronto; áudio = primeiro pacote recebido após toolResponse.'}));}
 return {begin,mark,result,response,audio,endTurn,snapshot};
}
const metrics=createMetrics();
function timedBody(body,id){if(id!=null)Object.defineProperty(body,TIMING,{value:id});return body;}
function createTransport(product,legacy,options={}){
 if(!PRODUCTS.has(product)||typeof legacy!=='function')throw Error('Transporte de casa inválido.');
 const fetcher=options.fetch||((...args)=>fetch(...args)),measure=options.metrics||metrics;
 const endpoint='https://ia.uservinci.com/api/'+product+'-comando-direto';
 return async function(body){
  if(!body||body.acao!=='comando'||!simpleCommand(body.texto))return legacy(body);
  // O backend deriva cliente/casa do token. Nenhuma identidade declarada pelo cliente é enviada.
  const payload={acao:'comando',token:body.token,texto:body.texto.trim()};
  const timing=body[TIMING];measure.mark(timing,'http_inicio');
  try{
   return await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(payload),signal:AbortSignal.timeout(45000)});
  }catch(error){
   return {ok:false,status:0,json:async()=>uncertainResult()};
  }finally{measure.mark(timing,'http_fim');}
  // Sem fallback: a central pode ter recebido o comando mesmo após timeout ou falha de rede.
 };
}
const api={simpleCommand,commandText,createTransport,createMetrics,timedBody,metrics,uncertainResult,toolResult};
if(typeof module==='object'&&module.exports)module.exports=api;
if(root)root.VinciComandoDireto=api;
})(typeof window==='object'?window:null);
