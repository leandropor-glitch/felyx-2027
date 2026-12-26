/* Casa 4D · cenas. Uma cena é uma lista de estados por aparelho. Nunca alterna: aplicar duas vezes dá o mesmo resultado.
   Só entram luz, dimmer, ar, TV, som, ventilador e cortina. Tomada e interruptor genérico só se a pessoa incluir. */
import {ILUMINA,normal} from './modelo.mjs';
export const GERAIS=[
  {id:'cheguei',nome:'Cheguei',noite:true},{id:'cinema',nome:'Cinema',noite:true},{id:'receber',nome:'Receber',noite:true},
  {id:'noite',nome:'Boa noite',noite:true},{id:'apagar',nome:'Apagar tudo'}];
const PERMITIDOS=new Set(['luz','dimmer','ar','tv','som','ventilador','cortina']);
const luz=v=>v>0?{ligado:true,brilho:v}:{ligado:false};
const achar=(casa,rx)=>casa.ambientes.filter(a=>rx.test(normal(a.nome)));
/* Escopo configurável por casa em casa.escopos[cena]={ambientes:[...]|null,incluir:[ids],excluir:[ids]}. */
export function noEscopo(casa,cena,d){
  const e=casa.escopos?.[cena]||{};
  if(e.excluir?.includes(d.id))return false;
  if(e.incluir?.includes(d.id))return true;
  if(!PERMITIDOS.has(d.tipo)||d.disponivel===false||d.ambiente===null)return false;
  return !e.ambientes||e.ambientes.includes(d.ambiente);
}
/* Padrão para casa nova, sem inventar aparelho: usa só o que existe em cada ambiente. */
export function gerarGerais(casa){
  const ds=casa.dispositivos,luzes=rx=>new Set(achar(casa,rx).map(a=>a.id));
  const intimos=new Set(casa.ambientes.filter(a=>a.grupo==='Íntimo').map(a=>a.id));
  const nivel=(rx,v)=>{const s=luzes(rx);return ds.filter(d=>ILUMINA.has(d.tipo)&&s.has(d.ambiente)).map(d=>({dispositivo:d.id,estado:luz(v)}))};
  const tipo=(rx,t,estado)=>{const s=luzes(rx);return ds.filter(d=>d.tipo===t&&s.has(d.ambiente)).map(d=>({dispositivo:d.id,estado}))};
  const sala=/^(sala|sala de estar|estar|living|home)$/;
  const l={
    cheguei:[...nivel(/entrada|hall/,95),...nivel(sala,80)],
    cinema:[...tipo(sala,'cortina',{aberta:false}),...tipo(sala,'tv',{ligado:true}),...nivel(sala,12),...nivel(/jantar/,5),...nivel(/cozinha|cafe/,0)],
    receber:[...nivel(sala,70),...nivel(/jantar/,80),...nivel(/gourmet|varanda|terraco/,85)],
    // Regra do Leandro: Boa noite desliga a área comum. Não mexe no ar nem nas luzes dos quartos.
    noite:ds.filter(d=>(ILUMINA.has(d.tipo)||d.tipo==='tv'||d.tipo==='som')&&!intimos.has(d.ambiente)&&d.ambiente!==null).map(d=>({dispositivo:d.id,estado:{ligado:false}})),
    apagar:ds.filter(d=>['luz','dimmer','ar','tv','som','ventilador'].includes(d.tipo)&&d.ambiente!==null).map(d=>({dispositivo:d.id,estado:{ligado:false}}))};
  return GERAIS.map(g=>({...g,escopo:'geral',padrao:true,acoes:l[g.id]}));
}
/* As padrão acompanham os aparelhos; a que a pessoa editou (padrao:false) fica como ela deixou. */
export function garantirCenas(casa){
  const nova=gerarGerais(casa);
  for(const g of nova){const i=casa.cenas.findIndex(c=>c.id===g.id);
    if(i<0)casa.cenas.push(g);else if(casa.cenas[i].padrao)casa.cenas[i]=g}
  return casa;
}
export function planoDaCena(casa,cena){
  const m=new Map(casa.dispositivos.map(d=>[d.id,d])),fora=[];
  if(cena.alvo)return {cena,passos:[],alvo:cena.alvo,fora};
  const passos=[];
  for(const a of cena.acoes||[]){
    const d=m.get(a.dispositivo);
    if(!d||cena.escopo==='geral'&&!noEscopo(casa,cena.id,d)||!PERMITIDOS.has(d.tipo)&&!casa.escopos?.[cena.id]?.incluir?.includes(d.id)){fora.push(a.dispositivo);continue}
    passos.push({dispositivo:d.id,mudanca:a.estado});
  }
  return {cena,passos,fora};
}
