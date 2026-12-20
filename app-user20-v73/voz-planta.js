/* Casa 4D. Um pedido de edição só chega ao quadro da casa ativa. */
(function(w){
  'use strict';
  const declaracao={
    name:'editar_casa_4d',behavior:'BLOCKING',
    description:'Abre e edita a representação visual da Casa 4D neste aparelho. Use para mudar a posição de ar-condicionado, TV, luz ou outro símbolo, ou de um cômodo na planta. Nunca aciona o equipamento. Para “aqui”, “nessa parede” ou posição imprecisa, peça mover com parede aqui e oriente a tocar no mapa. Só confirme mudança se salvo=true. Se houver várias opções, pergunte qual. Não use memória para fazer edições.',
    parameters:{type:'OBJECT',properties:{
      operacao:{type:'STRING',enum:['listar','mover','restaurar','editar','criar_comodo','renomear_comodo','posicionar_comodo','cancelar']},
      equipamento:{type:'STRING',description:'Nome, tipo ou ID do desenho, por exemplo Ar da sala.'},
      comodo:{type:'STRING',description:'Cômodo do equipamento ou cômodo a editar.'},
      novo_nome:{type:'STRING',description:'Nome de cômodo a criar ou novo nome.'},
      parede:{type:'STRING',description:'esquerda, direita, superior, inferior, centro ou aqui. Relativa ao cômodo.'},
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
    const id=++pedido;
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
          const resultado=await interno.executar(args,antes);
          if(!vigente()||!quadro.isConnected)break;
          return resultado;
        }
        await new Promise(resolve=>setTimeout(resolve,70));
      }while(Date.now()<limite);
      return {ok:false,erro:vigente()?'A planta ainda não carregou.':'A aba ou a casa mudou. Confira a planta atual.'};
    }catch{return {ok:false,erro:'Não consegui confirmar a edição da planta.'};}
  }
  w.VinciVozPlanta={executar,declaracao};
})(window);
