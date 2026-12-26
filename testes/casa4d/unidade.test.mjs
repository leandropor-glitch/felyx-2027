// node --test testes/casa4d/unidade.test.mjs · CASA_REF=/caminho/casa-referencia.json liga o aceite da casa de 22 áreas.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {webcrypto,createHash} from 'node:crypto';
import {validar,vincularCatalogo,limpar,mesclar,garantirVistas,areaNaVista,ambienteEm,projecao,centro,dentro} from '../../app-assets/casa4d/modelo.mjs';
import {interpretar} from '../../app-assets/casa4d/resolvedor.mjs';
import {garantirCenas,planoDaCena} from '../../app-assets/casa4d/cenas.mjs';
import {executar,inicial} from '../../app-assets/casa4d/executor.mjs';
import {casaExemplo,casaDoCatalogo,migrarLegado} from '../../app-assets/casa4d/exemplo.mjs';
import {criarGuarda,servidor,associacoesAntigas} from '../../app-assets/casa4d/guarda.mjs';
import {criarTratador,armazemMemoria} from '../../servidor/casa4d-v1.mjs';
const AR={temperatura:{min:17,max:30,passo:1},modos:['COOL','AUTO'],velocidades:['LOW','HIGH']};
const cat={escopo:'e1',itens:[
 {id:'a1',nome:'Luz teto',tipo:'dimmer',comodo:'Quarto',acoes:['controle','ligar','desligar'],capacidades:{brilho:true}},
 {id:'a2',nome:'Luz teto',tipo:'luz',comodo:'Escritório',acoes:['ligar','desligar']},
 {id:'a3',nome:'Ar',tipo:'ar',comodo:'Quarto',acoes:['controle','ligar','desligar'],capacidades:AR},
 {id:'c1',nome:'Cinema da casa',tipo:'cena',comodo:'Sala',acoes:['executar']},
 {id:'a4',nome:'TV sala',tipo:'tv',comodo:'Sala',acoes:['ligar','desligar']}]};
const montar=c=>garantirCenas(garantirVistas(vincularCatalogo(c,cat).casa));
const segunda=()=>montar(casaDoCatalogo('c2',cat));
const falso=(r={})=>{const l=[];return {l,escopo:'e1',casa:{executar:async p=>(l.push(p),r[p.id]?.(p)||{ok:true,confirmado:true,enviado:true}),ajustar:async p=>(l.push(p),r[p.id]?.(p)||{ok:true,confirmado:true,enviado:true,estado:{ligado:true,[p.op]:p.valor}})}}};

