/* 09/12/2026 (Leandro): card do avatar no Dashboard com o botão de microfone (Felyx e Leda).
   O botão do card é um espelho do microfone principal (#talk): repassa toque, toque longo (encerrar) e mostra o mesmo
   estado (ligado, mudo, desabilitado). Não há conversa nova nem lógica nova: quem fala é o mesmo #talk de sempre. */
(function(){
  var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4zm6-4a1 1 0 1 1 2 0 8 8 0 0 1-7 7.93V21h2a1 1 0 1 1 0 2H9a1 1 0 1 1 0-2h2v-2.07A8 8 0 0 1 4 11a1 1 0 1 1 2 0 6 6 0 0 0 12 0z"/></svg>';
  function montar(){
    var hud = document.getElementById('hud'), centro = hud && hud.querySelector('.stage .center'), talk = document.getElementById('talk');
    if(!hud || !centro || !talk || centro.querySelector('.dashFala')) return;
    var nome = /app-leda/.test(location.pathname) ? 'Leda' : 'Felyx';
    var box = document.createElement('div'); box.className = 'dashFala';
    // 12h (Leandro): sem nome e sem frase; só o microfone no peito. Neon: laranja na Leda, amarelo no Felyx.
    box.style.setProperty('--micNeon', nome === 'Leda' ? '#FF6A13' : '#E1FE06');
    box.style.setProperty('--micBaixo', nome === 'Leda' ? '3%' : '2.5%');
    box.innerHTML = '<button type="button" class="dfMic" aria-label="Fale com ' + (nome === 'Leda' ? 'a Leda' : 'o Felyx') + '">' + MIC + '</button>';
    var orb = centro.querySelector('.orbWrap');
    if(orb) orb.insertAdjacentElement('afterend', box); else centro.appendChild(box);
    var bt = box.querySelector('.dfMic');
    function espelhar(){
      bt.dataset.on = talk.dataset.on || '0'; bt.dataset.mudo = talk.dataset.mudo || '0'; bt.disabled = !!talk.disabled;
      bt.title = talk.title || 'Falar';
    }
    ['pointerdown','pointerup','pointercancel'].forEach(function(ev){
      bt.addEventListener(ev, function(e){ try{ talk.dispatchEvent(new PointerEvent(ev, { bubbles:true, pointerId:e.pointerId, pointerType:e.pointerType })); }catch(x){} });
    });
    bt.addEventListener('click', function(){ talk.click(); });
    new MutationObserver(espelhar).observe(talk, { attributes:true, attributeFilter:['data-on','data-mudo','disabled','title'] });
    espelhar();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  setTimeout(montar, 1500);
})();
