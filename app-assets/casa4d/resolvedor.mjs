/* Casa 4D · um único resolvedor para texto e voz. Trabalha sobre os ambientes e aparelhos da casa aberta,
   nunca sobre uma lista fixa. Não executa: devolve a intenção, uma pergunta com opções ou um erro. */
import {normal,apelidosBase,capacidades,ILUMINA} from './modelo.mjs';
const erro=mensagem=>({acao:'erro',mensagem});
const escolher=(pergunta,opcoes)=>({acao:'escolher',mensagem:pergunta,opcoes:opcoes.slice(0,8)});
const UNI={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,
  catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19};
const DEZ={vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100};
export const CORES={vermelho:'#ff3b30',vermelha:'#ff3b30',azul:'#2f7bff',verde:'#2ecc71',amarelo:'#ffd23f',amarela:'#ffd23f',laranja:'#ff8a2b',
  roxo:'#8e5cff',roxa:'#8e5cff',lilas:'#b99cff',rosa:'#ff6fae',ciano:'#29d3e6',turquesa:'#29d3e6',ambar:'#ffb347',
  'branco quente':'#ffd9a0','branca quente':'#ffd9a0','branco frio':'#e6f1ff','branca fria':'#e6f1ff',branco:'#fff4e2',branca:'#fff4e2'};
const MODOS=[[/\b(frio|resfriar|gelar)\b/,/frio|cool|resfri/],[/\b(modo ventilacao|ventilar|so vento|ventilacao)\b/,/ventil|fan/],[/\b(modo auto|modo automatico|automatico)\b/,/^auto|heatcool/],
  [/\b(desumidificar|modo seco)\b/,/dry|desumid|seco/],[/\b(aquecer|modo quente)\b/,/heat|aquec|quente/]];
const VELS=[[/\b(silencioso|silenciosa|silencio)\b/,/silenc|quiet|night/],[/\b(fraco|fraca|minima|velocidade baixa|ventilacao baixa)\b/,/frac|low|baix|minim/],
  [/\b(velocidade media|ventilacao media|media)\b/,/medi|mid/],[/\b(forte|maxima|velocidade alta|ventilacao alta|turbo)\b/,/fort|high|alta|max|turbo/],[/\bvelocidade auto(matica)?\b/,/^auto/]];

/* Números por extenso viram algarismos. "suíte dois" e "cinquenta e cinco por cento" seguem o mesmo caminho. */
export function numeros(t){
  const w=t.split(' '),r=[];
  for(let i=0;i<w.length;i++){
    if(Object.hasOwn(DEZ,w[i])){
      let n=DEZ[w[i]];
      if(w[i+1]==='e'&&UNI[w[i+2]]>0&&UNI[w[i+2]]<10&&n<100){n+=UNI[w[i+2]];i+=2}
      r.push(String(n));
    }else if(Object.hasOwn(UNI,w[i])&&!['um','uma'].includes(w[i]))r.push(String(UNI[w[i]]));
    else r.push(w[i]);
  }
  return r.join(' ').replace(/\bpor cento\b/g,'%').replace(/(\d) ?%/g,'$1%').replace(/(\d) ?°( ?c\b)?/g,'$1 graus').replace(/\bmeia luz\b/g,'luz 50%');
}
const contem=(t,k)=>(' '+t+' ').includes(' '+k+' ');
const tirar=(t,k)=>(' '+t+' ').replace(' '+k+' ',' # ').trim();

/* Apelido automático só vale se for de um ambiente só. Apelido escrito pela pessoa vem antes. */
export function indice(casa){
  const m=new Map(),por=(k,id,forte)=>{if(!k)return;const v=m.get(k)||{fortes:new Set(),fracos:new Set()};(forte?v.fortes:v.fracos).add(id);m.set(k,v)};
  for(const a of casa.ambientes){
    por(numeros(normal(a.nome)),a.id,true);
    for(const x of a.apelidos||[])por(numeros(normal(x)),a.id,true);
    for(const x of apelidosBase(a.nome))por(numeros(x),a.id,false);
  }
  return [...m].map(([k,v])=>({k,ids:[...(v.fortes.size?v.fortes:v.fracos)]})).sort((a,b)=>b.k.length-a.k.length);
}
function acharAmbientes(t,casa,pav){
  let resto=t;const achados=[];
  for(const {k,ids} of indice(casa)){
    if(!contem(resto,k))continue;
    let l=ids;
    if(l.length>1&&pav){const p=l.filter(id=>casa.ambientes.find(a=>a.id===id).pavimento===pav);if(p.length===1)l=p}
    achados.push({k,ids:l});resto=tirar(resto,k);
  }
  return {achados,resto};
}
function parecidos(t,casa){
  const vazias=new Set('de da do das dos na no nas nos a o as os em para pra com e luz luzes ar tv cor cena graus abrir abre acender apagar ligar desligar ligue liga desliga acende apaga fechar mostrar ver modo'.split(' '));
  const ws=t.split(' ').filter(w=>w.length>2&&!vazias.has(w)&&!/^\d/.test(w)&&!Object.hasOwn(CORES,w));
  const raiz=w=>w.replace(/^banheiro$/,'banho').replace(/s$/,'');
  return casa.ambientes.filter(a=>[a.nome,...(a.apelidos||[]),...casa.dispositivos.filter(d=>d.ambiente===a.id&&ILUMINA.has(d.tipo)).map(d=>d.nome)].some(n=>normal(n).split(' ').some(p=>p.length>2&&!vazias.has(p)&&ws.some(w=>raiz(w)===raiz(p)))));
}
const nomeCompleto=(casa,a)=>{
  const h=casa.ambientes.filter(b=>normal(b.nome)===normal(a.nome));
  if(h.length<2)return a.nome;
  const p=casa.pavimentos.find(x=>x.id===a.pavimento)?.nome;
  const mesmos=h.filter(b=>b.pavimento===a.pavimento);
  return a.nome+' · '+p+(mesmos.length>1?' · '+(mesmos.indexOf(a)+1):'');
};
export {nomeCompleto};

