/* Restore the same customer's app session after a WebView restart or app update. */
function vinciClientSession(host, product, authURL) {
  const recordKey = product + '.sessao';
  const legacyKey = product + '_sessao';
  const signedOutKey = product + '.signed-out';
  let generation = 0;

  function get(key) {
    try { return host.localStorage.getItem(key); } catch { return null; }
  }
  function set(key, value) {
    try {
      if (value === null) host.localStorage.removeItem(key);
      else host.localStorage.setItem(key, value);
    } catch { /* iOS and Android can restore from their device store. */ }
  }
  function normalize(value) {
    if (!value || typeof value.token !== 'string' || !value.token.trim()) return null;
    const result = {token: value.token};
    if (typeof value.nome === 'string') result.nome = value.nome;
    if (typeof value.telefone === 'string') result.telefone = value.telefone.replace(/\D/g, '');
    if (typeof value.demo === 'boolean') result.demo = value.demo;
    return result;
  }
  function current() {
    if (get(signedOutKey)) return null;
    try { return normalize(JSON.parse(get(recordKey))); } catch { return null; }
  }
  function save(record) {
    const value = normalize(record);
    if (!value) return;
    generation++;
    set(recordKey, JSON.stringify(value));
    set(legacyKey, value.token);
    set(signedOutKey, null);
    return value;
  }
  function nativeNotice(message) {
    try { host.webkit?.messageHandlers?.felyx?.postMessage(message); } catch {}
    try {
      const android = host.FelyxAndroid || host.LedaAndroid || host.LeoAndroid;
      android?.evento?.(JSON.stringify(message));
    } catch {}
  }
  async function mirror(record) {
    const value = normalize(record);
    if (!value) return;
    nativeNotice({tipo:'login', ...value});
    if (host.VinciAndroidSession?.save) await host.VinciAndroidSession.save(value);
  }
  function clear(token, reason) {
    if (!token || !['explicit', 'revoked'].includes(reason)) return false;
    const stored = current()?.token || get(legacyKey);
    if (stored && stored !== token) return false;
    generation++;
    set(signedOutKey, '1');
    set(recordKey, null);
    set(legacyKey, null);
    nativeNotice({tipo:'logout', token, reason});
    try { host.VinciAndroidSession?.clear(token)?.catch(()=>{}); } catch {}
    return true;
  }
  async function recover() {
    const session = current();
    if (session || get(signedOutKey)) return session;
    const turn = generation;
    let saved = normalize({token:get(legacyKey)});
    if (!saved) {
      const apple = host.webkit?.messageHandlers?.vinciRestoreSession;
      if (apple) {
        const response = await apple.postMessage({version:1});
        if (response?.version !== 1 || typeof response.authenticated !== 'boolean') throw Error('session-unavailable');
        if (response.authenticated) {
          saved = normalize(response);
          if (!saved) throw Error('session-unavailable');
        }
      } else if (host.VinciAndroidSession?.restore) {
        saved = normalize(await host.VinciAndroidSession.restore());
      }
    }
    if (turn !== generation || get(signedOutKey) || current()) return current();
    if (!saved) return null;
    const res = await host.fetch(authURL, {
      method:'POST', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'}, body:JSON.stringify({acao:'sessao',token:saved.token})
    });
    if (!res.ok && res.status !== 401) throw Error('session-unavailable');
    const validated = await res.json();
    if (turn !== generation || get(signedOutKey) || current()) return current();
    if (validated.ok === false && validated.erro === 'sessao') {
      clear(saved.token, 'revoked');
      return null;
    }
    if (!res.ok || validated.ok !== true) throw Error('session-unavailable');
    return save({...saved, nome: validated.nome ?? saved.nome, telefone: validated.telefone ?? saved.telefone, demo:validated.demo ?? saved.demo});
  }
  function start(ready) {
    let busy = false;
    async function attempt() {
      if (busy) return;
      busy = true;
      let session;
      try { session = await recover(); }
      catch {
        if (!document.getElementById('vinciSessionRetry')) {
          const panel = document.createElement('div');
          panel.id = 'vinciSessionRetry';
          panel.setAttribute('role','status');
          panel.style.cssText = 'position:fixed;inset:0;z-index:10000;display:grid;align-content:center;justify-items:center;gap:12px;background:#101012;color:white';
          const message = document.createElement('p');
          message.textContent = 'Não foi possível recuperar sua sessão agora.';
          const retry = document.createElement('button');
          retry.type = 'button'; retry.textContent = 'Tentar novamente';
          retry.onclick = attempt; panel.append(message,retry); document.body.append(panel);
          host.addEventListener('online',attempt);
          document.addEventListener('visibilitychange',foreground);
        }
        return;
      } finally { busy = false; }
      document.getElementById('vinciSessionRetry')?.remove();
      host.removeEventListener('online',attempt);
      document.removeEventListener('visibilitychange',foreground);
      ready(session);
    }
    function foreground() { if (document.visibilityState === 'visible') void attempt(); }
    void attempt();
  }
  return {current, save, mirror, clear, start, recover};
}
if (typeof module === 'object' && module.exports) module.exports = {vinciClientSession};
