/* Fechar o mês de um dono: conferir os itens de cada imóvel, ver o que falta e enviar pelo WhatsApp.
   O imóvel conferido recolhe em uma linha (nome, valor e visto) e pode ser reaberto. As marcas ficam no fechamento. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: 'fechamentos', titulo: 'Fechamento', voltar: { href: 'gerenciador/fechamentos.html', rotulo: 'Fechamentos' } });
  var eu = ctx.pessoa, donos = K.donosDoGerenciador(eu.id);
  var passados = K.fechamentosDoGerenciador(eu.id);
  if (!donos.length && !passados.length) { CC.conteudo(G.semImoveis('fechar o mês')); return; }

  var donoId = CC.parametro('dono') || donos[0] || passados[0].dono.id;
  var doDono = K.imoveisDoPar(eu.id, donoId);
  var meses = K.meses(doDono), pedido = CC.parametro('mes');
  var fechados = meses.filter(function (m) { return m < CC.mesAtual(); });
  var mes = pedido || fechados[fechados.length - 1] || meses[meses.length - 1];
  var id = K.idFechamento(mes, eu.id, donoId);
  if (!doDono.length || meses.indexOf(mes) < 0 || !K.fechamento(id)) {
    CC.conteudo(U.naoAchado({ titulo: 'Não encontramos este fechamento', texto: doDono.length && !meses.length ? 'Ainda não há nenhum mês com lançamentos para este dono.' : 'O endereço pode estar incompleto, ou este mês não tem lançamentos.',
      voltar: { rotulo: 'Ver os fechamentos', href: CC.url('gerenciador/fechamentos.html') } }));
    return;
  }
  CC.acoes(U.seletorMes({ mes: mes, meses: meses }));
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Cabeça do imóvel. Conferido, o nome vira o botão que reabre os itens. */
  function cabeca(x, marcado, aberto, conferivel) {
    var im = x.imovel, nome = esc(im.apelido);
    return (conferivel ? '<span class="confere__visto" aria-hidden="true">' + CC.icone('ok', 12) + '</span>' : '') +
      '<h2 class="com-foto">' + U.foto(im.id, null, true) + (conferivel && marcado ? '<button type="button" class="confere__abre" data-abre="' + im.id + '" aria-expanded="' + (aberto ? 'true' : 'false') + '" aria-controls="itens-' + im.id + '">' +
        nome + '<span class="so-leitor">, conferido. ' + (aberto ? 'Recolher' : 'Ver') + ' os itens</span></button>' : '<span>' + nome + '</span>') + '</h2>' +
      '<span class="confere__valor">' + CC.valor(x.resumo.repasse) + '<small>repasse</small></span>' +
      (conferivel && marcado ? '<span class="confere__seta" aria-hidden="true">' + CC.icone('seta', 16) + '</span>' : '');
  }

  function bloco(x, f) {
    var im = x.imovel, aEnviar = f.estado === 'a_enviar', marcado = aEnviar && !!f.marcas[im.id];
    var itens = x.reservas.map(function (y) {
      var r = y.reserva;
      return U.lancamento({ data: r.recebidaEm, titulo: 'Reserva de ' + r.hospede, detalhe: CC.periodo(r.entrada, r.saida) + ', ' + r.canal, valor: y.divisao.bruto,
        href: CC.url('gerenciador/reserva.html?id=' + r.id) });
    }).concat(x.despesas.map(function (d) {
      return U.lancamento({ data: d.data, titulo: d.descricao || d.categoria, detalhe: 'Despesa paga por você', valor: -d.valor, href: CC.url('gerenciador/despesa.html?id=' + d.id), recem: CC.recem('despesas', d.id) });
    }));
    return '<section class="bloco confere' + (marcado ? ' confere--feito' : '') + (aEnviar ? '' : ' confere--simples') + '" data-imovel="' + im.id + '">' +
      '<div class="confere__cabeca">' + cabeca(x, marcado, false, aEnviar) + '</div>' +
      '<div class="confere__corpo" id="itens-' + im.id + '"><div class="confere__dentro">' +
      (itens.length ? U.lista(itens) + U.extratoRepasse(x.resumo, { total: 'Repasse do ' + im.apelido, compacto: true })
        : '<p class="apoio">Nenhuma reserva recebida nem despesa em ' + CC.mesNome(mes) + '. Entra no fechamento com zero.</p>') +
      (aEnviar ? '<div class="opcoes"><div><input type="checkbox" id="c-' + im.id + '" data-conferi="' + im.id + '"' + (marcado ? ' checked' : '') + '>' +
        '<label for="c-' + im.id + '">Conferi os itens do ' + esc(im.apelido) + '</label></div></div>' : '') + '</div></div></section>';
  }

  /* Bloco do envio: quantos imóveis já foram conferidos, o que falta e o botão da vez. */
  function envio(f, novo) {
    var dono = f.dono, total = f.imoveis.length;
    var falta = f.imoveis.filter(function (x) { return !f.marcas[x.imovel.id]; }), feitos = total - falta.length;
    var semReceber = K.previsto(doDono, mes).reservas;
    var fora = semReceber.map(function (r) {
      return '<li><a href="' + CC.url('gerenciador/reserva.html?id=' + r.id) + '">Reserva de ' + esc(r.hospede) + '</a> no ' + esc(CC.imovel(r.imovel).apelido) + ', ' + CC.periodo(r.entrada, r.saida) +
        ': ainda sem recebimento. Fica fora deste fechamento.</li>';
    });
    if (f.estado === 'aberto') return '<h2>Envio</h2>' + (fora.length ? '<ul class="pendencias">' + fora.join('') + '</ul>' : '') +
      U.aviso({ tipo: 'neutro', titulo: CC.mesTitulo(mes) + ' ainda está em andamento', texto: 'Esta é a parcial até hoje. O envio abre quando o mês terminar.' });
    var pend = falta.map(function (x) { return '<li><a href="#c-' + x.imovel.id + '" data-ir="' + x.imovel.id + '">Conferir o ' + esc(x.imovel.apelido) + '</a></li>'; }).concat(fora);
    return '<h2>Envio</h2>' +
      '<div><p class="progresso__texto"><b>' + feitos + ' de ' + total + '</b> ' + (total === 1 ? 'imóvel conferido' : 'imóveis conferidos') + '</p>' +
      '<div class="progresso" aria-hidden="true">' + f.imoveis.map(function (x) {
        return '<i class="' + (f.marcas[x.imovel.id] ? 'cheio' : '') + (novo === x.imovel.id ? ' agora' : '') + '"></i>';
      }).join('') + '</div></div>' +
      (pend.length ? '<div><p class="envio__falta">' + (falta.length ? 'O que falta' : 'Atenção') + '</p><ul class="pendencias">' + pend.join('') + '</ul></div>' : '') +
      (falta.length ? '<button type="button" class="botao botao--principal botao--bloco" data-ir="' + falta[0].imovel.id + '">Conferir o que falta (' + falta.length + ')</button>' +
          '<p class="legenda">O envio pelo WhatsApp abre quando ' + (total === 1 ? 'o imóvel estiver conferido' : 'os ' + total + ' imóveis estiverem conferidos') + '.</p>'
        : '<button type="button" class="botao botao--principal botao--bloco" data-enviar>' + CC.icone('mensagem', 20) + 'Enviar pelo WhatsApp</button>' +
          '<p class="legenda">' + esc(dono.primeiro) + ' recebe o link, confere e comenta sem instalar nada. Repasse até ' + CC.data(f.prazoRepasse) + '.</p>');
  }

  function andamento(f, novo) {
    var dono = f.dono, fora = K.previsto(doDono, mes).reservas.length;
    return '<h2>Andamento</h2>' + U.trilha(f, 'gerenciador', novo) +
      '<p class="apoio">' + (f.estado === 'repassado' ? esc(dono.primeiro) + ' marcou o repasse como recebido em ' + CC.data(f.repasseEm) + '. Mês encerrado.'
        : f.estado === 'conferido' ? esc(dono.primeiro) + ' conferiu. Faça o repasse até ' + CC.data(f.prazoRepasse) + '. É ' + esc(dono.primeiro) + ' quem marca quando receber.'
          : 'Aguardando ' + esc(dono.primeiro) + ' conferir. Repasse até ' + CC.data(f.prazoRepasse) + '.') +
      (fora ? ' ' + (fora === 1 ? 'Uma reserva sem recebimento ficou' : fora + ' reservas sem recebimento ficaram') + ' fora.' : '') + '</p>' +
      '<div class="acoes"><a class="botao" href="' + CC.textos.linkFechamento(f) + '">Ver como ' + esc(dono.primeiro) + ' vê</a>' +
      '<button type="button" class="botao botao--texto" data-reenviar>Ver a mensagem enviada</button></div>';
  }

  function desenhar(novo) {
    var f = K.fechamento(id), dono = f.dono, sit = G.situacaoFechamento(f);
    var aEnviar = f.estado === 'a_enviar', enviado = G.jaEnviado(f);
    CC.titulo('Fechamento de ' + CC.mesNome(mes), 'Para ' + dono.nome + '. ' + f.imoveis.map(function (x) { return x.imovel.apelido; }).join(' e ') + '.');

    var lado = '<div class="bloco bloco--destaque pilha ' + (enviado ? 'sobe' : 'envio') + '" data-envio>' + (enviado ? andamento(f, novo) : envio(f)) + '</div>' +
      (enviado ? '<div class="bloco sobe"><h2>Comentários de ' + esc(dono.primeiro) + '</h2>' + G.comentarios(f, 'Nenhum comentário até agora.') + '</div>' : '') +
      '<div class="bloco"><h2>Total do fechamento</h2>' + U.extratoRepasse(f.total, { total: 'Repasse para ' + dono.primeiro }) +
      '<p class="legenda fechar__fica">Fica com você: ' + CC.dinheiro(f.total.gerenciador) + ' de comissão e limpeza' +
      (f.total.despesasGerenciador ? ', mais ' + CC.dinheiro(f.total.despesasGerenciador) + ' de volta pelas despesas que pagou' : '') + '.</p></div>' +
      U.secao('Histórico', G.historico('fechamentos', id));

    var pagina = CC.conteudo('<div class="colunas fechar' + (enviado ? ' fechar--enviado' : '') + '"><div class="pilha-g">' +
      U.heroi({ rotulo: 'Repasse para ' + dono.primeiro, valor: f.total.repasse, nota: '<span data-sit>' + U.situacao(sit.tipo, sit.texto, novo === 'enviado') + '</span>' }) +
      (aEnviar ? '<p class="apoio fechar__guia">Confira os itens de cada imóvel e marque. O conferido recolhe, e você reabre tocando no nome.</p>' : '') +
      f.imoveis.map(function (x) { return bloco(x, f); }).join('') +
      '</div><aside class="pilha-g">' + lado + '</aside></div>');

    function cartao(imovelId) { return pagina.querySelector('[data-imovel="' + imovelId + '"]'); }
    function doImovel(imovelId) { return K.fechamento(id).imoveis.filter(function (x) { return x.imovel.id === imovelId; })[0]; }
    function rolar(el, bloco) { el.scrollIntoView({ block: bloco, behavior: calmo ? 'auto' : 'smooth' }); }

    /* Refaz só a cabeça do imóvel, o bloco do envio e a situação: o resto da página não pisca. */
    function atualizar(imovelId, marcado) {
      var g = K.fechamento(id), c = cartao(imovelId), s = G.situacaoFechamento(g);
      c.classList.toggle('confere--feito', marcado);
      c.classList.toggle('confere--agora', marcado);
      c.classList.toggle('confere--aberto', false);
      c.querySelector('.confere__cabeca').innerHTML = cabeca(doImovel(imovelId), marcado, false, true);
      pagina.querySelector('[data-envio]').innerHTML = envio(g, marcado ? imovelId : null);
      pagina.querySelector('[data-sit]').innerHTML = U.situacao(s.tipo, s.texto);
      if (marcado) {
        var abre = c.querySelector('[data-abre]');
        abre.focus({ preventScroll: true });
        if (c.getBoundingClientRect().top < 72) rolar(c, 'start');
      }
    }

    pagina.addEventListener('change', function (ev) {
      var c = ev.target;
      if (!c.matches || !c.matches('[data-conferi]')) return;
      c.classList.remove('chamada');
      E.marcarFechamento(id, c.getAttribute('data-conferi'), c.checked);
      atualizar(c.getAttribute('data-conferi'), c.checked);
    });
    function mensagem(marcar) {
      var g = K.fechamento(id);
      CC.whatsapp({ para: dono.nome, mensagem: CC.textos.fechamento(g), link: CC.textos.linkFechamento(g), enviar: marcar ? 'Marcar como enviado' : 'Entendi',
        aoEnviar: marcar ? function () {
          if (K.fechamento(id).estado !== 'a_enviar') return;
          E.enviarFechamento(id); desenhar('enviado'); window.scrollTo(0, 0); CC.avisar('Fechamento enviado para ' + dono.primeiro);
        } : null });
    }
    pagina.addEventListener('click', function (ev) {
      var alvo = ev.target.closest ? ev.target.closest('[data-abre], [data-ir], [data-enviar], [data-reenviar]') : null;
      if (!alvo) return;
      if (alvo.hasAttribute('data-abre')) {
        var c = cartao(alvo.getAttribute('data-abre')), abriu = c.classList.toggle('confere--aberto');
        c.classList.remove('confere--agora');
        alvo.setAttribute('aria-expanded', abriu ? 'true' : 'false');
        alvo.querySelector('.so-leitor').textContent = ', conferido. ' + (abriu ? 'Recolher' : 'Ver') + ' os itens';
      } else if (alvo.hasAttribute('data-ir')) {
        ev.preventDefault();
        var caixa = document.getElementById('c-' + alvo.getAttribute('data-ir'));
        if (!caixa) return;
        /* Resposta visível mesmo sem rolagem: o foco vai para a caixa e o contorno dela acende uma vez. */
        caixa.classList.remove('chamada'); void caixa.offsetWidth; caixa.classList.add('chamada');
        caixa.focus({ preventScroll: true });
        rolar(caixa.closest('.confere'), 'start');
      } else if (alvo.hasAttribute('data-enviar')) {
        if (G.conferidos(K.fechamento(id)) >= K.fechamento(id).imoveis.length) mensagem(true);
      } else mensagem(false);
    });
  }
  desenhar();
})();
