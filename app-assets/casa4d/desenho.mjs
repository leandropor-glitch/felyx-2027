/* Casa 4D · planta desenhada a partir da geometria salva. Serve quando não há imagem renderizada
   e continua interativa. Mobília e materiais são ilustrativos e saem marcados assim na ficha. */
import {normal,area,caixa,centro,dentro,projecao} from './modelo.mjs';
const PISO={madeira:['#b98a5c','#a87a4e'],pedra:['#ddd3c4','#cfc4b3'],ceramica:['#e6e0d6','#d6cfc3'],grama:['#7fa05a','#6f914c'],agua:['#4fb3cf','#3d9fbd'],asfalto:['#a9aaa8','#9b9c9a'],deck:['#c9a57a','#b8946a']};
export function especie(a){
  const n=normal(a.nome),t=(rx)=>rx.test(n);
  if(t(/piscina/))return 'piscina';if(t(/garagem|vaga/))return 'garagem';
  if(t(/jardim|quintal|canteiro|gramado/))return 'jardim';if(t(/gourmet|churrasq/))return 'gourmet';
  if(t(/banh|lavabo|wc/))return 'banho';if(t(/suite|quarto|dormit/))return 'quarto';
  if(t(/jantar|cafe|copa/))return 'mesa';if(t(/cozinha/))return 'cozinha';if(t(/servico|lavander/))return 'servico';
  if(t(/escrit|multiuso|estudo|office|biblio/))return 'escritorio';if(t(/varanda|terraco|externo|sacada|deck/))return 'varanda';
  if(t(/hall|circula|corredor|entrada/))return 'passagem';if(t(/sala|estar|living|home|cinema|tv/))return 'sala';
  return 'livre';
}
const piso={piscina:'deck',garagem:'asfalto',jardim:'grama',gourmet:'pedra',banho:'ceramica',quarto:'madeira',mesa:'madeira',cozinha:'ceramica',
  servico:'ceramica',escritorio:'madeira',varanda:'deck',passagem:'pedra',sala:'madeira',livre:'pedra'};
/* Blocos [x,y,w,h,altura,cor,raio] em fração do retângulo livre do cômodo. */
const MOVEIS={
  quarto:[[.18,.1,.64,.06,.55,'#8a6a4a'],[.2,.14,.6,.62,.32,'#f1ece2'],[.2,.46,.6,.3,.36,'#8d9a78'],[.24,.17,.22,.13,.42,'#fffdf8'],[.54,.17,.22,.13,.42,'#fffdf8'],[.04,.14,.13,.13,.3,'#a87c50'],[.83,.14,.13,.13,.3,'#a87c50']],
  sala:[[.14,.22,.72,.58,.01,'#d9cfbd'],[.2,.66,.6,.18,.34,'#b5673f'],[.2,.8,.6,.06,.55,'#a3582f'],[.38,.42,.24,.15,.2,'#5a4632'],[.26,.06,.48,.05,.3,'#6d4f35'],[.3,.055,.4,.02,.75,'#1d1f22']],
  mesa:[[.22,.28,.56,.44,.36,'#b98654'],[.3,.12,.13,.11,.42,'#eee6d8'],[.57,.12,.13,.11,.42,'#eee6d8'],[.3,.77,.13,.11,.42,'#eee6d8'],[.57,.77,.13,.11,.42,'#eee6d8']],
  cozinha:[[.05,.05,.16,.9,.46,'#e9e3d8'],[.05,.05,.16,.2,.85,'#b9bcbe'],[.42,.28,.28,.5,.46,'#f0ece4'],[.47,.36,.17,.14,.48,'#2b2d2f']],
  banho:[[.08,.08,.36,.24,.4,'#efe9df'],[.6,.08,.28,.3,.3,'#ffffff'],[.08,.56,.84,.36,.02,'#c9dbe0']],
  servico:[[.08,.08,.84,.26,.42,'#efe9df'],[.14,.12,.24,.2,.46,'#ffffff'],[.44,.12,.24,.2,.46,'#ffffff']],
  escritorio:[[.12,.08,.76,.22,.36,'#a87c50'],[.4,.36,.18,.16,.4,'#75806a'],[.1,.62,.3,.24,.35,'#8d9a78']],
  gourmet:[[.12,.06,.76,.13,.46,'#d9d3c8'],[.18,.08,.16,.09,.9,'#a5694a'],[.28,.42,.44,.34,.36,'#a87849']],
  varanda:[[.12,.2,.2,.6,.34,'#d8cdb9'],[.44,.38,.22,.24,.22,'#a87c50'],[.74,.22,.16,.2,.34,'#d8cdb9'],[.74,.58,.16,.2,.34,'#d8cdb9']],
  passagem:[],livre:[[.36,.36,.28,.28,.3,'#c7a27a']]};
