// Camada de voz das cinco abas. Navegação e edição não passam pelo executor da casa.
(function(w){
 'use strict';
 const doc=w.document,$=id=>doc.getElementById(id);
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s._-]+/g,' ').trim();
 const falha=erro=>({ok:false,erro});
 const ok=d=>({ok:true,...d});
 const leda=location.pathname.includes('/app-leda/');
 const abas={home:'Avatar',dashboard:'Hoje',rooms:'Casa',[leda?'receitas':'news']:leda?'Receitas':'Tech News',casa4d:'Casa 4D'};
 const categorias=['Tudo','Cenas','Dispositivos','Controles'];
 const vinculo=()=>w.VinciGoogleHouseAllowed?.()===true;
 const idCard=t=>w.VinciHouseV2.key(t);
 const permitidos=()=>vinculo()?tiles.filter(t=>t.n&&!t.houseRemoved&&!coTile(t)&&w.VinciGoogleHousePermittedTile?.(t)):[];
 const ambiente=n=>[...listaSalas(),'Favoritos',...(!leda?[CENAS_SALA]:[])].find(x=>norm(x)===norm(n));
 const texto=s=>typeof s==='string'&&s.trim()&&s.trim().length<=22&&!/[<>\u0000-\u001f]/.test(s)&&!['__proto__','constructor','prototype'].includes(s.trim());
 let anterior='home',versaoMateria=0;
 function fecharLeitura(){versaoMateria++;if($('materia'))$('materia').dataset.on='0';}
 function liberarTela(){
  fecharLeitura();
  if($('controleCasa')?.open)w.VinciControleCasa?.fechar?.();
  if($('arCtl')&&!$('arCtl').hidden)w.VinciControleAr?.fechar?.();
  if($('remote')&&!$('remote').hidden)$('rcFechar')?.click();
  if(doc.documentElement.hasAttribute('data-casa-max'))$('casaMaxSair')?.click();
 }
 function abrir({tela='',ambiente:nome='',filtro='',editar}={}){
  let n=norm(tela).replace(/^(?:(?:vai|ir|volta|voltar|abrir|abre|para|pra|pro|a|o|na|no|da|do|de|dos|das|em|aba|tela|guia)\s+)+/,'');
  let destino;
  const sala=nome||n.replace(/^(?:casa |ambientes? |comodos? )(?:de |dos? |das? )?/,'');
  if(/^(casa ?(4 ?d|quatro d)|4 ?d|planta|planta da casa)$/.test(n))destino='casa4d';
  else if(/^(hoje|dashboard|painel|resumo|dia)$/.test(n))destino='dashboard';
  else if(/^(avatar|home|inicio|rosto|principal|felyx|felix|leda)$/.test(n))destino='home';
  else if(/^(tech ?news|tecnologia|news|noticias( de tecnologia)?|tecnologia e noticias)$/.test(n))destino='news';
  else if(/^(receitas?|cozinha da leda|receitas da leda)$/.test(n))destino='receitas';
  else if(/^(voltar|anterior|volta)$/.test(n))destino=anterior;
  else if(/^(casa|rooms|ambientes?|comodos?)$/.test(n)||nome||filtro)destino='rooms';
  else if(vinculo()&&ambiente(sala)){destino='rooms';nome=sala;}
  else if(norm(n)==='sem ambiente'||n==='favoritos'){destino='rooms';nome=n;}
  if(!destino||!Object.hasOwn(abas,destino))return falha('As abas disponíveis são '+Object.values(abas).join(', ')+'.');
  const cat=categorias.find(c=>norm(c)===norm(filtro||'Tudo'));
  if(filtro&&!cat)return falha('Escolha Tudo, Cenas, Dispositivos ou Controles.');
  if((nome||editar||filtro)&&!vinculo())return falha('Vincule a casa antes de selecionar um cômodo.');
  const room=nome?ambiente(nome):'';
  if(nome&&!room)return falha('Não encontrei esse ambiente na casa atual. Consulte os ambientes disponíveis.');
  const btn=doc.querySelector('.appTabs [data-tab-target="'+destino+'"]');
  if(!btn||btn.disabled)return falha('A aba está indisponível.');
  liberarTela();
  const origem=$('hud').dataset.tab;
  if(destino==='rooms'&&vinculo()){
   if(room){roomActive=room;pavAtivo='';try{localStorage.setItem(roomStoreKey,room);}catch{}}
   if(room||filtro)w.VinciHouseV2.setFilter(cat);
  }
  btn.click();
  if($('hud').dataset.tab!==destino)return falha('A aba não abriu.');
  if(origem!==destino)anterior=origem;
  if(destino==='rooms'&&vinculo()){
   if(typeof editar==='boolean')setEdit(editar);
   renderMatrix();w.VinciHouseV2.afterRender();
   if(room&&norm(roomActive)!==norm(room))return falha('Este ambiente está vazio ou oculto.');
   const tab=Array.from(doc.querySelectorAll('#roomBar [data-house-room]')).find(b=>b.dataset.houseRoom===roomActive);
   tab?.scrollIntoView({block:'nearest',inline:'nearest'});
   if($('grid'))$('grid').scrollTop=0;
  }
  const stage=doc.querySelector('#hud>.stage');if(stage)stage.scrollTop=0;
  return ok({tela:abas[destino],...(destino==='rooms'&&vinculo()?{ambiente:roomActive,edicao:editMode}:{}),ja_estava:origem===destino});
 }
 function procurar(nome,tipo){
  const alvo=norm(nome).replace(/\bblu ray\b/g,'bluray');
  let lista=permitidos().filter(t=>!tipo||norm(tipo)==='todos'||(norm(tipo)==='cena'?t.googleSceneId:t.googleDeviceId));
  const exatos=lista.filter(t=>norm(t.n).replace(/\bblu ray\b/g,'bluray')===alvo);
  const achados=exatos.length?exatos:lista.filter(t=>norm(t.f).replace(/^(ativar (a )?cena|ligar) /,'')===alvo);
  return achados.length===1?achados[0]:null;
 }
 function icone(v){
  const txt=norm(v),cards=w.VinciCards;
  if(!txt||!cards)return null;
  if(/^(auto|automatico|padrao)$/.test(txt))return '';
  if(cards.icones.includes(v))return v;
  if(/^(caixa|caixinha)( de)? som$|^alto falante$|^speaker$/.test(txt))return 'hifispeaker.fill';
  const i=cards.icone(txt,'');
  if(i==='lightbulb.fill'&&!/luz|lampada|iluminacao|lampadinha/.test(txt))return null;
  return i;
 }
 function editarCards(a){
  if(!vinculo())return falha('Vincule a casa antes de editar.');
  const nomes=Array.isArray(a.nomes)?a.nomes:[a.nome];
  if(!nomes.length||nomes.some(x=>!String(x||'').trim()))return falha('Indique o nome de cada card.');
  const alvos=nomes.map(n=>procurar(n,a.tipo));
  if(alvos.includes(null))return {ok:false,erro:'Confira os nomes ou especifique cena ou dispositivo. Nada foi alterado.',rever:nomes.filter((_,i)=>!alvos[i])};
  if(a.novo_nome!==undefined&&(!texto(a.novo_nome)||alvos.length!==1))return falha('Escolha um card e um nome de até 22 caracteres.');
  const ic=a.icone===undefined?undefined:icone(a.icone);
  if(ic===null||ic&&!w.VinciCards.icones.includes(ic))return falha('Não encontrei esse ícone no seletor.');
  if(!a.ambiente&&!a.novo_nome&&ic===undefined&&typeof a.favorito!=='boolean')return falha('Qual alteração deseja fazer?');
  const sala=a.ambiente&&(ambiente(a.ambiente)||a.ambiente.trim());
  if(sala&&(!texto(sala)||['favoritos','cenas'].includes(norm(sala))))return falha('Indique o cômodo de destino ou Sem ambiente.');
  if(a.novo_nome&&permitidos().some(t=>t!==alvos[0]&&norm(t.n)===norm(a.novo_nome)))return falha('Já existe um card com esse nome.');
  if(sala){
   salas.extras=salas.extras||[];
   if(!ambiente(sala)&&!salas.extras.includes(sala))salas.extras.push(sala);
   salas.ocultas=salas.ocultas.filter(n=>norm(n)!==norm(sala));
  }
  for(const t of new Set(alvos)){
   if(sala)t.s=sala;
   if(a.novo_nome)t.n=a.novo_nome.trim();
   if(ic!==undefined){if(ic)t.ic=ic;else delete t.ic;}
   if(typeof a.favorito==='boolean')t.fav=a.favorito;
  }
  if(sala)saveSalas();
  saveTiles();renderMatrix();
  const salvos=new Map(loadTiles().map(t=>[idCard(t),t]));
  if(!vinculo()||alvos.some(t=>['n','ic','s','fav'].some(k=>salvos.get(idCard(t))?.[k]!==t[k])))return falha('Não consegui confirmar a gravação no aparelho.');
  const destino=sala||($('hud').dataset.tab==='rooms'&&roomActive==='Favoritos'&&alvos[0].fav?'Favoritos':roomForTile(alvos[0]));
  const aberta=abrir({tela:'Casa',ambiente:destino});
  const idx=tiles.findIndex(t=>idCard(t)===idCard(alvos[0]));
  $('grid')?.querySelector('[data-i="'+idx+'"]')?.scrollIntoView({block:'nearest'});
  return ok({salvo_no_aparelho:true,nomes:alvos.map(t=>t.n),ambiente:sala||undefined,icone:ic,exibido:aberta.ok});
 }
 function imagem(url){
  return new Promise(resolve=>{
   if(!url||urlSegura(url)==='#')return resolve(null);
   const img=new Image();img.referrerPolicy='no-referrer';
   const finish=ok=>{clearTimeout(timeout);img.onload=img.onerror=null;resolve(ok?img:null);};
   const timeout=setTimeout(()=>finish(false),4000);
   img.onload=()=>finish(img.naturalWidth>=120&&img.naturalHeight>=60);img.onerror=()=>finish(false);
   img.src=urlSegura(url);
  });
 }
 async function noticia({posicao,assunto}={}){
  if(leda)return falha('Tech News está disponível no Felyx.');
  const nav=abrir({tela:'Tech News'});if(!nav.ok)return nav;
  const rev=++versaoMateria;
  if(!newsTec.items.length)await loadNoticias(true);
  const lista=newsTec.items;
  const termos=norm(assunto).split(' ').filter(x=>x.length>2);
  const i=termos.length?lista.findIndex(n=>termos.every(x=>norm(n.title).includes(x))):Number(posicao??1)-1;
  const n=lista[i];if(!n)return falha('Essa manchete não está no painel. Consulte as notícias disponíveis.');
  const src=new URL('../app/noticias/tec-'+(i%6+1)+'.jpg',location.href).href;
  const thumb=newsTec.slides.querySelector('a[data-k="'+i+'"] img');
  const fotoCard=thumb?.currentSrc||thumb?.src;
  const ilustracao=url=>/\/noticias\/tec-\d+\.jpg/.test(url||'')||thumb?.classList.contains('fotoIlustr')&&url===fotoCard;
  const imagemReal=[...new Set([n.image,fotoCard].filter(x=>x&&!ilustracao(x)))];
  const imagens=await Promise.all([...imagemReal,src].map(imagem));
  const img=imagens.find(Boolean);
  if(rev!==versaoMateria||$('hud').dataset.tab!=='news')return falha('A tela mudou durante a abertura.');
  if(!img)return falha('A foto não carregou. Mantive o painel aberto.');
  const m=$('materia'),box=m.querySelector('.mx');if(!box)return falha('Não consegui abrir o leitor.');
  img.alt=ilustracao(img.src)?'Imagem ilustrativa de tecnologia':n.title;img.id='matFoto';
  $('matFoto')?.remove();$('matLink')?.remove();$('matTitulo').before(img);
  $('matFonte').textContent=[n.source||'Tecnologia',ilustracao(img.src)?'Imagem ilustrativa':''].filter(Boolean).join(' · ');
  $('matTitulo').textContent=n.title;
  $('matTexto').textContent=n.description||n.resumo||'';
  if(n.link&&urlSegura(n.link)!=='#'){
   const link=doc.createElement('a');link.id='matLink';link.textContent='Ler na fonte';link.href=urlSegura(n.link);link.target='_blank';link.rel='noopener noreferrer';box.appendChild(link);
  }
  m.scrollTop=0;m.dataset.on='1';
  return ok({titulo:n.title,fonte:n.source||'',url:n.link||'',imagem:ilustracao(img.src)?'ilustrativa':'da matéria'});
 }
 const vozKey=()=>['vinci.voz',leda?'leda':'felyx',localStorage.getItem('felyx.house.owner.v2')||'local'].join(':');
 function voz(padrao){
  try{const nome=localStorage.getItem(vozKey());return ['Algieba','Gacrux'].includes(nome)?nome:padrao;}catch{return padrao;}
 }
 function mudarVoz({voz:escolha}={}){
  const nome=({felyx:'Algieba',felix:'Algieba',masculina:'Algieba',algieba:'Algieba',leda:'Gacrux',feminina:'Gacrux',gacrux:'Gacrux',padrao:VOICE})[norm(escolha)];
  if(typeof nome!=='string')return falha('Escolha a voz do Felyx, da Leda ou a padrão.');
  localStorage.setItem(vozKey(),nome);
  return voz(VOICE)===nome?ok({voz:nome,quando:'Na próxima conversa neste aparelho.'}):falha('Não consegui salvar a voz.');
 }
 function instalar(tools,schemas){
  const decl=schemas[0].functionDeclarations;
  function registrar(d,fn){
   const i=decl.findIndex(x=>x.name===d.name);
   if(i>=0)decl[i]=d;else decl.push(d);
   tools[d.name]=fn;
  }
  const S={type:'STRING'};
  function definir(name,description,properties,required,fn){
   registrar({name,description,behavior:'BLOCKING',parameters:{type:'OBJECT',properties,required}},fn);
  }
  definir('abrir_tela','Navegue para '+Object.values(abas).join(', ')+'. Para um cômodo, use tela Casa e ambiente com nome exato, incluindo Sem ambiente e Favoritos. Só abre a aba. Não liga aparelhos.',{tela:S,ambiente:S,filtro:{type:'STRING',enum:categorias},editar:{type:'BOOLEAN'}},['tela'],abrir);
  definir('editar_cards','Editar o painel de verdade sem acionar. Para mover vários interruptores, inclua o nome de cada um em nomes, como Interruptor 3 e Interruptor 4. Renomear, mudar ícone ou favorito de um card não muda seu comando. Em botões de controle use configurar_controle.',{nome:S,nomes:{type:'ARRAY',items:S},tipo:{type:'STRING',enum:['dispositivo','cena']},icone:S,novo_nome:S,ambiente:S,favorito:{type:'BOOLEAN'}},[],editarCards);
  if(!leda)definir('desfazer_edicao','Use quando a pessoa disser «desfaz o que você acabou de fazer» ou pedir para desfazer a última edição de favoritos, cards, ambientes ou atalhos do controle. Só confirme se a função retornar sucesso. Nunca use para desfazer um comando físico.',{},[],async()=>await w.VinciContaConfig?.desfazer?.()||falha('Não encontrei uma edição deste aparelho para desfazer.'));
  definir('trocar_voz','Trocar a voz somente se pedido explicitamente. Vale ao iniciar a próxima conversa.',{voz:{type:'STRING',enum:['Felyx','Leda','padrão']}},['voz'],mudarVoz);
  if(!leda)definir('abrir_manchete','Abre uma matéria de Tech News com foto. Principal é a primeira da lista. Use uma posição começando em 1 ou palavras do título em assunto.',{posicao:{type:'INTEGER'},assunto:S},[],noticia);
  else for(const n of ['abrir_manchete','fechar_materia','rolar_materia']){const i=decl.findIndex(d=>d.name===n);if(i>=0)decl.splice(i,1);delete tools[n];}
  const favoritos=tools.favoritos,ambientes=tools.ambientes;
  tools.favoritos=a=>{
   if(['colocar','tirar','renomear'].includes(a.operacao)){
    const nome=a.nome||tiles[Number(a.posicao)-1]?.n;
    if(a.operacao==='colocar'&&a.posicao&&(!Number.isInteger(Number(a.posicao))||Number(a.posicao)<1||Number(a.posicao)>tiles.length))return falha('Essa posição não existe no painel.');
    if(a.operacao==='renomear')return editarCards({nome,novo_nome:a.novo_nome});
    const res=editarCards({nome,favorito:a.operacao==='colocar'});
    if(res.ok&&a.operacao==='colocar'&&a.posicao){
      const i=tiles.findIndex(t=>t.n===res.nomes[0]),fim=Number(a.posicao)-1;
      if(i>=0&&Number.isInteger(fim)&&fim>=0&&fim<tiles.length&&i!==fim)moverBotao(i,fim);
    }
    return res;
   }
   return favoritos(a);
  };
  tools.ambientes=a=>{
   if(a.operacao!=='mover')return ambientes(a);
   const nomes=Array.isArray(a.botoes)?a.botoes:typeof a.botoes==='string'?a.botoes.split(/\s*[,;]\s*/):[a.nome];
   return editarCards({nomes,ambiente:a.ambiente||a.novo_nome});
  };
  for(const mod of [w.VinciVozControle,w.VinciVozPlanta]){
    if(!mod)continue;
    registrar(mod.declaracao,async a=>{
     if(!vinculo())return falha('Vincule sua casa primeiro.');
     if(mod===w.VinciVozPlanta){const nav=abrir({tela:'Casa 4D'});if(!nav.ok)return nav;}
     else if(a.operacao!=='listar'&&a.operacao!=='fechar')fecharLeitura();
     return await mod.executar(a);
    });
    for(const x of mod.extras||[])registrar(x.declaracao,async a=>{
     if(!vinculo())return falha('Vincule sua casa primeiro.');
     const nav=abrir({tela:'Casa 4D'});if(!nav.ok)return nav;
     return await x.executar(a);
    });
  }
 }
 w.VinciVozApp={instalar,voz,abrir};
})(window);
