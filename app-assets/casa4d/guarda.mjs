/* Casa 4D · guarda e sincronia por conta e casa. Nada aqui aciona aparelho.
   Local: IndexedDB próprio; o banco antigo (vinci-planta-v1) e as associações antigas são só lidos.
   Conta: mesmo serviço já usado pelos cards (felyx-cenas), com o tipo casa4d-v1. Enquanto o servidor não responder
   com esse tipo, nada é enviado e a tela diz que ficou neste aparelho. */
import {FORMATO,validar,limpar,mesclar,normal} from './modelo.mjs';
export async function sha(v){
  const b=typeof v==='string'?new TextEncoder().encode(v):v;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
}
function abrir(nome,v,criar){
  return new Promise((ok,no)=>{
    const r=indexedDB.open(nome,v);let novo=false;
    r.onupgradeneeded=()=>{if(criar)criar(r.result);else{novo=true;r.transaction.abort()}};
    r.onsuccess=()=>ok(r.result);r.onerror=()=>novo?ok(null):no(r.error);
  });
}
const banco=()=>abrir('vinci-casa4d-v1',1,d=>{d.createObjectStore('casas');d.createObjectStore('imagens')});
async function op(loja,modo,fn){
  const d=await banco();
  try{return await new Promise((ok,no)=>{const t=d.transaction(loja,modo),r=fn(t.objectStore(loja));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>no(t.error||r?.error)})}
  finally{d.close()}
}
export const local={
  ler:k=>op('casas','readonly',s=>s.get(k)),gravar:(k,v)=>op('casas','readwrite',s=>s.put(v,k)),
  imagem:k=>op('imagens','readonly',s=>s.get(k)),guardarImagem:(k,v)=>op('imagens','readwrite',s=>s.put(v,k)),
  async legado(k){
    const d=await abrir('vinci-planta-v1',1,null).catch(()=>null);if(!d)return null;
    try{return await new Promise((ok,no)=>{const r=d.transaction('plantas').objectStore('plantas').get(k);r.onsuccess=()=>ok(r.result||null);r.onerror=()=>no(r.error)})}
    catch{return null}finally{d.close()}
  }};
/* Associações antigas, gravadas por hash. Só entram se o mesmo alvo ainda existir no catálogo. */
const SALAS_ANTIGAS={suite:'suite',quarto:'quarto',escritorio:'escritorio',banhoSuite:'banho da suite',banho:'banho social',sala:'sala',jantar:'jantar',varanda:'varanda',cozinha:'cozinha',hall:'hall e circulacao'};
const ANTIGOS={'luz-sala':'sala','luz-jantar':'jantar','luz-mesa':'jantar','luz-suite':'suite','luz-quarto':'quarto','luz-escr':'escritorio','luz-banhos':'banhoSuite','luz-banho':'banho','luz-circ':'hall','luz-coz':'cozinha','luz-hall':'hall','luz-var':'varanda','ar-sala':'sala','ar-suite':'suite','ar-quarto':'quarto','ar-escr':'escritorio','tv-sala':'sala','cort-var':'varanda','cort-suite':'suite','cort-quarto':'quarto','vent-var':'varanda','vent-escr':'escritorio','som-sala':'sala'};
const KIND={luz:'luz',ar:'ar',tv:'tv',cort:'cortina',vent:'ventilador',som:'som'};
export async function associacoesAntigas(origem,catalogo,armazem=localStorage){
  if(!catalogo?.escopo)return {};
  const h=(...d)=>sha(JSON.stringify(d)),alvos=new Map();
  for(const i of catalogo.itens)alvos.set(await h(catalogo.escopo,i.tipo,i.id),i);
  const r={};
  for(const [id,room] of Object.entries(ANTIGOS)){
    const kind=KIND[id.split('-')[0]];
    let s;try{s=JSON.parse(armazem.getItem('vinci.4d.associacao.v1.'+await h(catalogo.escopo,origem,id,kind,SALAS_ANTIGAS[room]))||'null')}catch{}
    if(!s?.alvos)continue;
    const c={},par=kind==='cortina'?['abrir','fechar']:['ligar','desligar'];
    for(const [k,v] of Object.entries(s.alvos)){
      const i=alvos.get(v);if(!i)continue;
      const acao=i.tipo==='cena'?'executar':k==='abrir'?'ligar':k==='fechar'?'desligar':k;
      if(k==='unica'&&i.acoes.includes('executar'))for(const p of par)c[p]={id:i.id,tipo:i.tipo,acao:'executar',nome:i.nome};
      else if(par.includes(k)&&i.acoes.includes(acao))c[k]={id:i.id,tipo:i.tipo,acao,nome:i.nome};
    }
    if(Object.keys(c).length)r['ex-'+id]=c;
  }
  return r;
}

