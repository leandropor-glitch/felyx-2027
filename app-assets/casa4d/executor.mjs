/* Casa 4D · execução. Aparelho sem vínculo é simulação e muda só o desenho.
   Aparelho real passa pelo app (VinciPlantaCasa), um por vez, e a tela só muda com leitura de retorno. */
import {capacidades,ILUMINA} from './modelo.mjs';
export const simulado=d=>!d.alvo&&!Object.keys(d.comandos||{}).length;
export function inicial(d){
  return !simulado(d)?{fonte:'sem leitura'}:{fonte:'simulação',...(d.tipo==='cortina'?{aberta:true}:{ligado:false}),
    ...(ILUMINA.has(d.tipo)?{brilho:0,cor:'#ffd9a0'}:{}),...(d.tipo==='ar'?{temperatura:23,modo:'Frio',velocidade:'Auto'}:{}),...(d.inicial||{})};
}
/* Confere a mudança contra as capacidades. Devolve o motivo quando o aparelho não faz aquilo. */
export function recusa(d,m){
  const c=capacidades(d),tem=k=>Object.hasOwn(m,k);
  if(d.disponivel===false)return d.nome+' não está mais na casa vinculada.';
  if(tem('brilho')&&!(Number.isFinite(m.brilho)&&m.brilho>=0&&m.brilho<=100))return 'O brilho vai de 0 a 100%.';
  if(tem('brilho')&&!c.brilho&&m.brilho>0&&m.brilho<100)return d.alvo&&c.controle?'O percentual de '+d.nome+' ainda não está liberado aqui. Use o controle completo na ficha.':d.nome+' só liga e desliga, sem dimmer.';
  if(tem('cor')&&!c.cor)return d.nome+' não tem cor.';
  if(tem('temperatura')){
    if(!c.temperatura)return c.controle?'A temperatura de '+d.nome+' ainda não está liberada aqui. Use o controle completo na ficha.':d.nome+' não informa controle de temperatura.';
    const {min,max,passo}=c.temperatura;
    if(!Number.isFinite(m.temperatura)||m.temperatura<min||m.temperatura>max)return 'A temperatura vai de '+min+' a '+max+' °C.';
    if(Math.abs((m.temperatura-min)/passo-Math.round((m.temperatura-min)/passo))>1e-6)return 'Este ar ajusta de '+String(passo).replace('.',',')+' em '+String(passo).replace('.',',')+' °C.';
  }
  if(tem('modo')&&!c.modos?.includes(m.modo))return d.nome+' não tem esse modo.';
  if(tem('velocidade')&&!c.velocidades?.includes(m.velocidade))return d.nome+' não tem essa velocidade.';
  if(tem('aberta')&&!c.posicao)return d.nome+' não abre nem fecha.';
  return null;
}
export function simular(d,e,m){
  const n={...e,...m,fonte:'simulação'};
  if('brilho' in m)n.ligado=m.brilho>0;
  else if(m.ligado===true&&ILUMINA.has(d.tipo)&&!(n.brilho>0))n.brilho=100;
  if(['cor','temperatura','modo','velocidade'].some(k=>k in m)&&!('ligado' in m)&&!('brilho' in m)){
    n.ligado=true;if(ILUMINA.has(d.tipo)&&!(n.brilho>0))n.brilho=80;
  }
  return n;
}
const FALHA='Não tive confirmação deste aparelho.';
async function real(d,m,api){
  // TV e cortina costumam ser cenas da casa: a pessoa associa ligar, desligar, abrir e fechar a cada uma.
  const chave='aberta' in m?(m.aberta?'abrir':'fechar'):m.ligado===true||m.brilho>0&&!capacidades(d).brilho?'ligar':m.ligado===false||m.brilho===0?'desligar':'';
  const comando=d.comandos?.[chave];
  if(comando){
    const r=await api.casa.executar({escopo:api.escopo,id:comando.id,tipo:comando.tipo,acao:comando.acao||'executar'});
    return {ok:r?.ok===true,confirmado:false,enviado:r?.enviado===true||r?.ok===true,estado:{},mensagem:r?.ok?'':FALHA};
  }
  if(!d.alvo)return {ok:false,mensagem:'Associe um comando para esta ação de '+d.nome+'.'};
  const base={escopo:api.escopo,id:d.alvo.id,tipo:d.alvo.tipo};
  const pedidos=[];
  if(d.tipo==='cortina')return {ok:false,mensagem:'Associe uma cena de abrir ou fechar para esta cortina.'};
  if('brilho' in m&&!capacidades(d).brilho)pedidos.push(['energia',m.brilho>0]);
  else if('brilho' in m)pedidos.push(m.brilho===0?['energia',false]:['brilho',m.brilho]);
  else if('ligado' in m&&!('temperatura' in m))pedidos.push(['energia',m.ligado]);
  for(const [k,op] of [['temperatura','temperatura'],['modo','modo'],['velocidade','ventilacao']])if(k in m)pedidos.push([op,m[k]]);
  let estado={},confirmado=true,enviado=false;
  for(const [op,valor] of pedidos){
    let r;
    if(op==='energia'&&d.acoes?.includes(valor?'ligar':'desligar')){
      r=await api.casa.executar({...base,acao:valor?'ligar':'desligar'});
      r={...r,estado:r.confirmado?{ligado:valor}:{}};
    }else if(api.casa.ajustar)r=await api.casa.ajustar({...base,op,valor});
    else r={ok:false,mensagem:'Ajuste indisponível neste vínculo.'};
    if(!r?.ok)return {ok:false,confirmado:false,enviado:enviado||r?.enviado===true,estado,mensagem:r?.mensagem||FALHA};
    confirmado=confirmado&&r.confirmado===true;enviado=true;Object.assign(estado,r.estado||{});
  }
  return {ok:true,confirmado,enviado,estado,mensagem:confirmado?'':'Pedido enviado. O aparelho ainda não confirmou.'};
}
/* api={escopo,casa:VinciPlantaCasa}|null. vigente() falso interrompe: nada segue para outra casa. */
export async function executar({passos,alvo,casa,estados,api=null,vigente=()=>true,aoMudar=()=>{}}){
  const itens=[],m=new Map(casa.dispositivos.map(d=>[d.id,d]));
  if(alvo){
    if(!api)return resumo([{nome:'Cena',ok:false,mensagem:'Conecte a casa para usar esta cena.'}]);
    try{
      const r=await api.casa.executar({escopo:api.escopo,id:alvo.id,tipo:'cena',acao:'executar'});
      return resumo([{nome:alvo.nome||'Cena',ok:r?.ok===true,confirmado:r?.confirmado===true,enviado:r?.enviado===true,real:true,mensagem:r?.ok?'':FALHA}]);
    }catch{return resumo([{nome:alvo.nome||'Cena',ok:false,real:true,mensagem:FALHA}])}
  }
  for(const p of passos){
    const d=m.get(p.dispositivo);
    if(!d){itens.push({nome:'Aparelho',ok:false,mensagem:'Este aparelho saiu da planta.'});continue}
    const base={dispositivo:d.id,nome:d.nome,real:!simulado(d)};
    if(!vigente()){itens.push({...base,ok:false,mensagem:'A casa mudou antes deste comando.'});continue}
    const nao=recusa(d,p.mudanca);
    if(nao){itens.push({...base,ok:false,recusado:true,mensagem:nao});continue}
    if(simulado(d)){
      estados.set(d.id,simular(d,estados.get(d.id)||inicial(d),p.mudanca));
      itens.push({...base,ok:true,simulado:true});aoMudar(d.id);continue;
    }
    if(!api){itens.push({...base,ok:false,mensagem:'Casa desconectada. Nada foi enviado.'});continue}
    const antes=estados.get(d.id)||inicial(d);
    estados.set(d.id,{...antes,pendente:true});aoMudar(d.id);
    let r;
    try{r=await real(d,p.mudanca,api)}catch{r={ok:false,mensagem:FALHA}}
    const temLeitura=r.estado&&Object.keys(r.estado).length;
    estados.set(d.id,temLeitura?{...antes,...r.estado,fonte:'lido',em:Date.now(),pendente:false}:
      {...antes,pendente:false,...(r.ok||r.enviado?{fonte:'sem leitura'}:{})});
    itens.push({...base,ok:r.ok,confirmado:r.confirmado===true,enviado:r.enviado===true,mensagem:r.mensagem});aoMudar(d.id);
  }
  return resumo(itens);
}
export function resumo(itens){
  const ok=itens.filter(i=>i.ok).length,reais=itens.filter(i=>i.real);
  const sim=itens.length>0&&itens.every(i=>i.simulado);
  const situacao=!itens.length?'vazio':ok===itens.length?'completo':ok?'parcial':'falha';
  const falhas=itens.filter(i=>!i.ok),aguarda=reais.filter(i=>i.ok&&!i.confirmado);
  let mensagem='';
  if(situacao==='vazio')mensagem='Nenhum aparelho desta casa entra neste comando.';
  else if(situacao==='falha')mensagem=falhas[0].mensagem;
  else if(situacao==='parcial')mensagem=ok+' de '+itens.length+' feitos. Faltou: '+falhas.slice(0,3).map(i=>i.nome).join(', ')+(falhas.length>3?' e mais '+(falhas.length-3):'')+'.';
  else if(aguarda.length)mensagem='Pedido enviado. Falta a confirmação de '+(aguarda.length===1?aguarda[0].nome:aguarda.length+' aparelhos')+'.';
  return {situacao,simulado:sim,confirmado:reais.length>0&&reais.every(i=>i.confirmado),mensagem,itens};
}
