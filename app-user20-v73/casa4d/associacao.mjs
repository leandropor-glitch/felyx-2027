/* A planta não identifica aparelhos reais. Somente o catálogo validado do app pai
   fornece os IDs e as ações. Salvar a escolha nunca executa o comando. */
const normal=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/[^a-z0-9]+/g,' ').trim();
const sala=v=>normal(v)==='sala de estar'?'sala':normal(v);
const valido=v=>typeof v==='string'&&!!v.trim();
const naoSala=new Set(['','sem ambiente','sem comodo','cenas','favoritos','todos']);
const tipoTexto={ar:'Ar-condicionado',dimmer:'Dimmer',luz:'Luz',switch:'Interruptor',
  cortina:'Cortina',tv:'TV',som:'Som',ventilador:'Ventilador',cena:'Cena'};
const assuntos={
 ar:/\b(ar|ac|split|clima|condicionado|termostato)\b/,
 luz:/\b(luz|luzes|lampada|luminaria|luminarias|led|fita|dimmer|iluminacao|lustre|sanca|abajur|spot|spots)\b/,
 cortina:/\b(cortinas?|persianas?|janela|blackout|blecaute|rolo|bk)\b/,
 ventilador:/\b(ventilador|ventiladores|ventilacao)\b/,
 som:/\b(som|audio|receiver|musica)\b/,
 tv:/\b(tv|televisao|televisor|tela)\b/
};
const palavras={
 ligar:/\b(liga|ligar|on|acender|acende|acesa)\b/,
 desligar:/\b(desliga|desligar|off|apagar|apaga|apagada)\b/,
 abrir:/\b(abre|abrir|aberta|open|sobe|subir)\b/,
 fechar:/\b(fecha|fechar|fechada|close|desce|descer)\b/,
 velocidade:/\b(velocidade|vel|ventilacao|fan|baixa|media|alta)\b/,
 temperatura:/\b(temperatura|temp|graus|frio|quente|resfriar|aquecer|dry|desumidificar|1[6-9]|2[0-9]|30)\b/,
 brilho:/\b(brilho|intensidade|nivel|dimerizar|dimmer|por cento)\b/
};
const energia=['ligar','desligar'],cortina=['abrir','fechar'];
const titulo={abrir:'Abrir',fechar:'Fechar',ligar:'Ligar',desligar:'Desligar',unica:'Mesma cena',
 velocidade:'Velocidade',temperatura:'Temperatura',brilho:'Brilho',controle:'Abrir controle'};
