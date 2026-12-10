/* 05/12/2026 (Leandro, AGENTE CRIAR CENAS): cópia das cenas da casa no servidor, por conta (ia.uservinci.com/api/felyx-cenas).
   Nunca aciona aparelho. Falha de rede não apaga nada: a cópia do aparelho continua valendo. */
(function(w){
'use strict';
const URL='https://ia.uservinci.com/api/felyx-cenas';
const feito=new Set();
function token(){try{return typeof SESSAO==='string'&&SESSAO?SESSAO:(localStorage.getItem('felyx_sessao')||'');}catch(e){return '';}}
async function chamar(corpo){
 const t=token();if(!t)return null;
 const ctl=w.AbortController?new AbortController():null;const tm=setTimeout(()=>{try{ctl&&ctl.abort();}catch(e){}},6000);
 try{const r=await fetch(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...corpo,token:t}),signal:ctl?ctl.signal:undefined});return await r.json().catch(()=>null);}
 catch(e){return null;}finally{clearTimeout(tm);}
}
async function sincronizar({estrutura,casa,local,aplicar}){
 const chave=token()+'|'+estrutura+'|'+(local&&local.versao||'');if(!estrutura||feito.has(chave))return;feito.add(chave);
 const lido=await chamar({acao:'ler',estrutura,casa});if(!lido||lido.ok!==true)return;
 // 05/12/2026 (Leandro): mesmo login = mesmas cenas em qualquer aparelho. A conta no servidor manda
 // (o agente de cenas grava direto nela); a cópia do aparelho só vale sem internet.
 if(lido.dados&&Array.isArray(lido.dados.cenas)){
  if(!local||local.versao!==lido.versao){aplicar({...lido.dados,versao:lido.versao});try{if(w.VinciGoogleHouseBridge?.getState?.().verified)w.VinciGoogleHouseBridge.refresh().then(()=>w.VinciGoogleHouseRedraw?.()).catch(()=>{});}catch(e){}}
  return;
 }
 if(local&&Array.isArray(local.cenas))await chamar({acao:'salvar',estrutura,casa,dados:local});
}
w.VinciCenasConta={sincronizar};
})(window);
