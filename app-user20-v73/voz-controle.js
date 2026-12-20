/* O controle por voz usa os atalhos do editor aberto. Nunca execute o atalho para editá-lo. */
(function(w){
 'use strict';
 const norm=x=>String(x??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[–—−]/g,'-');
 const nome=x=>norm(x).replace(/\bblu[\s-]*ray\b/g,'bluray').replace(/\s+/g,' ');
 const erro=(msg,outros={})=>({ok:false,erro:msg,...outros});
 const fixos={on:'on',ligar:'on',off:'off',desligar:'off',mudo:'mute',mute:'mute',home:'house',inicio:'house',voltar:'back',ok:'ok',
   cima:'up',baixo:'down',direita:'right',esquerda:'left','volume +':'add','volume -':'sub','volume mais':'add','volume menos':'sub','vol +':'add','vol -':'sub','+':'add','-':'sub'};
 function codigo(x){
   const v=norm(x).replace(/^(?:botao|atalho|tecla|seta|slot)\s*/,'').replace(/^para (?:a |o )?/,'').replace(/^(vol|volume)([+-])$/,'$1 $2');
   return /^(0?[1-9]|1\d|20)$/.test(v)?'s'+(Number(v)-1):Object.hasOwn(fixos,v)?fixos[v]:'';
 }
 const icones={
   'caixinha de som':'hifispeaker.fill','caixa de som':'hifispeaker.fill','alto-falante':'hifispeaker.fill','alto falante':'hifispeaker.fill',speaker:'hifispeaker.fill',som:'hifispeaker.fill',
   'apple tv':'apple.logo',appletv:'apple.logo',hdmi:'cable.connector',spotify:'waveform.circle.fill',netflix:'n.square.fill',
   tv:'tv.fill',televisao:'tv.fill',bluray:'film.fill',filme:'film.fill',cinema:'film.fill',musica:'music.note',luz:'lightbulb.fill',
   ar:'snowflake','ar condicionado':'snowflake',jogo:'gamecontroller.fill',mudo:'speaker.slash.fill',home:'house',voltar:'arrow.uturn.backward',
   on:'poweron',off:'poweroff',mais:'plus',menos:'minus',ok:'checkmark',esquerda:'arrow.left',direita:'arrow.right',cima:'arrow.up',baixo:'arrow.down'
 };
 function icone(x){
   const v=nome(x);if(['automatico','padrao'].includes(v))return '';
   const k=Object.hasOwn(icones,v)?icones[v]:v;
   return w.VinciCards?.icones?.includes(k)?k:null;
 }
 const rotulo=k=>/^s\d+$/.test(k)?String(1+Number(k.slice(1))):Object.keys(fixos).find(t=>fixos[t]===k)||k;
 const find=(itens,n)=>itens.filter(t=>nome(t.n)===nome(n));
 const resumir=t=>({nome:t.n,ambiente:t.s||'',tipo:tipoControle(t)});
 function descrever(editor,cenas){
   return Object.entries(editor.bindings).flatMap(([k,ref])=>{
     const t=cenas.find(x=>x.googleSceneId===ref?.id);
     return t?[{botao:rotulo(k),cena:t.n,rotulo:ref.rot||t.n,icone:ref.ic||t.ic||'automático'}]:[];
   });
 }
 function planejar(lista,ed,cenas,limpar){
   const changes=new Map();
   for(const b of lista){
     if(!b||typeof b!=='object')return erro('Indique o botão e a cena.');
     let porNome=false,k=codigo(b.botao);
     if(!k&&String(b.botao??'').trim()===''&&b.cena){
       const hits=descrever(ed,cenas).filter(x=>nome(x.rotulo)===nome(b.cena)||nome(x.cena)===nome(b.cena));
       if(hits.length!==1)return erro('Qual é o número do botão?',{botoes:hits.map(x=>x.botao)});
       porNome=true;k=codigo(hits[0].botao);
     }
     if(!k)return erro('Indique um botão de 1 a 20 ou o nome da tecla.');
     if(changes.has(k))return erro('O mesmo botão apareceu duas vezes. Qual alteração devo manter?');
     if(limpar){changes.set(k,null);continue;}
     const prior=ed.bindings[k],atual=cenas.find(t=>t.googleSceneId===prior?.id);
     const q=String(b.cena||'').trim(),rot=String(b.rotulo||'').trim();
     if(!q&&!rot&&!b.icone){
       if(lista.length===1)ed.escolher(k);
       return erro('Qual cena você quer no botão '+rotulo(k)+'?',{cenas:cenas.map(x=>x.n)});
     }
     const matches=q&&!porNome?find(cenas,q):atual?[atual]:[];
     if(!matches.length&&q&&prior?.rot&&nome(prior.rot)===nome(q)&&atual)matches.push(atual);
     if(matches.length!==1){
       if(lista.length===1)ed.escolher(k);
       return erro(matches.length>1?'Há mais de uma cena com esse nome. Selecione na tela.':
         'Escolha uma das cenas disponíveis para esse botão.',{cenas:cenas.map(x=>x.n)});
     }
     const id=matches[0].googleSceneId;
     const ref=prior?.id===id?{...prior}:{id};
     if((rot||b.icone)&&!k.startsWith('s'))return erro('A tecla fixa permite trocar apenas a cena. Use um atalho de 1 a 20 para personalizar nome e ícone.');
     if(rot){
       if(rot.length>32||/[\x00-\x1f]/.test(rot))return erro('O nome do botão pode ter até 32 caracteres.');
       ref.rot=rot;
     }
     if(b.icone){
       const i=icone(b.icone);
       if(i===null)return erro('Não encontrei esse ícone no aplicativo.',{icones:Object.keys(icones)});
       if(i)ref.ic=i;else delete ref.ic;
     }
     changes.set(k,ref);
   }
   return {ok:true,changes};
 }
 // Salva o acesso ao controle na mesma configuração que o menu de edição da grade.
 function vincular(t,tipo){
   const anterior={rc:t.rc,rcEscolhido:t.rcEscolhido};
   const conferir=valor=>{
     const list=JSON.parse(localStorage.getItem(MATRIX_KEY)||'[]');
     return list.some(x=>w.VinciHouseV2.key(t)===w.VinciHouseV2.key(x)&&x.rc===valor);
   };
   const restaurar=()=>{Object.assign(t,anterior);saveTiles();renderMatrix();};
   try{
     t.rc=t.googleDeviceId?'remoto':tipo;t.rcEscolhido=true;saveTiles();
     if(!conferir(t.rc))throw Error('sem leitura');
     renderMatrix();return restaurar;
   }catch{restaurar();return null;}
 }
 async function executar(args={}){
   try{
     const op=norm(args.operacao),api=w.VinciControleCasa;
     if(!api?.editor)return erro('O editor de controle não está disponível agora.');
     if(op==='fechar'){api.fechar();return {ok:!api.aberto()};}
     if(w.VinciGoogleHouseAllowed?.()!==true)return erro('Confirme o vínculo da casa para editar.');
     if(!['listar','montar','abrir','editar','limpar'].includes(op))return erro('Indique a alteração desejada.');
     const ativos=tiles.filter(t=>t?.n&&!t.houseRemoved&&t.googleExecutable!==false&&rcChave(t));
     const controles=ativos.filter(t=>tipoControle(t));
     const cenas=rcCenasAtivas();
     const aberto=api.editor();
     const alvo=String(args.controle||'').trim();
     const info={controles:controles.map(resumir),cenas:cenas.map(x=>x.n)};
     if(op==='listar'&&!alvo&&!aberto)return {ok:true,...info};
     let possiveis=alvo?find(ativos,alvo):aberto?ativos.filter(t=>rcChave(t)===aberto.chave):controles;
     if(args.ambiente)possiveis=possiveis.filter(t=>nome(t.s)===nome(args.ambiente));
     if(possiveis.length!==1)return erro('Qual controle você quer? Informe o nome exato e, se necessário, o ambiente.',info);
     const t=possiveis[0],chave=rcChave(t),atual=tipoControle(t);
     const criar=op==='montar'&&!atual;
     if(!atual&&!criar)return erro('Esse card ainda não tem controle. Peça para montar um controle para ele.',info);
     const tipo=norm(args.tipo);
     if(criar&&t.googleSceneId&&!['tv','ar','som'].includes(tipo))return erro('Qual o tipo do controle, TV, ar ou som?');
     if(!chave)return erro('O vínculo da casa mudou.');
     if(aberto?.chave!==chave){
       w.VinciControleAr?.fechar?.();
       abrirRemotoGoogle(t);
     }
     const ed=api.editor();
     if(!ed||ed.chave!==chave)return erro('O controle não está disponível.');
     if(op==='listar')return {ok:true,...info,controle:t.n,botoes:descrever(ed,cenas)};
     if(op==='abrir'){ed.voltar();return {ok:true,controle:t.n,aberto:api.aberto()};}
     const lista=Array.isArray(args.botoes)&&args.botoes.length?args.botoes:
       op==='montar'&&args.botao==null&&!args.cena&&!args.rotulo&&!args.icone?[]:[args];
     const plano=planejar(lista,ed,cenas,op==='limpar');
     if(!plano.ok)return plano;
     if(!w.VinciGoogleHouseAllowed?.()||rcChave(t)!==chave)return erro('O vínculo da casa mudou.');
     const desfazer=criar?vincular(t,tipo):null;
     if(criar&&!desfazer)return erro('Não foi possível confirmar a criação do controle.');
     if(plano.changes.size){
       const r=ed.associar(plano.changes);
       if(!r.ok){desfazer?.();return r;}
     }
     const novo=api.editor();
     if(novo?.chave!==chave)return erro('O controle mudou antes da confirmação.');
     return {ok:true,controle:t.n,aberto:true,alterados:[...plano.changes.keys()].map(rotulo),
             botoes:descrever(novo,cenas),mensagem:plano.changes.size?'Botões ajustados neste aparelho.':'Controle aberto para editar.'};
   }catch{return erro('Não consegui confirmar a alteração do controle neste aparelho.');}
 }
 const campos={
   botao:{type:'STRING',description:'Atalho 1 a 20 ou tecla ON, OFF, Mudo, Volume +, Volume -, cima, baixo, esquerda, direita, OK, Home ou Voltar.'},
   cena:{type:'STRING',description:'Nome exato da cena a associar. Para trocar só o ícone, use o nome do atalho ou o número do botão.'},
   rotulo:{type:'STRING',description:'Nome a exibir no atalho, somente quando especificado.'},
   icone:{type:'STRING',description:'Ícone do atalho, por exemplo caixinha de som, luz, TV, Apple TV, HDMI, Spotify, Netflix ou automático.'}
 };
 const declaracao={name:'configurar_controle',behavior:'BLOCKING',
   description:'Abrir, criar e editar controles reais sem executar comandos nem acionar cenas. Use listar para conhecer os nomes. Para editar o botão 1 para Blu-ray, chame editar com botao "1" e cena "Blu-ray". Para mudar seu ícone no controle aberto, chame editar com cena "Blu-ray" e icone "caixinha de som". Em montar use botoes para várias associações. Nunca use memória em lugar desta ferramenta. Se faltar uma cena, peça a escolha. Só confirme o que retornou ok.',
   parameters:{type:'OBJECT',properties:{
     operacao:{type:'STRING',enum:['listar','abrir','montar','editar','limpar','fechar']},
     controle:{type:'STRING',description:'Nome exato do card de TV, som, ar ou cena. Omita para o controle que está na tela.'},
     ambiente:{type:'STRING'},tipo:{type:'STRING',enum:['tv','ar','som']},...campos,
     botoes:{type:'ARRAY',items:{type:'OBJECT',properties:campos}}
   },required:['operacao']}};
 w.VinciVozControle={executar,declaracao};
})(window);
