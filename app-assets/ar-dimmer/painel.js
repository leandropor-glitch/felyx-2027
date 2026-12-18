(function(w){
'use strict';
const A=w.VinciAjuste;
const fmt=x=>Number.isFinite(x)?String(x).replace('.',','):'—';
const obter=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
function gravar(k,v){
 try{localStorage.setItem(k,JSON.stringify(v));return JSON.stringify(obter(k))===JSON.stringify(v)}catch{return false}
}
let proximaLeituraWidget=0;
function widget(produto,campos){
 const m={tipo:'widgetDimmer',produto,...campos};
 try{w.webkit?.messageHandlers?.felyx?.postMessage(m);w.FelyxAndroid?.evento(JSON.stringify(m))}catch{}
}
A.limparWidget=produto=>widget(produto,{limpar:true});
A.aparelho=id=>{
 const lista=w.VinciGoogleHouseBridge?.getInventory?.()?.dispositivos?.filter(d=>String(d.id)===String(id));
 return lista?.length===1?lista[0]:null;
};
const criar=(tag,classe,txt)=>{
 const el=document.createElement(tag);el.className=classe;
 if(txt!=null)el.textContent=txt;
 return el;
};
function botao(txt,classe,acao){
 const el=criar('button',classe,txt);el.type='button';el.onclick=acao;return el;
}
// Apenas o catálogo local de cenas já autorizadas alimenta a lista. O texto nunca executa um comando.
function vinculosDoPainel(ch,api){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const sala=s=>{const n=norm(s);return n==='sala de estar'?'sala':['sem ambiente','sem comodo','favoritos','todos','cenas'].includes(n)?'':n};
 const contem=(n,t)=>!!t&&(' '+n+' ').includes(' '+t+' ');
 const atual=sala(ch.comodo||api.sala),ar=api.tipo==='ar';
 function lista(k,v){
  if(!atual||!ch.vigente())return [];
  const inv=w.VinciGoogleHouseBridge?.getInventory?.();
  const equipamentos=inv?.dispositivos||[],cenas=inv?.cenas||[];
  const aparelho=equipamentos.filter(x=>x.id===api.id);
  if(aparelho.length!==1)return [];
  const outraSala=x=>[x.comodo,x.ambiente,x.s].some(t=>sala(t)&&sala(t)!==atual);
  if(outraSala(aparelho[0]))return [];
  const nomes=new Set(['sala de estar','sala de jantar','sala','quarto','suite','cozinha','banho','banheiro','varanda','jantar','hall','corredor','lavabo','garagem','cinema','escritorio','jardim',atual]);
  for(const i of [...equipamentos,...cenas])for(const campo of [i.comodo,i.ambiente])if(sala(campo))nomes.add(norm(campo));
  const lugares=[...nomes].sort((a,b)=>b.length-a.length);
  const pares=equipamentos.filter(x=>!outraSala(x)&&sala(x.comodo||x.ambiente)===atual&&
    (A.tipo(x)===api.tipo||!ar&&/^(light|luz|bulb|lightbulb)$/.test(norm(x.tipo))));
  const entradas=ch.cenas(),res=[],repeticoes=new Map(),mapa=new Map();
  for(const t of entradas)repeticoes.set(t.googleSceneId,(repeticoes.get(t.googleSceneId)||0)+1);
  for(const c of cenas)mapa.set(c.id,mapa.has(c.id)?null:c);
  for(const t of entradas){
   const id=t.googleSceneId;
   const original=mapa.get(id);
   if(!id||repeticoes.get(id)!==1||!original||outraSala(original)||outraSala(t))continue;
   const local=sala(original.comodo)||sala(original.ambiente)||sala(t.s);
   const n=norm(t.n),real=norm(original.nome||t.n);
   // Uma cena sem ambiente só entra na lista manual se o próprio nome indicar o cômodo sem ambiguidade.
   const rotulos=new Set();
   let texto=' '+real+' ';
   for(const loc of lugares)if(contem(texto,loc)){
    rotulos.add(sala(loc));texto=texto.replaceAll(' '+loc+' ',' ');
   }
   if(rotulos.size>1||rotulos.size===1&&!rotulos.has(atual)||!local&&!rotulos.has(atual))continue;
   if(!local&&/\b(sala|quarto|suite|escritorio|varanda)\s+(?:\d+|master|social|do|da)\b/.test(real))continue;
   if(pares.some(x=>x.id!==api.id&&contem(real,norm(x.nome))))continue;
   const preciso=pares.length<=1||contem(real,norm(aparelho[0].nome));
   const clima=/\b(ar|ac|split|clima|termostato|condicionado)\b/.test(real);
   const luz=/\b(luz|luzes|fita|dimmer|led|brilho|iluminacao|luminaria|lampada|spot|lustre|sanca|abajur)\b/.test(real);
   if((ar?luz:clima)||/\b(cortinas?|persianas?|janela|blackout|tv|som|receiver|porta|portao|fechadura|camera)\b/.test(real))continue;
   const on=/\b(on|ligar|liga|acender|acende)\b/.test(real),off=/\b(off|desligar|desliga|apagar|apaga)\b/.test(real);
   const nums=/^(cena|botao|atalho) [0-9]+$/.test(real)?[]:[...String(original.nome||t.n).matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>Number(m[0].replace(',','.')));
   const graus=ar&&nums.some(x=>x>=ch.cap.min&&x<=ch.cap.max);
   const nivel=!ar&&(/%/.test(original.nome||t.n)||/\b(alta|baixa|media|brilho)\b/.test(real));
   const velocidade=ar&&/\b(ventilacao|vel|velocidade|fan|forte|fraca|fraco|alta|baixa|media|medio)\b/.test(real);
   const modo=ar&&/\b(cool|dry|heat|resfriar|desumidificar|aquecer|ventilar)\b/.test(real);
   const rotulo=norm(A.rotulo(v,k==='ventilacao'));
   let bate=false;
   if(k==='energia'){
    if((v?off:on)||graus||nivel||modo||velocidade)continue;
    bate=v?on:off;
   }else if(k==='temperatura'||k==='brilho'){
    if(on||off||velocidade||modo)continue;
    if(nums.length&&!nums.includes(v))continue;
    bate=nums.length===1&&nums[0]===v;
   }else{
    if(on||off||graus||k==='ventilacao'&&modo||k==='modo'&&velocidade)continue;
    bate=contem(real,rotulo)||contem(real,norm(v));
    if(k==='ventilacao'){
     const nomesVelocidade={low:['fraco','fraca','baixa'],medium:['medio','media'],high:['forte','alta']};
     bate= bate||!!nomesVelocidade[norm(v)]?.some(x=>contem(real,x));
    }
    if(!bate&&(velocidade||modo))continue;
   }
   res.push({id,nome:t.n,sugerida:!!local&&preciso&&real===n&&(ar?clima:luz)&&bate});
  }
  return res;
 }
 const contemId=(k,v,id)=>lista(k,v).some(i=>i.id===id);
 return {...ch,opcoes:lista,
  disponivel(k,v){
   if(!ch.disponivel(k,v))return false;
   const id=ch.vinculoCena(k,v);
   return !id||contemId(k,v,id);
  },
  associar(k,v,id){
   return (!id||contemId(k,v,id))&&ch.associar(k,v,id);
  }};
}

function montar({api,dialog,deck,edit,shortcuts,valid,close,logo}){
 const {tipo,id,produto}=api,ar=tipo==='ar',tv=api.tv===true;
 const vinculo_id=w.VinciGoogleHouseBridge.getState().structureId;
 let chave;
 const vigente=()=>valid()&&A.tipo(A.aparelho(id))===tipo;
 dialog.dataset.ajuste=tipo;
 const corpo=criar('div','aj-corpo'),mensagem=criar('div','aj-aviso','Consultando o aparelho…');
 mensagem.setAttribute('role','status');
 deck.replaceChildren(corpo,mensagem);
 const tabs=criar('div','aj-tabs'),config=criar('div','aj-formatos');
 let controle,canalAtual,inativo=false,render=()=>{},versao=0,abaCenas=false;
 const atual=()=>!inativo&&vigente();
 const acesso=()=>!!canalAtual&&atual()&&canalAtual.vigente();
 const permitir=v=>{edit.disabled=!v;tabCenas.disabled=!v;tabs.hidden=!v};
 if(!ar)logo.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>';
 const vincular=criar('div','aj-vincular');vincular.hidden=true;
 const tabControle=botao(ar?'Clima':'Brilho','',()=>aba(false)),tabCenas=botao('Cenas','',()=>aba(true));
 tabs.append(tabControle,tabCenas);permitir(false);
 function aba(cenas){
  if(cenas&&!acesso())return;
  abaCenas=cenas;shortcuts.hidden=!cenas;deck.hidden=cenas;
  tabControle.setAttribute('aria-pressed',String(!cenas));tabCenas.setAttribute('aria-pressed',String(cenas));
  vincular.hidden=cenas||edit.getAttribute('aria-pressed')!=='true';
  config.hidden=cenas||edit.getAttribute('aria-pressed')!=='true'||ar;
 }
 if(!tv){shortcuts.after(tabs);deck.prepend(config,vincular)}
 else {edit.remove();shortcuts.remove()}
 aba(false);
 let barra=false;
 const formatos=[false,true].map(v=>botao(v?'Barra':'Meia-lua','',()=>{
  if(!atual())return close();
  barra=v;render();
  if(!gravar(chave+'barra',v))mensagem.textContent='Formato disponível só nesta tela.';
 }));
 config.append(criar('span','','Formato'),...formatos);
 const editar=()=>{
  const editando=edit.getAttribute('aria-pressed')==='true';
  if(ar&&editando)aba(false);
  else if(!ar&&editando)aba(false);
  else aba(abaCenas);
  if(controle)render();
 };
 function acompanhar(){
  if(!atual()||canalAtual&&!canalAtual.vigente()){
   if(!document.hidden)A.limparWidget(produto);close();
  }
 }
 const monitor=setInterval(acompanhar,300);
 document.addEventListener('vinci-google-house-change',acompanhar);
 function apagar(){
  inativo=true;++versao;controle?.fechar();clearInterval(monitor);
  document.removeEventListener('vinci-google-house-change',acompanhar);
 }
 function erro(txt){
  corpo.replaceChildren();mensagem.textContent=txt;
  if(!tv)corpo.append(botao('Atualizar leitura','aj-atualizar',iniciar));
 }
 async function iniciar(){
  const v=++versao;permitir(false);canalAtual=null;
  controle?.fechar();corpo.replaceChildren();mensagem.textContent='Consultando o aparelho…';
  let timer;
  try{
   let ch=await Promise.race([A.canal(api,atual),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),8000)})]);
   if(!atual()||v!==versao)return;
   if(!ch||ch.bloqueio||ch.cap?.tipo!==tipo){
    A.limparWidget(produto);
    return erro(ch?.bloqueio||'Controle indisponível para este vínculo.');
   }
   ch=vinculosDoPainel(ch,api);
   canalAtual=ch;chave=ch.escopo+'.';barra=!tv&&!ar&&obter(chave+'barra')===true;permitir(true);if(api.editarFormato&&!tv)edit.click();
   const c=ch.cap;
   const comodo=ch.comodo||(api.sala!=='Sem ambiente'?api.sala:'');
   const alvo={vinculo_id:ch.vinculo_id||vinculo_id,aparelho_id:ch.aparelho_id||id,executor:ch.executor,controle:tipo};
   const escolha=api.escolhaWidget;
   if(escolha&&(!ch.disponivel('energia',escolha.energia==='ON')||Object.keys(alvo).some(k=>alvo[k]!==escolha[k])))return close();
   // A ponte limita leituras a uma por segundo. Na retomada, esperar sem reenviar comandos.
   if(escolha&&ch.executor==='amazon'&&proximaLeituraWidget>performance.now()){
    await new Promise(resolve=>setTimeout(resolve,proximaLeituraWidget-performance.now()));
    if(!acesso()||v!==versao)return;
   }
   if(comodo&&ch.executor!=='google')widget(produto,{...alvo,autorizar:true});
   let mem=obter(chave+'ultimo'),ultimaLeitura;
   const memoria={ler:()=>mem,salvar:v=>{mem=v;gravar(chave+'ultimo',v)}};
   controle=A.criar({cap:c,canal:ch,vigente:atual,memoria,mudar:e=>{
    if(e.lido&&ultimaLeitura!==e.lido.em){
     if(ch.executor==='amazon')proximaLeituraWidget=performance.now()+1050;
     ultimaLeitura=e.lido.em;api.aoMudar?.(e.lido.ligado,e.lido);
     if(comodo&&ch.executor!=='google'&&typeof e.lido.ligado==='boolean'&&(ar||Number.isFinite(e.valor))){
      const cena_on=ch.disponivel('energia',true),cena_off=ch.disponivel('energia',false);
      const dados=ar?{temperatura_alvo:e.valor??null,modo:e.lido.modo?A.rotulo(e.lido.modo):'',min:c.min,max:c.max}:{brilho:e.valor};
      widget(produto,{...alvo,comodo,...dados,ligado:e.lido.ligado,lido_em:e.lido.em,cena_on,cena_off,energia:cena_on&&cena_off,confirmado:true});
     }
    }
    render();
   }});
   construir(c,comodo);
   const ok=await Promise.race([ch.inicial?controle.receber(ch.inicial):controle.ler(),new Promise(resolve=>{
    clearTimeout(timer);timer=setTimeout(()=>resolve(false),8000);
   })]);
   if(atual()&&v===versao&&!ok){
    A.limparWidget(produto);
    if(!ch.vigente())return close();
    controle.fechar();erro('Sem leitura confirmada do aparelho.');
   }
   if(ok&&atual()&&v===versao&&escolha){
    // A abertura do app nunca aciona a casa. O botão exige um toque no painel revalidado.
    const botao=corpo.querySelector(escolha.energia==='ON'?'.aj-on':'.aj-off');
    if(!botao.disabled){
     mensagem.textContent='Confirme '+escolha.energia+' no botão acima.';
     botao.focus();
    }else if(!controle.estado().bloqueado){
     mensagem.textContent=ar?'O ar já está nesse estado.':escolha.energia==='ON'?'A luz já está ligada.':'A luz já está desligada.';
    }
   }
  }catch(e){if(e.recusado)return close();if(atual()&&v===versao)erro('O aparelho não respondeu.')}
  finally{clearTimeout(timer)}
 }
 function construir(c,comodo){
  const unidade=ar?'°C':'%',op=ar?'temperatura':'brilho';
  const cab=criar('div','aj-cab');
  cab.append(criar('span','aj-sala',comodo||(ar?'Ar-condicionado':'Iluminação')));
  const on=botao('ON','aj-on',()=>controle.enviar('energia',true)),off=botao('OFF','aj-off',()=>controle.enviar('energia',false));
  cab.append(on,off);
  const reg=criar('div','aj-reg'),disco=criar('div','aj-disco'),centro=criar('div','aj-centro');
  const menos=botao('−','aj-passo',()=>controle.passo(-1)),mais=botao('+','aj-passo',()=>controle.passo(1));
  menos.setAttribute('aria-label','Diminuir '+(ar?'temperatura':'brilho'));
  mais.setAttribute('aria-label','Aumentar '+(ar?'temperatura':'brilho'));
  const faixa=criar('div','aj-faixa'),zero=criar('span','aj-min',fmt(c.min)+unidade),max=criar('span','aj-max',fmt(c.max)+unidade);
  faixa.innerHTML='<svg viewBox="0 0 280 280" aria-hidden="true"><circle class="aj-trilha" cx="140" cy="140" r="117" transform="rotate(135 140 140)" pathLength="360" stroke-dasharray="270 360"/><circle class="aj-valor" cx="140" cy="140" r="117" transform="rotate(135 140 140)" pathLength="360" stroke-dasharray="0 360"/><g class="aj-ticks"></g><circle class="aj-ponto" cx="140" cy="23" r="6"/></svg>';
  const ticks=faixa.querySelector('g');
  for(let i=0;i<=40;i++){
   const t=document.createElementNS('http://www.w3.org/2000/svg','path');
   t.setAttribute('d','M140 38v'+(i%5===0?8:4));t.setAttribute('transform','rotate('+(-135+i*6.75)+' 140 140)');ticks.append(t);
  }
  const indicador=faixa.querySelector('.aj-valor'),ponto=faixa.querySelector('.aj-ponto');
  const numero=criar('span','aj-num'),valor=criar('div','aj-leitura');
  valor.append(numero,criar('small','',unidade));
  const modo=criar('span','aj-modo');
  if(ar)centro.append(modo,valor);
  else centro.append(valor);
  disco.append(faixa,centro,zero,max);reg.append(menos,disco,mais);
  const linha=criar('div','aj-linha');linha.append(criar('div','aj-fill'),criar('div','aj-cursor'));
  const extras=criar('div','aj-detalhes');
  const atualizar=botao('Atualizar leitura','aj-atualizar',iniciar);atualizar.hidden=true;
  corpo.replaceChildren(cab,reg,linha,extras,atualizar);
  let assinatura;const chips=[];
  const ch=canalAtual;
  const tem=(op,v)=>ch.disponivel(op,v);
  function editor(){
   if(tv)return;
   const itens=[['energia',true,'ON'],['energia',false,'OFF']];
   if((c.max-c.min)/c.passo<=200)for(let n=ar?c.min:1;n<=c.max;n+=c.passo)itens.push([op,n,fmt(n)+unidade]);
   if(ar){
    for(const m of c.modos)if(String(m).toLowerCase()!=='off')itens.push(['modo',m,'Modo · '+A.rotulo(m)]);
    for(const v of c.velocidades)itens.push(['ventilacao',v,'Ventilação · '+A.rotulo(v,true)]);
   }
   const ajuste=criar('select',''),cena=criar('select',''),ajuda=criar('small','aj-aviso');
   ajuda.style.flexBasis='100%';ajuda.setAttribute('role','status');
   ajuste.setAttribute('aria-label','Ajuste');cena.setAttribute('aria-label','Cena do ajuste');
   itens.forEach((item,i)=>ajuste.add(new Option(item[2],String(i))));
   function opcoes(){
    const [k,v]=itens[ajuste.selectedIndex];
    const direta=ch.direto?.(k,v);
    cena.replaceChildren(new Option(direta?'Voz · '+comodo:'Sem cena',''));
    const sugeridas=criar('optgroup',''),outras=criar('optgroup','');
    sugeridas.label='Sugestões · '+(comodo||'');outras.label='Escolher manualmente';
    for(const item of ch.opcoes(k,v)){
     (item.sugerida?sugeridas:outras).append(new Option(item.nome,item.id));
    }
    for(const grupo of [sugeridas,outras])if(grupo.children.length)cena.append(grupo);
    const selecionada=ch.vinculoCena(k,v);
    const valida=selecionada&&[...cena.options].some(o=>o.value===selecionada);
    if(selecionada&&!valida){
     const revisar=new Option('Revisar vínculo','');revisar.disabled=true;
     cena.add(revisar);revisar.selected=true;
    }else cena.value=valida?selecionada:'';
    ajuda.textContent=selecionada&&!valida?'A cena salva não pertence a este ajuste. Escolha outra.':
      cena.options.length===1&&!direta?'Nenhuma cena compatível neste cômodo.':
      'Escolha o ajuste e a cena para associar.';
   }
   ajuste.onchange=()=>{opcoes();render()};
   cena.onchange=()=>{
    if(!acesso())return close();
    const [k,v]=itens[ajuste.selectedIndex];
    const ok=ch.associar(k,v,cena.value);opcoes();render();
    mensagem.textContent=ok?(cena.value?'Cena vinculada.':ch.direto?.(k,v)?'Comando de voz disponível.':'Ajuste sem cena.'):'Não foi possível vincular essa cena.';
   };
   opcoes();vincular.replaceChildren(ajuste,cena,ajuda);
  }
  editor();
  function atualizarChips(){
   const nova=JSON.stringify([c.modos,c.velocidades]);if(assinatura===nova)return;
   assinatura=nova;chips.length=0;extras.replaceChildren();
  for(const [k,titulo,lista] of [['modo','Modo',c.modos],['ventilacao','Ventilação',c.velocidades]]){
   if(!ar)continue;
   const grupo=criar('div','aj-grupo');grupo.append(criar('h3','',titulo));
   if(!lista.length){
    const b=botao('Sem cena','aj-chip',null);b.disabled=true;b.title='Sem cena';b.dataset.semCena='';grupo.append(b);
   }
   for(const item of lista){
    const b=botao(A.rotulo(item,k==='ventilacao'),'aj-chip',()=>controle.enviar(k,item));
    chips.push({b,item,k});grupo.append(b);
   }
   extras.append(grupo);
  }
  }
  const corPct=v=>Math.min(1,Math.max(0,(v-c.min)/(c.max-c.min)));
  function ativar(el,horizontal){
   if(tv)return;
   el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label',ar?'Temperatura alvo':'Brilho');
   el.setAttribute('aria-valuemin',c.min);el.setAttribute('aria-valuemax',c.max);
   let ponteiro=null;
   function mover(e){
    const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    if(!horizontal&&Math.hypot(x,y)<.2)return;
    controle.mover(horizontal?(x+.5)*100:A.noArco(x,y,c));
   }
   el.onpointerdown=e=>{
    if(ponteiro!==null||e.button!==0||el.getAttribute('aria-disabled')==='true')return;
    ponteiro=e.pointerId;el.setPointerCapture(ponteiro);mover(e);
   };
   el.onpointermove=e=>{if(e.pointerId===ponteiro)mover(e)};
   el.onpointerup=e=>{if(e.pointerId!==ponteiro)return;ponteiro=null;mover(e);controle.soltar()};
   el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===ponteiro){ponteiro=null;controle.soltar(true)}};
   el.onkeydown=e=>{if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key)){
    e.preventDefault();controle.passo(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1);
   }};
  }
  ativar(faixa,false);ativar(linha,true);
  render=()=>{
   const e=controle.estado(),r=e.lido||{},bloq=e.bloqueado,ligado=r.ligado;
   atualizarChips();
   zero.textContent=fmt(c.min)+unidade;max.textContent=fmt(c.max)+unidade;
   faixa.setAttribute('aria-valuemin',c.min);faixa.setAttribute('aria-valuemax',c.max);
   const disponivel=Array.from({length:Math.min(201,Math.floor((c.max-c.min)/c.passo)+1)},(_,i)=>c.min+i*c.passo)
    .some(v=>v>0&&tem(op,v));
   const impedir=bloq||!disponivel||!Number.isFinite(e.valor)||ligado!==true;
   const semCena=(el,sem)=>{
    if(sem){el.dataset.semCena='';el.title='Sem cena';el.setAttribute('aria-description','Sem cena')}
    else{delete el.dataset.semCena;el.removeAttribute('title');el.removeAttribute('aria-description')}
    return sem;
   };
   const falta=!disponivel||e.previa!=null&&!tem(op,e.previa);
   semCena(faixa,falta);semCena(linha,falta);
   const pct=Number.isFinite(e.valor)?corPct(e.valor):0;
   const pos=e.previa!=null?corPct(e.previa):pct;
   corpo.dataset.pendente=String(!!e.pedido);
   corpo.dataset.barra=String(barra);
   corpo.style.setProperty('--tom',!ligado||falta?'#969da6':ar?A.cor(r.modo):'var(--acento)');
   faixa.hidden=barra;linha.hidden=!barra;zero.hidden=max.hidden=barra;
   indicador.setAttribute('stroke-dasharray',(270*pct)+' 360');indicador.style.opacity=pct?1:0;
   ponto.setAttribute('transform','rotate('+(-135+270*pos)+' 140 140)');
   linha.style.setProperty('--pct',pct*100+'%');linha.style.setProperty('--pos',pos*100+'%');
   for(const el of [faixa,linha])if(!tv){
    el.setAttribute('aria-disabled',String(impedir));el.tabIndex=impedir?-1:0;
    if(Number.isFinite(e.atual))el.setAttribute('aria-valuenow',e.atual);
    el.setAttribute('aria-valuetext',fmt(e.atual)+unidade);
   }
   if(ar)modo.textContent=!e.lido||ligado==null?'':!ligado?'Desligado':r.modo?A.rotulo(r.modo):'Temperatura alvo';
   numero.textContent=fmt(e.atual);
   valor.classList.toggle('aj-decimal',fmt(e.atual).length>=4);
   menos.disabled=semCena(menos,!tem(op,e.atual-c.passo))||impedir||e.atual<=c.min;
   mais.disabled=semCena(mais,!tem(op,e.atual+c.passo))||impedir||e.atual>=c.max;
   on.disabled=semCena(on,!tem('energia',true))||bloq||ligado===true;
   off.disabled=semCena(off,!tem('energia',false))||bloq||ligado===false;
   for(const [b,ativo] of [[on,ligado===true],[off,ligado===false],[formatos[0],!barra],[formatos[1],barra]])b.setAttribute('aria-pressed',String(ativo));
   for(const {b,k,item} of chips){
    const desligar=k==='modo'&&String(item).toLowerCase()==='off';
    b.disabled=semCena(b,!tem(k,item))||bloq||ligado!==true;
    b.setAttribute('aria-pressed',String(desligar?ligado===false:ligado&&r[k]===item));
   }
   atualizar.hidden=tv||!e.lido||!!e.pedido||!e.aviso;
   mensagem.textContent=e.aviso||(e.pedido?'Aguardando confirmação…':!e.lido?'Consultando o aparelho…':
    falta||!tem('energia',true)||!tem('energia',false)||chips.some(x=>x.b.hasAttribute('data-sem-cena'))?(tv||!vincular.hidden?'Cinza indica ajuste sem cena.':'Para associar uma cena, toque em Editar.'):'');
  };
  render();
 }
 void iniciar();
 return {apagar,editar,acesso};
}
A.montar=montar;

