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

function banco(chave, valor) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('vinci-planta-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('plantas');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result, tx=db.transaction('plantas',valor?'readwrite':'readonly');
      const tab=tx.objectStore('plantas');
      const op=valor?tab.put(valor,chave):tab.get(chave);
      tx.oncomplete=()=>{db.close();resolve(op.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}

export async function preparar({origem,plano,foto,palco,nomes,abrir,avisar,zerar}) {
  const $=s=>document.querySelector(s), campo=$('#nome4d'), lista=$('#lista4d'), janela=$('#editor4d'),
    mapa=$('#mapa4d'), pre=mapa.querySelector('img'), cursor=mapa.querySelector('i'), msg=$('#msg4d'),
    escolher=$('#arquivo4d'), salvar=$('#ok4d'), editar=$('#editarPlanta'), ajuste=$('#direcao4d');
  const original=foto.src, base={...nomes}, mesmo=()=>origem===vinculo();
  const padrao=()=>({comodos:Object.entries(base).map(([id,nome])=>({id,nome})),direcao:'auto'});
  let atual=padrao(), rascunho, sala, url, preview, chave, leitura=0;
  const erro='Não foi possível guardar neste aparelho.';
  function posicionar(graus=0) {
    const w=palco.clientWidth,h=palco.clientHeight;
    if(!w||!h)return;
    const r=(foto.naturalWidth||1536)/(foto.naturalHeight||1024);
    // A rotação do aparelho já é tratada pelo navegador. Só ajuste a escala.
    // Uma imagem importada de lado pode ser endireitada manualmente pelo usuário.
    const giro=(atual.imagem && atual.direcao==='girar'?90:0)+graus;
    const a=giro*Math.PI/180, x=Math.abs(Math.cos(a)), y=Math.abs(Math.sin(a));
    const altura=Math.min(w/(r*x+y),h/(r*y+x));
    plano.style.setProperty('--largura',altura*r+'px');
    plano.style.setProperty('--altura',altura+'px');
    plano.style.setProperty('--giro',giro+'deg');
  }
  plano.girar=posicionar;
  foto.addEventListener('load',()=>posicionar(plano.angulo||0));
  let paisagem=palco.clientWidth>palco.clientHeight;
  new ResizeObserver(()=>{
    if (!palco.clientWidth || !palco.clientHeight) return;
    const agora=palco.clientWidth>palco.clientHeight;
    if(agora!==paisagem){paisagem=agora;zerar()}
    posicionar(plano.angulo||0);
  }).observe(palco);
  function aplicar(){
    if(!mesmo())return;
    if(url)URL.revokeObjectURL(url);
    url=atual.imagem?URL.createObjectURL(new Blob([atual.imagem],{type:atual.tipo})):null;
    foto.src=url||original;
    for(const e of plano.querySelectorAll(':scope > svg, :scope > #chipsFoto')){
      if(e.parentElement===plano)e.style.display=url?'none':'';
    }
    plano.querySelectorAll('.pino').forEach(e=>e.remove());
    for(const id of Object.keys(nomes))delete nomes[id];
    for(const c of atual.comodos){
      nomes[c.id]=c.nome;
      if(!c.pos)continue;
      const b=document.createElement('button');
      b.className='pino';b.type='button';b.textContent=c.nome;
      b.style.left=c.pos.x+'%';b.style.top=c.pos.y+'%';
      b.onclick=()=>{if(mesmo())abrir(c.id)};
      plano.append(b);
    }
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
  } catch {msg.textContent=erro}
  aplicar();
  editar.disabled=false;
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
    pre.src=preview||original;
    ajuste.disabled=!rascunho.imagem;
    ajuste.value=rascunho.direcao||'auto';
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
    leitura++;salvar.disabled=false;delete rascunho.imagem;rascunho.direcao='auto';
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
      rascunho.imagem=dados;rascunho.tipo=f.type;rascunho.direcao='auto';
      for(const c of rascunho.comodos)delete c.pos;
      msg.textContent='Toque na planta para posicionar o cômodo.';
      desenhar();
    } catch {if(versao===leitura)msg.textContent='Escolha um JPG, PNG ou WebP de até 16 MB e 50 MP.'}
    finally {URL.revokeObjectURL(fonte);if(versao===leitura)salvar.disabled=false}
  };
  ajuste.onchange=()=>{rascunho.direcao=ajuste.value};
  $('#form4d').onsubmit=async e=>{
    e.preventDefault();
    if(!mesmo()||salvar.disabled||!rascunho)return;
    const vazio=rascunho.comodos.find(c=>!c.nome);
    if(vazio){selecionar(vazio);campo.focus();return}
    if(!chave){msg.textContent=erro;return}
    const salvarAgora=structuredClone(rascunho);
    salvar.disabled=true;
    try {
      await banco(chave,salvarAgora);
      if(!mesmo())return;
      atual=salvarAgora;aplicar();janela.close();avisar('Planta salva neste aparelho');
    } catch {msg.textContent=erro}
    finally {salvar.disabled=false}
  };
}
