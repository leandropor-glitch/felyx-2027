/* Posições dos desenhos, em frações da planta visível sem zoom. */
const chave=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[-_]/g,' ').replace(/\bar condicionado\b/g,'ar').replace(/\b(ac|split)\b/g,'ar')
  .replace(/\b(televisao|televisor)\b/g,'tv').replace(/\blampada\b/g,'luz')
  .replace(/\b(da|do|de|na|no|a|o)\b/g,' ').replace(/\s+/g,' ').trim();
const salaIgual=(s,c)=>[c.id,c.nome].some(n=>chave(s)===chave(n));
const erro=msg=>({ok:false,erro:msg});
export function resolver(equipamentos,comodos,args,selecionado){
  const nome=chave(args.equipamento),filtro=chave(args.comodo);
  const grupo=equipamentos.filter(d=>!filtro||comodos.some(c=>c.id===d.room&&salaIgual(filtro,c)));
  const exatos=grupo.filter(d=>[d.name,d.id].some(n=>chave(n)===nome));
  const opcoes=exatos.length?exatos:grupo.filter(d=>nome===d.kind||(!nome&&d===selecionado));
  if(opcoes.length===1)return {item:opcoes[0]};
  if(opcoes.includes(selecionado))return {item:selecionado};
  if(opcoes.length>1)return {ok:false,erro:'Qual desses desenhos você quer mover?',opcoes:opcoes.map(d=>d.name)};
  return erro('Não identifiquei um desenho único. Consulte a lista da planta e peça o nome e o cômodo.');
}
export function dentro(p,poligono){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>1||p.y>1)return false;
  if(!poligono)return true;
  let sim=false;
  for(let i=0,j=poligono.length-1;i<poligono.length;j=i++){
    const [x,y]=poligono[i],[a,b]=poligono[j];
    if((y>p.y)!==(b>p.y)&&p.x<(a-x)*(p.y-y)/(b-y)+x)sim=!sim;
  }
  return sim;
}
export function localizar(args,area,projetar,limite){
  if(args.x!=null||args.y!=null){
    if(!Number.isFinite(args.x)||!Number.isFinite(args.y))return erro('Informe a largura e a altura em porcentagem.');
    const ponto={x:args.x/100,y:args.y/100};
    return dentro(ponto,limite)?{ponto}:erro('Esse ponto está fora da planta.');
  }
  const parede=chave(args.parede).replace(/^parede /,'').trim();
  const lado={esquerda:[.14,.5],direita:[.86,.5],superior:[.5,.16],inferior:[.5,.84],centro:[.5,.5],
    cima:[.5,.16],baixo:[.5,.84],fundo:[.5,.16]};
  if(!area||!Object.hasOwn(lado,parede))return {tocar:true};
  const [u,v]=lado[parede];
  const [[a,b],,[c,d]]=area;
  // Em uma fachada oblíqua, procure a primeira posição interna junto à parede.
  for(let i=0;i<=10;i++){
    const [x,y]=projetar((a+(c-a)*(u+(.5-u)*i/10))/1536,(b+(d-b)*(v+(.5-v)*i/10))/1024);
    if(dentro({x,y},limite)&&[[-.024,0],[.024,0],[0,-.015],[0,.015]].every(([dx,dy])=>dentro({x:x+dx,y:y+dy},limite)))return {ponto:{x,y}};
  }
  return {tocar:true};
}

// Preserva a pose projetada inicial. No caso da TV o desenho é um polígono absoluto.
export function criarPosicionador(equipamentos,plano){
  const inicial=equipamentos.map(d=>{
    const tela=d.kind==='tv';
    const b=tela&&d.g.getBBox();
    const m=!tela&&d.g.transform.baseVal.getItem(0).matrix;
    return {d,x:tela?b.x+b.width/2:m.e,y:tela?b.y+b.height/2:m.f,
      transform:d.g.getAttribute('transform')||'',left:d.chip?.style.left,top:d.chip?.style.top};
  });
  return atual=>{
    plano.querySelectorAll('.pino-voz').forEach(b=>b.remove());
    for(const {d,x,y,transform,left,top} of inicial){
      const p=atual.posicoes?.[d.id];
      const movido=dentro(p);
      d.g.dataset.equipamento=d.id;
      if(atual.imagem){
        if(!movido)continue;
        const b=document.createElement('span');b.className='pino pino-voz';
        b.textContent=d.name;b.style.left=p.x*100+'%';b.style.top=p.y*100+'%';
        b.style.pointerEvents='none';plano.append(b);
        continue;
      }
      const a=movido?p.x*1536:x,b=movido?p.y*1024:y;
      d.g.setAttribute('transform',movido?'translate('+(a-x)+' '+(b-y)+') '+transform:transform);
      if(d.glow){d.glow.setAttribute('cx',a);d.glow.setAttribute('cy',b);}
      if(d.chip){
        d.chip.style.left=movido?Math.min(97,Math.max(3,p.x*100))+'%':left;
        d.chip.style.top=movido?Math.min(96,Math.max(4,p.y*100+parseFloat(top)-y/1024*100))+'%':top;
      }
    }
  };
}

