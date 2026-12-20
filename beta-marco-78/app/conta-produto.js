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
 try{const r=await fetch(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...corpo,produto:PRODUTO,token:t}),signal:ctl?ctl.signal:undefined});return await r.json().catch(()=>null);}
 catch(e){return null;}finally{clearTimeout(tm);}
}
/* ---------- configuração da casa (favoritos, cômodos, edição, controle remoto) ---------- */
// favoritos/ordem/edição dos cards (matrix + preferências da conta), cômodos, botões do controle remoto e o mostrador do ar.
const PREFS=()=>{try{const o=localStorage.getItem('felyx.house.owner.v2')||'';return /^phone-\d+$/.test(o)?'felyx.house.preferences.v2:'+o:'';}catch(e){return '';}};
const SYNC=k=>k==='felyx.matrix.v2'||k==='felyx.salas.v1'||k.startsWith('felyx.rc.botoes.')||k.startsWith('felyx.ar.')||(!!PREFS()&&k===PREFS());
let casaAtual='',pronto=false,aplicando=false,timer=null,aplicarPagina=null;
const STAMP=()=>'vinci-conta-config:'+PRODUTO+':'+casaAtual;
function chavesLocais(){const out={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&SYNC(k))out[k]=localStorage.getItem(k);}return out;}
function marcarEdicao(){if(!pronto||aplicando||!casaAtual)return;try{origSet.call(localStorage,STAMP(),String(Date.now()));}catch(e){}clearTimeout(timer);timer=setTimeout(enviar,1500);}
async function enviar(){if(!pronto||!casaAtual)return;if(!localStorage.getItem('felyx.matrix.v2'))return;   // aparelho sem cards não apaga a conta
 const em=Number(localStorage.getItem(STAMP())||0);await chamar({acao:'salvar',tipo:'config',casa:casaAtual,dados:{chaves:chavesLocais(),em}});}
const origSet=Storage.prototype.setItem,origDel=Storage.prototype.removeItem;
Storage.prototype.setItem=function(k,v){origSet.call(this,k,v);try{if(this===w.localStorage&&SYNC(String(k)))marcarEdicao();}catch(e){}};
Storage.prototype.removeItem=function(k){origDel.call(this,k);try{if(this===w.localStorage&&SYNC(String(k)))marcarEdicao();}catch(e){}};
let ultimaLeitura=0;
async function sincronizarConfig(casa,forcar){
 if(!casa||!token())return;
 if(casa!==casaAtual){casaAtual=casa;pronto=false;ultimaLeitura=0;}
 if(!forcar&&Date.now()-ultimaLeitura<4000)return;ultimaLeitura=Date.now();
 const lido=await chamar({acao:'ler',tipo:'config',casa});if(!lido||lido.ok!==true)return;   // sem internet: vale o aparelho
 const local=Number(localStorage.getItem(STAMP())||0),srv=Number(lido.dados&&lido.dados.em||0);
 if(lido.dados&&lido.dados.chaves&&lido.dados.chaves['felyx.matrix.v2']&&srv>=local){
  const atual=chavesLocais(),novo=lido.dados.chaves;
  const igual=Object.keys(atual).length===Object.keys(novo).length&&Object.keys(novo).every(k=>atual[k]===novo[k]);
  if(!igual){aplicando=true;try{for(const k of Object.keys(atual))if(!(k in novo))origDel.call(localStorage,k);for(const k of Object.keys(novo))if(novo[k]!==null)origSet.call(localStorage,k,novo[k]);origSet.call(localStorage,STAMP(),String(srv));}finally{aplicando=false;}try{aplicarPagina&&aplicarPagina();}catch(e){}}
  pronto=true;return;
 }
 pronto=true;
 if(!lido.dados||local>srv)await enviar();   // conta vazia ou edição deste aparelho mais nova: sobe para a conta
}
/* ---------- cenas ---------- */
const feito=new Set();
async function sincronizar({estrutura,casa,local,aplicar}){
 const chave=token()+'|'+(casa||estrutura)+'|'+(local&&local.versao||'');if(!estrutura||feito.has(chave))return;feito.add(chave);
 const lido=await chamar({acao:'ler',estrutura,casa});if(!lido||lido.ok!==true)return;
 if(lido.dados&&Array.isArray(lido.dados.cenas)){
  if(!local||local.versao!==lido.versao){aplicar({...lido.dados,versao:lido.versao});try{if(w.VinciGoogleHouseBridge?.getState?.().verified)w.VinciGoogleHouseBridge.refresh().then(()=>w.VinciGoogleHouseRedraw?.()).catch(()=>{});}catch(e){}}
  return;
 }
 if(local&&Array.isArray(local.cenas))await chamar({acao:'salvar',estrutura,casa,dados:local});
}
w.VinciCenasConta={sincronizar};
w.VinciContaConfig={produto:PRODUTO,sincronizar:sincronizarConfig,aoAplicar:fn=>{aplicarPagina=fn;}};
})(window);
