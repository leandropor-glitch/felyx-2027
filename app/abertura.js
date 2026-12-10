/* Abertura (splash) do app — 09/12/2026, pedido do Leandro.
   Cobre a página enquanto ela monta: cor da marca, o nome acende letra por letra como LEDs,
   o retrato entra já no tamanho e no enquadramento finais e o fundo apaga para revelar o app.
   Dura no mínimo 2 s e some quando a página está pronta (máximo 7 s).
   A página seguinte (index → full) continua a mesma animação, sem recomeçar. */
(function(){
  var me = document.currentScript, d = document;
  var NOME = (me && me.dataset.nome) || 'FELYX';
  var COR = (me && me.dataset.cor) || '#E7FD53';
  var TINTA = (me && me.dataset.tinta) || '#06070a';
  var IMG = (me && me.dataset.img) || '';
  var ALVO = (me && me.dataset.alvo) || '';
  var CHAVE = 'abertura.t0.' + NOME.toLowerCase();
  var MIN = 2000, MAX = 4500, AGORA = Date.now(), t0 = AGORA;
  try{ var s = +sessionStorage.getItem(CHAVE); if(s && AGORA - s < 8000) t0 = s; else sessionStorage.setItem(CHAVE, String(AGORA)); }catch(e){}
  var dt = AGORA - t0;                       // já passou na página anterior
  if(dt > 6000){ var p0 = d.getElementById('abPre'); if(p0) p0.remove(); return; }
  dt = Math.min(dt, 1100);                  // chegou tarde: segue a abertura do ponto em que o retrato já está na tela
  var neg = function(ms){ return (ms - dt) / 1000 + 's'; };
  var css = '#abertura{position:fixed;inset:0;z-index:2147483000;pointer-events:none;background:' + COR + ';'
    + 'transition:background-color .45s ease}'
    + '#abertura .abNome{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;'
    + 'font:700 clamp(34px,11vw,64px)/1 "Saira","Inter",system-ui,sans-serif;letter-spacing:.32em;padding-left:.32em;color:rgba(0,0,0,.16);'
    + 'animation:abSome .35s ease ' + neg(900) + ' both}'
    + '#abertura .abNome i{font-style:normal;display:inline-block;animation:abLed .28s steps(2,end) both}'
    + '#abertura img{position:fixed;left:0;top:0;width:100vw;height:100vh;object-fit:cover;object-position:50% 30%;opacity:0;'
    + 'animation:abRetrato .6s cubic-bezier(.2,.8,.2,1) ' + neg(750) + ' both;will-change:opacity,transform;transition:left .45s ease,top .45s ease,width .45s ease,height .45s ease}'
    + '#abertura .abLuz{position:fixed;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);'
    + 'transform:translateX(-120%);animation:abVarre .9s ease-in-out ' + neg(700) + ' both;mix-blend-mode:overlay}'
    + '#abertura.fim{background-color:transparent}#abertura.fim .abLuz{opacity:0}#abertura.sai{transition:opacity .3s ease;opacity:0}'
    + '@keyframes abLed{0%{color:rgba(0,0,0,.16);text-shadow:none}100%{color:#000;text-shadow:0 0 18px rgba(255,255,255,.9),0 0 3px rgba(0,0,0,.35)}}'
    + '@keyframes abSome{to{opacity:0;transform:translateY(-50%) scale(.96)}}'
    + '@keyframes abRetrato{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}'
    + '@keyframes abVarre{to{transform:translateX(120%)}}'
    + '';
  var pre = d.getElementById('abPre'); 
  var st = d.createElement('style'); st.textContent = css; (d.head || d.documentElement).appendChild(st);
  var el = d.createElement('div'); el.id = 'abertura'; el.setAttribute('aria-hidden', 'true');
  var letras = '';
  for(var i = 0; i < NOME.length; i++) letras += '<i style="animation-delay:' + neg(80 + i * 110) + '">' + NOME[i] + '</i>';
  el.innerHTML = '<div class="abNome">' + letras + '</div>' + (IMG ? '<img alt="" src="' + IMG + '">' : '') + '<div class="abLuz"></div>';
  (d.body || d.documentElement).appendChild(el);
  if(pre) pre.remove();   // a cor que cobria a página antes deste script chegar
  var img = el.querySelector('img');
  // retrato no mesmo lugar e no mesmo corte do retrato real da página, para a troca não aparecer
  function alinhar(){
    if(!img || !ALVO) return;
    var alvos = d.querySelectorAll(ALVO), a = null;
    for(var k = 0; k < alvos.length; k++){ var r0 = alvos[k].getBoundingClientRect(); if(r0.width > 40 && r0.height > 40 && getComputedStyle(alvos[k]).visibility !== 'hidden'){ a = alvos[k]; break; } }
    if(!a) return;
    var r = a.getBoundingClientRect(), c = getComputedStyle(a);
    img.style.left = r.left + 'px'; img.style.top = r.top + 'px'; img.style.width = r.width + 'px'; img.style.height = r.height + 'px';
    img.style.objectFit = c.objectFit; img.style.objectPosition = c.objectPosition;
    if(a.currentSrc || a.src) img.src = a.currentSrc || a.src;
  }
  var foi = false, carregou = d.readyState === 'complete', ult = '', iguais = 0;
  window.addEventListener('load', function(){ carregou = true; });
  function pronto(){   // página carregada e o retrato real parado no lugar há duas leituras seguidas
    if(!carregou) return false;
    if(!ALVO) return true;
    var a = d.querySelector(ALVO); if(!a) return true;
    if(a.tagName === 'IMG' && !a.complete) return false;
    var r = a.getBoundingClientRect(), k = [r.left, r.top, r.width, r.height].map(Math.round).join(',');
    if(k === ult) iguais++; else { ult = k; iguais = 0; }
    return iguais >= 5;
  }
  function tentar(){ if(foi) return; if(Date.now() - t0 < MIN || !pronto()) return; fechar(); }
  function fechar(){
    if(foi) return; foi = true; alinhar();
    requestAnimationFrame(function(){ el.classList.add('fim'); setTimeout(function(){ alinhar(); el.classList.add('sai'); setTimeout(function(){ el.remove(); st.remove(); }, 320); }, 480); });
  }
  var iv = setInterval(function(){ alinhar(); tentar(); }, 120);
  setTimeout(function(){ clearInterval(iv); fechar(); }, Math.max(MAX - dt, 300));
  // a página pode encerrar antes (ex.: vai para outra) — quem chamar window.felyxAbertura.fechar() encerra
  window.felyxAbertura = { fechar: fechar, ativa: function(){ return !foi; } };
})();