export function servidor({url,token,produto,estrutura,buscar=fetch}){
  async function chamar(corpo){
    const t=token();if(!t)return null;
    const c=new AbortController(),p=setTimeout(()=>c.abort(),8000);
    try{const r=await buscar(url,{method:'POST',headers:{'Content-Type':'application/json'},signal:c.signal,body:JSON.stringify({...corpo,tipo:FORMATO,produto,estrutura,token:t})});
      const j=await r.json();return t===token()&&j?.tipo===FORMATO&&j.estrutura===estrutura?j:null}
    catch{return null}finally{clearTimeout(p)}
  }
  return {ler:()=>chamar({acao:'ler'}),salvar:(casa,base,edicao)=>chamar({acao:'salvar',casa,base,edicao}),
    lerImagem:s=>chamar({acao:'imagem-ler',sha:s}),salvarImagem:(s,tipo,dados)=>chamar({acao:'imagem-salvar',sha:s,mime:tipo,dados})};
}
const b64=b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;

/* Registro local: {casa, base, rev, pendente}. "base" é a última versão igual à do servidor. */
export function criarGuarda({chave,remoto=null,loja=local,vigente=()=>true,aoSituar=()=>{}}){
  let reg=null,fila=Promise.resolve(),conta=false;
  const situar=(s,extra={})=>{if(vigente())aoSituar({situacao:s,...extra})};
  async function imagens(casa){
    for(const p of casa.pavimentos)for(const v of Object.values(p.vistas)){
      if(!v.imagem||await loja.imagem(v.imagem))continue;
      const r=await remoto?.lerImagem(v.imagem);
      if(r?.ok&&typeof r.dados==='string'){const d=bin(r.dados);if(await sha(d)===v.imagem)await loja.guardarImagem(v.imagem,{tipo:r.mime,dados:d})}
    }
  }
  async function subirImagens(casa,base){
    const tem=new Set((base?.pavimentos||[]).flatMap(p=>Object.values(p.vistas).map(v=>v.imagem)));
    for(const p of casa.pavimentos)for(const v of Object.values(p.vistas))if(v.imagem&&!tem.has(v.imagem)){
      const i=await loja.imagem(v.imagem);if(i&&(await remoto.salvarImagem(v.imagem,i.tipo,b64(i.dados)))?.ok!==true)return false;
    }
    return true;
  }
  async function sincronizar(){
    if(!remoto||!vigente())return situar('aparelho');
    const r=await remoto.ler();
    if(!vigente())return;
    if(!r?.ok){situar(conta?'offline':'aparelho');return}
    conta=true;
    let rev=r.rev??null,deles=r.casa||null,conflitos=[];
    if(deles&&validar(deles).length){situar('aparelho');return}
    if(!reg||!reg.pendente){
      if(deles&&rev!==reg?.rev){reg={casa:deles,base:deles,rev,pendente:null};await loja.gravar(chave,reg);await imagens(deles);situar('conta',{casa:deles})}
      else situar(deles?'conta':'aparelho');
      if(!reg||deles||!reg.casa)return;
      reg.pendente=crypto.randomUUID();
    }
    for(let n=0;n<4&&vigente();n++){
      if(deles&&rev!==reg.rev){
        const m=mesclar(reg.base||deles,reg.casa,deles);
        if(validar(m.casa).length){situar('conflito');return}
        conflitos=m.conflitos;reg={...reg,casa:m.casa,base:deles,rev};await loja.gravar(chave,reg);
      }
      const id=reg.pendente,envio=structuredClone(reg.casa);
      if(!await subirImagens(envio,reg.rev===null?null:reg.base)){situar('offline');return}
      const s=await remoto.salvar(envio,reg.rev,id);
      if(!vigente())return;
      if(s?.ok){
        // "Salvo na conta" só depois de reler e encontrar a mesma edição.
        const c=await remoto.ler();
        if(!c?.ok){situar('offline');return}
        if(c.rev===s.rev&&JSON.stringify(c.casa)===JSON.stringify(envio)){
          const mudou=reg.pendente!==id;
          reg={...reg,base:envio,rev:s.rev,pendente:mudou?reg.pendente:null};await loja.gravar(chave,reg);
          if(!mudou){await imagens(reg.casa);situar('conta',{casa:reg.casa,conflitos});return}
          deles=envio;rev=s.rev;continue;
        }
        deles=c.casa;rev=c.rev;continue;
      }
      if(s?.erro==='versao_alterada'){deles=s.casa;rev=s.rev;continue}
      situar('offline');return;
    }
    situar('offline');
  }
  const enfileirar=f=>(fila=fila.then(f,f));
  return {
    async abrir(){reg=await loja.ler(chave).catch(()=>null)||null;if(reg&&validar(reg.casa).length)reg=null;return reg?.casa||null},
    salvar(casa){return enfileirar(async()=>{
      const c=limpar(casa),e=validar(c);if(e.length)throw Error(e[0]);
      if(!vigente())throw Error('A casa mudou.');
      const novo={casa:c,base:reg?.base||null,rev:reg?.rev??null,pendente:crypto.randomUUID()};
      await loja.gravar(chave,novo);reg=novo;
    })},
    sincronizar:()=>enfileirar(sincronizar),registro:()=>reg};
}
export {normal};
