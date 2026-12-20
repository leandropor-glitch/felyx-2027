/* Native Google contract: authenticated account + explicit structure, no legacy house fallback. */
(function(root){
'use strict';
const REQUIRED=['status','conectar','desconectar','listar'];
const ACCOUNT_ID=/^gh4_[0-9a-f]{64}$/;
function contract(record){
 if(!record)return 0;
 return record.contractVersion??record.houseContractVersion??(record.accountId?4:3);
}
function identity(record){
 if(typeof record?.structureId!=='string'||!record.structureId.trim())return null;
 const {structureId,accountId,email}=record;
 if(contract(record)===4&&typeof accountId==='string'&&ACCOUNT_ID.test(accountId))return {accountId,structureId};
 if(contract(record)===3&&!accountId&&typeof email==='string'&&email.trim())return {email,structureId};
 return null;
}
function sameIdentity(expected,actual){
 const first=identity(expected),second=identity(actual);
 return !!first&&!!second&&first.structureId===second.structureId&&
  (first.accountId?first.accountId===second.accountId:first.email===second.email);
}
// 04/12/2026 (Leandro): erro técnico nunca aparece na tela. Vira frase simples e o detalhe vai em silêncio para o canal de falhas.
const TECH=/Error Domain=|Code=\d|UserInfo=|NSLocalized|couldn.t be completed|googlemac_|GHP[A-Z]|NO_ROUTE_FOUND|Command failed|access_denied|AuthorizationError|ghp\.runtime/i;
function reportSilently(detail){try{const f=typeof window==='object'&&window.vinciFalha;if(typeof f==='function')f('Google (casa)',detail);}catch(e){}}
function friendly(detail){
 if(/NO_ROUTE_FOUND|No route found/i.test(detail))return 'Não consegui falar com esse aparelho agora. Confira se ele está ligado e conectado à internet. Deixa eu dar uma olhadinha aqui.';
 if(/AuthorizationError|access_denied|Autoriza(ç|c)ão Google/i.test(detail))return 'A casa não liberou o acesso desta conta. Tente de novo.';
 if(/OFFLINE|offline|unreachable|timed? ?out/i.test(detail))return 'Esse aparelho não respondeu agora. Confira se ele está ligado e conectado à internet.';
 return 'Não consegui concluir agora. Deixa eu dar uma olhadinha aqui.';
}
function message(error) {
 const detail=String(error||'A casa não confirmou a solicitação.');
 if(TECH.test(detail)){reportSilently(detail);return friendly(detail);}
 if(detail.includes('Home.Permissions.API') && /API_UNAVAILABLE|is not available on this device/i.test(detail)){
  return 'O aplicativo não conseguiu abrir a autorização da casa. Atualize o aplicativo e tente novamente.';
 }
 return String(detail).replace(/Google ?Home|Google/g,'a casa');
}
// 04/12/2026 (Leandro): cenas importadas da Amazon e operadas pelo Google. Ficam guardadas por conta+casa Google;
// cada cena é uma lista de aparelhos do Google para ligar ou desligar.
const SCENE_PREFIX='vinci-cena:';
function sceneKey(r){const i=identity(r);return i?'vinci-cenas-importadas:'+(i.accountId||i.email)+':'+i.structureId:'';}
function importedScenes(r){try{const k=sceneKey(r);if(!k)return [];const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v.filter(c=>c&&typeof c.id==='string'&&c.id.startsWith(SCENE_PREFIX)&&c.nome&&Array.isArray(c.acoes)&&c.acoes.length):[];}catch(e){return [];}}
function saveImportedScenes(r,list){const k=sceneKey(r);if(!k)return false;try{localStorage.setItem(k,JSON.stringify((list||[]).map(c=>({id:c.id||SCENE_PREFIX+String(c.nome).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-'),nome:String(c.nome),acoes:(c.acoes||[]).map(a=>({id:String(a.id),ligar:!!a.ligar}))})).filter(c=>c.acoes.length)));return true;}catch(e){return false;}}
function clearImportedScenes(r){for(const k of [sceneKey(r),txtKey(r)])if(k)try{localStorage.removeItem(k);}catch(e){}}
// 05/12/2026 (Leandro, AGENTE CRIAR CENAS): cenas escritas em cena.txt ("Cenas <apto>_<casa Google>/<cena>/cena.txt"),
// geradas em cenas-casas.js e gravadas na conta+casa Google do cliente. Cada passo vai pelo Google, um aparelho de cada vez.
// O que o Google não entrega (botão DIY do receiver, TV por infravermelho, brilho) fica marcado como fora, nunca fingido.
const TXT_PREFIX='vinci-cena:txt:';
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9+\-]/g,'');
const PROTEGIDO=/cam|lock|fechad|door_lock|doorlock/i;
function txtKey(r){const i=identity(r);return i?'vinci-cenas-txt:'+(i.accountId||i.email)+':'+i.structureId:'';}
function txtDefinitions(r,houseName){
 const k=txtKey(r);if(!k)return [];
 const defs=root?.VinciCenasCasas||(typeof module==='object'&&module.exports&&typeof require==='function'?(()=>{try{return require('./cenas-casas.js');}catch(e){return null;}})():null);
 const casa=defs&&Array.isArray(defs.casas)?defs.casas.find(c=>norm(c.casa)&&norm(c.casa)===norm(houseName)):null;
 try{
  // 05/12/2026 (Leandro): a conta no servidor manda. O arquivo publicado só preenche o aparelho vazio (sem internet na primeira vez).
  if(casa&&!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({versao:defs.versao,casa:casa.casa,apto:casa.apto,cenas:casa.cenas}));
  const saved=JSON.parse(localStorage.getItem(k)||'null');
  // Cópia no servidor, por conta: o arquivo da casa manda a cópia local para a conta; sem arquivo, a conta devolve as cenas.
  try{root?.VinciCenasConta?.sincronizar({estrutura:identity(r).structureId,casa:houseName,local:saved,aplicar:d=>{try{localStorage.setItem(k,JSON.stringify(d));}catch(e){}}});}catch(e){}
  return saved&&Array.isArray(saved.cenas)?saved.cenas:[];
 }catch(e){return [];}
}
function resolveTxtScene(def,house,all){
 const devices=(house.dispositivos||[]).filter(d=>d&&d.id&&d.liga_desliga===true&&!PROTEGIDO.test(String(d.tipo||'')));
 const native=(house.cenas||[]).filter(c=>c&&c.id&&c.executavel===true&&!String(c.id).startsWith('vinci-cena:'));
 // Canal usado por dois botões diferentes (ex.: Mesa do Café e Mesa da Sala) só vale com o nome completo.
 const owners=new Map();for(const d of all||[])for(const p of d.passos||[])if(p.alvo&&!p.alvo.generico){const k=norm(p.alvo.k);if(!owners.has(k))owners.set(k,new Set());owners.get(k).add(norm(p.alvo.b));}
 function device(alvo){
  const cands=alvo.generico?[alvo.b]:[alvo.b+' '+alvo.k,alvo.k+' '+alvo.b,...((owners.get(norm(alvo.k))?.size||0)>1?[]:[alvo.k])];
  let ambiguous=false;
  for(const cand of cands){
   let m=devices.filter(d=>norm(d.nome)===norm(cand));
   if(m.length>1&&alvo.c&&!/^grupo:/i.test(alvo.c)){const inRoom=m.filter(d=>norm(d.ambiente)===norm(alvo.c));if(inRoom.length===1)m=inRoom;}
   if(m.length===1)return {dev:m[0]};if(m.length>1)ambiguous=true;
  }
  return {why:ambiguous?'nome repetido no Google':'não encontrei no Google'};
 }
 const plano=[],fora=[];
 for(const p of def.passos||[]){
  if(p.t==='esperar'){plano.push({t:'esperar',s:Number(p.s)||0});continue;}
  if(p.t==='set'||p.t==='inv'){const r=device(p.alvo);if(r.dev)plano.push({t:p.t,id:String(r.dev.id),ligar:!!p.ligar,desc:p.desc});else fora.push(p.desc+' ('+r.why+')');continue;}
  if(p.t==='brilho'){fora.push(p.desc+' '+p.valor+'% (brilho não chega pelo Google neste app)');continue;}
  if(p.t==='cena'){const names=(p.nomes||[]).map(norm).filter(Boolean);const m=native.filter(c=>names.includes(norm(c.nome)));if(m.length===1)plano.push({t:'cena',id:String(m[0].id),vezes:Math.max(1,Math.min(20,Number(p.vezes)||1)),desc:p.desc});else fora.push(p.desc+' (não disponível pelo Google)');continue;}
  if(p.t==='comodo'){
   const room=(house.dispositivos||[]).filter(d=>d&&norm(d.ambiente)===norm(p.comodo));
   const ok=room.filter(d=>d.liga_desliga===true&&!PROTEGIDO.test(String(d.tipo||'')));
   const prot=room.filter(d=>PROTEGIDO.test(String(d.tipo||'')));
   if(ok.length)ok.forEach(d=>plano.push({t:'set',id:String(d.id),ligar:!!p.ligar,desc:p.desc+' · '+d.nome}));else fora.push(p.desc+' (nenhum aparelho desse cômodo chega pelo Google)');
   if(prot.length)fora.push(prot.map(d=>d.nome).join(', ')+' (câmera/fechadura fica fora)');
   continue;
  }
  fora.push(String(p.desc||'passo')+' (não entendi)');
 }
 const executavel=plano.some(x=>x.t!=='esperar');
 return {id:TXT_PREFIX+norm(def.nome),nome:String(def.nome),executavel,importada:true,txt:true,plano,fora,motivo:executavel?'':'Nenhuma ação desta cena chega pelo Google: '+fora.join('; ')+'.'};
}
function txtScenes(r,house,houseName){const defs=txtDefinitions(r,houseName);return defs.map(d=>resolveTxtScene(d,house,defs));}
function createBridge(host, options={}){
 const pending=new Map();let sequence=0,generation=0,inventory=null;
 let state={connected:false,verified:false,contractVersion:0,accountId:'',email:'',structureId:'',house:'',available:available(),checked:false,capable:false,operations:[]};
 const previous=host.felyxGoogleHomeResposta;
 const owner=()=>options.getOwner?.();
 const emit=()=>options.onState?.({...state,operations:[...state.operations]});
 function invalidate(){inventory=null;state={...state,connected:false,verified:false,accountId:'',email:'',structureId:'',house:''};emit();}
 function cancel(){generation++;invalidate();for(const [id,job] of pending){host.clearTimeout(job.timer);job.reject(Error('A sessão da casa mudou. Tente novamente.'));pending.delete(id);}}
 host.felyxGoogleHomeResposta=function(id,raw){
  const job=pending.get(String(id));if(!job){if(typeof previous==='function')previous(id,raw);return;}
  pending.delete(String(id));host.clearTimeout(job.timer);
  if(job.generation!==generation||job.owner!==owner()){job.reject(Error('A conta do aplicativo mudou. Tente novamente.'));return;}
  try{const value=typeof raw==='string'?JSON.parse(raw):raw;if(!value||typeof value!=='object')throw Error('Resposta inválida.');job.resolve(value);}catch(e){job.reject(e);}
 };
 // 05/12/2026: conta com casa no servidor (Amazon) usa o mesmo contrato pelo servidor (casa-servidor.js).
 function servidor(){const s=host.VinciCasaServidor;return s&&typeof s.ativo==='function'&&s.ativo()?s:null;}
 function available(){return !!((!options.nativeOnly&&!options.userVinci&&servidor())||host.webkit?.messageHandlers?.felyx?.postMessage||host.FelyxAndroid?.googleHome);}
 function request(op,args={}){
  if(op==='reconciliar'&&(!options.userVinci||!state.operations.includes(op)||
     Object.keys(args).length!==2||typeof args.accountId!=='string'||typeof args.structureId!=='string'))
   return Promise.reject(Error('A conferência exige somente a identidade da casa vinculada.'));
  if (options.userVinci) {
   const authorized=options.userVinci.current();
   if (!authorized) return Promise.reject(Error('Conecte sua casa Vinci primeiro.'));
   const checksIdentity=op!=='conectar'&&(op!=='status'||args.structureId||args.accountId);
   if (checksIdentity &&
       (args.structureId!==authorized.structureId||args.accountId!==authorized.accountId))
    return Promise.reject(Error('A operação não corresponde à casa Vinci vinculada.'));
  }
  const srv=(options.nativeOnly||options.userVinci)?null:servidor();if(srv){const o=owner(),g=generation;return srv.request(op,args).then(v=>{if(g!==generation||o!==owner())throw Error('A conta do aplicativo mudou. Tente novamente.');return v;});}
  if(!available())return Promise.reject(Error('A vinculação da casa precisa de um aplicativo compatível.'));
  return new Promise((resolve,reject)=>{
   const id='vinci-google-'+Date.now()+'-'+(++sequence);
   const timer=host.setTimeout(()=>{pending.delete(id);reject(Error('A casa não respondeu a tempo. Tente novamente.'));},op==='conectar'?900000:(op==='lerPrints'?180000:30000));
   pending.set(id,{resolve,reject,timer,owner:owner(),generation});
   try{if(host.webkit?.messageHandlers?.felyx?.postMessage)host.webkit.messageHandlers.felyx.postMessage({tipo:'googleHome',id,op,args});else host.FelyxAndroid.googleHome(JSON.stringify({id,op,args}));}
   catch(e){host.clearTimeout(timer);pending.delete(id);reject(e);}
  });
 }
 function snapshot(){const g=generation,o=owner();return ()=>{if(g!==generation||o!==owner())throw Error('A sessão da casa mudou. Tente novamente.');};}
 function update(response,connecting=false){
  if(response.ok!==true){invalidate();throw Error(message(response.aviso||response.erro));}
  const operations=Array.isArray(response.operations)?response.operations.filter(x=>typeof x==='string'):[];
  const version=response.houseContractVersion;
  const capable=(version===3||version===4)&&REQUIRED.every(op=>operations.includes(op));
  const binding=options.getBinding?.();
  const sameBinding=binding?.provider==='google'&&binding.disconnected!==true&&sameIdentity(binding,response);
  const connected=capable&&response.conectado===true&&!!identity(response)&&(connecting||sameBinding)&&(!options.userVinci||options.userVinci.matchesGoogle(response));
  const same=connected&&sameIdentity(state,response);
  if(!same)inventory=null;
  state={checked:true,available:response.disponivel!==false,capable,operations,connected,verified:!!(same&&state.verified),contractVersion:version,accountId:connected&&version===4?response.accountId:'',email:connected&&typeof response.email==='string'?response.email:'',structureId:connected?response.structureId:'',house:connected?String(response.casa||''):''};
  emit();return {...state};
 }
 async function status(){
  const g=generation,o=owner(),check=snapshot();
  const binding=options.getBinding?.();const args=binding?.provider==='google'&&!binding.disconnected?(identity(binding)||{}):{};
  try{const response=await request('status',args);check();return update(response);}catch(e){if(g===generation&&o===owner())invalidate();throw e;}
 }
 async function list(){
  const check=snapshot(),expected={...state};
  if(!expected.connected||!expected.capable)throw Error('Vincule sua casa primeiro.');
  let response=await request('listar',identity(expected));check();
  if(response.ok!==true||!sameIdentity(expected,response)||!sameIdentity(expected,state)||!Array.isArray(response.dispositivos)||!Array.isArray(response.cenas||[]))throw Error(message(response.aviso||response.erro||'A identidade e os itens da casa não foram confirmados.'));
  if(options.userVinci){
   if(!options.userVinci.matchesGoogle(response))throw Error('A lista recebida não corresponde à casa Vinci vinculada.');
   const validado=host.VinciCenasCasaVinci?.compor(options.userVinci.current(),response,response.catalogoVinci);
   if(!validado?.catalogoVinci||!validado.dispositivos?.length){
    cancel();
    throw Error('A casa Vinci ainda não confirmou o acesso aos aparelhos. Tente novamente.');
   }
   inventory=validado;
   emit();
   return inventory;
  }
  const own=importedScenes(response).filter(c=>c.acoes.every(a=>response.dispositivos.some(d=>String(d.id)===a.id&&d.liga_desliga===true)));
  if(own.length)response={...response,cenas:[...(response.cenas||[]),...own.map(c=>({id:c.id,nome:c.nome,executavel:true,importada:true,acoes:c.acoes}))]};
  const txt=txtScenes(response,response,response.casa||expected.house);
  if(txt.length){const names=new Set(txt.map(c=>norm(c.nome)));response={...response,cenas:[...(response.cenas||[]).filter(c=>!names.has(norm(c.nome))||String(c.id).startsWith(TXT_PREFIX)),...txt]};}
  inventory=response;emit();return response;
 }
 async function importHouse(reset){
  const check=snapshot(),house=await list();check();await options.onImport?.(house,{reset});check();
  state={...state,verified:true};emit();return house;
 }
 async function connect(args={}){
  const check=snapshot();const current=await status();check();
  if(!current.capable)throw Error('Atualize o aplicativo para vincular sua casa com segurança.');
  let response=await request('conectar',args);check();let next=update(response,true);
  if(response.requiresStructureSelection===true){
   if(!next.capable||!next.operations.includes('selecionarCasa')||typeof options.selectHouse!=='function')throw Error('A seleção de casa não está disponível neste aplicativo.');
   const accountId=next.contractVersion===4?response.accountId:undefined;
   if(next.contractVersion===4&&(typeof accountId!=='string'||!ACCOUNT_ID.test(accountId)))throw Error('Não foi possível confirmar a conta que autorizou a lista.');
   const raw=response.structures;
   if(!Array.isArray(raw)||!raw.length||raw.some(h=>!h||typeof h.structureId!=='string'||!h.structureId.trim()))throw Error('Não foi possível confirmar a lista de casas disponíveis.');
   const choices=raw.map((h,i)=>({structureId:h.structureId,displayName:typeof h.displayName==='string'&&h.displayName.trim()?h.displayName:'Casa '+(i+1)}));
   if(new Set(choices.map(h=>h.structureId)).size!==choices.length)throw Error('A casa devolveu identificadores duplicados.');
   const authorized=options.userVinci?.current();
   if(options.userVinci&&(!authorized||accountId!==authorized.accountId))throw Error('A conta do Google não corresponde à sua casa Vinci.');
   const selected=authorized?authorized.structureId:await options.selectHouse(choices);check();
   if(selected===null||selected===undefined||selected==='')return {cancelled:true};
   if(typeof selected!=='string'||!choices.some(h=>h.structureId===selected))throw Error('Selecione uma das casas autorizadas.');
   response=await request('selecionarCasa',accountId?{structureId:selected,accountId}:{structureId:selected});check();next=update(response,true);
   if(accountId&&next.accountId!==accountId)throw Error('A conta mudou durante a seleção da casa. Conecte novamente.');
   if(next.structureId!==selected)throw Error('Não foi possível confirmar a casa selecionada.');
  }
  if(!next.connected)throw Error('Não foi possível confirmar a conta e a casa selecionada.');
  await importHouse(true);return {...state};
 }
 async function refresh(){
  const check=snapshot();state={...state,verified:false};emit();
  const current=await status();check();if(!current.connected)throw Error('Vincule sua casa primeiro.');
  return importHouse(false);
 }
 async function disconnect(){
  const check=snapshot(),active=await status();check();
  if(!active.connected)throw Error('Esta conta não tem uma casa vinculada.');
  if(!await (options.confirmDisconnect||(()=>host.confirm('Desvincular a casa e apagar a configuração neste aplicativo?')))())return {cancelled:true};
  check();const args=identity(active);generation++;invalidate();const verify=snapshot();
  await options.onDisconnectIntent?.();verify();
  const response=await request('desconectar',args);verify();
  if(response.ok!==true||response.conectado!==false||response.manual)throw Error(message(response.aviso||response.erro||'Não foi possível confirmar a desvinculação.'));
  clearImportedScenes(active);
  await options.onDisconnected?.();return update(response);
 }
 const safe=fn=>async(...args)=>{const g=generation,o=owner();try{return await fn(...args);}catch(e){if(g===generation&&o===owner())invalidate();throw e;}};
 return {available,request,status,list:safe(list),connect:safe(connect),refresh:safe(refresh),disconnect:safe(disconnect),snapshot,cancel,getState:()=>({...state,operations:[...state.operations]}),getInventory:()=>inventory};
}
function createHouseRouter(host,getBridge,getMode,legacy,options={}){
 const now=options.now||Date.now;
 const owner=options.getOwner||(()=>undefined);
 let context=null, sequence=0;
 function isLive(scope){
  try{
   scope.check();
   const current=scope.bridge.getState();
   return context===scope&&getBridge()===scope.bridge&&owner()===scope.owner&&
    host.VinciGoogleHouseAllowed?.()===true&&current.connected&&current.verified&&sameIdentity(scope.state,current);
  }catch(e){return false;}
 }
 function reset(){
  if(context?.batch)host.clearTimeout(context.batch.timer);
  context=null;
 }
 function current(scope,id,command){return isLive(scope)&&scope.latest.get(id)===command;}
 async function reconcile(scope,batch){
  if(!isLive(scope)||scope.batch!==batch)return;
  scope.batch=null;
  const pending=new Map([...batch.commands].filter(([id,command])=>current(scope,id,command)));
  if(!pending.size)return;
  const version=sequence;
  try{
   const house=await scope.bridge.request('reconciliar',identity(scope.state));
   if(!isLive(scope)||house.ok!==true||!sameIdentity(scope.state,house)||!Array.isArray(house.dispositivos))return;
   const readings=new Map();
   for(const device of house.dispositivos){
    if(device?.id==null)continue;
    const id=String(device.id);
    readings.set(id,readings.has(id)?null:device);
   }
   for(const [id,device] of readings){
    const command=pending.get(id), latest=scope.latest.get(id);
    if(!isLive(scope)||(command&&latest!==command)||latest?.sequence>version||
      (!command&&latest&&latest.settled!==true))continue;
    if(typeof device?.ligado!=='boolean'||device.online===false||
      /^(offline|disconnected)$/i.test(device.online))continue;
    scope.states.set(id,device.ligado);
    if(latest)latest.nextBase=device.ligado;
    if(command)command.settled=true;
    options.onReconcile?.({id,sequence:command?.sequence,ligado:device.ligado,
     confirmed:!!command&&device.ligado===command.requested,reading:device});
   }
  }catch(e){/* Sem leitura válida, o estado real e o aviso anterior continuam. */}
  finally{
   for(const [id,command] of pending)if(current(scope,id,command))command.settled=true;
  }
 }
 function schedule(scope,id,command){
  if(!current(scope,id,command)||!scope.state.operations.includes('reconciliar'))return;
  if(!scope.batch){
   const batch={commands:new Map()};
   scope.batch=batch;
   batch.timer=host.setTimeout(()=>reconcile(scope,batch),Math.max(0,command.sentAt+60000-now()));
  }
  scope.batch.commands.set(id,command);
 }
 const route=async function(body){
  if(!['casa','comando','estados'].includes(body.acao))return legacy(body);
  const reply=data=>({ok:data.ok===true,status:data.ok===true?200:409,json:async()=>data});
  const bridge=getBridge();
  let scope,id,command;
  try{
   if(!bridge||host.VinciGoogleHouseAllowed?.()!==true)throw Error('Vincule sua casa primeiro.');
   const check=bridge.snapshot(),session=owner(),state=await bridge.status();check();
   if(!state.connected||!state.capable||!state.verified||session!==owner())throw Error('O vínculo atual da casa não foi confirmado.');
   if(!context||!isLive(context)||!sameIdentity(context.state,state)){
    reset();
    context={bridge,state,check,owner:session,latest:new Map(),states:new Map(),batch:null,catalog:null};
   }
   scope=context;
   const inventory=bridge.getInventory?.();
   const imported=inventory&&sameIdentity(state,inventory)?inventory:null;
   const cache=scope.catalog;
   const saved=body.acao==='comando'&&(imported||(cache&&now()-cache.time<300000&&cache.house));
   const house=saved||await bridge.list();check();
   if(!isLive(scope))throw Error('A sessão da casa mudou. Tente novamente.');
   if(!saved)scope.catalog={house,time:now()};
   const devices=house.dispositivos||[],scenes=house.cenas||[];
   if(body.acao==='casa')return reply({ok:true,conectado:true,...identity(state),aparelhos:devices,cenas:scenes.map(c=>c.nome)});
   if(body.acao==='estados')return reply({ok:true,estados:devices.map(d=>({nome:d.nome,ligado:d.ligado})),aparelhos:devices});
   const args=identity(state);
   const sceneMatch=/^(?:ativar|ativa|acionar)\s+(?:a\s+)?cena\s+(.+)$/i.exec(String(body.texto||''));
   let result, requestedState;
   if(sceneMatch||body.googleSceneId){
    const name=sceneMatch?.[1]?.trim().toLocaleLowerCase();const matches=scenes.filter(c=>body.googleSceneId?String(c.id)===String(body.googleSceneId):String(c.nome||'').trim().toLocaleLowerCase()===name);
    if(matches.length===1&&matches[0].txt===true){
     if(matches[0].executavel!==true)return reply({ok:false,erro:'cena_fora_do_google',mensagem:matches[0].motivo,text:matches[0].motivo||'Nenhuma ação desta cena chega pelo Google.'});
     const wait=ms=>new Promise(r=>host.setTimeout(r,ms));
     let all=true,last={};const falhas=[];
     for(const step of matches[0].plano||[]){
      check();
      if(step.t==='esperar'){await wait(step.s*1000);continue;}
      if(step.t==='cena'){
       if(!state.operations.includes('executarCena')){all=false;falhas.push(step.desc);continue;}
       for(let n=0;n<step.vezes;n++){if(n)await wait(350);check();last=await bridge.request('executarCena',{...args,id:step.id});if(last.ok!==true){all=false;falhas.push(step.desc);break;}}
       continue;
      }
      let ligar=step.ligar;
      if(step.t==='inv'){const d=devices.find(x=>String(x.id)===step.id);if(typeof d?.ligado!=='boolean'){all=false;falhas.push(step.desc+' (estado desconhecido)');continue;}ligar=!d.ligado;}
      const op=ligar?'ligar':'desligar';if(!state.operations.includes(op)){all=false;falhas.push(step.desc);continue;}
      last=await bridge.request(op,{...args,dispositivo:step.id});if(last.ok!==true||last.confirmado!==true){all=false;falhas.push(step.desc);}
     }
     const fora=matches[0].fora||[];
     const texto=(all?'Cena executada pelo Google.':'A casa não confirmou: '+falhas.join('; ')+'.')+(fora.length?' Fora pelo Google: '+fora.join('; ')+'.':'');
     result={...last,ok:all,confirmado:all,accountId:state.accountId,structureId:state.structureId,email:state.email,textoCena:texto};
    }else{
    if(matches.length!==1||matches[0].executavel!==true)throw Error('Cena não disponível nesta conta.');
    if(matches[0].importada===true){
     // Cena importada: cada aparelho vai pelo Google, um de cada vez.
     let all=true,last={};
     for(const a of matches[0].acoes||[]){const op=a.ligar?'ligar':'desligar';if(!state.operations.includes(op)){all=false;continue;}check();last=await bridge.request(op,{...args,dispositivo:String(a.id)});if(last.ok!==true||last.confirmado!==true)all=false;}
     result={...last,ok:all,confirmado:all,accountId:state.accountId,structureId:state.structureId,email:state.email};
    }else{
     if(!state.operations.includes('executarCena'))throw Error('Cena não disponível nesta conta.');
     check();result=await bridge.request('executarCena',{...args,id:String(matches[0].id)});
    }
    }
   }else{
    const match=/^(ligar|liga|acender|acende|desligar|desliga|apagar|apaga)\s+(.+)$/i.exec(String(body.texto||''));if(!match)throw Error('Escolha um dispositivo para ligar ou desligar.');
    const name=match[2].trim().toLocaleLowerCase(),matches=devices.filter(d=>body.googleDeviceId?String(d.id)===String(body.googleDeviceId):String(d.nome||'').trim().toLocaleLowerCase()===name);
    if(matches.length!==1||matches[0].liga_desliga!==true)throw Error('Dispositivo não disponível nesta conta.');
    const device=matches[0];
    id=String(device.id);
    const previous=scope.latest.get(id);
    const base=previous?.nextBase??scope.states.get(id)??device.ligado;
    requestedState=body.googleToggle===true&&body.googleDeviceId&&typeof base==='boolean'
     ? !base : !/^(deslig|apag)/i.test(match[1]);
    const op=requestedState?'ligar':'desligar';
    if(!state.operations.includes(op))throw Error('Dispositivo não disponível nesta conta.');
    check();
    command={sequence:++sequence,requested:requestedState,nextBase:base,sentAt:now()};
    scope.latest.set(id,command);
    const response=bridge.request(op,{...args,dispositivo:id});
    schedule(scope,id,command);
    result=await response;
    if(!current(scope,id,command))return reply({ok:false,stale:true});
   }
   check();
   if(!isLive(scope))return reply({ok:false,stale:true});
   if(state.contractVersion===4&&(result.ok===true||result.enviado===true)&&!sameIdentity(state,result))
    throw Error('A casa não confirmou o comando para esta conta.');
   const confirmed=result.ok===true&&result.confirmado===true&&(!command||result.ligado===requestedState);
   const sentPending=!confirmed&&result.enviado===true&&(command||body.googleSceneId)&&!result.erro;
   const metadata=command?{commandSequence:command.sequence,solicitado:requestedState}:{};
   if(command&&(confirmed||sentPending))command.nextBase=requestedState;
   if(result.textoCena)return reply({...result,ok:confirmed,text:result.textoCena});
   if(sentPending)return reply({...result,...metadata,ok:true,confirmado:false,text:'Comando enviado. Aguardando confirmação.'});
   return reply({...result,...metadata,ok:confirmed,confirmado:confirmed,text:confirmed?'Comando confirmado pela casa.':message(result.aviso||result.erro||'Solicitação não confirmada pela casa.')});
  }catch(e){
   if(command&&!current(scope,id,command))return reply({ok:false,stale:true});
   return reply({ok:false,...(command&&{commandSequence:command.sequence,solicitado:command.requested}),
    erro:'google_casa',mensagem:message(e.message),text:message(e.message)});
  }
 };
 route.reset=reset;
 route.isLatest=(id,idSequence)=>!!context&&isLive(context)&&context.latest.get(id)?.sequence===idSequence;
 return route;
}
const api={identity,createBridge,createHouseRouter,sameIdentity,importedScenes,saveImportedScenes,clearImportedScenes,resolveTxtScene,txtScenes};if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.VinciGoogleHouse=api;
})(typeof window==='object'?window:null);
