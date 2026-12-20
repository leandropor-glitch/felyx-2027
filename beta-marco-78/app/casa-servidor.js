/* 05/12/2026 (Leandro): casa ligada pela Amazon no servidor da VINCI.
   A conta que já tem casa no servidor (ex.: final 1803 → casa 1407) entra e vê cenas e dispositivos,
   sem pedir senha de novo e sem "Conectar casa". Cada toque vai ao servidor, que confere a conta
   e manda a ordem pela ponte da Amazon daquela casa. Conta sem casa no servidor segue pelo Google, como antes.
   Fala com duo-google-house.js pelo mesmo contrato do aplicativo nativo (status, conectar, listar, ligar, desligar, executarCena). */
(function(root){
'use strict';
const URL_APP=(root&&root.VINCI_CASA_URL)||'https://ia.uservinci.com/api/felyx-pre-vps/felix/app';   // Barbara: barbara/casa
const CACHE='felyx.casaServidor.v1';
const OPS=['status','conectar','desconectar','listar','ligar','desligar','executarCena'];
let ativo=false,dados=null,tokenAtivo='';
function sessao(){try{return JSON.parse(root.localStorage.getItem('felyx.sessao')||'null')||{};}catch(e){return {};}}
function token(){try{if(typeof SESSAO!=='undefined'&&SESSAO)return String(SESSAO);}catch(e){}return String(sessao().token||'');}
function telefone(){return String(sessao().telefone||'').replace(/\D/g,'');}
// 09/12/2026 22h55 (Leandro): fim do teste. A conta final 1803 volta ao Felyx oficial (casa pela Amazon do e-mail Vinci + Google extra);
// google.html continua só para a revisão do Google (entrada escondida).
// Ao abrir, a última resposta do servidor para ESTA sessão vale até a próxima leitura (evita piscar "Vincular casa").
(function(){try{const c=JSON.parse(root.localStorage.getItem(CACHE)||'null');const t=token();if(c&&c.ativo===true&&t&&c.tel===telefone()&&c.dados){ativo=true;dados=c.dados;tokenAtivo=t;}}catch(e){}})();
function guardar(){try{if(ativo)root.localStorage.setItem(CACHE,JSON.stringify({ativo:true,tel:telefone(),dados}));else root.localStorage.removeItem(CACHE);}catch(e){}}
async function post(corpo){
 const ctl=root.AbortController?new AbortController():null;const tm=root.setTimeout(()=>{try{ctl&&ctl.abort();}catch(e){}},45000);
 try{const r=await root.fetch(URL_APP,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({token:token()},corpo)),signal:ctl?ctl.signal:undefined});let j=null;try{j=await r.json();}catch(e){}return {status:r.status,j};}
 finally{root.clearTimeout(tm);}
}
async function checar(){
 const t=token();
 if(!t){ativo=false;dados=null;tokenAtivo='';guardar();return false;}
 let resp;try{resp=await post({acao:'casa'});}catch(e){return t===tokenAtivo&&ativo;}  // rede caiu: não muda nada
 if(token()!==t)return false;
 const j=resp.j;
 if(resp.status===401){ativo=false;dados=null;tokenAtivo='';guardar();return false;}
 if(!j||j.ok!==true)return t===tokenAtivo&&ativo;
 ativo=j.vinculada===true&&j.vinculo_servidor===true&&j.executor==='amazon'&&typeof j.vinculo_id==='string'&&!!j.vinculo_id;
 dados=ativo?j:null;tokenAtivo=ativo?t:'';guardar();root.__vinciCasaLida=Date.now();return ativo;
}
function conta(){return {email:String(dados.email||('casa '+(dados.casa_nome||dados.casa_id))),structureId:String(dados.vinculo_id),casa:String(dados.casa_nome||dados.casa_id)};}
const AR=/^(ar|ac)\b|ar[- ]condicionado/i;
function dispositivos(){
 return (dados.aparelhos||[]).filter(a=>a&&a.id&&a.nome).map(a=>{
  const acoes=Array.isArray(a.acoes)?a.acoes:[];
  const d={id:String(a.id),nome:String(a.nome),tipo:AR.test(String(a.nome).trim())?'outlet':String(a.tipo||'').toLowerCase(),ambiente:'',liga_desliga:acoes.includes('PowerController')&&!/CAMERA|LOCK/i.test(String(a.tipo||''))};
  if(typeof a.ligado==='boolean')d.ligado=a.ligado;return d;
 });
}
function cenas(){return (dados.cenas||[]).filter(c=>c&&c.id&&c.nome).map(c=>({id:String(c.id),nome:String(c.nome),executavel:true}));}
async function request(op,args){
 args=args||{};
 if(op==='status'||op==='conectar'){
  // 09/12/2026 (Leandro, atraso Amazon): no toque não relê a casa no servidor se leu há menos de 1 min.
  const ok=(op==='status'&&ativo&&dados&&Date.now()-(root.__vinciCasaLida||0)<60000)?true:await checar();
  if(!ok&&!dados)return {ok:true,disponivel:true,houseContractVersion:3,operations:OPS,conectado:false};
  return {ok:true,disponivel:true,houseContractVersion:3,operations:OPS,conectado:true,...conta()};
 }
 if(op==='desconectar'){try{await root.VinciGoogleExtra?.esquecer();}catch(e){}return {ok:true,disponivel:true,houseContractVersion:3,operations:OPS,conectado:false};}
 if(!ativo||!dados)return {ok:false,erro:'Vincule sua casa primeiro.'};
 if(op==='listar'){await checar();if(!ativo||!dados)return {ok:false,erro:'Vincule sua casa primeiro.'};
  const base={ok:true,...conta(),dispositivos:dispositivos(),cenas:cenas()};
  // 09/12/2026 (Leandro): com o Google conectado, os aparelhos dele entram; nome repetido fica o do Google.
  const ex=root.VinciGoogleExtra;if(ex&&ex.ligado()){try{const g=await ex.listar();if(g)return ex.juntar(base,g);}catch(e){}}
  return base;}
 if((op==='ligar'||op==='desligar'||op==='executarCena')&&root.VinciGoogleExtra?.ehGoogle(op==='executarCena'?args.id:args.dispositivo))return root.VinciGoogleExtra.comando(op,op==='executarCena'?args.id:args.dispositivo,conta());
 if(op==='ligar'||op==='desligar'||op==='executarCena'){
  const id=String(op==='executarCena'?args.id:args.dispositivo||'');
  const corpo=op==='executarCena'?{acao:'comando',alvo_id:id}:{acao:'comando',alvo_id:id,acao_alvo:op};
  let resp;try{resp=await post(corpo);}catch(e){return {ok:false,erro:'A casa não respondeu agora. Tente de novo.'};}
  const j=resp.j||{};const ok=j.ok===true&&j.confirmado===true;
  const r={ok,confirmado:ok,...conta(),executor:'amazon'};
  // 09/12/2026 (Leandro): a Amazon confirma em ~50 s; comando aceito pela central volta como enviado (a tecla já mudou no toque).
  if(!ok&&j.enviado===true&&j.erro==null)r.enviado=true;
  else if(!ok)r.erro=String(j.text||j.mensagem||'A casa não confirmou o comando.');
  if(ok&&op!=='executarCena')r.ligado=op==='ligar';
  return r;
 }
 return {ok:false,erro:'Este comando ainda não chega pela casa.'};
}
// Entra sozinho: conta com casa no servidor não passa por "Vincular casa".
function desvinculadaAqui(){try{const o=root.localStorage.getItem('felyx.house.owner.v2')||'signed-out';const v=JSON.parse(root.localStorage.getItem('felyx.google.house.v2:'+o)||'{}');return v&&v.disconnected===true;}catch(e){return false;}}
let conectando=false,ultimoToken='';
async function talvezConectar(){
 if(conectando)return;const t=token();if(!t)return;
 conectando=true;
 try{
  const ok=await checar();
  if(!ok||token()!==t)return;
  if(root.VinciGoogleHouseAllowed?.()===true||desvinculadaAqui()||typeof root.VinciGoogleHouseConnect!=='function')return;
  await root.VinciGoogleHouseConnect();
 }catch(e){}
 finally{conectando=false;}
}
function vigiar(){const t=token();if(t&&t!==ultimoToken){ultimoToken=t;root.setTimeout(talvezConectar,600);}else if(!t){ultimoToken='';}}
// 05/12/2026 (Leandro): "Qual seu e-mail Vinci? 1407@... Você puxa tudo." Uma pergunta só para ligar a casa.
async function vincularEmail(email){
 // 09/12/2026 tarde (Leandro): mensagens calmas, que dizem o que fazer; nunca parecem erro de outra empresa.
 const e0=String(email||'').trim().toLowerCase();
 // 09/12/2026 (Leandro): cópia do Felyx só para a revisão do Google (sem Amazon). Entrada escondida: digitar google.
 if(e0==='google'&&root.location){root.location.href='google.html';return true;}
 if(!/^[^@\s]+@uservinci\.com$/.test(e0))throw Error('Confira o e-mail: ele termina em @uservinci.com, por exemplo suacasa@uservinci.com.');
 const CALMA={email_invalido:'Confira o e-mail: ele termina em @uservinci.com, por exemplo suacasa@uservinci.com.',email_desconhecido:'Não achei esse e-mail. Confira se está igual ao que a Vinci te passou.',confirmacao_necessaria:'Esta casa ainda precisa ser liberada para a sua conta. A Vinci faz isso para você; depois é só tocar em Entrar na casa.',casa_nao_pronta:'A Vinci ainda está preparando esta casa. Quando ficar pronta, ela aparece aqui.',central_indisponivel:'A casa não respondeu agora. Espere um minuto e toque em Entrar na casa de novo.'};
 const DEPOIS='A casa não respondeu agora. Espere um minuto e toque em Entrar na casa de novo.';
 let resp;try{resp=await post({acao:'vincular_email',email:e0});}catch(e){throw Error('Sem internet neste momento. Confira a conexão e toque em Entrar na casa de novo.');}
 const j=resp.j||{};if(j.ok!==true||j.vinculada!==true)throw Error(CALMA[j.erro]||DEPOIS);
 try{root.localStorage.removeItem('felyx.google.house.v2:'+(root.localStorage.getItem('felyx.house.owner.v2')||'signed-out'));}catch(e){}
 await checar();if(!ativo)throw Error(DEPOIS);
 await root.VinciGoogleHouseConnect();return true;
}
function perguntarEmail(){
 const doc=root.document;if(doc.getElementById('vinciEmailCasa'))return;
 const d=doc.createElement('dialog');d.id='vinciEmailCasa';
 d.style.cssText='color:var(--ink,#f3f3f3);background:var(--panel,#17191d);border:1px solid var(--accent,#E7FD53);border-radius:18px;padding:24px;width:min(90vw,420px);box-sizing:border-box;font:inherit';
 d.innerHTML='<h3 style="margin:0 0 12px">Qual seu e-mail Vinci?</h3><input id="vinciEmailCampo" type="email" inputmode="email" autocomplete="email" autocapitalize="none" placeholder="casa@uservinci.com" style="width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid var(--accent,#E7FD53);background:transparent;color:inherit;font:inherit;font-size:16px"><p id="vinciEmailErro" style="min-height:1.2em;color:#ff8a80;margin:10px 0"></p><button type="button" class="pb" id="vinciEmailOk" style="display:block;width:100%;margin:6px 0;padding:14px;text-transform:none">Entrar na casa</button><button type="button" class="pb" id="vinciEmailSair" style="display:block;width:100%;margin:6px 0;padding:14px;text-transform:none">Cancelar</button>';
 doc.body.appendChild(d);
 const fim=()=>{if(d.open)d.close();d.remove();};
 const campo=d.querySelector('#vinciEmailCampo'),erro=d.querySelector('#vinciEmailErro'),ok=d.querySelector('#vinciEmailOk');
 ok.onclick=async()=>{ok.disabled=true;erro.textContent='Ligando a casa…';try{await vincularEmail(campo.value);fim();}catch(e){erro.textContent=e.message;}finally{ok.disabled=false;}};
 campo.addEventListener('keydown',e=>{if(e.key==='Enter')ok.click();});
 // 09/12/2026 (Leandro): importação só pela Amazon; o Google entra depois, só para aparelhos.
 d.querySelector('#vinciEmailSair').onclick=fim;d.addEventListener('cancel',e=>{e.preventDefault();fim();});
 if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');campo.focus();
}
if(root.document)root.document.addEventListener('click',ev=>{
 const alvo=ev.target&&ev.target.closest?ev.target.closest('#ghomeBtn,#googleOnboardingLink,#vonbImportar'):null;
 if(!alvo||!token()||root.VinciGoogleHouseAllowed?.()===true)return;
 if(alvo.id==='googleOnboardingLink'&&root.VinciOnboarding)return;  // abre o passo da casa; a pergunta vem no botão dele
 ev.preventDefault();ev.stopImmediatePropagation();perguntarEmail();
},true);
root.VinciCasaServidor={ativo:()=>ativo&&!!dados&&token()===tokenAtivo,request,checar,talvezConectar,vincularEmail,perguntarEmail};
if(root.document){
 root.document.addEventListener('DOMContentLoaded',()=>{root.setTimeout(talvezConectar,1500);root.setInterval(vigiar,2000);});
 root.document.addEventListener('visibilitychange',()=>{if(root.document.visibilityState==='visible')root.setTimeout(talvezConectar,1200);});
}
})(typeof window==='object'?window:null);