test('casa montada pelos cômodos reais não é a de 22 áreas e é válida',()=>{
  const c=segunda();assert.deepEqual(validar(limpar(c)),[]);assert.equal(c.ambientes.length,3);assert.equal(c.pavimentos[0].vistas.superior.esquema,true);
  assert.ok(c.dispositivos.every(d=>d.alvo),'nenhum aparelho inventado');
});
test('exemplo do app é válido e cada área abre o mesmo ambiente nas duas vistas',()=>{
  const c=casaExemplo('x');assert.deepEqual(validar(c),[]);
  for(const a of c.ambientes)for(const v of ['perspectiva','superior'])assert.equal(ambienteEm(c,'pav-1',v,areaNaVista(c,a,v).c)?.id,a.id,a.nome+' '+v);
});
test('perspectiva gerada mantém ordem, entrada na frente e volta ao mesmo ponto',()=>{
  const j=projecao({w:1000,h:1500});for(const p of [[0,0],[1000,1500],[333,777]]){const q=j.inverso(j.ponto(p));assert.ok(Math.hypot(q[0]-p[0],q[1]-p[1])<1e-6)}
  assert.ok(j.ponto([0,1500])[1]>j.ponto([0,0])[1]);
});
test('homônimos: nada é vinculado no palpite, a escolha manual fica e o texto pergunta',()=>{
  const c=casaExemplo('x');c.ambientes.push({...structuredClone(c.ambientes[3]),id:'q2'});c.ambientes[3].nome=c.ambientes.at(-1).nome='Quarto';
  let r=vincularCatalogo(c,cat);assert.equal(r.pendentes.filter(p=>p.comodo==='Quarto').length,2);
  assert.equal(interpretar('abrir quarto',{casa:r.casa}).acao,'escolher');
  r.casa.dispositivos.find(d=>d.alvo?.id==='a1').ambiente='q2';
  r=vincularCatalogo(limpar(r.casa),cat);assert.equal(r.casa.dispositivos.find(d=>d.alvo?.id==='a1').ambiente,'q2');
});
test('renomear ambiente não perde vínculo nem cria aparelho repetido',()=>{
  const c=segunda();c.ambientes[0].nome='Dormitório do João';delete c.ambientes[0].comodos;
  const r=vincularCatalogo(limpar(c),cat);assert.equal(r.casa.dispositivos.filter(d=>d.alvo.id==='a1').length,1);assert.equal(r.casa.dispositivos.find(d=>d.alvo.id==='a1').ambiente,c.ambientes[0].id);
});
test('aparelho que saiu da casa fica guardado, sem comando',async()=>{
  const c=segunda(),r=vincularCatalogo(limpar(c),{...cat,itens:cat.itens.slice(1)}).casa,f=falso();
  const x=await executar({passos:[{dispositivo:'real-dimmer-a1',mudanca:{ligado:true}}],casa:r,estados:new Map(),api:f});
  assert.equal(x.situacao,'falha');assert.equal(f.l.length,0);
});
test('segurança não entra na planta nem pelo texto',()=>{
  const c=vincularCatalogo(casaDoCatalogo('s',cat),{itens:[{id:'f',nome:'Fechadura',tipo:'lock',comodo:'Sala',acoes:['ligar']}]}).casa;
  assert.ok(!c.dispositivos.length);for(const f of ['abrir a porta da sala','desligar o alarme','abrir fechadura'])assert.equal(interpretar(f,{casa:segunda()}).acao,'erro');
});
test('real: brilho e temperatura só mudam com leitura; o estado começa desconhecido',async()=>{
  const c=segunda(),e=new Map(),f=falso();assert.deepEqual(inicial(c.dispositivos[0]),{fonte:'sem leitura'});
  let r=await executar({...interpretar('luz do quarto a 50%',{casa:c}),casa:c,estados:e,api:f});
  assert.deepEqual([r.situacao,r.confirmado,e.get('real-dimmer-a1').brilho,f.l[0].op,f.l[0].valor],['completo',true,50,'brilho',50]);
  r=await executar({...interpretar('ar do quarto a 23 graus',{casa:c}),casa:c,estados:e,api:falso({a3:()=>({ok:true,confirmado:false,enviado:true})})});
  assert.equal(r.confirmado,false);assert.equal(e.get('real-ar-a3').temperatura,undefined);assert.match(r.mensagem,/confirma/);
  r=await executar({...interpretar('ar do quarto a 16 graus',{casa:c}),casa:c,estados:e,api:f});assert.equal(r.situacao,'falha');assert.match(r.mensagem,/17 a 30/);
});
test('real: sem dimmer recusa percentual; sem cor recusa cor',async()=>{
  const c=segunda();assert.equal(interpretar('escritório azul',{casa:c}).acao,'erro');
  const r=await executar({...interpretar('luz do escritório a 40%',{casa:c}),casa:c,estados:new Map(),api:falso()});assert.match(r.mensagem,/sem dimmer/);
});
test('falha parcial, desconexão e troca de casa no meio',async()=>{
  const c=segunda(),pl=planoDaCena(c,c.cenas.find(x=>x.id==='apagar'));assert.equal(pl.passos.length,4);
  let r=await executar({...pl,casa:c,estados:new Map(),api:falso({a3:()=>{throw Error('rede')}})});
  assert.equal(r.situacao,'parcial');assert.match(r.mensagem,/3 de 4.*Ar/);
  r=await executar({...pl,casa:c,estados:new Map(),api:null});assert.equal(r.situacao,'falha');assert.match(r.mensagem,/desconectada/);
  let n=0;const f=falso();r=await executar({...pl,casa:c,estados:new Map(),api:f,vigente:()=>n++<2});assert.equal(f.l.length,2);assert.equal(r.situacao,'parcial');
});
test('escopo configurado limita a cena geral, e tomada comum só entra se incluída',()=>{
  const c=segunda(),q=c.dispositivos[0].ambiente;c.escopos={apagar:{ambientes:[q]}};
  assert.ok(planoDaCena(c,c.cenas.find(x=>x.id==='apagar')).passos.every(p=>c.dispositivos.find(d=>d.id===p.dispositivo).ambiente===q));
  c.dispositivos.push({id:'t',tipo:'switch',nome:'Tomada da geladeira',ambiente:q,alvo:{id:'t',tipo:'switch'}});
  const s={id:'apagar',escopo:'geral',acoes:[{dispositivo:'t',estado:{ligado:false}}]};
  assert.equal(planoDaCena(c,s).passos.length,0);c.escopos.apagar.incluir=['t'];assert.equal(planoDaCena(c,s).passos.length,1);
});
test('Boa noite padrão não mexe em ar nem na luz do quarto',()=>{
  const c=segunda(),p=planoDaCena(c,c.cenas.find(x=>x.id==='noite')).passos.map(x=>x.dispositivo);assert.ok(!p.includes('real-dimmer-a1')&&!p.includes('real-ar-a3')&&p.includes('real-tv-a4'));
});
test('TV por infravermelho: associação a cena executa a cena e não afirma o estado',async()=>{
  const c=casaExemplo('x'),f=falso(),d=c.dispositivos.find(d=>d.id==='ex-tv-sala'),e=new Map();d.comandos={ligar:{id:'c1',tipo:'cena',acao:'executar'}};
  const r=await executar({...interpretar('ligar a tv da sala',{casa:c}),casa:c,estados:e,api:f});
  assert.deepEqual(f.l,[{escopo:'e1',id:'c1',tipo:'cena',acao:'executar'}]);assert.equal(r.confirmado,false);assert.equal(e.get(d.id).ligado,undefined);
});
test('recusas do resolvedor',()=>{
  const c=segunda();for(const f of ['não acender a luz do quarto','quarto e escritório a 20%','luz do quarto a 1,5%','luz do quarto a 300%','luz do porão','luz do quarto 20% 30%','','luz do quarto a -5%'])assert.equal(interpretar(f,{casa:c}).acao,'erro',f);
});
test('planta antiga do cliente é migrada com nomes e pontos',()=>{
  const c=migrarLegado('m',{comodos:[{id:'sala',nome:'Sala',pos:{x:25,y:50}},{id:'local-1',nome:'Ateliê'}]},{w:800,h:600},'abc');
  assert.deepEqual(validar(c),[]);assert.deepEqual(c.ambientes[0].vistas.superior.c,[200,300]);assert.equal(c.ambientes[1].nome,'Ateliê');
});
test('associações antigas voltam pelo mesmo hash',async()=>{
  const h=(...d)=>createHash('sha256').update(JSON.stringify(d)).digest('hex'),o='origem';
  const k='vinci.4d.associacao.v1.'+h('e1',o,'tv-sala','tv','sala'),m={[k]:JSON.stringify({unica:false,alvos:{ligar:h('e1','cena','c1'),desligar:'nao-existe'}})};
  assert.deepEqual(await associacoesAntigas(o,cat,{getItem:x=>m[x]||null}),{'ex-tv-sala':{ligar:{id:'c1',tipo:'cena',acao:'executar',nome:'Cinema da casa'}}});
});
/* Dois telefones, mesma conta e casa, com o tratador do servidor. */
function nuvem(){
  const t=criarTratador({armazem:armazemMemoria(),autorizar:async(k,e)=>k==='tA'&&e==='casa1'?{dono:'A'}:k==='tB'&&e==='casa1'?{dono:'B'}:null});let rede=true;
  return {liga:v=>{rede=v},buscar:async(u,o)=>{if(!rede)throw Error('sem rede');const r=await t(JSON.parse(o.body));return {json:async()=>r}}};
}
function fone(n,tk='tA'){
  const m=new Map(),im=new Map(),s=[];
  const loja={ler:async k=>structuredClone(m.get(k)),gravar:async(k,v)=>{m.set(k,structuredClone(v))},imagem:async k=>im.get(k),guardarImagem:async(k,v)=>{im.set(k,v)}};
  return {s,im,g:criarGuarda({chave:'k',loja,remoto:servidor({url:'x',token:()=>tk,produto:'felyx',estrutura:'casa1',buscar:n.buscar}),aoSituar:x=>s.push(x)})};
}
test('novo vínculo em outro telefone traz planta, imagem, cenas e vínculos; outra conta não vê',async()=>{
  const n=nuvem(),a=fone(n),b=fone(n),x=fone(n,'tB'),c=segunda(),dados=new Uint8Array([1,2,3]).buffer,h=createHash('sha256').update(new Uint8Array(dados)).digest('hex');
  c.pavimentos[0].vistas.superior.imagem=h;a.im.set(h,{tipo:'image/png',dados});c.cenas.push({id:'n1',nome:'Leitura',escopo:c.ambientes[0].id,acoes:[]});
  await a.g.abrir();await a.g.salvar(c);await a.g.sincronizar();assert.equal(a.s.at(-1).situacao,'conta');
  await b.g.abrir();await b.g.sincronizar();const r=b.s.at(-1).casa;assert.ok(r.cenas.some(s=>s.nome==='Leitura'));assert.equal(r.dispositivos[0].alvo.id,'a1');assert.deepEqual(new Uint8Array(b.im.get(h).dados),new Uint8Array([1,2,3]));
  await x.g.abrir();await x.g.sincronizar();assert.equal(x.s.at(-1).casa,undefined);
});
test('edições em paralelo e sem rede se juntam; o mesmo campo vira conflito informado',async()=>{
  const n=nuvem(),a=fone(n),b=fone(n);await a.g.abrir();await a.g.salvar(segunda());await a.g.sincronizar();await b.g.abrir();await b.g.sincronizar();
  n.liga(false);const ca=structuredClone(a.g.registro().casa);ca.ambientes[0].nome='Quarto do João';ca.ambientes[1].nome='Office';await a.g.salvar(ca);await a.g.sincronizar();assert.equal(a.s.at(-1).situacao,'offline');
  n.liga(true);const cb=structuredClone(b.g.registro().casa);cb.ambientes[1].nome='Estúdio';cb.ambientes[2].medida={texto:'4 × 5 m',origem:'informada'};await b.g.salvar(cb);await b.g.sincronizar();
  await a.g.sincronizar();const r=a.g.registro().casa.ambientes;assert.deepEqual([r[0].nome,r[1].nome,r[2].medida.texto],['Quarto do João','Estúdio','4 × 5 m']);assert.equal(a.s.at(-1).conflitos.length,1);assert.equal(a.g.registro().pendente,null);
});
test('servidor que não conhece casa4d-v1: só lê, nunca grava, e diz que ficou no aparelho',async()=>{
  const p=[],n={buscar:async(u,o)=>{p.push(JSON.parse(o.body).acao);return {json:async()=>({ok:true,versao:1})}}},a=fone(n);
  await a.g.abrir();await a.g.salvar(segunda());await a.g.sincronizar();assert.deepEqual(p,['ler']);assert.equal(a.s.at(-1).situacao,'aparelho');
});
test('servidor recusa casa inválida, imagem trocada e sessão sem permissão',async()=>{
  const t=criarTratador({armazem:armazemMemoria(),autorizar:async k=>k==='ok'?{dono:'A'}:null}),b={tipo:'casa4d-v1',produto:'felyx',estrutura:'c',token:'ok'};
  assert.equal((await t({...b,token:'x',acao:'ler'})).erro,'sem_permissao');assert.equal((await t({...b,acao:'salvar',edicao:'1',casa:{}})).erro,'casa_invalida');
  assert.equal((await t({...b,acao:'imagem-salvar',mime:'image/png',dados:'AA==',sha:'0'})).erro,'imagem_invalida');
});
/* planta.js com ajuste.js e cenas.js de verdade; só a central é falsa. */
async function central({aceita=true,le=true,direto=['brilho']}={}){
  const est={ligado:false,brilho:30},ped=[];const ls=new Map();
  const casa={ok:true,vinculada:true,vinculo_servidor:true,executor:'amazon',conta_id:'k',produto:'felyx',casa_id:'h',vinculo_id:'ponte:h',cenas:[{id:'on',nome:'Luz quarto on',tipo:'CENA',casa_id:'h',comodo:'Quarto'},{id:'off',nome:'Luz quarto off',tipo:'CENA',casa_id:'h',comodo:'Quarto'}],
    aparelhos:[{id:'d1',nome:'Luz',tipo:'LIGHT',casa_id:'h',comodo:'Quarto',acoes:['PowerController','BrightnessController']}],
    casa4d:{ar_dimmer:1,pares:[{aparelho_id:'d1',comodo:'Quarto',cena_on:'on',cena_off:'off',controle:{tipo:'dimmer',voz:['brilho']}}]}};
  const w={console,setTimeout:(f,t)=>setTimeout(f,Math.min(t,t>7000?250:t/40)),clearTimeout,setInterval,clearInterval,Date,TextEncoder,crypto:webcrypto,AbortController,SESSAO:'s',
    localStorage:{getItem:k=>ls.get(k)??null,setItem:(k,v)=>ls.set(k,v)},document:{documentElement:{dataset:{produto2027:'felyx'}},getElementById:()=>null},
    fetch:async(u,o)=>{const p=JSON.parse(o.body);let r=casa;if(p.acao!=='casa')ped.push(p);
      if(p.acao==='estados')r={ok:true,casa_id:'h',vinculo_id:'ponte:h',aparelho_id:'d1',fonte:'amazon',lido_em:le?new Date().toISOString():null,...est};
      if(p.acao==='comando'){if(aceita)est.ligado=p.alvo_id==='on';r={ok:true,confirmado:true}}
      if(p.acao==='ajuste_casa'){if(aceita)est.brilho=p.valor;r={ok:true,enviado:true}}
      return {ok:true,status:200,json:async()=>structuredClone(r)}}};
  w.window=w;const st={verified:true,structureId:'ponte:h',accountId:'k'},inv=()=>({structureId:'ponte:h',accountId:'k',dispositivos:[{id:'d1',nome:'Luz',tipo:'light',comodo:'Quarto',liga_desliga:true,ajuste_direto:direto,acoes:['PowerController','BrightnessController']}],cenas:casa.cenas});
  Object.assign(w,{VinciGoogleHouseBridge:{getState:()=>st,getInventory:inv},VinciGoogleHouseOwner:()=>'dono',VinciGoogleHouseAllowed:()=>true,VinciGoogleHousePermittedTile:()=>true,VinciGoogleHouse:{sameIdentity:()=>true},VinciCasaServidor:{ativo:()=>true}});
  vm.createContext(w);for(const f of ['ajuste','cenas','planta'])vm.runInContext(fs.readFileSync(new URL('../../app-assets/ar-dimmer/'+f+'.js',import.meta.url),'utf8'),w);
  w.VinciAjuste.ligarPlanta('felyx',()=>[{googleDeviceId:'d1',n:'Luz',s:'Quarto'},...['on','off'].map(i=>({googleSceneId:i,n:'Luz quarto '+i,s:'Quarto'}))],()=>{});
  const c=await w.VinciPlantaCasa.catalogo();return {c,ped,est,api:w.VinciPlantaCasa};
}
const pedir=(x,o)=>x.api.ajustar({escopo:x.c.escopo,id:'d1',tipo:'dimmer',...o});
test('ajustar: liga, manda 50% uma vez e só confirma com a leitura do aparelho',async()=>{
  const x=await central();assert.equal(x.c.itens.find(i=>i.id==='d1').capacidades.brilho,true);
  const r=await pedir(x,{op:'brilho',valor:50});assert.deepEqual([r.ok,r.confirmado,r.estado.brilho],[true,true,50],JSON.stringify(r));
  assert.equal(x.ped.filter(p=>p.acao==='ajuste_casa').length,1);
});
test('ajustar: aparelho que não responde não vira sucesso',async()=>{
  const x=await central({aceita:false}),r=await pedir(x,{op:'brilho',valor:50});assert.equal(r.ok,false);assert.equal(r.confirmado,false);
  const s=await central({le:false}),q=await pedir(s,{op:'brilho',valor:50});assert.equal(q.ok,false);assert.ok(!s.ped.some(p=>p.acao!=='estados'));
});
test('ajustar: escopo errado e operação livre são recusados antes da rede',async()=>{
  const x=await central();await assert.rejects(pedir(x,{op:'brilho',valor:50,escopo:'outro'}));await assert.rejects(pedir(x,{op:'abrir',valor:1}));assert.equal(x.ped.length,0);
});
test('central que não liberou o percentual: a planta não oferece o dimmer',async()=>{
  const x=await central({direto:[]});assert.equal(x.c.itens.find(i=>i.id==='d1').capacidades.brilho,false);
  const v=vincularCatalogo(casaDoCatalogo('z',x.c),x.c).casa,r=await executar({...interpretar('luz do quarto a 50%',{casa:v}),casa:v,estados:new Map(),api:falso()});
  assert.match(r.mensagem,/controle completo/);
});
const REF=process.env.CASA_REF;
test('aceite: casa de referência com 22 áreas',{skip:!REF},async()=>{
  const c=JSON.parse(fs.readFileSync(REF)),e=new Map(),v=id=>e.get(id);assert.deepEqual(validar(c),[]);assert.equal(c.ambientes.length,22);
  for(const a of c.ambientes){for(const p of ['perspectiva','superior'])assert.equal(ambienteEm(c,'terreo',p,areaNaVista(c,a,p).c)?.id,a.id,a.nome+' '+p);
    assert.equal(interpretar('abrir '+a.nome,{casa:c}).ambiente,a.id,a.nome);
    const s=c.cenas.find(x=>x.escopo===a.id);assert.ok(s&&c.dispositivos.some(d=>d.ambiente===a.id&&d.tipo==='dimmer'))}
  const f=async t=>{const i=interpretar(t,{casa:c});return i.acao==='cena'?executar({...planoDaCena(c,c.cenas.find(x=>x.id===i.cena)),casa:c,estados:e}):executar({...i,casa:c,estados:e})};
  assert.equal(interpretar('abrir suíte 2',{casa:c}).ambiente,'suite2');
  await f('luz da mesa de jantar a 50%');assert.equal(v('luz-jantar').brilho,50);
  await f('ar da sala a 23 graus');assert.deepEqual([v('ar-sala').temperatura,v('ar-sala').ligado],[23,true]);
  await f('piscina azul');assert.equal(v('luz-piscina').cor,'#2f7bff');
  const r=await f('cinema');assert.ok(r.simulado);assert.deepEqual([v('cortina-sala').aberta,v('tv-sala').ligado,v('luz-sala').brilho,v('luz-jantar').brilho,v('luz-cozinha').ligado,v('luz-cafe').ligado],[false,true,12,5,false,false]);
  await f('apagar tudo');assert.ok(c.dispositivos.filter(d=>d.tipo!=='cortina').every(d=>!v(d.id).ligado));
});
