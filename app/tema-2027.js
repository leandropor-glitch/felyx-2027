/* Geração 2027 (Blueprint VINCI 2027, Claude 10/12/2026): camada estética por cima do app funcional.
   Só visual: fundo animado (pontos + esferas), vidro nos cartões, dock flutuante e, no Felyx, a aba Casa 4D.
   Não mexe em sessão, autenticação, vínculo de casa, limite-pedidos, cumprimento, íris nem #roomChips. */
(function () {
  'use strict';
  var leda = /\/app-leda(\/|$)/.test(location.pathname);
  var doc = document.documentElement;
  doc.dataset.geracao = '2027';
  doc.dataset.produto2027 = leda ? 'leda' : 'felyx';

  function fundo() {
    if (document.getElementById('fundo2027')) return;
    var f = document.createElement('div');
    f.id = 'fundo2027';
    f.setAttribute('aria-hidden', 'true');
    var n = leda ? 8 : 7;
    for (var i = 0; i < n; i++) {
      var o = document.createElement('i');
      o.className = 'orbe' + (leda && (i === 3 || i === 6) ? ' azul' : '');
      var t = leda ? 7 + ((i * 37) % 26) : 4 + ((i * 29) % 14);
      o.style.setProperty('--t', t + 'px');
      o.style.setProperty('--x', ((i * 53 + 11) % 92) + '%');
      o.style.setProperty('--y', ((i * 37 + 17) % 88) + '%');
      o.style.setProperty('--d', (12 + ((i * 7) % 10)) + 's');
      o.style.setProperty('--a', (-(i * 1.7)) + 's');
      f.appendChild(o);
    }
    document.body.insertBefore(f, document.body.firstChild);
  }

  function saturno() {
    if (!leda || document.getElementById('saturno2027')) return;
    var face = document.querySelector('#hud .face');
    if (!face) return;
    var s = document.createElement('div');
    s.id = 'saturno2027';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 40 40" width="100%" height="100%"><defs><linearGradient id="sg2027" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FDE68A"/><stop offset=".55" stop-color="#F97316"/><stop offset="1" stop-color="#38BDF8"/></linearGradient></defs>' +
      '<g class="corpo"><circle cx="20" cy="20" r="7" fill="none" stroke="url(#sg2027)" stroke-width="1.3"/></g>' +
      '<g class="aneis"><ellipse cx="20" cy="20" rx="15" ry="4.2" fill="none" stroke="url(#sg2027)" stroke-width="1.1"/></g>' +
      '<g class="lua"><circle cx="35" cy="12" r="1.4" fill="#FDBA74"/></g></svg>';
    face.appendChild(s);
  }

  /* As duas marcas usam a mesma aba integrada, sob o vínculo verificado do app. */
  function casa4d() {
    const hud = document.getElementById('hud'), panel = document.getElementById('casa4dP');
    if (!hud || !panel || document.getElementById('aba4d')) return;
    const sec = document.createElement('section');
    sec.id = 'aba4d';
    sec.setAttribute('role', 'tabpanel');
    sec.setAttribute('aria-label', 'Casa 4D');
    sec.style.cssText = 'position:fixed;inset:0 0 calc(76px + env(safe-area-inset-bottom));z-index:2';
    hud.insertBefore(sec, hud.querySelector('.appTabs'));
    const tab = hud.querySelector('[data-tab-target="casa4d"]');
    let atual4d, prazo, quadro;
    function limpar(){
      clearTimeout(prazo);
      quadro=null;
      sec.replaceChildren();
    }
    function abrir() {
      const ativa = hud.dataset.tab === 'casa4d';
      const vinculada = doc.dataset.googleHouse === 'verified' && window.VinciGoogleHouseAllowed?.() === true;
      sec.style.setProperty('display', ativa && vinculada ? 'block' : 'none', 'important');
      tab?.setAttribute('aria-controls', vinculada ? 'aba4d' : 'casa4dP');
      const casa = vinculada && window.VinciGoogleHouseBridge?.getState?.();
      const dono = vinculada && window.VinciGoogleHouseOwner?.();
      const vinculo4d = dono && dono!=='signed-out' && casa?.structureId && (casa.accountId || casa.email)
        ? JSON.stringify([doc.dataset.produto2027, dono, casa.accountId || casa.email, casa.structureId]) : null;
      if (atual4d !== vinculo4d) { limpar(); atual4d = vinculo4d; }
      if (!vinculo4d) return;
      if (!ativa || quadro) return;
      const f = document.createElement('iframe');
      const p = new URLSearchParams(location.search).get('p');
      f.src = 'casa4d/interativa.html?v=2612-casa4d1' + (['ios','ipad','mac','vision','android'].includes(p) ? '&p=' + p : '');
      f.title = 'Casa 4D';
      f.allowFullscreen = true;
      f.addEventListener('load', function () {
        try { const v = f.contentDocument.getElementById('voltar'); if (v) v.style.display = 'none'; } catch (e) {}
      });
      quadro=f;
      const estado=document.createElement('div');
      estado.setAttribute('role','status');
      estado.style.cssText='position:absolute;inset:0;display:grid;justify-items:center;align-content:center;gap:14px;text-align:center;z-index:1;color:inherit;';
      estado.textContent='Carregando Casa 4D…';
      const pronto=()=>{
        if(quadro!==f)return;
        clearTimeout(prazo);
        estado.remove();
        f.style.visibility='visible';
      };
      const falha=()=>{
        if(quadro!==f || !estado.isConnected)return;
        clearTimeout(prazo);
        estado.textContent='Não foi possível carregar a Casa 4D.';
        const b=document.createElement('button');
        b.type='button';
        b.textContent='Tentar novamente';
        b.style.cssText='font:inherit;min-height:44px;border:0;border-radius:12px;padding:8px 16px;color:#101010;background:'+(leda?'#ff822b':'#e1fe06');
        b.onclick=()=>{if(quadro!==f)return;limpar();abrir()};
        estado.append(b);
      };
      f.style.visibility='hidden';
      f.addEventListener('vinci-planta-visivel',pronto,{once:true});
      f.addEventListener('error',falha,{once:true});
      sec.append(f,estado);
      prazo=setTimeout(falha,8500);
    }
    new MutationObserver(abrir).observe(hud, {attributes:true, attributeFilter:['data-tab']});
    document.addEventListener('vinci-google-house-change', abrir);
    abrir();
  }

  function iniciar() { fundo(); saturno(); casa4d(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.addEventListener('load', saturno);
})();
