/* Carteira do dono: quanto sobrou no mês, o que pede ação, os imóveis, a conta e o mês a mês. */
(function () {
  var K = CC.contas, U = CC.ui;
  var ctx = CC.pagina({ visao: 'dono', ativo: 'carteira', titulo: 'Carteira' });
  var eu = ctx.pessoa;
  var imoveis = K.imoveisDoDono(eu.id);

  /* Primeiro uso: nada cadastrado. Um próximo passo claro. */
  if (!imoveis.length) {
    CC.conteudo(U.vazio({ titulo: 'Sua carteira começa com um imóvel', acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }));
    return;
  }

  var meses = K.meses(imoveis);
  if (!meses.length) meses = [CC.mesAtual()];
  var mes = CC.mesDaPagina(meses);
  var c = K.carteira(eu.id, mes);
  var nomeMes = CC.mesNome(mes);
  var aberto = c.emAndamento;

  var qMes = mes !== CC.mesAtual() ? '&mes=' + mes : ''; // o mês escolhido acompanha até o imóvel
  CC.acoes(U.seletorMes({ mes: mes, meses: meses }));

  /* Número herói: o que sobrou. O previsto vem ao lado, nunca somado. */
  var notaHeroi = aberto && c.previsto.liquido ? 'Mais ' + CC.valor(c.previsto.liquido) + ' previstos.' : c.total.vazio ? 'Nada lançado neste mês.' : '';
  var heroi = '<section class="ordem-1" aria-label="Resumo do mês">' +
    U.heroi({ rotulo: aberto ? 'Sobrou até agora em ' + nomeMes : 'Sobrou em ' + nomeMes, valor: c.total.sobrou, nota: notaHeroi }) + '</section>';

  /* Avisos que pedem ação */
  var avisos = K.fechamentosDoDono(eu.id).filter(function (f) { return f.estado === 'enviado'; }).map(function (f) {
    return U.aviso({ tipo: 'ok', titulo: 'Chegou o fechamento de ' + CC.mesNome(f.mes) + ' de ' + f.gerenciador.primeiro,
      texto: 'Repasse de ' + CC.dinheiro(f.total.repasse) + ' até ' + CC.data(f.prazoRepasse) + '.',
      acao: { rotulo: 'Conferir fechamento', href: CC.url('dono/fechamento.html?id=' + f.id) } });
  }).concat(K.alertas(imoveis).map(function (a) {
    return U.aviso({ titulo: a.texto, acao: { rotulo: 'Ver o ' + a.imovel.apelido, href: CC.url('dono/imovel.html?id=' + a.imovel.id) } });
  }));
  var blocoAvisos = avisos.length ? '<div class="pilha ordem-2">' + avisos.join('') + '</div>' : '';

  /* Imóveis: o que sobrou em cada um */
  var secImoveis = '<div class="ordem-3">' + U.secao('Imóveis', U.fileira(c.porImovel.map(function (x) {
    return U.cartaoImovel({ href: CC.url('dono/imovel.html?id=' + x.imovel.id + qMes), id: x.imovel.id, titulo: x.imovel.apelido, valor: CC.valor(x.resumo.sobrou), nota: 'sobrou' });
  })), { id: 'imoveis', acao: { rotulo: 'Cadastrar imóvel', href: CC.url('dono/imovel-novo.html') } }) + '</div>';

  /* A conta do mês: do recebido ao que sobrou */
  var conta = c.total.vazio ? '' : '<div class="bloco ordem-4"><h2>A conta de ' + nomeMes + '</h2>' + U.extratoDono(c.total, { imoveis: imoveis, total: aberto ? 'Sobrou até agora' : 'Sobrou' }) + '</div>';

  /* Mês a mês: uma barra por mês que tem dado (os últimos seis), na mesma medida. Sobrou cheio, previsto listrado. */
  var barras = meses.length > 1 ? U.meses(meses.slice(-6).map(function (m) {
    var x = m === mes ? c : K.carteira(eu.id, m);
    return { nome: CC.mesNome(m), href: 'carteira.html?mes=' + m, atual: m === mes, sobrou: x.total.sobrou, previsto: x.previsto.liquido,
      valor: CC.valor(x.total.sobrou) + (x.previsto.liquido ? ' <small>e ' + CC.dinheiro(x.previsto.liquido) + ' previstos</small>' : '') };
  })) : '';
  var secMeses = barras ? '<div class="ordem-5">' + U.secao('Mês a mês', barras) + '</div>' : '';

  CC.conteudo('<div class="ordenada">' +
    '<div class="abre"><div class="abre__lado">' + heroi + blocoAvisos + '</div>' + secImoveis + '</div>' +
    (conta || secMeses ? '<div class="colunas"><div>' + conta + '</div><aside>' + secMeses + '</aside></div>' : '') +
  '</div>');
})();
