/* O que as páginas do gerenciador, de quem é os dois e do link do fechamento usam em comum. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, esc = CC.esc;

  var G = CC.ger = {
    /* Imóveis de outros donos que a pessoa administra. */
    meus: function (eu) { return K.imoveisDoGerenciador(eu.id); },
    dono: function (im) { return CC.pessoa(im.dono) || { id: im.dono, nome: 'o dono', primeiro: 'o dono' }; },
    /* O combinado entre quem cuida e o dono do imóvel. */
    vinculo: function (im) {
      return CC.base().vinculos.filter(function (v) { return v.dono === im.dono && v.gerenciador === im.adm; })[0] || { limiteGasto: 300, diaRepasse: 10, comissao: im.comissao };
    },
    elo: function (href, rotulo) { return '<a class="elo" href="' + CC.url(href) + '">' + esc(rotulo) + '</a>'; },
    cuida: function (eu, imovelId) { return G.meus(eu).some(function (i) { return i.id === imovelId; }); },

    /* Link aberto direto: quem vê passa a ser quem cuida do imóvel do item.
       Imóvel próprio, sem gerenciador, abre na visão de dono. Chame antes de CC.pagina. */
    assumir: function (item, paginaDono) {
      var im = item && CC.imovel(item.imovel), atual = E.ler().pessoa;
      if (!im) return false;
      if (!im.adm) {
        var d = CC.pessoa(im.dono);
        if (!d || !paginaDono) return false;
        E.definirPessoa(d.id, 'dono');
        CC.irCom(paginaDono, im.apelido + ' é um imóvel próprio. Aberto na visão de quem é dono.');
        return true;
      }
      if (im.adm !== atual && CC.pessoa(im.adm)) E.definirPessoa(im.adm, 'gerenciador');
      return false;
    },

    opcoesImovel: function (imoveis) {
      return imoveis.map(function (i) { return { valor: i.id, rotulo: i.apelido + ', de ' + G.dono(i).primeiro }; });
    },
    semImoveis: function (oQue) {
      return U.vazio({ titulo: 'Primeiro, aceite um convite', texto: 'Para ' + oQue + ', você precisa cuidar de pelo menos um imóvel. O dono envia o convite pelo WhatsApp.',
        acao: { rotulo: 'Abrir um convite', href: CC.url('gerenciador/convite.html') } });
    },

    /* Histórico com a primeira frase em destaque e o resto como nota. */
    historico: function (tipo, id) {
      return U.historico(CC.historicoDe(tipo, id).map(function (h) {
        var p = String(h.texto).split('\n');
        return { em: h.em, quem: h.quem, texto: p[0], nota: p.slice(1).join(' ') || h.nota };
      }));
    },

    /* Fechamento em que o lançamento entra, ou null. */
    fechamentoDe: function (imovel, mes) {
      return imovel && imovel.adm ? K.fechamento(K.idFechamento(mes, imovel.adm, imovel.dono)) : null;
    },
    jaEnviado: function (f) { return !!f && ['enviado', 'conferido', 'repassado'].indexOf(f.estado) >= 0; },
    linkFechar: function (f) { return CC.url('gerenciador/fechar.html?dono=' + f.dono.id + '&mes=' + f.mes); },

    /* Situação do fechamento na voz de quem cuida. Antes do envio, conta os imóveis já conferidos:
       só vira "Pronto para enviar" com todos marcados. As marcas ficam em f.marcas. */
    conferidos: function (f) { return f.imoveis.filter(function (x) { return f.marcas && f.marcas[x.imovel.id]; }).length; },
    situacaoFechamento: function (f) {
      if (f.estado !== 'a_enviar') return K.estadoTexto(f, 'gerenciador');
      var n = G.conferidos(f), t = f.imoveis.length;
      if (n >= t) return { tipo: 'atencao', texto: 'Pronto para enviar' };
      return { tipo: 'atencao', texto: n ? n + ' de ' + t + ' conferidos' : 'Falta conferir' };
    },

    /* novo: true destaca o comentário que acabou de chegar. */
    comentarios: function (f, vazio, novo) {
      if (!f.comentarios.length) return '<p class="apoio">' + vazio + '</p>';
      return '<ul class="comentarios">' + f.comentarios.map(function (c, i) {
        var p = CC.pessoa(c.de);
        return '<li' + (novo && i === f.comentarios.length - 1 ? ' class="recem"' : '') + '>' + esc(c.texto) + '<small>' + (p ? esc(p.nome) + ', ' : '') + (c.em === CC.HOJE ? 'hoje, ' : '') + CC.data(c.em) + '</small></li>';
      }).join('') + '</ul>';
    },

    /* Número para campo de dinheiro: 1200 vira "1.200,00". */
    campoValor: function (n) { return n ? CC.dinheiro(n).replace(/^R\$\s*/, '').replace(/^R\$\u00a0/, '') : ''; },
    /* Lê o campo de dinheiro enquanto a pessoa digita: vazio ou inválido vira 0. */
    numero: function (texto) { var n = CC.lerDinheiro(texto); return isNaN(n) ? 0 : n; }
  };
})();
