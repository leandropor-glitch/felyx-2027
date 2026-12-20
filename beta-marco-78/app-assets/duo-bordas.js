/* Margem do Duo. A tela continua inteira atrás do conteúdo. */
(() => {
  const html=document.documentElement;
  let nativo=window.__vinciPosturaNativa?.status;
  const atualizar=()=>{
    const [s,l]=[innerWidth,innerHeight].sort((a,b)=>a-b);
    const postura=html.dataset.postura;
    const dupla=nativo==='fullyOpen'||nativo==='closed'||['aberto','aberto-deitado','fechado'].includes(postura);
    const tamanho=(s>=438 && s<=470 && l>=636 && l<=685)
      ||(s>=665 && s<=674 && l>=947 && l<=955);
    const usar=dupla||(!['livro','notebook'].includes(postura)&&tamanho);
    // Apple 148588. A escala lógica do painel interno difere do devicePixelRatio.
    // Arredonde para fora no painel e converta para a escala de tela do WebKit.
    if (usar) {
      const aberto=nativo==='fullyOpen'||(nativo!=='closed' && (postura?.startsWith('aberto')||s>550));
      const [curto,longo,ppi]=aberto?[1878,2670,430]:[1398,2034,460];
      const [a,b]=[screen.width,screen.height].sort((x,y)=>x-y);
      const tela=Math.abs(a/b-curto/longo)<0.012 && Math.abs(a-s)<Math.max(90,s*.12);
      const escala=tela?Math.max(a/curto,b/longo):Math.max(s/curto,l/longo);
      const px=Math.ceil(4*ppi/25.4);
      html.style.setProperty('--duo-4mm',Math.ceil(px*escala*10)/10+'px');
    } else html.style.removeProperty('--duo-4mm');
    html.toggleAttribute('data-duo-fechado',usar && (nativo==='closed' ||
      (nativo!=='fullyOpen' && (postura==='fechado' || (s>=438 && s<=470 && l>=636 && l<=685)))));
    html.toggleAttribute('data-duo-bordas',usar);
  };
  addEventListener('vinci:postura-nativa', e=>{nativo=e.detail?.status;atualizar()});
  for(const evt of ['vinci:postura','resize','pageshow','orientationchange'])addEventListener(evt,atualizar);
  atualizar();
})();
