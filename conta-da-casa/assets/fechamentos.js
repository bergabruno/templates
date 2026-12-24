/* Conta da Casa: fechamentos, agenda e alertas. Continua CC.contas. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var K = CC.contas;
  var TEXTOS = {
    aberto: { tipo: 'neutro', dono: 'Mês em andamento', gerenciador: 'Mês em andamento' },
    a_enviar: { tipo: 'atencao', dono: 'Ainda não enviado', gerenciador: 'Pronto para enviar' },
    enviado: { tipo: 'atencao', dono: 'Chegou. Falta conferir', gerenciador: 'Enviado. Aguardando conferência' },
    conferido: { tipo: 'ok', dono: 'Conferido. Falta o repasse', gerenciador: 'Conferido. Falta o repasse' },
    repassado: { tipo: 'ok', dono: 'Repasse recebido', gerenciador: 'Repasse recebido pelo dono' }
  };
  function unicos(lista) { return lista.filter(function (x, i) { return lista.indexOf(x) === i; }); }

  K.idFechamento = function (mes, gerenciador, dono) { return mes + '-' + gerenciador + '-' + dono; };

  /* Fechamento completo de um mês, de um gerenciador para um dono. null se não existir. */
  K.fechamento = function (id) {
    var m = /^(\d{4}-\d{2})-([a-z0-9]+)-([a-z0-9]+)$/.exec(id || '');
    if (!m) return null;
    var mes = m[1], ger = m[2], dono = m[3];
    var imoveis = K.imoveisDoPar(ger, dono, mes);
    if (!imoveis.length || !CC.pessoa(ger) || !CC.pessoa(dono)) return null;
    var marcas = CC.estado.fechamento(id);
    var vinculo = CC.base().vinculos.filter(function (v) { return v.dono === dono && v.gerenciador === ger; })[0] || {};
    /* A comissão mostrada é a que valia no mês, mesmo que o combinado tenha mudado depois. */
    var naEpoca = K.acordo(imoveis[0], mes + '-01');
    if (naEpoca.adm === ger) vinculo = Object.assign({}, vinculo, { comissao: naEpoca.comissao });
    var dia = ('0' + (vinculo.diaRepasse || 10)).slice(-2);
    var estado = mes >= CC.mesAtual() ? 'aberto' : marcas.repasseEm ? 'repassado' :
      marcas.conferidoEm ? 'conferido' : marcas.enviadoEm ? 'enviado' : 'a_enviar';
    return {
      id: id, mes: mes, gerenciador: CC.pessoa(ger), dono: CC.pessoa(dono), vinculo: vinculo,
      estado: estado, enviadoEm: marcas.enviadoEm, conferidoEm: marcas.conferidoEm, repasseEm: marcas.repasseEm,
      comentarios: marcas.comentarios, marcas: marcas.marcas, prazoRepasse: CC.mesVizinho(mes, 1) + '-' + dia,
      total: K.resumo(imoveis, mes, ger),
      imoveis: imoveis.map(function (i) {
        var s = K.resumo([i], mes, ger);
        return { imovel: i, resumo: s,
          reservas: s.reservas.map(function (r) { return { reserva: r, divisao: K.divisao(r) }; }),
          despesas: s.listaDespesas.filter(function (d) { return d.pagaPor === 'gerenciador'; }) };
      })
    };
  };

  /* { texto, tipo } da situação, na voz de quem vê: 'dono' ou 'gerenciador'. */
  K.estadoTexto = function (fechamento, visao) {
    var t = TEXTOS[fechamento.estado];
    return { tipo: t.tipo, texto: t[visao === 'dono' ? 'dono' : 'gerenciador'] };
  };

  /* Pares gerenciador e dono, de hoje e de combinados que já mudaram ou acabaram. */
  function pares() {
    var visto = {}, lista = [];
    CC.base().imoveis.forEach(function (i) {
      if (i.encerrado) return;
      [i.adm, i.anterior && i.anterior.adm].forEach(function (ger) {
        if (ger && !visto[ger + '|' + i.dono]) { visto[ger + '|' + i.dono] = 1; lista.push({ ger: ger, dono: i.dono }); }
      });
    });
    return lista;
  }
  function listar(pares) {
    var lista = [];
    pares.forEach(function (par) {
      var imoveis = K.imoveisDoPar(par.ger, par.dono);
      K.meses(imoveis).forEach(function (mes) {
        var f = K.fechamento(K.idFechamento(mes, par.ger, par.dono));
        if (f) lista.push(f);
      });
    });
    return lista.sort(function (a, b) { return a.mes < b.mes ? 1 : a.mes > b.mes ? -1 : a.dono.nome < b.dono.nome ? -1 : 1; });
  }
  /* Fechamentos que o gerenciador faz: mês mais novo primeiro, um por dono. */
  K.fechamentosDoGerenciador = function (ger) {
    return listar(pares().filter(function (p) { return p.ger === ger; }));
  };
  /* Fechamentos que o dono recebe. */
  K.fechamentosDoDono = function (dono) {
    return listar(pares().filter(function (p) { return p.dono === dono; }));
  };
  K.donosDoGerenciador = function (ger) { return unicos(K.imoveisDoGerenciador(ger).map(function (i) { return i.dono; })); };
  K.gerenciadoresDoDono = function (dono) {
    return unicos(K.imoveisDoDono(dono).map(function (i) { return i.adm; }).filter(Boolean));
  };

  /* Alertas de repetição: mesmo item, mesmo imóvel, 3 vezes ou mais em 90 dias. */
  K.alertas = function (imoveis) {
    var meus = imoveis.map(function (i) { return i.id || i; }), grupos = {}, desde = CC.somarDias(CC.HOJE, -90);
    CC.base().ocorrencias.forEach(function (o) {
      if (meus.indexOf(o.imovel) < 0 || o.data < desde || o.data > CC.HOJE) return;
      var k = o.imovel + '|' + String(o.item).toLowerCase();
      (grupos[k] = grupos[k] || []).push(o);
    });
    return Object.keys(grupos).filter(function (k) { return grupos[k].length >= 3; }).map(function (k) {
      var lista = grupos[k].sort(function (a, b) { return a.data < b.data ? -1 : 1; });
      var im = CC.imovel(lista[0].imovel), item = String(lista[0].item).toLowerCase();
      return { imovel: im, item: lista[0].item, vezes: lista.length, ocorrencias: lista, ultima: lista[lista.length - 1],
        texto: (/a$/.test(item) ? 'A ' : 'O ') + item + ' do ' + im.apelido + ' quebrou ' + lista.length + ' vezes em 90 dias' };
    });
  };

  /* Datas ocupadas: reservas do imóvel que batem com o período (a saída de uma pode ser a entrada da outra).
     menosId: a própria reserva, ao editar. Devolve a lista (vazia se está livre ou se faltam dados). */
  K.conflitos = function (imovelId, entrada, saida, menosId) {
    if (!imovelId || !entrada || !saida || saida <= entrada) return [];
    return CC.base().reservas.filter(function (r) {
      return r.imovel === imovelId && !r.cancelada && r.id !== menosId && entrada < r.saida && saida > r.entrada;
    });
  };

  /* Reservas com entrada até hoje e ainda sem recebimento. */
  K.aReceber = function (imoveis) {
    var meus = imoveis.map(function (i) { return i.id || i; });
    return CC.base().reservas.filter(function (r) {
      return meus.indexOf(r.imovel) >= 0 && !r.cancelada && !r.recebidaEm && r.entrada <= CC.HOJE;
    });
  };

  /* Agenda de quem opera: hoje e os próximos dias (padrão 21).
     Devolve { hoje: [evento], proximos: [{ data, eventos }] }.
     evento: { tipo: 'entrada' | 'saida' | 'hospedado' | 'repasse', data, reserva?, imovel?, fechamento? } */
  K.agenda = function (pessoa, dias) {
    var imoveis = K.imoveisDaAgenda(pessoa), meus = imoveis.map(function (i) { return i.id; });
    var fim = CC.somarDias(CC.HOJE, dias || 21), hoje = [], futuros = {};
    function por(data, ev) {
      ev.data = data;
      if (data === CC.HOJE) hoje.push(ev);
      else if (data > CC.HOJE && data <= fim) (futuros[data] = futuros[data] || []).push(ev);
    }
    CC.base().reservas.forEach(function (r) {
      if (meus.indexOf(r.imovel) < 0 || r.cancelada) return;
      var im = CC.imovel(r.imovel);
      por(r.saida, { tipo: 'saida', reserva: r, imovel: im });
      por(r.entrada, { tipo: 'entrada', reserva: r, imovel: im });
      if (r.entrada < CC.HOJE && r.saida > CC.HOJE) hoje.push({ tipo: 'hospedado', data: CC.HOJE, reserva: r, imovel: im });
    });
    K.fechamentosDoGerenciador(pessoa).forEach(function (f) {
      if (f.estado !== 'aberto' && f.estado !== 'repassado') por(f.prazoRepasse, { tipo: 'repasse', fechamento: f });
    });
    var ordem = { saida: 0, entrada: 1, hospedado: 2, repasse: 3 };
    function ordenar(l) { return l.sort(function (a, b) { return ordem[a.tipo] - ordem[b.tipo]; }); }
    return { imoveis: imoveis, hoje: ordenar(hoje),
      proximos: Object.keys(futuros).sort().map(function (d) { return { data: d, eventos: ordenar(futuros[d]) }; }) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
