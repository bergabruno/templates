/* Carteira do dono: quanto sobrou no mês, imóveis, fechamentos e lançamentos. */
(function () {
  var K = CC.contas, U = CC.ui, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: 'carteira', titulo: 'Carteira', sub: 'Hoje é ' + CC.dataExtenso(CC.HOJE) + '.' });
  var eu = ctx.pessoa;
  var imoveis = K.imoveisDoDono(eu.id);

  /* Primeiro uso: nada cadastrado. Um próximo passo claro. */
  if (!imoveis.length) {
    CC.titulo('Carteira', 'Olá, ' + eu.primeiro + '. Vamos começar.');
    CC.conteudo('<div class="colunas"><div>' +
      U.vazio({ titulo: 'Sua carteira começa com um imóvel', texto: 'Cadastre o primeiro. Depois você lança as reservas ou convida quem cuida dele para lançar por você.',
        acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }) +
      '</div><aside class="bloco"><h2>O caminho até o primeiro fechamento</h2><ol class="passos">' +
      '<li><b>Cadastre o imóvel</b><p>Apelido e tipo: temporada ou contrato anual.</p></li>' +
      '<li><b>Convide quem cuida, se tiver</b><p>Vocês combinam comissão, limpeza e dia do repasse.</p></li>' +
      '<li><b>Lancem reservas e despesas</b><p>Cada um lança a sua parte.</p></li>' +
      '<li><b>Confira o fechamento do mês</b><p>Chega pronto, com cada número aberto.</p></li></ol>' +
      '<p style="margin-top:16px"><a class="toque" href="' + CC.url('dono/primeiro-acesso.html') + '">Ver o passo a passo</a></p></aside></div>');
    return;
  }

  var meses = K.meses(imoveis);
  if (!meses.length) meses = [CC.mesAtual()];
  var mes = CC.mesDaPagina(meses);
  var c = K.carteira(eu.id, mes);
  var nomeMes = CC.mesNome(mes);
  var aberto = c.emAndamento;

  var qMes = mes !== CC.mesAtual() ? '&mes=' + mes : ''; // o mês escolhido acompanha até o imóvel
  CC.acoes(U.seletorMes({ mes: mes, meses: meses, nota: aberto ? 'Em andamento, até ' + CC.dataCurta(CC.HOJE) : 'Mês encerrado' }));

  /* Número herói e extrato */
  var notaHeroi = c.total.vazio ? 'Nenhum recebimento nem despesa neste mês.'
    : aberto ? (c.previsto.liquido ? 'Ainda há ' + CC.valor(c.previsto.liquido) + ' previstos para ' + nomeMes + '.' : 'Tudo o que estava previsto já foi recebido.')
      : 'De ' + CC.valor(c.total.recebido) + ' recebidos em ' + CC.plural(c.total.reservas.length, 'reserva', 'reservas') + (c.total.aluguel ? ' e no aluguel.' : '.');
  /* Faixa do mês: o que já entrou e o que ainda está previsto, na mesma medida (o que os hóspedes pagam) */
  var faixa = aberto && c.total.recebido > 0 && c.previsto.bruto > 0 ? '<div><div class="faixa" aria-hidden="true"><i style="flex:' + Math.round(c.total.recebido) + '"></i>' +
    '<i class="faixa__previsto" style="flex:' + Math.round(c.previsto.bruto) + '"></i></div><p class="faixa__legenda"><span>Recebido ' + CC.dinheiro(c.total.recebido) + '</span>' +
    '<span>Previsto ' + CC.dinheiro(c.previsto.bruto) + '</span></p></div>' : '';
  var heroi = '<section class="pilha ordem-1" aria-label="Resumo do mês">' +
    U.heroi({ rotulo: aberto ? 'Sobrou até agora em ' + nomeMes : 'Sobrou em ' + nomeMes, valor: c.total.sobrou, nota: notaHeroi }) + faixa +
    (c.total.vazio ? '' : '<div class="bloco">' + U.extratoDono(c.total, { imoveis: imoveis, total: aberto ? 'Sobrou até agora' : 'Sobrou' }) + '</div>') + '</section>';

  /* Avisos que pedem ação */
  var fechamentos = K.fechamentosDoDono(eu.id);
  var avisos = fechamentos.filter(function (f) { return f.estado === 'enviado'; }).map(function (f) {
    return U.aviso({ tipo: 'ok', titulo: 'Chegou o fechamento de ' + CC.mesNome(f.mes) + ' de ' + f.gerenciador.primeiro,
      texto: 'Repasse de ' + CC.dinheiro(f.total.repasse) + ', previsto até ' + CC.data(f.prazoRepasse) + '.',
      acao: { rotulo: 'Conferir fechamento', href: CC.url('dono/fechamento.html?id=' + f.id) } });
  }).concat(K.alertas(imoveis).map(function (a) {
    return U.aviso({ titulo: a.texto, texto: 'Vale conversar sobre a troca, em vez de mais um conserto.',
      acao: { rotulo: 'Ver o ' + a.imovel.apelido, href: CC.url('dono/imovel.html?id=' + a.imovel.id) } });
  }));
  var blocoAvisos = avisos.length ? '<div class="pilha ordem-2">' + avisos.join('') + '</div>' : '';

  /* Previsto: nunca entra no recebido */
  var previsto = '';
  if (c.previsto.reservas.length) {
    previsto = '<div class="ordem-3">' + U.secao('Ainda previsto para ' + nomeMes, '<div class="bloco bloco--liso">' + U.extrato(c.previsto.reservas.map(function (r) {
      var im = CC.imovel(r.imovel);
      return { rotulo: r.hospede + ', ' + im.apelido, detalhe: CC.periodo(r.entrada, r.saida) + ', ' + r.canal + (r.entrada <= CC.HOJE ? '. Já entrou, falta receber' : ''),
        valor: K.divisao(r).dono, tipo: 'previsto', href: CC.url('dono/reserva.html?id=' + r.id) };
    }).concat([{ rotulo: 'Previsto para você', valor: c.previsto.liquido, tipo: 'previsto-total',
      detalhe: 'De ' + CC.dinheiro(c.previsto.bruto) + ' brutos. Só entra na conta quando for recebido.' }])) + '</div>') + '</div>';
  }

  /* Imóveis: lista quando a caixa é estreita, tabela quando cabe */
  function tipoTexto(i) {
    var quem = i.adm ? 'com ' + CC.pessoa(i.adm).primeiro : 'você administra';
    return (i.tipo === 'anual' ? 'Contrato anual' : 'Temporada') + ', ' + quem;
  }
  var listaImoveis = U.lista(c.porImovel.map(function (x) {
    return U.linha({ href: CC.url('dono/imovel.html?id=' + x.imovel.id + qMes), titulo: x.imovel.apelido, detalhe: tipoTexto(x.imovel),
      lado: CC.valor(x.resumo.sobrou), nota: x.previsto.liquido ? 'e ' + CC.dinheiro(x.previsto.liquido) + ' previstos' : 'sobrou' });
  }), 'fechada');
  var tabelaImoveis = U.tabela({
    colunas: [{ rotulo: 'Imóvel' }, { rotulo: 'Recebido', num: true }, { rotulo: 'Taxas, comissão e limpeza', num: true }, { rotulo: 'Despesas', num: true }, { rotulo: 'Sobrou', num: true }, { rotulo: 'Previsto', num: true }],
    linhas: c.porImovel.map(function (x) {
      var s = x.resumo, saidas = s.taxas + s.comissao + s.limpeza;
      return ['<a href="' + CC.url('dono/imovel.html?id=' + x.imovel.id + qMes) + '">' + esc(x.imovel.apelido) + '</a><span class="legenda" style="display:block">' + esc(tipoTexto(x.imovel)) + '</span>',
        CC.valor(s.recebido), saidas ? CC.valor(saidas, { sinal: '-', classe: 'valor--saida' }) : '<span class="apoio">sem</span>',
        s.despesas ? CC.valor(s.despesas, { sinal: '-', classe: 'valor--saida' }) : '<span class="apoio">sem</span>',
        '<b>' + CC.valor(s.sobrou) + '</b>', x.previsto.liquido ? CC.valor(x.previsto.liquido, { classe: 'valor--previsto' }) : '<span class="apoio">nada</span>'];
    }),
    rodape: ['Todos os imóveis', CC.valor(c.total.recebido), CC.valor(c.total.taxas + c.total.comissao + c.total.limpeza, { sinal: '-', classe: 'valor--saida' }),
      CC.valor(c.total.despesas, { sinal: '-', classe: 'valor--saida' }), CC.valor(c.total.sobrou), '<span class="previsto">' + CC.valor(c.previsto.liquido) + '</span>']
  });
  var secImoveis = '<div class="ordem-4">' + U.secao('Imóveis', '<div class="caixa"><div class="se-estreito">' + listaImoveis + '</div><div class="se-largo">' + tabelaImoveis + '</div></div>',
    { id: 'imoveis', acao: { rotulo: 'Cadastrar imóvel', href: CC.url('dono/imovel-novo.html') } }) + '</div>';

  var secLanc = '<div class="ordem-5">' + U.secao('Lançamentos de ' + nomeMes, U.lancamentosDoMes(c.lancamentos, 'dono')) + '</div>';

  /* Coluna ao lado: fechamentos, quem cuida, mês anterior, imposto */
  var passados = fechamentos.filter(function (f) { return f.estado !== 'aberto'; });
  var secFech = U.secao('Fechamentos', passados.length ? U.lista(passados.map(function (f) {
    return U.linha({ href: CC.url('dono/fechamento.html?id=' + f.id), titulo: CC.mesTitulo(f.mes) + ', de ' + f.gerenciador.primeiro,
      lado: CC.valor(f.total.repasse), situacao: K.estadoTexto(f, 'dono'), larga: true });
  }), 'fechada') : '<p class="apoio">' + (K.gerenciadoresDoDono(eu.id).length ? 'O primeiro fechamento chega quando o mês terminar.' : 'Fechamentos aparecem quando um gerenciador cuida de algum imóvel seu.') + '</p>',
    { acao: passados.length ? { rotulo: 'Ver todos', href: CC.url('dono/fechamentos.html') } : null });

  /* Convidar só aparece se houver imóvel de temporada sem ninguém cuidando; os combinados abrem pela linha de cada pessoa. */
  var vinculos = CC.base().vinculos.filter(function (v) { return v.dono === eu.id && v.situacao !== 'encerrado'; });
  var presos = [].concat.apply([], vinculos.map(function (v) { return v.imoveis || []; }));
  var livres = imoveis.some(function (i) { return i.tipo === 'temporada' && !i.adm && presos.indexOf(i.id) < 0; });
  var secQuem = U.secao('Quem cuida', vinculos.length ? U.lista(vinculos.map(function (v) {
    var g = CC.pessoa(v.gerenciador) || { nome: v.nome || 'Convite enviado' };
    return U.linha({ href: CC.url('dono/gerenciadores.html?id=' + v.id), titulo: g.nome,
      detalhe: v.comissao + '% das diárias, repasse até o dia ' + v.diaRepasse + (v.situacao === 'convidado' ? '. Aguardando aceitar' : '') });
  }), 'fechada') : '<p class="apoio">Você administra tudo por conta própria.</p>',
    { acao: livres ? { rotulo: 'Convidar gerenciador', href: CC.url('dono/gerenciadores.html?convite=novo') } : null });

  var anterior = c.anterior ? '<div class="bloco">' + U.heroi({ menor: true, rotulo: CC.mesTitulo(c.anterior.mes) + ' fechou com sobra de', valor: c.anterior.resumo.sobrou,
    nota: '<a class="toque" href="carteira.html?mes=' + c.anterior.mes + '">Ver ' + CC.mesNome(c.anterior.mes) + '</a>' }) + '</div>' : '';
  var imposto = '<p class="legenda">Imposto: a estimativa do Carnê-Leão entra depois de conferida com contador.</p>';

  CC.conteudo('<div class="ordenada">' +
    '<div class="colunas"><div>' + heroi + blocoAvisos + previsto + '</div><aside><div class="ordem-6">' + secFech + '</div><div class="ordem-7">' + secQuem + '</div>' +
      (anterior ? '<div class="ordem-8">' + anterior + '</div>' : '') + '</aside></div>' +
    secImoveis + secLanc + '<div class="ordem-9">' + imposto + '</div>' +
  '</div>');
})();
