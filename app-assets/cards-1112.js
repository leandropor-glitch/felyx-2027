/* 11/12/2026 (Leandro, "memorize e não retroceda"): cards quadrados em cor sólida, ícone pelo nome (trocável), estrela grande,
   pisca branco ao acionar, arrastar para o ambiente e marcar vários. Só apresentação e organização: nunca envia comando à casa.
   Mesmo arquivo em felyx-2027/app-assets e leda-2027/app-assets. Os nomes dos ícones são os mesmos dos widgets (SF Symbols). */
(function(root){
'use strict';
const sem=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[_\-·.]+/g,' ').replace(/\s+/g,' ').trim();
/* ---------- desenhos (24x24) ---------- */
const D={
 'lightbulb.fill':'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/>',
 'light.recessed.fill':'<ellipse cx="12" cy="7" rx="8" ry="3"/><path d="M7 14l-1.500 4M12 14.500V20M17 14l1.500 4"/>',
 'chandelier.fill':'<path d="M9 2h6M12 2v17M5 10v3c0 3 4 4 7 4s7-1 7-4v-3M3 10h4M17 10h4M5 5v2M19 5v2M10 21h4"/>',
 'lamp.ceiling.fill':'<path d="M9 2h6M12 2v4M6 11a6 5 0 0 1 12 0ZM10.5 11a1.5 1.5 0 0 0 3 0M3 17h18M6 17v5M18 17v5"/>',
 'light.strip.2.fill':'<path d="M2 8 12 3l10 5-10 5ZM2 12l10 5 10-5M2 8v4M12 13v4M22 8v4M5 17l-1 2M12 20v2M19 17l1 2"/>',
 'lamp.table.fill':'<path d="M8 3h8l3 8H5l3-8ZM12 11v8M8 20h8"/>',
 'lightswitch.on':'<rect x="6" y="2.500" width="12" height="19" rx="2.500"/><rect x="9.500" y="7" width="5" height="10" rx="1"/><path d="M9.500 12h5"/>',
 'slider.horizontal.3':'<path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.600"/><circle cx="9" cy="17" r="2.600"/>',
 'paintpalette.fill':'<path d="M12 3a9 9 0 1 0 0 18c1.600 0 2-1 1.600-2-.6-1.500.3-3 2-3H18a3 3 0 0 0 3-3.200C20.700 7 17 3 12 3Z"/><circle class="c" cx="7.500" cy="11" r="1.400"/><circle class="c" cx="11" cy="7.300" r="1.400"/><circle class="c" cx="15.800" cy="8.500" r="1.400"/>',
 'snowflake':'<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200 3.800 16.800M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500M4 10.500l3.400-.9-.9-3.400M20 13.500l-3.400.9.9 3.400M20 10.500l-3.400-.9.9-3.400M4 13.500l3.400.9-.9 3.400"/>',
 'fan.fill':'<circle cx="12" cy="12" r="1.800"/><path d="M12 10c-3-2-3-7 .5-7S15 8 13.500 10.800M14 12c2-3 7-3 7 .5s-5 2.500-7.800 1M12 14c3 2 3 7-.5 7S9 16 10.500 13.200M10 12c-2 3-7 3-7-.5S8 9 10.800 10.500"/>',
 'tv.fill':'<rect x="3" y="4.500" width="18" height="12.500" rx="2"/><path d="M8 20.500h8"/>',
 'film.fill':'<rect x="3" y="4.500" width="18" height="15" rx="2"/><path d="M7.500 4.500v15M16.500 4.500v15M3 9.500h4.500M3 14.500h4.500M16.500 9.500H21M16.500 14.500H21"/>',
 'music.note':'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
 'hifispeaker.fill':'<rect x="5" y="2" width="14" height="20" rx="2.5"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="15" r="4"/>',
 'speaker.slash.fill':'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500H4ZM16 9.500l5 5M21 9.500l-5 5"/>',
 'gamecontroller.fill':'<path d="M7 7h10a5 5 0 0 1 4.700 6.600l-1 3.200c-.6 1.900-2.900 2-4 .5L15.300 15H8.700l-1.400 2.300c-1.100 1.500-3.400 1.400-4-.5l-1-3.200A5 5 0 0 1 7 7ZM8 9.500v3.500M6.300 11.200h3.500"/><circle class="c" cx="16" cy="11.300" r="1.300"/>',
 'moon.fill':'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/>',
 'sun.max.fill':'<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',
 'bed.double.fill':'<path d="M3 19v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 16h18M5.500 10V6.500A1.500 1.500 0 0 1 7 5h10a1.500 1.500 0 0 1 1.500 1.500V10M12 10V8"/>',
 'sofa.fill':'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 12.500a2 2 0 0 1 4 0V14h10v-1.500a2 2 0 0 1 4 0V18H3v-5.500ZM5.500 18v2M18.500 18v2"/>',
 'shower.fill':'<path d="M5 21V6.500a3.500 3.500 0 0 1 7 0V8M8 11.500a4 4 0 0 1 8 0H8ZM9 15v1M12 15v1M15 15v1M9 19v1M12 19v1M15 19v1"/>',
 'fork.knife':'<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.500 1.500-3.500 4-3.500 7s1 4 3.500 4"/>',
 'desktopcomputer':'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20.500h6M12 16v4.500"/>',
 'leaf.fill':'<path d="M5 19c0-9 5-14 15-14 0 10-5 14-11 14-1.500 0-3-.5-4-1.500M4 21c2-5 5-8 9.500-10"/>',
 'hanger':'<path d="M9.500 6.500a2.500 2.500 0 1 1 2.500 2.500v1.500l8.500 6c.8.600.4 2-.6 2H4.100c-1 0-1.400-1.400-.6-2l8.500-6"/>',
 'blinds.horizontal.closed':'<path d="M3 4h18M5 4v16h14V4M5 8h14M5 12h14M5 16h14"/>',
 'door.left.hand.closed':'<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3.500 21h17"/><circle class="c" cx="9.500" cy="12.500" r="1.300"/>',
 'poweroutlet.type.b.fill':'<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M9 8.500v3M15 8.500v3M12 14.500v1.500"/>',
 'power':'<path d="M12 3v9M7 6.200a8 8 0 1 0 10 0"/>',
 'play.fill':'<path d="M7 4.500v15l12-7.500-12-7.500Z"/>',
 'arrow.clockwise':'<path d="M20 12a8 8 0 1 1-2.600-5.900M20.500 3v5h-5"/>',
 'house.fill':'<path d="M3.500 11 12 3.500 20.500 11M5.500 9.500V20h13V9.500M10 20v-6h4v6"/>',
 'figure.walk.departure':'<path d="M13 4H5v16h8M10 12h11M17 8l4 4-4 4"/>',
 'sparkles':'<path d="M10 4l1.800 5.200L17 11l-5.200 1.800L10 18l-1.800-5.200L3 11l5.200-1.800L10 4ZM18.500 3v4M16.500 5h4M19 16v4M17 18h4"/>',
 'drop.fill':'<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3Z"/>',
 'cup.and.saucer.fill':'<path d="M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8ZM16 9.500h1.500a2.500 2.500 0 0 1 0 5H16M4 21h13M8.500 3v2M12.500 3v2"/>',
 'av.remote.fill':'<rect x="7.500" y="2.500" width="9" height="19" rx="3"/><circle cx="12" cy="7" r="1.500"/><path d="M10.500 12h3M10.500 15.500h3"/>',
 'button.programmable':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
 // Escolhas manuais. As chaves também identificam símbolos nativos nos widgets.
 'poweron':'<rect x="2.5" y="6" width="7.5" height="12" rx="3.75"/><path d="M14 18V6l7.5 12V6"/>',
 'poweroff':'<rect x="1.5" y="6" width="5.5" height="12" rx="2.75"/><path d="M10.5 18V6H15m-4.5 5.5H14M18 18V6h4.5M18 11.5h3.5"/>',
 'arrow.left.and.line.vertical.and.arrow.right':'<path d="M9 5 2 12l7 7M15 5l7 7-7 7"/>',
 'arrow.right.and.line.vertical.and.arrow.left':'<path d="M2 5l7 7-7 7M22 5l-7 7 7 7"/>',
 'arrow.up.and.line.horizontal.and.arrow.down':'<path d="M5 9l7-7 7 7M5 15l7 7 7-7"/>',
 'arrow.down.and.line.horizontal.and.arrow.up':'<path d="M5 2l7 7 7-7M5 22l7-7 7 7"/>',
 'plus':'<path d="M4 12h16M12 4v16"/>',
 'minus':'<path d="M4 12h16"/>',
 'checkmark':'<rect x="2.5" y="6" width="7.5" height="12" rx="3.75"/><path d="M14 6v12M21.5 6 14 13m3-3 4.5 8"/>',
 'arrow.uturn.backward':'<path d="m9 4-6 6 6 6M3 10h12a6 6 0 0 1 6 6v4"/>',
 'house':'<path class="c" d="M1 11 12 2l11 9-1.5 1.8-1.5-1.2V21h-6v-7h-4v7H4v-9.4l-1.5 1.2Z"/>',
 'arrow.up':'<path d="M12 21V3M4.5 10.5 12 3l7.5 7.5"/>',
 'arrow.down':'<path d="M12 3v18M4.5 13.5 12 21l7.5-7.5"/>',
 'arrow.left':'<path d="M21 12H3m7.5-7.5L3 12l7.5 7.5"/>',
 'arrow.right':'<path d="M3 12h18m-7.5-7.5L21 12l-7.5 7.5"/>',
 'cable.connector':'<path d="M2 7h20v6l-4 4H6l-4-4ZM6 11h12"/>',
 'waveform.circle.fill':'<circle cx="12" cy="12" r="10"/><path d="M5.8 9q6-2.1 12.4 1.1M6.8 12.4q5.3-1.6 10.2 1.1M7.8 15.5q4-1.1 8.1 1"/>',
 'apple.logo':'<path class="c" fill="currentColor" stroke="none" d="M16.7 1c.08 1.34-.56 2.65-1.37 3.56-.88.97-2.19 1.57-3.4 1.48-.13-1.19.46-2.55 1.31-3.45A5.3 5.3 0 0 1 16.7 1ZM20.84 8.23c-2.86 1.78-3.06 6.07.51 7.81-.53 1.71-1.28 3.12-2.3 4.5-1.18 1.57-2.13 2.53-3.9 1.91-2.38-.88-3.25-.84-5.44.02-1.72.66-2.89-.38-4.06-1.96C3.77 18.01 2.64 14.13 3.1 11.41c.4-2.72 2.45-5.17 5.46-5.24 1.4-.03 2.83.97 3.66.97.94 0 2.6-1.1 4.04-1.04 1.89.04 3.34.68 4.58 2.13Z"/>',
 'n.square.fill':'<path class="c" d="M5 2h4.6l5 11.8V2H19v20l-4.6-.6-5-11.6v11.6L5 22Z"/>'
};
const ORDEM=Object.keys(D);
const rotulosIcones={
 'hifispeaker.fill':'Caixa de som',
 'chandelier.fill':'Lustre','lamp.ceiling.fill':'Pendente sobre a mesa','light.strip.2.fill':'Teto com iluminação indireta',
 poweron:'ON',poweroff:'OFF','arrow.left.and.line.vertical.and.arrow.right':'Abrir','arrow.right.and.line.vertical.and.arrow.left':'Fechar',
 'arrow.up.and.line.horizontal.and.arrow.down':'Abrir persiana','arrow.down.and.line.horizontal.and.arrow.up':'Fechar persiana','apple.logo':'Apple TV',
 plus:'Mais (+)',minus:'Menos (−)',checkmark:'OK','arrow.uturn.backward':'Voltar',house:'Home',
 'arrow.up':'Seta para cima','arrow.down':'Seta para baixo','arrow.left':'Seta para a esquerda','arrow.right':'Seta para a direita',
 'cable.connector':'HDMI','waveform.circle.fill':'Spotify','n.square.fill':'Netflix'
};
/* ---------- ícone pelo nome: ação, depois aparelho, depois cômodo ---------- */
const REGRAS=[
 [/\b(ar|ac|split|clima\w*|frio)\b|ar ?cond/,'snowflake'],[/ventila/,'fan.fill'],
 [/boa noite|dormir|\bnoite\b|\bsono\b|\blua\b/,'moon.fill'],[/bom dia|acordar|\bmanha\b|\bsol\b/,'sun.max.fill'],
 [/restart|reinicia/,'arrow.clockwise'],[/\boff\b|desliga|apaga/,'power'],[/saindo|\bsair\b|saida/,'figure.walk.departure'],[/chegu|chegada|chegar/,'house.fill'],
 [/playstation|ps5|\bgame|\bjogo|xbox/,'gamecontroller.fill'],[/cinema|filme/,'film.fill'],[/\btv\b|televis|netflix|globo|youtube|receiver/,'tv.fill'],
 [/\bmudo\b|\bmute\b/,'speaker.slash.fill'],[/musica|\bsom\b|\bvol\b|radio|spotify|caixa de som/,'music.note'],
 [/persiana|cortina|\bcort\b|blackout/,'blinds.horizontal.closed'],[/\brgb\b|\bcor(es)?\b|colorid/,'paintpalette.fill'],[/dimmer|dimer/,'slider.horizontal.3'],
 [/controle|\bir\b/,'av.remote.fill'],[/\bporta\b/,'door.left.hand.closed'],[/luminaria|abajur/,'lamp.table.fill'],[/sanca|\bfita\b|\bleds?\b|\bspots?\b|picco/,'light.recessed.fill'],
 [/tomada/,'poweroutlet.type.b.fill'],[/piscina|\bagua\b|irriga/,'drop.fill'],[/\bcafe\b/,'cup.and.saucer.fill'],[/botao|\bbutton\b/,'button.programmable'],[/\bon\b|\bliga/,'play.fill'],
 [/\bluz|lampada/,'lightbulb.fill'],[/banh|lavabo|chuveiro|\bwc\b/,'shower.fill'],[/cama|quarto|suite|dormitorio/,'bed.double.fill'],[/\bsofa\b|poltrona|\bsala\b|\bliving\b|\bhome\b|estar/,'sofa.fill'],
 [/cozinha|jantar|copa|gourmet|churras/,'fork.knife'],[/escritorio|\bmesa\b|office|\bqg\b|bancada/,'desktopcomputer'],[/varanda|jardim|sacada|terraco/,'leaf.fill'],[/closet|armario/,'hanger'],
 [/switch|interruptor/,'lightswitch.on']
];
const TIPOS={scene:'sparkles',cena:'sparkles',light:'lightbulb.fill',outlet:'poweroutlet.type.b.fill',smartplug:'poweroutlet.type.b.fill',switch:'lightswitch.on',fan:'fan.fill',ar:'snowflake',air_conditioner:'snowflake',thermostat:'snowflake',tv:'tv.fill'};
function icone(nome,tipo){const n=sem(nome);for(const [r,i] of REGRAS)if(r.test(n))return i;return TIPOS[String(tipo||'').toLowerCase()]||'lightbulb.fill';}
/* ---------- quantos por linha ---------- */
/* 13/12 (Leandro): colunas sempre em pares, só 4, 6 ou 8. Nunca 3, 5, 7 ou mais de 8. */
const COLUNAS=[4,6,8];
function gradeAutomatica({w,h,sw,sh,toque,grade,altura=h,duo=false}){
 const curto=toque?Math.min(sw||w,sh||h):w;
 const deitado=w>h;
  // No iPad mini/Duo deitado, a largura é a dimensão que deve definir o lado
  // dos quadrados. A altura vira área rolável; usá-la como teto aqui encolhe
  // todos os cards e deixa as margens laterais pretas que o usuário apontou.
  // 12/12 (Claude, ordem do Leandro: ocupar a tela nos dois sentidos): em todo aparelho
  // de toque a largura define o lado. Limitar pela altura (para caber 8x12 sem rolar)
  // deixava cards de 71 px no iPad 11" com nomes cortados e meia tela vazia.
  const larguraPrioritaria=duo||toque;
 let c=4,linhas=0;
 if(toque&&curto>=600&&curto<800){
  c=deitado?8:6;
  linhas=deitado?6:8;
 }else if(toque&&curto>=800){
  c=8;
  linhas=deitado?6:12;
 }else if(!toque&&w>=1000){
  c=8;
 }else if(toque&&deitado){
  c=8; // telefone deitado: com 4 o card passava por baixo da barra
 }
 // Em janelas estreitas, mantenha os alvos utilizáveis e deixe o excedente rolar.
 while(c>4&&(grade-(c-1)*5)/c<60)c-=2;
 const vao=vaoDe(grade/c);
 const ladoLargura=Math.floor((grade-vao*(c-1))/c);
 // No Duo aberto, a largura ocupa toda a tela; se forem necessarias mais linhas,
 // a lista rola verticalmente em vez de criar margens laterais.
 const lado=linhas?(larguraPrioritaria?ladoLargura:Math.min(ladoLargura,Math.max(60,Math.floor((altura-vao*(linhas-1))/linhas)))):ladoLargura;
 return {c,vao,lado,linhas};
}
/* 12/12 (Leandro): o cliente escolhe quantos cards cabem na tela, de 4 a 64. A grade sai sozinha para a tela em pé ou
   deitada: sempre quadrados, o maior lado em que n cards cabem na área livre. Nunca menor que 44 px (dedo). */
const OPCOES=[4,6,8,12,16,24,32,48,64];
/* Limites do Leandro (12/12): iPhone até 24; Duo aberto até 32 e fechado até 16; iPad e Mac até 64. (Relógio: só 4.)
   A escolha fica guardada: 32 no Duo aberto vira 16 fechado e volta a 32 ao abrir. */
function limite(o){const c=o.toque?Math.min(o.w,o.sw||o.w,o.sh||o.w):9999;return c<450?24:c<600?16:c<720?32:64;}
const MINIMO=44,vaoDe=x=>x<60?5:x<100?7:x<150?10:13;
function arranjo(n,w,h){
 let m={c:4,lado:0};
 for(const c of COLUNAS){if(n%c&&n!==6)continue;const l=Math.ceil(n/c),v=vaoDe(w/c),lado=Math.floor(Math.min((w-v*(c-1))/c,(h-v*(l-1))/l));if(lado>m.lado)m={c,lado,vao:v};}
 if(m.lado<MINIMO){const c=COLUNAS.filter(x=>(w-5*(x-1))/x>=MINIMO).pop()||4;m={c,lado:Math.floor((w-5*(c-1))/c),vao:5};}   // não cabe com o dedo: rola
 return m;
}
/* ---------- marcar por nome ---------- */
const GENERICO=new Set('switch botao led leds dimmer luz on off ar ac tv controle painel abajur de da do e a o tomada cena rgb spot spots'.split(' '));
function grupos(nomes){const m=new Map();nomes.forEach((n,i)=>{const p=String(n).trim().split(/\s+/)[0]||'',k=sem(p).replace(/\d+$/,'');if(k.length<3||GENERICO.has(k))return;const g=m.get(k)||{nome:p.replace(/\d+$/,''),i:[]};g.i.push(i);m.set(k,g);});return [...m.values()].filter(g=>g.i.length>1).sort((a,b)=>b.i.length-a.i.length);}
const api={icone,colunas:o=>gradeAutomatica(o).c,arranjo,limite,grupos,icones:ORDEM,opcoes:OPCOES};
if(typeof module==='object'&&module.exports)module.exports=api;
if(!root||!root.document)return;
root.VinciCards=api;
/* ================= tela ================= */
const doc=root.document,$=id=>doc.getElementById(id);
const grid=$('grid'),matrix=$('matrix'),hud=$('hud');if(!grid||!matrix||!hud)return;
doc.documentElement.dataset.cards=/\/app-leda(\/|$)/.test(root.location.pathname)||doc.documentElement.dataset.produto2027==='leda'?'leda':'felyx';
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(D[k]||D['lightbulb.fill'])+'</svg>';
const ESTRELA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.800l2.900 5.900 6.500.9-4.700 4.600 1.100 6.500L12 17.600l-5.800 3.100 1.100-6.500L2.600 9.600l6.500-.9L12 2.800Z"/></svg>';
const CERTO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
doc.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="cdOuro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6C2"/><stop offset=".35" stop-color="#FFD21F"/><stop offset="1" stop-color="#C98A00"/></linearGradient></defs></svg>');
const chave=t=>root.VinciHouseV2.key(t);
api.desenho=t=>svg(icDe(t));
const icDe=t=>t.ic&&D[t.ic]?t.ic:icone(t.n,isSceneTile(t)?'scene':t.googleTipo||t.houseKind||t.tipo);
const el=(tag,cls,html)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e;};
const SALA_CENAS=typeof CENAS_SALA!=='undefined'?CENAS_SALA:null;   // Felyx: cenas ficam em Cenas; Leda: cena pode ir a qualquer ambiente
const presa=t=>!!SALA_CENAS&&isSceneTile(t);
let marcar=false;const marcados=new Set();let piscando=new Map();
function enfeitar(){
 const naEdicao=editMode;
 grid.querySelectorAll('.tile[data-i]').forEach(b=>{
  const t=tiles[Number(b.dataset.i)];if(!t||!t.n)return;
  if(!b.querySelector('.cd-ico')){
   const nome=[...b.children].find(x=>x.tagName==='SPAN'&&!x.className);if(nome)nome.className='cd-nome';
   const i=el('i','cd-ico',svg(icDe(t)));i.dataset.ic=icDe(t);b.prepend(i);
   const s=el('span','cd-star',ESTRELA);s.setAttribute('role','button');s.tabIndex=0;b.append(s);
   const m=el('span','cd-mais','<svg viewBox="0 8 24 8" aria-hidden="true"><circle cx="5" cy="12" r="2.300"/><circle cx="12" cy="12" r="2.300"/><circle cx="19" cy="12" r="2.300"/></svg>');m.setAttribute('role','button');m.tabIndex=0;m.setAttribute('aria-label','Mais opções de '+t.n);b.append(m,el('span','cd-marca',CERTO));
  }
  const s=b.querySelector('.cd-star');const f=t.fav?'true':'false';
  if(s.getAttribute('aria-pressed')!==f){s.setAttribute('aria-pressed',f);s.setAttribute('aria-label',(t.fav?'Tirar ':'Pôr ')+t.n+(t.fav?' dos favoritos':' nos favoritos'));}
  b.classList.toggle('cd-marcado',marcar&&marcados.has(chave(t)));
  const p=piscando.get(chave(t));if(p&&p>Date.now())b.classList.add('cd-pisca');
 });
 barra();
}
const bq=el('button');bq.id='cdQtd';bq.type='button';
let medida='',qtd=0,teto=64;try{const q=Number(localStorage.getItem('vinci.cards.qtd'));if(OPCOES.includes(q))qtd=q;}catch(_){}
function medir(){
 const g=grid.clientWidth||matrix.clientWidth-28;if(!(g>0))return;
 const {innerWidth:w,innerHeight:h}=root;
 const {width:sw,height:sh}=root.screen;
 // O iPhone Duo aberto usa 669x951 CSS px (951x669 deitado). Alguns
 // WebViews não expõem pointer:coarse nem um user-agent de iPhone; usar
 // apenas esses sinais deixava o Duo cair no padrão de 4 colunas.
 const painelCurto=Math.min(sw||w,sh||h), painelLongo=Math.max(sw||w,sh||h);
 // Em WKWebView, screen.width/height pode continuar representando o painel fechado.
 // O viewport é a medida da área realmente aberta no Duo.
 const viewportCurto=Math.min(w,h), viewportLongo=Math.max(w,h);
 const duoAberto=(painelCurto>=640&&painelCurto<=710&&painelLongo>=900&&painelLongo<=1000)
  ||(viewportCurto>=640&&viewportCurto<=710&&viewportLongo>=900&&viewportLongo<=1000);
 const toque=root.matchMedia('(pointer:coarse)').matches||/iPad|iPhone/.test(root.navigator.userAgent)||root.navigator.maxTouchPoints>1||duoAberto;
 const nav=parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--vinci-nav-height'))||72;
 const altura=Math.max(MINIMO,h-nav-(h<500?56:150));
 const usa=Math.min(qtd,teto=limite({w,sw,sh,toque}));
 // Se a WKWebView manteve screen antigo, a grade também precisa receber o viewport real.
 const gradeSw=duoAberto?w:sw, gradeSh=duoAberto?h:sh;
 doc.documentElement.toggleAttribute('data-cd-duo',duoAberto);
 const {c,vao,lado,linhas=0}=usa?arranjo(usa,g,altura):gradeAutomatica({w,h,sw:gradeSw,sh:gradeSh,toque,grade:g,altura,duo:duoAberto});
 const m=[c,vao,lado,usa,linhas].join();rotuloQtd();
 if(m===medida)return;medida=m;const s=doc.documentElement.style;
 s.setProperty('--cd-cols',c);s.setProperty('--cd-vao',vao+'px');s.setProperty('--cd-lado',lado+'px');doc.documentElement.dataset.cdCols=c;
 s.setProperty('--cd-trilho',usa||linhas?lado+'px':'minmax(0,1fr)');doc.documentElement.toggleAttribute('data-cd-mini',lado<76);
}
/* ---------- quantos cards na tela (vale neste aparelho) ---------- */
function rotuloQtd(){const n=Math.min(qtd,teto),x=(n?n+' cards':'Cards por tela')+' ▾';if(bq.textContent===x)return;bq.textContent=x;bq.setAttribute('aria-label','Quantos cards na tela: '+(n||'automático'));}
function escolherQtd(n){qtd=n;try{n?localStorage.setItem('vinci.cards.qtd',n):localStorage.removeItem('vinci.cards.qtd');}catch(_){}rotuloQtd();medir();enfeitar();}
function telaQtd(){
 const cx=el('div','cd-caixa');cx.setAttribute('role','dialog');cx.setAttribute('aria-label','Quantos cards na tela');
 const topo=el('div','cd-topo'),nm=el('b');nm.textContent='Quantos cards na tela';const x=el('button','cd-x','✕');x.type='button';x.setAttribute('aria-label','Fechar');x.onclick=()=>fecharMenu();topo.append(nm,x);
 const g=el('div','cd-qtds');[0,...OPCOES.filter(n=>n<=teto)].forEach(n=>{const b=el('button');b.type='button';b.textContent=n||'Automático';b.dataset.qtd=n;b.setAttribute('aria-pressed',n===Math.min(qtd,teto)?'true':'false');b.onclick=()=>{fecharMenu();escolherQtd(n);};g.append(b);});
 const d=el('p');d.textContent='Sempre quadrados. Ajusta sozinho quando você vira a tela.';cx.append(topo,g,d);menu.replaceChildren(cx);menu.hidden=false;
}
bq.onclick=e=>{e.stopPropagation();telaQtd();};
{const k=$('editBtn')?.parentElement?.querySelector('.k');if(k)k.append(bq);rotuloQtd();}
new ResizeObserver(medir).observe(matrix);root.addEventListener('resize',medir);
new MutationObserver(()=>{medir();enfeitar();}).observe(grid,{childList:true});
new MutationObserver(()=>{if(!editMode)sairMarcar();enfeitar();medir();}).observe(matrix,{attributes:true,attributeFilter:['data-edit']});
new MutationObserver(medir).observe(hud,{attributes:true,attributeFilter:['data-tab']});
/* ---------- aviso com desfazer ---------- */
const aviso=el('div');aviso.id='cdAviso';aviso.hidden=true;aviso.setAttribute('role','status');doc.body.append(aviso);let tAviso=0;
function avisar(txt,desfazer){const s=el('span');s.textContent=txt;aviso.replaceChildren(s);if(desfazer){const b=el('button');b.type='button';b.textContent='Desfazer';b.onclick=()=>{aviso.hidden=true;desfazer();};aviso.append(b);}aviso.hidden=false;clearTimeout(tAviso);tAviso=setTimeout(()=>{aviso.hidden=true;},desfazer?7000:3200);}
const ativo=t=>t?.n&&!t.houseRemoved;
const indiceDaChave=k=>tiles.findIndex(t=>ativo(t)&&chave(t)===k);
const foto=()=>({
 cards:tiles.filter(ativo).map(t=>({key:chave(t),fav:t.fav,s:t.s,n:t.n,ic:t.ic,rc:t.rc})),
 salas:JSON.parse(JSON.stringify(salas))
});
function desfazerAcao(antes){
 const depois=foto();
 const inicio=new Map(antes.cards.map(card=>[card.key,card]));
 return ()=>{
  for(const atual of depois.cards){
   const anterior=inicio.get(atual.key),t=tiles[indiceDaChave(atual.key)];
   if(!anterior||!t)continue;
   for(const campo of ['fav','s','n','ic','rc']){
    if(anterior[campo]!==atual[campo]&&t[campo]===atual[campo])t[campo]=anterior[campo];
   }
  }
  const ordemAntes=antes.cards.map(t=>t.key),ordemDepois=depois.cards.map(t=>t.key);
  const ordemAtual=tiles.filter(ativo).map(chave);
  if(ordemAntes.join()!==ordemDepois.join()&&ordemAtual.join()===ordemDepois.join()){
   const porChave=new Map(tiles.filter(ativo).map(t=>[chave(t),t]));
   let i=0;tiles=tiles.map(t=>ativo(t)?porChave.get(ordemAntes[i++]):t);
  }
  for(const nome of depois.salas.extras.filter(n=>!antes.salas.extras.includes(n))){
   if(!tiles.some(t=>ativo(t)&&roomForTile(t)===nome)){
    salas.extras=salas.extras.filter(n=>n!==nome);
    if(antes.salas.ocultas.includes(nome)&&!salas.ocultas.includes(nome))salas.ocultas.push(nome);
   }
  }
  saveSalas();gravar();
 };
}
function gravar(){saveTiles();renderMatrix();mandarIcones();}
/* ---------- estrela ---------- */
const noMais=e=>e.target&&e.target.closest?e.target.closest('#grid .cd-mais'):null;
const naEstrela=e=>e.target&&e.target.closest?e.target.closest('#grid .cd-star'):null;
function estrela(s){const b=s.closest('.tile'),t=tiles[Number(b.dataset.i)];if(!t)return;const f=foto();t.fav=!t.fav;const on=t.fav,n=t.n;gravar();avisar(on?n+' está nos Favoritos':n+' saiu dos Favoritos',desfazerAcao(f));}
/* ---------- pisca branco ---------- */
function piscar(b){const t=tiles[Number(b.dataset.i)];if(!t||!t.f)return;piscando.set(chave(t),Date.now()+900);b.classList.remove('cd-pisca');void b.offsetWidth;b.classList.add('cd-pisca');setTimeout(()=>{const x=grid.querySelector('.tile[data-i="'+tiles.findIndex(y=>chave(y)===chave(t))+'"]');if(x&&(piscando.get(chave(t))||0)<=Date.now()+30)x.classList.remove('cd-pisca');},930);}
let engolir=0;
doc.addEventListener('click',e=>{
 if(Date.now()<engolir&&e.target.closest('#matrix,#cdBandeja')){e.preventDefault();e.stopImmediatePropagation();return;}
 const s=naEstrela(e);if(s&&!marcar){e.preventDefault();e.stopImmediatePropagation();estrela(s);return;}
 const b=e.target.closest&&e.target.closest('#grid .tile[data-i]');if(!b)return;
 if(noMais(e)&&!marcar){e.preventDefault();e.stopImmediatePropagation();abrirMenu(Number(b.dataset.i));return;}
 if(marcar){e.preventDefault();e.stopImmediatePropagation();alternar(b);return;}
 if(!editMode&&!tiles[Number(b.dataset.i)]?.houseRemoved)piscar(b);
},true);
doc.addEventListener('keydown',e=>{const s=naEstrela(e);if(s&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();estrela(s);return;}const m=noMais(e);if(m&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();abrirMenu(Number(m.closest('.tile').dataset.i));}},true);
/* ---------- marcar vários ---------- */
function alternar(b){const k=chave(tiles[Number(b.dataset.i)]);marcados.has(k)?marcados.delete(k):marcados.add(k);enfeitar();bandejaMarcados();}
function sairMarcar(){marcar=false;marcados.clear();delete doc.documentElement.dataset.cdMarcar;bandeja.hidden=true;}
const visiveis=()=>[...grid.querySelectorAll('.tile[data-i]')].filter(b=>b.offsetParent!==null&&b.style.display!=='none').map(b=>Number(b.dataset.i)).filter(i=>tiles[i]&&tiles[i].n);
const bar=el('div');bar.id='cdBarra';bar.hidden=true;let assinatura='';
function barra(){
 const lugar=$('roomEditor')||grid;if(bar.parentElement!==grid.parentElement)grid.before(bar);
 const ver=editMode;bar.hidden=!ver;if(!ver){assinatura='';return;}
 const vs=visiveis(),gs=marcar?grupos(vs.map(i=>tiles[i].n)).slice(0,8):[];
 const sig=[marcar,marcados.size,gs.map(g=>g.nome+g.i.length),vs.length].join('|');if(sig===assinatura)return;assinatura=sig;
 const b=(txt,fn,on)=>{const x=el('button');x.type='button';x.textContent=txt;if(on!==undefined)x.setAttribute('aria-pressed',on?'true':'false');x.onclick=fn;return x;};
 const dica=el('span','cd-dica');
 dica.textContent=marcar?'Toque nos cards para marcar, ou use um nome abaixo. Depois escolha o ambiente embaixo.':'Segure e arraste o card até o ambiente, ou solte sobre outro card para criar um ambiente com os dois. Estrela: Favoritos. Três pontos: nome, ícone e mais.';
 const filhos=[dica,b(marcar?'Parar de marcar':'Marcar vários',()=>{if(marcar)sairMarcar();else{marcar=true;doc.documentElement.dataset.cdMarcar='1';}assinatura='';enfeitar();bandejaMarcados();},marcar)];
 gs.forEach(g=>{const ks=g.i.map(k=>chave(tiles[vs[k]])),todos=ks.every(k=>marcados.has(k));filhos.push(b(g.nome+' ('+ks.length+')',()=>{ks.forEach(k=>todos?marcados.delete(k):marcados.add(k));assinatura='';enfeitar();bandejaMarcados();},todos));});
 if(marcar)filhos.push(b(marcados.size&&marcados.size>=vs.length?'Desmarcar todos':'Todos desta tela',()=>{const t=marcados.size>=vs.length;marcados.clear();if(!t)vs.forEach(i=>marcados.add(chave(tiles[i])));assinatura='';enfeitar();bandejaMarcados();}));
 bar.replaceChildren(...filhos);
}
/* ---------- bandeja de ambientes ---------- */
const bandeja=el('div');bandeja.id='cdBandeja';bandeja.hidden=true;doc.body.append(bandeja);
const ambientes=()=>{const usa=new Set(tiles.filter(t=>t.n&&!presa(t)).map(roomForTile)),l=listaSalas().filter(c=>c!==SALA_CENAS);return ['Favoritos',...l.filter(c=>usa.has(c)),...l.filter(c=>!usa.has(c))];};   // os ambientes em uso vêm primeiro
function bandejaMostrar(titulo,aoTocar){
 const h=el('div');h.textContent=titulo;const l=el('div','cd-linha');
 const add=(txt,nome,cls)=>{const b=el('button',cls);b.type='button';b.textContent=txt;b.dataset.cdAmb=nome;if(aoTocar)b.onclick=()=>aoTocar(nome);l.append(b);};
 add('+ Novo ambiente','\u0000novo','cheio');ambientes().forEach(a=>add(a,a));bandeja.classList.toggle('cd-fila',!!aoTocar);const r0=bandeja.querySelector('.cd-linha')?.scrollLeft||0;bandeja.replaceChildren(h,l);bandeja.hidden=false;if(aoTocar)l.scrollLeft=r0;
}
function indices(){return tiles.map((t,i)=>i).filter(i=>tiles[i].n&&marcados.has(chave(tiles[i])));}
function bandejaMarcados(){if(!marcar||!marcados.size){bandeja.hidden=true;return;}const n=marcados.size;bandejaMostrar(n+(n===1?' marcado':' marcados')+'. Levar para:',nome=>{const ix=indices();levar(ix,nome);});}
function levar(ix,nome){
 if(nome==='\u0000novo'){novoAmbiente(ix);return;}
 const f=foto();let foi=0,cenas=0;
 ix.forEach(i=>{const t=tiles[i];if(!t)return;if(nome==='Favoritos'){t.fav=true;foi++;}else if(presa(t))cenas++;else{t.s=nome;foi++;}});
 marcados.clear();gravar();bandejaMarcados();
 const c=cenas?(cenas===1?' 1 cena continua em Cenas.':' '+cenas+' cenas continuam em Cenas.'):'';
 avisar(foi?(foi===1?'1 card foi para ':foi+' cards foram para ')+nome+'.'+c:'Cenas ficam sempre em Cenas.',foi?desfazerAcao(f):null);
}
function sugerir(ix){const g=grupos(ix.map(i=>tiles[i].n));return g.length?g[0].nome:'';}
function novoAmbiente(ix){
 const d=el('div');d.id='cdNovo';const fo=el('form');fo.innerHTML='<div></div><input maxlength="22" autocomplete="off" aria-label="Nome do ambiente" placeholder="Ex.: Sala"><div class="cd-fim"><button type="button">Cancelar</button><button type="submit" class="cheio">Criar</button></div>';
 fo.firstChild.textContent='Nome do ambiente com '+ix.length+(ix.length===1?' card':' cards');const inp=fo.querySelector('input');inp.value=sugerir(ix);
 const ks=ix.map(i=>chave(tiles[i]));const fim=()=>d.remove();fo.querySelector('button').onclick=fim;d.onclick=e=>{if(e.target===d)fim();};
 fo.onsubmit=e=>{e.preventDefault();const n=inp.value.trim().slice(0,22);if(!n||sem(n)==='favoritos'||n===SALA_CENAS){inp.focus();return;}fim();
  const atuais=[...new Set(ks.map(indiceDaChave).filter(i=>i>=0&&!presa(tiles[i])))];
  if(!atuais.length){avisar('Os cards não estão mais disponíveis.');return;}
  const ja=listaSalas().find(x=>sem(x)===sem(n)),f=foto(),nome=ja||n;if(!ja){salas.ocultas=salas.ocultas.filter(c=>c!==nome);salas.extras.push(nome);saveSalas();}
  levar(atuais,nome);
  const b=aviso.querySelector('button');if(b){const desfazer=desfazerAcao(f);b.onclick=()=>{aviso.hidden=true;desfazer();};}};
 d.append(fo);doc.body.append(d);inp.focus();inp.select();
}
/* ---------- arrastar: no toque, segurar um instante; a tela continua rolando ---------- */
let a=null;
function alvoEm(x,y){
 for(const n of doc.elementsFromPoint(x,y)){
  const b=n.closest('#cdBandeja [data-cd-amb]');if(b)return {tipo:'amb',nome:b.dataset.cdAmb,el:b};
  const r=n.closest('#roomBar [data-house-room]');if(r&&r.dataset.houseRoom!==SALA_CENAS)return {tipo:'amb',nome:r.dataset.houseRoom,el:r};
  const t=n.closest('#grid .tile[data-i]'),item=t&&tiles[Number(t.dataset.i)];
  if(ativo(item)&&!a.keys.includes(chave(item))){const q=t.getBoundingClientRect(),cx=(x-q.left)/q.width,cy=(y-q.top)/q.height;return {tipo:'card',key:chave(item),el:t,meio:cx>.22&&cx<.78&&cy>.22&&cy<.78};}
 }
 return null;
}
function comecar(){
 clearTimeout(a.tm);try{clearTimeout(pressTimer);}catch(_){}
 const k=a.key;a.i=indiceDaChave(k);if(a.i<0){largar(true);return;}a.ix=marcar&&marcados.has(k)?indices():[a.i];
 a.on=true;a.keys=a.ix.map(i=>chave(tiles[i]));
 a.ix.forEach(i=>grid.querySelector('.tile[data-i="'+i+'"]')?.classList.add('cd-saindo'));
 a.f=el('div','',`<i class="cd-ico">${svg(icDe(tiles[a.i]))}</i>`+(a.ix.length>1?'<b>'+a.ix.length+'</b>':''));a.f.id='cdFantasma';doc.body.append(a.f);
 bandejaMostrar(a.ix.length>1?'Solte no ambiente para levar os '+a.ix.length:'Solte no ambiente');bandeja.classList.toggle('cd-topo2',a.y0>root.innerHeight*.5);   // a bandeja fica do lado oposto ao dedo
 try{a.b.setPointerCapture(a.id);}catch(_){}mover(a.x,a.y);
}
function limparAlvo(){clearTimeout(a.pasta);if(a.alvo)a.alvo.el.classList.remove('cd-alvo','cd-pasta');a.alvo=null;a.criar=false;}
function mover(x,y){
 a.x=x;a.y=y;a.f.style.transform=`translate(${x-46}px,${y-104}px)`;
 const v=alvoEm(x,y);
 if(!v)limparAlvo();
 else if(!a.alvo||a.alvo.el!==v.el||a.alvo.key!==v.key||a.alvo.meio!==v.meio){limparAlvo();a.alvo=v;v.el.classList.add('cd-alvo');
  if(v.tipo==='card'&&v.meio&&!presa(tiles[indiceDaChave(v.key)])&&!a.keys.some(k=>{const i=indiceDaChave(k);return i>=0&&presa(tiles[i]);}))a.pasta=setTimeout(()=>{if(!a||a.alvo!==v)return;a.criar=true;v.el.classList.replace('cd-alvo','cd-pasta');},420);}
 const alto=root.innerHeight-(bandeja.hidden?0:bandeja.offsetHeight)-100,passo=y<90?-14:(y>alto&&!(v&&v.tipo==='amb')?14:0);
 clearInterval(a.rola);if(passo)a.rola=setInterval(()=>{const s=matrix.closest('.stage');const antes=s?s.scrollTop:0;if(s)s.scrollTop+=passo;if(!s||s.scrollTop===antes)root.scrollBy(0,passo);},16);
}
function largar(cancelou){
 const d=a;if(!d)return;clearTimeout(d.tm);clearTimeout(d.pasta);clearInterval(d.rola);
 if(!d.on){a=null;return;}
 const v=d.alvo,criar=d.criar;if(v)v.el.classList.remove('cd-alvo','cd-pasta');a=null;d.f.remove();grid.querySelectorAll('.cd-saindo').forEach(x=>x.classList.remove('cd-saindo'));
 engolir=Date.now()+350;bandeja.hidden=true;bandeja.classList.remove('cd-topo2');
 if(!cancelou&&v){
  d.ix=d.keys.map(indiceDaChave).filter(i=>i>=0);d.i=indiceDaChave(d.key);
  if(v.tipo==='card')v.i=indiceDaChave(v.key);
  if(d.i<0||(v.tipo==='card'&&(v.i<0||d.keys.includes(v.key)))){bandejaMarcados();return;}
  if(v.tipo==='amb')levar(d.ix,v.nome);
  else if(criar)novoAmbiente([...d.ix,v.i]);
  else if(d.ix.length===1){const f=foto();moverBotao(d.i,v.i);avisar('Posição salva',desfazerAcao(f));}
 }
 bandejaMarcados();
}
api.cuida=e=>!!(e.target.closest&&e.target.closest('#grid .tile'));   // house-editor deixa os cards comigo; salas e pavimentos seguem com ele
doc.addEventListener('pointerdown',e=>{
 if((naEstrela(e)||noMais(e))&&!marcar){e.stopPropagation();return;}
 if(!editMode||e.button>0||a||$('cdNovo'))return;const b=e.target.closest&&e.target.closest('#grid .tile[data-i]');if(!b||!tiles[Number(b.dataset.i)]?.n||tiles[Number(b.dataset.i)].houseRemoved)return;
 e.stopPropagation();a={b,key:chave(tiles[Number(b.dataset.i)]),i:Number(b.dataset.i),ix:[Number(b.dataset.i)],x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,id:e.pointerId,toque:e.pointerType!=='mouse',on:false};
 if(a.toque)a.tm=setTimeout(()=>{if(a&&!a.on)comecar();},230);
},true);
doc.addEventListener('pointermove',e=>{
 if(!a||e.pointerId!==a.id)return;
 if(!a.on){const d=Math.hypot(e.clientX-a.x0,e.clientY-a.y0);if(d<8)return;if(a.toque){largar(true);return;}comecar();}
 if(a?.on){e.preventDefault();mover(e.clientX,e.clientY);}
},{capture:true,passive:false});
doc.addEventListener('pointerup',e=>{if(a&&e.pointerId===a.id){if(a.on)e.stopPropagation();largar(false);}},true);
doc.addEventListener('pointercancel',e=>{if(a&&e.pointerId===a.id)largar(true);},true);
doc.addEventListener('touchmove',e=>{if(a&&a.on)e.preventDefault();},{capture:true,passive:false});
doc.addEventListener('contextmenu',e=>{if(editMode&&e.target.closest&&e.target.closest('#grid .tile'))e.preventDefault();},true);
/* ---------- menu "…" do card: acabou a tela de edição; quem quiser ir além toca no … ---------- */
const menu=el('div');menu.id='cdMenu';menu.hidden=true;doc.body.append(menu);let mk='';
const iM=()=>indiceDaChave(mk);
function fecharMenu(){menu.hidden=true;mk='';}
function abrirMenu(i){const t=tiles[i];if(!t||!t.n||t.houseRemoved)return;mk=chave(t);tela('inicio');menu.hidden=false;}
function tela(qual){
 const i=iM(),t=tiles[i];if(!t){fecharMenu();return;}
 const cx=el('div','cd-caixa');cx.setAttribute('role','dialog');cx.setAttribute('aria-label','Opções de '+t.n);
 const topo=el('div','cd-topo');const ic=el('i','cd-ico',svg(icDe(t)));const nm=el('b');nm.textContent=t.n;const x=el('button','cd-x','✕');x.type='button';x.setAttribute('aria-label','Fechar');x.onclick=fecharMenu;topo.append(ic,nm,x);cx.append(topo);
 const linha=(txt,fn,extra)=>{const b=el('button','cd-op');b.type='button';const s=el('span');s.textContent=txt;b.append(s);if(extra){const e=el('small');e.textContent=extra;b.append(e);}b.onclick=fn;cx.append(b);return b;};
 const volta=()=>linha('‹ Voltar',()=>tela('inicio')).classList.add('cd-volta');
 const mudar=(fn,aviso1)=>{const atual=tiles[iM()];if(!atual){fecharMenu();return;}const f=foto();fn(atual);gravar();avisar(aviso1,desfazerAcao(f));};
 const cena=isSceneTile(t);
 if(qual==='inicio'){
  linha(t.fav?'Tirar dos Favoritos':'Pôr nos Favoritos',()=>{const atual=tiles[iM()];if(!atual){fecharMenu();return;}const v=!atual.fav;mudar(q=>{q.fav=v;},v?atual.n+' está nos Favoritos':atual.n+' saiu dos Favoritos');fecharMenu();});
  linha('Mudar o nome',()=>tela('nome'));
  linha('Trocar o ícone',()=>tela('icone'));
  if(!presa(t))linha('Levar para um ambiente',()=>tela('ambiente'),roomForTile(t));
  linha('Quantos cards na tela',telaQtd,qtd?String(Math.min(qtd,teto)):'automático');
  linha('Marcar vários cards',()=>{const k=mk,j=iM();fecharMenu();if(j<0)return;if(!editMode)setEdit(true);marcar=true;doc.documentElement.dataset.cdMarcar='1';marcados.add(k);assinatura='';enfeitar();bandejaMarcados();});
  if(cena||t.googleTipo==='ar')linha('Controle remoto',()=>tela('controle'));
  linha('Remover da minha seleção',()=>{const j=iM();fecharMenu();if(j<0)return;root.VinciHouseV2.remove(j);avisar('Removido. Fica em Sem ambiente para restaurar.');}).classList.add('cd-fora');
 }else if(qual==='nome'){
  volta();const f=el('form');f.innerHTML='<input maxlength="22" autocomplete="off" aria-label="Nome do card"><button type="submit" class="cheio">Salvar</button>';const inp=f.querySelector('input');inp.value=t.n;
  f.onsubmit=e=>{e.preventDefault();const v=inp.value.trim().slice(0,22);if(!v){inp.focus();return;}mudar(q=>{q.n=v;},'Nome salvo');fecharMenu();};cx.append(f);setTimeout(()=>{inp.focus();inp.select();},30);
 }else if(qual==='icone'){
  volta();const g=el('div','cd-grade'),auto=icone(t.n,cena?'scene':t.googleTipo||t.houseKind),pôr=k=>{mudar(q=>{if(k)q.ic=k;else delete q.ic;},'Ícone trocado');fecharMenu();};
  const b=el('button','cd-auto');b.type='button';b.textContent='Pelo nome';b.setAttribute('aria-pressed',t.ic?'false':'true');b.onclick=()=>pôr('');g.append(b);
  [auto,...ORDEM.filter(k=>k!==auto)].forEach(k=>{
   const q=el('button','',svg(k));
   q.type='button';q.dataset.ic=k;
   q.title=rotulosIcones[k]||'Ícone '+k.replace(/[._]/g,' ');
   q.setAttribute('aria-label',q.title);
   q.setAttribute('aria-pressed',t.ic===k?'true':'false');
   q.onclick=()=>pôr(k);g.append(q);
  });cx.append(g);
 }else if(qual==='ambiente'){
  volta();const at=roomForTile(t),ir=n=>{const j=iM();fecharMenu();if(j>=0)levar([j],n);};linha('+ Novo ambiente',()=>ir('\u0000novo'));
  listaSalas().filter(c=>c!==SALA_CENAS).forEach(c=>linha(c,()=>ir(c),c===at?'está aqui':''));
 }else{
  volta();const ops=cena?[['','Automático, pelo nome'],['tv','Televisão'],['ar','Ar-condicionado'],['som','Som'],['nao','Nenhum']]:[['','Mostrador de temperatura'],['remoto','Teclas de controle remoto']];
  ops.forEach(([v,n])=>linha(n,()=>{mudar(q=>{q.rc=v;q.rcEscolhido=true;},'Controle salvo');fecharMenu();},(!cena&&!t.rcEscolhido?'remoto':t.rc==='nao'&&!t.rcEscolhido?'':t.rc||'')===v?'em uso':''));
 }
 menu.replaceChildren(cx);
}
menu.addEventListener('click',e=>{if(e.target===menu)fecharMenu();});
/* 12/12 (Claude): toda tela do menu tem saída. Na primeira, um Voltar embaixo que fecha; nas outras já existe o ‹ Voltar. */
new MutationObserver(()=>{const cx=menu.querySelector('.cd-caixa');if(!cx||cx.querySelector('.cd-sair,.cd-volta'))return;const b=el('button','cd-sair','‹ Voltar');b.type='button';b.onclick=fecharMenu;cx.append(b);}).observe(menu,{childList:true,subtree:true});
doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden)fecharMenu();});
const antigo=$('editor');if(antigo)antigo.hidden=true;
// 12/12 (Leandro): arrastar a tela abria a edição (toque longo e toque no card caíam aqui). A edição só abre pelos três pontinhos (…), que chamam abrirMenu direto.
if(typeof root.openEditor==='function')root.openEditor=()=>{};
/* ---------- o widget usa o mesmo ícone (só em aplicativo que entende; os antigos ignoram) ---------- */
// Android recebe o mapa somente depois da validação da casa. A troca de
// ambientes não exige nova sincronização se os ícones continuam os mesmos.
let iconesAndroidEnviados='',timerIconesAndroid;
function enviarIconesAndroid(){
 const android=root.FelyxAndroid;
 if(typeof android?.evento!=='function')return;
 if(root.VinciGoogleHouseAllowed?.()!==true){iconesAndroidEnviados='';return;}
 const icones={};
 let disponivel=false;
 for(const t of tiles){
  if(!t||(!t.googleSceneId&&!t.googleDeviceId))continue;
  if(disponivel&&!t.ic)continue;
  if(root.VinciGoogleHousePermittedTile?.(t)!==true)continue;
  disponivel=true;
  if(t.houseRemoved||!t.ic||!Object.prototype.hasOwnProperty.call(D,t.ic))continue;
  icones[t.googleSceneId?'cena:'+t.googleSceneId:'disp:'+t.googleDeviceId]=t.ic;
 }
 if(!disponivel)return;
 const mensagem=JSON.stringify({tipo:'widgetIcones',icones});
 if(mensagem===iconesAndroidEnviados)return;
 try{android.evento(mensagem);iconesAndroidEnviados=mensagem;}catch(_){}
}
function agendarIconesAndroid(){
 if(typeof root.FelyxAndroid?.evento!=='function')return;
 clearTimeout(timerIconesAndroid);
 timerIconesAndroid=setTimeout(enviarIconesAndroid,120);
}
new MutationObserver(agendarIconesAndroid).observe(grid,{childList:true});
doc.addEventListener('vinci-google-house-change',()=>{
 iconesAndroidEnviados='';
 agendarIconesAndroid();
});
function mandarIcones(){
 enviarIconesAndroid();
 const h=root.webkit?.messageHandlers?.felyx;
 if(!h)return;
 const m={};
 tiles.forEach(t=>{if(t.ic&&D[t.ic]&&(t.googleSceneId||t.googleDeviceId))m[(t.googleSceneId?'cena:'+t.googleSceneId:'disp:'+t.googleDeviceId)]=t.ic;});
 try{h.postMessage({tipo:'widgetIcones',icones:m});}catch(_){}
}
medir();enfeitar();setTimeout(mandarIcones,2500);
})(typeof window==='object'?window:null);
