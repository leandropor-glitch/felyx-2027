/* node testes/casa4d/tela.test.cjs [pasta-de-provas] · Playwright/Chromium com perfis de iPhone, iPad e Android.
   MARCA=leda RAIZ=../leda-2027 roda a Leda; SO=trecho roda só os casos com esse trecho no nome; CASA_REF=casa.json liga os casos das 22 áreas. Página pai mínima com o vínculo e a central falsos. Nenhuma rede externa. */
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const MARCA=process.env.MARCA||'felyx',RAIZ=path.resolve(process.env.RAIZ||path.join(__dirname,'../..')),APP=MARCA==='leda'?'app-leda':'app',OUT=process.argv[2]||'',REF=process.env.CASA_REF;
const MIME={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png'};
const pai=`<!doctype html><html data-google-house="verified" data-produto2027="${MARCA}"><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%}#aba4d{position:fixed;inset:0 0 76px}iframe{border:0;width:100%;height:100%}</style>
<div id=hud data-tab=casa4d><button data-tab-target=casa4d hidden></button><section id=aba4d></section></div><script>
let casa={structureId:'ponte:1',accountId:'k'};window.pedidos=[];window.modo='ok';
const I=(id,nome,tipo,comodo,x={})=>({id,nome,tipo,comodo,acoes:tipo==='cena'?['executar']:['ligar','desligar',...(['dimmer','ar'].includes(tipo)?['controle']:[])],...x});
window.itens=[I('L1','Trilho','dimmer','Sala',{capacidades:{brilho:true}}),I('A1','Split','ar','Sala',{capacidades:{temperatura:{min:17,max:30,passo:1},modos:['COOL','AUTO'],velocidades:['LOW','HIGH']}}),I('L2','Luz','luz','Quarto'),I('S1','Filme','cena','Sala'),I('X1','Luz do ateliê','luz','Ateliê')];
window.VinciGoogleHouseAllowed=()=>true;window.VinciGoogleHouseOwner=()=>'dono';window.VinciGoogleHouseBridge={getState:()=>({...casa,verified:true})};window.trocar=c=>{casa=c;document.dispatchEvent(new Event('vinci-google-house-change'))};
const resp=(p,e)=>{pedidos.push(p);const m=modo;if(m==='cai')throw Error('rede');return {ok:true,enviado:true,confirmado:m==='ok',estado:m==='ok'?e:{}}};
window.VinciPlantaCasa={catalogo:async()=>({escopo:'e-'+casa.structureId,itens:structuredClone(itens)}),executar:async p=>resp(p,{}),ajustar:async p=>resp(p,{ligado:true,[({ventilacao:'velocidade'})[p.op]||p.op]:p.valor})};
const f=document.createElement('iframe');f.src='/${APP}/casa4d/interativa.html';f.addEventListener('vinci-planta-visivel',()=>{window.visivel=1});aba4d.append(f)</script><script src="/${APP}/voz-planta.js"></script>`;
const demo=`<!doctype html><html lang=pt-BR data-marca=${MARCA}><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="/app-assets/casa4d/tela.css"><title>Casa 4D</title><main id=casa4d></main><script type=module>import {iniciar} from '/app-assets/casa4d/tela.mjs';const casa=await (await fetch('/ref.json')).json();
if(location.search){for(const p of casa.pavimentos){delete p.vistas.perspectiva;delete p.vistas.superior.arquivo}for(const a of casa.ambientes)delete a.vistas.perspectiva}window.__casa4d=await iniciar({marca:'${MARCA}',demo:{casa,imagens:{'casa.jpg':'/ref/casa.jpg','superior.jpg':'/ref/superior.jpg'}}})</script>`;
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const T=(t,b)=>{s.writeHead(200,{'content-type':t+(/^(text|application)/.test(t)?'; charset=utf-8':'')});s.end(b)};
  if(u==='/pai')return T('text/html',pai);if(u==='/demo')return T('text/html',demo);if(u==='/ref.json')return T('application/json',fs.readFileSync(REF));
  const f=u.startsWith('/ref/')?path.join(path.dirname(REF||'/'),u.slice(5)):path.join(RAIZ,u);fs.readFile(f,(e,b)=>e?(s.writeHead(404),s.end()):T(MIME[path.extname(f)]||'text/plain',b))});
