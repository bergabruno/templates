/* Primeiro acesso do gerenciador: os passos até o primeiro fechamento, com o que já foi feito. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, titulo: 'Primeiro acesso', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  var eu = ctx.pessoa, meus = G.meus(eu), ids = meus.map(function (i) { return i.id; });
  var b = CC.base();
  function meu(o) { return ids.indexOf(o.imovel) >= 0; }
  var fechamentos = K.fechamentosDoGerenciador(eu.id);
  var aEnviar = fechamentos.filter(function (f) { return f.estado === 'a_enviar'; })[0];

  var passos = [
    { feito: meus.length > 0, titulo: 'Aceite o convite do dono',
      acao: { rotulo: 'Abrir o convite', href: 'gerenciador/convite.html' } },
    { feito: b.reservas.some(meu), titulo: 'Lance a primeira reserva',
      acao: { rotulo: 'Lançar reserva', href: 'gerenciador/reserva-nova.html' } },
    { feito: b.despesas.some(function (d) { return meu(d) && d.pagaPor === 'gerenciador'; }) || b.ocorrencias.some(meu), titulo: 'Lance despesas e ocorrências', opcional: true,
      acao: { rotulo: 'Lançar despesa', href: 'gerenciador/despesa-nova.html' } },
    { feito: fechamentos.some(function (f) { return G.jaEnviado(f); }), titulo: 'Feche o mês e envie',
      acao: aEnviar ? { rotulo: 'Fechar ' + CC.mesNome(aEnviar.mes) + ' para ' + aEnviar.dono.primeiro, href: 'gerenciador/fechar.html?dono=' + aEnviar.dono.id + '&mes=' + aEnviar.mes }
        : { rotulo: 'Ver fechamentos', href: 'gerenciador/fechamentos.html' } }
  ];
  /* O próximo passo é o primeiro que falta, sem contar o opcional enquanto houver outro. */
  var faltam = passos.filter(function (p) { return !p.feito; });
  var proximo = !meus.length ? passos[0] : faltam.filter(function (p) { return !p.opcional; })[0] || faltam[0] || null;

  CC.titulo(proximo ? 'Olá, ' + eu.primeiro : 'Tudo pronto, ' + eu.primeiro);

  var lista = '<ol class="passos passos--feito">' + passos.map(function (p) {
    var eProximo = p === proximo, travado = !meus.length && p !== passos[0];
    return '<li' + (p.feito ? ' class="feito"' : '') + (eProximo ? ' aria-current="step"' : '') + '><b>' + p.titulo + (p.feito ? ' <span class="so-leitor">(feito)</span>' : '') + '</b>' +
      (eProximo ? '<p style="margin-top:12px"><a class="botao botao--principal" href="' + CC.url(p.acao.href) + '">' + esc(p.acao.rotulo) + '</a></p>'
        : !p.feito && !travado ? '<p>' + G.elo(p.acao.href, p.acao.rotulo) + '</p>' : '') + '</li>';
  }).join('') + '</ol>';

  var lado = meus.length ? '<aside><div class="bloco"><h2>Seus combinados</h2>' + U.lista(b.vinculos.filter(function (v) { return v.gerenciador === eu.id; }).map(function (v) {
    var d = CC.pessoa(v.dono);
    return U.linha({ href: CC.url('gerenciador/convite.html?id=' + v.id), titulo: d ? d.nome : 'Dono',
      detalhe: v.comissao + '% das diárias, repasse até o dia ' + v.diaRepasse });
  })) + '</div></aside>' : '';

  CC.conteudo('<div class="colunas"><div class="pilha-g">' + lista +
    (proximo ? '' : '<p><a class="botao botao--principal" href="' + CC.url('gerenciador/agenda.html') + '">Abrir a agenda</a></p>') +
    '</div>' + lado + '</div>');
})();
