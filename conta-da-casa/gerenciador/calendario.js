/* Calendário do gerenciador: um mês por imóvel. Reserva abre; dia livre leva à nova reserva já preenchida.
   Até 1199px aparece um imóvel por vez, escolhido nas abas; daí para cima, todos lado a lado. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: 'calendario', titulo: 'Calendário', sub: 'Toque em um dia livre para lançar uma reserva.' });
  var eu = ctx.pessoa, meus = G.meus(eu);
  if (!meus.length) { CC.titulo('Calendário', 'As reservas de cada imóvel, mês a mês.'); CC.conteudo(G.semImoveis('ver o calendário')); return; }

  var ids = meus.map(function (i) { return i.id; });
  var reservas = CC.base().reservas.filter(function (r) { return ids.indexOf(r.imovel) >= 0 && !r.cancelada; });
  var atual = CC.mesAtual(), de = atual, ate = CC.mesVizinho(atual, 3);
  reservas.forEach(function (r) {
    if (CC.mesDe(r.entrada) < de) de = CC.mesDe(r.entrada);
    if (CC.mesDe(r.saida) > ate) ate = CC.mesDe(r.saida);
  });
  var meses = [];
  for (var m = de; m <= ate; m = CC.mesVizinho(m, 1)) meses.push(m);
  var mes = meses.indexOf(CC.parametro('mes')) >= 0 ? CC.parametro('mes') : atual;

  function dois(n) { return ('0' + n).slice(-2); }
  var ano = +mes.slice(0, 4), nMes = +mes.slice(5, 7);
  var dias = new Date(Date.UTC(ano, nMes, 0)).getUTCDate();
  var inicio = new Date(Date.UTC(ano, nMes - 1, 1)).getUTCDay();
  var linhas = Math.ceil((inicio + dias) / 7);
  function iso(d) { return mes + '-' + dois(d); }
  var primeiroDia = iso(1), ultimoDia = iso(dias);

  /* Imóvel à vista nas telas estreitas: o último escolhido, ou o primeiro. */
  var nova = reservas.filter(function (r) { return CC.recem('reservas', r.id); }).map(function (r) { return r.id; })[0];
  var guardado = nova ? CC.reserva(nova).imovel : E.obter('cal:imovel', null), visto = ids.indexOf(guardado) >= 0 ? guardado : ids[0];
  var mq = window.matchMedia ? window.matchMedia('(min-width: 720px)').matches && (meus.length === 1 || !window.matchMedia('(min-width: 1200px)').matches) : false;
  var listaAberta = mq;
  var abas = meus.length > 1 ? '<div class="cal-abas" role="group" aria-label="Imóvel">' + meus.map(function (im) {
    return '<button type="button" data-ver="' + im.id + '" aria-pressed="' + (im.id === visto ? 'true' : 'false') + '">' + U.foto(im.id, null, true) + '<span>' + esc(im.apelido) + '</span></button>';
  }).join('') + '</div>' : '';

  function grade(im) {
    var doImovel = reservas.filter(function (r) { return r.imovel === im.id && r.entrada <= ultimoDia && r.saida > primeiroDia; })
      .sort(function (a, b) { return a.entrada < b.entrada ? -1 : 1; });
    function ocupado(dia) { return doImovel.some(function (r) { return r.entrada <= dia && dia < r.saida; }); }
    var noites = 0, html = '';
    for (var d = 1; d <= dias; d++) if (ocupado(iso(d))) noites++;

    for (var l = 0; l < linhas; l++) {
      var celulas = '', blocos = '';
      var d1 = Math.max(1, l * 7 - inicio + 1), d2 = Math.min(dias, l * 7 - inicio + 7);
      for (var c = 0; c < 7; c++) {
        var n = l * 7 + c - inicio + 1, col = ' style="grid-column:' + (c + 1) + '"';
        if (n < 1 || n > dias) { celulas += '<span class="cal__dia cal__dia--fora"' + col + '></span>'; continue; }
        var dia = iso(n), classes = 'cal__dia' + (dia < CC.HOJE ? ' cal__dia--passado' : dia === CC.HOJE ? ' cal__dia--hoje' : '');
        celulas += ocupado(dia) ? '<span class="' + classes + '"' + col + '><b>' + n + '</b></span>'
          : '<a class="' + classes + '"' + col + ' href="' + CC.url('gerenciador/reserva-nova.html?imovel=' + im.id + '&entrada=' + dia) + '" aria-label="' +
            CC.dataExtenso(dia) + (dia === CC.HOJE ? ', hoje' : '') + ', livre. Lançar reserva no ' + esc(im.apelido) + '"><b>' + n + '</b></a>';
      }
      doImovel.forEach(function (r) {
        var ultimaNoite = CC.somarDias(r.saida, -1);
        var a = r.entrada > iso(d1) ? r.entrada : iso(d1), b = ultimaNoite < iso(d2) ? ultimaNoite : iso(d2);
        if (a > b) return;
        var colA = (inicio + +a.slice(8) - 1) % 7 + 1, tam = +b.slice(8) - +a.slice(8) + 1, sit = U.reservaSituacao(r);
        blocos += '<a class="cal__bloco' + (r.id === nova ? ' cal__bloco--recem' : '') + (r.recebidaEm ? '' : ' cal__bloco--previsto') + (a > r.entrada ? ' cal__bloco--antes' : '') + (b < ultimaNoite ? ' cal__bloco--depois' : '') + (tam === 1 ? ' cal__bloco--um' : '') +
          '" style="grid-column:' + colA + ' / span ' + tam + '" href="' + CC.url('gerenciador/reserva.html?id=' + r.id + '&de=calendario') + '" aria-label="Reserva de ' + esc(r.hospede) + ', ' +
          CC.periodo(r.entrada, r.saida) + '. ' + esc(sit.texto) + '"><span>' + esc(r.hospede) + '</span></a>';
      });
      html += '<div class="cal__linha">' + celulas + blocos + '</div>';
    }

    var soma = doImovel.reduce(function (t, r) { return t + K.divisao(r).bruto; }, 0);
    var lista = doImovel.length ? '<details class="cal__lista"' + (listaAberta ? ' open' : '') + '><summary><span>' + CC.plural(doImovel.length, 'reserva', 'reservas') + ' em ' + CC.mesNome(mes) + '</span>' + CC.valor(soma) + CC.icone('seta', 16) + '</summary>' + U.lista(doImovel.map(function (r) {
      return U.linha({ href: CC.url('gerenciador/reserva.html?id=' + r.id + '&de=calendario'), titulo: r.hospede,
        detalhe: CC.periodo(r.entrada, r.saida) + ', ' + CC.plural(CC.noites(r.entrada, r.saida), 'noite', 'noites') + '. ' + r.canal,
        lado: r.recebidaEm ? CC.valor(K.divisao(r).bruto) : '<span class="previsto">' + CC.valor(K.divisao(r).bruto) + '</span>', situacao: U.reservaSituacao(r), recem: r.id === nova });
    })) + '</details>' : '<p class="apoio cal__livre">Nenhuma reserva em ' + CC.mesNome(mes) + '. Toque em um dia para lançar.</p>';

    return '<section class="cal' + (im.id === visto ? '' : ' cal--fora') + '" data-cal="' + im.id + '" id="cal-' + im.id + '" aria-label="' + esc(im.apelido) + ', ' + CC.mesNome(mes, true) + '"><div class="cal__cabeca">' + U.foto(im.id, null, true) + '<div><h2>' + esc(im.apelido) + '</h2><span>de ' + esc(G.dono(im).primeiro) + '. ' +
      (noites ? CC.plural(noites, 'noite ocupada', 'noites ocupadas') : 'Mês livre') + '</span></div></div>' +
      '<div class="cal__grade"><div class="cal__semana" aria-hidden="true"><span>dom</span><span>seg</span><span>ter</span><span>qua</span><span>qui</span><span>sex</span><span>sáb</span></div>' +
      html + '</div>' + lista + '</section>';
  }

  CC.conteudo('<div class="cal-topo">' + U.seletorMes({ mes: mes, meses: meses, nota: mes === atual ? 'Mês atual' : mes > atual ? 'Mês futuro' : 'Mês que passou' }) +
    '<p class="cal__legenda"><span><i></i>Recebida</span><span><i class="previsto"></i>Ainda não recebida</span></p></div>' +
    abas + '<div class="cal-grupo cal-grupo--' + Math.min(meus.length, 3) + '">' + meus.map(grade).join('') + '</div>');

  /* Trocar de imóvel: mostra o escolhido e guarda a escolha para o mês seguinte e para a volta. */
  var pagina = document.getElementById('pagina');
  pagina.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-ver]') : null;
    if (!b) return;
    var qual = b.getAttribute('data-ver');
    E.guardar('cal:imovel', qual);
    Array.prototype.forEach.call(pagina.querySelectorAll('[data-ver]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    Array.prototype.forEach.call(pagina.querySelectorAll('[data-cal]'), function (c) {
      var eEste = c.getAttribute('data-cal') === qual;
      c.classList.toggle('cal--fora', !eEste); c.classList.toggle('cal--entra', eEste);
    });
  });
})();
