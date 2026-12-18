/* O controle usa a mesma casa e as mesmas cenas já verificadas pela grade. */
(() => {
  'use strict';
  const glyphs = {
    tv:'<rect x="2" y="4" width="20" height="14" rx="3"/><path d="M8 21h8"/>',
    ar:'<path d="M12 2v20M4 7l16 10M4 17L20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2-1-4M20 13l-4 2 1 4M4 13l4 2-1 4M20 11l-4-2 1-4"/>',
    som:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
    on:'<path d="M12 2v9m-5-6a9 9 0 1 0 10 0"/>',
    off:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
    house:'<path d="m3 10 9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    back:'<path d="M10 5 4 11l6 6M5 11h9a6 6 0 0 1 6 6v2"/>',
    up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
    left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
    add:'<path d="M5 12h14M12 5v14"/>',sub:'<path d="M5 12h14"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    edit:'<path d="M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
    ok:'<path d="m4 12 5 5L20 6"/>',
    temp:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 10v8M18 6h3m-3 4h2"/>'
  };
  const keys = {on:'ON', off:'OFF', mute:'Mudo', add:'Volume +', sub:'Volume −',
    up:'Para cima',left:'Esquerda',ok:'OK',right:'Direita',down:'Para baixo',house:'Home',back:'Voltar'};
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[name]+'</svg>';
  const node = (tag,cls,text) => { const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e; };
  const btn = (cls,label,ico) => {
    const e=node('button',cls); e.type='button';e.setAttribute('aria-label',label);e.title=label;
    if(ico)e.innerHTML=icon(ico);return e;
  };
  const norm = text => String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const index = k => String(Number(k.slice(1))+1).padStart(2,'0');
  const label = k => keys[k]||'Atalho '+index(k);
  const near = { ligar:'on',desligar:'off',on:'on',off:'off',mudo:'mute','volume +':'add','volume -':'sub','vol +':'add','vol -':'sub',home:'house',inicio:'house',voltar:'back',ok:'ok',cima:'up',baixo:'down',esquerda:'left',direita:'right'};
  let active;
  function close(){
    const a=active;
    if(!a)return;
    active=null;a.ajuste?.apagar();a.dialog.close();a.dialog.remove();a.end();
  }
  function open(api){
    close();
    const dialog=node('dialog','');dialog.id='controleCasa';dialog.setAttribute('aria-labelledby','tituloControleCasa');
    const a=active={dialog,end:api.end};
    const valid=()=>a===active && api.valid();
    const storageKey=api.chave+'.atalhos';
    const map=Object.create(null), native=Object.create(null);
    for(const [key,command] of [['on','▸ Ligar o aparelho'],['off','▸ Desligar o aparelho']])
      if(api.commands.includes(command))native[key]=command;
    let persisted=null,readable=false;
    function load(){
      let old=api.mapped;
      try{
        persisted=localStorage.getItem(storageKey);
        const saved=JSON.parse(persisted||'null');
        readable=!persisted||!!(saved?.version===1&&saved.bindings&&typeof saved.bindings==='object'&&!Array.isArray(saved.bindings));
        if(saved?.version===1&&saved.bindings&&typeof saved.bindings==='object'){
          Object.assign(map,saved.bindings);return;
        }
      }catch(_){}
      let next=0;
      for(const entry of old||[]){
        if(!entry.cena)continue;
        const cmd=api.commands.includes(entry.cena)?entry.cena:'';
        const scene=!cmd&&api.find(entry.cena,entry.cenaId);
        if(!scene&&!cmd)continue;
        let k=near[norm(entry.rot)]||'';
        if(!k||map[k])k='s'+next++;
        if(cmd&&native[k]===cmd)continue;
        map[k]=scene?{id:scene.googleSceneId}:{cmd,rot:entry.rot};
      }
    }
    load();
    if(api.ajustavel){
      // Conservar inclusive as cenas ligadas a antigas teclas, sem gravar durante a abertura.
      const ocupados=new Set(Object.keys(map).filter(k=>/^s[0-9]+$/.test(k)).map(k=>map[k]?.id));
      let i=0;
      for(const k of Object.keys(keys)){
        const ref=map[k];
        if(k==="on"||k==="off"||!ref?.id||ocupados.has(ref.id)||!api.find('',ref.id))continue;
        while(i<100&&map['s'+i])i++;
        if(i>=100)break;
        map['s'+i]=ref;ocupados.add(ref.id);delete map[k];
      }
    }
    if(api.powerExtra&&api.commands.includes(api.powerExtra)&&!map.s0)native.s0=api.powerExtra;
    const status=node('div','vc-status');status.setAttribute('role','status');
    let tipTimer;
    function tip(msg){clearTimeout(tipTimer);status.textContent=msg;tipTimer=setTimeout(()=>{status.textContent=''},2900);}
    const main=node('div','vc-main'), header=node('div','vc-title'), title=node('strong','',api.nome);
    title.id='tituloControleCasa';
    const logo=node('span','vc-brand');logo.innerHTML=icon(api.tipo==='ar'?'ar':api.tipo==='som'?'som':'tv');
    const edit=btn('vc-edit','Editar controle','edit'), exit=btn('vc-close vc-exit','Sair do controle');
    exit.textContent='Sair';
    edit.append(node('span','','Editar'));header.append(logo,title);
    if(api.thermostat){
      const temp=btn('vc-temp','Abrir mostrador de temperatura','temp');
      temp.onclick=()=>{if(valid()){close();api.thermostat();}else close();};header.append(temp);
    }
    header.append(edit,exit);exit.onclick=close;
    const top=node('div','vc-top'), base=node('div','vc-base'), vol=node('div','vc-volume'),
          dpad=node('div','vc-pad'), nav=node('div','vc-nav'), shortcuts=node('div','vc-scenes'),
          sc=node('div','vc-grid'), chooser=node('div','vc-choose');
    chooser.hidden=true;
    sc.setAttribute('role','group');sc.setAttribute('aria-label','Atalhos');
    shortcuts.append(sc);base.append(vol,dpad,nav);
    const deck=node('div','vc-deck');deck.append(top,base);
    main.append(header,deck,shortcuts);dialog.append(main,chooser,status);
    const buttons=new Map();
    function key(k,holder,txt,ico){
      const b=btn('vc-key vc-'+(keys[k]?k:'slot'),label(k),ico);
      b.dataset.key=k;
      if(txt)b.append(node('span','',txt));
      b.onclick=e=>press(k,b,e);buttons.set(k,b);holder.append(b);
    }
    if(!api.ajustavel){
    key('on',top,'ON','on');key('off',top,'OFF','off');key('mute',top,'Mudo','mute');
    key('add',vol,'','add');vol.append(node('span','','VOL'));key('sub',vol,'','sub');
    for(const k of ['up','left','ok','right','down'])key(k,dpad,k==='ok'?'OK':'',k==='ok'?'':k);
    key('house',nav,'Home','house');key('back',nav,'Voltar','back');
    }
    let count=api.tv&&api.ajustavel?0:20;
    if(!api.tv)for(const k of Object.keys(map))if(/^s\d{1,2}$/.test(k))count=Math.max(count,+k.slice(1)+1);
    for(let i=0;i<count;i++)key('s'+i,sc);
    let editing=false;
    function render(){
      edit.setAttribute('aria-pressed',String(editing));
      edit.setAttribute('aria-label',editing?'Concluir edição':'Editar controle');
      edit.lastChild.textContent=editing?'Concluir':'Editar';
      main.classList.toggle('editing',editing);
      const scenes=new Map(api.scenes().map(t=>[String(t.googleSceneId),t]));
      for(const [k,b] of buttons){
        const ref=map[k],scene=ref?.id?scenes.get(String(ref.id)):null;
        const name=(scene&&(ref.rot||scene.n)) || (ref?.cmd&&api.commands.includes(ref.cmd)?ref.rot:'') || (!keys[k]&&!ref?native[k]:'');
        b.classList.toggle('bound',!!name);
        b.classList.toggle('cena-vinculada',!!scene);
        if(!keys[k]){
          if(scene&&ref.ic)b.dataset.icone=ref.ic;else delete b.dataset.icone;
          if(scene)b.dataset.scene='1';else delete b.dataset.scene;
          // O retorno rápido do servidor não interrompe a onda do toque.
          const onda=scene&&b.querySelector('.cd-onda');
          b.replaceChildren();
          if(onda)b.append(onda);
          if(name){
            const ico=node('i','vc-mini');ico.innerHTML=api.icon(scene&&ref.ic?{...scene,ic:ref.ic}:scene);
            b.append(ico,node('span','vc-slot-name',name));
          }else{
            b.append(node('span','vc-number',index(k)));
            b.insertAdjacentHTML('beforeend',icon('add'));
          }
        }
        const suffix=name?' · '+(scene&&!keys[k]?'Cena · ':'')+name:!native[k]||ref?' · Selecionar cena':'';
        b.setAttribute('aria-label',label(k)+suffix);b.title=label(k)+suffix;
      }
    }
    // O toque e a voz alteram só os atalhos deste controle. Um lote inválido não grava nada.
    function commit(changes){
      if(!valid()){close();return {ok:false,erro:'O vínculo da casa mudou.'};}
      const next=Object.assign(Object.create(null),map);
      for(const [k,ref] of changes){
        if(!buttons.has(k)||buttons.get(k).dataset.wait==='1')return {ok:false,erro:'Botão indisponível.'};
        if(ref){
          if(!ref.id||!api.find('',ref.id))return {ok:false,erro:'A cena já não está disponível.'};
          // Não aceitar comandos livres, apenas o identificador de cena e sua apresentação.
          const item={id:ref.id};
          if(typeof ref.rot==='string'&&ref.rot)item.rot=ref.rot.slice(0,32);
          if(typeof ref.ic==='string'&&window.VinciCards?.icones?.includes(ref.ic))item.ic=ref.ic;
          next[k]=item;
        }else delete next[k];
      }
      try{
        if(!readable||localStorage.getItem(storageKey)!==persisted)
          return {ok:false,erro:'Reabra o controle antes de editar. A configuração mudou.'};
        const payload=JSON.stringify({version:1,bindings:next});
        localStorage.setItem(storageKey,payload);
        if(localStorage.getItem(storageKey)!==payload)throw Error('leitura');
        persisted=payload;
      }catch(_){return {ok:false,erro:'Não foi possível confirmar a gravação dos botões.'};}
      for(const k in map)delete map[k];
      Object.assign(map,next);back();render();
      return {ok:true};
    }
    function save(k,ref){
      const result=commit([[k,ref]]);
      if(!result.ok)tip(result.erro);
    }
    a.editor=()=>valid()&&(!api.ajustavel||a.ajuste?.acesso())?{
      chave:api.chave,nome:api.nome,bindings:JSON.parse(JSON.stringify(map)),
      associar:commit,
      escolher(k){if(!valid()||!buttons.has(k))return false;pick(k,buttons.get(k));return !chooser.hidden;},
      voltar(){if(valid())back();}
    }:null;
    let lastFocus;
    function back(){
      chooser.replaceChildren();chooser.hidden=true;main.hidden=false;dialog.setAttribute('aria-labelledby','tituloControleCasa');
      lastFocus?.focus({preventScroll:true});
    }
    function pick(k,b){
      lastFocus=b;status.textContent='';main.hidden=true;chooser.hidden=false;
      const bar=node('div','vc-title'), cancel=btn('vc-close','Voltar ao controle','back');
      cancel.onclick=back;
      const h=node('strong','',label(k));h.id='tituloEscolherCena';
      dialog.setAttribute('aria-labelledby',h.id);bar.append(cancel,h);
      if(map[k]){
        const remove=btn('vc-clear',native[k]?'Restaurar comando do aparelho':'Desvincular cena');
        remove.textContent=native[k]?'Restaurar':'Limpar';remove.onclick=()=>save(k,null);bar.append(remove);
      }
      const leave=btn('vc-close vc-exit','Sair do controle');
      leave.textContent='Sair';leave.onclick=close;bar.append(leave);
      const list=node('div','vc-list'),input=node('input','vc-query');
      input.type='search';input.placeholder='Buscar cena';input.setAttribute('aria-label',input.placeholder);
      const draw=()=>{
        if(!valid())return close();
        const rows=api.scenes().filter(x=>norm(x.n+' '+(x.s||'')).includes(norm(input.value)));
        list.replaceChildren();
        for(const t of rows){
          const opt=btn('vc-option',t.n);
          const ic=node('i','vc-mini');ic.innerHTML=api.icon(t);
          const info=node('span','vc-info');info.append(node('b','',t.n));
          if(t.s&&t.s!=='Sem ambiente')info.append(node('small','',t.s));
          opt.append(ic,info);
          if(map[k]?.id===t.googleSceneId){opt.classList.add('selected');opt.insertAdjacentHTML('beforeend',icon('ok'));}
          opt.onclick=()=>{if(!valid())return close();if(!api.find(t.n,t.googleSceneId)){draw();return;}save(k,{id:t.googleSceneId});};
          list.append(opt);
        }
        if(!rows.length)list.append(node('p','vc-empty',input.value?'Nenhuma cena encontrada.':'Nenhuma cena disponível nesta casa.'));
      };
      input.oninput=draw;
      chooser.replaceChildren(bar,node('h2','','Qual cena você quer?'),input,list);draw();cancel.focus({preventScroll:true});
    }
    async function press(k,b,e){if(api.ajustavel&&!a.ajuste?.acesso())return close();
      if(!valid())return close();
      const ref=map[k],cmd=ref?ref.cmd:native[k];
      const scene=ref?.id&&api.find('',ref.id);
      if(editing||(!scene&&(!cmd||!api.commands.includes(cmd))))return pick(k,b);
      if(b.dataset.wait==='1')return;
      b.dataset.wait='1';
      try{
        if(scene&&b.dataset.scene==='1')window.VinciEstadoCartoes?.toque(b,b,e);
        const response=await api.send(scene?.n||cmd,b,scene?.googleSceneId,status);
        if(valid()){tip(response || status.textContent);render();}
      }finally{delete b.dataset.wait;}
    }
    edit.onclick=()=>{if(!valid())return close();editing=!editing;render();a.ajuste?.editar();};
    dialog.addEventListener('cancel',e=>{e.preventDefault();chooser.hidden?close():back();});
    dialog.addEventListener('close',()=>{if(active===a)close();});
    if(api.ajustavel){
      a.ajuste=window.VinciAjuste.montar({api,dialog,deck,edit,shortcuts,valid,close,logo});
    }
    document.body.append(dialog);render();dialog.showModal();exit.focus({preventScroll:true});
  }
  window.VinciControleCasa={ajustes:true,abrir:open,fechar:close,aberto:()=>!!active,editor:()=>active?.editor?.()||null};
})();
