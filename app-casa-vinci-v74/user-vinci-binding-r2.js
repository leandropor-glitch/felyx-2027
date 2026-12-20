(function (root) {
  'use strict';

  const missingHouse = 'A casa Vinci ainda não foi confirmada.';
  const invalidCode = 'Confira o código recebido no WhatsApp.';

  const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

  function create(getSession, getClient, onInvalidate) {
    let session;
    let generation = 0;
    let authorization;
    let challenge;

    // Trocar de titular pode preceder a troca do token no armazenamento.
    function reset() {
      session = getSession();
      generation++;
      authorization = undefined;
      challenge = undefined;
    }

    function syncSession() {
      if (session !== getSession()) reset();
    }

    function beginOperation() {
      syncSession();
      if (!session) throw new Error('Entre no aplicativo para conectar sua casa.');
      const marker = ++generation;
      const token = session;
      return {
        token,
        finish() {
          syncSession();
          if (generation !== marker || session !== token) {
            throw new Error('A sessão mudou. Tente de novo na conta atual.');
          }
        }
      };
    }

    function client() {
      const api = getClient();
      if (!api) throw new Error('A conexão da casa Vinci ainda está indisponível.');
      return api;
    }

    function accept(result) {
      if (result?.verified !== true || typeof result.usuario !== 'string' ||
          !/^[a-z0-9][a-z0-9._-]{0,63}@uservinci(?:\.com)?$/i.test(result.usuario) ||
          typeof result.houseId !== 'string' || !result.houseId.trim() ||
          typeof result.googleStructureId !== 'string' || !result.googleStructureId.trim() ||
          typeof result.googleAccountId !== 'string' ||
          !/^gh4_[0-9a-f]{64}$/.test(result.googleAccountId)) throw new Error(missingHouse);
      authorization = Object.freeze({
        usuario: result.usuario.replace(/@uservinci(?:\.com)?$/i, '@userVinci'),
        houseId: result.houseId,
        structureId: result.googleStructureId,
        accountId: result.googleAccountId
      });
      return authorization;
    }

    function suspendAccess() {
      const active = authorization;
      authorization = undefined;
      if (active) onInvalidate?.();
    }

    function current() {
      syncSession();
      return authorization;
    }

    function matchesGoogle(response) {
      const expected = current();
      return !!expected && response?.houseContractVersion === 4 &&
        response.structureId === expected.structureId && response.accountId === expected.accountId;
    }

    return {
      current,
      matchesGoogle,
      reset,
      async restore() {
        syncSession();
        // Não reutilizar a concessão em memória se a renovação falhar.
        // O login e o desafio em andamento permanecem na mesma sessão.
        suspendAccess();
        if (!session || !getClient()) return undefined;
        const operation = beginOperation();
        const result = await client().restore({session: operation.token});
        operation.finish();
        return result?.verified === true ? accept(result) : undefined;
      },
      async sendCode() {
        const operation = beginOperation();
        challenge = undefined;
        suspendAccess();
        const result = await client().sendCode({session: operation.token});
        operation.finish();
        if (result?.sent !== true || typeof result.challengeId !== 'string' ||
            !uuid.test(result.challengeId)) throw new Error('Não foi possível enviar o código agora.');
        challenge = result.challengeId;
      },
      async verifyCode(code) {
        syncSession();
        if (!challenge || !/^\d{6}$/.test(code)) throw new Error(invalidCode);
        const operation = beginOperation();
        const result = await client().verifyCode({session: operation.token, challengeId: challenge, code});
        operation.finish();
        if (result?.verified !== true) throw new Error(invalidCode);
        const value = accept(result);
        challenge = undefined;
        return value;
      }
    };
  }

  if (typeof module === 'object' && module.exports) module.exports = {create};
  else root.VinciCasaVinciBinding = {create};
})(typeof globalThis === 'object' ? globalThis : this);
