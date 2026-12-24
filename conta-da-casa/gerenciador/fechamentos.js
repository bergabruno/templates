/* Fechamentos do gerenciador: cada mês, com a situação por dono. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: 'fechamentos', titulo: 'Fechamentos', sub: 'Um por dono, a cada mês.' });
  var eu = ctx.pessoa, meus = G.meus(eu);
  var todos = K.fechamentosDoGerenciador(eu.id);
  if (!meus.length && !todos.length) { CC.conteudo(G.semImoveis('fechar o mês')); return; }

  var donos = K.donosDoGerenciador(eu.id).map(CC.pessoa).filter(Boolean);
  if (!todos.length) {
    CC.conteudo('<div class="colunas"><div>' + U.vazio({ titulo: 'Nenhum mês para fechar ainda', texto: 'O fechamento junta as reservas recebidas e as despesas do mês. Lance a primeira reserva e marque quando receber.',
      acao: { rotulo: 'Lançar reserva', href: CC.url('gerenciador/reserva-nova.html') } }) +
      '</div><aside class="bloco"><h2>Como funciona</h2><ol class="passos"><li><b>O mês termina</b><p>Você confere os itens de cada imóvel.</p></li>' +
      '<li><b>Você envia</b><p>O dono recebe o link pelo WhatsApp e confere sem instalar nada.</p></li>' +
      '<li><b>Você repassa</b><p>Até o dia combinado. O dono marca quando receber.</p></li></ol></aside></div>');
    return;
  }

  var pendentes = todos.filter(function (f) { return f.estado !== 'aberto' && f.estado !== 'repassado'; });
  var falta = pendentes.reduce(function (t, f) { return t + f.total.repasse; }, 0);
  var aEnviar = pendentes.filter(function (f) { return f.estado === 'a_enviar'; });
  var prontos = aEnviar.filter(function (f) { return G.conferidos(f) >= f.imoveis.length; });
  var nota = !pendentes.length ? 'Tudo em dia. Nenhum repasse pendente.'
    : (prontos.length ? CC.plural(prontos.length, 'fechamento pronto', 'fechamentos prontos') + ' para enviar. ' : '') +
      (aEnviar.length > prontos.length ? CC.plural(aEnviar.length - prontos.length, 'fechamento', 'fechamentos') + ' para conferir e enviar. ' : '') +
      'Prazo: ' + CC.data(pendentes[pendentes.length - 1].prazoRepasse) + '.';

  var meses = todos.map(function (f) { return f.mes; }).filter(function (m, i, l) { return l.indexOf(m) === i; });
  var lista = meses.map(function (mes) {
    var doMes = todos.filter(function (f) { return f.mes === mes; }), aberto = doMes[0].estado === 'aberto';
    var total = doMes.reduce(function (t, f) { return t + f.total.repasse; }, 0);
    return '<section><div class="topo-valor"><h2>' + CC.mesTitulo(mes, true) + '</h2><span>' + CC.valor(total) + '<small>' + (aberto ? 'repasse até hoje' : 'repasse do mês') + '</small></span></div>' +
      U.lista(doMes.map(function (f) {
        var t = G.situacaoFechamento(f);
        var prazo = f.estado === 'enviado' || f.estado === 'conferido' ? '. Repasse até ' + CC.dataCurta(f.prazoRepasse) : '';
        return U.linha({ href: G.linkFechar(f), larga: true, titulo: f.dono.nome,
          detalhe: f.imoveis.map(function (x) { return x.imovel.apelido; }).join(', ') + (f.comentarios.length ? '. ' + CC.plural(f.comentarios.length, 'comentário', 'comentários') : ''),
          lado: CC.valor(f.total.repasse) + U.situacao(t.tipo, t.texto + prazo) });
      }), 'fechada') + '</section>';
  }).join('');

  var mesAtual = CC.mesAtual(), g = K.ganhos(eu.id, mesAtual);
  var anterior = meses.filter(function (m) { return m < mesAtual; })[0], ga = anterior ? K.ganhos(eu.id, anterior) : null;
  var lado = '<div class="bloco"><h2>O que fica com você</h2><dl class="numeros">' +
    '<div><dt>' + CC.mesTitulo(mesAtual) + ' até hoje</dt><dd>' + CC.valor(g.total) + '<small>' + CC.dinheiro(g.comissao) + ' de comissão e ' + CC.dinheiro(g.limpeza) + ' de limpeza</small></dd></div>' +
    (ga ? '<div><dt>' + CC.mesTitulo(anterior) + '</dt><dd>' + CC.valor(ga.total) + '<small>' + CC.dinheiro(ga.comissao) + ' de comissão e ' + CC.dinheiro(ga.limpeza) + ' de limpeza</small></dd></div>' : '') +
    '</dl><p class="legenda" style="margin-top:12px">A comissão é só sobre as diárias. A limpeza fica com você para pagar a equipe.</p></div>' +
    '<div class="bloco"><h2>Donos</h2>' + U.lista(donos.map(function (d) {
      var im = meus.filter(function (i) { return i.dono === d.id; });
      return U.linha({ titulo: d.nome, detalhe: im.map(function (i) { return i.apelido; }).join(', '), nota: 'Repasse até o dia ' + G.vinculo(im[0]).diaRepasse });
    })) + '</div>';

  CC.conteudo('<div class="colunas"><div class="pilha-g">' +
    U.heroi({ rotulo: 'Falta repassar', valor: falta, nota: esc(nota) }) +
    (aEnviar.length ? '<p><a class="botao botao--principal" href="' + G.linkFechar(aEnviar[0]) + '">' + (prontos.indexOf(aEnviar[0]) >= 0 ? 'Enviar ' : G.conferidos(aEnviar[0]) ? 'Continuar ' : 'Fechar ') + CC.mesNome(aEnviar[0].mes) + ' para ' + esc(aEnviar[0].dono.primeiro) + '</a></p>' : '') +
    lista + '</div><aside class="pilha-g">' + lado + '</aside></div>');
})();
