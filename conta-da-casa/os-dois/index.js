/* Quem é os dois: Lívia escolhe por qual lado entrar, com o resumo de cada um. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, G = CC.ger, esc = CC.esc;
  var atual = E.pessoa();
  if (!atual || atual.papel !== 'ambos') E.definirPessoa('livia');
  var eu = E.pessoa(), mes = CC.mesAtual();
  CC.pagina({ visao: 'publica', largura: 'media', titulo: 'Olá, ' + eu.primeiro, sub: 'Você é dona e também gerenciadora. Escolha por onde entrar. Dá para trocar a qualquer hora.',
    voltar: { href: 'visoes.html', rotulo: 'Início' } });

  document.body.classList.add('usa-largura');

  function fato(rotulo, html) { return '<li><span>' + rotulo + '</span><span>' + html + '</span></li>'; }
  function nomes(lista) { return lista.map(function (i) { return i.apelido; }).join(', '); }

  /* Como dona: os imóveis que são dela. */
  var proprios = K.imoveisDoDono(eu.id), cart = K.carteira(eu.id, mes), dona;
  if (!proprios.length) dona = { numero: '<p class="apoio">Você ainda não cadastrou nenhum imóvel seu.</p>', fatos: fato('Próximo passo', 'Cadastrar o primeiro imóvel'), botao: 'Começar como dona' };
  else {
    var antes = cart.anterior, prox = CC.base().reservas.filter(function (r) { return proprios.some(function (i) { return i.id === r.imovel; }) && !r.cancelada && r.entrada >= CC.HOJE; })
      .sort(function (a, b) { return a.entrada < b.entrada ? -1 : 1; })[0];
    /* Mês atual ainda zerado: o destaque é o último mês com conta fechada, e o atual fica de apoio. */
    var donaAntes = antes && !cart.total.sobrou && antes.resumo.sobrou;
    var previstoDona = cart.previsto.liquido ? CC.dinheiro(cart.previsto.liquido) + ' previstos em ' + CC.mesNome(mes) + '.' : 'Nada recebido ainda em ' + CC.mesNome(mes) + '.';
    dona = { numero: donaAntes ? U.heroi({ menor: true, rotulo: 'Sobrou em ' + CC.mesNome(antes.mes), valor: antes.resumo.sobrou, nota: previstoDona })
      : U.heroi({ menor: true, rotulo: 'Sobrou em ' + CC.mesNome(mes) + ' até hoje', valor: cart.total.sobrou,
        nota: cart.previsto.liquido ? 'e ' + CC.dinheiro(cart.previsto.liquido) + ' previstos' : 'Nada previsto para este mês.' }),
      fatos: fato(proprios.length === 1 ? 'Seu imóvel' : 'Seus imóveis', esc(nomes(proprios))) +
        (donaAntes ? fato(CC.mesTitulo(mes) + ' até hoje', CC.valor(cart.total.sobrou)) : antes ? fato('Sobrou em ' + CC.mesNome(antes.mes), CC.valor(antes.resumo.sobrou)) : '') +
        (prox ? fato('Próxima reserva', esc(prox.hospede) + ', ' + CC.periodo(prox.entrada, prox.saida)) : fato('Próxima reserva', 'Nenhuma marcada')),
      botao: 'Entrar como dona' };
  }

  /* Como gerenciadora: os imóveis de outros donos que ela cuida. */
  var cuidados = G.meus(eu), ger;
  if (!cuidados.length) ger = { numero: '<p class="apoio">Você ainda não cuida de imóvel de outro dono.</p>', fatos: fato('Próximo passo', 'Aceitar o convite do dono'), botao: 'Começar como gerenciadora' };
  else {
    var g = K.ganhos(eu.id, mes), fs = K.fechamentosDoGerenciador(eu.id), pend = fs.filter(function (f) { return f.estado !== 'aberto' && f.estado !== 'repassado'; })[0];
    var ultimo = fs.filter(function (f) { return f.estado !== 'aberto'; })[0], receber = K.aReceber(cuidados);
    var donos = K.donosDoGerenciador(eu.id).map(function (d) { return CC.pessoa(d).primeiro; }).join(', ');
    var gAntes = ultimo && !g.total ? K.ganhos(eu.id, ultimo.mes) : null;
    if (gAntes && !gAntes.total) gAntes = null;
    ger = { numero: gAntes ? U.heroi({ menor: true, rotulo: 'Ficou com você em ' + CC.mesNome(ultimo.mes), valor: gAntes.total,
        nota: g.previstoTotal ? CC.dinheiro(g.previstoTotal) + ' previstos em ' + CC.mesNome(mes) + '.' : 'Nada recebido ainda em ' + CC.mesNome(mes) + '.' })
      : U.heroi({ menor: true, rotulo: 'Fica com você em ' + CC.mesNome(mes) + ' até hoje', valor: g.total,
        nota: g.previstoTotal ? 'e ' + CC.dinheiro(g.previstoTotal) + ' previstos' : 'Comissão e limpeza já recebidas.' }),
      fatos: fato('Você cuida de', esc(nomes(cuidados)) + ', de ' + esc(donos)) +
        (gAntes ? fato(CC.mesTitulo(mes) + ' até hoje', CC.valor(g.total)) : '') +
        (ultimo ? fato('Fechamento de ' + CC.mesNome(ultimo.mes), CC.valor(ultimo.total.repasse)) + fato('Situação', U.situacao(G.situacaoFechamento(ultimo).tipo, G.situacaoFechamento(ultimo).texto)) : '') +
        (pend && pend.estado !== 'a_enviar' ? fato('Repasse para ' + esc(pend.dono.primeiro), 'até ' + CC.data(pend.prazoRepasse)) : '') +
        fato('Para receber de hóspede', receber.length ? CC.plural(receber.length, 'reserva', 'reservas') : 'Nada pendente'),
      botao: 'Entrar como gerenciadora' };
  }

  function cartao(visao, titulo, de, x) {
    return '<section class="visao"><div><h2>' + titulo + '</h2><p class="visao__de">' + de + '</p></div>' + x.numero + '<ul class="visao__fatos">' + x.fatos + '</ul>' +
      '<button type="button" class="botao botao--principal botao--bloco" data-entrar="' + visao + '">' + x.botao + '</button></section>';
  }
  CC.conteudo('<div class="visoes">' +
    cartao('dono', 'Como dona', 'O que é seu: quanto entrou, quanto saiu e quanto sobrou.', dona) +
    cartao('gerenciador', 'Como gerenciadora', 'O que você cuida para outros donos: agenda, contas e fechamentos.', ger) + '</div>' +
    '<p class="legenda visoes__nota">Dentro do app, o botão Dona e Gerenciadora no alto troca de lado sem sair. As contas de um lado nunca se misturam com as do outro.</p>');

  Array.prototype.forEach.call(document.querySelectorAll('[data-entrar]'), function (b) {
    b.addEventListener('click', function () {
      var visao = b.getAttribute('data-entrar');
      E.definirPessoa(eu.id, visao);
      CC.irCom(CC.inicioDe(visao, eu.id));
    });
  });
})();
