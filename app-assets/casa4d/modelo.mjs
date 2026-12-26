/* Casa 4D · modelo da casa (VINCI-CASA4D-2212).
   casa → pavimento → ambiente → dispositivo, sempre por identificador estável.
   O nome é só rótulo: renomear ou repetir um nome nunca troca um vínculo.
   Sem DOM e sem rede. Vale para Felyx e Leda. */
export const FORMATO='casa4d-v1';
export const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[^a-z0-9%°]+/g,' ').trim();
export const novoId=p=>p+'-'+globalThis.crypto.randomUUID().slice(0,13);
export const TIPOS={luz:'Luz',dimmer:'Luz com dimmer',switch:'Interruptor',ar:'Ar-condicionado',tv:'TV',som:'Som',
  ventilador:'Ventilador',cortina:'Cortina'};
export const ILUMINA=new Set(['luz','dimmer']);
// Nada de segurança entra na planta. O nome do tipo é conferido na carga e no vínculo.
export const CRITICO=/(lock|door|gate|garage|camera|alarm|security|fechadura|porta|portao|tranca|cofre|gas|valvula)/;
export const GRUPOS=['Social','Íntimo','Serviço','Exterior'];
const num=v=>typeof v==='number'&&Number.isFinite(v);
const texto=(v,m=400)=>typeof v==='string'&&v.length<=m;

export function dentro([x,y],p){
  let sim=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)sim=!sim;
  }
  return sim;
}
export function area(p){
  let s=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  return Math.abs(s)/2;
}
export function caixa(p){
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
}
// Ponto interno mais folgado. O centro geométrico de um L pode cair fora do cômodo.
export function centro(p){
  const b=caixa(p);let melhor=null,folga=-1;
  for(let i=1;i<12;i++)for(let j=1;j<12;j++){
    const q=[b.x+b.w*i/12,b.y+b.h*j/12];
    if(!dentro(q,p))continue;
    let d=Infinity;
    for(let k=0,l=p.length-1;k<p.length;l=k++){
      const [ax,ay]=p[l],[bx,by]=p[k],dx=bx-ax,dy=by-ay,c=dx*dx+dy*dy;
      const t=c?Math.max(0,Math.min(1,((q[0]-ax)*dx+(q[1]-ay)*dy)/c)):0;
      d=Math.min(d,Math.hypot(q[0]-ax-t*dx,q[1]-ay-t*dy));
    }
    if(d>folga+1e-6){folga=d;melhor=q}
  }
  return melhor||[b.x+b.w/2,b.y+b.h/2];
}

export function capacidades(d){
  const c=d?.caps||{},t=d?.tipo;
  const r={liga:t!=='cortina'&&c.liga!==false};
  // O real diz o que aceita. Dimmer sem ajuste liberado fica com ligar, desligar e o controle completo.
  if(c.brilho||t==='dimmer'&&c.brilho===undefined&&!d.alvo)r.brilho=true;
  if(c.cor)r.cor=true;
  if(c.branco)r.branco=true;
  if(t==='ar'&&c.temperatura)r.temperatura={min:16,max:30,passo:1,...(typeof c.temperatura==='object'?c.temperatura:{})};
  if(Array.isArray(c.modos)&&c.modos.length)r.modos=c.modos;
  if(Array.isArray(c.velocidades)&&c.velocidades.length)r.velocidades=c.velocidades;
  if(t==='cortina')r.posicao=true;
  if(c.controle)r.controle=true;
  return r;
}

