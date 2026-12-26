/* Contrato casa4d-v1 para o serviço felyx-cenas (VINCI-CASA4D-2212).
   NÃO INSTALADO. O fonte do serviço no ar não está neste repositório: este arquivo é o tratador pronto para encaixar
   e é o mesmo usado nos testes de dois telefones.
   dono e permissão vêm SEMPRE da sessão validada no servidor, nunca do corpo do pedido. */
import {createHash} from 'node:crypto';
import {validar,FORMATO} from '../app-assets/casa4d/modelo.mjs';
const LIMITE=400_000,LIMITE_IMG=2_800_000,MIMES=['image/jpeg','image/png','image/webp'];
/* autorizar(token,estrutura,produto) → {dono}|null · armazem={ler(k),trocar(k,revAntiga,valor)→bool,lerImg(k),gravarImg(k,v)} */
export function criarTratador({autorizar,armazem}){
  return async function tratar(c){
    const r=o=>({tipo:FORMATO,estrutura:c?.estrutura,...o});
    if(c?.tipo!==FORMATO||typeof c.estrutura!=='string'||!c.estrutura||!['felyx','leda'].includes(c.produto))return {ok:false,erro:'pedido_invalido'};
    const quem=await autorizar(c.token,c.estrutura,c.produto);
    if(!quem?.dono)return r({ok:false,erro:'sem_permissao'});
    const k=JSON.stringify([c.produto,quem.dono,c.estrutura]);
    if(c.acao==='ler'){const a=await armazem.ler(k);return r({ok:true,rev:a?.rev??null,casa:a?.casa??null})}
    if(c.acao==='imagem-ler'){const i=await armazem.lerImg(k+'|'+c.sha);return i?r({ok:true,...i}):r({ok:false,erro:'sem_imagem'})}
    if(c.acao==='imagem-salvar'){
      if(!MIMES.includes(c.mime)||typeof c.dados!=='string'||c.dados.length>LIMITE_IMG)return r({ok:false,erro:'imagem_invalida'});
      if(createHash('sha256').update(Buffer.from(c.dados,'base64')).digest('hex')!==c.sha)return r({ok:false,erro:'imagem_invalida'});
      await armazem.gravarImg(k+'|'+c.sha,{mime:c.mime,dados:c.dados});return r({ok:true});
    }
    if(c.acao!=='salvar')return r({ok:false,erro:'pedido_invalido'});
    if(typeof c.edicao!=='string'||JSON.stringify(c.casa??null).length>LIMITE||validar(c.casa).length)return r({ok:false,erro:'casa_invalida'});
    const a=await armazem.ler(k);
    if(a?.edicao===c.edicao)return r({ok:true,rev:a.rev});
    if((a?.rev??null)!==(c.base??null))return r({ok:false,erro:'versao_alterada',rev:a?.rev??null,casa:a?.casa??null});
    const rev=(a?.rev??0)+1;
    if(!await armazem.trocar(k,a?.rev??null,{rev,edicao:c.edicao,casa:c.casa,anterior:a?.casa??null,em:Date.now()})){
      const n=await armazem.ler(k);return r({ok:false,erro:'versao_alterada',rev:n.rev,casa:n.casa});
    }
    return r({ok:true,rev});
  };
}
export function armazemMemoria(){
  const m=new Map(),i=new Map();
  return {ler:async k=>structuredClone(m.get(k)||null),trocar:async(k,rev,v)=>{if((m.get(k)?.rev??null)!==rev)return false;m.set(k,structuredClone(v));return true},
    lerImg:async k=>i.get(k)||null,gravarImg:async(k,v)=>{i.set(k,v)}};
}
