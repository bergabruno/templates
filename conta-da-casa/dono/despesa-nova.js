/* Nova despesa lançada pelo dono: sai do bolso dele e não mexe no repasse. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, titulo: 'Nova despesa', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, imoveis = K.imoveisDoDono(eu.id);

  if (!imoveis.length) {
    CC.conteudo(U.vazio({ titulo: 'Cadastre um imóvel antes da despesa',
      acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }));
    return;
  }

  var pedido = CC.parametro('imovel');
  var inicial = imoveis.some(function (i) { return i.id === pedido; }) ? pedido : imoveis.length === 1 ? imoveis[0].id : '';
  var noImovel = inicial && pedido ? CC.imovel(inicial) : null;
  if (noImovel) CC.voltar('dono/imovel.html?id=' + noImovel.id, noImovel.apelido);
  var comGerenciador = K.gerenciadoresDoDono(eu.id).length > 0;

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    F.campo({ nome: 'imovel', rotulo: 'Imóvel', tipo: 'select', valor: inicial, opcoes: imoveis.map(function (i) { return { valor: i.id, rotulo: i.apelido }; }) }) +
    F.campo({ nome: 'categoria', rotulo: 'Tipo de despesa', tipo: 'select', opcoes: CC.dados.categorias }) +
    F.campo({ nome: 'descricao', rotulo: 'O que foi', opcional: true, atributos: 'maxlength="60" autocomplete="off"' }) +
    '<div class="campos-2">' + F.campo({ nome: 'valor', rotulo: 'Valor', tipo: 'dinheiro', placeholder: '0,00', ajuda: comGerenciador ? 'Só o que você pagou.' : '' }) +
      F.campo({ nome: 'data', rotulo: 'Data do pagamento', tipo: 'data', valor: CC.HOJE }) + '</div>' +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
    '<button class="botao botao--principal" type="submit">Salvar despesa</button></div></form></div>');

  F.ligar(document.getElementById('f'), {
    imovel: { obrigatorio: 'Escolha o imóvel.' },
    categoria: { obrigatorio: 'Escolha o tipo de despesa.' },
    valor: { obrigatorio: 'Digite o valor da despesa.', dinheiro: true, minimo: 0.01 },
    data: { obrigatorio: 'Escolha a data do pagamento.', teste: function (dia) { return dia > CC.HOJE ? 'Use uma data até hoje, ' + CC.data(CC.HOJE) + '.' : null; } }
  }, function (v) {
    var d = E.criar('despesas', { imovel: v.imovel, categoria: v.categoria, descricao: v.descricao || v.categoria, valor: v.valor, data: v.data,
      pagaPor: 'dono', ocorrencia: null }, 'Despesa lançada');
    CC.irCom('dono/despesa.html?id=' + d.id, 'Despesa salva');
  });
})();
