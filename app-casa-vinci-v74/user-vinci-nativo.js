(function (root) {
  'use strict';

  if (root.top !== root) return;
  const bridge = root.webkit?.messageHandlers?.vinciCasaVinciHttp;
  if (typeof bridge?.postMessage !== 'function') return;

  const client = Object.freeze({
    restore() {
      return bridge.postMessage({action: 'restore'});
    },
    sendCode() {
      return bridge.postMessage({action: 'sendCode'});
    },
    verifyCode({challengeId, code}) {
      return bridge.postMessage({action: 'verifyCode', challengeId, code});
    }
  });

  Object.defineProperty(root, 'VinciCasaVinciClient', {
    configurable: false,
    writable: false,
    value: client
  });
})(window);
