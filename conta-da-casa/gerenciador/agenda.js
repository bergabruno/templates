/* Agenda do gerenciador: hoje, próximos dias e o que falta resolver. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: 'agenda', titulo: 'Agenda' });
  var eu = ctx.pessoa;
  var ag = K.agenda(eu.id, 21);

  /* Primeiro uso: ainda não cuida de nenhum imóvel. */
  if (!ag.imoveis.length) {
    CC.conteudo('<div class="colunas"><div>' +
      U.vazio({ titulo: 'Sua agenda começa com um convite',
        acao: { rotulo: 'Abrir um convite', href: CC.url('gerenciador/convite.html') } }) +
      '</div></div>');
    return;
  }

  var TIPOS = { entrada: 'Entrada', saida: 'Saída', hospedado: 'Na casa' };

  var novas = {};
  function nova(id) { if (!(id in novas)) novas[id] = CC.recem('reservas', id); return novas[id]; }
  /* Um cartão por evento: foto do imóvel, o que acontece, quem e onde, e o valor com um estado só. */
  function evento(ev) {
    var r = ev.reserva, d = K.divisao(r);
    var detalhe = ev.tipo === 'hospedado' ? 'Sai ' + CC.quando(r.saida)
      : ev.tipo === 'saida' ? 'Entrou em ' + CC.dataCurta(r.entrada)
        : CC.plural(CC.noites(r.entrada, r.saida), 'noite', 'noites') + ', até ' + CC.dataCurta(r.saida);
    var lado = r.recebidaEm ? CC.valor(d.bruto) + U.situacao('ok', 'Recebida')
      : '<span class="previsto">' + CC.valor(d.bruto) + '</span>' + U.situacao('previsto', r.entrada <= CC.HOJE ? 'A receber' : 'Prevista');
    return '<a class="evento' + (nova(r.id) ? ' recem' : '') + '" href="' + CC.url('gerenciador/reserva.html?id=' + r.id) + '">' + U.foto(ev.imovel.id) +
      '<span class="evento__corpo"><span class="evento__tipo evento__tipo--' + ev.tipo + '">' + TIPOS[ev.tipo] + '</span>' +
      '<span class="evento__titulo">' + esc(r.hospede + ', ' + ev.imovel.apelido) + '</span><span class="evento__detalhe">' + esc(detalhe) + '</span>' +
      '<span class="evento__lado">' + lado + '</span></span></a>';
  }
  /* O prazo do repasse aparece uma vez só, em "Para resolver": sai da lista dos dias. */
  function semPrazo(eventos) { return eventos.filter(function (ev) { return ev.tipo !== 'repasse'; }); }
  function dia(data, eventos, hoje) {
    var nota = hoje ? CC.dataExtenso(data) : CC.diasEntre(CC.HOJE, data) === 1 ? 'amanhã' : '';
    return '<section class="dia' + (hoje ? ' dia--hoje' : '') + '"><h3 class="dia__data"><b>' + (hoje ? 'Hoje' : CC.dataExtenso(data)) + '</b>' +
      (nota ? '<small>' + nota + '</small>' : '') + '</h3>' +
      (eventos.length ? U.lista(eventos.map(evento), 'cartoes') : '<p class="apoio">Nenhuma entrada ou saída hoje.</p>') + '</section>';
  }

  /* Primeiro uso, convite já aceito e nenhuma reserva: o próximo passo vem antes da agenda vazia. */
  var ids = ag.imoveis.map(function (i) { return i.id; });
  var semReserva = !CC.base().reservas.some(function (r) { return ids.indexOf(r.imovel) >= 0; });
  var comeco = semReserva ? '<div class="bloco bloco--destaque pilha" data-proximo-passo><h2>Próximo passo: lance a primeira reserva</h2>' +
    '<div class="acoes"><a class="botao botao--principal" href="' + CC.url('gerenciador/reserva-nova.html') + '">Lançar reserva</a></div></div>' : '';
  var secHoje = '<div class="ordem-1' + (comeco ? ' pilha-g' : '') + '">' + comeco + dia(CC.HOJE, semPrazo(ag.hoje), true) + '</div>';
  var proximos = ag.proximos.map(function (d) { return { data: d.data, eventos: semPrazo(d.eventos) }; }).filter(function (d) { return d.eventos.length; });
  var secProximos = '<div class="ordem-3">' + U.secao('Próximos dias', proximos.length ? proximos.map(function (d) { return dia(d.data, d.eventos); }).join('')
    : '<p class="apoio">Nada marcado para as próximas três semanas.</p>') + '</div>';

  /* Para resolver: fechamentos com o prazo do repasse, recebimentos em atraso e alertas */
  var fechamentos = K.fechamentosDoGerenciador(eu.id).filter(function (f) { return f.estado !== 'aberto' && f.estado !== 'repassado'; });
  var pendencias = fechamentos.map(function (f) {
    var t = G.situacaoFechamento(f);
    return U.linha({ href: G.linkFechar(f), larga: true,
      titulo: 'Fechamento de ' + CC.mesNome(f.mes) + ' para ' + f.dono.primeiro,
      lado: CC.valor(f.total.repasse) + U.situacao(t.tipo, t.texto + '. Repasse até ' + CC.dataCurta(f.prazoRepasse)) });
  }).concat(K.aReceber(ag.imoveis).map(function (r) {
    return U.linha({ href: CC.url('gerenciador/reserva.html?id=' + r.id), larga: true, titulo: 'Receber de ' + r.hospede + ', ' + CC.imovel(r.imovel).apelido,
      lado: '<span class="previsto">' + CC.valor(K.divisao(r).bruto) + '</span>' + U.situacao('previsto', 'Entrou ' + CC.quando(r.entrada)) });
  }));
  var alertas = K.alertas(ag.imoveis).map(function (a) {
    return U.aviso({ titulo: a.texto, acao: { rotulo: 'Ver a última ocorrência', href: CC.url('gerenciador/ocorrencia.html?id=' + a.ultima.id) } });
  }).join('');
  var secResolver = '<div class="ordem-2">' + U.secao('Para resolver', (pendencias.length ? U.lista(pendencias, 'fechada') : '') +
    (alertas ? '<div class="pilha" style="margin-top:16px">' + alertas + '</div>' : '') +
    (!pendencias.length && !alertas ? '<p class="apoio">Tudo em dia.</p>' : '')) + '</div>';

  CC.conteudo('<div class="ordenada"><div class="colunas"><div>' + secHoje + secProximos + '</div><aside>' + secResolver + '</aside></div></div>');
})();
