/* 09/12/2026 18h30 (Leandro): na tela da Leda, entre a foto parada e o rosto vivo (Simli) havia um salto: ela mudava de
   posição e de tamanho. O quadro do Simli é o mesmo retrato da foto (mesmo enquadramento), então o canvas passa a ocupar
   exatamente o retângulo em que a foto aparece, respeitando o object-fit/object-position que a foto usa em cada tela. */
(function(){
  function caixa(img){
    var r = img.getBoundingClientRect(), cs = getComputedStyle(img), nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
    var fit = cs.objectFit || 'fill', w = r.width, h = r.height, s;
    if(fit === 'contain') s = Math.min(w / nw, h / nh); else if(fit === 'cover') s = Math.max(w / nw, h / nh); else return { x:r.left, y:r.top, w:w, h:h };
    var cw = nw * s, ch = nh * s, pos = (cs.objectPosition || '50% 50%').split(' ');
    function frac(v){ return /%$/.test(v) ? parseFloat(v) / 100 : (v === 'left' || v === 'top') ? 0 : (v === 'right' || v === 'bottom') ? 1 : 0.5; }
    return { x: r.left + (w - cw) * frac(pos[0]), y: r.top + (h - ch) * frac(pos[1] || '50%'), w: cw, h: ch };
  }
  function encaixar(){
    var hud = document.getElementById('hud'), cv = document.getElementById('rostoSimli'), img = document.querySelector('#hud .face .ledaBusto') || document.querySelector('#hud .face img.retrato');
    if(!hud || !cv || !img) return;
    if(hud.dataset.tab !== 'home'){ ['position','inset','left','top','width','height','overflow','z-index','max-width','aspect-ratio','border-radius','translate'].forEach(function(k){ img.parentElement.style.removeProperty(k); }); (window.__ledaCad || []).forEach(function(e){ e.style.removeProperty('overflow'); }); ['position','inset','top','left','width','height','max-width','max-height','translate','object-fit'].forEach(function(k){ img.style.removeProperty(k); }); cv.style.removeProperty('left'); cv.style.removeProperty('top'); cv.style.removeProperty('width'); cv.style.removeProperty('height'); cv.style.removeProperty('inset'); return; }
    // 09/12 18h45 (Leandro): o busto ia só até o meio; agora vai do alto da tela até a barra de abas, em qualquer aparelho.
    var nav = document.querySelector('#hud > .appTabs'), face = img.parentElement;
    // a moldura (.orbWrap/.center/.stage) cortava o busto: na tela da Leda ela deixa de cortar e o rosto ocupa a tela inteira
    var cad = []; for(var e = face.parentElement; e && e.id !== 'hud'; e = e.parentElement){ e.style.setProperty('overflow', 'visible', 'important'); cad.push(e); }
    window.__ledaCad = cad;
    var orb = face.parentElement.getBoundingClientRect();
    var noDuo = document.documentElement.hasAttribute('data-duo-bordas');
    var limite = noDuo && hud.querySelector('.stage').getBoundingClientRect();
    if(noDuo) {
      orb = {left:orb.left-limite.left,top:orb.top-limite.top};
    }
    [['position','absolute'],['inset','auto'],['left',(-orb.left) + 'px'],['top',(-orb.top) + 'px'],['width',(noDuo?limite.width:innerWidth) + 'px'],['height',(noDuo?limite.height:innerHeight) + 'px'],['overflow',noDuo?'hidden':'visible'],['z-index','1'],['max-width','none'],['aspect-ratio','auto'],['border-radius','0'],['translate','none']].forEach(function(kv){ face.style.setProperty(kv[0], kv[1], 'important'); });
    var fr = face.getBoundingClientRect();
    var nr = nav ? nav.getBoundingClientRect() : null;
    var navEmbaixo = nr && nr.height && nr.top > innerHeight / 2;
    var fundo = navEmbaixo ? nr.top : innerHeight;
    var topo = Math.max(fr.top, (nr && !navEmbaixo) ? nr.bottom : 0) + Math.max(10, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0);
    if(noDuo){ topo=limite.top; fundo=limite.bottom; }
    var alt = Math.max(200, fundo - topo);
    // Só no Duo. A extremidade transparente da jaqueta termina atrás da barra.
    // A foto e a fala continuam no mesmo enquadramento, sem cortar o cabelo.
    if(noDuo && img.classList.contains('retrato')){
      alt *= 1.055;
      fundo = topo + alt;
    }
    [['position','absolute'],['inset','auto'],['top',(fundo - alt - fr.top) + 'px'],['left','50%'],['width',(alt * ((img.naturalWidth || 1) / (img.naturalHeight || 1))) + 'px'],['height',alt + 'px'],['max-width','none'],['max-height','none'],['translate','-50% 0'],['object-fit','fill']].forEach(function(kv){ img.style.setProperty(kv[0], kv[1], 'important'); });
    var vis = getComputedStyle(img).display !== 'none' && img.getBoundingClientRect().width > 0;
    if(!vis || !img.naturalWidth) return;
    // o quadro do Simli é quadrado: ocupa a altura toda do retrato, centrado (na Leda o retrato já é quadrado)
    var b = caixa(img);
    // Felyx: retrato largo (1672x941). Medido pelos olhos e pela marca da testa no quadro real do Simli (540x540):
    // o quadrado do Simli tem 1,005 vez a altura da foto, começa 6,1% acima dela e está 0,7% à direita do centro.
    if(b.w > b.h * 1.2){ var lado = b.h * 1.005; b = { x: b.x + b.w * 0.5072 - lado / 2, y: b.y - b.h * 0.0606, w: lado, h: lado }; }
    var pai = (cv.offsetParent || cv.parentElement).getBoundingClientRect();
    cv.style.setProperty('inset', 'auto', 'important');
    cv.style.setProperty('left', (b.x - pai.left) + 'px', 'important');
    cv.style.setProperty('top', (b.y - pai.top) + 'px', 'important');
    cv.style.setProperty('width', b.w + 'px', 'important');
    cv.style.setProperty('height', b.h + 'px', 'important');
    cv.style.setProperty('object-fit', 'fill', 'important');
  }
  var agendado = 0;
  function pedir(){ if(agendado) return; agendado = requestAnimationFrame(function(){ agendado = 0; encaixar(); }); }
  addEventListener('vinci:postura-nativa', pedir);
  addEventListener('resize', pedir); addEventListener('orientationchange', function(){ setTimeout(pedir, 300); });
  document.addEventListener('click', function(e){ if(e.target.closest('[data-tab-target]')) setTimeout(pedir, 60); }, true);
  function ligar(){
    var hud = document.getElementById('hud'); if(!hud) return;
    new MutationObserver(pedir).observe(hud, { attributes:true, attributeFilter:['data-tab','class'] });
    pedir(); setInterval(pedir, 1500);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar); else ligar();
})();
