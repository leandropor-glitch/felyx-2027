/* Casa 4D · casas de partida: a planta de exemplo do app, a casa montada pelos cômodos reais e a planta antiga do cliente. */
import {FORMATO,normal,casaVazia,centro} from './modelo.mjs';
import {ILUMINA} from './modelo.mjs';
const R=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const SALAS=[
 ['suite','Suíte','Íntimo',[[365,30],[805,50],[800,290],[690,285],[690,275],[345,262],[330,200]],R(280,0,480,250)],
 ['banhoSuite','Banho da suíte','Íntimo',[[812,52],[938,58],[937,297],[803,290]],R(770,0,130,250)],
 ['escritorio','Escritório','Íntimo',[[945,125],[1170,130],[1200,385],[975,375],[940,300]],R(910,70,230,250)],
 ['quarto','Quarto','Íntimo',[[315,272],[690,290],[683,545],[270,520]],R(240,260,400,260)],
 ['circulacao','Corredor','Social',[[692,285],[800,295],[805,520],[795,590],[685,612]],R(650,260,110,260)],
 ['banho','Banho social','Social',[[818,370],[1075,385],[1080,528],[812,515]],R(770,330,250,190)],
 ['servico','Área de serviço','Serviço',[[1080,388],[1205,398],[1215,540],[1082,528]],R(1030,330,110,190)],
 ['varanda','Varanda','Exterior',[[110,262],[290,270],[265,520],[335,600],[285,835],[25,815],[5,780]],R(0,230,230,640)],
 ['sala','Sala de estar','Social',[[270,535],[672,552],[685,612],[760,612],[700,885],[285,840],[335,600],[265,590]],R(240,530,420,340)],
 ['jantar','Jantar','Social',[[760,590],[1090,605],[1088,890],[700,885]],R(670,530,390,340)],
 ['cozinha','Cozinha','Serviço',[[1212,285],[1380,290],[1462,820],[1330,818],[1325,845],[1225,805],[1120,800],[1212,600],[1225,540]],R(1150,200,190,560)],
 ['hall','Hall de entrada','Social',[[1088,890],[1215,885],[1325,845],[1430,905],[1430,945],[1375,965],[1000,915]],R(1070,770,270,130)]];
const APARELHOS=[['luz-sala','luz','Luz da sala','sala',470,690],['luz-jantar','luz','Pendente da varanda','varanda',176,440],['luz-mesa','luz','Luz da mesa','jantar',915,670],
 ['luz-suite','luz','Luz da suíte','suite',430,190],['luz-quarto','luz','Luz do quarto','quarto',470,420],['luz-escr','luz','Luz do escritório','escritorio',1060,260],
 ['luz-banhos','luz','Luz do banho da suíte','banhoSuite',870,200],['luz-banho','luz','Luz do banho social','banho',900,440],['luz-circ','luz','Luz do corredor','circulacao',745,400],
 ['luz-coz','luz','Luz da cozinha','cozinha',1290,520],['luz-hall','luz','Luz do hall','hall',1200,915],['luz-var','luz','Luz da varanda','varanda',130,680],
 ['ar-sala','ar','Ar da sala','sala',610,585],['ar-suite','ar','Ar da suíte','suite',540,70],['ar-quarto','ar','Ar do quarto','quarto',600,310],['ar-escr','ar','Ar do escritório','escritorio',1000,150],
 ['tv-sala','tv','TV da sala','sala',500,570],['cort-var','cortina','Cortina da varanda','varanda',165,290],['cort-suite','cortina','Cortina da suíte','suite',372,140],['cort-quarto','cortina','Cortina do quarto','quarto',318,400],
 ['vent-var','ventilador','Ventilador da varanda','varanda',110,760],['vent-escr','ventilador','Ventilador do escritório','escritorio',1130,330],['som-sala','som','Som da sala','sala',330,760]];