let n=0,total=0;const res=[];async function caso(nome,fn){if(process.env.SO&&!nome.includes(process.env.SO))return;total++;try{await fn();res.push('ok   '+nome);n++}catch(e){res.push('FALHA '+nome+'\n     '+String(e.message).split('\n').slice(0,6).join('\n     '));process.exitCode=1}}
(async()=>{
 await new Promise(r=>srv.listen(0,r));const B='http://localhost:'+srv.address().port,b=await chromium.launch();
 const P={iphone:devices['iPhone 15 Pro'],'iphone-deitado':devices['iPhone 15 Pro landscape'],ipad:devices['iPad Pro 11'],android:devices['Pixel 7']};
 const novo=async(p,u,ctx)=>{const {defaultBrowserType,...o}=P[p];const c=ctx||await b.newContext({...o,serviceWorkers:'block'});await c.route(x=>x.hostname!=='localhost',r=>r.abort());const g=await c.newPage();g.erros=[];g.on('pageerror',e=>g.erros.push(e.message));await g.goto(B+u);return {c,g}};
 const foto=(g,f)=>OUT&&g.screenshot({path:path.join(OUT,MARCA+'-'+f+'.png')});
 if(REF)await Promise.all(Object.keys(P).map(p=>caso(p+': 22 áreas tocadas com o dedo nas duas vistas abrem o mesmo painel',async()=>{
  const {c,g}=await novo(p,'/demo');let diretos=0;await g.waitForFunction('window.__casa4d');await g.waitForTimeout(300);await foto(g,p+'-inicio');
  for(const v of ['perspectiva','superior']){
   await g.tap(`.c4-seg button:text-is("${v==='superior'?'Superior':'Perspectiva'}")`);
   const l=await g.evaluate(()=>__casa4d.casa.ambientes.map(a=>[a.id,a.nome]));
   for(const [id,nome] of l){
    await g.evaluate(()=>__casa4d.cumprir({acao:'enquadrar'}));await g.waitForTimeout(420);
    const pt=await g.evaluate(([id,v])=>{const t=__casa4d.tela,a=__casa4d.casa.ambientes.find(x=>x.id===id).vistas[v].c,r=document.querySelector('.c4-svg').getBoundingClientRect();return [r.left+a[0]*t.k+t.x,r.top+a[1]*t.k+t.y]},[id,v]);
    // Botões de vista e zoom ficam por cima dos cantos: desloca a planta como a pessoa faria.
    await g.touchscreen.tap(...pt);
    let h=await g.locator('.c4-ficha h2').textContent({timeout:700}).catch(()=>null);
    if(h===nome)diretos++;else{const coberto=await g.evaluate(([x,y])=>!document.elementFromPoint(x,y)?.closest('.c4-svg'),pt);assert.ok(coberto,nome+' '+v+' abriu '+h+' '+JSON.stringify([pt,await g.evaluate(()=>__casa4d.tela)]));await g.evaluate(id=>__casa4d.abrirAmbiente(id),id);h=await g.locator('.c4-ficha h2').textContent()}
    assert.equal(h,nome);
    if(id==='sala'){assert.equal(await g.locator('.c4-ficha input[type=range]').count(),1);await g.waitForTimeout(400);await foto(g,p+'-'+v+'-sala')}
   }
  }
  assert.deepEqual(g.erros,[]);res.push('     '+p+': '+diretos+' de 44 no toque direto');assert.ok(diretos>=38,'toques diretos '+diretos);await c.close();
 })));

 if(REF)await caso('comandos de aceite pelo campo de texto, dia/noite e vista preservam seleção e estados',async()=>{
  const {c,g}=await novo('iphone','/demo');await g.waitForFunction('window.__casa4d');const est=id=>g.evaluate(i=>__casa4d.estados.get(i),id);
  const diz=async t=>{await g.fill('#c4-comando',t);await g.press('#c4-comando','Enter');await g.waitForTimeout(450)};
  const fecha=()=>g.tap('.c4-cab [aria-label=Fechar]');
  await diz('abrir suíte 2');assert.equal(await g.locator('.c4-ficha h2').textContent(),'Suíte 2');await fecha();
  await diz('luz da mesa de jantar a 50%');assert.equal((await est('luz-jantar')).brilho,50);await fecha();
  await diz('ar da sala a 23 graus');assert.equal((await est('ar-sala')).temperatura,23);await fecha();
  await diz('piscina azul');assert.equal((await est('luz-piscina')).cor,'#2f7bff');await foto(g,'piscina-azul');
  await g.tap('.c4-seg button:text-is("Superior")');await g.tap('[aria-label="Ver à noite"]');await g.waitForTimeout(400);
  const t=await g.evaluate(()=>__casa4d.tela);assert.deepEqual([t.vista,t.noite,t.sel],['superior',true,'piscina']);assert.equal((await est('luz-jantar')).brilho,50);await foto(g,'superior-noite');await fecha();
  await g.tap('.c4-cenas button:text-is("Cinema")');await g.waitForTimeout(400);
  for(const [i,k,v] of [['cortina-sala','aberta',false],['tv-sala','ligado',true],['luz-sala','brilho',12],['luz-jantar','brilho',5],['luz-cozinha','ligado',false],['luz-cafe','ligado',false]])assert.equal((await est(i))[k],v,i);
  assert.match(await g.locator('.c4-aviso').textContent(),/simulação/);await foto(g,'cinema');
  await diz('luz da mesa');assert.deepEqual(await g.locator('.c4-opcoes button').allTextContents(),['Sala de jantar','Mesa do café']);await foto(g,'pergunta');
  await g.reload();await g.waitForFunction('window.__casa4d');assert.equal((await est('luz-sala')).brilho,12);await c.close();
 });
 if(REF)await caso('sem imagem renderizada: planta desenhada, tocável nas duas vistas',async()=>{
  const {c,g}=await novo('android','/demo?sem');await g.waitForFunction('window.__casa4d');await g.waitForTimeout(300);await foto(g,'desenhada-perspectiva');
  const toca=id=>g.evaluate(i=>{const e=document.querySelector(`.c4-amb[data-id=${i}] polygon`).getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]},id).then(p=>g.touchscreen.tap(...p));
  await toca('jantar');assert.equal(await g.locator('.c4-ficha h2').textContent(),'Sala de jantar');await g.tap('.c4-cab [aria-label=Fechar]');await g.tap('.c4-seg button:text-is("Superior")');await g.waitForTimeout(500);await foto(g,'desenhada-superior');
  await toca('jantar');assert.equal(await g.locator('.c4-ficha h2').textContent(),'Sala de jantar');await c.close();
 });
 if(REF)await caso('acessibilidade: alvo de 44 px, nome, contraste, Esc e foco visível',async()=>{
  const {c,g}=await novo('iphone','/demo');await g.waitForFunction('window.__casa4d');
  const ver=()=>g.evaluate(()=>{const f=[],L=t=>{const v=t.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},cor=t=>{const m=(t.match(/[\d.]+/g)||[]).map(Number);return t.startsWith('color(')?[m[0]*255,m[1]*255,m[2]*255,m[3]??1]:[m[0],m[1],m[2],m[3]??1]};
   const cx=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=t=>{cx.clearRect(0,0,1,1);cx.fillStyle=t;cx.fillRect(0,0,1,1);return [...cx.getImageData(0,0,1,1).data]};
   const fundo=e=>{let r=[0,0,0],p=[];for(;e;e=e.parentElement)p.unshift(rgb(getComputedStyle(e).backgroundColor));for(const [a,b,d,o] of p)r=[a,b,d].map((x,i)=>x*o/255+r[i]*(1-o/255));return r};
   for(const b of document.querySelectorAll('button,input,select')){const r=b.getBoundingClientRect();if(!r.width||b.closest('[hidden]'))continue;const n=(b.getAttribute('aria-label')||b.textContent||b.labels?.[0]?.textContent||'').trim();if(!n)f.push('sem nome '+b.outerHTML.slice(0,80));if(r.height<43.5||r.width<43.5)f.push('alvo '+n+' '+Math.round(r.width)+'x'+Math.round(r.height))}
   for(const e of document.querySelectorAll('.c4 *')){if(e.closest('svg,[hidden]')||!e.getClientRects().length||![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim()))continue;const a=L(rgb(getComputedStyle(e).color)),b=L(fundo(e)),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<4.5)f.push('contraste '+k.toFixed(2)+' '+e.textContent.trim().slice(0,30))}
   return f});
  assert.deepEqual(await ver(),[]);await g.evaluate(()=>__casa4d.abrirAmbiente('sala'));await g.waitForTimeout(300);assert.deepEqual(await ver(),[]);
  await g.keyboard.press('Escape');assert.equal(await g.locator('.c4-ficha').isVisible(),false);await g.tap('[aria-label="Editar planta"]');await g.waitForTimeout(300);assert.deepEqual(await ver(),[]);await c.close();
 });
 if(REF)await caso('pinça, arraste, casa inteira e teclado',async()=>{
  const {c,g}=await novo('iphone','/demo');await g.waitForFunction('window.__casa4d');const cdp=await c.newCDPSession(g),T=(type,...p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y],id)=>({x,y,id}))});
  const k0=(await g.evaluate(()=>__casa4d.tela)).k;await T('touchStart',[150,300],[230,300]);await T('touchMove',[110,300],[280,300]);await T('touchMove',[60,300],[330,300]);await T('touchEnd');
  const t1=await g.evaluate(()=>__casa4d.tela);assert.ok(t1.k>k0*2,'pinça');assert.equal(t1.sel,null,'pinça não abre ficha');
  await T('touchStart',[200,300]);await T('touchMove',[170,260]);await T('touchMove',[140,240]);await T('touchEnd');const t2=await g.evaluate(()=>__casa4d.tela);assert.ok(Math.abs(t2.x-t1.x+60)<3&&t2.sel===null,'arraste');
  await g.tap('[aria-label="Ver a casa inteira"]');assert.ok(Math.abs((await g.evaluate(()=>__casa4d.tela)).k-k0)<1e-6);
  await g.focus('.c4-amb[data-id=lavabo]');await g.keyboard.press('Enter');assert.equal(await g.locator('.c4-ficha h2').textContent(),'Lavabo');await c.close();
 });
 const Q=async(p='iphone',ctx)=>{const r=await novo(p,'/pai',ctx);await r.g.waitForFunction('window.visivel');const f=r.g.frames().find(x=>x.url().includes('interativa'));await f.waitForFunction('window.__casa4d');return {...r,f}};
 const voz=(g,t)=>g.evaluate(t=>VinciVozPlanta.extras[0].executar({texto:t}),t),edita=(g,a)=>g.evaluate(a=>VinciVozPlanta.executar(a),a);
 await caso('casa vinculada: voz usa o mesmo resolvedor, só confirma com leitura e não inventa',async()=>{
  const {c,g,f}=await Q();await foto(g,'vinculada-exemplo');
  let r=await voz(g,'luz da sala a 50%');assert.deepEqual([r.ok,r.confirmado,r.simulacao],[true,true,false],JSON.stringify(r));
  let p=await g.evaluate(()=>pedidos);assert.deepEqual([p.length,p[0].id,p[0].op,p[0].valor],[1,'L1','brilho',50]);assert.match(await f.locator('.c4-disp').first().textContent(),/50%/);await foto(g,'real-confirmado');assert.match(await f.locator('[data-tipo=tv]').textContent(),/simulado/);assert.doesNotMatch(await f.locator('.c4-disp').first().textContent(),/simulado/);
  await g.evaluate(()=>{modo='mudo'});r=await voz(g,'ar da sala a 23 graus');assert.equal(r.confirmado,false);assert.match(await f.locator('[data-tipo=ar]').textContent(),/Estado não lido/);
  await g.evaluate(()=>{modo='cai'});r=await voz(g,'desligar a luz do quarto');assert.equal(r.ok,false);
  r=await voz(g,'abrir a porta da sala');assert.equal(r.ok,false);r=await voz(g,'ar da cozinha a 20 graus');assert.equal(r.ok,false);
  r=await edita(g,{operacao:'listar'});assert.deepEqual(r.sem_ambiente,['Luz do ateliê']);assert.ok(r.equipamentos.find(e=>e.nome==='Trilho').simulado===false);assert.ok(!r.equipamentos.some(e=>e.nome==='Luz da sala'),'simulado some quando há real');
  assert.deepEqual(g.erros,[]);await c.close();
 });
 await caso('montar pelos cômodos da casa, corrigir vínculo, renomear, recarregar e desfazer',async()=>{
  const {c,g,f}=await Q('ipad');await f.tap('[aria-label="Editar planta"]');await foto(g,'editar');await f.tap('button:text-is("Montar com os cômodos da casa")');await f.waitForFunction(()=>__casa4d.casa.ambientes.length===3);await g.waitForTimeout(400);await foto(g,'esquema');
  assert.equal(await f.evaluate(()=>__casa4d.casa.dispositivos.every(d=>d.alvo)),true);
  let r=await edita(g,{operacao:'renomear_comodo',comodo:'Quarto',novo_nome:'Quarto do João'});assert.equal(r.salvo,true,JSON.stringify(r));
  r=await edita(g,{operacao:'mover',equipamento:'Trilho',parede:'direita'});assert.equal(r.salvo,true,JSON.stringify(r));const pos=await f.evaluate(()=>__casa4d.casa.dispositivos.find(d=>d.alvo.id==='L1').pos);
  await g.reload();await g.waitForFunction('window.visivel');const f2=g.frames().find(x=>x.url().includes('interativa'));await f2.waitForFunction('window.__casa4d');
  assert.deepEqual(await f2.evaluate(()=>[__casa4d.casa.ambientes.some(a=>a.nome==='Quarto do João'),__casa4d.casa.dispositivos.filter(d=>d.alvo.id==='L2').length,__casa4d.casa.dispositivos.find(d=>d.alvo.id==='L1').pos]),[true,1,pos]);
  r=await voz(g,'acender a luz do quarto do joão');assert.equal(r.ok,true,JSON.stringify(r));
  r=await edita(g,{operacao:'criar_comodo',novo_nome:'Closet'});assert.equal(r.aguardando_toque,true);const s=await f2.locator('.c4-svg').boundingBox(),t=await f2.evaluate(()=>__casa4d.tela);
  for(const [x,y] of [[60,60],[200,60],[200,160]])await g.touchscreen.tap(s.x+t.x+x*t.k,s.y+t.y+y*t.k);await f2.tap('button:text-is("Concluir")');await f2.waitForFunction(()=>__casa4d.casa.ambientes.find(a=>a.nome==='Closet')?.vistas.superior?.p.length===3);
  r=await edita(g,{operacao:'desfazer'});assert.equal(r.ok,true);assert.equal(await f2.evaluate(()=>!!__casa4d.casa.ambientes.find(a=>a.nome==='Closet').vistas.superior),false);assert.deepEqual(g.erros,[]);await c.close();
 });
 await caso('planta enviada pelo cliente: imagem, área desenhada e casa separada por vínculo',async()=>{
  const {c,g,f}=await Q('android');const png=path.join(RAIZ,APP,'casa4d/casa-foto.jpg');await f.tap('[aria-label="Editar planta"]');
  const [fc]=await Promise.all([g.waitForEvent('filechooser'),f.tap('button:text-is("Enviar minha planta")')]);await fc.setFiles(png);await f.waitForFunction(()=>!__casa4d.casa.exemplo);
  const e=await f.evaluate(()=>({n:__casa4d.casa.ambientes.length,v:__casa4d.casa.pavimentos[0].vistas.superior,d:__casa4d.casa.dispositivos.length,s:__casa4d.casa.dispositivos.filter(d=>!d.alvo).length}));assert.deepEqual([e.n,e.v.w,e.v.h,e.d,e.s],[0,1536,1024,4,0]);await foto(g,'planta-enviada');
  await g.evaluate(()=>trocar({structureId:'ponte:2',accountId:'k'}));const r=await voz(g,'luz da sala a 50%');assert.equal(r.ok,false);assert.equal(await g.evaluate(()=>pedidos.length),0,'nada vai para a outra casa');await c.close();
 });
 console.log(res.join('\n')+'\n'+MARCA+': '+n+' de '+total+' casos');await b.close();srv.close();
})();
