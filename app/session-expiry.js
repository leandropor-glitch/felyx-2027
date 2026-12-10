// Only the app session endpoint can confirm expiry. A provider or house can deny its own request.
function felyxSessionGuard(currentToken, onExpired, sessionURL = 'https://ia.uservinci.com/api/felyx-pre-vps/felix/app') {
  const pending = new Map();
  return async function check(token) {
    if (!token || currentToken() !== token) return false;
    if (pending.has(token)) return pending.get(token);
    const result = (async () => {
      try {
        const response = await fetch(sessionURL, {
          method: 'POST', cache: 'no-store', redirect: 'error',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({acao: 'sessao', token})
        });
        if (!response.ok && response.status !== 401) return false;
        const data = await response.json();
        if (currentToken() !== token || data.ok !== false || data.erro !== 'sessao') return false;
        onExpired();
        return true;
      } catch { return false; }
    })();
    pending.set(token, result);
    try { return await result; } finally { pending.delete(token); }
  };
}
