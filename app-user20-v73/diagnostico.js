'use strict';

window.VinciDiagnostico = (() => {
  const URL = 'https://ia.uservinci.com/api/felyx-diagnostico';
  const CHAVE = 'vinci.felyx.diagnostico.v1';
  const AREAS = {
    abrir_tela: 'interface',
    editar_cards: 'painel',
    configurar_controle: 'controle',
    editar_casa_4d: 'painel',
    controlar_casa: 'casa',
  };
  const ERRO_TECNICO = /indispon[ií]vel|n[aã]o (foi poss[ií]vel|consegui) confirmar|n[aã]o confirmou|sem confirma[cç][aã]o|falha tempor[aá]ria/i;
  let timer;
  let aoRegistrar;

  function conta() {
    try { return localStorage.getItem('felyx.house.owner.v2') || ''; } catch { return ''; }
  }

  function atual() {
    try {
      const ticket = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
      return ticket?.conta === conta() ? ticket : null;
    } catch {
      return null;
    }
  }

  function salvar(ticket) {
    try { sessionStorage.setItem(CHAVE, JSON.stringify(ticket)); } catch {}
  }

  async function chamar(body) {
    try {
      const token = typeof SESSAO === 'string' ? SESSAO : localStorage.getItem('felyx_sessao');
      if (!token) return { ok: false };
      const r = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, token }),
        signal: AbortSignal.timeout(6000),
      });
      return r.ok ? await r.json() : { ok: false };
    } catch {
      return { ok: false };
    }
  }

  async function atualizar() {
    const bridge = window.VinciGoogleHouseBridge;
    if (!window.VinciGoogleHouseAllowed?.() || !bridge?.refresh) return true;
    try {
      await bridge.refresh();
      const casa = bridge.getState()?.house;
      if (casa && window.VinciGoogleHouseAllowed?.()) {
        await window.VinciContaConfig?.sincronizar?.(casa, true);
      }
      return true;
    } catch {
      return false;
    }
  }

  function agendar(ticket, ms = 10000) {
    clearTimeout(timer);
    if (!ticket || Date.now() - ticket.inicio > 15 * 60 * 1000) return;
    timer = setTimeout(() => { void status(true); }, ms);
  }

  async function status(automatico = false) {
    const ticket = atual();
    if (!ticket) return { ok: false, status: 'sem_diagnostico' };
    if (ticket.status !== 'em_verificacao') return { ok: true, status: ticket.status };
    const resultado = await chamar({ acao: 'status', id: ticket.id });
    if (atual()?.id !== ticket.id) return { ok: false };
    if (resultado.ok && resultado.status !== 'em_verificacao') {
      if (resultado.status !== 'corrigido' || await atualizar()) {
        salvar({ ...ticket, status: resultado.status });
        if (automatico && resultado.status === 'corrigido') {
          document.dispatchEvent(new CustomEvent('vinci:diagnostico-atualizado'));
        }
      }
    }
    if (atual()?.status === 'em_verificacao') agendar(ticket);
    return resultado.ok ? resultado : { ok: false, status: 'em_verificacao' };
  }

  async function registrar(area, falha) {
    const ticket = atual();
    if (ticket?.status === 'em_verificacao' && Date.now() - ticket.inicio < 60000)
      return { ok: true, status: 'em_verificacao' };
    if (aoRegistrar) return aoRegistrar;
    const dono = conta();
    aoRegistrar = chamar({ acao: 'registrar', area, falha }).then(resultado => {
      if (resultado.ok && conta() === dono) {
        const novo = { conta: dono, id: resultado.id, inicio: Date.now(), status: resultado.status };
        salvar(novo);
        agendar(novo);
      }
      return { ok: resultado.ok, status: resultado.status || 'diagnostico_indisponivel' };
    }).finally(() => { aoRegistrar = null; });
    return aoRegistrar;
  }

  function areaComFalha(nome, resposta) {
    if (!Object.hasOwn(AREAS, nome) || resposta?.ok === true) return '';
    const erro = resposta?.erro || resposta?.text || resposta?.mensagem;
    return ERRO_TECNICO.test(String(erro || '')) ? AREAS[nome] : '';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const ticket = atual();
    if (ticket?.status === 'em_verificacao') agendar(ticket, 1000);
  }, { once: true });
  return { registrar, status, areaComFalha };
})();