// O widget encaminha apenas a intenção. O catálogo e o vínculo atuais escolhem o alvo.
A.conectarWidget=function(produto,itens,abrir){
 const pronto=()=>!document.hidden&&w.VinciGoogleHouseAllowed?.()===true&&
  w.VinciGoogleHouseBridge?.getState?.().verified===true&&itens().some(t=>t.googleDeviceId&&!t.houseRemoved);
 let timers=[];
 function cancelar(){timers.forEach(clearTimeout);timers=[]}
 A.escolhaWidget=m=>{
  if(!pronto()||m?.produto!==produto||!['ON','OFF'].includes(m.energia)||
     !['amazon','google'].includes(m.executor)||typeof m.aparelho_id!=='string'||!m.aparelho_id||!m.vinculo_id)return false;
  const s=w.VinciGoogleHouseBridge.getState(),extra=m.executor==='google'&&s.structureId.startsWith('ponte:');
  const estrutura=extra?A.vinculoGoogle()?.structureId:s.structureId;
  if(estrutura!==m.vinculo_id||(m.executor==='amazon'&&!s.structureId.startsWith('ponte:')))return false;
  const id=(extra?'g:':'')+m.aparelho_id;
  const candidatos=itens().filter(t=>!t.houseRemoved&&t.googleDeviceId===id&&w.VinciGoogleHousePermittedTile?.(t)===true);
  if(candidatos.length!==1||!['ar','dimmer'].includes(m.controle||'dimmer')||A.tipo(A.aparelho(id))!==(m.controle||'dimmer'))return false;
  cancelar();
  abrir(candidatos[0],false,{controle:m.controle||'dimmer',executor:m.executor,vinculo_id:m.vinculo_id,aparelho_id:m.aparelho_id,energia:m.energia});
  return true;
 };
 function consultar(){if(pronto())widget(produto,{consultar:true})}
 function retomar(){
  cancelar();
  if(!document.hidden)timers=[0,500,2000,5000].map(ms=>setTimeout(consultar,ms));
 }
 w.addEventListener('pageshow',retomar);
 w.addEventListener('pagehide',cancelar);
 document.addEventListener('visibilitychange',retomar);
 document.addEventListener('vinci-google-house-change',consultar);
};
})(window);
