/* Fechamentos que o dono recebe de quem cuida: o mais recente em destaque e todos os meses. */
(function () {
  var K = CC.contas, U = CC.ui, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: 'fechamentos', titulo: 'Fechamentos', sub: 'A conta do mês que quem cuida envia para você.',
    voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, imoveis = K.imoveisDoDono(eu.id), lista = K.fechamentosDoDono(eu.id);

  var como = '<aside class="bloco"><h2>Como funciona</h2><ol class="passos">' +
    '<li><b>Quem cuida fecha o mês</b><p>Junta reservas recebidas, comissão, limpeza e despesas.</p></li>' +
    '<li><b>Você recebe e confere</b><p>Cada número abre até a reserva ou a despesa.</p></li>' +
    '<li><b>O repasse chega</b><p>Você marca como recebido e o mês fica encerrado.</p></li></ol></aside>';

  if (!lista.length) {
    var convite = CC.base().vinculos.filter(function (v) { return v.dono === eu.id && v.situacao === 'convidado'; })[0];
    var vazio = !imoveis.length ? { titulo: 'Nenhum fechamento ainda', texto: 'Fechamento é a conta do mês feita por quem cuida do seu imóvel. Comece cadastrando o imóvel.',
        acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }
      : convite ? { titulo: 'O convite ainda não foi aceito', texto: 'Os fechamentos começam quando quem cuida aceitar o convite e o primeiro mês tiver reservas.',
        acao: { rotulo: 'Ver o convite', href: CC.url('dono/gerenciadores.html?id=' + convite.id) } }
      : K.gerenciadoresDoDono(eu.id).length ? { titulo: 'O primeiro fechamento vem com a primeira reserva', texto: 'Quando houver reserva ou despesa lançada, o mês aparece aqui.',
        acao: { rotulo: 'Ir para a carteira', href: CC.url('dono/carteira.html') } }
      : { titulo: 'Você administra por conta própria', texto: 'Sem gerenciador não há fechamento nem repasse: o que sobra de cada mês já está na carteira.',
        acao: { rotulo: 'Ver a carteira', href: CC.url('dono/carteira.html') } };
    CC.conteudo('<div class="colunas"><div>' + U.vazio(vazio) +
      (!convite && imoveis.length && !K.gerenciadoresDoDono(eu.id).length ? '<p class="apoio" style="margin-top:16px">Se alguém passar a cuidar de um imóvel seu, <a href="' + CC.url('dono/gerenciadores.html') + '">convide a pessoa</a> e os fechamentos chegam aqui.</p>' : '') +
      '</div>' + como + '</div>');
    return;
  }

  /* Em destaque: o que pede ação; senão, o mês encerrado mais recente. */
  var passados = lista.filter(function (f) { return f.estado !== 'aberto'; });
  var foco = passados.filter(function (f) { return f.estado === 'enviado'; })[0] || passados.filter(function (f) { return f.estado === 'conferido'; })[0] || passados[0];
  var destaque = '';
  if (foco) {
    var notas = {
      a_enviar: esc(foco.gerenciador.primeiro) + ' ainda não enviou. O valor é uma prévia e pode mudar.',
      enviado: 'Chegou em ' + CC.data(foco.enviadoEm) + '. Falta você conferir.',
      conferido: 'Conferido em ' + CC.data(foco.conferidoEm) + '. Repasse previsto até ' + CC.data(foco.prazoRepasse) + '.',
      repassado: 'Repasse recebido em ' + CC.data(foco.repasseEm) + '. Mês encerrado.'
    };
    var rotulos = { a_enviar: 'Prévia do repasse de ', enviado: 'Repasse de ', conferido: 'Repasse a receber de ', repassado: 'Repasse recebido de ' };
    destaque = '<section class="pilha" aria-label="Fechamento mais recente">' +
      U.heroi({ rotulo: rotulos[foco.estado] + CC.mesNome(foco.mes), valor: foco.total.repasse, nota: notas[foco.estado] }) +
      '<div class="acoes"><a class="botao' + (foco.estado === 'enviado' ? ' botao--principal' : '') + '" href="' + CC.url('dono/fechamento.html?id=' + foco.id) + '">' +
      (foco.estado === 'enviado' ? 'Conferir fechamento' : foco.estado === 'conferido' ? 'Abrir e marcar o repasse' : foco.estado === 'a_enviar' ? 'Ver a prévia' : 'Abrir fechamento') + '</a></div></section>';
  }

  var todos = U.secao('Todos os meses', U.lista(lista.map(function (f) {
    return U.linha({ href: CC.url('dono/fechamento.html?id=' + f.id), titulo: CC.mesTitulo(f.mes, true),
      detalhe: 'De ' + f.gerenciador.primeiro + ', ' + f.imoveis.map(function (x) { return x.imovel.apelido; }).join(' e '),
      lado: CC.valor(f.total.repasse), situacao: K.estadoTexto(f, 'dono'), larga: true });
  }), 'fechada'));

  CC.conteudo('<div class="colunas"><div class="pilha-g">' + destaque + todos + '</div>' + como + '</div>');
})();
