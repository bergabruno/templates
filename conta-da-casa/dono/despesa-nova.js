/* Nova despesa lançada pelo dono: sai do bolso dele e não mexe no repasse. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, titulo: 'Nova despesa', sub: 'Conserto, conta ou imposto que você pagou.', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, imoveis = K.imoveisDoDono(eu.id);

  if (!imoveis.length) {
    CC.conteudo(U.vazio({ titulo: 'Cadastre um imóvel antes da despesa', texto: 'A despesa precisa de um imóvel. O cadastro pede só o apelido e o tipo.',
      acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }));
    return;
  }

  var pedido = CC.parametro('imovel');
  var inicial = imoveis.some(function (i) { return i.id === pedido; }) ? pedido : imoveis.length === 1 ? imoveis[0].id : '';
  var noImovel = inicial && pedido ? CC.imovel(inicial) : null;
  if (noImovel) CC.voltar('dono/imovel.html?id=' + noImovel.id, noImovel.apelido);
  var gerentes = K.gerenciadoresDoDono(eu.id).map(function (g) { return CC.pessoa(g).primeiro; });

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    F.campo({ nome: 'imovel', rotulo: 'Imóvel', tipo: 'select', valor: inicial, opcoes: imoveis.map(function (i) { return { valor: i.id, rotulo: i.apelido }; }) }) +
    F.campo({ nome: 'categoria', rotulo: 'Tipo de despesa', tipo: 'select', opcoes: CC.dados.categorias }) +
    F.campo({ nome: 'descricao', rotulo: 'O que foi', opcional: true, ajuda: 'Exemplo: troca do chuveiro.', atributos: 'maxlength="60" autocomplete="off"' }) +
    '<div class="campos-2">' + F.campo({ nome: 'valor', rotulo: 'Valor', tipo: 'dinheiro', placeholder: '0,00' }) +
      F.campo({ nome: 'data', rotulo: 'Data do pagamento', tipo: 'data', valor: CC.HOJE }) + '</div>' +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
    '<button class="botao botao--principal" type="submit">Salvar despesa</button></div></form>' +
    '<aside class="pilha"><div class="bloco"><h2>Como entra na conta</h2>' +
    '<p>A despesa que você lança saiu do seu bolso. Ela diminui o que sobrou no mês e não mexe no repasse.</p>' +
    (gerentes.length ? '<p style="margin-top:12px" class="apoio">O que ' + esc(gerentes.join(' ou ')) + ' pagar pelo imóvel, ' + (gerentes.length > 1 ? 'eles lançam' : 'ele mesmo lança') + '. Aí o valor é descontado do repasse.</p>' : '') +
    '</div><p class="legenda">A despesa conta no mês da data do pagamento.</p></aside></div>');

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
