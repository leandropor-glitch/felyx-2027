/* Rosto ao vivo Simli — Felyx e Leda (VINCI). Claude, 09/12/2026.
 *
 * Módulo isolado: não mexe em nada da página além do canvas e da foto que receber.
 * Carregar:  <script type="module" src="simli-avatar.js"></script>          (Felyx, em app/)
 *            <script type="module" src="../app/simli-avatar.js"></script>   (Leda, em app-leda/)
 * Expõe window.SimliAvatar (e export default).
 *
 * INTERFACE
 *   const rosto = await SimliAvatar.iniciar({
 *     ia: 'felyx' | 'leda',
 *     sessao: SESSAO,                     // o mesmo token da sessão do app (o que ia para pro-sessao)
 *     base: N8N,                          // ex.: 'https://ia.uservinci.com/api/felyx-pre-vps'
 *     canvas: HTMLCanvasElement,          // onde o rosto é desenhado, já recortado (fundo transparente)
 *     foto: HTMLElement | null,           // foto parada recortada; fica visível enquanto o rosto não está no ar
 *     onPronto:  () => {},                // primeiro quadro do rosto desenhado
 *     onQueda:   (motivo) => {},          // rosto fora: 'rosto_pendente' | 'sem_creditos' | 'sessao' | 'erro' | 'ocioso'
 *     onFala:    (falando:boolean) => {}, // opcional: o Simli avisa quando o rosto fala/cala
 *   });
 *   rosto.enviarAudio(pcm, taxa)  -> boolean
 *        pcm: Int16Array | Uint8Array (PCM16 LE) | string base64 (como o Gemini Live manda), taxa padrão 24000.
 *        true  = o rosto vai falar esse áudio (a voz sai pelo rosto, sincronizada; NÃO toque o áudio na página).
 *        false = rosto fora do ar: a página toca o áudio ela mesma (só voz). Se estava ocioso, já religa sozinho
 *                (depois de uma recusa espera 60 s, ou 15 s após erro de rede, antes de tentar de novo).
 *   rosto.interromper()           // cliente cortou a fala: limpa o que o rosto ainda ia falar
 *   rosto.parar()                 // fecha de vez (sair da tela, logout)
 *   rosto.ativo                   // boolean: o rosto está no ar agora
 *   SimliAvatar.liberarSom()      // chamar DENTRO do toque do usuário (ex.: botão do microfone), antes ou depois
 *                                 // de iniciar: destrava o som do rosto no iPhone/WKWebView. Pode chamar sempre.
 *
 * O que ele faz sozinho
 *   - pede a sessão em POST {base}/{felix|leda}/simli-sessao (a chave do Simli nunca vem ao app);
 *   - renova a sessão antes do fim (padrão 60 min) numa pausa da fala, abrindo a próxima por baixo
 *     e trocando no primeiro quadro: a conversa não corta e não há limite de tempo (só os créditos);
 *   - reamostra o áudio do Gemini (24 kHz) para 16 kHz PCM16 mono, que é o que o Simli recebe;
 *   - recorta o fundo verde (#00B140) em WebGL e desenha com transparência sobre o fundo da página;
 *   - 409/402/erro: cai para foto parada + voz (enviarAudio devolve false) e avisa onQueda.
 */
const SIMLI_ESM = 'https://esm.sh/simli-client@3.2.0';
const TAXA_SIMLI = 16000;

function b64ParaBytes(s){ const bin = atob(s); const u = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function paraInt16(pcm){
  if(typeof pcm === 'string') pcm = b64ParaBytes(pcm);
  if(pcm instanceof Int16Array) return pcm;
  if(pcm instanceof Uint8Array) return new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.byteLength & ~1)));
  if(pcm instanceof ArrayBuffer) return new Int16Array(pcm.slice(0, pcm.byteLength & ~1));
  throw new Error('formato de áudio');
}
// Reamostragem linear com continuidade entre pedaços (sem estalo na emenda).
function criarReamostrador(){
  let resto = null, pos = 0, taxaAnt = 0;
  return (amostras, taxa) => {
    if(taxa === TAXA_SIMLI) return amostras;
    if(taxa !== taxaAnt){ resto = null; pos = 0; taxaAnt = taxa; }
    const passo = taxa / TAXA_SIMLI;
    const ent = resto ? new Int16Array(resto.length + amostras.length) : amostras;
    if(resto){ ent.set(resto); ent.set(amostras, resto.length); }
    const saida = [];
    let p = pos;
    while(p + 1 < ent.length){ const i = Math.floor(p), f = p - i; saida.push((ent[i] * (1 - f) + ent[i + 1] * f) | 0); p += passo; }
    const base = Math.floor(p); resto = ent.slice(base); pos = p - base;
    return Int16Array.from(saida);
  };
}

