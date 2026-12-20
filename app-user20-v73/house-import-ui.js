/* Etapas "Amazon" e "Google" da casa (onboarding e Ambientes).
 * 04/12/2026 (Leandro): "Importa pela Amazon e Google e opera pelo Google. Descartando as duplicidades dos dispositivos."
 * 1) Amazon: o cliente escolhe os prints do app da Amazon (Dispositivos e cada Rotina); o aparelho lê o texto.
 * 2) Google: vincula a conta e escolhe a casa (o usuário decide; nada automático).
 * 3) Revisão: aparelhos do Google (uma vez só), duplicados descartados, o que só existe na Amazon (sem botão)
 *    e as cenas que o Google consegue rodar. Salvar grava as cenas; tudo é operado pelo Google.
 * Botão que não funciona não aparece: sem a leitura de prints no app, a etapa Amazon só orienta o vínculo (sem botão de prints).
 */
(function(root){
'use strict';
const doc=root.document;
function bridge(){return root.VinciGoogleHouseBridge||null;}
function canReadPrints(){return false;} // 09/12/2026 (Leandro): sem envio de prints
function el(tag,attrs,...kids){const e=doc.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){if(k==='text')e.textContent=v;else if(k==='style')e.style.cssText=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v);}for(const k of kids)if(k)e.append(k);return e;}
const BTN='display:block;width:100%;margin:10px 0;padding:14px;text-transform:none';
let open=null;
function friendly(e){const t=root.VinciGoogleHouseText;return t?t(e&&e.message||String(e)):'Não consegui concluir agora. Deixa eu dar uma olhadinha aqui.';}
function start(done,opts){
 opts=opts||{};
 // 04/12/2026: depois do onboarding ("Conectar sua casa" já fez Google e/ou Amazon), só abre se houver o que fazer aqui.
 const fromOnboarding=('amazonVinculada' in opts);
 if(fromOnboarding){const b0=bridge();if(!canReadPrints()&&!(b0&&b0.available()&&b0.getState().verified)){if(typeof done==='function')done();return null;}}
 if(open)return open;
 const dialog=el('dialog',{id:'vinciHouseImport','aria-labelledby':'vhiTitle',style:'color:var(--ink,#f3f3f3);background:var(--panel,#17191d);border:1px solid var(--accent,#a9acb6);border-radius:18px;padding:22px;width:min(92vw,460px);max-height:86vh;overflow:auto;box-sizing:border-box;font:inherit'});
 const title=el('h3',{id:'vhiTitle'}),body=el('div'),note=el('p',{role:'status','aria-live':'polite',style:'min-height:1.2em;opacity:.85'});
 dialog.append(title,body,note);doc.body.appendChild(dialog);
 let amazon={aparelhos:[],rotinas:[]},finished=false;
 const finish=()=>{if(finished)return;finished=true;try{dialog.close();}catch(e){}dialog.remove();open=null;if(typeof done==='function')done();};
 dialog.addEventListener('cancel',ev=>{ev.preventDefault();finish();});
 function screen(t,...kids){title.textContent=t;body.replaceChildren(...kids.filter(Boolean));note.textContent='';}
 function stepAmazon(jaVinculada){
  // 04/12 20h31 (Leandro): o cliente faz o login com a Amazon E com o Google. A Amazon não tem API para o app ler a casa:
  // o vínculo é feito no app da Amazon (skill Smart Life, app "Vinci"); a importação vem dos prints (só onde o app lê prints).
  const prints=canReadPrints();
  const read=prints?el('button',{type:'button',class:'pb',style:BTN,text:'Escolher prints da Amazon',onclick:async()=>{
   read.disabled=true;note.textContent='Lendo os prints no seu aparelho…';
   try{const r=await bridge().request('lerPrints',{});const telas=(r&&r.telas)||[];const got=root.VinciHouseImport.parseScreens(telas);
    amazon={aparelhos:[...amazon.aparelhos,...got.aparelhos],rotinas:[...amazon.rotinas,...got.rotinas]};
    note.textContent=telas.length?`Li ${telas.length} print(s): ${amazon.aparelhos.length} aparelho(s) e ${amazon.rotinas.length} rotina(s).`:'Nenhum print escolhido.';
    next.textContent=amazon.aparelhos.length||amazon.rotinas.length?'Continuar':'Pular esta etapa';
   }catch(e){note.textContent=friendly(e);}finally{read.disabled=false;}
  }}):null;
  const next=el('button',{type:'button',class:'pb',style:BTN,text:prints?'Pular esta etapa':'Já vinculei, continuar',onclick:()=>stepGoogle()});
  const passos=el('ol',{style:'padding-left:20px;line-height:1.5'},
   el('li',{text:'No app da Amazon: Mais › Skills e jogos › busque "Smart Life" › Ativar para usar.'}),
   el('li',{text:'Na página que abrir: país Brasil e, no campo logo abaixo, o app "Vinci".'}),
   el('li',{text:'Entre com o e-mail ou celular e a senha da sua conta Vinci. Aguarde a Amazon encontrar os aparelhos.'}));
  if(jaVinculada&&prints){screen('Importar da Amazon',el('p',{text:'Tire prints da lista de Dispositivos e de cada Rotina no app da Amazon e escolha os prints aqui. Eles são lidos no seu aparelho.'}),read,next);return;}
  screen('Vincular Amazon',
   el('p',{text:'Primeiro ligue sua conta Vinci à Amazon. Você faz o login no app da Amazon; o Felyx não vê suas senhas.'}),passos,
   el('p',{style:'opacity:.75',text:'Se o app Smart Life estiver instalado no celular, a Amazon abre ele em vez da página de login. Nesse caso, desinstale o Smart Life antes de vincular.'}),
   prints?el('p',{text:'Depois tire prints da lista de Dispositivos e de cada Rotina no app da Amazon e escolha os prints aqui. Eles são lidos no seu aparelho.'}):null,
   read,next);
 }
 function stepGoogle(){
  const b=bridge(),st=b?b.getState():{};
  if(st.verified||st.connected){return stepReview();}
  const link=el('button',{type:'button',class:'pb',style:BTN,text:'Vincular casa',onclick:async()=>{
   link.disabled=true;note.textContent='Conectando…';
   try{const r=await root.VinciGoogleHouseConnect();if(r&&r.cancelled){note.textContent='Vínculo cancelado.';return;}stepReview();}
   catch(e){note.textContent=friendly(e);}finally{link.disabled=false;}
  }});
  if(!root.VinciGoogleHouseConnect||!b||!b.available()){screen('Vincular casa',el('p',{text:(root.webkit?.messageHandlers?.felyx||root.FelyxAndroid)?'Atualize o aplicativo para vincular sua casa.':'A casa se conecta pelo app instalado no celular. Abra o app para vincular sua casa.'}),el('button',{type:'button',class:'pb',style:BTN,text:'Fechar',onclick:finish}));return;}
  screen('Vincular casa',el('p',{text:'Escolha a sua conta e a casa. É assim que o app liga e desliga seus aparelhos.'}),link,
   el('button',{type:'button',class:'pb',style:BTN,text:'Agora não',onclick:finish}));
 }
 async function stepReview(){
  const b=bridge();screen('Sua casa',el('p',{text:'Carregando a sua casa…'}));
  let inv;try{inv=b.getInventory()||await b.list();}catch(e){note.textContent=friendly(e);return;}
  const google=(inv.dispositivos||[]);const m=root.VinciHouseImport.merge(amazon,google);
  const kids=[el('p',{text:`${m.operaveis.length} aparelho(s) prontos para usar.`})];
  if(m.duplicados.length)kids.push(el('p',{style:'opacity:.8',text:`${m.duplicados.length} aparelho(s) da Amazon já estão na casa e não serão repetidos.`}));
  if(m.soAmazon.length){kids.push(el('p',{text:'Só na Amazon (a casa não controla, por isso não entram no app):'}));kids.push(el('ul',{},...m.soAmazon.map(a=>el('li',{text:a.nome}))));}
  if(m.comodos.length&&m.comodos.some(r=>r.nome!=='Sem cômodo')){
   kids.push(el('p',{text:'Cômodos sugeridos:'}));
   kids.push(el('ul',{},...m.comodos.map(r=>el('li',{},el('b',{text:r.nome}),el('small',{style:'opacity:.75',text:` — ${r.aparelhos.join(', ')}`+(r.origem==='amazon'?' (cômodo da Amazon)':'')})))));
  }
  const checks=[];
  if(m.cenas.length){
   // Na Amazon, parte do que parece cena é automação (horário, sensor). A regra vem do Leandro; até lá o cliente confirma.
   kids.push(el('p',{text:'Rotinas da Amazon que a casa consegue rodar. Marque só as que são cenas (algumas são automações):'}));
   for(const c of m.cenas){const box=el('input',{type:'checkbox'});box.checked=false;checks.push([box,c]);
    const desc=c.acoes.map(a=>(a.ligar?'liga ':'desliga ')+a.nome).join(', ')+(c.faltam.length?` (sem: ${c.faltam.join(', ')})`:'');
    kids.push(el('label',{style:'display:flex;gap:10px;align-items:flex-start;margin:8px 0'},box,el('span',{},el('b',{text:c.nome}),el('br'),el('small',{text:desc}))));}
  }
  if(m.cenasIncompletas.length)kids.push(el('p',{style:'opacity:.75',text:`${m.cenasIncompletas.length} rotina(s) da Amazon não usam nenhum aparelho da casa e ficaram de fora.`}));
  const existing=root.VinciGoogleHouse.importedScenes(b.getState());
  const save=el('button',{type:'button',class:'pb',style:BTN,text:m.cenas.length?'Salvar cenas':'Concluir',onclick:async()=>{
   save.disabled=true;
   try{
    if(m.cenas.length){
     const chosen=checks.filter(([box])=>box.checked).map(([,c])=>c);
     const byName=new Map(existing.map(c=>[c.nome.toLowerCase(),c]));for(const c of chosen)byName.set(c.nome.toLowerCase(),c);
     if(!root.VinciGoogleHouse.saveImportedScenes(b.getState(),[...byName.values()]))throw Error('Não consegui guardar as cenas neste aparelho.');
     await b.refresh();
    }
    finish();
   }catch(e){note.textContent=friendly(e);save.disabled=false;}
  }});
  kids.push(save);screen('Sua casa',...kids);
 }
 dialog.showModal?dialog.showModal():dialog.setAttribute('open','');
 stepGoogle();  // 05/12/2026 (Leandro): sem etapa Amazon — a casa vai direto pelo vínculo que já rodava liso.
 open={close:finish};return open;
}
root.VinciHouseImportUI={start,canReadPrints};
})(typeof window==='object'?window:globalThis);
