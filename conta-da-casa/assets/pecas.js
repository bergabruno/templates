/* Conta da Casa: peças prontas que juntam contas e tela, para todas as páginas mostrarem igual. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var U = CC.ui, K = CC.contas, esc = CC.esc;

  function nomeGer(imoveis) {
    var adm = imoveis.map(function (i) { return i.adm; }).filter(Boolean);
    var um = adm.length && adm.every(function (a) { return a === adm[0]; }) ? CC.pessoa(adm[0]) : null;
    return um ? um.primeiro : null;
  }

  /* Situação de uma reserva: { tipo, texto } */
  U.reservaSituacao = function (r) {
    if (r.cancelada) return { tipo: 'perigo', texto: 'Cancelada' };
    if (r.recebidaEm) return { tipo: 'ok', texto: 'Recebida em ' + CC.dataCurta(r.recebidaEm) };
    return { tipo: 'previsto', texto: r.entrada <= CC.HOJE ? 'A receber' : 'Prevista' };
  };

  /* Extrato do dono: do recebido ao que sobrou. resumo vem de CC.contas.resumo ou carteira().total.
     o: { imoveis (para dar nome ao gerenciador), total: 'Sobrou em dezembro' } */
  U.extratoDono = function (s, o) {
    o = o || {};
    var ger = nomeGer(o.imoveis || []);
    var partes = [];
    if (s.bruto && s.aluguel) partes.push('Reservas ' + CC.dinheiro(s.bruto) + ' e aluguel ' + CC.dinheiro(s.aluguel));
    return U.extrato([
      { rotulo: 'Recebido', valor: s.recebido, detalhe: partes[0] || (s.aluguel ? 'Aluguel do contrato' : s.bruto ? 'Diárias e limpeza pagas pelos hóspedes' : '') },
      s.taxas ? { rotulo: 'Taxas das plataformas', valor: s.taxas, sinal: '-' } : null,
      s.comissao ? { rotulo: 'Comissão' + (ger ? ' de ' + ger : ' do gerenciador'), valor: s.comissao, sinal: '-', detalhe: 'Só sobre as diárias' } : null,
      s.limpeza ? { rotulo: 'Limpeza', valor: s.limpeza, sinal: '-', detalhe: 'Fica com ' + (ger || 'o gerenciador') + ', que paga a equipe' } : null,
      s.despesas ? { rotulo: 'Despesas', valor: s.despesas, sinal: '-',
        detalhe: s.despesasGerenciador && s.despesasDono ? CC.dinheiro(s.despesasGerenciador) + ' descontados do repasse e ' + CC.dinheiro(s.despesasDono) + ' do seu bolso'
          : s.despesasGerenciador ? 'Descontadas do repasse' : '' } : null,
      { rotulo: o.total || 'Sobrou', valor: s.sobrou, tipo: 'total' }
    ]);
  };

  /* Extrato do fechamento: do que os hóspedes pagaram ao repasse. o: { total: 'Repasse para Helena' } */
  U.extratoRepasse = function (s, o) {
    o = o || {};
    return U.extrato([
      { rotulo: 'Diárias', valor: s.diarias },
      s.limpezaCobrada ? { rotulo: 'Limpeza cobrada', valor: s.limpezaCobrada } : null,
      s.taxas ? { rotulo: 'Taxas das plataformas', valor: s.taxas, sinal: '-' } : null,
      { rotulo: 'Comissão', valor: s.comissao, sinal: '-', detalhe: 'Só sobre as diárias' },
      s.limpeza ? { rotulo: 'Limpeza', valor: s.limpeza, sinal: '-', detalhe: 'Fica com quem administra' } : null,
      s.despesasGerenciador ? { rotulo: 'Despesas pagas', valor: s.despesasGerenciador, sinal: '-' } : null,
      { rotulo: o.total || 'Repasse', valor: s.repasse, tipo: 'total' }
    ], o);
  };

  /* Como o dinheiro de uma reserva se divide. div vem de CC.contas.divisao(reserva ou rascunho). */
  U.divisao = function (div, o) {
    o = o || {};
    var total = div.bruto || 1;
    var partes = [
      { classe: 'cor-dono', nome: o.dono || 'Dono', nota: 'Diárias menos taxa e comissão' + (div.temGerenciador ? '' : ', mais a limpeza'), valor: div.dono },
      div.temGerenciador ? { classe: 'cor-gerenciador', nome: o.gerenciador || 'Gerenciador', nota: 'Comissão de ' + div.pct + '% (' + CC.dinheiro(div.comissao) + ') e limpeza', valor: div.gerenciador } : null,
      div.taxa ? { classe: 'cor-plataforma', nome: 'Plataforma', nota: 'Taxa cobrada pelo canal', valor: div.taxa } : null
    ].filter(Boolean);
    return '<div class="divisao"><div class="divisao__barra" aria-hidden="true">' + partes.map(function (p) {
      return '<i class="' + p.classe + '" style="flex-grow:' + Math.max(p.valor, 0) / total + '"></i>';
    }).join('') + '</div><ul class="divisao__legenda">' + partes.map(function (p) {
      return '<li><span class="divisao__cor ' + p.classe + '" aria-hidden="true"></span><span class="divisao__nome">' + esc(p.nome) + '<small>' + esc(p.nota) + '</small></span>' +
        '<span class="divisao__valor">' + CC.valor(p.valor) + '</span></li>';
    }).join('') + '</ul></div>';
  };

  /* Lista de lançamentos do mês com o link certo para a visão ('dono' ou 'gerenciador'). */
  U.lancamentosDoMes = function (lista, visao) {
    if (!lista.length) return '<p class="apoio">Nenhum lançamento neste mês.</p>';
    return U.lista(lista.map(function (l) {
      var href = l.tipo === 'parcela' ? CC.url('dono/imovel.html?id=' + l.imovel) : CC.url(visao + '/' + l.tipo + '.html?id=' + l.id);
      return U.lancamento({ data: l.data, titulo: l.titulo, detalhe: l.detalhe, valor: l.valor, href: href, recem: l.tipo !== 'parcela' && CC.recem(l.tipo + 's', l.id) });
    }));
  };

  /* Andamento do fechamento: Enviado, Conferido, Repasse. f vem de CC.contas.fechamento; visao: 'dono' | 'gerenciador' | 'link'.
     novo: 'enviado' | 'conferido' | 'repasse' quando o passo acabou de ser dado nesta tela: a linha enche e o ponto ganha o visto, uma vez. */
  U.trilha = function (f, visao, novo) {
    var dono = visao !== 'gerenciador';
    var passos = [
      { id: 'enviado', nome: 'Enviado', feito: !!f.enviadoEm, vez: !dono,
        nota: f.enviadoEm ? CC.data(f.enviadoEm) : dono ? 'Ainda não' : 'Falta enviar' },
      { id: 'conferido', nome: 'Conferido', feito: !!f.conferidoEm, vez: dono,
        nota: f.conferidoEm ? CC.data(f.conferidoEm) : !f.enviadoEm ? 'Depois do envio' : dono ? 'Falta você conferir' : 'Falta o dono conferir' },
      { id: 'repasse', nome: 'Repasse', feito: !!f.repasseEm, vez: dono,
        nota: f.repasseEm ? CC.data(f.repasseEm) : 'Até ' + CC.dataCurta(f.prazoRepasse) }
    ];
    var proximo = passos.filter(function (p) { return !p.feito; })[0];
    return '<ol class="andamento" aria-label="Andamento do fechamento">' + passos.map(function (p, i) {
      var seguinte = passos[i + 1];
      var classes = [p.feito ? 'feito' : '', seguinte && seguinte.feito ? 'cheio' : '', p.feito && novo === p.id ? 'agora' : '',
        seguinte && seguinte.feito && novo === seguinte.id ? 'enchendo' : '', p === proximo && p.vez ? 'vez' : ''].filter(Boolean).join(' ');
      return '<li' + (classes ? ' class="' + classes + '"' : '') + '><span class="andamento__ponto" aria-hidden="true">' + CC.icone('ok', 12) + '</span>' +
        '<b>' + p.nome + (p.feito ? '<span class="so-leitor"> (feito)</span>' : '') + '</b><small>' + esc(p.nota) + '</small></li>';
    }).join('') + '</ol>';
  };

  /* Datas ocupadas. bate vem de CC.contas.conflitos(imovel, entrada, saida). Um cartão só, logo abaixo das datas;
     os campos ficam marcados sem repetir o texto (na regra: teste devolve true). */
  K.textoConflito = function (bate) {
    var r = bate[0], im = CC.imovel(r.imovel);
    return 'O ' + im.apelido + ' já tem a reserva de ' + r.hospede + ' de ' + CC.periodo(r.entrada, r.saida) +
      (bate.length > 1 ? ' e mais ' + CC.plural(bate.length - 1, 'outra', 'outras') : '') + '.';
  };
  U.conflito = function (bate, visao) {
    if (!bate || !bate.length) return '';
    return U.aviso({ tipo: 'perigo', titulo: 'As datas batem com outra reserva', texto: K.textoConflito(bate) + ' Mude as datas ou confira a outra reserva.',
      acao: { rotulo: 'Ver a reserva de ' + bate[0].hospede, href: CC.url((visao || 'dono') + '/reserva.html?id=' + bate[0].id) } });
  };

  /* Item recém-salvo: CC.recem('reservas', id) responde true uma vez. Passe para linha/lancamento ({ recem }) ou ponha a classe "recem". */
  CC.recem = function (tipo, id) { return CC.estado.recem(tipo, id); };

  /* Histórico completo de um item: o que já veio nos dados de exemplo + o que foi feito agora.
     tipo: 'reservas' | 'despesas' | 'ocorrencias' | 'fechamentos'. Passe para CC.ui.historico(). */
  CC.historicoDe = function (tipo, id) {
    var antes = [], d = CC.dados, vazio = CC.estado.situacao() === 'primeiro';
    var orig = vazio || !d[tipo] || !d[tipo].filter ? null : d[tipo].filter(function (o) { return o.id === id; })[0];
    function responsavel(imovelId, paga, data) {
      var im = K.acordo(CC.imovel(imovelId) || {}, data);
      return paga === 'dono' ? im.dono : im.adm || im.dono;
    }
    if (orig && tipo === 'reservas') antes.push({ quem: responsavel(orig.imovel, null, orig.entrada), texto: 'Reserva lançada' });
    if (orig && tipo === 'reservas' && orig.recebidaEm) antes.push({ em: orig.recebidaEm, quem: responsavel(orig.imovel, null, orig.recebidaEm), texto: 'Recebimento registrado' });
    if (orig && tipo === 'despesas') antes.push({ em: orig.data, quem: responsavel(orig.imovel, orig.pagaPor, orig.data), texto: 'Despesa lançada' });
    if (orig && tipo === 'ocorrencias') antes.push({ em: orig.data, quem: responsavel(orig.imovel, null, orig.data), texto: 'Ocorrência registrada' });
    if (tipo === 'fechamentos' && !vazio) {
      var f = d.fechamentos[CC.estado.situacao()][id] || {}, p = String(id).split('-');
      if (f.enviadoEm) antes.push({ em: f.enviadoEm, quem: p[2], texto: 'Fechamento enviado pelo WhatsApp' });
      if (f.conferidoEm) antes.push({ em: f.conferidoEm, quem: p[3], texto: 'Fechamento conferido' });
      if (f.repasseEm) antes.push({ em: f.repasseEm, quem: p[3], texto: 'Repasse marcado como recebido' });
    }
    return antes.concat(CC.estado.historico(tipo, id));
  };

  /* Textos que iriam pelo WhatsApp. Use com CC.whatsapp({ para, mensagem, link }). */
  CC.textos = {
    linkFechamento: function (f) { return CC.url('link/fechamento.html?id=' + f.id); },
    fechamento: function (f) {
      var linhas = ['Oi, ' + f.dono.primeiro + '. Segue o fechamento de ' + CC.mesNome(f.mes, true) + '.', ''];
      f.imoveis.forEach(function (x) { linhas.push(x.imovel.apelido + ': ' + CC.dinheiro(x.resumo.repasse)); });
      linhas.push('Repasse total: ' + CC.dinheiro(f.total.repasse), '', 'Faço o repasse até ' + CC.data(f.prazoRepasse) + '. Confira os detalhes no link:');
      return linhas.join('\n');
    },
    convite: function (dono, gerenciador, vinculo) {
      return 'Oi, ' + gerenciador + '. Aqui é ' + dono + '. Quero acompanhar as contas dos imóveis com você pelo Conta da Casa. ' +
        'Combinado: comissão de ' + vinculo.comissao + '% sobre as diárias e repasse até o dia ' + vinculo.diaRepasse + '. Aceite pelo link:';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
