/* Fechamentos que o dono recebe de quem cuida: o mais recente em destaque e todos os meses. */
(function () {
  var K = CC.contas, U = CC.ui, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: 'fechamentos', titulo: 'Fechamentos',
    voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, imoveis = K.imoveisDoDono(eu.id), lista = K.fechamentosDoDono(eu.id);

  if (!lista.length) {
    var convite = CC.base().vinculos.filter(function (v) { return v.dono === eu.id && v.situacao === 'convidado'; })[0];
    var vazio = !imoveis.length ? { titulo: 'Nenhum fechamento ainda',
        acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }
      : convite ? { titulo: 'O convite ainda não foi aceito',
        acao: { rotulo: 'Ver o convite', href: CC.url('dono/gerenciadores.html?id=' + convite.id) } }
      : K.gerenciadoresDoDono(eu.id).length ? { titulo: 'O primeiro fechamento vem com a primeira reserva',
        acao: { rotulo: 'Ir para a carteira', href: CC.url('dono/carteira.html') } }
      : { titulo: 'Você administra por conta própria', texto: 'Fechamento só existe com gerenciador.',
        acao: { rotulo: 'Ver a carteira', href: CC.url('dono/carteira.html') } };
    CC.conteudo(U.vazio(vazio));
    return;
  }

  /* Em destaque: o que pede ação; senão, o mês encerrado mais recente. */
  var passados = lista.filter(function (f) { return f.estado !== 'aberto'; });
  var foco = passados.filter(function (f) { return f.estado === 'enviado'; })[0] || passados.filter(function (f) { return f.estado === 'conferido'; })[0] || passados[0];
  var destaque = '';
  if (foco) {
    var notas = {
      a_enviar: esc(foco.gerenciador.primeiro) + ' ainda não enviou.',
      enviado: 'Chegou em ' + CC.data(foco.enviadoEm) + '. Falta você conferir.',
      conferido: 'Repasse até ' + CC.data(foco.prazoRepasse) + '.',
      repassado: 'Recebido em ' + CC.data(foco.repasseEm) + '.'
    };
    var rotulos = { a_enviar: 'Prévia do repasse de ', enviado: 'Repasse de ', conferido: 'Repasse a receber de ', repassado: 'Repasse recebido de ' };
    destaque = '<section class="pilha" aria-label="Fechamento mais recente">' +
      U.heroi({ rotulo: rotulos[foco.estado] + CC.mesNome(foco.mes), valor: foco.total.repasse, nota: notas[foco.estado] }) +
      '<div class="acoes"><a class="botao' + (foco.estado === 'enviado' ? ' botao--principal' : '') + '" href="' + CC.url('dono/fechamento.html?id=' + foco.id) + '">' +
      (foco.estado === 'enviado' ? 'Conferir fechamento' : foco.estado === 'conferido' ? 'Abrir e marcar o repasse' : foco.estado === 'a_enviar' ? 'Ver a prévia' : 'Abrir fechamento') + '</a></div></section>';
  }

  var varios = lista.some(function (f) { return f.gerenciador.id !== lista[0].gerenciador.id; }); // o nome só aparece se houver mais de uma pessoa cuidando
  var todos = U.secao('Todos os meses', U.lista(lista.map(function (f) {
    return U.linha({ href: CC.url('dono/fechamento.html?id=' + f.id), titulo: CC.mesTitulo(f.mes, true),
      detalhe: varios ? 'De ' + f.gerenciador.primeiro : '',
      lado: CC.valor(f.total.repasse), situacao: K.estadoTexto(f, 'dono'), larga: true });
  }), 'fechada'));

  CC.conteudo('<div class="colunas"><div class="pilha-g">' + destaque + todos + '</div></div>');
})();