/* Devolve a lista de erros. Uma casa com erro não é aberta nem gravada. */
export function validar(casa){
  const e=[];
  if(casa?.formato!==FORMATO)return ['Formato desconhecido.'];
  if(!texto(casa.id,120)||!casa.id)e.push('Casa sem identificador.');
  const ids=new Set();
  const unico=(id,o)=>{if(!texto(id,160)||!id||ids.has(id))e.push(o+' com identificador ausente ou repetido.');ids.add(id)};
  const pav=new Map(),amb=new Map(),dev=new Set();
  for(const p of casa.pavimentos||[]){
    unico(p.id,'Pavimento');pav.set(p.id,p);
    for(const [v,q] of Object.entries(p.vistas||{}))
      if(!['superior','perspectiva'].includes(v)||!num(q.w)||!num(q.h)||q.w<=0||q.h<=0)e.push('Vista inválida em '+p.nome+'.');
  }
  if(!pav.size)e.push('A casa precisa de um pavimento.');
  for(const a of casa.ambientes||[]){
    unico(a.id,'Ambiente');amb.set(a.id,a);
    if(!texto(a.nome,60)||!a.nome.trim()||/[<>]/.test(a.nome))e.push('Nome de ambiente inválido.');
    const p=pav.get(a.pavimento);
    if(!p){e.push('Ambiente sem pavimento: '+a.nome);continue}
    for(const [v,q] of Object.entries(a.vistas||{})){
      const vista=p.vistas?.[v];
      if(!vista){e.push(a.nome+' usa uma vista que não existe.');continue}
      const pts=[...(q.p||[]),...(q.c?[q.c]:[])];
      if(q.p&&q.p.length<3||!pts.length||pts.some(t=>!Array.isArray(t)||!num(t[0])||!num(t[1])||t[0]<-2||t[1]<-2||t[0]>vista.w+2||t[1]>vista.h+2))
        e.push('Área inválida em '+a.nome+'.');
    }
  }
  for(const d of casa.dispositivos||[]){
    unico(d.id,'Aparelho');dev.add(d.id);
    if(!Object.hasOwn(TIPOS,d.tipo)||CRITICO.test(normal(d.alvo?.tipo)))e.push('Tipo não permitido na planta: '+d.nome);
    if(d.ambiente!==null&&!amb.has(d.ambiente))e.push('Aparelho sem ambiente: '+d.nome);
  }
  for(const c of casa.cenas||[]){
    unico(c.id,'Cena');
    if(c.escopo!=='geral'&&!amb.has(c.escopo))e.push('Cena sem ambiente: '+c.nome);
    for(const a of c.acoes||[])if(!dev.has(a.dispositivo))e.push('Cena com aparelho inexistente: '+c.nome);
  }
  return e;
}

/* Perspectiva gerada da própria geometria: mesma posição relativa, mesmas proporções no piso,
   entrada (parte de baixo da planta) na frente. Usada enquanto não houver imagem renderizada. */
export function projecao({w,h}){
  const k=.3,f=.8,alto=w*.07;
  return {w,h:Math.round(h*f+alto),alto,ponto([x,y],z=0){
    const t=1-y/h,d=1+k*t;
    return [w/2+(x-w/2)/d,alto+h*f*(1-t*(1+k)/d)-z/d];
  },inverso([X,Y]){
    const q=1-(Y-alto)/(h*f),t=q/(1+k-q*k),d=1+k*t;
    return [w/2+(X-w/2)*d,(1-t)*h];
  }};
}
export function garantirVistas(casa){
  for(const p of casa.pavimentos){
    const s=p.vistas?.superior;
    if(!s||p.vistas.perspectiva)continue;
    const com=casa.ambientes.filter(a=>a.pavimento===p.id&&a.vistas?.superior?.p);
    if(!com.length)continue;
    const j=projecao(s);
    p.vistas.perspectiva={w:j.w,h:j.h,gerada:true};
  }
  return casa;
}
/* Área de um ambiente na vista pedida. A gerada é calculada na hora: corrigir a planta corrige as duas. */
export function areaNaVista(casa,a,vista){
  const p=casa.pavimentos.find(x=>x.id===a.pavimento),v=p?.vistas?.[vista];
  if(!v)return null;
  if(!v.gerada)return a.vistas?.[vista]||null;
  const s=a.vistas?.superior;if(!s)return null;
  const j=projecao(p.vistas.superior);
  return {...(s.p?{p:s.p.map(q=>j.ponto(q))}:{}),c:j.ponto(s.c||centro(s.p))};
}
export function pontoNaVista(casa,d,vista){
  const a=casa.ambientes.find(x=>x.id===d.ambiente);if(!a)return null;
  const p=casa.pavimentos.find(x=>x.id===a.pavimento),v=p?.vistas?.[vista];
  if(d.pos?.[vista]&&!v?.gerada)return d.pos[vista];
  if(v?.gerada&&d.pos?.superior)return projecao(p.vistas.superior).ponto(d.pos.superior);
  const q=areaNaVista(casa,a,vista);
  return q?q.c||centro(q.p):null;
}
export function ambienteEm(casa,pav,vista,ponto){
  let r=null,menor=Infinity;
  for(const a of casa.ambientes){
    if(a.pavimento!==pav)continue;
    const q=areaNaVista(casa,a,vista);
    if(!q?.p||!dentro(ponto,q.p))continue;
    const m=area(q.p);if(m<menor){menor=m;r=a}
  }
  return r;
}

