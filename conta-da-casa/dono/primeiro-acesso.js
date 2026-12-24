/* Primeiro acesso do dono: três passos, cada um com o seu botão. O passo feito fica marcado. */
(function () {
  var K = CC.contas, U = CC.ui, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, titulo: 'Primeiro acesso', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, b = CC.base();
  var imoveis = K.imoveisDoDono(eu.id), ids = imoveis.map(function (i) { return i.id; });
  function meu(o) { return ids.indexOf(o.imovel) >= 0; }
  var temporada = imoveis.filter(function (i) { return i.tipo === 'temporada'; });
  var temConta = b.reservas.some(meu) || b.despesas.some(meu) || b.parcelas.some(function (p) { return meu(p) && p.recebidaEm; });
  var vinculo = b.vinculos.filter(function (v) { return v.dono === eu.id && v.situacao !== 'encerrado'; })[0] || null;
  var fechamentos = K.fechamentosDoDono(eu.id).filter(function (f) { return f.estado !== 'aberto'; });
  var conferiu = fechamentos.some(function (f) { return f.estado === 'conferido' || f.estado === 'repassado'; });

  var feito1 = imoveis.length > 0, feito2 = feito1 && (temConta || !!vinculo), feito3 = feito2 && (conferiu || (temConta && !vinculo));
  var proximo = !feito1 ? 1 : !feito2 ? 2 : 3;
  function botao(rotulo, caminho, passo, principal) {
    return '<a class="botao' + (principal && passo === proximo ? ' botao--principal' : '') + '" href="' + CC.url(caminho) + '">' + esc(rotulo) + '</a>';
  }
  function nomes() { return imoveis.map(function (i) { return i.apelido; }).join(', ').replace(/, ([^,]*)$/, ' e $1'); }
  function passo(n, feito, titulo, texto, acoes) {
    return '<li' + (feito ? ' class="feito"' : '') + '><b>' + esc(titulo) + (feito ? ' <span class="so-leitor">(feito)</span>' : '') + '</b><p>' + texto + '</p>' +
      (acoes && n <= proximo ? '<div class="acoes" style="margin-top:12px">' + acoes + '</div>' : '') + '</li>';
  }

  /* Passo 1: imóvel */
  var p1 = passo(1, feito1, 'Cadastre o imóvel',
    feito1 ? 'Você já tem ' + esc(nomes()) + '.' : 'Apelido e tipo: temporada ou contrato anual. No contrato anual você informa o aluguel e o dia do vencimento.',
    botao(feito1 ? 'Cadastrar outro imóvel' : 'Cadastrar o primeiro imóvel', 'dono/imovel-novo.html', 1, true));

  /* Passo 2: começar as contas, sozinho ou com quem cuida */
  var texto2, acoes2;
  if (!feito1) { texto2 = 'Lance a primeira reserva você mesmo, ou convide quem cuida do imóvel para lançar por você.'; acoes2 = ''; }
  else if (!temporada.length) {
    texto2 = 'No contrato anual o aluguel do mês já aparece como parcela. Marque quando receber e lance as despesas.';
    acoes2 = botao('Abrir o ' + imoveis[0].apelido, 'dono/imovel.html?id=' + imoveis[0].id, 2, true) + botao('Lançar despesa', 'dono/despesa-nova.html?imovel=' + imoveis[0].id, 2);
  } else {
    texto2 = vinculo ? (vinculo.situacao === 'convidado' ? 'Convite enviado. Quando for aceito, quem cuida lança as reservas e fecha o mês com você.' : 'Quem cuida lança as reservas e fecha o mês com você. Você também pode lançar.')
      : 'Lance a primeira reserva você mesmo, ou convide quem cuida do imóvel para lançar por você.';
    acoes2 = botao('Lançar reserva', 'dono/reserva-nova.html' + (temporada.length === 1 ? '?imovel=' + temporada[0].id : ''), 2, true) +
      (vinculo ? botao(vinculo.situacao === 'convidado' ? 'Ver o convite' : 'Ver o combinado', 'dono/gerenciadores.html?id=' + vinculo.id, 2)
        : botao('Convidar quem cuida', 'dono/gerenciadores.html' + (temporada.length === 1 ? '?id=' + temporada[0].id : ''), 2));
  }
  var p2 = passo(2, feito2, 'Comece as contas', texto2, acoes2);

  /* Passo 3: ver o resultado */
  var pendente = fechamentos.filter(function (f) { return f.estado === 'enviado'; })[0];
  var texto3 = vinculo ? 'A carteira mostra quanto sobrou em cada imóvel. O fechamento do mês chega pronto, com cada número aberto, e você confere.'
    : 'A carteira mostra quanto entrou, quanto saiu e quanto sobrou em cada imóvel.';
  var acoes3 = feito2 ? botao('Ver a carteira', 'dono/carteira.html', 3, !pendente) +
    (pendente ? botao('Conferir fechamento de ' + CC.mesNome(pendente.mes), 'dono/fechamento.html?id=' + pendente.id, 3, true)
      : fechamentos.length ? botao('Ver fechamentos', 'dono/fechamentos.html', 3) : '') : '';
  var p3 = passo(3, feito3, vinculo ? 'Acompanhe a carteira e confira o fechamento' : 'Acompanhe a carteira', texto3, acoes3);

  CC.titulo(feito3 ? 'Tudo pronto, ' + eu.primeiro : 'Olá, ' + eu.primeiro,
    feito3 ? 'Os três passos estão feitos. Daqui em diante é só acompanhar.' : proximo === 1 ? 'Em três passos você vê quanto sobrou em cada imóvel.' : 'Falta pouco. Siga do passo ' + proximo + '.');

  /* Exemplo de mês fechado, calculado pelas contas comuns com os dados de exemplo. */
  var exemplo = CC.comSituacao('andamento', function () {
    var c = K.carteira('helena', '2026-12');
    return U.heroi({ menor: true, rotulo: 'Sobrou em ' + CC.mesNome(c.mes), valor: c.total.sobrou }) +
      '<div style="margin-top:12px">' + U.extrato([
        { rotulo: 'Recebido', valor: c.total.recebido },
        { rotulo: 'Taxas das plataformas', valor: c.total.taxas, sinal: '-' },
        { rotulo: 'Comissão de quem cuida', valor: c.total.comissao, sinal: '-' },
        { rotulo: 'Limpeza', valor: c.total.limpeza, sinal: '-' },
        { rotulo: 'Despesas', valor: c.total.despesas, sinal: '-' },
        { rotulo: 'Sobrou', valor: c.total.sobrou, tipo: 'total' }], { compacto: true }) + '</div>';
  });

  CC.conteudo('<div class="colunas"><div>' +
    '<ol class="passos passos--feito">' + p1 + p2 + p3 + '</ol>' +
    '</div><aside class="pilha">' +
    '<div class="bloco"><p class="legenda" style="margin-bottom:8px">Exemplo de um mês com três imóveis</p>' + exemplo +
    '<p class="legenda" style="margin-top:12px">É assim que a sua carteira fica: do que entrou até o que sobrou, sem planilha.</p></div>' +
    '<p class="legenda">Se você administra por conta própria, não há comissão e a limpeza fica com você.</p>' +
    '</aside></div>');
})();
