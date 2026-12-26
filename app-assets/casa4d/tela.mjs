/* Casa 4D interativa · tela. Toque, zoom, arraste, busca, ficha por ambiente, cenas, edição e comando de texto.
   A voz do Felyx e da Leda entra pelo mesmo resolvedor, em window.VinciPlantaInterna. */
import {validar,normal,novoId,capacidades,TIPOS,ILUMINA,GRUPOS,areaNaVista,pontoNaVista,ambienteEm,garantirVistas,vincularCatalogo,limpar,centro,caixa,dentro,area} from './modelo.mjs';
import {interpretar,nomeCompleto} from './resolvedor.mjs';
import {garantirCenas,planoDaCena,gerarGerais} from './cenas.mjs';
import {executar,inicial,simulado} from './executor.mjs';
import {criarGuarda,servidor,local,sha,associacoesAntigas} from './guarda.mjs';
import {casaExemplo,casaDoCatalogo,migrarLegado} from './exemplo.mjs';
import {desenhar} from './desenho.mjs';

const NS='http://www.w3.org/2000/svg';
const I={busca:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',dia:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 noite:'<path d="M20 15A8 8 0 1 1 9 4a7 7 0 0 0 11 11z"/>',editar:'<path d="M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1z"/>',mais:'<path d="M12 5v14M5 12h14"/>',menos:'<path d="M5 12h14"/>',
 caber:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',fechar:'<path d="M6 6l12 12M18 6 6 18"/>',enviar:'<path d="M5 12h14M13 6l6 6-6 6"/>',voltar:'<path d="M15 5l-7 7 7 7"/>',
 luz:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',ar:'<path d="M12 2v20M4.9 6l14.2 12M19.1 6 4.9 18"/>',tv:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
 cortina:'<path d="M3 3h18M5 3v18M19 3v18M5 3c3 4 3 14 0 18M19 3c-3 4-3 14 0 18"/>',som:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',ventilador:'<circle cx="12" cy="12" r="2"/><path d="M12 10c-1-4 0-7 3-7 2 0 2 3-3 7zM14 12c4-1 7 0 7 3 0 2-3 2-7-3zM12 14c1 4 0 7-3 7-2 0-2-3 3-7zM10 12c-4 1-7 0-7-3 0-2 3-2 7 3z"/>',switch:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M12 7v5"/>'};
