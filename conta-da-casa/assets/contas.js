/* Conta da Casa: contas. Todo total da tela sai daqui.
   Regra do mês: a reserva conta no mês em que foi recebida. Se ainda não foi,
   é PREVISTA no mês da entrada e nunca soma como recebida. */
(function (g) {
  var CC = g.CC = g.CC || {};
  function c2(n) { return Math.round(n * 100) / 100; }
  function soma(lista, campo) { return c2(lista.reduce(function (t, o) { return t + (Number(o[campo]) || 0); }, 0)); }
  function dentro(ids) { return function (o) { return ids.indexOf(o.imovel) >= 0; }; }
  function ids(imoveis) { return imoveis.map(function (i) { return i.id || i; }); }

  var K = CC.contas = {
    recebida: function (r) { return !!r.recebidaEm && !r.cancelada; },
    mesDaReserva: function (r) { return CC.mesDe(r.recebidaEm || r.entrada); },

    /* Combinado do imóvel que vale numa data. Quando o dono muda a comissão ou encerra com quem cuida,
       o imóvel guarda em "anterior" o combinado antigo e até quando valeu: o que foi recebido antes
       dessa data continua na conta antiga. O novo vale do dia da mudança em diante. */
    acordo: function (im, data) {
      var a = im && im.anterior;
      return a && data && data < a.ate ? Object.assign({}, im, { adm: a.adm, comissao: a.comissao, limpezaCom: a.limpezaCom }) : im;
    },
    /* Campos para gravar no imóvel junto com a mudança de combinado. Só guarda o primeiro do dia. */
    guardarAcordo: function (im) {
      if (!im || !im.adm || (im.anterior && im.anterior.ate === CC.HOJE)) return {};
      return { anterior: { adm: im.adm, comissao: im.comissao, limpezaCom: im.limpezaCom || null, ate: CC.HOJE } };
    },

    /* Como o dinheiro de UMA reserva se divide. Aceita reserva pronta ou rascunho
       de formulário: { imovel, diarias, limpeza, taxa }. */
    divisao: function (r) {
      var im = K.acordo(CC.imovel(r.imovel) || {}, r.recebidaEm);
      var tem = !!im.adm;
      var pct = tem ? Number(im.comissao) || 0 : 0;
      var diarias = Number(r.diarias) || 0, limpeza = Number(r.limpeza) || 0, taxa = Number(r.taxa) || 0;
      var comissao = c2(diarias * pct / 100);
      var limpezaGer = tem && im.limpezaCom !== 'dono' ? limpeza : 0;
      var bruto = c2(diarias + limpeza);
      return { temGerenciador: tem, adm: im.adm || null, pct: pct, diarias: diarias, limpezaCobrada: limpeza, bruto: bruto,
        taxa: taxa, comissao: comissao, limpeza: limpezaGer,
        gerenciador: c2(comissao + limpezaGer),          // fica com quem administra
        dono: c2(bruto - taxa - comissao - limpezaGer) }; // vai para o dono
    },

    /* Resumo do que foi RECEBIDO e gasto no mês nos imóveis dados (ids ou objetos). */
    resumo: function (imoveis, mes, ger) {
      var b = CC.base(), meus = dentro(ids(imoveis));
      var reservas = b.reservas.filter(function (r) { return meus(r) && K.recebida(r) && K.mesDaReserva(r) === mes && (!ger || K.divisao(r).adm === ger); });
      var parcelas = b.parcelas.filter(function (p) { return meus(p) && p.recebidaEm && CC.mesDe(p.recebidaEm) === mes; });
      var despesas = b.despesas.filter(function (d) { return meus(d) && !d.cancelada && CC.mesDe(d.data) === mes; });
      var div = reservas.map(K.divisao);
      var s = {
        mes: mes, reservas: reservas, parcelas: parcelas, listaDespesas: despesas,
        diarias: soma(div, 'diarias'), limpezaCobrada: soma(div, 'limpezaCobrada'), aluguel: soma(parcelas, 'valor'),
        taxas: soma(div, 'taxa'), comissao: soma(div, 'comissao'), limpeza: soma(div, 'limpeza'),
        despesasGerenciador: soma(despesas.filter(function (d) { return d.pagaPor === 'gerenciador'; }), 'valor'),
        despesasDono: soma(despesas.filter(function (d) { return d.pagaPor !== 'gerenciador'; }), 'valor')
      };
      s.bruto = c2(s.diarias + s.limpezaCobrada);                 // reservas: diárias + limpeza
      s.recebido = c2(s.bruto + s.aluguel);                       // tudo o que entrou
      s.despesas = c2(s.despesasGerenciador + s.despesasDono);
      s.gerenciador = c2(s.comissao + s.limpeza);                 // fica com quem administra
      s.repasse = c2(s.bruto - s.taxas - s.comissao - s.limpeza - s.despesasGerenciador); // gerenciador entrega ao dono
      s.sobrou = c2(s.recebido - s.taxas - s.comissao - s.limpeza - s.despesas);          // fica para o dono
      s.vazio = !reservas.length && !parcelas.length && !despesas.length;
      return s;
    },

    /* Reservas ainda não recebidas com entrada no mês. Nunca entra em "recebido". */
    previsto: function (imoveis, mes) {
      var meus = dentro(ids(imoveis));
      var reservas = CC.base().reservas.filter(function (r) {
        return meus(r) && !r.cancelada && !r.recebidaEm && CC.mesDe(r.entrada) === mes;
      }).sort(function (a, b) { return a.entrada < b.entrada ? -1 : 1; });
      var div = reservas.map(K.divisao);
      return { mes: mes, reservas: reservas, bruto: soma(div, 'bruto'), taxas: soma(div, 'taxa'),
        comissao: soma(div, 'comissao'), limpeza: soma(div, 'limpeza'),
        gerenciador: soma(div, 'gerenciador'), liquido: soma(div, 'dono') };
    },

    imoveisDoDono: function (pessoa) { return CC.base().imoveis.filter(function (i) { return i.dono === pessoa && !i.encerrado; }); },
    /* Imóveis de outros donos que a pessoa administra. */
    imoveisDoGerenciador: function (pessoa) { return CC.base().imoveis.filter(function (i) { return i.adm === pessoa && !i.encerrado; }); },
    /* A agenda de quem cuida mostra só os imóveis de outros donos. Os próprios ficam na visão de dono. */
    imoveisDaAgenda: function (pessoa) { return K.imoveisDoGerenciador(pessoa); },
    /* Imóveis de um dono que o gerenciador cuida ou cuidou. Com mês, só os que ele cuidava naquele mês. */
    imoveisDoPar: function (ger, dono, mes) {
      return CC.base().imoveis.filter(function (i) {
        var a = i.anterior;
        return i.dono === dono && !i.encerrado && (i.adm === ger || (!!a && a.adm === ger && (!mes || mes <= CC.mesDe(a.ate))));
      });
    },

    /* Meses que têm dados nesses imóveis, do mais antigo ao atual. Nunca inventa mês. */
    meses: function (imoveis) {
      var b = CC.base(), meus = dentro(ids(imoveis)), tem = {};
      b.reservas.filter(meus).forEach(function (r) { if (!r.cancelada) tem[K.mesDaReserva(r)] = 1; });
      b.parcelas.filter(meus).forEach(function (p) { tem[CC.mesDe(p.recebidaEm || p.vencimento)] = 1; });
      b.despesas.filter(meus).forEach(function (d) { tem[CC.mesDe(d.data)] = 1; });
      return Object.keys(tem).filter(function (m) { return m <= CC.mesAtual(); }).sort();
    },

    /* Lançamentos do mês para listar: mais novo primeiro. valor já vem com sinal. */
    lancamentos: function (imoveis, mes) {
      var s = K.resumo(imoveis, mes), lista = [];
      function nome(id) { var i = CC.imovel(id); return i ? i.apelido : ''; }
      s.reservas.forEach(function (r) {
        lista.push({ tipo: 'reserva', id: r.id, data: r.recebidaEm, imovel: r.imovel, item: r,
          titulo: 'Reserva de ' + r.hospede, detalhe: nome(r.imovel) + ', ' + CC.periodo(r.entrada, r.saida) + ', ' + r.canal,
          valor: K.divisao(r).bruto });
      });
      s.parcelas.forEach(function (p) {
        lista.push({ tipo: 'parcela', id: p.id, data: p.recebidaEm, imovel: p.imovel, item: p,
          titulo: 'Aluguel de ' + CC.mesNome(CC.mesDe(p.vencimento)), detalhe: nome(p.imovel) + ', contrato anual', valor: p.valor });
      });
      s.listaDespesas.forEach(function (d) {
        lista.push({ tipo: 'despesa', id: d.id, data: d.data, imovel: d.imovel, item: d,
          titulo: d.descricao || d.categoria,
          detalhe: nome(d.imovel) + ', ' + (d.pagaPor === 'gerenciador' ? 'descontada do repasse' : 'paga pelo dono'),
          valor: -d.valor });
      });
      return lista.sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
    },

    /* Carteira do dono no mês: total, previsto, cada imóvel e o mês anterior (só se tiver dados). */
    carteira: function (dono, mes) {
      var imoveis = K.imoveisDoDono(dono), meses = K.meses(imoveis);
      var antes = meses.filter(function (m) { return m < mes; }).pop() || null;
      return {
        mes: mes, meses: meses, imoveis: imoveis, emAndamento: mes === CC.mesAtual(),
        total: K.resumo(imoveis, mes),
        previsto: K.previsto(imoveis, mes),
        porImovel: imoveis.map(function (i) {
          return { imovel: i, resumo: K.resumo([i], mes), previsto: K.previsto([i], mes) };
        }),
        anterior: antes ? { mes: antes, resumo: K.resumo(imoveis, antes) } : null,
        lancamentos: K.lancamentos(imoveis, mes)
      };
    },

    /* O que o gerenciador ganha no mês com os imóveis que administra. */
    ganhos: function (gerenciador, mes) {
      var atuais = K.imoveisDoGerenciador(gerenciador);
      var todos = CC.base().imoveis.filter(function (i) { return !i.encerrado && (i.adm === gerenciador || (i.anterior && i.anterior.adm === gerenciador)); });
      var s = K.resumo(todos, mes, gerenciador), p = K.previsto(atuais, mes);
      return { mes: mes, comissao: s.comissao, limpeza: s.limpeza, total: s.gerenciador,
        previstoComissao: p.comissao, previstoTotal: p.gerenciador };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
