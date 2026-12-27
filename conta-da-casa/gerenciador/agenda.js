/* Agenda do gerenciador: hoje, próximos dias e o que falta resolver. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: 'agenda', titulo: 'Agenda', sub: 'Hoje é ' + CC.dataExtenso(CC.HOJE) + '.' });
  var eu = ctx.pessoa;
  var ag = K.agenda(eu.id, 21);

  /* Primeiro uso: ainda não cuida de nenhum imóvel. */
  if (!ag.imoveis.length) {
    CC.titulo('Agenda', 'Olá, ' + eu.primeiro + '. Vamos começar.');
    CC.conteudo('<div class="colunas"><div>' +
      U.vazio({ titulo: 'Sua agenda começa com um convite', texto: 'Peça ao dono o link do convite. Quando você aceitar, os imóveis dele aparecem aqui com as reservas.',
        acao: { rotulo: 'Abrir um convite', href: CC.url('gerenciador/convite.html') } }) +
      '</div><aside class="bloco"><h2>O caminho até o primeiro fechamento</h2><ol class="passos">' +
      '<li><b>Aceite o convite do dono</b><p>Nele estão a comissão, a limpeza e o dia do repasse.</p></li>' +
      '<li><b>Lance as reservas</b><p>O app mostra na hora como o dinheiro se divide.</p></li>' +
      '<li><b>Lance despesas e ocorrências</b><p>O que você pagar é descontado do repasse.</p></li>' +
      '<li><b>Feche o mês e envie</b><p>O dono confere pelo WhatsApp, sem instalar nada.</p></li></ol>' +
      '<p style="margin-top:16px">' + G.elo('gerenciador/primeiro-acesso.html', 'Ver o passo a passo') + '</p></aside></div>');
    return;
  }

  var donos = K.donosDoGerenciador(eu.id);
  CC.titulo('Agenda', 'Hoje é ' + CC.dataExtenso(CC.HOJE) + '. Você cuida de ' + CC.plural(ag.imoveis.length, 'imóvel', 'imóveis') +
    (donos.length ? ' de ' + CC.plural(donos.length, 'dono', 'donos') : '') + '.');
  var TIPOS = { entrada: 'Entrada', saida: 'Saída', hospedado: 'Na casa', repasse: 'Prazo' };

  var novas = {};
  function nova(id) { if (!(id in novas)) novas[id] = CC.recem('reservas', id); return novas[id]; }
  function evento(ev) {
    var recem = ev.tipo !== 'repasse' && nova(ev.reserva.id);
    var titulo, detalhe, lado = '', href;
    if (ev.tipo === 'repasse') {
      var f = ev.fechamento;
      titulo = 'Repasse de ' + CC.mesNome(f.mes) + ' para ' + f.dono.primeiro;
      detalhe = G.situacaoFechamento(f).texto;
      lado = CC.valor(f.total.repasse);
      href = CC.url('gerenciador/fechar.html?dono=' + f.dono.id + '&mes=' + f.mes);
    } else {
      var r = ev.reserva, d = K.divisao(r);
      titulo = r.hospede + ', ' + ev.imovel.apelido;
      detalhe = ev.tipo === 'hospedado' ? 'Sai ' + CC.quando(r.saida) + '. ' + r.canal
        : ev.tipo === 'saida' ? 'Entrou em ' + CC.dataCurta(r.entrada) + '. ' + r.canal + '. Preparar limpeza'
          : CC.plural(CC.noites(r.entrada, r.saida), 'noite', 'noites') + ', até ' + CC.dataCurta(r.saida) + '. ' + r.canal;
      lado = r.recebidaEm ? CC.valor(d.bruto) + U.situacao('ok', 'Recebida')
        : '<span class="previsto">' + CC.valor(d.bruto) + '</span>' + U.situacao('previsto', r.entrada <= CC.HOJE ? 'A receber' : 'Prevista');
      href = CC.url('gerenciador/reserva.html?id=' + r.id);
    }
    /* Um cartão por evento: foto do imóvel, o que acontece, quem e onde, datas, e o valor com um estado só. */
    return '<a class="evento' + (recem ? ' recem' : '') + '" href="' + href + '">' + (ev.tipo === 'repasse' ? U.foto(null, 'fechamentos') : U.foto(ev.imovel.id)) +
      '<span class="evento__corpo"><span class="evento__tipo evento__tipo--' + ev.tipo + '">' + TIPOS[ev.tipo] + '</span>' +
      '<span class="evento__titulo">' + esc(titulo) + '</span><span class="evento__detalhe">' + esc(detalhe) + '</span>' +
      '<span class="evento__lado">' + lado + '</span></span></a>';
  }
  function dia(data, eventos, hoje) {
    var falta = CC.diasEntre(CC.HOJE, data);
    return '<section class="dia' + (hoje ? ' dia--hoje' : '') + '"><h3 class="dia__data"><b>' + (hoje ? 'Hoje' : CC.dataExtenso(data)) + '</b><small>' +
      (hoje ? CC.dataExtenso(data) : falta === 1 ? 'amanhã' : 'em ' + falta + ' dias') + '</small></h3>' +
      (eventos.length ? U.lista(eventos.map(evento), 'cartoes') : '<p class="apoio">Nenhuma entrada ou saída hoje.</p>') + '</section>';
  }

  /* Primeiro uso, convite já aceito e nenhuma reserva: o próximo passo vem antes da agenda vazia. */
  var ids = ag.imoveis.map(function (i) { return i.id; });
  var semReserva = !CC.base().reservas.some(function (r) { return ids.indexOf(r.imovel) >= 0; });
  var comeco = semReserva ? '<div class="bloco bloco--destaque pilha" data-proximo-passo><h2>Próximo passo: lance a primeira reserva</h2>' +
    '<p class="apoio">Você já cuida de ' + esc(ag.imoveis.map(function (i) { return i.apelido; }).join(', ').replace(/, ([^,]*)$/, ' e $1')) +
    '. Com a primeira reserva, a agenda passa a mostrar entradas, saídas e quanto fica com você.</p>' +
    '<div class="acoes"><a class="botao botao--principal" href="' + CC.url('gerenciador/reserva-nova.html') + '">Lançar reserva</a>' +
    '<a class="botao botao--texto" href="' + CC.url('gerenciador/primeiro-acesso.html') + '">Ver o passo a passo</a></div></div>' : '';
  var secHoje = '<div class="ordem-1' + (comeco ? ' pilha-g' : '') + '">' + comeco + dia(CC.HOJE, ag.hoje, true) + '</div>';
  var secProximos = '<div class="ordem-3">' + U.secao('Próximos dias', ag.proximos.length ? ag.proximos.map(function (d) { return dia(d.data, d.eventos); }).join('')
    : '<p class="apoio">Nada marcado para as próximas três semanas.</p>',
    { acao: { rotulo: 'Ver calendário', href: CC.url('gerenciador/calendario.html') } }) + '</div>';

  /* Para resolver: fechamentos, recebimentos em atraso e alertas */
  var fechamentos = K.fechamentosDoGerenciador(eu.id).filter(function (f) { return f.estado !== 'aberto' && f.estado !== 'repassado'; });
  var pendencias = fechamentos.map(function (f) {
    var t = G.situacaoFechamento(f);
    return U.linha({ href: CC.url('gerenciador/fechar.html?dono=' + f.dono.id + '&mes=' + f.mes), larga: true,
      titulo: 'Fechamento de ' + CC.mesNome(f.mes) + ' para ' + f.dono.primeiro,
      lado: CC.valor(f.total.repasse) + U.situacao(t.tipo, t.texto + (f.estado === 'a_enviar' ? '' : '. Repasse até ' + CC.dataCurta(f.prazoRepasse))) });
  }).concat(K.aReceber(ag.imoveis).map(function (r) {
    return U.linha({ href: CC.url('gerenciador/reserva.html?id=' + r.id), larga: true, titulo: 'Receber de ' + r.hospede + ', ' + CC.imovel(r.imovel).apelido,
      lado: '<span class="previsto">' + CC.valor(K.divisao(r).bruto) + '</span>' + U.situacao('previsto', 'Entrou ' + CC.quando(r.entrada) + '. Marque quando receber') });
  }));
  var alertas = K.alertas(ag.imoveis).map(function (a) {
    return U.aviso({ titulo: a.texto, texto: 'Avise o dono. Pode valer mais trocar do que consertar de novo.',
      acao: { rotulo: 'Ver a última ocorrência', href: CC.url('gerenciador/ocorrencia.html?id=' + a.ultima.id) } });
  }).join('');
  var secResolver = '<div class="ordem-2">' + U.secao('Para resolver', (pendencias.length ? U.lista(pendencias, 'fechada') : '') +
    (alertas ? '<div class="pilha" style="margin-top:16px">' + alertas + '</div>' : '') +
    (!pendencias.length && !alertas ? '<p class="apoio">Tudo em dia. Nenhum fechamento ou recebimento pendente.</p>' : ''),
    { acao: { rotulo: 'Fechamentos', href: CC.url('gerenciador/fechamentos.html') } }) + '</div>';

  /* O que fica com o gerenciador no mês */
  var mes = CC.mesAtual(), g = K.ganhos(eu.id, mes);
  var secGanhos = donos.length ? '<div class="ordem-4"><div class="bloco"><h2>' + CC.mesTitulo(mes) + ' até hoje</h2><dl class="numeros">' +
    '<div><dt>Sua comissão</dt><dd>' + CC.valor(g.comissao) + '<small>' + (g.previstoComissao ? 'e ' + CC.dinheiro(g.previstoComissao) + ' previstos' : 'já recebida') + '</small></dd></div>' +
    '<div><dt>Limpeza</dt><dd>' + CC.valor(g.limpeza) + '<small>para pagar a equipe</small></dd></div></dl>' +
    '<p class="legenda" style="margin-top:12px">Comissão só sobre as diárias dos imóveis que você administra para outros donos.</p></div></div>' : '';

  CC.conteudo('<div class="ordenada"><div class="colunas"><div>' + secHoje + secProximos + '</div><aside>' + secResolver + secGanhos + '</aside></div></div>');
})();