const funcoes={
 cortina:[],luz:['controle','brilho'],ar:['controle','temperatura','velocidade'],
 ventilador:['velocidade'],tv:[],som:[]
};
const painel=(d,t)=>d.kind==='ar'?t==='ar':d.kind==='luz'&&t==='dimmer';
const primaria=d=>d.kind==='cortina'?cortina:energia;
const campos=(d,unica)=>[...(unica?['unica']:primaria(d)),...funcoes[d.kind]];
// Uma cena sem cômodo só pode ser escolhida manualmente quando o nome é inequívoco.
// Ignorar fragmentos como "sala" em "sala de jantar" ao identificar a sala de estar.
function localizar(i,comodo,ambientes){
 const ambiente=sala(i.comodo);
 if(i.tipo!=='cena')return ambiente===comodo?'local':null;
 if(ambiente&&ambiente!==comodo)return null;
 if(!ambiente&&i.comodo!=='')return null;
 let nome=' '+normal(i.nome)+' ';
 const salas=new Set();
 for(const lugar of ambientes){
  const termo=' '+lugar+' ';
  if(nome.includes(termo)){
   salas.add(sala(lugar));
   nome=nome.replaceAll(termo,' ');
  }
 }
 if(salas.size>1||salas.size===1&&!salas.has(comodo))return null;
 if(ambiente)return 'local';
 if(!salas.has(comodo)||/\b(suite|quarto|sala|banheiro|varanda|cozinha|escritorio)\s+(?:\d+|master|social|de|do|da)\b/.test(' '+normal(i.nome)+' ')){
   const termos=['sala de estar','sala de jantar','banho da suite'];
   return termos.some(t=>sala(t)===comodo&&(' '+normal(i.nome)+' ').includes(' '+t+' '))&&salas.size===1?'manual':null;
 }
 return 'manual';
}
function corresponde(d,k,n){
 // Luz alta/baixa é um ajuste de iluminação, não de ventilação.
 if(d.kind==='luz'){
  if(k==='velocidade'||k==='temperatura')return false;
  if(k==='brilho')return palavras.brilho.test(n)||/\b(alta|baixa|media)\b/.test(n);
 }
 return palavras[k]?.test(n)===true;
}
function acaoPara(d,alvo,k){
 const t=alvo.tipo,n=normal(alvo.nome),oferece=a=>alvo.acoes.includes(a)?a:null;
 if(k==='controle')return painel(d,t)?oferece('controle'):null;
 if(t==='cena'){
  // A classificação textual ordena possibilidades, jamais constitui um vínculo.

  if(Object.entries(assuntos).some(([tipo,rx])=>tipo!==d.kind&&rx.test(n)&&!(d.kind==='ar'&&tipo==='ventilador'&&/\bventilacao\b/.test(n))))return null;
  const par=primaria(d);
  const marcado=par.filter(op=>palavras[op].test(n)).length===1;
  const campos=['temperatura','velocidade','brilho'].filter(op=>corresponde(d,op,n));
  if(k==='unica')return marcado||campos.length?null:oferece('executar');
  if(par.some(op=>op!==k&&palavras[op].test(n))||campos.some(op=>op!==k))return null;
  if(primaria(d).includes(k)&&[...energia,...cortina].some(op=>op!==k&&palavras[op].test(n)))return null;
  return oferece('executar');
 }
 if(!primaria(d).includes(k))return null;
 if(t==='switch'){
  if(Object.entries(assuntos).some(([tipo,rx])=>tipo!==d.kind&&rx.test(n)))return null;
  if(d.kind==='cortina')return oferece(k==='abrir'?'ligar':'desligar');
  return oferece(k);
 }
 if(t!==d.kind&&!painel(d,t))return null;
 return oferece(k);
}
async function hash(...dados){
 const bytes=new TextEncoder().encode(JSON.stringify(dados));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
function cria(tag,classe,texto){
 const el=document.createElement(tag);el.className=classe;
 if(texto!=null)el.textContent=texto;
 return el;
}
function botao(nome,classe,fn){
 const b=cria('button',classe,nome);
 b.type='button';b.onclick=fn;
 return b;
}
function unicos(itens,chave){
 const contagem=new Map();
 for(const item of itens){const k=chave(item);contagem.set(k,(contagem.get(k)||0)+1)}
 return itens.filter(i=>contagem.get(chave(i))===1);
}
async function opcoes(cat,d,comodo,nomes){
 // Nunca misturar alvos com nomes iguais de casas ou ambientes diferentes.
 const unicosId=unicos(cat.itens.filter(i=>i&&valido(i.id)&&Object.hasOwn(tipoTexto,i.tipo)),i=>JSON.stringify([i.tipo,i.id]));
 const lugares=[...new Set(['sala de estar','sala de jantar','sala','quarto','suite','varanda','banho','banheiro','escritorio','cozinha','jantar','hall','garagem','lavabo','cinema','corredor','jardim','area de servico',...Object.values(nomes).map(normal),...unicosId.map(i=>normal(i.comodo))])].filter(v=>!naoSala.has(v)).sort((a,b)=>b.length-a.length);
 const locais=unicosId.filter(i=>valido(i.nome)&&Array.isArray(i.acoes)&&localizar(i,comodo,lugares));
 const alvos=unicos(locais,i=>JSON.stringify([i.tipo,normal(i.nome)]));
 const sugestoes=await Promise.all(alvos.map(async i=>{
  const chave=await hash(cat.escopo,i.tipo,i.id);
  return {chave,i};
 }));
 const op={};
 for(const k of [...primaria(d),'unica',...funcoes[d.kind]]){
  op[k]=new Map();
  for(const {chave,i} of sugestoes){
    const acao=acaoPara(d,i,k);
    if(!acao)continue;
    const sufixo=i.tipo==='switch'?' · '+titulo[acao]:'';
    const n=normal(i.nome),tipoCerto=assuntos[d.kind].test(n)&&!/^(blackout|janela|bk)$/.test(n);
    const manual=!sala(i.comodo)||i.tipo==='switch'||i.tipo==='cena'&&(!tipoCerto||k!=='unica'&&!corresponde(d,k,n));
    op[k].set(chave,{id:i.id,tipo:i.tipo,acao,manual,texto:tipoTexto[i.tipo]+' · '+i.nome+sufixo});
  }
 }
 return op;
}
export function abrirAssociacao({d,nomes,ficha,origem,vinculo,simular,fechar}){
 const api=parent.VinciPlantaCasa;
 if(!api?.catalogo||!api?.executar||!Object.hasOwn(funcoes,d.kind))return false;
 const comodo=sala(nomes[d.room]);
 if(naoSala.has(comodo))return false;
 const caixa=cria('section','assoc4d');
 caixa.setAttribute('aria-label','Associação de comandos');
 const topo=cria('div','a4-topo'),nome=cria('div','');
 nome.append(cria('b','',d.name),cria('span','',nomes[d.room]+' · Casa vinculada'));
 const sair=botao('✕','x',fechar);sair.setAttribute('aria-label','Fechar');
 topo.append(nome,sair);
 const corpo=cria('div','a4-corpo');
 const retorno=cria('div','a4-status','Buscando opções deste cômodo…');
 retorno.setAttribute('role','status');
 const demo=botao('Simular na planta','a4-demo',()=>{if(vigente()&&!ocupada)simular()});
 caixa.append(topo,corpo,retorno,demo);
 ficha.replaceChildren(caixa);ficha.hidden=false;ficha.scrollTop=0;
 let escopo,chave,salvo,operacoes,ocupada=false;
 const vigente=()=>caixa.isConnected&&!ficha.hidden&&origem===vinculo()&&
   parent.document.getElementById('hud')?.dataset.tab==='casa4d'&&
   comodo===sala(nomes[d.room])&&api===parent.VinciPlantaCasa;
 function validar(){
  if(!vigente())throw Error('vinculo');
 }
 async function catalogo(){
  validar();
  const cat=await api.catalogo();
  validar();
  if(!valido(cat?.escopo)||escopo&&escopo!==cat.escopo||!Array.isArray(cat.itens))throw Error('catalogo');
  const result=await opcoes(cat,d,comodo,nomes);
  validar();
  escopo=cat.escopo;
  return result;
 }
 function trancar(valor){
  ocupada=valor;demo.disabled=valor;
  for(const b of corpo.querySelectorAll('button,select,input'))b.disabled=valor;
 }
 function falhou(){
  if(!caixa.isConnected||ficha.hidden)return;
  corpo.replaceChildren();
  trancar(false);
  if(!vigente()){ficha.hidden=true;return}
  retorno.textContent='Não foi possível verificar o vínculo. Feche e abra o aparelho novamente.';
 }
 function ativas(obj,op){
  return campos(d,obj?.unica===true).filter(k=>op[k]?.has(obj?.alvos?.[k]));
 }
 function editar(){
  if(ocupada||!vigente())return;
  let unica=salvo?.unica===true;
  const escolhas={...salvo?.alvos};
  const modo=cria('label','a4-modo'),check=cria('input','');
  check.type='checkbox';check.checked=unica;
  modo.append(check,document.createTextNode('Mesma cena para '+primaria(d).join(' e ')));
  const lista=cria('div','a4-lista');
  const gravar=botao('Salvar associações','a4-gravar',salvar);
  const acoes=cria('div','a4-acoes');
  acoes.append(gravar);
  if(salvo)acoes.append(botao('Cancelar','',()=>mostrar()));
  function montar(){
    lista.replaceChildren();
    const kk=campos(d,unica);
    for(const k of kk){
      const opts=operacoes[k];
      if(!opts.size&&!primaria(d).includes(k)&&k!=='unica')continue;
      const rot=cria('label','a4-linha');
      const select=cria('select','');
      const label=k==='controle'?(d.kind==='ar'?'Temperatura e ventilação':'Ajustar brilho'):titulo[k];
      select.name=k;
      select.setAttribute('aria-label',label);
      select.add(new Option(opts.size?'Sem associação':'Sem opção compatível',''));
      for(const manual of [false,true]){
        const grupo=document.createElement('optgroup');
        grupo.label=manual?'Escolher manualmente':'Sugestões';
        for(const [id,item] of opts)if(item.manual===manual)grupo.append(new Option(item.texto,id));
        if(grupo.childElementCount)select.append(grupo);
      }
      select.value=opts.has(escolhas[k])?escolhas[k]:'';
      select.onchange=()=>{escolhas[k]=select.value;retorno.textContent=''};
      rot.append(cria('span','',label),select);lista.append(rot);
    }
  }
  check.onchange=()=>{unica=check.checked;montar()};
  montar();
  corpo.replaceChildren(cria('p','','Escolha a cena ou o aparelho de cada ação. Salvar não executa comandos.'),modo,lista,acoes);
  retorno.textContent='';
  async function salvar(){
    if(ocupada||!vigente())return;
    const alvos=Object.fromEntries([...lista.querySelectorAll('select')].filter(s=>s.value).map(s=>[s.name,s.value]));
    if(!salvo&&!Object.keys(alvos).length){retorno.textContent='Escolha uma cena ou um aparelho.';return}
    trancar(true);
    try{
      const novas=await catalogo();
      validar();
      if(Object.entries(alvos).some(([k,v])=>!novas[k]?.has(v)))throw Error('alvo');
      const proximo=Object.keys(alvos).length?{unica,alvos}:null;
      if(proximo)localStorage.setItem(chave,JSON.stringify(proximo));
      else localStorage.removeItem(chave);
      salvo=proximo;operacoes=novas;trancar(false);mostrar();
      retorno.textContent=proximo?'Associações salvas neste aparelho.':'Associações removidas.';
    }catch(e){
      if(e.name==='QuotaExceededError'||e.name==='SecurityError'){
        trancar(false);retorno.textContent='Não foi possível salvar neste aparelho.';return;
      }
      falhou();
    }
  }
 }
 function mostrar(){
  if(!vigente()||ocupada)return;
  const ordem=ativas(salvo,operacoes);
  if(!ordem.length){editar();return}
  retorno.textContent='';
  const editarBtn=botao('Editar associações','a4-editar',editar);
  corpo.replaceChildren(cria('p','', 'Estes comandos usam a casa vinculada.'),editarBtn);
  for(const k of ordem){
    const valor=salvo.alvos[k],item=operacoes[k].get(valor);
    const nome=k==='controle'?'Abrir controle':k==='unica'?primaria(d).map(i=>titulo[i]).join(' / '):titulo[k];
    const b=botao(null,'a4-usar',()=>executar(k,valor,item));
    b.dataset.acao=k;b.append(cria('b','',nome),cria('small','',item.texto));
    corpo.insertBefore(b,editarBtn);
  }
 }
 async function executar(k,valor,item){
  if(ocupada||!vigente())return;
  trancar(true);retorno.textContent='Verificando o alvo…';
  try{
    const mesmo=op=>{
      validar();
      const atual=op[k]?.get(valor);
      if(atual?.id!==item.id||atual?.tipo!==item.tipo||atual?.acao!==item.acao)throw Error('alvo');
      const persistido=JSON.parse(localStorage.getItem(chave)||'null');
      if(persistido?.alvos?.[k]!==valor||persistido?.unica!==salvo.unica)throw Error('selecao');
    };
    mesmo(await catalogo());
    retorno.textContent=item.acao==='controle'?'Abrindo controle…':'Enviando…';
    const resposta=await api.executar({escopo,id:item.id,tipo:item.tipo,acao:item.acao});
    mesmo(await catalogo());
    if(resposta?.escopo!==escopo||resposta?.id!==item.id||resposta?.tipo!==item.tipo)throw Error('resposta');
    retorno.textContent=resposta.ok===true&&item.acao==='controle'&&resposta.aberto===true?'Controle aberto.':
      resposta.ok===true&&resposta.confirmado===true?'Comando confirmado.':
      resposta.enviado===true?'Enviado, sem confirmação.':'Comando não confirmado.';
    trancar(false);
  }catch{falhou()}
 }
 (async()=>{
    operacoes=await catalogo();
    chave='vinci.4d.associacao.v1.'+await hash(escopo,origem,d.id,d.kind,comodo);
    validar();
    salvo=JSON.parse(localStorage.getItem(chave)||'null');
    mostrar();
    if(salvo&&ativas(salvo,operacoes).length!==Object.keys(salvo.alvos||{}).length)retorno.textContent='Um alvo não está mais disponível neste cômodo.';
 })().catch(falhou);
 return true;
}