/* Vincula o catálogo real, sempre por ID. O nome do cômodo só sugere o ambiente quando ele é único;
   homônimos ficam em "pendentes" para a pessoa escolher. Uma escolha manual nunca é refeita. */
export function vincularCatalogo(casa,catalogo){
  const c=structuredClone(casa),itens=(catalogo?.itens||[]).filter(i=>i?.id&&i.tipo&&!CRITICO.test(normal(i.tipo)));
  const conta=new Map();for(const i of itens)conta.set(i.tipo+'|'+i.id,(conta.get(i.tipo+'|'+i.id)||0)+1);
  const pendentes=[],vivos=new Set();
  const lugar=n=>{const k=normal(n);if(!k)return [];
    const e=c.ambientes.filter(a=>(a.comodos||[]).some(x=>normal(x)===k)||normal(a.nome)===k);
    return e.length?e:c.ambientes.filter(a=>apelidosBase(a.nome).includes(k))};
  c.cenasReais=[];
  for(const i of itens){
    if(conta.get(i.tipo+'|'+i.id)!==1)continue;
    const chave=i.tipo+'|'+i.id;vivos.add(chave);
    if(i.tipo==='cena'){
      const l=lugar(i.comodo);
      c.cenasReais.push({id:i.id,nome:i.nome,ambiente:l.length===1?l[0].id:null});continue;
    }
    if(!Object.hasOwn(TIPOS,i.tipo))continue;
    const caps={liga:i.acoes.includes('ligar'),controle:i.acoes.includes('controle'),...(i.capacidades||{})};
    const ja=c.dispositivos.find(d=>d.alvo?.id===i.id&&d.alvo.tipo===i.tipo);
    if(ja){
      Object.assign(ja,{caps,disponivel:true,acoes:i.acoes});if(!ja.nomeManual)ja.nome=i.nome;
      if(ja.ambiente===null)pendentes.push({dispositivo:ja.id,nome:ja.nome,comodo:i.comodo,opcoes:lugar(i.comodo).map(a=>a.id)});
      continue;
    }
    const l=lugar(i.comodo),d={id:'real-'+i.tipo+'-'+i.id,ambiente:l.length===1?l[0].id:null,tipo:i.tipo,nome:i.nome,caps,
      acoes:i.acoes,alvo:{id:i.id,tipo:i.tipo},disponivel:true,origem:'casa'};
    c.dispositivos.push(d);
    if(l.length!==1)pendentes.push({dispositivo:d.id,nome:d.nome,comodo:i.comodo,opcoes:l.map(a=>a.id)});
  }
  // Um aparelho que sumiu do catálogo fica guardado, com a edição, e sem comando.
  for(const d of c.dispositivos)if(d.alvo&&!vivos.has(d.alvo.tipo+'|'+d.alvo.id))d.disponivel=false;
  for(const s of c.cenas)if(s.alvo)s.disponivel=vivos.has('cena|'+s.alvo.id);
  return {casa:c,pendentes};
}
/* O que vai para o armazenamento: sem estado, sem capacidade em cache e sem lista da central. */
export function limpar(casa){
  const c=structuredClone(casa);delete c.cenasReais;
  for(const d of c.dispositivos)if(d.alvo){delete d.disponivel;delete d.caps;delete d.acoes}
  for(const s of c.cenas)delete s.disponivel;
  return c;
}