export function interpretar(frase,{casa,ambiente:atual=null,pavimento=null}={}){
  const bruto=String(frase??'').slice(0,240);
  if(/\d[.,]\d/.test(bruto))return erro('Use um número inteiro.');
  if(/(^|\s)-\s?\d|\bmenos \d/i.test(bruto))return erro('O valor precisa ser positivo.');
  let t=numeros(normal(bruto)).replace(/^(ei |oi |ola |hey )?(felyx|felix|leda|casa)\b ?/,'').replace(/\b(por favor|por gentileza|agora|ai|entao)\b/g,' ')
    .replace(/^(?:(?:eu )?(?:quero|queria|preciso|pode|poderia|da para|vamos) )/,'').replace(/\s+/g,' ').trim();
  if(!t)return erro('Diga o ambiente ou o que quer mudar.');
  if(/\b(nao|nunca|jamais|sem ligar|sem acender)\b/.test(t))return erro('Entendi um "não" no pedido. Nada foi alterado.');
  if(/\b(porta|portao|fechadura|camera|alarme|tranca|cofre)\b/.test(t)&&!/\babrir a? ?planta\b/.test(t))return erro('Porta, câmera, fechadura e alarme não são comandados pela Casa 4D.');

  if(/\b(vista superior|de cima|planta 2d|vista de cima)\b/.test(t))return {acao:'vista',valor:'superior'};
  if(/\b(perspectiva|vista elevada|vista 3d)\b/.test(t))return {acao:'vista',valor:'perspectiva'};
  if(/^(?:(?:modo|deixar?|por|colocar?|ver|mostrar?|vista) )?(?:de |a |em )?(noite|dia)$/.test(t))return {acao:'periodo',valor:/noite/.test(t)?'noite':'dia'};
  if(/^(casa inteira|ver tudo|planta inteira|enquadrar|afastar tudo)$/.test(t))return {acao:'enquadrar'};

  const {achados,resto}=acharAmbientes(t,casa,pavimento);
  // Cenas. Nome exato da casa inteira vence; com ambiente no pedido, vale a cena daquele ambiente.
  const nu=t.replace(/^(?:(?:ativar?|ative|executar?|rodar?|ligar?|liga|por|colocar?|aplicar?|fazer) )?(?:o |a )?(?:(?:modo|cena|cenario) )?(?:de |da |do )?/,'');
  const pedeCena=/\b(cena|cenario|ativar|ative|ativa|executar)\b/.test(t);
  const gerais=casa.cenas.filter(c=>c.escopo==='geral'),locais=casa.cenas.filter(c=>c.escopo!=='geral');
  const g=gerais.filter(c=>[c.nome,...(c.apelidos||[])].some(n=>[t,nu].includes(numeros(normal(n)))));
  if(g.length===1)return {acao:'cena',cena:g[0].id};
  if(/^(apagar|apaga|apague|desligar|desliga|desligue) (tudo|a casa|a casa toda|a casa inteira|toda a casa|todas as luzes e aparelhos)$/.test(t)){
    const c=gerais.find(x=>x.id==='apagar');if(c)return {acao:'cena',cena:c.id};
  }
  const local=locais.filter(c=>{const n=numeros(normal(c.nome));return t===n||nu===n||(pedeCena||achados.length)&&contem(t,n)&&n.length>3});
  if(local.length){
    const ids=new Set(achados.flatMap(a=>a.ids));
    const l=local.length>1?local.filter(c=>ids.has(c.escopo)):local;
    const l2=l.length?l:local.filter(c=>c.escopo===atual);
    if(l2.length===1)return {acao:'cena',cena:l2[0].id,ambiente:l2[0].escopo};
    return escolher('De qual ambiente é a cena?',local.map(c=>({texto:c.nome+' · '+nomeCompleto(casa,casa.ambientes.find(a=>a.id===c.escopo)),intencao:{acao:'cena',cena:c.id,ambiente:c.escopo}})));
  }

  const semNome=achados.length?resto:t;
  const valores=[...semNome.matchAll(/(?:^| )(\d+)(%| graus?)?(?= |$)/g)].map(m=>({n:Number(m[1]),u:(m[2]||'').trim()}));
  if(valores.length>1)return erro('Diga um valor por vez.');
  const v=valores[0];
  const cor=Object.keys(CORES).sort((a,b)=>b.length-a.length).find(c=>contem(semNome,c));
  const clima=/\b(ar|ar condicionado|clima|termostato|temperatura|split)\b/.test(semNome)||/grau/.test(v?.u||'');
  const tv=/\b(tv|televisao|televisor)\b/.test(semNome),cortina=/\b(cortinas?|persianas?|blackout)\b/.test(semNome);
  const palavraLuz=/\b(luz|luzes|iluminacao|brilho|dimmer|lampadas?|led|circuito)\b/.test(semNome);
  const ligar=/\b(ligar|liga|ligue|acender|acende|acenda|ligado|ligada|acesa)\b/.test(semNome);
  const desligar=/\b(desligar|desliga|desligue|apagar|apaga|apague|desligado|desligada|apagada)\b/.test(semNome);
  const fechar=/\b(fechar|fecha|feche|baixar|descer)\b/.test(semNome),abrir=/\b(abrir|abre|abra|mostrar|mostra|mostre|ver|ir para|vai para|focar|foca|entrar|levantar|subir)\b/.test(semNome);
  if(ligar&&desligar)return erro('Diga só ligar ou só desligar.');
  if([clima,tv,cortina].filter(Boolean).length>1)return erro('Peça um aparelho por vez.');
  const vel=VELS.find(([rx])=>rx.test(semNome)),modo=MODOS.find(([rx])=>rx.test(semNome));

  // Aparelho pelo próprio nome (pendente da mesa, ilha central).
  let alvos=casa.dispositivos.filter(d=>d.ambiente!==null).map(d=>({d,n:numeros(normal(d.nome))})).filter(x=>x.n.length>3&&contem(t,x.n)).sort((a,b)=>b.n.length-a.n.length);
  alvos=alvos.filter(x=>x.n.length===alvos[0].n.length).map(x=>x.d);
  let amb=null;
  const todos=[...new Set(achados.flatMap(a=>a.ids))];
  if(alvos.length>1&&todos.length)alvos=alvos.filter(d=>todos.includes(d.ambiente));
  if(alvos.length===1)amb=alvos[0].ambiente;
  else if(alvos.length>1){
    if(atual&&alvos.filter(d=>d.ambiente===atual).length===1){alvos=alvos.filter(d=>d.ambiente===atual);amb=atual}
  }else{
    if(achados.length>1)return erro('Peça um ambiente por vez.');
    if(achados.length===1&&achados[0].ids.length===1)amb=achados[0].ids[0];
  }

  // Intenção, antes de saber o ambiente, para perguntar com opções prontas.
  const quer=(()=>{
    if(cortina)return fechar||abrir?{tipo:'cortina',mudanca:{aberta:!fechar}}:{erro:'Quer abrir ou fechar a cortina?'};
    if(tv)return ligar||desligar?{tipo:'tv',mudanca:{ligado:!desligar}}:{tipo:'tv',foco:true};
    if(clima||(vel||modo)&&!palavraLuz&&!cor){
      if(v){
        if(v.u==='%')return {erro:'Temperatura é em graus.'};
        return {tipo:'ar',mudanca:{temperatura:v.n}};
      }
      if(desligar)return {tipo:'ar',mudanca:{ligado:false}};
      if(vel)return {tipo:'ar',velocidade:vel[1]};
      if(modo)return {tipo:'ar',modo:modo[1]};
      return ligar?{tipo:'ar',mudanca:{ligado:true}}:{tipo:'ar',foco:true};
    }
    if(v?.u==='%'||v&&palavraLuz){
      if(v.n>100)return {erro:'O brilho vai de 0 a 100%.'};
      return {tipo:'luz',mudanca:{brilho:v.n}};
    }
    if(v)return {erro:parecidos(semNome,casa).length&&!achados.length?'Não encontrei "'+semNome.replace(/^(abrir|ver|mostrar) (a |o )?/,'')+'" nesta casa.':'Diga se '+v.n+' é por cento de luz ou graus do ar.'};
    if(cor)return {tipo:'luz',mudanca:{cor:CORES[cor]},cor};
    if(desligar&&/\btudo\b/.test(semNome))return {tipo:'tudo'};
    if(ligar||desligar)return {tipo:'luz',mudanca:{ligado:!desligar}};
    return palavraLuz?{tipo:'luz',foco:true}:null;
  })();
  if(quer?.erro)return erro(quer.erro);

  const serve=(d,q)=>q.tipo==='luz'?ILUMINA.has(d.tipo)&&(!q.mudanca?.cor||capacidades(d).cor)||false:q.tipo==='tudo'?true:d.tipo===q.tipo;
  const montar=(id,q,aparelhos=null)=>{
    const a=casa.ambientes.find(x=>x.id===id);
    if(!q)return {acao:'abrir',ambiente:id};
    let l=(aparelhos||casa.dispositivos.filter(d=>d.ambiente===id)).filter(d=>q.tipo==='tudo'?['luz','dimmer','ar','tv','som','ventilador'].includes(d.tipo):serve(d,q));
    const nome={luz:q.mudanca?.cor?'luz com cor':'luz',ar:'ar-condicionado',tv:'TV',cortina:'cortina',tudo:'aparelho'}[q.tipo];
    if(!l.length)return erro(a.nome+' não tem '+nome+(['luz','ar'].includes(q.tipo)?' vinculado':' vinculada').replace('vinculado',q.tipo==='luz'?'vinculada':'vinculado')+' na planta.');
    if(q.foco)return {acao:'abrir',ambiente:id,foco:q.tipo};
    if(q.tipo==='tudo')return {acao:'ajustar',ambiente:id,passos:l.map(d=>({dispositivo:d.id,mudanca:{ligado:false}}))};
    if(l.length>1&&q.tipo!=='luz')return escolher('Qual deles em '+a.nome+'?',l.map(d=>({texto:d.nome,intencao:montar(id,q,[d])})));
    const passos=[];
    for(const d of l){
      let m=q.mudanca;
      if(q.velocidade||q.modo){
        const k=q.velocidade?'velocidade':'modo',x=(capacidades(d)[k==='modo'?'modos':'velocidades']||[]).find(o=>(q[k]).test(normal(o)));
        if(!x)return erro(d.nome+' não tem '+(k==='modo'?'esse modo.':'essa velocidade.'));
        m={[k]:x};
      }
      passos.push({dispositivo:d.id,mudanca:m});
    }
    return {acao:'ajustar',ambiente:id,passos};
  };
  if(alvos.length>1)return escolher('Qual deles?',alvos.map(d=>({texto:d.nome+' · '+nomeCompleto(casa,casa.ambientes.find(a=>a.id===d.ambiente)),intencao:montar(d.ambiente,quer,[d])})));
  if(amb)return montar(amb,quer&&alvos.length&&quer.tipo==='luz'&&!ILUMINA.has(alvos[0].tipo)?{...quer,tipo:alvos[0].tipo}:quer,alvos.length&&quer?.tipo!=='tudo'?alvos:null);
  if(achados.length===1){
    const l=achados[0].ids;
    return escolher('Qual deles?',l.map(id=>({texto:nomeCompleto(casa,casa.ambientes.find(a=>a.id===id)),intencao:montar(id,quer)})));
  }
  const par=parecidos(semNome,casa);
  if(par.length){
    const uteis=quer?par.filter(a=>montar(a.id,quer).acao!=='erro'):par;
    if(uteis.length===1)return montar(uteis[0].id,quer);
    const l=uteis.length?uteis:par;
    return escolher('Qual deles?',l.map(a=>({texto:nomeCompleto(casa,a),intencao:montar(a.id,quer)})));
  }
  if(!quer)return erro(abrir?'Não encontrei esse ambiente nesta casa.':'Não entendi. Diga o ambiente, por exemplo "abrir '+(casa.ambientes[0]?.nome||'sala')+'".');
  // Sem ambiente citado: o que está aberto, ou o único que tem o aparelho. Um lugar desconhecido nunca cai no aberto.
  const estranho=/\b(?:da|do|na|no) (?!tv|ar\b|luz|cor|cortina|modo|brilho|temperatura|casa)([a-z]{3,})/.test(semNome);
  if(estranho)return erro('Não encontrei esse ambiente nesta casa.');
  if(atual&&casa.ambientes.some(a=>a.id===atual))return montar(atual,quer);
  const com=casa.ambientes.filter(a=>montar(a.id,quer).acao!=='erro');
  if(com.length===1)return montar(com[0].id,quer);
  return com.length?escolher('Em qual ambiente?',com.map(a=>({texto:nomeCompleto(casa,a),intencao:montar(a.id,quer)}))):erro('Esta casa não tem esse aparelho na planta.');
}
