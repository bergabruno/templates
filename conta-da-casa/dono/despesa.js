/* Despesa vista pelo dono: valor, quem pagou e de onde sai. */
(function () {
  var K = CC.contas, U = CC.ui, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, secao: 'imoveis', titulo: 'Despesa', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa;
  var d = CC.despesa(CC.parametro('id')), im = d ? CC.imovel(d.imovel) : null;
  if (!d || !im || im.dono !== eu.id) {
    CC.conteudo(U.naoAchado({ titulo: 'Não encontramos esta despesa', voltar: { rotulo: 'Voltar para a carteira', href: CC.url('dono/carteira.html') } }));
    return;
  }
  var ger = im.adm ? CC.pessoa(im.adm) : null, doRepasse = d.pagaPor === 'gerenciador';
  var mes = CC.mesDe(d.data), nomeMes = CC.mesNome(mes);
  var quemPagou = doRepasse ? (ger ? ger.primeiro : 'Quem cuida') : 'Você';

  CC.titulo(d.descricao || d.categoria);
  CC.voltar('dono/imovel.html?id=' + im.id + '&mes=' + mes, im.apelido);

  var heroi = '<section class="pilha" aria-label="Resumo da despesa">' +
    U.heroi({ rotulo: doRepasse ? 'Descontado do repasse de ' + nomeMes : 'Saiu do seu bolso em ' + nomeMes, valor: d.valor }) + '</section>';

  /* Ocorrência ligada (o chuveiro do Mirante 204) */
  var oc = d.ocorrencia ? CC.ocorrencia(d.ocorrencia) : null, ligada = '';
  if (oc) {
    var alerta = K.alertas([im]).filter(function (a) { return String(a.item).toLowerCase() === String(oc.item).toLowerCase(); })[0];
    ligada = U.secao('Ocorrência ligada', '<div class="bloco"><p><b>' + esc(oc.item) + ', ' + CC.data(oc.data) + '</b></p><p class="apoio">' + esc(oc.descricao) + '</p></div>' +
      (alerta ? '<div style="margin-top:16px">' + U.aviso({ titulo: alerta.texto,
        acao: { rotulo: 'Ver as ocorrências', href: CC.url('dono/imovel.html?id=' + im.id + '#ocorrencias') } }) + '</div>' : ''));
  }

  var fatos = U.secao('Dados da despesa', U.fatos([
    ['Imóvel', '<a class="toque" href="' + CC.url('dono/imovel.html?id=' + im.id) + '">' + esc(im.apelido) + '</a>'],
    ['Tipo', esc(d.categoria)],
    ['Data', CC.data(d.data)],
    ['Quem pagou', esc(quemPagou)]]) +
    (doRepasse && ger ? '<p class="legenda" style="margin-top:12px">Para corrigir, fale com ' + esc(ger.primeiro) + '.</p>' : ''));
  var hist = U.secao('Histórico', U.historico(CC.historicoDe('despesas', d.id)));

  CC.conteudo('<div class="ordenada"><div class="colunas"><div>' +
    '<div class="ordem-1">' + heroi + '</div>' + (ligada ? '<div class="ordem-3">' + ligada + '</div>' : '') +
    '</div><aside><div class="ordem-2">' + fatos + '</div><div class="ordem-5">' + hist + '</div></aside></div></div>');
})();