export function instalarVoz({origem,mesmo,plano,palco,janela,editar,ler,gravar,area,equipamentos,selecionado,projetar,limite,inverter,avisar}){
  const hud=parent.document.getElementById('hud');
  const vigente=()=>mesmo()&&hud?.dataset.tab==='casa4d'&&window.frameElement?.isConnected;
  let marcando=null,ocupado=false;
  function cancelar(){
    if(!marcando)return;
    clearTimeout(marcando.prazo);marcando.b.remove();marcando=null;
  }
  function tocar(nome,acao){
    cancelar();
    const b=document.createElement('button');
    b.type='button';b.id='cancelarPosicao4d';
    b.style.cssText='position:absolute;bottom:5px;left:50%;transform:translateX(-50%);z-index:7;border:0;border-radius:10px;background:#141414e8;color:white;padding:10px;max-width:95%;width:max-content;font-size:13px';
    b.textContent='Toque na posição de '+nome+' · Cancelar';
    b.onclick=cancelar;
    palco.append(b);
    marcando={b,acao,prazo:setTimeout(cancelar,60000)};
    return {ok:true,salvo:false,aguardando_toque:true,instrucao:'Toque no ponto desejado na planta. Ainda não foi alterado.'};
  }
  const monitor=new MutationObserver(()=>{if(!vigente())cancelar();});
  monitor.observe(hud,{attributes:true,attributeFilter:['data-tab']});
  window.addEventListener('pagehide',()=>{cancelar();monitor.disconnect();},{once:true});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelar();});
  editar.addEventListener('click',cancelar);
  // Captura antes de qualquer aparelho, inclusive ao reposicionar por cima de outro pino.
  plano.addEventListener('click',e=>{
    if(!marcando&&!ocupado)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!marcando||ocupado)return;
    if(!vigente()||janela.open){cancelar();return;}
    const rect=plano.getBoundingClientRect();
    const u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height;
    const ponto=ler().imagem&&ler().direcao==='girar'?{x:v,y:1-u}:{x:u,y:v};
    if(!dentro(ponto,ler().imagem?null:limite)){avisar('Toque dentro da planta');return;}
    const acao=marcando.acao;cancelar();
    acao(ponto).then(r=>{if(vigente()&&!r.ok)avisar(r.erro);});
  },true);
  async function aplicar(mutacao){
    if(!vigente()||ocupado||janela.open)return erro('Conclua a edição aberta e tente novamente.');
    ocupado=true;editar.disabled=true;
    try{
      const proximo=structuredClone(ler());
      mutacao(proximo);
      if(!await gravar(proximo,vigente)||!vigente())return erro('Não consegui confirmar a edição da planta.');
      avisar('Planta salva neste aparelho');
      return {ok:true,salvo:true,mensagem:'Planta atualizada neste aparelho.'};
    }catch{return erro('Não foi possível salvar neste aparelho.');}
    finally{ocupado=false;editar.disabled=false;}
  }
  async function executar(args,contexto){
    if(origem!==contexto||!vigente())return erro('Casa ou conta mudou.');
    const atual=ler(),op=args.operacao;
    if(op==='listar')return {ok:true,simulacao:true,comodos:atual.comodos.map(c=>c.nome),
      equipamentos:equipamentos.map(d=>({id:d.id,nome:d.name,comodo:atual.comodos.find(c=>c.id===d.room)?.nome,posicao:atual.posicoes?.[d.id]||null}))};
    cancelar();
    if(op==='cancelar')return {ok:true,salvo:false,mensagem:'Marcação cancelada.'};
    if(ocupado||janela.open)return erro('Conclua a edição em andamento.');
    if(op==='editar'){editar.click();return {ok:janela.open,salvo:false};}
    if(['mover','restaurar'].includes(op)){
      const resultado=resolver(equipamentos,atual.comodos,args,document.getElementById('ficha').hidden?null:selecionado());
      if(!resultado.item)return resultado;
      const d=resultado.item;
      if(op==='restaurar')return aplicar(n=>{if(n.posicoes)delete n.posicoes[d.id];});
      const destino=localizar(args,atual.imagem?null:area[d.room],projetar,atual.imagem?null:limite);
      if(destino.erro)return destino;
      const mudar=p=>aplicar(n=>{n.posicoes={...n.posicoes,[d.id]:p};});
      document.getElementById('ficha').hidden=true;
      return destino.tocar?tocar(d.name,mudar):mudar(destino.ponto);
    }
    if(!['criar_comodo','renomear_comodo','posicionar_comodo'].includes(op))return erro('Operação desconhecida.');
    const novo=op==='criar_comodo';
    const candidatos=atual.comodos.filter(c=>salaIgual(args.comodo,c));
    if(!novo&&candidatos.length!==1)return erro('Qual cômodo da planta?');
    const nome=String(args.novo_nome||(novo?args.comodo:candidatos[0]?.nome)||'').trim();
    if(!nome||nome.length>35||/[<>]/.test(nome))return erro('Informe o nome do cômodo com até 35 caracteres.');
    if(atual.comodos.some(c=>c.id!==(!novo&&candidatos[0].id)&&chave(c.nome)===chave(nome)))return erro('Esse nome já está em uso.');
    const mudar=p=>aplicar(n=>{
      const c=novo?{nome,id:'local-'+crypto.randomUUID()}:n.comodos.find(t=>t.id===candidatos[0].id);
      c.nome=nome;if(novo)n.comodos.push(c);
      if(p){
        const [x,y]=n.imagem?[p.x,p.y]:inverter(p.x,p.y);
        c.pos={x:x*100,y:y*100};
      }
    });
    if(op==='renomear_comodo')return mudar(null);
    const destino=localizar(args,null,projetar,atual.imagem?null:limite);
    if(destino.erro)return destino;
    return destino.tocar?tocar(nome,mudar):mudar(destino.ponto);
  }
  window.VinciPlantaInterna={executar};
}
