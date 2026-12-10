/* 09/12/2026 (Leandro): botão Sair nos dois apps. Fica no fim do Hoje, abaixo da Casa 4D.
   Sair revoga a sessão no servidor (acao 'sair'), apaga a sessão do aparelho, avisa o app nativo (widget/relógio) e volta ao login. */
(function(){
  function token(){ try{ var s=JSON.parse(localStorage.getItem('felyx.sessao')||'null'); return (s&&s.token)||localStorage.getItem('felyx_sessao')||''; }catch(e){ return localStorage.getItem('felyx_sessao')||''; } }
  function telefone(){ try{ var s=JSON.parse(localStorage.getItem('felyx.sessao')||'null'); return (s&&s.telefone)||''; }catch(e){ return ''; } }
  function mascara(t){ t=String(t||'').replace(/\D/g,''); return t.length>=4 ? 'final '+t.slice(-4) : ''; }
  async function sair(b){
    // 10/12/2026: o app nativo não mostra confirm() (devolve falso) e o botão não fazia nada. A confirmação agora é na própria tela: dois toques.
    if(b.dataset.certo!=='1'){ b.dataset.certo='1'; b.textContent='Toque de novo para sair'; setTimeout(function(){ if(!b.disabled){ b.dataset.certo=''; b.textContent='Logout'; } },5000); return; }
    b.disabled=true; b.textContent='Saindo…';
    var tk=token();
    try{ if(tk && typeof felyxHouseRequest==='function') await Promise.race([felyxHouseRequest({acao:'sair', token:tk}), new Promise(function(r){setTimeout(r,4000);})]); }catch(e){}
    // 10/12/2026 (Leandro: 'o botão de logout não desloga'): o app nativo só apaga a sessão guardada no aparelho quando o aviso leva o token e reason 'explicit'.
    // Sem isso ele restaurava a sessão e a pessoa voltava logada.
    var av={tipo:'logout', token:tk, reason:'explicit'};
    try{ window.webkit.messageHandlers.felyx.postMessage(av); }catch(e){}
    try{ var an=window.FelyxAndroid||window.LedaAndroid; an && an.evento && an.evento(JSON.stringify(av)); }catch(e){}
    try{ window.VinciAndroidSession && VinciAndroidSession.clear && VinciAndroidSession.clear(tk); }catch(e){}
    try{ localStorage.setItem('leda.signed-out','1'); }catch(e){}
    try{ localStorage.setItem('leda.signed-out','1'); }catch(e){}
    if(window.felyxVoltarAoLogin) return window.felyxVoltarAoLogin();
    try{ localStorage.removeItem('felyx.sessao'); localStorage.removeItem('felyx_sessao'); }catch(e){}
    location.replace('./'+location.search);
  }
  function montar(){
    if(document.getElementById('contaSair')) return;
    // 10/12/2026 (Claude): com a Casa 4D virando aba própria, o #casa4dP saiu do painel; o Logout fica no fim da coluna do Hoje.
    var ref=document.getElementById('casa4dP'), col=document.querySelector('#hud .stage .col.left');
    if(ref&&!ref.closest('.stage')) ref=col&&col.lastElementChild;
    if(!ref||!ref.parentElement) return;
    var s=document.createElement('section'); s.className='panel contaSair'; s.id='contaSair';
    s.innerHTML='<div class="ph"><span class="k"><i></i>CONTA</span><span class="cs-tel"></span></div>'
      +'<button type="button" class="cs-bt">Logout</button>';
    ref.insertAdjacentElement('afterend', s);
    s.querySelector('.cs-tel').textContent=mascara(telefone());
    s.querySelector('.cs-bt').addEventListener('click', function(){ sair(this); });
    var st=document.createElement('style');
    st.textContent='#contaSair .cs-bt{display:block;width:100%;margin-top:8px;padding:12px;border-radius:12px;border:1px solid rgba(var(--accent-rgb,214,255,26),.55);background:transparent;color:var(--ink,#e9eae6);font:600 14px/1 inherit;letter-spacing:.04em}#contaSair .cs-tel{opacity:.6;font-size:11px}#hud:not([data-tab="dashboard"]) #contaSair{display:none!important}';
    document.head.appendChild(st);
  }
  if(document.readyState!=='loading') montar(); else document.addEventListener('DOMContentLoaded', montar);
  setTimeout(montar, 1500); setTimeout(montar, 5000);
})();
