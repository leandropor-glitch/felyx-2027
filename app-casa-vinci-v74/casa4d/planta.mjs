import {criarPosicionador,instalarVoz} from './edicao-voz.mjs?v=20261214-voz1';
// A identidade vem da conta verificada no app, nunca de parâmetros na URL.
export function vinculo() {
  try {
    if(parent===window || parent.document.documentElement.dataset.googleHouse!=='verified'
       || parent.VinciGoogleHouseAllowed?.()!==true) return null;
    const dono=parent.VinciGoogleHouseOwner?.(), casa=parent.VinciGoogleHouseBridge?.getState?.();
    const id=casa?.accountId || casa?.email;
    if(!dono || dono==='signed-out' || !id || !casa.structureId) return null;
    return JSON.stringify([document.documentElement.dataset.marca,dono,id,casa.structureId]);
  } catch {return null}
}

function banco(chave, valor, vigente) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('vinci-planta-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('plantas');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result, tx=db.transaction('plantas',valor?'readwrite':'readonly');
      const tab=tx.objectStore('plantas');
      const op=tab.get(chave);
      if(valor)op.onsuccess=()=>{
        // Comparar dentro da transação para não sobrescrever outra aba ou um rascunho antigo.
        if(!vigente()||(op.result?.revisao??0)!==(valor.revisao??0)){tx.abort();return;}
        valor.revisao=(valor.revisao??0)+1;
        tab.put(valor,chave);
      };
      tx.oncomplete=()=>{db.close();resolve(op.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}

// Planta fornecida, 1536 × 1024. A silhueta segue a varanda envidraçada,
// os recuos das janelas, a cozinha e a face externa da laje.
const perimetro = [
  [0,614],[93,250],[165,254],[165,263],[289,269],[290,262],[296,262],
  [306,203],[313,203],[339,76],[331,75],[345,14],[842,40],[843,44],
  [903,47],[904,43],[963,45],[965,110],[1013,113],[1013,117],
  [1126,122],[1126,119],[1194,122],[1212,269],[1256,271],[1257,275],
  [1335,279],[1336,274],[1402,277],[1522,983],[1500,1024],[1256,1024],
  [270,911],[266,902],[38,880],[21,854],[20,844],[0,813]
].map(([x,y])=>[x/1536,y/1024]);
const contorno='polygon('+perimetro.map(([x,y])=>x*100+'% '+y*100+'%').join(',')+')';

// Retificação projetiva em coordenadas normalizadas. As duas paredes externas
// ficam quase paralelas. A caixa é calculada pelos vértices, sem cortar cantos.
const inclinar=.155, nivelar=-.072, lateral=.034, fundo=.265;
function projetar(x,y){
  const d=1+lateral*x+fundo*y;
  return [(x+inclinar*y)/d,(nivelar*x+y)/d];
}
const vertices=perimetro.map(([x,y])=>projetar(x,y));
function faixa(i){
  const valores=vertices.map(p=>p[i]);
  const min=Math.min(...valores)-.002, max=Math.max(...valores)+.002;
  return [min,max-min];
}
const [esq,lx]=faixa(0),[topoFoto,ly]=faixa(1);
function normalizar(x,y){
  const [u,v]=projetar(x,y);
  return [(u-esq)/lx,(v-topoFoto)/ly];
}
function pontoSVG(x,y){
  const [u,v]=normalizar(x/1536,y/1024);
  return [u*1536,v*1024];
}
const silhueta='polygon('+perimetro.map(([x,y])=>{
  const [u,v]=normalizar(x,y);
  return u*100+'% '+v*100+'%';
}).join(',')+')';

// Projeta uma única vez na resolução da planta. Não depende de transformações
// 3D do compositor do WebKit. Zoom, giro do aparelho e luzes usam a mesma tela.
function renderizarPlanta(imagem,tela){
  const W=tela.width=1536,H=tela.height=1024;
  const ctx=tela.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(imagem,0,0,W,H);
  const foto=ctx.getImageData(0,0,W,H).data;
  const saida=ctx.createImageData(W,H), pixels=saida.data;
  // Inversa da projeção, amostrada no centro de cada pixel com filtro bilinear.
  for(let j=0;j<H;j++){
    const y=topoFoto+ly*(j+.5)/H;
    for(let i=0;i<W;i++){
      const x=esq+lx*(i+.5)/W;
      const d=1-inclinar*nivelar+(inclinar*lateral-fundo)*y+(fundo*nivelar-lateral)*x;
      const u=Math.min(W-1.001,Math.max(0,W*(x-inclinar*y)/d-.5));
      const v=Math.min(H-1.001,Math.max(0,H*(y-nivelar*x)/d-.5));
      const a=Math.floor(u),b=Math.floor(v),fx=u-a,fy=v-b;
      const p=4*(a+b*W),q=p+4*W,k=4*(i+j*W);
      for(let c=0;c<3;c++){
        const t=foto[p+c]*(1-fx)+foto[p+4+c]*fx;
        const s=foto[q+c]*(1-fx)+foto[q+4+c]*fx;
        pixels[k+c]=t*(1-fy)+s*fy;
      }
      pixels[k+3]=255;
    }
  }
  ctx.putImageData(saida,0,0);
}
function projetarCamadas(svg){
  for(const poligono of svg.querySelectorAll('polygon')){
    poligono.setAttribute('points',Array.from(poligono.points,p=>pontoSVG(p.x,p.y).join(',')).join(' '));
  }
  for(const grupo of svg.querySelectorAll('.dev:not(.k-tv)')){
    const m=grupo.transform.baseVal.getItem(0).matrix;
    const [x,y]=pontoSVG(m.e,m.f);
    grupo.setAttribute('transform','translate('+x+' '+y+')');
  }
  for(const luz of svg.querySelectorAll('.glow')){
    const [x,y]=pontoSVG(luz.cx.baseVal.value,luz.cy.baseVal.value);
    luz.setAttribute('cx',x);
    luz.setAttribute('cy',y);
  }
}
function fixarPonto(el,x,y){
  const [u,v]=projetar(x,y);
  el.style.left=(u-esq)*100/lx+'%';
  el.style.top=(v-topoFoto)*100/ly+'%';
}

export async function preparar({origem,equipamentos,area,selecionado,plano,foto,palco,nomes,abrir,avisar,zerar}) {
  const $=s=>document.querySelector(s), campo=$('#nome4d'), lista=$('#lista4d'), janela=$('#editor4d'),
    mapa=$('#mapa4d'), pre=mapa.querySelector('img'), cursor=mapa.querySelector('i'), msg=$('#msg4d'),
    escolher=$('#arquivo4d'), salvar=$('#ok4d'), editar=$('#editarPlanta');
  const original=foto.src, base={...nomes}, mesmo=()=>origem===vinculo();
  const padrao=()=>({comodos:Object.entries(base).map(([id,nome])=>({id,nome})),direcao:'auto'});
  let atual=padrao(), rascunho, sala, url, preview, chave, leitura=0;
  const erro='Não foi possível guardar neste aparelho.';
  // Zoom ancorado nos dedos. A planta, os ícones e os pinos se deslocam juntos.
  const raiz = document.documentElement;
  const pontos = new Map();
  const desenho=plano.querySelector(':scope > svg');
  const camada=document.createElement('div');
  camada.className='projecao';
  plano.prepend(camada);
  const tela=document.createElement('canvas');
  tela.setAttribute('role','img');
  tela.setAttribute('aria-label',foto.alt);
  camada.append(foto,tela,desenho);
  projetarCamadas(desenho);
  let pronta=false;
  function exibirFoto(){
    if(atual.imagem||pronta||!foto.complete||!foto.naturalWidth||foto.src!==original)return;
    renderizarPlanta(foto,tela);
    pronta=true;
  }
  desenho.setAttribute('preserveAspectRatio','none');
  // Ícones e nomes acompanham a foto sem distorcer o desenho do botão.
  for(const botao of plano.querySelectorAll('#chipsFoto .chip')){
    fixarPonto(botao,parseFloat(botao.style.left)/100,parseFloat(botao.style.top)/100);
  }
  const atualizarDesenhos=criarPosicionador(equipamentos,plano);
  let escala=1, dx=0, dy=0, largura=0, altura=0, gestoInicial, arrastou=false;
  const limitar=(valor,limite)=>Math.min(limite,Math.max(-limite,valor));
  function exibir(){
    dx=limitar(dx,Math.max(0,(largura*escala-palco.clientWidth)/2));
    const livre=palco.clientHeight;
    const faixa=Math.abs(altura*escala-livre)/2;
    dy=escala===1?0:limitar(dy,faixa);
    plano.style.setProperty('--x',dx+'px');
    plano.style.setProperty('--y',dy+'px');
    plano.style.setProperty('--zoom',escala);
  }
  function posicionar(){
    const w=palco.clientWidth,h=palco.clientHeight;
    if(!w||!h)return;
    const host=parent.document.documentElement;
    const duo=host.hasAttribute('data-duo-bordas');
    raiz.toggleAttribute('data-painel-duo',duo);
    // Usar todo o espaço entre cabeçalho e cenas. Não deslocar a planta
    // inteira pela altura do relógio que ocupa só o canto direito.
    const faixa=duo?document.querySelector('#app .topo'):palco;
    if(editar.parentElement!==faixa)faixa.append(editar);

    const razao=(foto.naturalWidth||1536)/(foto.naturalHeight||1024);
    // Preserva a correção fixa de plantas importadas anteriormente, sem controles de giro.
    const legado=atual.imagem && atual.direcao==='girar';
    const r=atual.imagem ? (legado?1/razao:razao) : Math.max(1.36,Math.min(1.78,w/(h)));
    altura=Math.min(w/r,h);
    largura=altura*r;
    plano.toggleAttribute('data-original',!atual.imagem);
    camada.style.clipPath=atual.imagem?'none':silhueta;
    foto.style.display=atual.imagem?'block':'none';
    tela.hidden=!!atual.imagem;
    exibirFoto();
    if((atual.imagem ? foto.complete && foto.naturalWidth : pronta) && mesmo()){
      raiz.dataset.plantaVisivel='1';
      window.frameElement?.dispatchEvent(new Event('vinci-planta-visivel'));
    }

    plano.style.setProperty('--largura',(legado?altura:largura)+'px');
    plano.style.setProperty('--altura',(legado?largura:altura)+'px');
    plano.style.setProperty('--giro',legado?'90deg':'0deg');
    escala=1;dx=dy=0;pontos.clear();gestoInicial=null;exibir();
  }
  function pontoLocal(e){
    const b=palco.getBoundingClientRect();
    return {x:e.clientX-b.left-b.width/2,y:e.clientY-b.top-b.height/2};
  }
  function gesto(){
    const [a,b]=pontos.values();
    if(!a)return null;
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1};
  }
  function inicio(){
    gestoInicial=pontos.size?{...gesto(),escala,dx,dy}:null;
  }
  function ampliar(de,para,vezes){
    escala=Math.max(1,Math.min(4,vezes));
    dx=para.x-(de.x-de.dx)*escala/de.escala;
    dy=para.y-(de.y-de.dy)*escala/de.escala;
    exibir();
  }
  const controle=e=>e.target.closest('#ficha,#editarPlanta,#editor4d,#aviso,#cancelarPosicao4d');
  palco.addEventListener('pointerdown',e=>{
    if(controle(e)||pontos.size>=2||e.button!==0)return;
    if(!pontos.size)arrastou=false;
    pontos.set(e.pointerId,pontoLocal(e));
    if(pontos.size>1)arrastou=true;
    inicio();
  });
  window.addEventListener('pointermove',e=>{
    if(!gestoInicial||!pontos.has(e.pointerId))return;
    pontos.set(e.pointerId,pontoLocal(e));
    const g=gesto();
    if(!arrastou && Math.hypot(g.x-gestoInicial.x,g.y-gestoInicial.y)<5)return;
    arrastou=true;
    if(!palco.hasPointerCapture(e.pointerId) && e.isTrusted){
      try{palco.setPointerCapture(e.pointerId)}catch{}
    }
    ampliar(gestoInicial,g,gestoInicial.escala*g.d/gestoInicial.d);
  });
  const fim=e=>{if(pontos.delete(e.pointerId))inicio()};
  for(const tipo of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(tipo,fim);
  palco.addEventListener('click',e=>{
    if(!arrastou||controle(e)||e.detail===0)return;
    e.stopImmediatePropagation();e.preventDefault();
  },true);
  palco.addEventListener('wheel',e=>{
    if(controle(e)||!e.deltaY)return;
    e.preventDefault();
    const p=pontoLocal(e);
    ampliar({...p,dx,dy,escala},p,escala*Math.exp(-e.deltaY*.002));
  },{passive:false});
  foto.addEventListener('load',posicionar);
  let paisagem=palco.clientWidth>palco.clientHeight;
  new ResizeObserver(()=>{
    if(!palco.clientWidth||!palco.clientHeight)return;
    const agora=palco.clientWidth>palco.clientHeight;
    if(agora!==paisagem){paisagem=agora;zerar()}
    posicionar();
  }).observe(palco);
  const postura=new MutationObserver(posicionar);
  postura.observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-duo-bordas','data-duo-fechado']});
  window.addEventListener('pagehide',()=>postura.disconnect(),{once:true});
  function aplicar(){
    if(!mesmo())return;
    if(url)URL.revokeObjectURL(url);
    url=atual.imagem?URL.createObjectURL(new Blob([atual.imagem],{type:atual.tipo})):null;
    foto.src=url||original;
    desenho.style.display=url?'none':'';
    plano.querySelector('#chipsFoto').style.display=url?'none':'';
    plano.querySelectorAll('.pino').forEach(e=>e.remove());
    for(const id of Object.keys(nomes))delete nomes[id];
    for(const c of atual.comodos){
      nomes[c.id]=c.nome;
      if(!c.pos)continue;
      const b=document.createElement('button');
      b.className='pino';b.type='button';b.textContent=c.nome;
      if(url){b.style.left=c.pos.x+'%';b.style.top=c.pos.y+'%'}
      else fixarPonto(b,c.pos.x/100,c.pos.y/100);
      b.onclick=()=>{if(mesmo())abrir(c.id)};
      plano.append(b);
    }
    atualizarDesenhos(atual);
    zerar();
    posicionar();
  }
  posicionar();
  try {
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(origem));
    chave=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    const salvo=await banco(chave);
    if(!mesmo())return;
    if(salvo)atual=salvo;
  } catch {chave=null;msg.textContent=erro}
  aplicar();
  editar.disabled=false;
  const limite=perimetro.map(([x,y])=>normalizar(x,y));
  function inverter(u,v){
    const x=esq+u*lx,y=topoFoto+v*ly;
    const d=1-inclinar*nivelar+(inclinar*lateral-fundo)*y+(fundo*nivelar-lateral)*x;
    return [(x-inclinar*y)/d,(y-nivelar*x)/d];
  }
  instalarVoz({origem,mesmo,plano,palco,janela,editar,ler:()=>atual,area,equipamentos,
    selecionado,projetar:normalizar,limite,inverter,avisar,
    gravar:async(proximo,vigente)=>{
      if(!chave||!vigente())return false;
      await banco(chave,proximo,vigente);
      if(!mesmo())return false;
      atual=proximo;aplicar();
      return true;
    }
  });
  function ponto(){
    cursor.hidden=!sala?.pos;
    if(!cursor.hidden){cursor.style.left=sala.pos.x+'%';cursor.style.top=sala.pos.y+'%'}
  }
  function selecionar(c) {
    sala=c;
    lista.replaceChildren(...rascunho.comodos.map(t=>new Option(t.nome,t.id)));
    lista.value=c?.id||'';
    campo.value=c?.nome||'';
    campo.disabled=!c;
    $('#remover4d').textContent=base[c?.id]?'Redefinir':'Remover';
    $('#remover4d').disabled=!c;
    ponto();
  }
  function desenhar(){
    if(preview) URL.revokeObjectURL(preview);
    preview=rascunho.imagem?URL.createObjectURL(new Blob([rascunho.imagem],{type:rascunho.tipo})):null;
    pre.style.clipPath=preview?'none':contorno;
    pre.src=preview||original;
    selecionar(rascunho.comodos[0]);
  }
  editar.onclick=()=>{
    if(!mesmo())return;
    $('#ficha').hidden=true;
    rascunho=structuredClone(atual);
    msg.textContent=chave?'':erro;
    desenhar();
    janela.showModal();
    janela.scrollTop=0;
  };
  $('#cancelar4d').onclick=()=>janela.close();
  janela.onclose=()=>{
    leitura++;salvar.disabled=false;rascunho=null;
    if(preview)URL.revokeObjectURL(preview);
    preview=null;pre.removeAttribute('src');escolher.value='';
  };
  lista.onchange=()=>selecionar(rascunho.comodos[lista.selectedIndex]);
  campo.oninput=()=>{sala.nome=campo.value.trim();lista.selectedOptions[0].textContent=sala.nome};
  $('#novo4d').onclick=()=>{
    if(sala&&!sala.nome){campo.focus();return}
    const novo={id:'local-'+crypto.randomUUID(),nome:'Novo cômodo',pos:{x:50,y:50}};
    rascunho.comodos.push(novo);selecionar(novo);campo.focus();campo.select();
  };
  $('#remover4d').onclick=()=>{
    const original=base[sala.id];
    if(original){sala.nome=original;delete sala.pos;selecionar(sala)}
    else {rascunho.comodos.splice(lista.selectedIndex,1);selecionar(rascunho.comodos[0])}
  };
  function marcar(e){
    if(!sala)return;
    const b=mapa.getBoundingClientRect(),limitar=(v,m)=>Math.max(m,Math.min(100-m,v));
    sala.pos={x:limitar(100*(e.clientX-b.left)/b.width,15),y:limitar(100*(e.clientY-b.top)/b.height,8)};
    ponto();
  }
  mapa.onpointerdown=e=>{mapa.setPointerCapture(e.pointerId);marcar(e)};
  mapa.onpointermove=e=>{if(mapa.hasPointerCapture(e.pointerId))marcar(e)};
  $('#trocar4d').onclick=()=>escolher.click();
  $('#original4d').onclick=()=>{
    leitura++;salvar.disabled=false;if(rascunho.imagem)delete rascunho.posicoes;
    delete rascunho.imagem;rascunho.direcao='auto';
    msg.textContent='';desenhar();
  };
  escolher.onchange=async()=>{
    const f=escolher.files[0];if(!f)return;
    const versao=++leitura;
    escolher.value='';salvar.disabled=true;
    const fonte=URL.createObjectURL(f);
    try {
      if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>16*1024*1024)throw Error();
      const teste=new Image();teste.src=fonte;await teste.decode();
      if(!teste.naturalWidth||teste.naturalWidth*teste.naturalHeight>50000000)throw Error();
      if(versao!==leitura||!mesmo())return;
      const dados=await f.arrayBuffer();
      if(versao!==leitura||!mesmo())return;
      delete rascunho.posicoes;
      rascunho.imagem=dados;rascunho.tipo=f.type;rascunho.direcao='auto';
      for(const c of rascunho.comodos)delete c.pos;
      msg.textContent='Toque na planta para posicionar o cômodo.';
      desenhar();
    } catch {if(versao===leitura)msg.textContent='Escolha um JPG, PNG ou WebP de até 16 MB e 50 MP.'}
    finally {URL.revokeObjectURL(fonte);if(versao===leitura)salvar.disabled=false}
  };
  $('#form4d').onsubmit=async e=>{
    e.preventDefault();
    if(!mesmo()||salvar.disabled||!rascunho)return;
    const vazio=rascunho.comodos.find(c=>!c.nome);
    if(vazio){selecionar(vazio);campo.focus();return}
    if(!chave){msg.textContent=erro;return}
    const salvarAgora=structuredClone(rascunho);
    salvar.disabled=true;
    try {
      await banco(chave,salvarAgora,mesmo);
      if(!mesmo())return;
      atual=salvarAgora;aplicar();janela.close();avisar('Planta salva neste aparelho');
    } catch {msg.textContent=erro}
    finally {salvar.disabled=false}
  };
}
