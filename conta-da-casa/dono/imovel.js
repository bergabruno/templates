/* Imóvel do dono: resultado do mês, reservas ou parcelas, despesas, quem cuida e ocorrências. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, secao: 'imoveis', titulo: 'Imóvel', voltar: { href: 'dono/carteira.html#imoveis', rotulo: 'Imóveis' } });
  var eu = ctx.pessoa;

  function desenhar(agora) {
    var im = CC.imovel(CC.parametro('id'));
    if (!im || im.dono !== eu.id || im.encerrado) {
      CC.conteudo(U.naoAchado({ titulo: 'Não encontramos este imóvel', voltar: { rotulo: 'Voltar para a carteira', href: CC.url('dono/carteira.html') } }));
      return;
    }
    var b = CC.base(), anual = im.tipo === 'anual', ger = im.adm ? CC.pessoa(im.adm) : null;
    function daqui(o) { return o.imovel === im.id; }
    var vinculo = b.vinculos.filter(function (v) { return v.dono === eu.id && v.situacao !== 'encerrado' && (v.imoveis || []).indexOf(im.id) >= 0; })[0] || null;
    var meses = K.meses([im]); if (!meses.length) meses = [CC.mesAtual()];
    var mes = CC.mesDaPagina(meses), nomeMes = CC.mesNome(mes), aberto = mes === CC.mesAtual();
    var s = K.resumo([im], mes), p = K.previsto([im], mes);
    var parcelas = b.parcelas.filter(daqui).sort(function (a, c) { return a.vencimento < c.vencimento ? 1 : -1; });
    var novo = im.tipo === 'temporada' && !b.reservas.some(daqui) && !b.despesas.some(daqui) && !parcelas.length;

    CC.titulo(im.apelido, (anual ? 'Contrato anual' : 'Temporada') + ', ' + (ger ? 'com ' + ger.nome : 'você administra') + '.');
    CC.acoes(novo ? '' : U.seletorMes({ mes: mes, meses: meses, nota: aberto ? 'Em andamento, até ' + CC.dataCurta(CC.HOJE) : 'Mês encerrado' }));

    /* 1. Foto do imóvel e resultado do mês */
    var capa = U.temFoto(im.id) ? '<div class="capa">' + U.fotoLarga(im.id) + '</div>' : '';
    var resultado;
    if (novo) {
      resultado = U.vazio({ titulo: 'Este imóvel ainda não tem lançamentos', texto: 'Lance a primeira reserva. Ela aparece aqui, na carteira e nas contas do mês.',
        acao: { rotulo: 'Lançar a primeira reserva', href: CC.url('dono/reserva-nova.html?imovel=' + im.id) } });
    } else {
      var nota = s.vazio ? 'Nada recebido nem gasto em ' + nomeMes + ' até agora.'
        : p.liquido ? 'Ainda há ' + CC.valor(p.liquido) + ' previstos para ' + nomeMes + '.'
          : 'De ' + CC.valor(s.recebido) + ' recebidos' + (anual ? ' no aluguel.' : ' em ' + CC.plural(s.reservas.length, 'reserva', 'reservas') + '.');
      resultado = '<section class="pilha" aria-label="Resultado do mês">' +
        U.heroi({ rotulo: (aberto ? 'Sobrou até agora em ' : 'Sobrou em ') + nomeMes, valor: s.sobrou, nota: nota }) +
        (s.vazio ? '' : '<div class="bloco">' + U.extratoDono(s, { imoveis: [im], total: aberto ? 'Sobrou até agora' : 'Sobrou' }) + '</div>') + '</section>';
    }

    /* 2. Alerta de repetição (o chuveiro do Mirante 204) */
    var alertas = K.alertas([im]).map(function (a) {
      return U.aviso({ titulo: a.texto, texto: 'Foi em ' + a.ocorrencias.map(function (o) { return CC.dataCurta(o.data); }).join(', ').replace(/, ([^,]*)$/, ' e $1') +
        '. Vale conversar sobre a troca, em vez de mais um conserto.', acao: { rotulo: 'Ver as ocorrências', href: '#ocorrencias' } });
    }).join('');

    /* 3. Reservas (temporada) ou contrato e parcelas (anual) */
    var entradas;
    if (anual) {
      var c = im.contrato || {};
      entradas = U.secao('Contrato anual', '<div class="bloco">' + U.fatos([
        ['Aluguel', CC.valor(c.valor) + ' por mês'], ['Vencimento', 'Todo dia ' + c.diaVencimento],
        ['Quem administra', 'Você. Sem comissão']]) + '</div>') +
        '<div style="margin-top:32px">' + U.secao('Parcelas', parcelas.length ? U.lista(parcelas.map(function (pa) {
          var m = CC.mesNome(CC.mesDe(pa.vencimento));
          return U.linha({ titulo: 'Aluguel de ' + m, detalhe: (pa.vencimento <= CC.HOJE ? 'Venceu em ' : 'Vence em ') + CC.data(pa.vencimento), lado: CC.valor(pa.valor),
            situacao: pa.recebidaEm ? { tipo: 'ok', texto: 'Recebida em ' + CC.dataCurta(pa.recebidaEm), agora: agora === pa.id } : { tipo: 'atencao', texto: 'A receber' } }) +
            (pa.recebidaEm ? '' : '<p style="padding-bottom:12px"><button type="button" class="botao botao--menor" data-parcela="' + esc(pa.id) + '">Marcar aluguel de ' + m + ' como recebido</button></p>');
        }), 'fechada') : '<p class="apoio">Nenhuma parcela ainda.</p>', { id: 'parcelas' }) + '</div>';
    } else {
      var lista = s.reservas.concat(p.reservas).sort(function (a, c) { return a.entrada < c.entrada ? -1 : 1; });
      entradas = U.secao('Reservas de ' + nomeMes, lista.length ? U.lista(lista.map(function (r) {
        return U.linha({ href: CC.url('dono/reserva.html?id=' + r.id), titulo: r.hospede,
          detalhe: CC.periodo(r.entrada, r.saida) + ', ' + CC.plural(CC.noites(r.entrada, r.saida), 'noite', 'noites') + ', ' + r.canal,
          lado: r.recebidaEm ? CC.valor(K.divisao(r).bruto) : '<span class="previsto">' + CC.valor(K.divisao(r).bruto) + '</span>', situacao: U.reservaSituacao(r), recem: CC.recem('reservas', r.id) });
      }), 'fechada') + (p.reservas.length ? '<p class="legenda" style="margin-top:8px">Previsto para você: ' + CC.dinheiro(p.liquido) + '. Só entra na conta quando for recebido.</p>' : '')
        : '<p class="apoio">Nenhuma reserva em ' + nomeMes + '.</p>',
      { id: 'reservas', acao: novo ? null : { rotulo: 'Lançar reserva', href: CC.url('dono/reserva-nova.html?imovel=' + im.id) },
        nota: lista.length ? 'Valor pago pelo hóspede: diárias e limpeza.' : '' });
    }

    /* 4. Despesas do mês */
    var despesas = U.secao('Despesas de ' + nomeMes, s.listaDespesas.length ? U.lista(s.listaDespesas.map(function (d) {
      return U.lancamento({ data: d.data, titulo: d.descricao || d.categoria, href: CC.url('dono/despesa.html?id=' + d.id), valor: -d.valor,
        recem: CC.recem('despesas', d.id),
        detalhe: d.categoria + ', ' + (d.pagaPor === 'gerenciador' ? 'paga por ' + (ger ? ger.primeiro : 'quem cuida') + ', descontada do repasse' : 'paga por você') });
    })) : '<p class="apoio">Nenhuma despesa em ' + nomeMes + '.</p>', { id: 'despesas', acao: { rotulo: 'Lançar despesa', href: CC.url('dono/despesa-nova.html?imovel=' + im.id) } });

    /* 5. Quem cuida */
    var quem;
    if (ger || vinculo) {
      var f = ger ? K.fechamento(K.idFechamento(mes, ger.id, eu.id)) : null;
      var limpezaCom = im.limpezaCom === 'dono' || (vinculo && vinculo.limpeza === 'dono') ? 'você' : (ger ? ger.primeiro : 'quem cuida');
      quem = U.lista([U.linha({ href: CC.url('dono/gerenciadores.html?id=' + im.id), titulo: ger ? ger.nome : (vinculo.nome || 'Convite enviado'),
        detalhe: ger ? 'Comissão de ' + im.comissao + '% só sobre as diárias. A limpeza fica com ' + limpezaCom + '. Repasse até o dia ' + ((vinculo || {}).diaRepasse || 10) + '.'
          : 'Convite enviado. Aguardando aceitar.' })].concat(f ? [U.linha({ href: CC.url('dono/fechamento.html?id=' + f.id), titulo: 'Fechamento de ' + CC.mesNome(f.mes),
        detalhe: f.imoveis.length > 1 ? f.imoveis.map(function (x) { return x.imovel.apelido; }).join(' e ') + ', total' : '',
        lado: CC.valor(f.total.repasse), situacao: K.estadoTexto(f, 'dono'), larga: true })] : []), 'fechada');
    } else {
      quem = '<p class="apoio">Você administra este imóvel. Não há comissão, e a limpeza fica com você.</p>' +
        (anual ? '' : '<p style="margin-top:12px"><a class="botao botao--menor" href="' + CC.url('dono/gerenciadores.html?id=' + im.id) + '">Convidar quem cuida</a></p>');
    }
    var secQuem = U.secao('Quem cuida', quem, { id: 'quem-cuida' });

    /* 6. Ocorrências */
    var ocorrencias = b.ocorrencias.filter(daqui).sort(function (a, c) { return a.data < c.data ? 1 : -1; });
    var secOcorr = U.secao('Ocorrências', ocorrencias.length ? U.lista(ocorrencias.map(function (o) {
      var d = o.despesa ? CC.despesa(o.despesa) : null;
      return U.linha({ href: d ? CC.url('dono/despesa.html?id=' + d.id) : null, titulo: o.item + ', ' + CC.data(o.data), detalhe: o.descricao,
        lado: d ? CC.valor(d.valor) : '', nota: d ? 'conserto' : 'sem gasto lançado' });
    }), 'fechada') : '<p class="apoio">Nenhuma ocorrência registrada. ' + (ger ? esc(ger.primeiro) + ' registra quando algo quebra.' : 'Quem cuida do imóvel registra quando algo quebra.') + '</p>',
    { id: 'ocorrencias' });

    CC.conteudo('<div class="ordenada"><div class="colunas"><div>' +
      '<div class="ordem-1">' + capa + resultado + '</div>' + (alertas ? '<div class="pilha ordem-2">' + alertas + '</div>' : '') +
      '<div class="ordem-3">' + entradas + '</div><div class="ordem-4">' + despesas + '</div>' +
      '</div><aside><div class="ordem-5">' + secQuem + '</div><div class="ordem-6">' + secOcorr + '</div></aside></div></div>');
  }

  desenhar();
  document.getElementById('pagina').addEventListener('click', function (ev) {
    var botao = ev.target.closest('[data-parcela]');
    if (!botao) return;
    var pa = CC.parcela(botao.getAttribute('data-parcela'));
    CC.confirmar({ titulo: 'Marcar o aluguel como recebido?', texto: CC.dinheiro(pa.valor) + ' entram na conta de ' + CC.mesNome(CC.mesAtual()) + ', com a data de hoje.', confirmar: 'Marcar como recebido' })
      .then(function (sim) {
        if (!sim) return;
        E.alterar('parcelas', pa.id, { recebidaEm: CC.HOJE }, 'Aluguel marcado como recebido');
        desenhar(pa.id); CC.avisar('Aluguel marcado como recebido');
      });
  });
})();