export function casaExemplo(id,imagem='casa-foto.jpg'){
  const acesas=new Set(['luz-sala','luz-mesa','luz-hall','luz-coz']);
  return {formato:FORMATO,id,nome:'Planta de exemplo',exemplo:true,
    pavimentos:[{id:'pav-1',nome:'Pavimento único',vistas:{perspectiva:{w:1536,h:1024,arquivo:imagem},superior:{w:1340,h:900,inferida:true}}}],
    ambientes:SALAS.map(([i,nome,grupo,p,s])=>({id:'ex-'+i,pavimento:'pav-1',nome,grupo,...(i==='circulacao'?{apelidos:['circulação']}:{}),vistas:{perspectiva:{p,c:centro(p)},superior:{p:s,c:centro(s)}}})),
    dispositivos:APARELHOS.map(([i,t,nome,a,x,y])=>({id:'ex-'+i,ambiente:'ex-'+a,tipo:t==='luz'?'dimmer':t,nome,exemplo:true,pos:{perspectiva:[x,y]},
      caps:t==='luz'?{brilho:true,...(i==='luz-sala'?{cor:true,branco:true}:{})}:t==='ar'?{temperatura:{min:16,max:30,passo:1},modos:['Frio','Ventilação','Auto'],velocidades:['Auto','Fraca','Média','Forte','Silenciosa']}:t==='ventilador'?{velocidades:['1','2','3']}:{},
      ...(acesas.has(i)?{inicial:{ligado:true,brilho:80}}:{})})),cenas:[]};
}
/* Esquema provisório com os cômodos que a casa vinculada já tem. Medida e posição não são conhecidas e não são afirmadas. */
export function casaDoCatalogo(id,catalogo,nome='Minha casa'){
  const c=casaVazia(id,nome),nomes=[];
  for(const i of catalogo?.itens||[]){const n=String(i.comodo||'').trim();if(n&&!nomes.some(x=>normal(x)===normal(n)))nomes.push(n)}
  if(!nomes.length)return null;
  const col=nomes.length<3?nomes.length:Math.ceil(Math.sqrt(nomes.length*.75)),lin=Math.ceil(nomes.length/col),L=300,A=240;
  c.pavimentos[0].vistas.superior={w:col*L+40,h:lin*A+40,inferida:true,esquema:true};
  nomes.forEach((n,i)=>{
    const l=Math.floor(i/col),naLinha=l===lin-1?nomes.length-l*col:col,w=col*L/naLinha,p=R(20+(i%col)*w,20+l*A,w,A),k=normal(n);
    c.ambientes.push({id:'amb-'+k.replace(/ /g,'-')+'-'+i,pavimento:'pav-1',nome:n,comodos:[n],
      grupo:/suite|quarto|closet/.test(k)?'Íntimo':/servico|lavander|despensa/.test(k)?'Serviço':/jardim|quintal|varanda|piscina|garagem|gourmet|terraco/.test(k)?'Exterior':'Social',
      vistas:{superior:{p,c:centro(p)}}});
  });
  return c;
}
/* Planta que o cliente já tinha enviado (vinci-planta-v1): imagem, nomes, pontos e posições continuam. O registro antigo não é apagado. */
export function migrarLegado(id,legado,medidas,sha){
  const c=casaVazia(id),v={w:medidas.w,h:medidas.h,imagem:sha};
  c.pavimentos[0].vistas.superior=v;c.origem='vinci-planta-v1';
  const no=(x,y)=>[Math.max(0,Math.min(1,x))*v.w,Math.max(0,Math.min(1,y))*v.h];
  legado.comodos.forEach((k,i)=>{
    if(!k.nome)return;
    c.ambientes.push({id:'leg-'+k.id,pavimento:'pav-1',nome:k.nome,grupo:/suite|quarto/.test(normal(k.nome))?'Íntimo':'Social',
      vistas:k.pos?{superior:{c:no(k.pos.x/100,k.pos.y/100)}}:{}});
  });
  c.posicoesAntigas=legado.posicoes||{};
  return c;
}
export {ILUMINA};
