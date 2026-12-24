/* Reserva vista pelo dono. Ele vê as lançadas por quem cuida; só mexe nas que ele mesmo administra ou lançou. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, secao: 'imoveis', titulo: 'Reserva', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, id = CC.parametro('id');

  function desenhar(agora) {
    var r = CC.reserva(id), im = r ? CC.imovel(r.imovel) : null;
    if (!r || !im || im.dono !== eu.id) {
      CC.conteudo(U.naoAchado({ titulo: 'Não encontramos esta reserva', voltar: { rotulo: 'Voltar para a carteira', href: CC.url('dono/carteira.html') } }));
      return;
    }
    var d = K.divisao(r), ger = d.adm ? CC.pessoa(d.adm) : null, sit = U.reservaSituacao(r);
    var proprio = E.historico('reservas', r.id), lancouEu = r.criadoNaDemo && proprio.length && proprio[0].quem === eu.id;
    var podeMexer = !r.cancelada && (!ger || lancouEu);
    var noites = CC.noites(r.entrada, r.saida);

    CC.titulo('Reserva de ' + r.hospede, im.apelido + ', ' + CC.periodo(r.entrada, r.saida) + '.');
    CC.voltar('dono/imovel.html?id=' + im.id, im.apelido);

    var rotulo = r.cancelada ? 'Ficaria para você' : r.recebidaEm ? 'Ficou para você' : 'Previsto para você';
    var heroi = '<section class="pilha" aria-label="Resumo da reserva">' +
      (r.cancelada ? U.aviso({ tipo: 'perigo', titulo: 'Reserva cancelada', texto: (r.motivo ? 'Motivo: ' + r.motivo + '. ' : '') + 'Ela não entra nas contas do mês.' }) : '') +
      U.heroi({ rotulo: rotulo, valor: d.dono, nota: r.recebidaEm ? 'De ' + CC.valor(d.bruto) + ' pagos pelo hóspede.'
        : r.cancelada ? 'O hóspede pagaria ' + CC.valor(d.bruto) + '.' : 'O hóspede vai pagar ' + CC.valor(d.bruto) + '. Só entra na conta quando for recebida.' }) +
      '<div class="bloco"><h2>Como o dinheiro se divide</h2>' + U.divisao(d, { dono: 'Você', gerenciador: ger ? ger.primeiro : '' }) +
      '<p class="legenda" style="margin-top:12px">' + (ger ? 'A comissão de ' + esc(ger.primeiro) + ' é de ' + d.pct + '% só sobre as diárias.' + (d.limpeza ? ' A limpeza fica com ele, que paga a equipe.' : '')
        : 'Sem gerenciador não há comissão, e a limpeza fica com você.') + '</p></div></section>';

    var conta = U.secao('Conta da reserva', '<div class="bloco">' + U.extrato([
      { rotulo: 'Diárias', valor: d.diarias, detalhe: CC.plural(noites, 'noite', 'noites') },
      d.limpezaCobrada ? { rotulo: 'Limpeza cobrada', valor: d.limpezaCobrada } : null,
      d.taxa ? { rotulo: 'Taxa da plataforma', valor: d.taxa, sinal: '-', detalhe: r.canal } : null,
      d.comissao ? { rotulo: 'Comissão de ' + ger.primeiro, valor: d.comissao, sinal: '-', detalhe: d.pct + '% das diárias' } : null,
      d.limpeza ? { rotulo: 'Limpeza', valor: d.limpeza, sinal: '-', detalhe: 'Fica com ' + ger.primeiro } : null,
      { rotulo: 'Para você', valor: d.dono, tipo: r.recebidaEm ? 'total' : 'previsto-total' }]) + '</div>');

    var acoes = '';
    if (podeMexer) {
      acoes = '<div class="acoes acoes--bloco">' + (r.recebidaEm ? '' : '<button type="button" class="botao botao--principal" data-receber>Marcar como recebida</button>') +
        '<button type="button" class="botao botao--perigo" data-cancelar>Cancelar reserva</button></div>';
    } else if (ger && !r.cancelada) {
      acoes = '<p class="legenda">' + esc(ger.primeiro) + ' cuida desta reserva. Para corrigir algum valor, fale com ' + esc(ger.primeiro) + '. Toda mudança fica no histórico.</p>';
    }

    var fatos = U.secao('Dados da reserva', U.fatos([
      ['Imóvel', '<a class="toque" href="' + CC.url('dono/imovel.html?id=' + im.id) + '">' + esc(im.apelido) + '</a>'],
      ['Hóspede', esc(r.hospede)],
      ['Datas', CC.data(r.entrada) + ' a ' + CC.data(r.saida)],
      ['Noites', String(noites)],
      ['Canal', esc(r.canal)],
      ['Situação', U.situacao(sit.tipo, sit.texto, agora)],
      ['Quem cuida', ger ? esc(ger.nome) : 'Você']]));
    var hist = U.secao('Histórico', U.historico(CC.historicoDe('reservas', r.id)));

    CC.conteudo('<div class="ordenada"><div class="colunas"><div>' +
      '<div class="ordem-1">' + heroi + '</div>' + (acoes ? '<div class="ordem-2">' + acoes + '</div>' : '') + '<div class="ordem-4">' + conta + '</div>' +
      '</div><aside><div class="ordem-3">' + fatos + '</div><div class="ordem-5">' + hist + '</div></aside></div></div>');
  }

  desenhar();
  document.getElementById('pagina').addEventListener('click', function (ev) {
    var r = CC.reserva(id);
    if (ev.target.closest('[data-receber]')) {
      CC.confirmar({ titulo: 'Marcar como recebida?', texto: 'A reserva de ' + r.hospede + ' entra na conta de ' + CC.mesNome(CC.mesAtual()) + ', com a data de hoje.', confirmar: 'Marcar como recebida' })
        .then(function (sim) {
          if (!sim) return;
          E.alterar('reservas', id, { recebidaEm: CC.HOJE }, 'Recebimento registrado');
          desenhar(true); CC.avisar('Marcada como recebida');
        });
    } else if (ev.target.closest('[data-cancelar]')) {
      CC.confirmar({ titulo: 'Cancelar a reserva de ' + r.hospede + '?', texto: 'Ela sai das contas do mês. O histórico fica guardado.', confirmar: 'Cancelar reserva', cancelar: 'Manter reserva', perigo: true,
        motivo: { rotulo: 'Motivo do cancelamento' } }).then(function (motivo) {
        if (!motivo) return;
        var texto = motivo === true ? '' : String(motivo).replace(/\.+$/, '');
        E.alterar('reservas', id, { cancelada: true, motivo: texto }, 'Reserva cancelada' + (texto ? '. Motivo: ' + texto : ''));
        desenhar(); CC.avisar('Reserva cancelada');
      });
    }
  });
})();
