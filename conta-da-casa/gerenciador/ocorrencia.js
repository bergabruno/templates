/* Ocorrência: o que aconteceu, o alerta de repetição e a despesa do conserto. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var id = CC.parametro('id'), o = CC.ocorrencia(id);
  if (o && G.assumir(o, 'dono/imovel.html?id=' + o.imovel)) return;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, secao: 'agenda', titulo: 'Ocorrência', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  if (!o || !G.cuida(ctx.pessoa, o.imovel)) {
    CC.conteudo(U.naoAchado({ titulo: 'Não encontramos esta ocorrência', voltar: { rotulo: 'Voltar para a agenda', href: CC.url('gerenciador/agenda.html') } }));
    return;
  }
  var im = CC.imovel(o.imovel), dono = G.dono(im), desp = o.despesa ? CC.despesa(o.despesa) : null;
  CC.titulo(o.item, im.apelido + ', de ' + dono.primeiro + '. ' + CC.data(o.data) + '.');

  var item = String(o.item).toLowerCase();
  var alerta = K.alertas([im]).filter(function (a) { return String(a.item).toLowerCase() === item; })[0];
  var mesmas = CC.base().ocorrencias.filter(function (x) { return x.imovel === o.imovel && String(x.item).toLowerCase() === item; })
    .sort(function (a, b) { return a.data < b.data ? 1 : -1; });

  var topo = alerta ? U.aviso({ titulo: alerta.texto, texto: 'Avise ' + dono.primeiro + '. Pode valer mais trocar do que consertar de novo.' }) : '';
  var conserto = desp
    ? '<div class="bloco"><h2>Despesa do conserto</h2>' + U.lista([U.linha({ href: CC.url('gerenciador/despesa.html?id=' + desp.id), titulo: desp.descricao || desp.categoria,
      detalhe: CC.data(desp.data) + '. Descontada do repasse.', lado: CC.valor(desp.valor, { sinal: '-', classe: 'valor--saida' }), recem: CC.recem('despesas', desp.id) })]) + '</div>'
    : '<div class="bloco"><h2>Despesa do conserto</h2><p class="apoio">Nenhuma despesa ligada a esta ocorrência. Se o conserto custou, lance aqui para descontar do repasse.</p>' +
      '<p class="bloco__acao"><a class="botao botao--principal" href="' + CC.url('gerenciador/despesa-nova.html?ocorrencia=' + o.id) + '">Lançar despesa deste conserto</a></p></div>';

  var outras = mesmas.length > 1 ? U.secao(o.item + ' no ' + im.apelido, U.lista(mesmas.map(function (x) {
    return U.linha({ href: x.id === o.id ? null : CC.url('gerenciador/ocorrencia.html?id=' + x.id), titulo: CC.data(x.data) + (x.id === o.id ? ' (esta)' : ''), detalhe: x.descricao, recem: x.id === o.id && CC.recem('ocorrencias', x.id) });
  }), 'fechada'), { nota: CC.plural(mesmas.length, 'ocorrência registrada', 'ocorrências registradas') + ' com este item.' }) : '';

  CC.conteudo('<div class="colunas colunas--form"><div class="pilha-g">' + topo +
    '<div class="bloco"><h2>O que aconteceu</h2><p>' + esc(o.descricao) + '</p><div style="margin-top:16px">' +
    U.fatos([['Imóvel', esc(im.apelido)], ['Dono', esc(dono.nome)], ['Item', esc(o.item)], ['Quando', CC.dataExtenso(o.data)]]) + '</div></div>' +
    conserto + outras +
    '</div><aside class="pilha-g">' + U.secao('Histórico', G.historico('ocorrencias', o.id)) +
    '<p>' + G.elo('gerenciador/ocorrencia-nova.html?imovel=' + im.id, 'Registrar outra ocorrência') + '</p></aside></div>');
})();
