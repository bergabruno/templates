/* Fechamento do mês visto pelo dono: por imóvel e por reserva, com cada número aberto.
   Conferir só aparece depois que quem cuida envia. Depois de conferido, marcar o repasse recebido. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: 'fechamentos', titulo: 'Fechamento', voltar: { href: 'dono/fechamentos.html', rotulo: 'Fechamentos' } });
  var eu = ctx.pessoa, id = CC.parametro('id');
  var menos = { sinal: '-', classe: 'valor--saida' };

  function imovelHtml(x, f) {
    var s = x.resumo, im = x.imovel;
    var reservas = x.reservas.length ? U.tabela({
      legenda: 'Reservas recebidas em ' + CC.mesNome(f.mes),
      colunas: [{ rotulo: 'Reserva' }, { rotulo: 'Hóspede pagou', num: true }, { rotulo: 'Taxa', num: true }, { rotulo: 'Comissão', num: true }, { rotulo: 'Limpeza', num: true }, { rotulo: 'Para você', num: true }],
      linhas: x.reservas.map(function (y) {
        var r = y.reserva, d = y.divisao;
        return ['<a href="' + CC.url('dono/reserva.html?id=' + r.id) + '">' + esc(r.hospede) + '</a><small class="sem-quebra" style="display:block;color:var(--tinta-2)">' + esc(CC.periodo(r.entrada, r.saida) + ', ' + r.canal) + '</small>',
          CC.valor(d.bruto), d.taxa ? CC.valor(d.taxa, menos) : 'sem taxa', CC.valor(d.comissao, menos),
          d.limpeza ? CC.valor(d.limpeza, menos) : 'sem', '<b>' + CC.valor(d.dono) + '</b>'];
      })
    }) : '<p class="apoio">Nenhuma reserva recebida em ' + CC.mesNome(f.mes) + '.</p>';
    var despesas = x.despesas.length ? '<h3 style="margin:20px 0 4px">Despesas descontadas</h3>' + U.lista(x.despesas.map(function (d) {
      return U.lancamento({ data: d.data, titulo: d.descricao || d.categoria, detalhe: d.categoria + ', paga por ' + f.gerenciador.primeiro, valor: -d.valor, href: CC.url('dono/despesa.html?id=' + d.id) });
    })) : '';
    return '<section class="bloco"><div class="secao__cabeca"><h2 class="com-foto">' + U.foto(im.id, null, true) + '<span>' + esc(im.apelido) + '</span></h2><a class="secao__acao" href="' + CC.url('dono/imovel.html?id=' + im.id + '&mes=' + f.mes) + '">Ver o imóvel</a></div>' +
      reservas + despesas + '<h3 style="margin:20px 0 4px">Conta do ' + esc(im.apelido) + '</h3>' + U.extratoRepasse(s, { compacto: true, total: 'Repasse do ' + im.apelido }) + '</section>';
  }

  /* novo: o passo que acabou de ser dado ('conferido', 'repasse') ou 'comentario'. O que estava digitado no comentário fica. */
  function desenhar(novo) {
    var repor = novo && novo !== 'comentario' ? F.lembrar(document.getElementById('pagina')) : null;
    var f = K.fechamento(id);
    if (!f || f.dono.id !== eu.id) {
      CC.conteudo(U.naoAchado({ titulo: 'Não encontramos este fechamento', voltar: { rotulo: 'Ver os fechamentos', href: CC.url('dono/fechamentos.html') } }));
      return;
    }
    var ger = f.gerenciador.primeiro, mes = CC.mesNome(f.mes), e = f.estado;
    CC.titulo('Fechamento de ' + mes, 'De ' + f.gerenciador.nome + ', ' + f.imoveis.map(function (x) { return x.imovel.apelido; }).join(' e ') + '.');

    var avisos = {
      aberto: U.aviso({ tipo: 'neutro', titulo: CC.mesTitulo(f.mes) + ' ainda está em andamento', texto: 'Estes são os números até hoje. O fechamento chega depois que o mês terminar.' }),
      a_enviar: U.aviso({ titulo: ger + ' ainda não enviou este fechamento', texto: 'Os números abaixo são uma prévia e podem mudar. Quando ' + ger + ' enviar, você confere e comenta aqui.' }),
      enviado: U.aviso({ tipo: 'ok', titulo: 'Chegou em ' + CC.data(f.enviadoEm) + '. Falta você conferir', texto: 'Veja cada imóvel e cada reserva. Se estiver tudo certo, confira. Se não, escreva um comentário para ' + ger + '.' }),
      conferido: U.aviso({ tipo: 'ok', titulo: 'Conferido em ' + CC.data(f.conferidoEm) + '. Falta o repasse', texto: ger + ' faz o repasse até ' + CC.data(f.prazoRepasse) + '. Quando o dinheiro cair na sua conta, marque aqui.' }),
      repassado: U.aviso({ tipo: 'ok', titulo: 'Repasse recebido em ' + CC.data(f.repasseEm), texto: 'Mês encerrado. Nada mais a fazer neste fechamento.' })
    };
    var botoes = e === 'enviado' ? '<button type="button" class="botao botao--principal" data-conferir>Conferir fechamento</button>'
      : e === 'conferido' ? '<button type="button" class="botao botao--principal" data-repasse>Marcar repasse recebido</button>' : '';
    var rotulo = { aberto: 'Repasse até agora em ', a_enviar: 'Prévia do repasse de ', enviado: 'Repasse de ', conferido: 'Repasse a receber de ', repassado: 'Repasse recebido de ' }[e] + mes;

    var topo = '<div class="pilha ordem-1">' + (e === 'aberto' ? '' : U.trilha(f, 'dono', novo)) + avisos[e] + (botoes ? '<div class="acoes acoes--bloco">' + botoes + '</div>' : '') + '</div>';
    var total = '<section class="pilha ordem-2" aria-label="Total do fechamento">' +
      U.heroi({ rotulo: rotulo, valor: f.total.repasse, nota: 'De ' + CC.valor(f.total.bruto) + ' pagos pelos hóspedes em ' + CC.plural(f.total.reservas.length, 'reserva', 'reservas') + '.' }) +
      '<div class="bloco">' + U.extratoRepasse(f.total, { total: 'Repasse para você' }) +
      '<p class="legenda" style="margin-top:12px">Comissão de ' + f.vinculo.comissao + '% só sobre as diárias. Despesas pagas por você não entram no repasse.</p></div></section>';
    var porImovel = '<div class="pilha-g ordem-3"><h2>Imóvel por imóvel</h2>' + f.imoveis.map(function (x) { return imovelHtml(x, f); }).join('') + '</div>';

    var podeComentar = e === 'enviado' || e === 'conferido' || e === 'repassado';
    var comentarios = podeComentar || f.comentarios.length ? '<div class="ordem-4">' + U.secao('Comentários',
      (f.comentarios.length ? '<ul class="lista lista--fechada">' + f.comentarios.map(function (c, i) {
        var p = CC.pessoa(c.de), chegou = novo === 'comentario' && i === f.comentarios.length - 1;
        return '<li><div class="linha linha--parada' + (chegou ? ' recem' : '') + '"><span class="linha__corpo"><span class="linha__titulo">' + esc(c.texto) + '</span><span class="linha__detalhe">' +
          esc((p && p.id !== eu.id ? p.primeiro : 'Você') + ', ' + CC.data(c.em)) + '</span></span></div></li>';
      }).join('') + '</ul>' : '<p class="apoio">Nenhum comentário. Se algum número parecer errado, escreva aqui.</p>') +
      (podeComentar ? '<form class="form" id="f" style="margin-top:16px">' + F.campo({ nome: 'comentario', rotulo: 'Comentário para ' + ger, tipo: 'area', atributos: 'maxlength="280"' }) +
        '<div class="form__acoes"><button class="botao" type="submit">Enviar comentário</button></div></form>' : '')) + '</div>' : '';

    var fatos = '<div class="ordem-5">' + U.secao('Quem cuida', U.lista([U.linha({ href: CC.url('dono/gerenciadores.html?id=' + f.vinculo.id), titulo: f.gerenciador.nome,
      detalhe: 'Comissão de ' + f.vinculo.comissao + '% das diárias, repasse até o dia ' + f.vinculo.diaRepasse })], 'fechada')) + '</div>';
    var historico = e === 'aberto' ? '' : '<div class="ordem-6">' + U.secao('Histórico', U.historico(CC.historicoDe('fechamentos', f.id))) + '</div>';

    var el = CC.conteudo('<div class="ordenada"><div class="colunas"><div>' + topo + total + '</div><aside>' + comentarios + fatos + historico + '</aside></div>' + porImovel + '</div>');
    if (repor) repor();

    var form = el.querySelector('#f');
    if (form) F.ligar(form, { comentario: { obrigatorio: 'Escreva o comentário antes de enviar.' } }, function (v) {
      E.comentarFechamento(f.id, v.comentario); desenhar('comentario'); CC.avisar('Comentário enviado para ' + ger);
    });
    var conferir = el.querySelector('[data-conferir]'), repasse = el.querySelector('[data-repasse]');
    if (conferir) conferir.addEventListener('click', function () {
      CC.confirmar({ titulo: 'Conferir o fechamento de ' + mes + '?', texto: 'Você confirma que o repasse de ' + CC.dinheiro(f.total.repasse) + ' está certo. ' + ger + ' fica sabendo.', confirmar: 'Conferir' }).then(function (sim) {
        if (!sim) return;
        E.conferirFechamento(f.id); desenhar('conferido'); CC.avisar('Fechamento conferido');
      });
    });
    if (repasse) repasse.addEventListener('click', function () {
      CC.confirmar({ titulo: 'O repasse caiu na sua conta?', texto: 'Marque só depois de ver os ' + CC.dinheiro(f.total.repasse) + ' no banco. Isso encerra ' + mes + '.', confirmar: 'Já recebi' }).then(function (sim) {
        if (!sim) return;
        E.receberRepasse(f.id); desenhar('repasse'); CC.avisar('Repasse marcado como recebido');
      });
    });
  }
  desenhar();
})();