/* Maior retângulo dentro do polígono, alinhado aos eixos, por amostragem. */
export function retangulo(p){
  const b=caixa(p),N=14,ok=[];
  for(let j=0;j<N;j++){ok[j]=[];for(let i=0;i<N;i++)ok[j][i]=dentro([b.x+b.w*(i+.5)/N,b.y+b.h*(j+.5)/N],p)}
  let m={s:0};const h=Array(N).fill(0);
  for(let j=0;j<N;j++){
    for(let i=0;i<N;i++)h[i]=ok[j][i]?h[i]+1:0;
    for(let i=0;i<N;i++){let a=h[i];for(let k=i;k<N&&a;k++){a=Math.min(a,h[k]);const s=a*(k-i+1);if(s>m.s)m={s,x:i,y:j-a+1,w:k-i+1,h:a}}}
  }
  return m.s?{x:b.x+b.w*m.x/N,y:b.y+b.h*m.y/N,w:b.w*m.w/N,h:b.h*m.h/N}:b;
}
const f=n=>Math.round(n*10)/10,pts=l=>l.map(q=>f(q[0])+','+f(q[1])).join(' ');
const tom=(c,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
function moveis(a,p,un){
  const e=especie(a),r=retangulo(p),l=[];
  const girar=e!=='jardim'&&e!=='garagem'&&(e==='mesa'||e==='gourmet'?r.h>r.w*1.25:r.w<r.h*.62&&e!=='quarto');
  const bloco=([x,y,w,h,z,c,raio])=>girar?{x:r.x+r.w*(1-y-h),y:r.y+r.h*x,w:r.w*h,h:r.h*w,z:z*un,c,raio}:{x:r.x+r.w*x,y:r.y+r.h*y,w:r.w*w,h:r.h*h,z:z*un,c,raio};
  if(e==='garagem'){
    const c=['#d9dbdc','#3b4045','#8a2f2a','#c8ccd0','#2e4660'],vert=r.h>r.w,lado=vert?r.w:r.h,comp=lado*1.35,n=Math.max(1,Math.min(8,Math.floor((vert?r.h:r.w)/comp)));
    for(let i=0;i<n;i++){
      const o=(i+.5)/n;
      const q=vert?{x:r.x+r.w*.22,y:r.y+r.h*o-comp*.42,w:r.w*.56,h:comp*.84}:{x:r.x+r.w*o-comp*.42,y:r.y+r.h*.22,w:comp*.84,h:r.h*.56};
      l.push({...q,z:.32*un,c:c[i%5],raio:.3},{x:q.x+q.w*(vert?.1:.28),y:q.y+q.h*(vert?.3:.1),w:q.w*(vert?.8:.42),h:q.h*(vert?.42:.8),z:.58*un,c:'#23282d',raio:.3});
    }
  }else if(e==='piscina')l.push({x:r.x+r.w*.1,y:r.y+r.h*.14,w:r.w*.8,h:r.h*.72,z:0,c:'#f0ece4',raio:.05},{x:r.x+r.w*.12,y:r.y+r.h*.18,w:r.w*.76,h:r.h*.64,z:0,agua:true,c:'#4fb3cf',raio:.05});
  else if(e==='jardim'){
    const b=caixa(p),passo=Math.max(un*1.5,Math.sqrt(area(p))/6);let n=0;
    for(let y=b.y+passo*.6;y<b.y+b.h;y+=passo)for(let x=b.x+passo*.6;x<b.x+b.w;x+=passo){
      const s=(Math.sin(x*12.9+y*78.2)*43758.5)%1,k=Math.abs(s);
      const q=[x+(k-.5)*passo*.5,y+(Math.abs(s*7%1)-.5)*passo*.5],ra=passo*(.16+k*.16);
      if(k>.42&&n<40&&[[ra,0],[-ra,0],[0,ra],[0,-ra]].every(([i,j])=>dentro([q[0]+i,q[1]+j],p))){l.push({arvore:true,x:q[0],y:q[1],r:ra,z:ra*1.7});n++}
    }
  }else for(const m of MOVEIS[e]||[])l.push(bloco(m));
  return l;
}
const defs=id=>`<defs>${Object.entries(PISO).map(([k,[a,b]])=>`<pattern id="${id}-${k}" width="${k==='madeira'||k==='deck'?60:36}" height="${k==='madeira'||k==='deck'?14:36}" patternUnits="userSpaceOnUse"><rect width="60" height="36" fill="${a}"/>${
  k==='madeira'||k==='deck'?`<path d="M0 .5H60M22 0V14" stroke="${b}" stroke-width="1"/>`:k==='grama'?`<path d="M6 10l2-5 2 5M22 26l2-5 2 5M28 9l1-4 2 4" stroke="${b}" fill="none"/>`:k==='agua'?`<path d="M0 12q9-6 18 0t18 0M0 28q9-6 18 0t18 0" stroke="${b}" fill="none"/>`:`<path d="M0 .5H36M.5 0V36" stroke="${b}"/>`}</pattern>`).join('')}</defs>`;
export function desenhar(casa,pav,vista,id='p4'){
  const s=pav.vistas.superior,am=casa.ambientes.filter(a=>a.pavimento===pav.id&&a.vistas?.superior?.p);
  const j=vista==='perspectiva'?projecao(s):null,P=j?j.ponto:q=>q;
  const areas=am.map(a=>area(a.vistas.superior.p)).sort((a,b)=>a-b);
  const un=Math.max(12,Math.sqrt(areas[Math.floor(areas.length/2)]||1e4)/4.2),alto=un*1.15;
  let o=defs(id)+`<rect x="0" y="0" width="${j?j.w:s.w}" height="${j?j.h:s.h}" fill="#cfc9bd"/>`;
  const ext=a=>a.grupo==='Exterior'||['jardim','garagem','piscina','varanda','gourmet'].includes(especie(a));
  const ordem=[...am].sort((a,b)=>Number(ext(b))-Number(ext(a))||area(b.vistas.superior.p)-area(a.vistas.superior.p));
  for(const a of ordem)o+=`<polygon points="${pts(a.vistas.superior.p.map(q=>P(q)))}" fill="url(#${id}-${piso[especie(a)]})"/>`;
  // Paredes: arestas dos cômodos internos. Portas, janelas e vãos salvos abrem a parede.
  const arestas=new Map();
  for(const a of am)if(!ext(a)){
    const p=a.vistas.superior.p;
    for(let i=0;i<p.length;i++){
      const q=[p[i],p[(i+1)%p.length]].map(v=>v.map(f)),k=JSON.stringify([...q].sort((x,y)=>x[0]-y[0]||x[1]-y[1]));
      if(!arestas.has(k))arestas.set(k,q);
    }
  }
  const vaos=pav.aberturas||[],paredes=[];
  for(const [A,B] of [...arestas.values(),...(pav.paredes||[])]){
    const dx=B[0]-A[0],dy=B[1]-A[1],c=Math.hypot(dx,dy);if(c<1)continue;
    const na=q=>{const t=((q[0]-A[0])*dx+(q[1]-A[1])*dy)/(c*c),d=Math.abs((q[0]-A[0])*dy-(q[1]-A[1])*dx)/c;return d<un*.35?t:null};
    const cortes=vaos.map(v=>({v,t:[na(v.a),na(v.b)]})).filter(x=>x.t[0]!==null&&x.t[1]!==null).map(x=>({v:x.v,a:Math.max(0,Math.min(...x.t)),b:Math.min(1,Math.max(...x.t))})).filter(x=>x.b>x.a).sort((x,y)=>x.a-y.a);
    const em=t=>[A[0]+dx*t,A[1]+dy*t];let t=0;
    for(const k of cortes){if(k.a>t)paredes.push({a:em(t),b:em(k.a),z:alto});paredes.push({a:em(k.a),b:em(k.b),z:k.v.tipo==='janela'?alto*.45:0,tipo:k.v.tipo});t=Math.max(t,k.b)}
    if(t<1)paredes.push({a:em(t),b:B,z:alto});
  }
  const grupos=am.map(a=>moveis(a,a.vistas.superior.p,un)),objetos=grupos.flat();
  if(!j){
    for(const m of objetos)o+=m.arvore?`<circle cx="${f(m.x)}" cy="${f(m.y)}" r="${f(m.r)}" fill="#4f7a3a"/><circle cx="${f(m.x-m.r*.25)}" cy="${f(m.y-m.r*.25)}" r="${f(m.r*.6)}" fill="#6a9850"/>`:
      `<rect x="${f(m.x)}" y="${f(m.y)}" width="${f(m.w)}" height="${f(m.h)}" rx="${f(Math.min(m.w,m.h)*(m.raio||.08))}" fill="${m.agua?`url(#${id}-agua)`:m.c}" stroke="#0002"/>`;
    for(const p of paredes)o+=p.z?`<path d="M${f(p.a[0])} ${f(p.a[1])}L${f(p.b[0])} ${f(p.b[1])}" stroke="${p.tipo==='janela'?'#8fc3d8':'#3a3733'}" stroke-width="${f(un*(p.tipo==='janela'?.14:.24))}" stroke-linecap="square"/>`:'';
    return o;
  }
  // Perspectiva: tudo do fundo para a frente, com altura de verdade.
  const fila=[];
  for(const p of paredes)if(p.z)fila.push([Math.max(p.a[1],p.b[1]),()=>{
    const v=[p.a,p.b],face=Math.abs(p.a[1]-p.b[1])<Math.abs(p.a[0]-p.b[0]);
    const e=un*.11,dx=p.b[0]-p.a[0],dy=p.b[1]-p.a[1],c=Math.hypot(dx,dy),n=[-dy/c*e,dx/c*e];
    const topo=[[p.a[0]+n[0],p.a[1]+n[1]],[p.b[0]+n[0],p.b[1]+n[1]],[p.b[0]-n[0],p.b[1]-n[1]],[p.a[0]-n[0],p.a[1]-n[1]]];
    return `<polygon points="${pts([P(v[0]),P(v[1]),P(v[1],p.z),P(v[0],p.z)])}" fill="${p.tipo==='janela'?'#bcdce6':face?'#efe7da':'#d8cebe'}" fill-opacity="${face?.9:.96}"/><polygon points="${pts(topo.map(q=>P(q,p.z)))}" fill="#3a3733"/>`;
  }]);
  // Um móvel sobre o outro segue a ordem do cômodo; árvore entra sozinha.
  const um=m=>{
    if(m.arvore){const [x,y]=P([m.x,m.y]),[,t]=P([m.x,m.y],m.z);
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(m.r)}" ry="${f(m.r*.5)}" fill="#0003"/><circle cx="${f(x)}" cy="${f(t)}" r="${f(m.r)}" fill="#4f7a3a"/><circle cx="${f(x-m.r*.25)}" cy="${f(t-m.r*.3)}" r="${f(m.r*.62)}" fill="#6f9e54"/>`}
    const c=[[m.x,m.y],[m.x+m.w,m.y],[m.x+m.w,m.y+m.h],[m.x,m.y+m.h]],meio=m.x+m.w/2<s.w/2;
    if(!m.z)return `<polygon points="${pts(c.map(q=>P(q)))}" fill="${m.agua?`url(#${id}-agua)`:m.c}"/>`;
    const L=meio?[c[1],c[2]]:[c[0],c[3]];
    return `<polygon points="${pts([P(L[0]),P(L[1]),P(L[1],m.z),P(L[0],m.z)])}" fill="${tom(m.c,.72)}"/><polygon points="${pts([P(c[3]),P(c[2]),P(c[2],m.z),P(c[3],m.z)])}" fill="${tom(m.c,.84)}"/><polygon points="${pts(c.map(q=>P(q,m.z)))}" fill="${m.c}"/>`;
  };
  for(const g of grupos){
    const arv=g.filter(m=>m.arvore),mob=g.filter(m=>!m.arvore);
    for(const m of arv)fila.push([m.y,()=>um(m)]);
    if(mob.length)fila.push([Math.max(...mob.map(m=>m.y+m.h)),()=>mob.map(um).join('')]);
  }
  fila.sort((a,b)=>a[0]-b[0]);
  return o+fila.map(x=>x[1]()).join('');
}
