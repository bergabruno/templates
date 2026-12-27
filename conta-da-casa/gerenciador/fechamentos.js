/* Fechamentos do gerenciador: cada mês, com a situação por dono. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: 'fechamentos', titulo: 'Fechamentos' });
  var eu = ctx.pessoa, meus = G.meus(eu);
  var todos = K.fechamentosDoGerenciador(eu.id);
  if (!meus.length && !todos.length) { CC.conteudo(G.semImoveis('fechar o mês')); return; }

  if (!todos.length) {
    CC.conteudo('<div class="colunas"><div>' + U.vazio({ titulo: 'Nenhum mês para fechar ainda',
      acao: { rotulo: 'Lançar reserva', href: CC.url('gerenciador/reserva-nova.html') } }) + '</div></div>');
    return;
  }

  var pendentes = todos.filter(function (f) { return f.estado !== 'aberto' && f.estado !== 'repassado'; });
  var falta = pendentes.reduce(function (t, f) { return t + f.total.repasse; }, 0);
  var aEnviar = pendentes.filter(function (f) { return f.estado === 'a_enviar'; });
  var prontos = aEnviar.filter(function (f) { return G.conferidos(f) >= f.imoveis.length; });
  var nota = pendentes.length ? '' : 'Tudo em dia.';

  var meses = todos.map(function (f) { return f.mes; }).filter(function (m, i, l) { return l.indexOf(m) === i; });
  var lista = meses.map(function (mes) {
    var doMes = todos.filter(function (f) { return f.mes === mes; });
    return '<section><div class="topo-valor"><h2>' + CC.mesTitulo(mes, true) + '</h2></div>' +
      U.lista(doMes.map(function (f) {
        var t = G.situacaoFechamento(f);
        var prazo = f.estado === 'aberto' || f.estado === 'repassado' ? '' : '. Repasse até ' + CC.dataCurta(f.prazoRepasse);
        return U.linha({ href: G.linkFechar(f), larga: true, titulo: f.dono.nome,
          detalhe: f.comentarios.length ? CC.plural(f.comentarios.length, 'comentário', 'comentários') : '',
          lado: CC.valor(f.total.repasse) + U.situacao(t.tipo, t.texto + prazo) });
      }), 'fechada') + '</section>';
  }).join('');

  var mesAtual = CC.mesAtual(), g = K.ganhos(eu.id, mesAtual);
  var anterior = meses.filter(function (m) { return m < mesAtual; })[0], ga = anterior ? K.ganhos(eu.id, anterior) : null;
  var lado = '<div class="bloco"><h2>O que fica com você</h2><dl class="numeros">' +
    '<div><dt>' + CC.mesTitulo(mesAtual) + ' até hoje</dt><dd>' + CC.valor(g.total) + '<small>' + CC.dinheiro(g.comissao) + ' de comissão e ' + CC.dinheiro(g.limpeza) + ' de limpeza</small></dd></div>' +
    (ga ? '<div><dt>' + CC.mesTitulo(anterior) + '</dt><dd>' + CC.valor(ga.total) + '<small>' + CC.dinheiro(ga.comissao) + ' de comissão e ' + CC.dinheiro(ga.limpeza) + ' de limpeza</small></dd></div>' : '') +
    '</dl></div>';

  CC.conteudo('<div class="colunas"><div class="pilha-g">' +
    U.heroi({ rotulo: 'Falta repassar', valor: falta, nota: esc(nota) }) +
    (aEnviar.length ? '<p><a class="botao botao--principal" href="' + G.linkFechar(aEnviar[0]) + '">' + (prontos.indexOf(aEnviar[0]) >= 0 ? 'Enviar ' : G.conferidos(aEnviar[0]) ? 'Continuar ' : 'Fechar ') + CC.mesNome(aEnviar[0].mes) + ' para ' + esc(aEnviar[0].dono.primeiro) + '</a></p>' : '') +
    lista + '</div><aside class="pilha-g">' + lado + '</aside></div>');
})();
