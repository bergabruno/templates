/* Quem é os dois: Lívia escolhe por qual lado entrar, com o resumo de cada um. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, G = CC.ger, esc = CC.esc;
  var atual = E.pessoa();
  if (!atual || atual.papel !== 'ambos') E.definirPessoa('livia');
  var eu = E.pessoa(), mes = CC.mesAtual();
  CC.pagina({ visao: 'publica', largura: 'media', titulo: 'Olá, ' + eu.primeiro, voltar: { href: 'visoes.html', rotulo: 'Início' } });

  document.body.classList.add('usa-largura');

  function fato(rotulo, html) { return '<li><span>' + rotulo + '</span><span>' + html + '</span></li>'; }
  function nomes(lista) { return lista.map(function (i) { return i.apelido; }).join(', '); }

  /* Como dona: os imóveis que são dela. */
  var proprios = K.imoveisDoDono(eu.id), cart = K.carteira(eu.id, mes), dona;
  if (!proprios.length) dona = { numero: '<p class="apoio">Você ainda não cadastrou nenhum imóvel seu.</p>', fatos: '', botao: 'Começar como dona' };
  else {
    var antes = cart.anterior;
    /* Mês atual ainda zerado: o destaque é o último mês com conta fechada, e o atual fica de apoio. */
    var donaAntes = antes && !cart.total.sobrou && antes.resumo.sobrou;
    var previstoDona = cart.previsto.liquido ? CC.dinheiro(cart.previsto.liquido) + ' previstos em ' + CC.mesNome(mes) + '.' : 'Nada recebido ainda em ' + CC.mesNome(mes) + '.';
    dona = { numero: donaAntes ? U.heroi({ menor: true, rotulo: 'Sobrou em ' + CC.mesNome(antes.mes), valor: antes.resumo.sobrou, nota: previstoDona })
      : U.heroi({ menor: true, rotulo: 'Sobrou em ' + CC.mesNome(mes) + ' até hoje', valor: cart.total.sobrou,
        nota: cart.previsto.liquido ? 'e ' + CC.dinheiro(cart.previsto.liquido) + ' previstos' : 'Nada previsto para este mês.' }),
      fatos: fato(proprios.length === 1 ? 'Seu imóvel' : 'Seus imóveis', esc(nomes(proprios))),
      botao: 'Entrar como dona' };
  }

  /* Como gerenciadora: os imóveis de outros donos que ela cuida. */
  var cuidados = G.meus(eu), ger;
  if (!cuidados.length) ger = { numero: '<p class="apoio">Você ainda não cuida de imóvel de outro dono.</p>', fatos: '', botao: 'Começar como gerenciadora' };
  else {
    var g = K.ganhos(eu.id, mes), fs = K.fechamentosDoGerenciador(eu.id);
    var ultimo = fs.filter(function (f) { return f.estado !== 'aberto'; })[0];
    var donos = K.donosDoGerenciador(eu.id).map(function (d) { return CC.pessoa(d).primeiro; }).join(', ');
    var gAntes = ultimo && !g.total ? K.ganhos(eu.id, ultimo.mes) : null;
    if (gAntes && !gAntes.total) gAntes = null;
    ger = { numero: gAntes ? U.heroi({ menor: true, rotulo: 'Ficou com você em ' + CC.mesNome(ultimo.mes), valor: gAntes.total,
        nota: g.previstoTotal ? CC.dinheiro(g.previstoTotal) + ' previstos em ' + CC.mesNome(mes) + '.' : 'Nada recebido ainda em ' + CC.mesNome(mes) + '.' })
      : U.heroi({ menor: true, rotulo: 'Fica com você em ' + CC.mesNome(mes) + ' até hoje', valor: g.total,
        nota: g.previstoTotal ? 'e ' + CC.dinheiro(g.previstoTotal) + ' previstos' : '' }),
      fatos: fato('Você cuida de', esc(nomes(cuidados)) + ', de ' + esc(donos)) +
        (ultimo ? fato('Fechamento de ' + CC.mesNome(ultimo.mes), CC.valor(ultimo.total.repasse)) + fato('Situação', U.situacao(G.situacaoFechamento(ultimo).tipo, G.situacaoFechamento(ultimo).texto)) : ''),
      botao: 'Entrar como gerenciadora' };
  }

  function cartao(visao, titulo, x) {
    return '<section class="visao"><h2>' + titulo + '</h2>' + x.numero + (x.fatos ? '<ul class="visao__fatos">' + x.fatos + '</ul>' : '') +
      '<button type="button" class="botao botao--principal botao--bloco" data-entrar="' + visao + '">' + x.botao + '</button></section>';
  }
  CC.conteudo('<div class="visoes">' + cartao('dono', 'Como dona', dona) + cartao('gerenciador', 'Como gerenciadora', ger) + '</div>');

  Array.prototype.forEach.call(document.querySelectorAll('[data-entrar]'), function (b) {
    b.addEventListener('click', function () {
      var visao = b.getAttribute('data-entrar');
      E.definirPessoa(eu.id, visao);
      CC.irCom(CC.inicioDe(visao, eu.id));
    });
  });
})();