I.dimmer=I.luz;
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]||''}</svg>`;
const el=(t,a={},...f)=>{
  const n=document.createElement(t);
  for(const [k,v] of Object.entries(a)){if(v===null||v===undefined||v===false)continue;
    if(k==='html')n.innerHTML=v;else if(k.startsWith('on'))n[k]=v;else if(k==='texto')n.textContent=v;else n.setAttribute(k,v===true?'':v)}
  n.append(...f.flat(9).filter(x=>x!==null&&x!==undefined&&x!==false&&x!==0));return n;
};
const svg=(t,a={},p)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);p?.append(n);return n};
const quantos=n=>n===1?'1 aparelho':n+' aparelhos';
const bt=(texto,onclick,a={})=>el('button',{type:'button',onclick,texto,...a});
const bi=(icone,rotulo,onclick,a={})=>el('button',{type:'button',onclick,html:ico(icone),'aria-label':rotulo,title:rotulo,...a});

/* A identidade vem do app pai, já verificada. Nunca da URL. */
export function vinculo(marca){
  try{
    if(parent===window||parent.document.documentElement.dataset.googleHouse!=='verified'||parent.VinciGoogleHouseAllowed?.()!==true)return null;
    const dono=parent.VinciGoogleHouseOwner?.(),c=parent.VinciGoogleHouseBridge?.getState?.(),id=c?.accountId||c?.email;
    return !dono||dono==='signed-out'||!id||!c.structureId?null:JSON.stringify([marca,dono,id,c.structureId]);
  }catch{return null}
}

export async function iniciar({marca,raiz=document.getElementById('casa4d'),demo=null,foto='casa-foto.jpg'}){
  const origem=demo?'demo':vinculo(marca);
  if(!origem){raiz.replaceChildren(el('p',{class:'c4-vazio',texto:'Abra a aba Casa e conecte sua casa para ver a planta.'}));return null}
  const vigente=()=>!!demo||origem===vinculo(marca);
  const chave=await sha('casa4d-v1:'+origem),guardaTela='vinci-casa4d-tela:'+chave;
  const estados=new Map(),urls=new Map(),historico=[];
  let casa,pendentes=[],api=null,catalogo=null,pav,vista='perspectiva',noite=false,sel=null,modo=null,ficha='nada',ocupado=0,situ='aparelho',ultimaCena=null,fechado=false;
  const cur={x:0,y:0,k:1,base:1};
  const dono=el('div',{class:'c4'});
  /* ---------- moldura ---------- */
  const titulo=el('h1'),status=el('p',{class:'c4-status'});
  const bNoite=bi('noite','Ver à noite',()=>{noite=!noite;pintarVista();lembrar()}),bBusca=bi('busca','Buscar ambiente',()=>abrirBusca()),bEdita=bi('editar','Editar planta',()=>abrirPlanta());
  const topo=el('header',{class:'c4-topo'},el('div',{class:'c4-nome'},titulo,status),el('div',{class:'c4-acoes'},bBusca,bNoite,bEdita));
  const S=svg('svg',{class:'c4-svg',role:'group','aria-label':'Planta interativa'}),G=svg('g',{},S);
  const bP=bt('Perspectiva',()=>trocarVista('perspectiva')),bS=bt('Superior',()=>trocarVista('superior'));
  const segmento=el('div',{class:'c4-seg',role:'group','aria-label':'Vista da planta'},bP,bS);
  const andares=el('div',{class:'c4-seg c4-andar',role:'group','aria-label':'Pavimento'});
  const zoom=el('div',{class:'c4-zoom'},bi('mais','Aproximar',()=>ampliar(1.5)),bi('menos','Afastar',()=>ampliar(1/1.5)),bi('caber','Ver a casa inteira',()=>enquadrar(true)));
  const aviso=el('div',{class:'c4-aviso',role:'status','aria-live':'polite',hidden:true});
  const faixa=el('div',{class:'c4-faixa',hidden:true});
  const palco=el('section',{class:'c4-palco','aria-label':'Planta'},S,el('div',{class:'c4-vistas'},segmento,andares),zoom,aviso,faixa);
  const cenas=el('nav',{class:'c4-cenas','aria-label':'Cenas da casa'});
  const campo=el('input',{id:'c4-comando',type:'text',autocomplete:'off',enterkeyhint:'send',maxlength:'160','aria-label':'Comando da casa',placeholder:'Ex.: luz da sala a 50%'});
  const form=el('form',{class:'c4-comando'},campo,el('button',{type:'submit',html:ico('enviar'),'aria-label':'Enviar comando'}));
  form.onsubmit=async e=>{e.preventDefault();const t=campo.value.trim();if(!t)return;const r=await comandar(t);if(r.ok||r.aberto){campo.value='';campo.blur()}};
  const painel=el('aside',{class:'c4-ficha',hidden:true,tabindex:'-1','aria-label':'Detalhes'});
  dono.append(topo,palco,el('footer',{class:'c4-pe'},cenas,form),painel);raiz.replaceChildren(dono);

  /* ---------- avisos ---------- */
  let ta;
  function avisar(msg,opcoes=null){
    clearTimeout(ta);aviso.replaceChildren(el('span',{texto:msg}));
    if(opcoes?.length)aviso.append(el('div',{class:'c4-opcoes'},opcoes.map(o=>bt(o.texto,async()=>{aviso.hidden=true;await cumprir(o.intencao)}))),bi('fechar','Fechar opções',()=>{aviso.hidden=true}));
    aviso.toggleAttribute('data-opcoes',!!opcoes?.length);aviso.hidden=!msg;
    if(msg&&!opcoes?.length)ta=setTimeout(()=>{aviso.hidden=true},4200);
  }
  const A=id=>casa.ambientes.find(a=>a.id===id),P=()=>casa.pavimentos.find(p=>p.id===pav);
  const estado=d=>{if(!estados.has(d.id))estados.set(d.id,inicial(d));return estados.get(d.id)};
  /* Aparelho de exemplo some quando a casa tem um real do mesmo tipo no mesmo cômodo. */
  const visivel=d=>d.oculto!==true&&!(d.exemplo&&simulado(d)&&casa.dispositivos.some(o=>o!==d&&o.alvo&&o.ambiente===d.ambiente&&(o.tipo===d.tipo||ILUMINA.has(o.tipo)&&ILUMINA.has(d.tipo))));
  const doAmbiente=id=>casa.dispositivos.filter(d=>d.ambiente===id&&visivel(d));
  const vivo=()=>({...casa,dispositivos:casa.dispositivos.filter(visivel)});
  const temReal=()=>casa.dispositivos.some(d=>!simulado(d)&&visivel(d));
  function lembrar(){
    try{localStorage.setItem(guardaTela,JSON.stringify({vista,noite,sel,pav,sim:[...estados].filter(([id])=>{const d=casa.dispositivos.find(x=>x.id===id);return d&&simulado(d)})}))}catch{}
  }
  /* ---------- palco ---------- */
  const camada={};let vistaAtual=null;
  async function url(v){
    if(v.arquivo)return demo?.imagens?.[v.arquivo]||v.arquivo;
    if(!v.imagem)return null;
    if(!urls.has(v.imagem)){const i=await local.imagem(v.imagem).catch(()=>null);if(!i)return null;urls.set(v.imagem,URL.createObjectURL(new Blob([i.dados],{type:i.tipo})))}
    return urls.get(v.imagem);
  }
  let montagem=0;
  async function montar(){
    const n=++montagem,p=P(),vs=p.vistas;
    if(!vs[vista])vista=vs.perspectiva?'perspectiva':'superior';
    const v=vs[vista];vistaAtual=v||null;
    const u=v?await url(v):null;if(n!==montagem)return;
    G.replaceChildren();if(!v){estadoVazio();return}
    camada.base=svg('g',{class:'c4-base'},G);
    // Sem imagem, a planta desenhada continua inteira e tocável.
    const desenhoSeguro=()=>{camada.base.innerHTML=desenhar(casa,p,v.gerada?'perspectiva':vista==='perspectiva'?'perspectiva':'superior')};
    if(u){const im=svg('image',{width:v.w,height:v.h,preserveAspectRatio:'none'},camada.base);im.setAttribute('href',u);
      im.addEventListener('error',()=>{if(vs.superior&&casa.ambientes.some(a=>a.vistas?.superior?.p)){delete vs.perspectiva;garantirVistas(casa);montar().then(()=>enquadrar());avisar('A imagem não abriu. Mostrando a planta desenhada.')}},{once:true});
    }else if(v.imagem)camada.base.innerHTML=`<rect width="${v.w}" height="${v.h}" fill="#cfc9bd"/>`;
    else desenhoSeguro();
    camada.breu=svg('rect',{class:'c4-breu',width:v.w,height:v.h},G);
    camada.luz=svg('g',{class:'c4-luz'},G);camada.areas=svg('g',{},G);camada.pinos=svg('g',{},G);camada.risco=svg('g',{class:'c4-risco'},G);
    for(const a of [...casa.ambientes].filter(a=>a.pavimento===pav).sort((x,y)=>area(areaNaVista(casa,y,vista)?.p||[[0,0]])-area(areaNaVista(casa,x,vista)?.p||[[0,0]]))){
      const q=areaNaVista(casa,a,vista);if(!q)continue;
      const g=svg('g',{class:'c4-amb','data-id':a.id,role:'button',tabindex:'0','aria-label':'Abrir '+nomeCompleto(casa,a)},q.p?camada.areas:camada.pinos);
      if(q.p)svg('polygon',{points:q.p.map(t=>t.join(',')).join(' ')},g);
      const c=q.c||centro(q.p),pin=svg('g',{class:'c4-pino','data-x':c[0],'data-y':c[1],'data-largo':q.p?caixa(q.p).w:'9999','data-id':a.id},camada.pinos);
      svg('circle',{r:q.p?5:9},pin);const t=svg('text',{y:q.p?4:28,'text-anchor':'middle'},pin);t.textContent=a.nome;
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abrirAmbiente(a.id)}});
    }
    pintar();transformar();
    document.documentElement.dataset.plantaVisivel='1';
    window.frameElement?.dispatchEvent(new Event('vinci-planta-visivel'));
  }
  function estadoVazio(){
    vistaAtual=null;document.documentElement.dataset.plantaVisivel='1';window.frameElement?.dispatchEvent(new Event('vinci-planta-visivel'));abrirPlanta();
  }
  function pintarVista(){
    dono.dataset.noite=noite?'1':'0';bNoite.innerHTML=ico(noite?'dia':'noite');
    const r=noite?'Ver de dia':'Ver à noite';bNoite.setAttribute('aria-label',r);bNoite.title=r;bNoite.setAttribute('aria-pressed',String(noite));
    bP.setAttribute('aria-pressed',String(vista==='perspectiva'));bS.setAttribute('aria-pressed',String(vista==='superior'));
    const vs=P().vistas;segmento.hidden=!(vs.perspectiva&&vs.superior);
    andares.hidden=casa.pavimentos.length<2;
    andares.replaceChildren(...casa.pavimentos.map(p=>bt(p.nome,()=>trocarPavimento(p.id),{'aria-pressed':String(p.id===pav)})));
  }
  /* Luz desenhada só com estado conhecido: simulado ou lido do aparelho. */
  function pintar(){
    if(!camada.luz)return;
    camada.luz.replaceChildren();
    for(const d of casa.dispositivos){
      if(!ILUMINA.has(d.tipo)||!visivel(d))continue;
      const a=A(d.ambiente),e=estado(d);if(!a||a.pavimento!==pav||!e.ligado)continue;
      const q=areaNaVista(casa,a,vista),c=pontoNaVista(casa,d,vista);if(!c)continue;
      const b=q?.p?caixa(q.p):{w:vistaAtual.w*.18,h:vistaAtual.w*.18},f=(e.brilho??100)/100,cor=/^#[0-9a-f]{6}$/i.test(e.cor||'')?e.cor:'#ffd9a0',id='c4g-'+camada.luz.childElementCount;
      const gr=svg('radialGradient',{id},camada.luz);for(const [o,op] of [[0,.95],[.4,.5],[1,0]])svg('stop',{offset:o,'stop-color':cor,'stop-opacity':op},gr);
      svg('ellipse',{cx:c[0],cy:c[1],rx:Math.max(36,Math.min(b.w*.75,vistaAtual.w*.26)),ry:Math.max(30,Math.min(b.h*.7,vistaAtual.w*.24)),fill:`url(#${id})`,opacity:(.2+.8*f)*(noite?1:.42)},camada.luz);
    }
    for(const g of camada.areas.children)g.classList.toggle('sel',g.dataset.id===sel);
    for(const g of camada.pinos.children){g.classList.toggle('sel',g.dataset.id===sel);
      g.classList.toggle('acesa',doAmbiente(g.dataset.id).some(d=>ILUMINA.has(d.tipo)&&estado(d).ligado===true))}
    status.textContent=textoStatus();
  }
  function textoStatus(){
    if(!demo&&!vigente())return 'Casa desconectada';
    const simul=casa.dispositivos.filter(d=>visivel(d)&&simulado(d)).length,reais=casa.dispositivos.filter(d=>visivel(d)&&!simulado(d)).length;
    const s=reais?reais+(reais===1?' aparelho':' aparelhos')+' da sua casa'+(simul?' · os demais são simulação':''):simul?'Simulação, sem aparelho real':'Sem aparelhos na planta';
    return demo?s:s+({conta:' · salvo na conta',offline:' · falta salvar na conta',conflito:' · confira a edição'}[situ]||'');
  }
  function transformar(){
    G.setAttribute('transform',`translate(${cur.x} ${cur.y}) scale(${cur.k})`);
    const r=1/cur.k,ocup=[],w=palco.clientWidth,h=palco.clientHeight;
    const l=[...(camada.pinos?.querySelectorAll('.c4-pino')||[])].sort((a,b)=>(b.dataset.id===sel)-(a.dataset.id===sel)||b.dataset.largo-a.dataset.largo);
    for(const p of l){
      p.setAttribute('transform',`translate(${p.dataset.x} ${p.dataset.y}) scale(${r})`);
      const larg=p.lastChild.textContent.length*6.6+14,x=p.dataset.x*cur.k+cur.x,y=p.dataset.y*cur.k+cur.y,c=[x-larg/2,y-11,x+larg/2,y+13];
      // O nome aparece quando cabe. Sem espaço, fica o ponto, e o toque é igual.
      const cabe=p.dataset.id===sel||larg<Math.max(p.dataset.largo*cur.k*1.15,0)&&!ocup.some(o=>c[0]<o[2]&&c[2]>o[0]&&c[1]<o[3]&&c[3]>o[1]);
      if(cabe&&x>-40&&x<w+40&&y>-20&&y<h+20)ocup.push(c);
      p.classList.toggle('nome',cabe);
    }
  }
  /* Área realmente livre: a ficha aberta no telefone cobre a parte de baixo do palco. */
  function livre(){
    const b=palco.getBoundingClientRect();let h=b.height;
    if(!painel.hidden){const f=painel.getBoundingClientRect();if(f.left<b.left+b.width*.5&&f.top<b.bottom)h=Math.max(120,f.top-b.top)}
    return {w:b.width,h};
  }
  function limites(){
    const v=vistaAtual;if(!v)return;const f=livre(),W=v.w*cur.k,H=v.h*cur.k,m=60;
    cur.x=W<=f.w?(f.w-W)/2:Math.min(m,Math.max(f.w-W-m,cur.x));
    cur.y=H<=f.h?(f.h-H)/2:Math.min(m,Math.max(f.h-H-m,cur.y));
  }
  function enquadrar(suave){
    const v=vistaAtual;if(!v||!palco.clientWidth)return;const f=livre();
    cur.base=Math.min(f.w/v.w,f.h/v.h);cur.k=cur.base;cur.x=(f.w-v.w*cur.k)/2;cur.y=(f.h-v.h*cur.k)/2;animar(suave);
  }
  let ts;
  function animar(suave){G.classList.toggle('suave',!!suave&&!matchMedia('(prefers-reduced-motion: reduce)').matches);clearTimeout(ts);if(suave)ts=setTimeout(()=>G.classList.remove('suave'),380);transformar()}
  function ampliar(f,c=null,suave=true){
    const l=livre(),[x,y]=c||[l.w/2,l.h/2],k=Math.max(cur.base*.9,Math.min(cur.base*7,cur.k*f));
    cur.x=x-(x-cur.x)*k/cur.k;cur.y=y-(y-cur.y)*k/cur.k;cur.k=k;limites();animar(suave);
  }
  function focar(id){
    const q=areaNaVista(casa,A(id),vista);if(!q||!vistaAtual)return;const f=livre(),c=q.c||centro(q.p),b=q.p?caixa(q.p):{x:c[0]-60,y:c[1]-60,w:120,h:120};
    const t=f.h<420?24:0;cur.k=Math.max(cur.base,Math.min(cur.base*4,.62*Math.min(f.w/b.w,f.h/b.h)));
    const m=q.p?[b.x+b.w/2,b.y+b.h/2]:c;cur.x=f.w/2-m[0]*cur.k;cur.y=f.h/2+t-m[1]*cur.k;limites();animar(true);
  }
  const dedos=new Map();let gesto=null,moveu=false,ultimo=0,solto=null;
  const no=e=>{const b=palco.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  const base=()=>{const l=[...dedos.values()];if(!l.length){gesto=null;return}const m=[l.reduce((s,p)=>s+p[0],0)/l.length,l.reduce((s,p)=>s+p[1],0)/l.length];gesto={m,d:l[1]?Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]):0,x:cur.x,y:cur.y,k:cur.k}};
  S.addEventListener('pointerdown',e=>{if(e.button||dedos.size>1)return;if(!dedos.size)moveu=false;dedos.set(e.pointerId,no(e));if(dedos.size>1)moveu=true;try{S.setPointerCapture(e.pointerId)}catch{}base();G.classList.remove('suave')});
  S.addEventListener('pointermove',e=>{
    if(!dedos.has(e.pointerId)||!gesto)return;dedos.set(e.pointerId,no(e));
    const l=[...dedos.values()],m=[l.reduce((s,p)=>s+p[0],0)/l.length,l.reduce((s,p)=>s+p[1],0)/l.length];
    if(!moveu&&Math.hypot(m[0]-gesto.m[0],m[1]-gesto.m[1])<6)return;moveu=true;
    const k=gesto.d&&l[1]?Math.max(cur.base*.9,Math.min(cur.base*7,gesto.k*Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1])/gesto.d)):gesto.k;
    cur.k=k;cur.x=m[0]-(gesto.m[0]-gesto.x)*k/gesto.k;cur.y=m[1]-(gesto.m[1]-gesto.y)*k/gesto.k;limites();transformar();
  });
  const solta=e=>{if(!dedos.delete(e.pointerId))return;const p=no(e),toque=!dedos.size&&!moveu&&e.type==='pointerup';base();solto=toque?p:null};
  S.addEventListener('pointerup',solta);S.addEventListener('pointercancel',solta);
  palco.addEventListener('wheel',e=>{if(e.target.closest('.c4-aviso'))return;e.preventDefault();ampliar(Math.exp(-e.deltaY*.0018),no(e),false)},{passive:false});
  function tocar(p){
    if(!vistaAtual)return;
    const q=[(p[0]-cur.x)/cur.k,(p[1]-cur.y)/cur.k];
    if(modo){modo.toque(q);return}
    let a=ambienteEm(casa,pav,vista,q);
    // Ponto sem área desenhada: vale o mais próximo, com alvo de 44 px.
    if(!a||!areaNaVista(casa,a,vista).p){let m=26/cur.k;for(const x of casa.ambientes){if(x.pavimento!==pav)continue;const v=areaNaVista(casa,x,vista);if(!v||v.p)continue;const d=Math.hypot(v.c[0]-q[0],v.c[1]-q[1]);if(d<m){m=d;a=x}}}
    const agora=Date.now(),duplo=agora-ultimo<300;ultimo=agora;
    if(a)abrirAmbiente(a.id);else if(duplo)ampliar(1.8,p);else fecharFicha();
  }
  // A ficha só abre no click: aberta no pointerup, o click do mesmo toque cairia no botão que nasceu sob o dedo.
  S.addEventListener('click',e=>{const p=solto;solto=null;if(p&&e.detail!==0)tocar(p);else if(e.detail===0){const g=e.target.closest('.c4-amb');if(g)abrirAmbiente(g.dataset.id)}});
  async function trocarVista(v){if(!P().vistas[v])return false;vista=v;await montar();pintarVista();sel&&!painel.hidden?(enquadrar(),focar(sel)):enquadrar();lembrar();return true}
  async function trocarPavimento(id){pav=id;if(sel&&A(sel)?.pavimento!==id)fecharFicha();await montar();pintarVista();enquadrar();lembrar()}

  /* ---------- comando único: ficha, texto e voz ---------- */
  function conexao(){if(demo||!vigente()||!catalogo?.escopo||!parent.VinciPlantaCasa)return null;return {escopo:catalogo.escopo,casa:parent.VinciPlantaCasa}}
  async function rodar(plano,rotulo){
    if(ocupado)return {ok:false,mensagem:'Aguarde o comando anterior terminar.'};
    ocupado++;dono.toggleAttribute('data-ocupado',true);let r;
    try{r=await executar({...plano,casa:vivo(),estados,api:conexao(),vigente,aoMudar:()=>{pintar();if(ficha==='ambiente')atualizarFicha()}})}
    finally{ocupado--;dono.toggleAttribute('data-ocupado',false)}
    if(fechado)return {ok:false};
    pintar();if(ficha==='ambiente')atualizarFicha();lembrar();
    const msg=r.mensagem||rotulo||'';
    return {ok:r.situacao==='completo',parcial:r.situacao==='parcial',simulacao:r.simulado,confirmado:r.confirmado,mensagem:(r.simulado&&msg?msg.replace(/\.$/,'')+' · simulação':msg),itens:r.itens};
  }
  const dizer=(m,d)=>{const e=[];if('brilho' in m)e.push(m.brilho?'em '+m.brilho+'%':'apagada');else if('ligado' in m)e.push(ILUMINA.has(d.tipo)?(m.ligado?'acesa':'apagada'):m.ligado?'ligado':'desligado');
    if('temperatura' in m)e.push('em '+m.temperatura+' °C');if(m.modo)e.push('no modo '+m.modo);if(m.velocidade)e.push('na velocidade '+m.velocidade);if('cor' in m)e.push('com a cor escolhida');if('aberta' in m)e.push(m.aberta?'aberta':'fechada');return d.nome+' '+e.join(', ')};
  async function cumprir(i){
    if(!i)return {ok:false};
    if(i.acao==='erro'){avisar(i.mensagem);return {ok:false,mensagem:i.mensagem}}
    if(i.acao==='escolher'){avisar(i.mensagem,i.opcoes);return {ok:false,escolher:true,mensagem:i.mensagem,opcoes:i.opcoes.map(o=>o.texto)}}
    if(i.acao==='vista'){const ok=await trocarVista(i.valor);const m=ok?'Vista '+(i.valor==='superior'?'superior':'em perspectiva'):'Esta planta ainda não tem essa vista.';avisar(m);return {ok,mensagem:m}}
    if(i.acao==='periodo'){noite=i.valor==='noite';pintarVista();pintar();lembrar();return {ok:true,mensagem:noite?'Planta à noite':'Planta de dia'}}
    if(i.acao==='enquadrar'){fecharFicha();enquadrar(true);return {ok:true,mensagem:'Casa inteira na tela'}}
    if(i.acao==='abrir'){await abrirAmbiente(i.ambiente,{foco:i.foco});return {ok:true,aberto:true,mensagem:nomeCompleto(casa,A(i.ambiente))+' aberto na planta'}}
    if(i.acao==='cena'){
      const c=casa.cenas.find(x=>x.id===i.cena);if(!c)return {ok:false,mensagem:'Esta cena saiu da casa.'};
      const v=vivo(),plano=planoDaCena(v,c);
      if(c.escopo!=='geral'&&sel!==c.escopo)await abrirAmbiente(c.escopo);
      const r=await rodar(plano,'Cena '+c.nome+' aplicada');
      if(r.ok||r.parcial){ultimaCena=c.id;if(typeof c.noite==='boolean'){noite=c.noite;pintarVista();pintar()}pintarCenas();lembrar()}
      avisar(r.mensagem);return r;
    }
    if(i.acao==='ajustar'){
      if(sel!==i.ambiente)await abrirAmbiente(i.ambiente);
      const d=casa.dispositivos.find(x=>x.id===i.passos[0].dispositivo);
      const r=await rodar({passos:i.passos},i.passos.length===1?dizer(i.passos[0].mudanca,d):i.passos.length+' aparelhos ajustados em '+A(i.ambiente).nome);
      ultimaCena=null;pintarCenas();avisar(r.mensagem);return r;
    }
    return {ok:false};
  }
  const comandar=t=>cumprir(interpretar(t,{casa:vivo(),ambiente:painel.hidden?null:sel,pavimento:pav}));
  const mudar=(d,m)=>cumprir({acao:'ajustar',ambiente:d.ambiente,passos:[{dispositivo:d.id,mudanca:m}]});

  /* ---------- fichas ---------- */
  function mostrarFicha(tipo,cab,corpo,{foco=true}={}){
    ficha=tipo;const novo=painel.hidden;painel.hidden=false;painel.dataset.tipo=tipo;dono.dataset.ficha=tipo;painel.replaceChildren(cab,el('div',{class:'c4-corpo'},corpo));
    if(foco){painel.lastChild.scrollTop=0;painel.focus({preventScroll:true})}
    return novo;
  }
  const cabeca=(t,sub,voltar)=>el('header',{class:'c4-cab'},voltar&&bi('voltar','Voltar',voltar),el('div',{},el('h2',{texto:t}),sub&&el('p',{texto:sub})),bi('fechar','Fechar',fecharFicha));
  addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;if(modo)cancelarModo();else fecharFicha()});
  function fecharFicha(){if(painel.hidden)return;painel.hidden=true;painel.replaceChildren();delete dono.dataset.ficha;const s=sel;sel=null;ficha='nada';cancelarModo();pintar();limites();animar(true);lembrar();if(s)camada.areas?.querySelector(`[data-id="${CSS.escape(s)}"]`)?.focus?.({preventScroll:true})}
  async function abrirAmbiente(id,{foco=null,suave=true}={}){
    const a=A(id);if(!a)return;sel=id;cancelarModo();
    if(a.pavimento!==pav){pav=a.pavimento;await montar();pintarVista();enquadrar()}
    fichaAmbiente();if(suave!==false)focar(id);pintar();lembrar();
    if(foco)painel.querySelector(`[data-tipo="${foco==='luz'?'luz':foco}"]`)?.scrollIntoView({block:'nearest'});
  }
  const atualizarFicha=()=>{
    if(painel.contains(document.activeElement)&&document.activeElement.matches('input[type=range]')&&document.activeElement.dataset.arrastando)return;
    const c=painel.querySelector('.c4-corpo'),y=c?.scrollTop||0,k=document.activeElement?.dataset?.k;fichaAmbiente(false);painel.querySelector('.c4-corpo').scrollTop=y;
    if(k)painel.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll:true});
  };
  function rotulo(d,e){
    if(d.disponivel===false)return 'Não está mais na casa vinculada';
    if(e.pendente)return 'Aguardando confirmação…';
    if(e.fonte==='sem leitura')return 'Estado não lido';
    if(d.tipo==='cortina')return e.aberta?'Aberta':'Fechada';
    if(e.ligado===undefined)return 'Estado não lido';
    if(!e.ligado)return ILUMINA.has(d.tipo)?'Apagada':d.tipo==='tv'?'Desligada':'Desligado';
    if(ILUMINA.has(d.tipo))return e.brilho?e.brilho+'%':'Acesa';
    if(d.tipo==='ar')return [e.temperatura&&e.temperatura+' °C',e.modo,e.velocidade].filter(Boolean).join(' · ')||'Ligado';
    return d.tipo==='tv'?'Ligada':'Ligado';
  }
  function cartao(d){
    const e=estado(d),c=capacidades(d),off=d.disponivel===false||!!e.pendente,k=n=>d.id+':'+n;
    const real=!simulado(d),ligado=e.ligado===true;
    const box=el('section',{class:'c4-disp','data-tipo':ILUMINA.has(d.tipo)?'luz':d.tipo,'data-on':ligado||d.tipo==='cortina'&&e.aberta===false?'1':'0'});
    // Aparelho real: ligar e desligar são dois botões, sem adivinhar o estado. Simulado: um interruptor.
    const chaveOn=d.tipo==='cortina'?[['Abrir',{aberta:true}],['Fechar',{aberta:false}]]:c.liga||d.comandos?[['Ligar',{ligado:true}],['Desligar',{ligado:false}]]:[];
    const disponivel=(n)=>!real||d.alvo&&d.tipo!=='cortina'||!!d.comandos?.[normal(n)];
    const botoes=chaveOn.filter(([n])=>disponivel(n));
    const pressionado=(m)=>e.fonte==='sem leitura'?null:String('aberta' in m?e.aberta===m.aberta:e.ligado===m.ligado);
    box.append(el('div',{class:'c4-linha'},el('i',{html:ico(d.tipo)}),el('div',{class:'c4-rot'},el('b',{texto:d.nome}),el('span',{texto:rotulo(d,e)+(!real&&temReal()?' · simulado':'')})),
      botoes.length?el('div',{class:'c4-par'},botoes.map(([n,m])=>bt(n,()=>mudar(d,m),{'data-k':k(n),disabled:off,'aria-pressed':pressionado(m),'aria-label':n+' '+d.nome}))):null));
    if(c.brilho){
      const val=e.ligado===false?0:e.brilho??0,out=el('output',{texto:e.fonte==='sem leitura'?'—':val+'%'}),r=el('input',{type:'range',min:0,max:100,step:1,'data-k':k('brilho'),disabled:off,'aria-label':'Brilho de '+d.nome});
      r.value=val;r.style.setProperty('--v',val+'%');
      r.oninput=()=>{r.dataset.arrastando='1';out.textContent=r.value+'%';r.style.setProperty('--v',r.value+'%')};
      r.onchange=()=>{delete r.dataset.arrastando;mudar(d,{brilho:Number(r.value)})};
      box.append(el('div',{class:'c4-faixa-luz'},r,out));
    }
    if(c.cor||c.branco){
      const cores=[...(c.branco?[['Branco quente','#ffd9a0'],['Branco neutro','#fff4e2'],['Branco frio','#e6f1ff']]:[]),...(c.cor?[['Vermelho','#ff3b30'],['Laranja','#ff8a2b'],['Verde','#2ecc71'],['Azul','#2f7bff'],['Roxo','#8e5cff'],['Rosa','#ff6fae']]:[])];
      box.append(el('div',{class:'c4-cores',role:'group','aria-label':'Cor de '+d.nome},cores.map(([n,h])=>el('button',{type:'button',style:'--c:'+h,'aria-label':n,title:n,'data-k':k(h),disabled:off,'aria-pressed':String(ligado&&e.cor===h),onclick:()=>mudar(d,{cor:h})}))));
    }
    if(c.temperatura){
      const t=e.temperatura,{min,max,passo}=c.temperatura,pos=v=>Math.max(min,Math.min(max,v));
      box.append(el('div',{class:'c4-temp'},bi('menos','Diminuir temperatura de '+d.nome,()=>mudar(d,{temperatura:pos((t??24)-passo)}),{'data-k':k('t-'),disabled:off||t!==undefined&&t<=min}),
        el('strong',{},t===undefined?'—':String(t).replace('.',','),el('small',{texto:'°C'})),bi('mais','Aumentar temperatura de '+d.nome,()=>mudar(d,{temperatura:pos((t??22)+passo)}),{'data-k':k('t+'),disabled:off||t!==undefined&&t>=max})));
    }
    const nomesModo={cool:'Frio',heat:'Aquecer',dry:'Seco',fan:'Ventilação','fan only':'Ventilação',auto:'Auto','heat cool':'Auto',off:null},nomesVel={low:'Fraca',medium:'Média',mid:'Média',high:'Forte',auto:'Auto',quiet:'Silenciosa',silent:'Silenciosa'};
    for(const [n,l,m] of [['modo',c.modos,nomesModo],['velocidade',c.velocidades,nomesVel]])if(l){
      const vis=l.filter(v=>m[normal(v)]!==null);
      box.append(el('div',{class:'c4-op'},el('span',{texto:n==='modo'?'Modo':'Ventilação'}),el('div',{role:'group','aria-label':(n==='modo'?'Modo de ':'Ventilação de ')+d.nome},vis.map(v=>bt(m[normal(v)]||String(v),()=>mudar(d,{[n]:v}),{'data-k':k(n+v),disabled:off,'aria-pressed':String(ligado&&e[n]===v)})))));
    }
    if(real&&c.controle)box.append(bt('Abrir controle completo',async()=>{
      const x=conexao();if(!x)return avisar('Casa desconectada. Nada foi enviado.');
      try{const r=await x.casa.executar({escopo:x.escopo,id:d.alvo.id,tipo:d.alvo.tipo,acao:'controle'});if(!r?.aberto)avisar('O controle não abriu agora.')}catch{avisar('O controle não abriu agora.')}
    },{class:'c4-leve',disabled:off}));
    return box;
  }
  function fichaAmbiente(foco=true){
    const a=A(sel);if(!a)return;
    const ds=doAmbiente(a.id).sort((x,y)=>(ILUMINA.has(y.tipo)-ILUMINA.has(x.tipo))),cs=casa.cenas.filter(c=>c.escopo===a.id);
    const cr=(casa.cenasReais||[]).filter(c=>c.ambiente===a.id&&!cs.some(x=>x.alvo?.id===c.id));
    const med=a.medida?.texto?a.medida.texto+({estimada:' (estimada)',informada:' (informada por você)'}[a.medida.origem]||''):null;
    const corpo=[
      ds.map(cartao),
      !ds.length&&el('p',{class:'c4-nota',texto:'Nenhum aparelho vinculado a este ambiente.'}),
      (cs.length||cr.length)&&el('section',{class:'c4-sec'},el('h3',{texto:'Cenas do ambiente'}),el('div',{class:'c4-chips'},
        cs.map(c=>bt(c.nome,()=>cumprir({acao:'cena',cena:c.id,ambiente:a.id}),{'data-k':'c:'+c.id,'aria-pressed':String(ultimaCena===c.id)})),
        cr.map(c=>bt(c.nome,async()=>{const r=await rodar({passos:[],alvo:{id:c.id,nome:c.nome}},'Cena '+c.nome+' enviada');avisar(r.mensagem)},{'data-k':'r:'+c.id})))),
      (a.descricao||med||a.materiais?.texto||a.uso)&&el('section',{class:'c4-sec c4-sobre'},el('h3',{texto:'Sobre o ambiente'}),a.descricao&&el('p',{texto:a.descricao}),
        el('dl',{},el('dt',{texto:'Medida'}),el('dd',{texto:med?med+(a.medida.nota?'. '+a.medida.nota:''):'Não informada na planta'}),
          a.materiais?.texto&&[el('dt',{texto:'Materiais sugeridos'}),el('dd',{texto:a.materiais.texto})],
          a.uso==='proposta'&&[el('dt',{texto:'Uso'}),el('dd',{texto:'Proposta nossa. A planta não dá nome a este espaço.'})])),
      !a.descricao&&!med&&!a.materiais&&!a.uso&&el('p',{class:'c4-nota',texto:'Medida não informada.'}),
      el('div',{class:'c4-chips c4-fim'},bt('Corrigir este ambiente',()=>editarAmbiente(a.id),{'data-k':'corrigir',class:'c4-leve'}),ds.length&&bt('Guardar como cena',()=>guardarCena(a.id),{'data-k':'guardar',class:'c4-leve'}))];
    mostrarFicha('ambiente',cabeca(a.nome,[a.grupo,med,ds.some(simulado)?(ds.every(simulado)?'Simulação':'Parte simulada'):null].filter(Boolean).join(' · ')),corpo,{foco});
  }
  function abrirBusca(){
    sel=null;const q=el('input',{type:'search',placeholder:'Nome do ambiente ou aparelho','aria-label':'Buscar na casa',autocomplete:'off'}),l=el('div',{class:'c4-lista'});
    const render=()=>{
      const n=normal(q.value);l.replaceChildren();
      for(const g of [...GRUPOS,null]){
        const as=casa.ambientes.filter(a=>(GRUPOS.includes(a.grupo)?a.grupo:null)===g&&(!n||[a.nome,...(a.apelidos||[]),...doAmbiente(a.id).map(d=>d.nome),...casa.cenas.filter(c=>c.escopo===a.id).map(c=>c.nome)].some(t=>normal(t).includes(n))));
        if(as.length)l.append(el('h3',{texto:g||'Outros'}),...as.map(a=>{const ac=doAmbiente(a.id).filter(d=>ILUMINA.has(d.tipo)&&estado(d).ligado).length;
          return el('button',{type:'button',onclick:()=>abrirAmbiente(a.id)},el('b',{texto:nomeCompleto(casa,a)}),el('span',{texto:[a.medida?.texto,ac?(ac===1?'luz acesa':ac+' luzes acesas'):null].filter(Boolean).join(' · ')}))}));
      }
      if(!l.childElementCount)l.append(el('p',{class:'c4-nota',texto:'Nada com esse nome nesta casa.'}));
    };
    q.oninput=render;render();mostrarFicha('busca',cabeca('Ambientes',casa.ambientes.length+' nesta casa'),[q,l]);pintar();if(matchMedia('(hover:hover)').matches)q.focus();
  }
  function pintarCenas(){
    cenas.replaceChildren(...casa.cenas.filter(c=>c.escopo==='geral').map(c=>{
      const n=planoDaCena(vivo(),c),vazio=!n.alvo&&!n.passos.length;
      return vazio?null:bt(c.nome,()=>cumprir({acao:'cena',cena:c.id}),{'aria-pressed':String(ultimaCena===c.id),'data-cena':c.id});
    }).filter(Boolean));cenas.hidden=!cenas.childElementCount;
  }

  /* ---------- edição ---------- */
  const guarda=demo?null:criarGuarda({chave,vigente,remoto:servidor({url:'https://ia.uservinci.com/api/felyx-cenas',produto:marca,estrutura:JSON.parse(origem)[3],
    token:()=>{try{return localStorage.getItem('felyx_sessao')||''}catch{return ''}}}),aoSituar:s=>{situ=s.situacao;if(s.casa)receber(s.casa);else pintar();
      if(s.conflitos?.length)avisar('Outro aparelho mudou o mesmo item. Ficou a versão da conta em: '+s.conflitos.slice(0,2).join(', ')+'.')}});
  async function receber(nova){
    if(JSON.stringify(nova)===JSON.stringify(limpar(casa)))return pintar();
    preparar(structuredClone(nova));await montar();pintarVista();pintarCenas();if(sel&&!A(sel))fecharFicha();else if(ficha==='ambiente')atualizarFicha();if(!sel)enquadrar();
  }
  function preparar(c){
    casa=c;if(catalogo){const r=vincularCatalogo(casa,catalogo);casa=r.casa;pendentes=r.pendentes}
    garantirVistas(casa);garantirCenas(casa);
    if(!casa.pavimentos.some(p=>p.id===pav))pav=casa.pavimentos[0].id;
  }
  async function editar(fn,msg='Alteração guardada'){
    const antes=limpar(casa),c=structuredClone(casa);fn(c);
    for(const p of c.pavimentos)if(p.vistas.perspectiva?.gerada)delete p.vistas.perspectiva;
    const e=validar(limpar(c));if(e.length){avisar(e[0]);return false}
    if(guarda)try{await guarda.salvar(c)}catch{avisar('Não consegui guardar neste aparelho. Nada mudou.');return false}
    historico.push(antes);if(historico.length>30)historico.shift();
    preparar(limpar(c));await montar();pintarVista();pintarCenas();pintar();
    avisar(msg);guarda?.sincronizar();return true;
  }
  async function desfazer(){
    const a=historico.pop();if(!a)return avisar('Nada para desfazer.');
    if(guarda)try{await guarda.salvar(a)}catch{historico.push(a);return avisar('Não consegui desfazer agora.')}
    preparar(a);await montar();pintarVista();pintarCenas();if(sel&&!A(sel))fecharFicha();avisar('Última alteração desfeita');guarda?.sincronizar();if(ficha==='planta')abrirPlanta();
  }
  function cancelarModo(){if(!modo)return;modo=null;faixa.hidden=true;faixa.replaceChildren();delete dono.dataset.modo;camada.risco?.replaceChildren()}
  function entrarModo(texto,botoes,toque){cancelarModo();modo={toque};dono.dataset.modo='1';painel.hidden=true;faixa.replaceChildren(el('span',{texto}),...botoes,bt('Cancelar',()=>{cancelarModo();painel.hidden=ficha==='nada'}));faixa.hidden=false}
  const naVista=async()=>{if(vistaAtual?.gerada)await trocarVista('superior')};
  const dentroDaVista=q=>q[0]>=0&&q[1]>=0&&q[0]<=vistaAtual.w&&q[1]<=vistaAtual.h;
  async function desenharArea(id){
    await naVista();enquadrar();const v=vista,pts=[];
    const outros=casa.ambientes.filter(a=>a.id!==id&&a.pavimento===pav).flatMap(a=>a.vistas?.[v]?.p||[]);
    const risca=()=>{camada.risco.replaceChildren();if(pts.length>1)svg('polygon',{points:pts.map(p=>p.join(',')).join(' ')},camada.risco);for(const p of pts)svg('circle',{cx:p[0],cy:p[1],r:6/cur.k},camada.risco)};
    entrarModo('Toque nos cantos de '+A(id).nome+', em ordem.',[bt('Voltar um canto',()=>{pts.pop();risca()}),bt('Concluir',async()=>{
      if(pts.length<3)return avisar('Marque pelo menos três cantos.');
      cancelarModo();if(await editar(c=>{const a=c.ambientes.find(x=>x.id===id);a.vistas={...a.vistas,[v]:{p:pts,c:centro(pts)}}},'Área de '+A(id).nome+' guardada'))editarAmbiente(id);
    },{class:'c4-forte'})],q=>{
      if(!dentroDaVista(q))return avisar('Toque dentro da planta.');
      // Encosta no canto vizinho para as paredes continuarem juntas.
      const perto=outros.map(p=>[Math.hypot(p[0]-q[0],p[1]-q[1]),p]).sort((a,b)=>a[0]-b[0])[0];
      pts.push((perto&&perto[0]*cur.k<14?perto[1]:q).map(n=>Math.round(n*10)/10));risca();
    });
  }
  async function marcar(nome,fn){
    await naVista();const v=vista;
    entrarModo('Toque na posição de '+nome+'.',[],async q=>{if(!dentroDaVista(q))return avisar('Toque dentro da planta.');cancelarModo();painel.hidden=ficha==='nada';await fn(q.map(n=>Math.round(n*10)/10),v)});
  }
  const campoTexto=(r,v,a={})=>{const i=el('input',{type:'text',maxlength:60,...a});i.value=v||'';return [el('label',{},el('span',{texto:r}),i),i]};
  const campoLista=(r,ops,v)=>{const s=el('select');for(const [k,t] of ops)s.add(new Option(t,k));s.value=v??'';return [el('label',{},el('span',{texto:r}),s),s]};
  function editarAmbiente(id){
    const a=A(id);if(!a)return;sel=id;
    const [l1,nome]=campoTexto('Nome',a.nome),[l2,ap]=campoTexto('Outros nomes, separados por vírgula',(a.apelidos||[]).join(', '),{maxlength:160}),[l3,med]=campoTexto('Medida',a.medida?.texto,{placeholder:'Ex.: 4 × 6 m'}),
      [l4,ori]=campoLista('A medida vem',[['planta','da cota da planta'],['informada','de mim'],['estimada','de uma estimativa']],a.medida?.origem||'informada'),
      [l5,gru]=campoLista('Grupo',GRUPOS.map(g=>[g,g]),a.grupo||'Social');
    const ds=casa.dispositivos.filter(d=>d.ambiente===id&&visivel(d));
    const f=el('form',{class:'c4-form'},l1,l2,l3,l4,l5,el('button',{type:'submit',class:'c4-forte',texto:'Guardar'}));
    f.onsubmit=async e=>{e.preventDefault();if(!nome.value.trim())return nome.focus();
      if(await editar(c=>{const x=c.ambientes.find(y=>y.id===id);x.nome=nome.value.trim();x.grupo=gru.value;
        const l=ap.value.split(',').map(s=>s.trim()).filter(Boolean).slice(0,8);if(l.length)x.apelidos=l;else delete x.apelidos;
        if(med.value.trim())x.medida={...x.medida,texto:med.value.trim(),origem:ori.value};else delete x.medida}))abrirAmbiente(id)};
    const temArea=!!areaNaVista(casa,a,vista)?.p;
    mostrarFicha('editar',cabeca('Corrigir '+a.nome,null,()=>abrirAmbiente(id)),[f,
      el('section',{class:'c4-sec'},el('h3',{texto:'Na planta'}),el('div',{class:'c4-chips'},bt(temArea?'Redesenhar área':'Desenhar área',()=>desenharArea(id)),
        !temArea&&bt('Marcar ponto',()=>marcar(a.nome,(q,v)=>editar(c=>{const x=c.ambientes.find(y=>y.id===id);x.vistas={...x.vistas,[v]:{c:q}}}).then(()=>editarAmbiente(id)))),
        bt('Remover ambiente',()=>confirmar('Remover '+a.nome+' da planta? Os aparelhos ficam guardados, sem ambiente.','Remover',async()=>{if(await editar(c=>{c.ambientes=c.ambientes.filter(x=>x.id!==id);for(const d of c.dispositivos)if(d.ambiente===id)d.ambiente=null;c.cenas=c.cenas.filter(s=>s.escopo!==id)},'Ambiente removido. Use Desfazer para trazer de volta.')){sel=null;abrirPlanta()}},()=>editarAmbiente(id))))),
      ds.length&&el('section',{class:'c4-sec'},el('h3',{texto:'Aparelhos'}),el('div',{class:'c4-lista'},ds.map(d=>el('button',{type:'button',onclick:()=>editarAparelho(d.id)},el('b',{texto:d.nome}),el('span',{texto:TIPOS[d.tipo]+(simulado(d)?' · simulação':' · da sua casa')}))))),
      el('p',{class:'c4-nota',texto:'Corrigir a planta nunca aciona um aparelho.'})]);pintar();
  }
  function confirmar(t,rot,sim,nao){mostrarFicha('confirmar',cabeca('Confirmar',null,nao),[el('p',{texto:t}),el('div',{class:'c4-chips'},bt(rot,sim,{class:'c4-forte'}),bt('Cancelar',nao))])}
  function editarAparelho(id){
    const d=casa.dispositivos.find(x=>x.id===id);if(!d)return;const volta=()=>d.ambiente?editarAmbiente(d.ambiente):abrirPlanta();
    const [l1,nome]=campoTexto('Nome na planta',d.nome),[l2,amb]=campoLista('Ambiente',[['','Escolha o ambiente'],...casa.ambientes.map(a=>[a.id,nomeCompleto(casa,a)])],d.ambiente);
    const itens=(catalogo?.itens||[]).filter(i=>i.acoes.includes('executar')||i.acoes.includes('ligar')),sel2={};
    const acoes=d.tipo==='cortina'?['abrir','fechar']:['ligar','desligar'],vale=k=>i=>i.tipo==='cena'||(k==='ligar'||k==='abrir'?i.acoes.includes('ligar'):i.acoes.includes('desligar'));
    const comandos=(!d.alvo||d.tipo==='cortina')&&itens.length?acoes.map(k=>{
      const at=d.comandos?.[k],[l,s]=campoLista(k[0].toUpperCase()+k.slice(1)+' com',[['','Sem associação'],...itens.filter(vale(k)).map(i=>[i.tipo+'|'+i.id,i.nome+(i.comodo?' · '+i.comodo:'')+(i.tipo==='cena'?' (cena)':'')])],at?at.tipo+'|'+at.id:'');sel2[k]=s;return l}):[];
    const f=el('form',{class:'c4-form'},l1,l2,comandos,el('button',{type:'submit',class:'c4-forte',texto:'Guardar'}));
    f.onsubmit=async e=>{e.preventDefault();if(!nome.value.trim()||!amb.value)return (nome.value.trim()?amb:nome).focus();
      if(await editar(c=>{const x=c.dispositivos.find(y=>y.id===id);if(x.nome!==nome.value.trim()){x.nome=nome.value.trim();x.nomeManual=true}
        if(x.ambiente!==amb.value){x.ambiente=amb.value;x.ambienteManual=true;delete x.pos}
        if(comandos.length){const m={};for(const [k,s] of Object.entries(sel2))if(s.value){const i=itens.find(y=>y.tipo+'|'+y.id===s.value);m[k]={id:i.id,tipo:i.tipo,acao:i.tipo==='cena'?'executar':k==='abrir'?'ligar':k==='fechar'?'desligar':k,nome:i.nome}}
          if(Object.keys(m).length)x.comandos=m;else delete x.comandos}estados.delete(id)}))abrirAmbiente(amb.value)};
    mostrarFicha('editar',cabeca(d.nome,TIPOS[d.tipo]+(simulado(d)?' · simulação':' · da sua casa'),volta),[f,
      d.ambiente&&el('div',{class:'c4-chips'},bt('Mover na planta',()=>marcar(d.nome,(q,v)=>editar(c=>{const x=c.dispositivos.find(y=>y.id===id);x.pos={...x.pos,[v]:q}},d.nome+' reposicionado').then(()=>editarAparelho(id)))),
        d.pos&&bt('Voltar à posição do ambiente',()=>editar(c=>{delete c.dispositivos.find(y=>y.id===id).pos}).then(()=>editarAparelho(id))),
        bt(simulado(d)?'Tirar da planta':'Esconder da planta',()=>editar(c=>{c.dispositivos.find(y=>y.id===id).oculto=true},d.nome+' saiu da planta').then(volta))),
      el('p',{class:'c4-nota',texto:comandos.length?'Guardar a associação não aciona nada.':'O vínculo usa o identificador do aparelho. Mudar o nome aqui não muda o comando.'})]);
  }
  function editarCena(id){
    const c=casa.cenas.find(x=>x.id===id),e=casa.escopos?.[id]||{},caixas=casa.ambientes.map(a=>{const i=el('input',{type:'checkbox'});i.checked=!e.ambientes||e.ambientes.includes(a.id);i.value=a.id;return el('label',{class:'c4-marca'},i,el('span',{texto:nomeCompleto(casa,a)}))});
    const [l,s]=campoLista('Executar',[['','Os ajustes desta tela'],...(casa.cenasReais||[]).map(x=>[x.id,'Cena da casa: '+x.nome])],c.alvo?.id);
    const f=el('form',{class:'c4-form'},(casa.cenasReais||[]).length?l:null,el('fieldset',{},el('legend',{texto:'Ambientes que entram'}),caixas),el('button',{type:'submit',class:'c4-forte',texto:'Guardar'}));
    f.onsubmit=async ev=>{ev.preventDefault();const am=caixas.map(x=>x.firstChild).filter(i=>i.checked).map(i=>i.value);
      if(await editar(k=>{const x=k.cenas.find(y=>y.id===id);if(s.value){x.alvo={id:s.value,nome:k.cenasReais?.find(y=>y.id===s.value)?.nome};x.padrao=false}else delete x.alvo;
        k.escopos={...k.escopos,[id]:{...e,ambientes:am.length===casa.ambientes.length?null:am}}}))abrirPlanta()};
    mostrarFicha('editar',cabeca('Cena '+c.nome,quantos(planoDaCena(vivo(),c).passos.length),abrirPlanta),[f,el('div',{class:'c4-chips'},bt('Usar as luzes como estão agora',()=>editar(k=>{const x=k.cenas.find(y=>y.id===id);x.acoes=retrato(casa.dispositivos.filter(visivel));x.padrao=false;delete x.alvo},'Cena '+c.nome+' atualizada').then(()=>editarCena(id))),
      !c.padrao&&bt('Voltar ao padrão',()=>editar(k=>{const i=k.cenas.findIndex(y=>y.id===id);k.cenas[i]=gerarGerais(k).find(y=>y.id===id)}).then(()=>editarCena(id)))),
      el('p',{class:'c4-nota',texto:'Porta, fechadura, câmera, alarme e tomada comum não entram em cena geral.'})]);
  }
  /* Só entra o que se sabe: estado simulado ou lido. */
  const retrato=ds=>ds.filter(d=>d.ambiente!==null&&d.disponivel!==false).map(d=>[d,estado(d)]).filter(([,e])=>e.fonte!=='sem leitura').map(([d,e])=>({dispositivo:d.id,estado:d.tipo==='cortina'?{aberta:!!e.aberta}:!e.ligado?{ligado:false}:capacidades(d).brilho&&e.brilho?{brilho:e.brilho}:d.tipo==='ar'&&e.temperatura?{ligado:true,temperatura:e.temperatura}:{ligado:true}}));
  function guardarCena(id){
    const a=A(id),l=retrato(doAmbiente(id));if(!l.length)return avisar('Ainda não li o estado dos aparelhos deste ambiente.');
    const [lb,n]=campoTexto('Nome da cena','',{maxlength:32,placeholder:'Ex.: Leitura'});
    const f=el('form',{class:'c4-form'},lb,el('button',{type:'submit',class:'c4-forte',texto:'Guardar cena'}));
    f.onsubmit=async e=>{e.preventDefault();const v=n.value.trim();if(!v)return n.focus();
      if(casa.cenas.some(c=>(c.escopo===id||c.escopo==='geral')&&normal(c.nome)===normal(v)))return avisar('Já existe uma cena com esse nome aqui.');
      if(await editar(c=>{c.cenas.push({id:novoId('cena'),nome:v,escopo:id,acoes:l})},'Cena '+v+' guardada'))abrirAmbiente(id)};
    mostrarFicha('editar',cabeca('Nova cena',a.nome,()=>abrirAmbiente(id)),[f,el('p',{class:'c4-nota',texto:'A cena guarda como '+l.length+(l.length===1?' aparelho está':' aparelhos estão')+' agora.'})]);n.focus();
  }
  async function receberImagem(arq,qual){
    if(!['image/png','image/jpeg','image/webp'].includes(arq.type)||arq.size>16*1024*1024)return avisar('Escolha um JPG, PNG ou WebP de até 16 MB.');
    try{
      const b=await createImageBitmap(arq),k=Math.min(1,1900/Math.max(b.width,b.height)),c=el('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);b.close();
      const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86)),dados=await blob.arrayBuffer(),h=await sha(dados);
      await local.guardarImagem(h,{tipo:'image/jpeg',dados});const nova={w:c.width,h:c.height,imagem:h};
      const comecar=qual==='superior'&&(casa.exemplo||P().vistas.superior?.esquema);
      const ok=await editar(x=>{
        if(comecar){
          // Troca o exemplo pela planta do cliente. Os aparelhos reais ficam guardados e voltam pelo ID.
          const nomes=x.ambientes.filter(a=>!x.exemplo).map(a=>({...a,vistas:{}}));
          Object.assign(x,{exemplo:false,nome:'Minha casa',pavimentos:[{id:'pav-1',nome:'Térreo',vistas:{superior:nova}}],ambientes:nomes,cenas:[],escopos:{},
            dispositivos:x.dispositivos.filter(d=>d.alvo).map(d=>({...d,ambiente:nomes.some(a=>a.id===d.ambiente)?d.ambiente:null,pos:undefined}))});
        }else{
          const p=x.pavimentos.find(y=>y.id===pav),ant=p.vistas[qual];p.vistas={...p.vistas,[qual]:nova};
          // Mesma proporção: as áreas acompanham a imagem nova. Outra proporção: a pessoa redesenha nesta vista.
          for(const a of x.ambientes)if(a.pavimento===pav&&a.vistas?.[qual]){
            const v=a.vistas[qual];if(ant&&Math.abs(ant.w/ant.h-nova.w/nova.h)<.02){const e=q=>[q[0]*nova.w/ant.w,q[1]*nova.h/ant.h];a.vistas[qual]={...(v.p?{p:v.p.map(e)}:{}),...(v.c?{c:e(v.c)}:{})}}else delete a.vistas[qual];
          }
          for(const d of x.dispositivos)if(d.pos?.[qual]&&x.ambientes.find(a=>a.id===d.ambiente)?.pavimento===pav)delete d.pos[qual];
        }
      },'Planta guardada. Agora marque os ambientes.');
      if(ok){vista=qual;sel=null;await montar();pintarVista();enquadrar();abrirPlanta()}
    }catch{avisar('Não consegui abrir essa imagem.')}
  }
  function escolherImagem(qual){const i=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp',hidden:true});i.onchange=()=>i.files[0]&&receberImagem(i.files[0],qual);dono.append(i);i.click();setTimeout(()=>i.remove(),60000)}
  function novoAmbiente(){
    const [l,n]=campoTexto('Nome do ambiente',''),f=el('form',{class:'c4-form'},l,el('button',{type:'submit',class:'c4-forte',texto:'Continuar'}));
    f.onsubmit=async e=>{e.preventDefault();const v=n.value.trim();if(!v)return n.focus();const id=novoId('amb');
      if(await editar(c=>{c.ambientes.push({id,pavimento:pav,nome:v,grupo:/suite|quarto/.test(normal(v))?'Íntimo':'Social',vistas:{}})},v+' criado')){sel=id;desenharArea(id)}};
    mostrarFicha('editar',cabeca('Novo ambiente',P().nome,abrirPlanta),[f]);n.focus();
  }
  async function trocarCasa(nova,msg){
    const reais=casa.dispositivos.filter(d=>d.alvo&&(d.nomeManual||d.oculto)).map(d=>({...d,ambiente:null,pos:undefined}));
    if(await editar(c=>{for(const k of Object.keys(c))delete c[k];Object.assign(c,structuredClone(nova));c.dispositivos.push(...reais)},msg)){vista='perspectiva';sel=null;await montar();pintarVista();enquadrar();abrirPlanta()}
  }
  function abrirPlanta(){
    sel=null;cancelarModo();const vs=P().vistas,noCat=!demo&&(catalogo?.itens||[]).some(i=>i.comodo),pend=pendentes.filter(p=>!casa.dispositivos.find(d=>d.id===p.dispositivo)?.oculto);
    mostrarFicha('planta',cabeca('Planta da casa',casa.exemplo?'Você está vendo a planta de exemplo':casa.nome),[
      pend.length&&el('section',{class:'c4-sec c4-pend'},el('h3',{texto:pend.length+(pend.length===1?' aparelho sem ambiente':' aparelhos sem ambiente')}),el('p',{texto:'O nome do cômodo não existe nesta planta ou se repete. Escolha o lugar de cada um.'}),
        el('div',{class:'c4-lista'},pend.map(p=>el('button',{type:'button',onclick:()=>editarAparelho(p.dispositivo)},el('b',{texto:p.nome}),el('span',{texto:p.comodo||'Sem cômodo'}))))),
      !demo&&el('section',{class:'c4-sec'},el('h3',{texto:'Imagem'}),el('div',{class:'c4-chips'},bt(casa.exemplo?'Enviar minha planta':'Trocar a planta',()=>escolherImagem('superior')),
        !casa.exemplo&&vs.superior&&bt('Imagem em perspectiva',()=>escolherImagem('perspectiva')),noCat&&bt('Montar com os cômodos da casa',()=>{const c=casaDoCatalogo(casa.id,catalogo);trocarCasa(c,'Esquema montado com os cômodos da sua casa')}),!casa.exemplo&&bt('Usar a planta de exemplo',()=>trocarCasa(casaExemplo(casa.id,foto),'Planta de exemplo aberta'))),
        vs.superior?.esquema&&el('p',{class:'c4-nota',texto:'Este é um esquema provisório: posição e medida dos cômodos ainda não vieram da sua planta.'})),
      el('section',{class:'c4-sec'},el('h3',{texto:'Ambientes'}),el('div',{class:'c4-chips'},bt('Novo ambiente',novoAmbiente),bt('Ver todos',abrirBusca),bt('Desfazer última alteração',desfazer,{disabled:!historico.length}))),
      el('section',{class:'c4-sec'},el('h3',{texto:'Cenas da casa'}),el('div',{class:'c4-lista'},casa.cenas.filter(c=>c.escopo==='geral').map(c=>el('button',{type:'button',onclick:()=>editarCena(c.id)},el('b',{texto:c.nome}),el('span',{texto:c.alvo?'Cena da casa':quantos(planoDaCena(vivo(),c).passos.length)}))))),
      demo&&el('p',{class:'c4-nota',texto:'Nesta demonstração as alterações valem até fechar a página.'})]);pintar();
  }

  /* ---------- voz e edição pelo bot ---------- */
  const achaAmb=n=>{const r=interpretar('abrir '+n,{casa:vivo(),pavimento:pav});return r.acao==='abrir'?{a:A(r.ambiente)}:{r}};
  async function bot(args={},contexto){
    if(!demo&&(contexto!==origem||!vigente()))return {ok:false,erro:'Casa ou conta mudou.'};
    const op=args.operacao||'comando',f=(m,x={})=>({ok:false,erro:m,...x});
    if(op==='comando'){
      const r=await comandar(args.texto||'');
      return r.ok?{ok:true,simulacao:!!r.simulacao,confirmado:!!r.confirmado,mensagem:r.mensagem}:{ok:false,erro:r.mensagem||'Não entendi o pedido.',...(r.opcoes?{opcoes:r.opcoes}:{}),...(r.parcial?{parcial:true}:{})};
    }
    if(op==='listar')return {ok:true,simulacao:!temReal(),planta_de_exemplo:!!casa.exemplo,vista,periodo:noite?'noite':'dia',ambiente_aberto:sel?A(sel).nome:null,
      comodos:casa.ambientes.map(a=>nomeCompleto(casa,a)),cenas:casa.cenas.map(c=>c.nome+(c.escopo==='geral'?'':' · '+A(c.escopo)?.nome)),
      equipamentos:casa.dispositivos.filter(visivel).map(d=>({id:d.id,nome:d.nome,tipo:d.tipo,comodo:A(d.ambiente)?.nome||null,simulado:simulado(d),estado:rotulo(d,estado(d))})),sem_ambiente:pendentes.map(p=>p.nome)};
    if(op==='cancelar'){cancelarModo();painel.hidden=ficha==='nada';return {ok:true,salvo:false,mensagem:'Marcação cancelada.'}}
    if(op==='editar'){abrirPlanta();return {ok:true,salvo:false,mensagem:'Edição aberta.'}}
    if(op==='desfazer'){if(!historico.length)return f('Não há alteração para desfazer.');await desfazer();return {ok:true,salvo:true}}
    if(op==='mover'||op==='restaurar'){
      const n=normal(args.equipamento).replace(/\b(ar condicionado|split)\b/,'ar'),am=args.comodo?achaAmb(args.comodo):{};
      if(args.comodo&&!am.a)return f(am.r.mensagem,{opcoes:am.r.opcoes?.map(o=>o.texto)});
      let l=casa.dispositivos.filter(d=>visivel(d)&&(!am.a||d.ambiente===am.a.id)&&(normal(d.nome)===n||d.id===args.equipamento));
      if(!l.length)l=casa.dispositivos.filter(d=>visivel(d)&&(!am.a||d.ambiente===am.a.id)&&(d.tipo===n||n==='luz'&&ILUMINA.has(d.tipo)||n.length>3&&normal(d.nome).includes(n)));
      if(l.length!==1)return f(l.length?'Qual deles?':'Não encontrei esse aparelho na planta.',l.length?{opcoes:l.slice(0,8).map(d=>d.nome+' · '+A(d.ambiente)?.nome)}:{});
      const d=l[0];
      if(op==='restaurar')return await editar(c=>{delete c.dispositivos.find(x=>x.id===d.id).pos})?{ok:true,salvo:true}:f('Não consegui guardar.');
      const lado={esquerda:[.12,.5],direita:[.88,.5],superior:[.5,.12],cima:[.5,.12],fundo:[.5,.12],inferior:[.5,.88],baixo:[.5,.88],centro:[.5,.5]}[normal(args.parede).replace(/^parede /,'')];
      await naVista();const v=vista,q=areaNaVista(casa,A(d.ambiente),v),b=q?.p&&caixa(q.p);let pt=null;
      if(Number.isFinite(args.x)&&Number.isFinite(args.y))pt=[vistaAtual.w*args.x/100,vistaAtual.h*args.y/100];
      else if(lado&&b)for(let i=0;i<=10&&!pt;i++){const t=[b.x+b.w*(lado[0]+(.5-lado[0])*i/10),b.y+b.h*(lado[1]+(.5-lado[1])*i/10)];if(dentro(t,q.p))pt=t}
      const grava=p=>editar(c=>{const x=c.dispositivos.find(y=>y.id===d.id);x.pos={...x.pos,[v]:p.map(z=>Math.round(z*10)/10)}},d.nome+' reposicionado');
      if(pt){if(!dentroDaVista(pt))return f('Esse ponto está fora da planta.');return await grava(pt)?{ok:true,salvo:true,mensagem:'Posição guardada.'}:f('Não consegui guardar.')}
      marcar(d.nome,grava);return {ok:true,salvo:false,aguardando_toque:true,instrucao:'Toque no ponto desejado na planta. Ainda não foi alterado.'};
    }
    if(['criar_comodo','renomear_comodo','posicionar_comodo'].includes(op)){
      const novo=op==='criar_comodo',nome=String(args.novo_nome||(novo?args.comodo:'')||'').trim(),x=novo?{}:achaAmb(args.comodo||'');
      if(!novo&&!x.a)return f(x.r.mensagem,{opcoes:x.r.opcoes?.map(o=>o.texto)});
      if(op!=='posicionar_comodo'&&(!nome||nome.length>60||/[<>]/.test(nome)))return f('Informe o nome do cômodo.');
      if(op==='renomear_comodo')return await editar(c=>{c.ambientes.find(a=>a.id===x.a.id).nome=nome})?{ok:true,salvo:true}:f('Não consegui guardar.');
      let id=x.a?.id;if(novo){id=novoId('amb');if(!await editar(c=>{c.ambientes.push({id,pavimento:pav,nome,grupo:'Social',vistas:{}})},nome+' criado'))return f('Não consegui guardar.')}
      desenharArea(id);return {ok:true,salvo:novo,aguardando_toque:true,instrucao:'Toque nos cantos do cômodo e depois em Concluir.'};
    }
    return f('Operação desconhecida.');
  }

  /* ---------- partida ---------- */
  if(demo){preparar(structuredClone(demo.casa))}
  else{
    const lerCat=async()=>{try{return await parent.VinciPlantaCasa?.catalogo()||null}catch{return null}};
    catalogo=await lerCat();
    let c=await guarda.abrir();
    if(!c){
      const antigo=await sha(origem).then(local.legado).catch(()=>null);
      if(antigo?.imagem){
        try{const b=await createImageBitmap(new Blob([antigo.imagem],{type:antigo.tipo})),h=await sha(antigo.imagem);await local.guardarImagem(h,{tipo:antigo.tipo,dados:antigo.imagem});
          c=migrarLegado(chave.slice(0,24),antigo,{w:b.width,h:b.height},h);b.close();delete c.posicoesAntigas}catch{c=null}
      }
      c=c||casaExemplo(chave.slice(0,24),foto);
      if(antigo&&!antigo.imagem)for(const k of antigo.comodos||[]){const a=c.ambientes.find(x=>x.id==='ex-'+k.id);if(a&&k.nome)a.nome=k.nome}
      if(c.exemplo){const s=await associacoesAntigas(origem,catalogo).catch(()=>({}));for(const d of c.dispositivos)if(s[d.id])d.comandos=s[d.id]}
    }
    if(!vigente())return null;
    preparar(c);
    // Vínculo novo ou catálogo que chegou depois: refaz só os vínculos, sem perder edição.
    let assinatura=JSON.stringify(catalogo);
    const conferir=async()=>{
      if(fechado)return;if(!vigente()){status.textContent='Casa desconectada';api=null;return}
      if(ocupado||modo)return;const n=await lerCat(),a=JSON.stringify(n);if(a===assinatura||fechado||!vigente())return;
      assinatura=a;catalogo=n;preparar(limpar(casa));pintarCenas();pintar();if(ficha==='ambiente')atualizarFicha();
    };
    const pd=parent.document;pd.addEventListener('vinci-google-house-change',conferir);const rel=setInterval(conferir,15000);
    const volta=()=>{if(!document.hidden){conferir();guarda.sincronizar()}};document.addEventListener('visibilitychange',volta);
    window.addEventListener('pagehide',()=>{fechado=true;clearInterval(rel);pd.removeEventListener('vinci-google-house-change',conferir)},{once:true});
  }
  titulo.textContent=casa.exemplo&&!demo?'Casa 4D':casa.nome;
  try{const t=JSON.parse(localStorage.getItem(guardaTela)||'null');if(t){vista=t.vista||vista;noite=!!t.noite;if(casa.pavimentos.some(p=>p.id===t.pav))pav=t.pav;
    for(const [id,e] of t.sim||[]){const d=casa.dispositivos.find(x=>x.id===id);if(d&&simulado(d))estados.set(id,{...e,pendente:false})}}}catch{}
  await montar();pintarVista();pintarCenas();if(ficha==='nada')enquadrar();
  let larg=palco.clientWidth,alt=palco.clientHeight;
  new ResizeObserver(()=>{const w=palco.clientWidth,h=palco.clientHeight;if(!w||!h||w===larg&&h===alt)return;const giro=Math.abs(w-larg)>4;larg=w;alt=h;if(giro||!sel){enquadrar();if(sel)focar(sel)}else{limites();transformar()}}).observe(palco);
  window.VinciPlantaInterna={executar:bot};
  guarda?.sincronizar();
  return {comandar,estados,get casa(){return casa},get tela(){return {vista,noite,sel,pav,k:cur.k,base:cur.base,x:cur.x,y:cur.y,situ}},abrirAmbiente,trocarVista,editar,desfazer,bot,guarda,cumprir,pendentes:()=>pendentes};
}
