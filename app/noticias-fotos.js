/* 09/12/2026 (Leandro): "várias imagens vazias" nas notícias. O feed de manchetes quase nunca traz foto, e o card ficava
   com as iniciais da fonte ("Ag"). Quando a manchete não tem foto (ou a foto falha), entra uma foto ilustrativa do tema:
   Política (Congresso, Planalto, STF, Esplanada, urna) e Tecnologia. Fotos livres do Wikimedia Commons (noticias/creditos.html). */
(function(){
  var base = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '') + 'noticias/';
  var POOL = { pol:['pol-1','pol-2','pol-3','pol-4','pol-5'], tec:['tec-1','tec-2','tec-3','tec-4','tec-5','tec-6'] };
  function tema(el){ var p = el.closest('#newsTec') ? 'tec' : 'pol'; return p; }
  function trocar(root){
    (root || document).querySelectorAll('.news .slides .noimg').forEach(function(d){
      var slide = d.closest('.slide'); var k = slide ? (+slide.dataset.k || 0) : 0; var t = tema(d);
      var lista = POOL[t]; var img = document.createElement('img');
      img.alt = ''; img.className = 'fotoIlustr'; img.decoding = 'async'; img.loading = 'eager';
      img.src = base + lista[k % lista.length] + '.jpg?v=20261209';
      d.replaceWith(img);
    });
  }
  // 09/12 18h25 (Leandro): notícia com quadro preto no iPad. A foto do slide fora da tela (loading=lazy num carrossel) às vezes
  // nunca carrega no app, e há sites que devolvem imagem minúscula ou vazia. Toda foto passa a carregar já, e a que não chega
  // em 6 s, falha ou é pequena demais vira a foto ilustrativa do tema.
  function vigiar(root){
    (root || document).querySelectorAll('.news .slides img:not(.fotoIlustr):not([data-vigiada])').forEach(function(img){
      img.dataset.vigiada = '1'; img.loading = 'eager';
      function ruim(){ return img.complete && (!img.naturalWidth || img.naturalWidth < 120 || img.naturalHeight < 60); }
      function virar(){ if(!img.isConnected) return; var d = document.createElement('div'); d.className = 'noimg'; img.replaceWith(d); trocar(d.closest('.slides')); }
      img.addEventListener('load', function(){ if(ruim()) virar(); });
      img.addEventListener('error', virar);
      setTimeout(function(){ if(img.isConnected && (!img.complete || ruim())) virar(); }, 6000);
      if(ruim()) virar();
    });
  }
  function ligar(){
    document.querySelectorAll('.news .slides').forEach(function(s){
      if(s.dataset.fotosIlustr) return; s.dataset.fotosIlustr = '1';
      new MutationObserver(function(){ trocar(s); vigiar(s); }).observe(s, { childList:true, subtree:true });
      trocar(s); vigiar(s);
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
  setTimeout(ligar, 1500);
})();
