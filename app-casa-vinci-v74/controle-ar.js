/* 05/12/2026 (Leandro): controle do ar-condicionado aprovado (layout "Ar da Suíte" do Google: mostrador redondo
   com a temperatura e −/+, ligar/desligar). Abre ao tocar no card de qualquer ar da casa vinculada.
   Limites provados na bancada (04/12): o Google aceita ligar/desligar e subir/descer a temperatura (passo relativo);
   recusa temperatura absoluta e modo; ventilação não é exposta. Função que não funciona não tem botão.
   A temperatura lida do Google é errada: o mostrador usa a última enviada, guardada na conta (mesma em todo aparelho). */
(function(w,d){
'use strict';
const MIN=16,MAX=30;
const chave=id=>'felyx.ar.'+String(id).replace(/[^A-Za-z0-9._ \-]/g,'_').slice(0,100);
function ler(id){try{const j=JSON.parse(localStorage.getItem(chave(id))||'null');return j&&typeof j.t==='number'?j:null;}catch(e){return null;}}
function gravar(id,t){try{localStorage.setItem(chave(id),JSON.stringify({t,em:Date.now()}));}catch(e){}}
const css=`
#arCtl{position:fixed;inset:0;z-index:9000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)}
#arCtl[hidden],#arCtl [hidden]{display:none!important}
#arCtl .arBox{width:min(440px,100%);background:#121418;border:1px solid rgba(var(--accent-rgb,240,200,60),.3);border-bottom:0;border-radius:28px 28px 0 0;
 padding:22px 20px calc(env(safe-area-inset-bottom) + 22px);color:var(--ink,#eee);font-family:inherit;box-shadow:0 -18px 50px rgba(0,0,0,.7);animation:arSobe .24s cubic-bezier(.2,.8,.2,1)}
@keyframes arSobe{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
#arCtl .arTopo{display:flex;align-items:center;justify-content:space-between;gap:12px}
#arCtl .arNome{font-size:19px;font-weight:700;margin:0}
#arCtl .arSala{font-size:13px;opacity:.6;margin-top:2px}
#arCtl .arX{background:none;border:0;color:inherit;font-size:26px;line-height:1;padding:4px 8px;opacity:.7}
#arCtl .arDial{position:relative;width:240px;height:240px;margin:20px auto 8px}
#arCtl .arDial svg{position:absolute;inset:0}
#arCtl .arCentro{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
#arCtl .arModo{font-size:13px;opacity:.7;letter-spacing:.04em}
#arCtl .arTemp{font-size:64px;font-weight:300;line-height:1.05}
#arCtl .arTemp small{font-size:26px;vertical-align:top}
#arCtl .arDica{font-size:12px;opacity:.55;min-height:16px;margin-top:4px;padding:0 24px}
#arCtl .arPassos{display:flex;justify-content:center;gap:56px;margin:6px 0 14px}
#arCtl .arPassos button,#arCtl .arLiga{width:64px;height:64px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:#1c1f24;color:inherit;font-size:30px;line-height:1}
#arCtl .arPassos button:disabled{opacity:.35}
#arCtl .arBaixo{display:flex;align-items:center;justify-content:center;gap:14px}
#arCtl .arLiga{width:auto;height:52px;border-radius:26px;padding:0 26px;font-size:16px;font-weight:600}
#arCtl .arLiga[data-on="1"]{border-color:rgba(var(--accent-rgb,240,200,60),.8);color:var(--accent,#f0c83c);box-shadow:inset 0 0 14px rgba(var(--accent-rgb,240,200,60),.15)}
#arCtl .arAcerto{display:flex;flex-direction:column;align-items:center;gap:10px;margin:8px 0 4px}
#arCtl .arAcerto[hidden]{display:none}
#arCtl .arAcerto p{margin:0;font-size:14px;opacity:.8;text-align:center}
#arCtl .arAcerto .arLinha{display:flex;align-items:center;gap:18px;font-size:30px}
#arCtl .arAcerto button{background:#1c1f24;border:1px solid rgba(255,255,255,.16);color:inherit;border-radius:14px;min-width:48px;height:44px;font-size:22px}
#arCtl .arAcerto .arOk{font-size:15px;padding:0 22px;border-color:rgba(var(--accent-rgb,240,200,60),.7)}
#arCtl .arLinkAcerto{background:none;border:0;color:inherit;opacity:.5;font-size:12px;text-decoration:underline;margin-top:10px}
`;
let el=null,atual=null,fila=Promise.resolve(),acertando=24;
function montar(){
 if(el)return el;
 const s=d.createElement('style');s.textContent=css;d.head.appendChild(s);
 el=d.createElement('div');el.id='arCtl';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 el.innerHTML=`<div class="arBox">
  <div class="arTopo"><div><p class="arNome" id="arNome"></p><div class="arSala" id="arSala"></div></div><button class="arX" type="button" aria-label="Sair do controle de ar">Sair</button></div>
  <div class="arDial"><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="104" fill="none" stroke="#262a30" stroke-width="12" stroke-linecap="round" stroke-dasharray="490 654" transform="rotate(135 120 120)"/>
   <circle id="arArco" cx="120" cy="120" r="104" fill="none" stroke="var(--accent,#f0c83c)" stroke-width="12" stroke-linecap="round" stroke-dasharray="0 654" transform="rotate(135 120 120)"/></svg>
   <div class="arCentro"><div class="arModo" id="arModo"></div><div class="arTemp" id="arTemp"></div><div class="arDica" id="arDica"></div></div></div>
  <div class="arPassos" id="arPassos"><button type="button" data-p="-1" aria-label="Diminuir temperatura">−</button><button type="button" data-p="1" aria-label="Aumentar temperatura">+</button></div>
  <div class="arAcerto" id="arAcerto" hidden><p>Qual temperatura está no visor do ar agora?<br><small>Só acerta o mostrador; não envia nada ao ar.</small></p>
   <div class="arLinha"><button type="button" data-a="-1">−</button><span id="arAcertoV"></span><button type="button" data-a="1">+</button></div><button type="button" class="arOk" id="arAcertoOk">Confirmar</button></div>
  <div class="arBaixo"><button type="button" class="arLiga" id="arLiga"></button></div>
  <div style="text-align:center"><button type="button" class="arLinkAcerto" id="arLinkAcerto">acertar o mostrador</button></div>
 </div>`;
 d.body.appendChild(el);
 el.addEventListener('click',e=>{if(e.target===el||e.target.closest('.arX'))fechar();});
 el.querySelector('#arPassos').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b)passo(Number(b.dataset.p));});
 el.querySelector('#arLiga').addEventListener('click',ligaDesliga);
 el.querySelector('#arLinkAcerto').addEventListener('click',()=>abrirAcerto());
 el.querySelector('#arAcerto').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b){acertando=Math.min(MAX,Math.max(MIN,acertando+Number(b.dataset.a)));desenhar();}});
 el.querySelector('#arAcertoOk').addEventListener('click',()=>{gravar(atual.id,acertando);el.querySelector('#arAcerto').hidden=true;desenhar();});
 d.addEventListener('keydown',e=>{if(e.key==='Escape'&&el&&!el.hidden)fechar();});
 return el;
}
const bridge=()=>w.VinciGoogleHouseBridge;
const pode=op=>{try{return (bridge()?.getState?.().operations||[]).includes(op);}catch(e){return false;}};
function abrirAcerto(){const v=ler(atual.id);acertando=v?v.t:24;el.querySelector('#arAcerto').hidden=false;desenhar();}
function dica(t){const e=el.querySelector('#arDica');e.textContent=t||'';e.dataset.msg=t?'1':'';}
function desenhar(){
 if(!atual)return;
 const v=ler(atual.id),passos=pode('ar'),acerto=!el.querySelector('#arAcerto').hidden;
 el.querySelector('#arNome').textContent=atual.nome;
 el.querySelector('#arSala').textContent=atual.sala||'';
 el.querySelector('#arModo').textContent=(!passos&&!(ler(atual.id)))?'':atual.ligado===true?'Ligado':atual.ligado===false?'Desligado':'';
 const t=acerto?acertando:(v?v.t:null);
 el.querySelector('#arTemp').innerHTML=t==null?(passos?'--':'<span style="font-size:34px">'+(atual.ligado===true?'ON':atual.ligado===false?'OFF':'')+'</span>'):t+'<small>°C</small>';
 el.querySelector('#arArco').style.opacity=t==null?'0':'1';el.querySelector('#arArco').setAttribute('stroke-dasharray',(t==null?0:Math.round(490*(t-MIN)/(MAX-MIN)))+' 654');
 el.querySelector('#arAcertoV').textContent=acertando+'°';
 // −/+ só existem se o aplicativo sabe mandar o passo ao Google; e só depois de o mostrador saber de onde parte.
 el.querySelector('#arPassos').hidden=!passos||acerto;
 el.querySelectorAll('#arPassos button').forEach(b=>{b.disabled=atual.ocupado||t==null||(Number(b.dataset.p)<0?t<=MIN:t>=MAX);});
 el.querySelector('#arLinkAcerto').hidden=!passos||acerto;
 const liga=el.querySelector('#arLiga');liga.hidden=!(pode('ligar')&&pode('desligar'))||acerto;
 liga.dataset.on=atual.ligado===true?'1':'0';liga.textContent=atual.ligado===true?'Desligar':'Ligar';liga.disabled=!!atual.ocupado;
 if(passos&&!acerto&&t==null)abrirAcerto();
 if(!passos&&!atual.ocupado&&!el.querySelector('#arDica').dataset.msg)dica('Subir e descer a temperatura chega com a atualização do aplicativo.');
}
function enviar(op,args){
 // 05/12: a ponte nativa exige a identidade da casa (conta + casa Google) em todo comando.
 const job=fila.then(()=>{const quem=w.VinciGoogleHouse?.identity?.(bridge().getState());if(!quem)throw Error('Casa Google não vinculada. Toque em Atualizar.');return bridge().request(op,{...quem,...args});});fila=job.catch(()=>{});return job;
}
async function passo(delta){
 const v=ler(atual.id);if(!v||atual.ocupado)return;
 const novo=Math.min(MAX,Math.max(MIN,v.t+delta));if(novo===v.t)return;
 const alvo=atual;alvo.ocupado=true;gravar(alvo.id,novo);dica('Enviando ao Google…');desenhar();
 try{
  // 05/12 (Leandro): provado no Ar da Suíte (Way210) que o passo de 1 °C chega ao ar (bipe). O Google recusa a
  // temperatura exata nesse tipo de ar e a leitura dele não é confiável: o mostrador segue o último valor enviado.
  const r=await enviar('ar',{dispositivo:alvo.id,acao:'passo',graus:delta});
  if(r&&r.ok===true){dica('Enviado ao ar: '+(delta>0?'+':'−')+Math.abs(delta)+' °C');}
  else{gravar(alvo.id,v.t);dica('O ar não recebeu o comando. Tente de novo.');}
 }catch(e){gravar(alvo.id,v.t);dica(/vinculad/i.test(String(e&&e.message))?String(e.message):'O ar não recebeu o comando. Tente de novo.');}
 finally{alvo.ocupado=false;if(atual===alvo)desenhar();}
}
async function ligaDesliga(){
 if(atual.ocupado)return;
 const alvo=atual,quer=alvo.ligado!==true;alvo.ocupado=true;dica(quer?'Ligando…':'Desligando…');desenhar();
 try{
  const r=await enviar(quer?'ligar':'desligar',{dispositivo:alvo.id});
  if(r&&typeof r.ligado==='boolean')alvo.ligado=r.ligado;
  dica(r&&r.ok===true?(quer?'Ligado pelo Google.':'Desligado pelo Google.'):(r&&r.confirmado===false?'Comando enviado; o Google ainda não confirmou.':'O Google não aceitou o comando.'));
  try{alvo.aoMudar&&alvo.aoMudar(alvo.ligado);}catch(e){}
 }catch(e){dica(String(e&&e.message||e));}
 finally{alvo.ocupado=false;if(atual===alvo)desenhar();}
}
function abrir({id,nome,sala,ligado,aoMudar}){
 montar();atual={id:String(id),nome:String(nome||'Ar-condicionado'),sala,ligado:typeof ligado==='boolean'?ligado:null,aoMudar,ocupado:false};
 el.querySelector('#arAcerto').hidden=true;dica('');el.hidden=false;desenhar();
}
function fechar(){if(el)el.hidden=true;atual=null;}
w.VinciControleAr={abrir,fechar,chave};
})(window,document);
