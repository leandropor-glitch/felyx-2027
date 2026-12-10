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

  /* Felyx: aba Casa 4D dentro do app, com a mesma barra de abas. */
  function casa4d() {
    if (leda) return;
    var hud = document.getElementById('hud');
    if (!hud || document.getElementById('aba4d')) return;
    var sec = document.createElement('section');
    sec.id = 'aba4d';
    sec.setAttribute('aria-label', 'Casa 4D');
    hud.insertBefore(sec, hud.querySelector('.appTabs'));
    function abrir() {
      if (hud.dataset.tab !== 'casa4d' || sec.querySelector('iframe')) return;
      var f = document.createElement('iframe');
      f.src = 'casa4d/?v=2027';
      f.title = 'Casa 4D';
      f.addEventListener('load', function () {
        try { var v = f.contentDocument.getElementById('voltar'); if (v) v.style.display = 'none'; } catch (e) {}
      });
      sec.appendChild(f);
    }
    new MutationObserver(abrir).observe(hud, { attributes: true, attributeFilter: ['data-tab'] });
    abrir();
  }

  function iniciar() { fundo(); saturno(); casa4d(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.addEventListener('load', saturno);
})();