export function apelidosBase(nome){
  const n=normal(nome).replace(/ da casa$/,''),r=new Set([n]);
  const m=n.match(/^(sala|area|mesa|jardim|banho|banheiro|canteiros?) (?:de |do |da |dos |das )?(.+)$/);
  if(n==='sala de estar'){r.add('sala');r.add('estar')}
  else if(m&&m[1]!=='banho'&&m[1]!=='banheiro'&&m[1]!=='jardim'&&m[1]!=='mesa')r.add(m[2]);
  if(n==='sala de jantar'){r.add('mesa de jantar');r.add('mesa do jantar')}
  if(/^banho\b/.test(n))r.add(n.replace(/^banho/,'banheiro'));
  if(/^banheiro\b/.test(n))r.add(n.replace(/^banheiro/,'banho'));
  if(/^suite\b/.test(n)&&n!=='suite'){r.add(n.replace(/^suite /,'quarto '));if(/master|principal/.test(n)){r.add('master');r.add('suite principal');r.add('quarto principal')}}
  if(/ e /.test(n))for(const p of n.split(' e '))if(p.length>3)r.add(p);
  if(/lavanderia|area de servico/.test(n)){r.add('lavanderia');r.add('servico')}
  if(n==='hall e circulacao'||n==='circulacao')r.add('corredor');
  return [...r];
}

/* Junta edições de dois telefones. Compara por ID e por campo contra a base comum.
   Campo mexido dos dois lados: vale o do servidor, e o caso volta em "conflitos". */
export function mesclar(base,meu,deles){
  const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b),conflitos=[],r=structuredClone(deles);
  for(const k of ['nome','apelidos','escopos'])if(!igual(meu[k],base?.[k])){
    if(igual(deles[k],base?.[k]))r[k]=structuredClone(meu[k]);else if(!igual(meu[k],deles[k]))conflitos.push(k);
  }
  for(const l of ['pavimentos','ambientes','dispositivos','cenas']){
    const b=new Map((base?.[l]||[]).map(x=>[x.id,x])),d=new Map((r[l]||[]).map(x=>[x.id,x])),m=new Map((meu[l]||[]).map(x=>[x.id,x]));
    for(const [id,x] of m){
      const o=b.get(id),y=d.get(id);
      if(!o){if(!y)d.set(id,x);continue}
      if(!y){if(!igual(x,o))conflitos.push(l+':'+(x.nome||id));continue}
      const z={...y};
      for(const k of new Set([...Object.keys(x),...Object.keys(o)])){
        if(igual(x[k],o[k]))continue;
        if(igual(y[k],o[k])){if(k in x)z[k]=x[k];else delete z[k]}
        else if(!igual(x[k],y[k]))conflitos.push((x.nome||id)+' · '+k);
      }
      d.set(id,z);
    }
    for(const [id,o] of b)if(!m.has(id)&&d.has(id)&&igual(d.get(id),o))d.delete(id);
    r[l]=[...d.values()];
  }
  // Um lado pode ter apagado o ambiente que o outro usa. O aparelho e a cena não se perdem.
  const amb=new Set(r.ambientes.map(a=>a.id)),dev=new Set(r.dispositivos.map(d=>d.id));
  for(const x of r.dispositivos)if(x.ambiente!==null&&!amb.has(x.ambiente))x.ambiente=null;
  for(const c of r.cenas){if(c.escopo!=='geral'&&!amb.has(c.escopo))c.escopo='geral';c.acoes=(c.acoes||[]).filter(a=>dev.has(a.dispositivo))}
  return {casa:r,conflitos};
}
export const casaVazia=(id,nome='Minha casa')=>({formato:FORMATO,id,nome,exemplo:false,
  pavimentos:[{id:'pav-1',nome:'Térreo',vistas:{}}],ambientes:[],dispositivos:[],cenas:[]});
