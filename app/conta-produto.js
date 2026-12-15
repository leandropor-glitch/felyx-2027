/* 05/12/2026 (Leandro): "Em qualquer telefone com o Felyx e mesmo login e senha devem aparecer as mesmas configurações.
   Serve para todas as iAs." Cenas, favoritos, cômodos e edição ficam no servidor, por app, conta e casa.
   A cópia do aparelho só vale sem internet. Nunca aciona aparelho. */
(function(w){
'use strict';
const URL='https://ia.uservinci.com/api/felyx-cenas';
const p=String(w.location&&w.location.pathname||'');
const PRODUTO=/\/app-leda\//.test(p)?'leda':/\/app-paola\//.test(p)?'paola':/\/app-leo/.test(p)?'leo':/barbara/i.test(p)?'barbara':'felyx';
function token(){try{return typeof SESSAO==='string'&&SESSAO?SESSAO:(localStorage.getItem('felyx_sessao')||'');}catch(e){return '';}}
async function chamar(corpo){
 const t=token();if(!t)return null;
 const ctl=w.AbortController?new AbortController():null;const tm=setTimeout(()=>{try{ctl&&ctl.abort();}catch(e){}},8000);
 try{const r=await fetch(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...corpo,produto:PRODUTO,token:t}),keepalive:corpo.acao==='salvar'&&JSON.stringify(corpo).length<30000,signal:ctl?ctl.signal:undefined});return await r.json().catch(()=>null);}
 catch(e){return null;}finally{clearTimeout(tm);}
}
/* ---------- configuração da casa (favoritos, cômodos, edição, controle remoto) ---------- */
// favoritos/ordem/edição dos cards (matrix + preferências da conta), cômodos, botões do controle remoto e o mostrador do ar.
const MATRIX='felyx.matrix.v2',ROOMS='felyx.salas.v1',OWNER='felyx.house.owner.v2';
const prefs=()=> 'felyx.house.preferences.v2:'+localStorage.getItem(OWNER);
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const identity=t=>String(t.googleDeviceId||t.googleSceneId||'');
let ativa=null,ignorar=0,aplicarPagina=null,catalogo=[],dialogo=null;
function semEditar(fn){ignorar++;try{return fn();}finally{ignorar--;}}
function valido(a){
 const s=w.VinciGoogleHouseBridge?.getState?.();
 return !!a&&a===ativa&&w.VinciGoogleHouseAllowed?.()===true&&a.login===localStorage.getItem(OWNER)&&
   a.t===token()&&s?.verified===true&&a.id===s.structureId&&a.conta===(s.accountId||s.email);
}
function encerrar(){
 if(ativa){clearTimeout(ativa.timer);clearTimeout(ativa.consulta);}
 ativa=null;dialogo?.cancelar();
}
function importar(fn){return semEditar(fn);}
function controles(k,a){
 if(k.startsWith('felyx.rc.botoes.v2.')){
   try{const [,owner,conta,id]=JSON.parse(k.slice('felyx.rc.botoes.v2.'.length).replace(/\.atalhos$/,''));return owner===a.login&&conta===a.conta&&id===a.id;}catch{return false;}
 }
 if(k.startsWith('felyx.ar.'))return catalogo.some(x=>x.googleDeviceId&&[x.googleDeviceId,String(x.googleDeviceId).replace(/[^A-Za-z0-9._ \-]/g,'_').slice(0,100)].some(id=>k==='felyx.ar.'+id));
 return false;
}
function coletar(a){
 const p=read(prefs(),{}),ids=new Set(catalogo.map(identity)),extras={};
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&controles(k,a))extras[k]=localStorage.getItem(k);}
 const cards=read(MATRIX,[]).filter(t=>ids.has(identity(t))).map(t=>{
   const alt=p.removed?.[w.VinciHouseV2.key(t)]||t;
   return {id:identity(t),n:alt.n,s:alt.s||'',fav:!!alt.fav,oculto:!!t.houseRemoved,ic:alt.ic||'',rc:alt.rc||''};
 });
 return {cards,salas:read(ROOMS,{}),ordem:p.roomOrder||[],extras};
}
function aplicar(a,d,removerExtras=[]){
 if(!valido(a)||!d?.cards?.length)return;
 // Apenas a apresentação segue o padrão. Ações, tipo, disponibilidade e estado vêm do inventário confirmado.
 const locais=new Map(read(MATRIX,[]).map(t=>[identity(t),t])),porId=new Map(d.cards.map(t=>[t.id,t]));
 if(!catalogo.some(t=>porId.has(identity(t))))return;
 const pref={version:2,edits:{},removed:{},order:[],roomOrder:d.ordem||[]};
 const ordem=new Map(d.cards.map((t,i)=>[t.id,i]));
 const lista=catalogo.map(t=>{
   const id=identity(t),card=porId.get(id),local=locais.get(id);
   const item={...t,rc:card?.rc??local?.rc??t.rc??''};
   if(card){item.n=card.n||t.n;item.fav=!!card.fav;item.s=card.s||'Sem ambiente';if(card.ic)item.ic=card.ic;}
   const k=w.VinciHouseV2.key(item);
   pref.edits[k]=item;
   if(card?.oculto){pref.removed[k]=item;return {...item,houseRemoved:true,s:'Sem ambiente',fav:false};}
   return item;
 }).sort((x,y)=>(ordem.get(identity(x))??Infinity)-(ordem.get(identity(y))??Infinity));
 pref.order=lista.map(t=>w.VinciHouseV2.key(t));
 semEditar(()=>{
   for(const k of removerExtras)if(controles(k,a))localStorage.removeItem(k);
   for(const [k,v] of Object.entries(d.extras||{}))if(typeof v==='string'&&controles(k,a))localStorage.setItem(k,v);
   localStorage.setItem(prefs(),JSON.stringify(pref));
   localStorage.setItem(ROOMS,JSON.stringify(d.salas||{}));
   localStorage.setItem(MATRIX,JSON.stringify(lista));
   aplicarPagina?.();
 });
}
function carregarLegado(d){
 const k=d?.chaves;if(!k?.[MATRIX])return null;
 try{
  const p=JSON.parse(k[prefs()]||'{}');
  const cards=JSON.parse(k[MATRIX]).map(t=>{const original=p.removed?.[w.VinciHouseV2.key(t)]||t;
   return {id:identity(t),n:original.n,s:original.s,fav:!!original.fav,ic:original.ic,rc:original.rc,oculto:!!t.houseRemoved};});
  return {cards,salas:JSON.parse(k[ROOMS]||'{}'),ordem:p.roomOrder||[],extras:k};
 }catch{return null;}
}
function persistir(a,d){
 a.pendente=d;
 try{if(d)localStorage.setItem(a.chave,JSON.stringify(d));else localStorage.removeItem(a.chave);}catch{}
}
function registrarDesfazer(a,registro){
 a.desfazer=registro;
 try{
  if(registro)localStorage.setItem(a.chaveDesfazer,JSON.stringify(registro));
  else localStorage.removeItem(a.chaveDesfazer);
 }catch{}
}
function payload(a,acao,extra={}){
 return {tipo:'painel-v1',acao,estrutura:a.id,base:a.rev,...extra};
}
function guardar(a,r){
 a.rev=r.versao||null;a.modo=r.modo;a.padrao=r.temPadrao;a.pessoal=r.temPessoal;a.dados=r.dados;a.unico=r.unico===true;
}
function editar(k){
 const a=ativa;
 if(ignorar||!valido(a)||a.desfazendo||![MATRIX,ROOMS,prefs()].includes(k)&&!controles(k,a))return;
 clearTimeout(a.timer);
 if(a.escolhendo||a.central&&PRODUTO==='felyx'&&!a.unico)return;
 const d=coletar(a);if(!d.cards.length)return;
 const edicao=a.unico?{protocolo:2,id:w.crypto.randomUUID(),base:a.pendente?.base??a.rev}:{base:a.rev};
 persistir(a,{...edicao,dados:d});
 a.timer=setTimeout(()=>enviar(a),650);
}
const gravar=Storage.prototype.setItem,remover=Storage.prototype.removeItem;
Storage.prototype.setItem=function(k,v){gravar.call(this,k,v);try{if(this===w.localStorage&&!String(k).startsWith('vinci.painel.'))editar(String(k));}catch{}};
Storage.prototype.removeItem=function(k){remover.call(this,k);try{if(this===w.localStorage&&String(k).startsWith('felyx.rc.'))editar(String(k));}catch{}};
function legado(a,extra={}){
 return {tipo:'config',casa:a.nome,estrutura:a.id,acao:'ler',...extra};
}
function atualizarPendente(a,confirmado){
 const proximo=a.pendente.dados,base=confirmado.dados,atual=a.dados;
 const igual=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const antes=new Map(base.cards.map(c=>[c.id,c])),agora=new Map(atual.cards.map(c=>[c.id,c]));
 for(const card of proximo.cards){
  const original=antes.get(card.id),recente=agora.get(card.id);
  if(!original){if(!recente)agora.set(card.id,card);continue;}
  if(recente)agora.set(card.id,{...recente,...Object.fromEntries(Object.entries(card).filter(([k,v])=>!igual(v,original[k])))});
 }
 const ids=proximo.cards.map(c=>c.id),selecionados=new Set(ids);
 const cards=igual(ids,base.cards.map(c=>c.id))?[...agora.values()]:
  [...ids.map(id=>agora.get(id)).filter(Boolean),...[...agora.values()].filter(c=>!selecionados.has(c.id))];
 const salas={...atual.salas};
 for(const [k,v] of Object.entries(proximo.salas))if(!igual(v,base.salas[k]))salas[k]=v;
 const ordem=igual(proximo.ordem,base.ordem)?atual.ordem:proximo.ordem;
 persistir(a,{...a.pendente,base:a.rev,dados:{cards,salas,ordem,extras:proximo.extras}});
}
async function enviar(a){
 if(!valido(a)||!a.pendente||a.escrevendo||a.lendo||a.conflito||a.escolhendo)return;
 if(a.rev===undefined)return consultar(a);
 if(!a.unico&&(a.pendente.base!==a.rev||(a.modo==='novo'&&a.padrao))){a.conflito=true;return perguntar(a,true);}
 const pend=a.pendente,anterior=a.dados,modo=a.modo,base=a.rev;
 const dados=a.central?pend.dados:{em:Date.now(),chaves:{[MATRIX]:localStorage.getItem(MATRIX),[ROOMS]:localStorage.getItem(ROOMS),[prefs()]:localStorage.getItem(prefs()),...pend.dados.extras}};
 a.escrevendo=true;
 const r=await chamar(a.central?payload(a,'salvar',{escolha:'editar',dados,...(a.unico?{base:pend.base,edicao:pend.id}:{})}):legado(a,{acao:'salvar',base:a.rev,dados}));
 a.escrevendo=false;
 if(!valido(a))return;
 if(r?.ok){
   if(a.central){
    guardar(a,r);
    if(anterior?.cards?.length&&a.rev!==base&&a.modo===modo)
     registrarDesfazer(a,{base:a.rev,modo,dados:anterior});
   }else a.rev=r.versao;
   if(a.pendente===pend){
     persistir(a,null);
     if(a.unico)aplicar(a,a.dados);
   }else if(a.pendente){
     if(a.unico&&a.dados)atualizarPendente(a,pend);
     else persistir(a,{...a.pendente,base:a.rev});
     return enviar(a);
   }
 }else if(r?.erro==='painel_alterado'||r?.erro==='escolha_necessaria'){
   if(a.unico&&a.pendente===pend)persistir(a,null);
   return consultar(a);
 }
}
function opcoes(a,titulo,explicacao,botoes){
 const doc=w.document,el=doc.createElement('dialog'),ant=doc.activeElement;
 el.id='preferenciaCasa';el.setAttribute('aria-labelledby','tituloPreferencia');
 el.style.cssText='background:var(--panel,#191919);color:var(--ink,#fff);max-height:86dvh;overflow:auto;border:0;border-radius:20px;width:min(90vw,420px);padding:22px;box-sizing:border-box;font:inherit;line-height:1.42';
 const tituloEl=doc.createElement('h3');tituloEl.id='tituloPreferencia';tituloEl.textContent=titulo;el.appendChild(tituloEl);
 const p=doc.createElement('p');p.textContent=explicacao;el.appendChild(p);
 return new Promise(resolve=>{
  let pronto=false;
  const fechar=v=>{if(pronto)return;pronto=true;dialogo=null;el.remove();ant?.focus?.();resolve(valido(a)?v:null);};
  dialogo={cancelar:()=>fechar(null)};
  for(const [id,label] of [...botoes,['cancelar','Agora não']]){
   const b=doc.createElement('button');b.type='button';b.className='pb';b.dataset.modo=id;b.textContent=label;
   b.style.cssText='display:block;width:100%;margin-top:10px;padding:12px;min-height:44px;white-space:normal;letter-spacing:normal;text-transform:none;font:inherit;color:inherit;background:rgba(255,255,255,.08);border:0;border-radius:12px';
   b.onclick=()=>fechar(id==='cancelar'?null:id);el.appendChild(b);
  }
  el.oncancel=e=>{e.preventDefault();fechar(null);};doc.body.appendChild(el);el.showModal();el.lastChild.focus();
 });
}
async function perguntar(a,manual=false){
 if(!valido(a)||a.unico||dialogo||a.escolhendo||a.rev===undefined||a.escrevendo||a.lendo)return;
 if(!manual&&w.document.getElementById('abertura')){
   setTimeout(()=>{if(valido(a))perguntar(a);},300);return;
 }
 if(!manual&&(a.perguntou||a.modo!=='novo'||!a.padrao))return;
 a.perguntou=true;a.escolhendo=true;
 try{
  const conflito=a.conflito,grupo=a.modo==='casa';
  let titulo='Como organizar os cards?',hint,buttons;
  if(conflito){
    titulo='Há duas versões desta casa';
    hint='Outro aparelho salvou alterações. Você pode carregar a versão atual ou guardar a deste aparelho como pessoal apenas no seu login.';
    buttons=[['carregar','Usar a versão atual'],['meu-local','Guardar esta como pessoal']];
  }else if(!a.padrao){
    hint='Sua configuração fica só no seu login. Se criar o padrão, outros moradores poderão adotá-lo. As mudanças de favoritos, cômodos e ordem serão compartilhadas com quem aderir.';
    buttons=[['criar','Criar padrão com a minha configuração'],['pessoal','Manter só para mim']];
  }else{
    hint='Quem usa o padrão de '+a.nome+' compartilha as mudanças nos favoritos, nos cômodos e na ordem dos cards. A opção pessoal vale só para o seu login, em todos os seus aparelhos.';
    buttons=grupo?[['pessoal',a.pessoal?'Voltar à minha configuração':'Personalizar só para mim']]:[['casa','Usar padrão da casa'],['pessoal',a.pessoal?'Manter minha configuração':'Configurar do meu jeito']];
  }
  const escolha=await opcoes(a,titulo,hint,buttons);
  if(!escolha||!valido(a))return;
  let r;
  if(escolha==='carregar'){
   r=await chamar(payload(a,'ler',{base:null}));
  }else{
   const dados=escolha==='meu-local'?(a.pendente?.dados||coletar(a)):coletar(a);
   r=await chamar(payload(a,'salvar',{escolha,dados}));
   // Salvar como pessoal é uma escolha explícita. Releia a revisão para que a mudança de outro aparelho não impeça a cópia.
   if(escolha==='meu-local'&&r?.erro==='painel_alterado'&&valido(a)){
    const atual=await chamar(payload(a,'ler',{base:null}));
    if(atual?.ok&&valido(a)){
     guardar(a,atual);
     r=await chamar(payload(a,'salvar',{escolha,dados}));
    }
   }
  }
  if(!valido(a))return;
  if(!r?.ok){
    await opcoes(a,'Não foi possível salvar','Sua escolha não foi confirmada. Confira a conexão e tente novamente em edit.',[]);
    return;
  }
  guardar(a,r);persistir(a,null);registrarDesfazer(a,null);a.conflito=false;aplicar(a,r.dados);
 }finally{a.escolhendo=false;}
}
async function consultar(a){
 if(!valido(a)||a.lendo||a.escrevendo||a.escolhendo||a.conflito||a.desfazendo)return;
 a.lendo=true;
 const r=await chamar(a.central?payload(a,'ler',{base:a.pendente?null:a.rev}):legado(a));
 a.lendo=false;
 if(!valido(a)||!r?.ok)return;
 if(!r.igual){
  if(a.central)guardar(a,r);else{a.rev=r.versao||null;a.dados=carregarLegado(r.dados);}
 }
 if(a.unico&&a.pendente?.protocolo!==2)persistir(a,null);
 if(a.unico&&a.pendente)return enviar(a);
 if(a.pendente){
  if(a.pendente.base===undefined&&!a.dados&&!a.padrao)persistir(a,{...a.pendente,base:a.rev});
  if(a.pendente.base!==a.rev||a.modo==='novo'&&a.padrao){
    a.conflito=true;if(a.central)return perguntar(a,true);
    return;
  }
  return enviar(a);
 }
 if(!r.igual&&a.dados)aplicar(a,a.dados);
 if(a.central)await perguntar(a);
}
async function sincronizarConfig(nome,forcar){
 const s=w.VinciGoogleHouseBridge?.getState?.();
 if(!s?.verified||!w.VinciGoogleHouseAllowed?.()||!token()||!s.structureId)return;
 if(!valido(ativa)){
  encerrar();
  const login=localStorage.getItem(OWNER),id=s.structureId,conta=s.accountId||s.email;
  const chave='vinci.painel.pendente:'+JSON.stringify([PRODUTO,login,id]);
  const chaveDesfazer='vinci.painel.desfazer:'+JSON.stringify([PRODUTO,login,conta,id]);
  ativa={nome,login,t:token(),id,conta,chave,chaveDesfazer,central:id.startsWith('ponte:'),pendente:read(chave,null),desfazer:read(chaveDesfazer,null)};
 }
 const a=ativa;
 if(!forcar&&Date.now()-(a.ultima||0)<3500)return;
 a.ultima=Date.now();clearTimeout(a.consulta);
 if(a.central)a.consulta=setTimeout(()=>{
  if(!valido(a))return;
  if(w.document.getElementById('editBtn')?.dataset.on==='1'&&!a.pendente){a.consulta=setTimeout(()=>sincronizarConfig(a.nome,true),15000);return;}
  sincronizarConfig(a.nome,true);
 },30000);
 await consultar(a);
}
async function desfazer(){
 const a=ativa;
 const falha=erro=>({ok:false,erro});
 if(!valido(a)||!a.central)return falha('Abra a casa vinculada para desfazer.');
 if(a.escolhendo||a.escrevendo||a.lendo||a.desfazendo||a.conflito)
  return falha('Aguarde a sincronização ou resolva o aviso da casa antes de desfazer.');
 if(a.pendente){
  clearTimeout(a.timer);
  await enviar(a);
 }
 if(!valido(a)||a.pendente||a.escrevendo||a.escolhendo||a.conflito||a.desfazendo)
  return falha('A última alteração ainda não foi confirmada.');
 const anterior=a.desfazer;
 if(!anterior?.dados?.cards?.length)return falha('Não há uma edição deste aparelho para desfazer.');
 if(anterior.base!==a.rev||anterior.modo!==a.modo)
  return falha('O painel mudou depois da sua edição. Mantive a versão atual.');
 a.desfazendo=true;
 try{
  const removerExtras=Object.keys(a.dados?.extras||{}).filter(k=>!Object.hasOwn(anterior.dados.extras||{},k));
  const r=await chamar(payload(a,'salvar',{escolha:'editar',dados:anterior.dados}));
  if(!valido(a))return falha('A casa mudou durante a solicitação.');
  if(r?.erro==='painel_alterado')return falha('O painel mudou em outro aparelho. Mantive a versão atual.');
  if(!r?.ok)return falha('A central não confirmou que a edição foi desfeita.');
  guardar(a,r);
  registrarDesfazer(a,null);
  aplicar(a,r.dados,removerExtras);
  return {ok:true,mensagem:'Desfiz a última edição do painel.'};
 }finally{a.desfazendo=false;}
}
function aoEditar(){
 const a=ativa;
 if(!valido(a)||!a.central)return;
 if(a.unico){sincronizarConfig(a.nome,true);return;}
 if(a.rev===undefined){consultar(a).then(()=>perguntar(a,true));return;}
 if(a.pendente&&!a.conflito){enviar(a).then(()=>{if(!a.pendente)perguntar(a,true);});return;}
 perguntar(a,true);
}
w.addEventListener('pagehide',()=>{if(ativa?.pendente)enviar(ativa);encerrar();});
w.document.addEventListener('visibilitychange',()=>{
 if(w.document.hidden&&ativa?.pendente)enviar(ativa);
 else if(!w.document.hidden&&ativa?.unico)sincronizarConfig(ativa.nome,true);
});
/* ---------- cenas ---------- */
const feito=new Set();
async function sincronizar({estrutura,casa,local,aplicar}){
 const chave=token()+'|'+(casa||estrutura)+'|'+(local&&local.versao||'');if(!estrutura||feito.has(chave))return;feito.add(chave);
 const inicio=token(),ctx=w.VinciGoogleHouseBridge?.getState?.()?.structureId;
 const lido=await chamar({acao:'ler',estrutura,casa});if(!lido||lido.ok!==true||inicio!==token()||ctx!==w.VinciGoogleHouseBridge?.getState?.()?.structureId)return;
 if(lido.dados&&Array.isArray(lido.dados.cenas)){
  if(!local||local.versao!==lido.versao){aplicar({...lido.dados,versao:lido.versao});try{if(w.VinciGoogleHouseBridge?.getState?.().verified)w.VinciGoogleHouseBridge.refresh().then(()=>w.VinciGoogleHouseRedraw?.()).catch(()=>{});}catch(e){}}
  return;
 }
 if(local&&Array.isArray(local.cenas))await chamar({acao:'salvar',estrutura,casa,dados:local});
}
w.VinciCenasConta={sincronizar};
w.VinciContaConfig={produto:PRODUTO,sincronizar:sincronizarConfig,encerrar,importar,aoEditar,desfazer,catalogo:lista=>{catalogo=lista.map(t=>({...t}));},aoAplicar:fn=>{aplicarPagina=fn;}};
})(window);
