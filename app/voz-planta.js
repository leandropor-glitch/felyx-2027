/* Casa 4D · bot 4D (VINCI-CASA4D-2212). A voz e o texto da planta passam pelo mesmo resolvedor, dentro do quadro da casa ativa.
   O modelo de voz só entrega a frase da pessoa: quem decide ambiente, aparelho, limite e ambiguidade é o resolvedor. */
(function(w){
  'use strict';
  const S=description=>({type:'STRING',description});
  const comando={
    name:'casa_4d',behavior:'BLOCKING',
    description:'Usa a planta interativa da casa. Passe em texto o pedido da pessoa, inteiro e sem interpretar: abrir suíte 2, luz da mesa de jantar a 50%, ar da sala a 23 graus, piscina azul, cinema, boa noite, apagar tudo, vista superior, planta à noite. Um ambiente e um valor por vez. Se voltar opcoes, leia as opções, espere a escolha e chame de novo com o nome completo escolhido. Só diga que o aparelho mudou se confirmado=true. Com simulacao=true, diga que foi na simulação da planta. Com ok=false, conte o que veio em erro e não repita o comando sozinho.',
    parameters:{type:'OBJECT',properties:{texto:S('Frase da pessoa, por exemplo "luz da mesa de jantar a 50%".')},required:['texto']}
  };
  const declaracao={
    name:'editar_casa_4d',behavior:'BLOCKING',
    description:'Consulta e corrige a planta da Casa 4D. Nunca aciona o equipamento. Use listar para saber ambientes, aparelhos, cenas, o que é simulado e o que ficou sem ambiente. Use mover para mudar ar, TV, luz ou outro aparelho de lugar no desenho. Para “aqui”, “nessa parede” ou posição imprecisa, peça mover com parede aqui e oriente a tocar no mapa. Só confirme mudança se salvo=true. Se houver várias opções, pergunte qual. Não use memória para fazer edições.',
    parameters:{type:'OBJECT',properties:{
      operacao:{type:'STRING',enum:['listar','mover','restaurar','editar','criar_comodo','renomear_comodo','posicionar_comodo','desfazer','cancelar']},
      equipamento:S('Nome, tipo ou ID do aparelho, por exemplo Ar da sala.'),
      comodo:S('Cômodo do equipamento ou cômodo a editar.'),
      novo_nome:S('Nome de cômodo a criar ou novo nome.'),
      parede:S('esquerda, direita, superior, inferior, centro ou aqui. Relativa ao cômodo.'),
      x:{type:'NUMBER',description:'Percentual da largura da planta a partir da esquerda, só se dito pela pessoa.'},
      y:{type:'NUMBER',description:'Percentual da altura da planta a partir de cima, só se dito pela pessoa.'}
    },required:['operacao']}
  };
  function contexto(){
    const s=w.VinciGoogleHouseBridge?.getState?.(),login=w.VinciGoogleHouseOwner?.();
    if(!login||login==='signed-out'||!s?.verified||!s.structureId||!(s.accountId||s.email)||w.VinciGoogleHouseAllowed?.()!==true)return '';
    return JSON.stringify([document.documentElement.dataset.produto2027,login,s.accountId||s.email,s.structureId]);
  }
  let pedido=0;
  async function executar(args={}){
    const id=++pedido;let enviado=false;
    try{
      const antes=contexto();
      if(!antes)return {ok:false,erro:'Vincule a casa primeiro.'};
      const hud=document.getElementById('hud');
      if(hud?.dataset.tab!=='casa4d')hud?.querySelector('[data-tab-target="casa4d"]')?.click();
      const vigente=()=>pedido===id&&antes===contexto()&&hud?.dataset.tab==='casa4d';
      const limite=Date.now()+8200;
      do{
        if(!vigente())break;
        const quadro=document.querySelector('#aba4d iframe');
        const interno=quadro?.contentWindow?.VinciPlantaInterna;
        if(interno&&quadro.contentDocument?.documentElement.dataset.plantaVisivel==='1'){
          enviado=true;
          const resultado=await interno.executar(args,antes);
          // O comando pode ter saído antes da troca de tela. Não dizer que nada aconteceu.
          if(!vigente()||!quadro.isConnected)return args.operacao==='comando'?{ok:false,erro:'A tela mudou durante o comando. Confira o aparelho antes de repetir.'}:{ok:false,erro:'A aba ou a casa mudou. Confira a planta atual.'};
          return resultado;
        }
        await new Promise(resolve=>setTimeout(resolve,70));
      }while(Date.now()<limite);
      return {ok:false,erro:vigente()?'A planta ainda não carregou.':'A aba ou a casa mudou. Confira a planta atual.'};
    }catch{return {ok:false,erro:enviado?'Não consegui confirmar. Confira o aparelho antes de repetir.':'Não consegui abrir a planta.'};}
  }
  const comandar=a=>{const texto=String(a?.texto||'').trim();return texto?executar({operacao:'comando',texto}):Promise.resolve({ok:false,erro:'Faltou o pedido.'})};
  w.VinciVozPlanta={executar,declaracao,extras:[{declaracao:comando,executar:comandar}]};
})(window);
