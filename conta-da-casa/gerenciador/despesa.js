/* Despesa vista pelo gerenciador: valor, de onde desconta e se passou do limite combinado. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var id = CC.parametro('id'), d = CC.despesa(id);
  if (d && G.assumir(d, 'dono/despesa.html?id=' + id)) return;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, secao: 'agenda', titulo: 'Despesa', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  if (!d || !G.cuida(ctx.pessoa, d.imovel)) {
    CC.conteudo(U.naoAchado({ titulo: 'Não encontramos esta despesa', voltar: { rotulo: 'Voltar para a agenda', href: CC.url('gerenciador/agenda.html') } }));
    return;
  }
  var im = CC.imovel(d.imovel), dono = G.dono(im), vinc = G.vinculo(im), minha = d.pagaPor === 'gerenciador';
  var f = minha ? G.fechamentoDe(im, CC.mesDe(d.data)) : null, oc = d.ocorrencia ? CC.ocorrencia(d.ocorrencia) : null;
  CC.titulo(d.descricao || d.categoria, im.apelido + ', de ' + dono.primeiro + '. ' + CC.data(d.data) + '.');

  var aviso = '';
  if (minha && d.valor > vinc.limiteGasto) aviso = U.aviso({ titulo: 'Acima do limite de ' + CC.dinheiro(vinc.limiteGasto),
    texto: d.combinado ? 'Você marcou que combinou com ' + dono.primeiro + ' antes de gastar.' : 'Gastos acima do limite precisam ser combinados com ' + dono.primeiro + ' antes.' });
  else if (f && G.jaEnviado(f)) aviso = U.aviso({ tipo: 'neutro', titulo: 'Já está no fechamento de ' + CC.mesNome(f.mes), texto: 'O fechamento foi enviado para ' + dono.primeiro + ' com esta despesa descontada.' });

  CC.conteudo('<div class="colunas colunas--form"><div class="pilha-g">' +
    U.heroi({ rotulo: minha ? 'Você pagou' : dono.primeiro + ' pagou', valor: d.valor,
      nota: minha ? 'Desconta do repasse de ' + CC.mesNome(CC.mesDe(d.data)) + ' para ' + esc(dono.primeiro) + '.' : 'Saiu do bolso de ' + esc(dono.primeiro) + '. Não mexe no repasse.' }) +
    aviso +
    '<div class="bloco"><h2>Dados da despesa</h2>' + U.fatos([
      ['Imóvel', esc(im.apelido)], ['Dono', esc(dono.nome)], ['Categoria', esc(d.categoria)], ['Data', CC.dataExtenso(d.data)],
      ['Quem pagou', minha ? 'Você' : esc(dono.primeiro)],
      minha ? ['Limite sem avisar', CC.valor(vinc.limiteGasto)] : null,
      oc ? ['Ocorrência', '<span><a href="' + CC.url('gerenciador/ocorrencia.html?id=' + oc.id) + '">' + esc(oc.item) + ', ' + CC.dataCurta(oc.data) + '</a></span>'] : null,
      f ? ['Fechamento', '<span><a href="' + G.linkFechar(f) + '">' + CC.mesTitulo(f.mes) + ', para ' + esc(dono.primeiro) + '</a></span>'] : null
    ]) + '</div>' +
    '<div class="acoes"><a class="botao" href="' + CC.url('gerenciador/despesa-nova.html?imovel=' + im.id) + '">Lançar outra despesa</a>' +
    (f ? '<a class="botao botao--texto" href="' + G.linkFechar(f) + '">Ver o fechamento de ' + CC.mesNome(f.mes) + '</a>' : '') + '</div>' +
    '</div><aside>' + U.secao('Histórico', G.historico('despesas', d.id)) + '</aside></div>');
})();