// ---------- recorte do verde em WebGL ----------
const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2((p.x+1.)/2.,(1.-p.y)/2.);gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;varying vec2 uv;uniform sampler2D t;uniform vec2 kc;
vec2 cbcr(vec3 c){return vec2(-.168736*c.r-.331264*c.g+.5*c.b,.5*c.r-.418688*c.g-.081312*c.b);}
void main(){vec4 c=texture2D(t,uv);float d=distance(cbcr(c.rgb),kc);float a=smoothstep(.11,.25,d);
vec3 r=c.rgb;float m=max(r.r,r.b);if(r.g>m){r.g=mix(m,r.g,a*a);}gl_FragColor=vec4(r,a);}`;
function criarPintor(canvas, corChroma){
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false, preserveDrawingBuffer: true });
  if(!gl) return null;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const hx = corChroma.replace('#', ''); const rgb = [0, 2, 4].map(i => parseInt(hx.slice(i, i + 2), 16) / 255);
  gl.uniform2f(gl.getUniformLocation(pr, 'kc'), -.168736*rgb[0] - .331264*rgb[1] + .5*rgb[2], .5*rgb[0] - .418688*rgb[1] - .081312*rgb[2]);
  gl.clearColor(0, 0, 0, 0);
  return (video) => {
    if(!video.videoWidth) return false;
    if(canvas.width !== video.videoWidth || canvas.height !== video.videoHeight){ canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return true;
  };
}
// Som do rosto: elementos <audio> fixos no DOM, destravados no toque do usuário e reaproveitados
// (o iPhone só deixa tocar som que foi liberado por um gesto). Dois, para a troca de sessão sem corte.
const POOL = [];
let SILENCIO = null;
function silencio(){
  if(SILENCIO) return SILENCIO;
  const n = 800, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), t = (o, x) => [...x].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, 'data'); d.setUint32(40, n * 2, true);
  return SILENCIO = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
function prepararPool(){
  while(POOL.length < 2){
    const a = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.setAttribute('playsinline', '');
    a.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;'; document.body.appendChild(a);
    POOL.push({ a, uso: false });
  }
}
export function liberarSom(){
  try{
    prepararPool();
    POOL.forEach(p => { if(!p.uso){ p.a.srcObject = null; p.a.src = silencio(); } p.a.muted = false; p.a.play().catch(() => {}); });
  }catch(e){}
}
function pegarAudio(){ prepararPool(); const p = POOL.find(x => !x.uso) || POOL[0]; p.uso = true; p.a.removeAttribute('src'); return p; }
function soltarAudio(p){ if(!p) return; try{ p.a.srcObject = null; }catch(e){} p.uso = false; }

function videoEscondido(){
  const v = document.createElement('video'); v.autoplay = true; v.playsInline = true; v.muted = true;
  v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;';
  document.body.appendChild(v); return v;
}

export async function iniciar(op){
  const ia = op.ia === 'leda' ? 'leda' : 'felix';
  const url = String(op.base || '').replace(/\/$/, '') + '/' + ia + '/simli-sessao';
  const canvas = op.canvas, foto = op.foto || null;
  const avisar = (nome, ...a) => { try{ op[nome] && op[nome](...a); }catch(e){} };
  const reamostrar = criarReamostrador();
  let Simli = null, pintor = null, atual = null, proximo = null, parado = false, falando = false;
  let fila = new Int16Array(0), timerRenova = 0, abrindo = null, ativo = false, esperarAte = 0;

  const mostrar = (noAr) => {
    ativo = noAr; canvas.style.visibility = noAr ? 'visible' : 'hidden';
    if(foto) foto.style.visibility = noAr ? 'hidden' : 'visible';
  };
  mostrar(false);

  async function pedirSessao(){
    let r, j = {};
    try{ r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessao: op.sessao }) }); j = await r.json().catch(() => ({})); }
    catch(e){ throw Object.assign(new Error('rede'), { motivo: 'erro' }); }
    if(r.ok && j.session_token) return j;
    const motivo = r.status === 409 ? 'rosto_pendente' : r.status === 401 ? 'sessao' : (r.status === 402 || /cr[eé]dito|minutes|credit/i.test(j.erro || '')) ? 'sem_creditos' : 'erro';
    throw Object.assign(new Error(motivo), { motivo });
  }

  // Abre um cliente Simli num <video> escondido e resolve no primeiro quadro.
  async function abrirCliente(){
    if(!Simli) Simli = await import(SIMLI_ESM);
    const s = await pedirSessao();
    if(!pintor){ pintor = criarPintor(canvas, s.fundo_chroma || '#00B140'); if(!pintor) throw Object.assign(new Error('webgl'), { motivo: 'erro' }); }
    const video = videoEscondido(), som = pegarAudio(), audio = som.a;
    const cli = new Simli.SimliClient(s.session_token, video, audio, null, Simli.LogLevel.ERROR);
    const c = { cli, video, audio, som, s, aberto: Date.now(), fechou: false };
    cli.on('speaking', () => { if(c === atual){ falando = true; avisar('onFala', true); } });
    cli.on('silent', () => { if(c === atual){ falando = false; avisar('onFala', false); } });
    cli.on('stop', () => { c.fechou = true; if(c === atual && !parado) cair('ocioso'); });
    cli.on('error', () => { c.fechou = true; if(c === atual && !parado) cair('erro'); });
    await cli.start();
    audio.play().catch(() => {});   // se o som não foi liberado por toque, liberarSom() no próximo toque resolve
    await new Promise((ok, falha) => {
      const t = setTimeout(() => falha(Object.assign(new Error('sem quadro'), { motivo: 'erro' })), 20000);
      // não depende do evento 'playing' (pode já ter disparado durante o start)
      const pronto = () => { if(video.videoWidth && video.readyState >= 2){ clearTimeout(t); ok(); } else setTimeout(pronto, 50); };
      video.play().catch(() => {}); pronto();
    });
    return c;
  }
  function fechar(c){ if(!c) return; try{ c.cli.stop(); }catch(e){} c.video.remove(); soltarAudio(c.som); }

  // Desenho contínuo do cliente atual.
  function quadro(){
    if(parado) return;
    if(atual && ativo) pintor(atual.video);
    const v = atual && atual.video;
    if(v && v.requestVideoFrameCallback) v.requestVideoFrameCallback(quadro); else requestAnimationFrame(quadro);
  }

  function agendarRenovacao(c){
    clearTimeout(timerRenova);
    const dur = (c.s.duracao_seg || 3600) - (c.s.renovar_antes_seg || 90);
    timerRenova = setTimeout(renovar, Math.max(30, dur) * 1000);
  }
  async function renovar(){
    if(parado || proximo || !atual) return;
    // espera uma pausa da fala (até 60 s; depois troca assim mesmo)
    for(let i = 0; falando && i < 120; i++) await new Promise(r => setTimeout(r, 500));
    try{
      proximo = await abrirCliente();
      const velho = atual; atual = proximo; proximo = null;
      ativo = true; falando = false; quadro(); fechar(velho); agendarRenovacao(atual);
    }catch(e){ proximo = null; timerRenova = setTimeout(renovar, 15000); }   // tenta de novo; o atual segue até o fim
  }

  function cair(motivo){
    clearTimeout(timerRenova); const c = atual; atual = null; fechar(c); mostrar(false); avisar('onQueda', motivo);
  }

  async function ligar(){
    if(abrindo) return abrindo;
    abrindo = (async () => {
      try{
        const c = await abrirCliente();
        if(parado){ fechar(c); return; }
        atual = c; mostrar(true); quadro(); agendarRenovacao(c); avisar('onPronto');
        if(fila.length){ c.cli.sendAudioData(new Uint8Array(fila.buffer)); fila = new Int16Array(0); }
      }catch(e){ try{ console.warn('[simli]', e && e.message); }catch(_){} mostrar(false); esperarAte = Date.now() + (e.motivo === 'erro' ? 15000 : 60000); avisar('onQueda', e.motivo || 'erro'); }
      finally{ abrindo = null; }
    })();
    return abrindo;
  }

  await ligar();

  const controle = {
    get ativo(){ return ativo; },
    enviarAudio(pcm, taxa = 24000){
      if(parado) return false;
      const a16 = reamostrar(paraInt16(pcm), taxa);
      if(atual && ativo){ atual.cli.sendAudioData(new Uint8Array(a16.buffer, a16.byteOffset, a16.byteLength)); return true; }
      if(!abrindo && Date.now() >= esperarAte){ fila = new Int16Array(0); ligar(); }   // religa para as próximas falas; esta sai só na voz
      return false;
    },
    interromper(){ fila = new Int16Array(0); try{ atual && atual.cli.ClearBuffer(); }catch(e){} },
    parar(){ parado = true; clearTimeout(timerRenova); fechar(atual); fechar(proximo); atual = proximo = null; mostrar(false); }
  };
  return controle;
}

const SimliAvatar = { iniciar, liberarSom, _teste: { criarPintor, criarReamostrador, paraInt16 } };
if(typeof window !== 'undefined') window.SimliAvatar = SimliAvatar;
export default SimliAvatar;
