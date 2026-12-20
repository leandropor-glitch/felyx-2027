/* Importação da casa: Amazon (captura) + Google (uso).
 * 04/12/2026 (Leandro): "Importa pela Amazon e Google e opera pelo Google. Descartando as duplicidades dos dispositivos."
 * A Amazon não tem API oficial para ler aparelhos e rotinas, então a captura vem dos prints do app da Amazon,
 * lidos no próprio aparelho (leitura de texto da Apple). Tudo é operado pelo Google; aparelho que existe nas duas
 * fontes aparece uma vez só (o do Google). Na tela nunca aparece a palavra da assistente da Amazon: só "Amazon".
 */
(function(root){
'use strict';
const STATUS=/^(ligad[oa]|desligad[oa]|on|off|offline|sem resposta|dispositivo sem resposta|n[aã]o responde|\d{1,3}\s?%|aberto|fechado|trancad[oa]|destrancad[oa])$/i;
const NOISE=/^(dispositivos?|todos os dispositivos|grupos?|rotinas?|minhas rotinas|em destaque|hist[oó]rico|início|inicio|comunicar|reproduzir|mais|ver tudo|filtrar|editar|salvar|adicionar|\+|novo|nova rotina|criar rotina|luzes|tomadas|plugues|interruptores|c[aâ]meras|termostatos|fechaduras|tipos de dispositivos?|favoritos|configura[cç][oõ]es|\d{1,2}:\d{2}.*|.*bateria.*|amazon.*|alexa.*|echo.*|quando|a[cç][aã]o|a[cç][oõ]es|ent[aã]o|vai|.*vai:?)$/i;
const ROUTINE_HINT=/(^|\s)(quando|quando isto acontecer|adicionar a[cç][aã]o|alexa vai|a assistente vai|ent[aã]o)(\s|:|$)/i;
const ACTION=/^(.+?)\s*[:\-–]\s*(ligar|desligar|acender|apagar|on|off)\b.*$/i;
const ACTION_VERB=/^(ligar|desligar|acender|apagar)\s+(?:o |a |os |as )?(.+)$/i;
const SPOKEN=/^(?:quando (?:voc[eê] )?(?:disser|falar)|voz)\s*[:\-–]?\s*["“”']?(.+?)["“”']?$/i;
function fold(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function clean(s){return String(s||'').replace(/\s+/g,' ').replace(/[›>»]+$/,'').trim();}
function tokens(s){return fold(s).split(' ').filter(t=>t&&!['de','da','do','das','dos','a','o','e'].includes(t));}
function similar(a,b){
 const x=fold(a),y=fold(b);if(!x||!y)return 0;if(x===y)return 1;
 const ta=new Set(tokens(a)),tb=new Set(tokens(b));if(!ta.size||!tb.size)return 0;
 let both=0;for(const t of ta)if(tb.has(t))both++;
 return both/Math.max(ta.size,tb.size);
}
function isRoutineScreen(lines){return lines.some(l=>ROUTINE_HINT.test(fold(l).replace(/ /g,' ')));}
function onOff(word){return /^(ligar|acender|on)$/i.test(fold(word));}
/* Uma tela (um print) → aparelhos ou uma rotina. */
function parseScreen(rawLines){
 const lines=(rawLines||[]).map(clean).filter(Boolean);
 if(isRoutineScreen(lines)){
  let nome='',frase='';const acoes=[];
  for(const l of lines){
   const f=fold(l);
   const sp=l.match(SPOKEN);if(sp&&!frase){frase=clean(sp[1]);continue;}
   const a=l.match(ACTION);if(a){acoes.push({aparelho:clean(a[1]),ligar:onOff(a[2])});continue;}
   const v=l.match(ACTION_VERB);if(v){acoes.push({aparelho:clean(v[2]),ligar:onOff(v[1])});continue;}
   if(!nome&&!NOISE.test(f)&&!STATUS.test(l)&&!ROUTINE_HINT.test(f)&&l.length<=40)nome=l;
  }
  return {tipo:'rotina',rotina:{nome:nome||frase||'Rotina',frase,acoes}};
 }
 const aparelhos=[];let comodo='';
 for(let i=0;i<lines.length;i++){
  const l=lines[i],f=fold(l);
  if(!f||STATUS.test(l)||NOISE.test(f)||l.length>40)continue;
  const next=lines[i+1]||'';
  if(STATUS.test(next)){aparelhos.push({nome:l,comodo});i++;continue;}
  // linha sem estado logo abaixo: provável nome de grupo/cômodo
  if(i+1<lines.length&&!STATUS.test(next))comodo=l;
 }
 return {tipo:'aparelhos',aparelhos};
}
function parseScreens(screens){
 const aparelhos=[],rotinas=[];
 for(const s of screens||[]){
  const r=parseScreen(Array.isArray(s)?s:(s&&s.linhas)||[]);
  if(r.tipo==='rotina'){if(r.rotina.acoes.length||r.rotina.frase)rotinas.push(r.rotina);}
  else aparelhos.push(...r.aparelhos);
 }
 const seen=new Set(),uniq=[];
 for(const a of aparelhos){const k=fold(a.nome);if(k&&!seen.has(k)){seen.add(k);uniq.push(a);}}
 const seenR=new Set(),uniqR=[];
 for(const r of rotinas){const k=fold(r.nome);if(!seenR.has(k)){seenR.add(k);uniqR.push(r);}}
 return {aparelhos:uniq,rotinas:uniqR};
}
const THRESHOLD=0.75;
function bestGoogle(nome,comodo,google){
 let best=null,score=0;
 for(const g of google||[]){
  let s=similar(nome,g.nome);
  if(s<THRESHOLD&&comodo&&g.ambiente)s=Math.max(s,similar(comodo+' '+nome,g.ambiente+' '+g.nome));
  if(s>score||(s===score&&best&&comodo&&fold(g.ambiente)===fold(comodo))){best=g;score=s;}
 }
 return score>=THRESHOLD?best:null;
}
/* Cruza as duas fontes. Operáveis = Google. Duplicados = Amazon que já existe no Google (descartados).
 * Só na Amazon = não operável pelo Google: entra só no relatório, sem botão. */
function merge(amazon,google){
 const operaveis=(google||[]).slice(),duplicados=[],soAmazon=[];
 for(const a of (amazon&&amazon.aparelhos)||[]){
  const g=bestGoogle(a.nome,a.comodo,google);
  if(g)duplicados.push({amazon:a.nome,google:g.nome,id:g.id});else soAmazon.push(a);
 }
 const cenas=[],cenasIncompletas=[];
 for(const r of (amazon&&amazon.rotinas)||[]){
  const acoes=[],faltam=[];
  for(const a of r.acoes||[]){const g=bestGoogle(a.aparelho,'',google);if(g&&g.liga_desliga!==false)acoes.push({id:g.id,nome:g.nome,ligar:!!a.ligar});else faltam.push(a.aparelho);}
  const cena={nome:r.nome,acoes,faltam};
  if(acoes.length)cenas.push(cena);else cenasIncompletas.push(cena);
 }
 return {operaveis,duplicados,soAmazon,cenas,cenasIncompletas,comodos:suggestRooms(google,amazon,duplicados)};
}
/* Cômodos sugeridos (04/12, Leandro: "sugere os cômodos"). Ordem: cômodo do Google; se o aparelho não tem cômodo
 * no Google, o cômodo em que ele aparecia na Amazon. Só sugestão: nada é gravado no Google. */
function suggestRooms(google,amazon,duplicados){
 const byGoogleId=new Map();
 for(const d of duplicados||[]){const a=((amazon&&amazon.aparelhos)||[]).find(x=>fold(x.nome)===fold(d.amazon));if(a&&a.comodo)byGoogleId.set(d.id,a.comodo);}
 const rooms=new Map();
 for(const g of google||[]){
  const nome=clean(g.ambiente)||byGoogleId.get(g.id)||'';const key=fold(nome)||'~';
  if(!rooms.has(key))rooms.set(key,{nome:nome||'Sem cômodo',origem:clean(g.ambiente)?'google':(nome?'amazon':''),aparelhos:[]});
  rooms.get(key).aparelhos.push(g.nome);
 }
 return [...rooms.values()].sort((a,b)=>(a.nome==='Sem cômodo')-(b.nome==='Sem cômodo')||a.nome.localeCompare(b.nome,'pt'));
}
root.VinciHouseImport={fold,similar,parseScreen,parseScreens,merge,bestGoogle,suggestRooms};
})(typeof window==='object'?window:globalThis);
