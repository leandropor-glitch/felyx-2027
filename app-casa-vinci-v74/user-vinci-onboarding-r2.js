(function (root) {
  'use strict';

  let getSession = () => '';
  let original;
  let dialog;
  let revision = 0;

  const binding = root.VinciCasaVinciBinding.create(
    () => getSession(),
    () => root.VinciCasaVinciClient,
    () => root.VinciGoogleHouseBridge?.cancel()
  );
  root.VinciCasaVinci = binding;

  function element(tag, text) {
    const node = root.document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function close() {
    revision++;
    dialog?.remove();
    dialog = undefined;
  }

  function open() {
    if (!getSession() || dialog) return;
    dialog = element('dialog');
    dialog.id = 'felyxUserVinci';
    dialog.setAttribute('aria-labelledby', 'felyxUserVinciTitle');
    dialog.addEventListener('cancel', close);
    const style = element('style', '#felyxUserVinci{width:min(500px,calc(100% - 36px));box-sizing:border-box;color:#f6f7e7;background:#191c0d;border:1px solid #535a29;border-radius:18px;padding:22px;max-height:85dvh;overflow:auto}#felyxUserVinci::backdrop{background:#101208d9}#felyxUserVinci label{display:grid;gap:6px}#felyxUserVinci :is(button,input){min-height:44px;font:inherit;padding:8px 12px;border-radius:9px;margin:4px}#felyxUserVinci nav{display:flex;flex-wrap:wrap}#felyxUserVinci button:first-child{background:#e0ff00;color:#151800}');
    dialog.append(style, element('section'));
    root.document.body.append(dialog);
    dialog.showModal();
    show('start');
  }

  function show(step, inventory) {
    if (!dialog) return;
    const panel = dialog.querySelector('section');
    const marker = ++revision;
    const session = getSession();
    const title = element('h1', {
      start: 'Conecte sua casa Vinci', code: 'Qual código você recebeu?',
      google: 'Conectar ao Google', done: 'Casa conectada'
    }[step]);
    title.id = 'felyxUserVinciTitle';
    const felyx = document.documentElement.dataset.produto2027 !== 'leda';
    const description = element('p', {
      start: felyx ? 'O Felyx vai enviar suas boas-vindas e um código pelo WhatsApp.' : 'Vamos verificar o acesso à sua casa Vinci com um código.',
      code: 'Digite os seis dígitos do código recebido.',
      google: 'O Google vai pedir permissão para trazer os aparelhos da sua casa.',
      done: 'Confira os aparelhos e as cenas que chegaram.'
    }[step]);
    const status = element('p');
    status.setAttribute('role', 'status');
    const controls = element('nav');
    panel.replaceChildren(title, description, status, controls);
    const valid = () => !!dialog && marker === revision && getSession() === session;

    function addAction(label, action) {
      const button = element('button', label);
      button.type = 'button';
      button.onclick = async () => {
        if (!valid() || button.disabled) return;
        button.disabled = true;
        status.textContent = '';
        try { await action(); }
        catch (error) { if (valid()) status.textContent = error.message; }
        finally { if (valid()) button.disabled = false; }
      };
      controls.append(button);
      return button;
    }

    switch (step) {
      case 'start':
        addAction('Receber código', async () => {
          await binding.sendCode();
          if (valid()) show('code');
        });
        (async () => {
          try {
            if (binding.current() || await binding.restore()) {
              if (valid()) show('google');
            }
          } catch (_) {}
        })();
        break;
      case 'code': {
        const label = element('label', 'Código');
        const input = element('input');
        input.autocomplete = 'one-time-code';
        input.inputMode = 'numeric';
        input.maxLength = 6;
        label.append(input);
        panel.insertBefore(label, status);
        addAction('Confirmar código', async () => {
          await binding.verifyCode(input.value.trim());
          input.value = '';
          if (valid()) show('google');
        });
        break;
      }
      case 'google':
        panel.insertBefore(element('p', 'Usuário da casa: ' + binding.current()?.usuario), status);
        addAction('Conectar ao Google', async () => {
          const result = await root.VinciGoogleHouseConnect();
          if (!valid() || result?.cancelled) return;
          const verified = root.VinciGoogleHouseBridge?.getInventory();
          const state = root.VinciGoogleHouseBridge?.getState();
          if (!state?.verified || !binding.matchesGoogle(verified)) {
            throw new Error('O Google ainda não confirmou os aparelhos da sua casa.');
          }
          show('done', [...verified.dispositivos, ...(verified.cenas || [])]);
        });
        break;
      case 'done': {
        const list = element('ul');
        for (const item of inventory) if (item?.nome) list.append(element('li', item.nome));
        panel.insertBefore(list, status);
        addAction('Abrir minha casa', () => {
          close();
          root.document.querySelector('[data-tab-target=rooms]')?.click();
        });
        break;
      }
    }
    if (step !== 'done') addAction('Fechar', close);
  }

  Object.defineProperty(root, 'VinciOnboarding', {
    configurable: true,
    get: () => original,
    set(value) {
      if (!value || typeof value.iniciar !== 'function') { original = value; return; }
      original = {
        ...value,
        iniciar(options) { getSession = options?.sessao || getSession; value.iniciar(options); },
        abrir: open,
        abrirCasa: open,
        limpar: close,
        talvezAbrir(callback) { callback?.(); },
        depoisDoLogin(callback) { callback?.(); }
      };
    }
  });
})(window);
