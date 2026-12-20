/* Encaixe do rosto ao vivo Simli nas telas do Felyx e da Leda (VINCI). Claude, 09/12/2026.
 * Substitui o antigo FelyxAvatar (LiveAvatar, desligado em 08/12) mantendo a MESMA interface que as páginas já usam
 * (abrir, fechar, falar, fim, interromper, modo, falouDesde, tocando, desistir...). Quem desenha o rosto, renova a
 * sessão e recorta o verde é o app/simli-avatar.js; aqui só se liga uma coisa na outra.
 * Sem rosto (pendente, sem crédito, erro), tudo continua como antes: foto recortada parada e voz pelo aparelho.
 * Desligar neste aparelho: ?avatar=0.
 */
(function(){
  function carregarModulo(){
    if(window.SimliAvatar) return Promise.resolve(window.SimliAvatar);
    if(!carregarModulo.p) carregarModulo.p = new Promise((ok)=>{
      const s = document.createElement('script'); s.type = 'module';
      s.src = new URL('simli-avatar.js?v=20261209b', ESTE || location.href).href;
      s.onload = ()=> ok(window.SimliAvatar || null); s.onerror = ()=> ok(null);
      document.head.appendChild(s);
    });
    return carregarModulo.p;
  }
  const ESTE = document.currentScript ? document.currentScript.src : '';

  window.criarRostoSimli = function(op){
    try{ const q = new URLSearchParams(location.search).get('avatar'); if(q !== null) localStorage.setItem('felyx_avatar', q === '0' ? '0' : '1'); }catch(e){}
    let ligado = true; try{ ligado = localStorage.getItem('felyx_avatar') !== '0'; }catch(e){}
    const hud = op.hud || document.body;
    const video = document.getElementById('avatarVideo');
    let canvas = document.getElementById('rostoSimli');
    if(!canvas && video){
      canvas = document.createElement('canvas'); canvas.id = 'rostoSimli'; canvas.setAttribute('aria-hidden', 'true');
      video.insertAdjacentElement('afterend', canvas);
    }
    if(!document.getElementById('rostoSimliCss')){
      const st = document.createElement('style'); st.id = 'rostoSimliCss';
      st.textContent = '#rostoSimli{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;background:transparent;z-index:3;pointer-events:none;visibility:hidden}'
        + '.com-simli #avatarVideo{display:none!important}'
        + '.com-simli .face img{opacity:0!important;transition:opacity .25s}'
        + 'html body #hud#hud#hud#hud.com-simli .face img,html body #hud#hud#hud#hud.com-simli .face video#avatarVideo{visibility:hidden!important;opacity:0!important}';
      document.head.appendChild(st);
    }
    if(ligado) carregarModulo();   // já carrega, para o primeiro toque destravar o som no iPhone
    let rosto = null, abrindo = null, pronto = false, escondido = false, falando = false;
    let falouEm = 0, aceitouEm = 0, bloqueadoAte = 0, perdeu = false, ultimo = 0, eventos = [];
    const marcar = (e)=>{ eventos.push(e); if(eventos.length > 6) eventos.shift(); };
    function mostrar(){ if(pronto && !escondido) hud.classList.add('com-simli'); else hud.classList.remove('com-simli'); }
    function abrir(){
      if(!ligado || Date.now() < bloqueadoAte || !canvas) return Promise.resolve(false);
      if(rosto) return Promise.resolve(pronto);
      if(abrindo) return abrindo;
      abrindo = (async ()=>{
        const S = await carregarModulo();
        if(!S){ marcar('módulo indisponível'); return false; }
        let fim; const primeiro = new Promise((ok)=> fim = ok);
        rosto = await S.iniciar({
          ia: op.ia, sessao: op.sessao(), base: op.base, canvas, foto: null,
          onPronto(){ pronto = true; perdeu = false; marcar('pronto'); mostrar(); fim(true); },
          onQueda(m){ pronto = false; falando = false; marcar('queda ' + m); mostrar(); fim(false); },
          onFala(b){ falando = !!b; if(b) falouEm = Date.now(); }
        });
        return primeiro;
      })().catch((e)=>{ marcar('erro ' + (e && e.message)); rosto = null; return false; }).finally(()=>{ abrindo = null; });
      return abrindo;
    }
    function fechar(){
      try{ rosto && rosto.parar(); }catch(e){}
      rosto = null; pronto = false; falando = false; mostrar();
    }
    return {
      pronto: ()=> pronto && !!(rosto && rosto.ativo),
      modo: ()=> (pronto && rosto && rosto.ativo) ? 'rosto' : 'local',
      aceitouDesde: (t)=> aceitouEm >= t,
      diagnostico: ()=> 'simli: ' + eventos.join(' > '),
      falouDesde: (t)=> falouEm >= t,
      falandoAgora: ()=> falando,
      esconder(sim){ escondido = !!sim; mostrar(); },
      tocando: ()=> !perdeu && pronto,
      desistir(){ bloqueadoAte = Date.now() + 5 * 60000; fechar(); },
      liberarSom(){ try{ window.SimliAvatar && window.SimliAvatar.liberarSom && window.SimliAvatar.liberarSom(); }catch(e){} },
      abrir, fechar,
      usar(){ ultimo = Date.now(); if(!rosto) abrir(); },
      falar(b64){
        ultimo = Date.now();
        if(rosto && rosto.enviarAudio(b64, 24000)) aceitouEm = Date.now();
        else perdeu = true;   // o rosto caiu no meio da fala: a conferência de 4 s da página repete a fala pela voz do aparelho
      },
      fim(){},
      interromper(){ try{ rosto && rosto.interromper(); }catch(e){} falando = false; },
      ouvir(){ ultimo = Date.now(); }
    };
  };
})();
