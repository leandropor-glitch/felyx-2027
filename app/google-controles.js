/* Shared, fail-closed account controls. Product/session storage never crosses applications. */
(function(root){
'use strict';
function syncNativeSession(host, product, token){
 let name='',phone='';
 try {
  const saved=JSON.parse(host.localStorage.getItem(product+'.sessao'));
  if(token && saved?.token===token && typeof saved.nome==='string') name=saved.nome;
  if(token && saved?.token===token && saved.telefone) phone=String(saved.telefone);
 } catch(e) {}
 // 03/12/2026: o telefone identifica a conta no app; o vínculo Google fica preso à conta, não ao token.
 const message=token ? (phone?{tipo:'login',token,nome:name,telefone:phone}:{tipo:'login',token,nome:name}) : {tipo:'logout'};
 try { host.webkit?.messageHandlers?.felyx?.postMessage(message); } catch(e) {}
 try { host.FelyxAndroid?.evento(JSON.stringify(message)); } catch(e) {}
}
function createHousePicker(host){
 let pending=null;
 const cancel=()=>{if(pending)pending(null);};
 function select(structures,isCurrent=()=>true){
  cancel();
  return new Promise(resolve=>{
   const doc=host.document,previousFocus=doc.activeElement,dialog=doc.createElement('dialog');
   dialog.id='googleHousePicker';dialog.setAttribute('aria-labelledby','googleHousePickerTitle');
   dialog.style.cssText='color:var(--ink,#f3f3f3);background:var(--panel,#17191d);border:1px solid var(--accent,#a9acb6);border-radius:18px;padding:24px;width:min(90vw,420px);max-height:80dvh;overflow:auto;box-sizing:border-box;font:inherit';
   const heading=doc.createElement('h3');heading.id='googleHousePickerTitle';heading.textContent='Escolha a casa';dialog.appendChild(heading);
   const hint=doc.createElement('p');hint.textContent='Selecione a casa que deseja vincular a este aplicativo.';dialog.appendChild(hint);
   let settled=false;
   const finish=value=>{if(settled)return;settled=true;pending=null;if(dialog.open)dialog.close();dialog.remove();resolve(isCurrent()?value:null);if(isCurrent())previousFocus?.focus?.();};
   pending=finish;
   structures.forEach(h=>{const button=doc.createElement('button');button.type='button';button.className='pb';button.textContent=h.displayName;button.style.cssText='display:block;width:100%;margin:10px 0;padding:14px;white-space:normal;word-break:break-word;text-transform:none';button.addEventListener('click',()=>finish(h.structureId));dialog.appendChild(button);});
   const cancelButton=doc.createElement('button');cancelButton.type='button';cancelButton.className='pb';cancelButton.textContent='Cancelar';cancelButton.addEventListener('click',()=>finish(null));dialog.appendChild(cancelButton);
   dialog.addEventListener('cancel',event=>{event.preventDefault();finish(null);});
   dialog.addEventListener('close',()=>finish(null));
   doc.body.appendChild(dialog);
   if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.setAttribute('open','');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');}
   cancelButton.focus?.();
  });
 }
 return {select,cancel};
}
// Leda/Leo (03/12): confirmação dentro da página; não depende do painel de confirmação do app nativo.
function confirmInPage(host,text,isCurrent=()=>true){
 return new Promise(resolve=>{
  const doc=host.document,previousFocus=doc.activeElement,dialog=doc.createElement('dialog');
  dialog.id='googleUnlinkConfirm';dialog.setAttribute('aria-labelledby','googleUnlinkConfirmTitle');
  dialog.style.cssText='color:var(--ink,#f3f3f3);background:var(--panel,#17191d);border:1px solid var(--accent,#a9acb6);border-radius:18px;padding:24px;width:min(90vw,420px);box-sizing:border-box;font:inherit';
  const heading=doc.createElement('h3');heading.id='googleUnlinkConfirmTitle';heading.textContent='Desvincular casa';dialog.appendChild(heading);
  const hint=doc.createElement('p');hint.textContent=text;dialog.appendChild(hint);
  let settled=false;
  const finish=value=>{if(settled)return;settled=true;if(dialog.open)dialog.close();dialog.remove();resolve(isCurrent()&&value===true);previousFocus?.focus?.();};
  const ok=doc.createElement('button');ok.type='button';ok.className='pb';ok.id='googleUnlinkConfirmOk';ok.textContent='Desvincular casa';ok.style.cssText='display:block;width:100%;margin:10px 0;padding:14px;text-transform:none';ok.addEventListener('click',()=>finish(true));
  const cancel=doc.createElement('button');cancel.type='button';cancel.className='pb';cancel.id='googleUnlinkConfirmCancel';cancel.textContent='Cancelar';cancel.style.cssText='display:block;width:100%;margin:10px 0;padding:14px;text-transform:none';cancel.addEventListener('click',()=>finish(false));
  dialog.append(ok,cancel);
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});
  dialog.addEventListener('close',()=>finish(false));
  doc.body.appendChild(dialog);
  if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.setAttribute('open','');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');}
  cancel.focus?.();
 });
}
root.VinciVoltarDaCasaGoogle=function(){
 const url=new URL('full.html',root.location.href);
 const p=new URL(root.location.href).searchParams.get('p');
 if(['ipad','ios','android'].includes(p))url.searchParams.set('p',p);
 url.searchParams.set('onboarding','casa');
 root.location.replace(url.href);
};
function install(options){
 const doc=root.document,storage=root.localStorage,product=options.product;
 // copy opcional (Leda/Leo): textos do padrão Google. Sem copy, o comportamento e os textos anteriores ficam iguais (Felyx).
 const copy=options.copy||null;
 const text=message=>copy&&typeof copy.translate==='function'?copy.translate(String(message)):String(message);
 const signedOutText=()=>copy?copy.signedOut:'Entre no aplicativo para vincular sua casa.';
 const app=product;
 let sessao='',escopo='';
 const owner=()=>sessao && sessao===options.getSession() && escopo || 'signed-out';
 const marker=()=>app+'.google.aparelhos.v4:'+owner();
 async function prepararSessao(){
  const t=options.getSession(),g=generation;
  if(!t)return false;
  const bytes=new root.TextEncoder().encode(JSON.stringify([app,t]));
  const hash=await root.crypto.subtle.digest('SHA-256',bytes);
  if(g!==generation||t!==options.getSession())return false;
  sessao=t;escopo=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
  return true;
 }
 const read=()=>{
  try{
   const value=JSON.parse(storage.getItem(marker())||'{}');
   if(value?.contractVersion!==4||value.structureId?.startsWith('ponte:'))return {};
   if(value.disconnected===true)return {contractVersion:value.contractVersion,disconnected:true};
   return value.provider==='google'&&root.VinciGoogleHouse.sameIdentity(value,value)?value:{};
  }catch(e){return {};}
 };
 const write=value=>storage.setItem(marker(),JSON.stringify(value));
 let busy=false,verifiedOwner='',current={},generation=0;
 const picker=createHousePicker(root);
 const onboardingLink=doc.getElementById('googleOnboardingLink');
 if(onboardingLink){onboardingLink.textContent='LINK';onboardingLink.setAttribute('aria-label','Conectar casa pelo passo a passo');}
 if(onboardingLink)onboardingLink.onclick=event=>{event.preventDefault();if(owner()!=='signed-out')root.VinciOnboarding.abrirCasa();};
 const button=doc.getElementById('ghomeBtn'),box=doc.getElementById('ghome'),edit=doc.getElementById('editBtn');
 const note=doc.getElementById('googleHouseNotice');
 doc.getElementById('ghomeTxt')?.remove();doc.getElementById('ghomeEmail')?.remove();
 let refresh=doc.getElementById('atualizarBtn');
 if(!refresh){refresh=doc.createElement('button');refresh.id='atualizarBtn';refresh.type='button';refresh.className='pb';edit.before(refresh);}
 refresh.textContent='Atualizar';edit.textContent='edit';
 const allowed=()=>current.connected===true&&current.verified===true&&verifiedOwner===owner()&&owner()!=='signed-out';
 root.VinciGoogleHouseAllowed=allowed;root.VinciGoogleHouseMode=()=>true;root.VinciGoogleHouseDisconnected=()=>!allowed();root.VinciGoogleHouseOwner=owner;
 function draw(state){
  current=state;if(state.verified)verifiedOwner=owner();
  // 05/12 (Leandro): mesma conta = mesma configuração em qualquer aparelho (a conta no servidor manda).
  try{if(allowed()&&state.house)root.VinciContaConfig?.sincronizar(state.house);}catch(e){}
  const verified=allowed(),canLink=state.checked&&state.available&&state.capable&&owner()!=='signed-out';
  const previousHouseState=doc.documentElement.dataset.googleHouse;
  doc.documentElement.dataset.googleHouse=verified?'verified':'unlinked';
  if(previousHouseState!==doc.documentElement.dataset.googleHouse)
   doc.dispatchEvent?.(new root.Event('vinci-google-house-change'));
  box.hidden=false;
  if(onboardingLink)onboardingLink.hidden=verified||owner()==='signed-out';
  button.hidden=onboardingLink?!verified:!canLink;button.disabled=busy;button.textContent=verified?'UNLINK':'LINK';button.setAttribute('aria-label',verified?'Desvincular casa':'Conectar casa');
  // Apenas a identidade do vínculo confirmado pode aparecer no cabeçalho.
  if(verified)button.dataset.connected='true';else delete button.dataset.connected;
  let account=doc.getElementById('ghomeConta');
  if(!account&&typeof box.prepend==='function'){account=doc.createElement('span');account.id='ghomeConta';account.className='ghome-conta';box.prepend(account);}
  if(account){
   const email=verified?String(state.email||'').trim():'';
   account.hidden=owner()==='signed-out';
   account.textContent=verified?'Google Home · '+state.house:'Casa';
   const painel=verified&&state.structureId?.startsWith('ponte:');
   account.title=painel?'Configuração pessoal ou padrão da casa':email;
   account.tabIndex=painel?0:-1;account.style.cursor=painel?'pointer':'';
   if(painel)account.setAttribute('role','button');else account.removeAttribute('role');
   account.onclick=painel?()=>root.VinciContaConfig?.aoEditar?.():null;
   account.onkeydown=painel?e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();account.click();}}:null;
  }
  refresh.hidden=!verified;refresh.disabled=busy;edit.hidden=!verified;
  // 09/12/2026 (Leandro): "Não tem que subir print de nada." Saiu o botão Importar cenas (prints/vídeo).
  {const imp=doc.getElementById('ghomeCenas');if(imp&&imp.remove)imp.remove();}
  if(!verified)options.lock();
  if(verified&&bridge.getInventory()?.dispositivos?.length===0){note.textContent='O Google Home não retornou aparelhos nesta casa.';note.hidden=false;}
  options.render();
  if(!busy){
   if(copy){const message=owner()==='signed-out'?copy.signedOut:!state.available?copy.unavailable:!state.checked?copy.checking:!state.capable?copy.outdated:(copy.unlinked||'');note.hidden=verified||!message;note.textContent=verified?'':message;}
   else{note.hidden=verified;note.textContent=owner()==='signed-out'?'Entre no aplicativo para vincular sua casa.':!state.available?'Use um aplicativo compatível para vincular sua casa.':!state.checked?'Verificando disponibilidade da vinculação da casa…':!state.capable?'Atualize o aplicativo para vincular sua casa com segurança.':'Vincule sua casa para começar.';}
   if(!verified&&onboardingLink&&owner()!=='signed-out'){note.hidden=true;note.textContent='';}
  }
 }
 function clear(){root.VinciContaConfig?.encerrar?.();options.clear();write({contractVersion:current.contractVersion===4?4:3,disconnected:true});}
 const bridge=root.VinciGoogleHouse.createBridge(root,{
  getOwner:owner,getBinding:read,onState:draw,
  selectHouse:structures=>{const g=generation,o=owner();return picker.select(structures,()=>g===generation&&o===owner());},
  onDisconnectIntent:()=>options.lock(),
  onDisconnected:clear,
  // 04/12/2026: Felyx também confirma dentro da página (o app nativo não mostra o confirm() do navegador e cancelava sozinho).
  confirmDisconnect:()=>{const g=generation,o=owner();return confirmInPage(root,copy&&copy.confirmDisconnect||'Desvincular casa e apagar a configuração da casa neste aplicativo?',()=>g===generation&&o===owner());},
  onImport:(data,{reset})=>{
   const account=bridge.getState(),old=read();
   const changed=old.provider!=='google'||!root.VinciGoogleHouse.sameIdentity(old,account);
   const importar=()=>{if(reset||changed)options.clear();options.import(data,account,{reset:reset||changed});};
   if(reset||changed)root.VinciContaConfig?.encerrar?.();
   if(root.VinciContaConfig?.importar)root.VinciContaConfig.importar(importar);else importar();
   const binding={contractVersion:account.contractVersion,provider:'google',structureId:account.structureId,house:account.house,disconnected:false};
   if(account.contractVersion===4)binding.accountId=account.accountId;
   else binding.email=account.email;
   write(binding);
  }
 });
 root.VinciGoogleHouseBridge=bridge;
 root.VinciGoogleHousePermittedTile=tile=>{
  if(!allowed())return false;const house=bridge.getInventory();if(!root.VinciGoogleHouse.sameIdentity(current,house))return false;
  return tile.googleDeviceId?current.operations.includes('ligar')&&current.operations.includes('desligar')&&house.dispositivos.some(d=>String(d.id)===String(tile.googleDeviceId)&&d.liga_desliga===true):tile.googleSceneId?(house.cenas||[]).some(c=>String(c.id)===String(tile.googleSceneId)&&(c.txt===true||(current.operations.includes('executarCena')&&c.executavel===true))):false;
 };
 // Native imports allow presentation edits, not arbitrary commands without a Google ID.
 for(const id of ['edPhrase','edPhrase2','edTipo','edAlvo','edRc']){const field=doc.getElementById(id);if(field){field.disabled=true;const label=field.closest?.('label');if(label)label.hidden=true;}}

 let backgroundCheck;
 async function run(task,propagate=false){
  if(busy){if(propagate)throw Error('Já existe uma solicitação em andamento. Aguarde a resposta da casa.');return;}
  const g=generation;busy=true;button.disabled=true;refresh.disabled=true;note.hidden=true;
  try{return await task();}catch(e){if(g===generation){note.hidden=false;note.textContent=text(e.message);}if(propagate)throw e;}
  finally{if(g===generation){busy=false;const text=note.hidden?'':note.textContent;draw(bridge.getState());if(text){note.hidden=false;note.textContent=text;}}}
 }
 if(copy)root.VinciGoogleHouseText=text;
 root.VinciGoogleHouseRedraw=()=>draw(bridge.getState());
 root.VinciGoogleHouseAccountChanged=(recheck=true)=>{root.VinciContaConfig?.encerrar?.();generation++;sessao='';escopo='';busy=false;verifiedOwner='';picker.cancel();bridge.cancel();draw(bridge.getState());if(recheck)Promise.resolve().then(start);};
 root.VinciGoogleHouseConnect=async()=>{
  const check=bridge.snapshot();
  if(backgroundCheck)await backgroundCheck;
  check();
  if(owner()==='signed-out')throw Error(signedOutText());
  return run(()=>connectAndLoad(),true);
 };
 // copy (Leda/Leo): logo após autorizar, o Google pode devolver a casa ainda vazia; tenta de novo sozinho antes de mostrar.
 async function connectAndLoad(){
  const result=await bridge.connect();
  if(!copy||result?.cancelled)return result;
  const g=generation;
  for(const wait of (copy.emptyRetryMs||[1500,3000,5000])){
   const inv=bridge.getInventory();
   if(!inv||(inv.dispositivos||[]).length||(inv.cenas||[]).length)break;
   await new Promise(resolve=>root.setTimeout(resolve,wait));
   if(g!==generation||!allowed())break;
   try{await bridge.refresh();}catch(e){break;}
  }
  return result;
 }
 // 04/12/2026 (Leandro): desvinculou o Google, volta o onboarding todo, do começo.
 function restartOnboarding(){try{const o=root.VinciOnboarding;if(o&&typeof o.abrir==='function'){if(typeof o.limpar==='function')o.limpar();o.abrir();}else if(root.VinciHouseImportUI)root.VinciHouseImportUI.start();}catch(e){}}
 button.onclick=()=>run(async()=>{if(!allowed())return connectAndLoad();const r=await bridge.disconnect();if(r&&!r.cancelled)root.VinciVoltarDaCasaGoogle();return r;});refresh.onclick=async()=>{
  // 05/12/2026 (Leandro): "Atualizar" também traz a versão nova da página publicada; o app aberto não recarrega sozinho.
  try{if(root.fetch&&root.location&&/^https:/.test(root.location.href)){const r=await root.fetch(root.location.href.split('#')[0],{cache:'no-store'});const t=r.ok?await r.text():'';const m=/<meta name="vinci-build" content="([^"]+)"/.exec(t),cur=doc.querySelector?.('meta[name="vinci-build"]')?.content;if(m&&cur&&m[1]!==cur){root.location.reload();return;}}}catch(e){}
  return run(async()=>{await bridge.refresh();if(allowed()&&current.house)await root.VinciContaConfig?.sincronizar(current.house,true);});
 };
 const start=async()=>{
  if(!await prepararSessao()||!bridge.available()){draw(bridge.getState());return;}
  draw(bridge.getState());
  if(read().contractVersion!==4||read().disconnected)return;
  if(busy)return;
  backgroundCheck=run(()=>bridge.refresh());
  return backgroundCheck;};
 root.addEventListener('storage',event=>{if(event.key===null||event.key==='felyx_sessao'||event.key===product+'.house.owner.v2'||event.key===product+'.sessao'||event.key===marker()){root.VinciGoogleHouseAccountChanged(false);start();}});
 // A primeira leitura após voltar do app Google pode vir do cache nativo.
 // Revalidar a casa e, se houver só um aparelho, reler apenas ele, sem tocar no relé.
 let retorno=0,aguardando=false;
 function ocultar(){
  retorno++;aguardando=true;
  if(!busy)root.VinciGoogleHouseAccountChanged(false);
 }
 async function retomar(){
  if(!aguardando||doc.hidden)return;
  aguardando=false;
  const volta=++retorno,comando=options.revisaoComando?.();
  if(busy){if(backgroundCheck)await backgroundCheck;else return;}
  if(volta!==retorno||doc.hidden||busy)return;
  await start();
  if(!allowed()||volta!==retorno||doc.hidden)return;
  const inv=bridge.getInventory(),alvos=inv?.dispositivos?.filter(d=>d.liga_desliga===true);
  if(alvos?.length!==1||!current.operations.includes('estado')||!options.reler)return;
  const alvo=alvos[0],sessaoAtual=generation,check=bridge.snapshot();
  const valido=()=>!doc.hidden&&!busy&&comando===options.revisaoComando?.()&&volta===retorno&&generation===sessaoAtual&&allowed()&&inv===bridge.getInventory();
  for(const atraso of [1200,3200]){
   await new Promise(resolve=>root.setTimeout(resolve,atraso));
   if(!valido())return;
   try{
    check();
    const r=await bridge.request('estado',{...root.VinciGoogleHouse.identity(current),dispositivo:alvo.id});
    check();
    if(!valido()||!r.ok||r.id!==alvo.id||!root.VinciGoogleHouse.sameIdentity(current,r))return;
    if(typeof r.ligado!=='boolean')continue;
    options.reler(r);
    if(r.ligado!==alvo.ligado||(Number.isFinite(r.brilho)&&r.brilho!==alvo.brilho))return;
   }catch{return;}
  }
 }
 root.addEventListener('pagehide',()=>{retorno++;aguardando=true;root.VinciGoogleHouseAccountChanged(false);});
 root.addEventListener('pageshow',retomar);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)ocultar();else retomar();});
 draw(bridge.getState());start();
 return {bridge,allowed,start};
}
if(root){root.VinciGoogleHouseAllowed=()=>false;root.VinciGoogleHouseUI={install,syncNativeSession,createHousePicker};}
if(typeof module==='object'&&module.exports)module.exports={install,createHousePicker,syncNativeSession};
})(typeof window==='object'?window:null);
