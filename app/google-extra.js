/* 09/12/2026 (Leandro): a casa entra pela Amazon (aparelhos e cenas). Depois, com a casa ligada,
   "Conectar Google" abre a permissão da VINCI; o usuário escolhe a conta e a casa, e os aparelhos do Google entram.
   Mesmo nome vindo dos dois: fica o do Google (o da Amazon sai da lista). Cena continua pela Amazon.
   O botão só existe no aplicativo nativo (SDK do Google) e só com a casa já ligada pelo servidor. */
(function(root){
'use strict';
if(!root||!root.VinciGoogleHouse||!root.document)return;
const G=root.VinciGoogleHouse,doc=root.document,st=root.localStorage;
const PFX='g:';
const owner=()=>{try{return st.getItem('felyx.house.owner.v2')||'signed-out';}catch(e){return 'signed-out';}};
const key=()=>'felyx.googleExtra.v1:'+owner();
function binding(){try{const v=JSON.parse(st.getItem(key())||'null');return v&&v.provider==='google'&&v.structureId?v:null;}catch(e){return null;}}
function guardar(s){const id=G.identity(s);if(!id)return false;try{st.setItem(key(),JSON.stringify({provider:'google',contractVersion:s.contractVersion,...id,email:s.email||'',house:s.house||''}));}catch(e){return false;}return true;}
function apagar(){try{st.removeItem(key());}catch(e){}}
const nativo=()=>!!(root.webkit?.messageHandlers?.felyx?.postMessage||root.FelyxAndroid?.googleHome);
let picker=null;
const bridge=G.createBridge(root,{
 nativeOnly:true,getOwner:owner,getBinding:binding,
 selectHouse:list=>{picker=picker||root.VinciGoogleHouseUI?.createHousePicker?.(root);return picker?picker.select(list):Promise.resolve(null);},
 onImport:async()=>{}
});
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
function ligado(){return !!binding()&&nativo();}
let resumo='lista do Google ainda não lida';
async function listar(){
 if(!ligado()){resumo=nativo()?'Google sem vínculo salvo':'sem app nativo';return null;}
 try{
  const s=await bridge.status();
  if(!s.connected){resumo='Google desconectado: toque em Conectar Google de novo.';return null;}
  const r=await bridge.list();
  const n=(r&&r.dispositivos||[]).length;
  resumo=n?n+' aparelhos do Google':'O Google não mandou aparelhos desta casa.';
  return r;
 }catch(e){resumo='Google: '+String(e&&e.message||'não consegui listar os aparelhos.');try{root.vinciFalha?.('Google (listar)',resumo);}catch(_){}throw e;}
 finally{try{desenhar();}catch(_){}}
}
function juntar(base,g){
 const gd=(g.dispositivos||[]).filter(d=>d&&d.id&&d.nome).map(d=>({...d,id:PFX+d.id,origem:'google'}));
 const nomes=new Set(gd.map(d=>norm(d.nome)));
 const ad=(base.dispositivos||[]).filter(d=>!nomes.has(norm(d.nome)));
 const cenasA=base.cenas||[],nomesC=new Set(cenasA.map(c=>norm(c.nome)));
 const gc=(g.cenas||[]).filter(c=>c&&c.id&&c.nome&&c.executavel===true&&!c.txt&&!c.importada&&!nomesC.has(norm(c.nome))).map(c=>({id:PFX+c.id,nome:c.nome,executavel:true,origem:'google'}));
 return {...base,dispositivos:[...gd,...ad],cenas:[...cenasA,...gc]};
}
const ehGoogle=id=>String(id||'').startsWith(PFX)&&ligado();
async function comando(op,id,conta){
 const s=await bridge.status();
 if(!s.connected)return {ok:false,erro:'Conecte o Google de novo para usar este aparelho.'};
 const args={...G.identity(s)};
 if(op==='executarCena')args.id=String(id).slice(PFX.length);else args.dispositivo=String(id).slice(PFX.length);
 const r=await bridge.request(op,args);
 const ok=r&&r.ok===true&&r.confirmado===true;
 const out={ok,confirmado:ok,...conta,executor:'google'};
 if(!ok)out.erro=String(r&&(r.aviso||r.erro)||'O Google não confirmou o comando.');
 if(ok&&op!=='executarCena')out.ligado=typeof r.ligado==='boolean'?r.ligado:op==='ligar';
 return out;
}
async function esquecer(){
 const b=binding();if(!b)return;apagar();
 try{await bridge.request('desconectar',G.identity(b)||{});}catch(e){}
}
function atualizarCasa(){const r=doc.getElementById('atualizarBtn');if(r&&!r.hidden&&!r.disabled)r.click();}
let ocupado=false,aviso='';
async function conectar(){
 const r=await bridge.connect();
 if(r&&r.cancelled)return false;
 if(!guardar(bridge.getState()))throw Error('Não consegui confirmar a conta e a casa do Google.');
 return true;
}
function desenhar(){
 const box=doc.getElementById('ghome');if(!box)return;
 let btn=doc.getElementById('googleExtraBtn'),info=doc.getElementById('googleExtraInfo');
 const casa=root.VinciCasaServidor?.ativo?.()===true&&root.VinciGoogleHouseAllowed?.()===true;
 const mostrar=casa&&nativo();
 if(!btn){
  if(!mostrar)return;
  info=doc.createElement('span');info.id='googleExtraInfo';info.className='ghome-conta';
  btn=doc.createElement('button');btn.id='googleExtraBtn';btn.type='button';btn.className='pb';
  btn.onclick=async()=>{
   if(ocupado)return;ocupado=true;aviso='';btn.disabled=true;info.hidden=false;
   try{
    if(binding()){
     // 10/12/2026: sem confirm() (o app nativo não mostra). Dois toques na própria tela.
     if(btn.dataset.certo!=='1'){btn.dataset.certo='1';aviso='Toque de novo para desconectar o Google. A casa continua ligada.';root.setTimeout(()=>{btn.dataset.certo='';aviso='';},5000);return;}
     btn.dataset.certo='';aviso='';
     info.textContent='Desconectando…';await esquecer();info.textContent='';
    }else{
     info.textContent='Abrindo o Google…';
     if(await conectar()){info.textContent='Google conectado. Trazendo os aparelhos…';}else info.textContent='';
    }
    atualizarCasa();
   }catch(e){aviso=String(e&&e.message||'Não consegui concluir agora. Tente de novo.');info.textContent=aviso;try{root.vinciFalha?.('Google (Conectar Google)',aviso);}catch(_){}}
   finally{ocupado=false;btn.disabled=false;desenhar();}
  };
  box.append(info,btn);
 }
 btn.hidden=!mostrar;
 if(!mostrar){info.hidden=true;return;}
 const b=binding();
 btn.textContent=b?'Desconectar Google':'Conectar Google';
 if(!ocupado){const t=b?['Google',b.email,b.house].filter(Boolean).join(' · '):aviso;info.hidden=!t;info.textContent=t;}
}
root.VinciGoogleExtra={ligado,listar,juntar,ehGoogle,comando,esquecer,conectar,desenhar};
const iniciar=()=>{desenhar();root.setInterval(desenhar,1500);};
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})(typeof window==='object'?window:null);
