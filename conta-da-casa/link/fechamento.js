/* O fechamento que o dono abre pelo WhatsApp, sem entrar: repasse total, por imóvel e por reserva.
   Dá para conferir, comentar e marcar o repasse como recebido. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, G = CC.ger, esc = CC.esc;
  var id = CC.parametro('id'), EXEMPLO = '2026-12-caio-helena';
  CC.pagina({ visao: 'publica', largura: 'media', titulo: 'Fechamento', voltar: { href: 'visoes.html', rotulo: 'Início' }, topo: { href: 'entrar.html', rotulo: 'Entrar' } });

  var menos = { sinal: '-', classe: 'valor--saida' };
  function tabela(x) {
    if (!x.reservas.length) return '<p class="apoio">Nenhuma reserva recebida neste mês.</p>';
    return U.tabela({ legenda: 'Reservas recebidas no ' + x.imovel.apelido,
      colunas: [{ rotulo: 'Reserva' }, { rotulo: 'Hóspede pagou', num: true }, { rotulo: 'Taxa', num: true }, { rotulo: 'Comissão', num: true }, { rotulo: 'Limpeza', num: true }, { rotulo: 'Para você', num: true }],
      linhas: x.reservas.map(function (y) {
        var r = y.reserva, d = y.divisao;
        return ['<b>' + esc(r.hospede) + '</b><small class="folha-f__quando">' + CC.periodo(r.entrada, r.saida) + '</small>',
          CC.valor(d.bruto), d.taxa ? CC.valor(d.taxa, menos) : 'sem taxa', CC.valor(d.comissao, menos), d.limpeza ? CC.valor(d.limpeza, menos) : 'sem', '<b>' + CC.valor(d.dono) + '</b>'];
      }) });
  }
  /* modo: 'vivo' (enviado), 'previa' (ainda não enviado) ou 'exemplo' (primeiro uso). */
  function folha(f, modo, novo) {
    var ger = f.gerenciador, vivo = modo === 'vivo', acao = '';
    if (vivo && f.estado === 'enviado') acao = '<div class="folha-f__acao"><button type="button" class="botao botao--principal" data-conferir>Conferi, está certo</button>' +
      '<p class="apoio">Algo errado? <a href="#comentar">Escreva para ' + esc(ger.primeiro) + '</a>.</p></div>';
    else if (vivo && f.estado === 'conferido') acao = '<div class="folha-f__acao"><button type="button" class="botao botao--principal" data-receber>Marcar repasse como recebido</button></div>';
    else if (f.estado === 'repassado') acao = '<div class="folha-f__acao">' + U.aviso({ tipo: 'ok', titulo: 'Mês encerrado' }) + '</div>';

    var imoveis = f.imoveis.map(function (x) {
      return '<section class="folha-f__imovel bloco"><div class="topo-valor"><h3 class="com-foto">' + U.foto(x.imovel.id, null, true) + '<span>' + esc(x.imovel.apelido) + '</span></h3><span>' + CC.valor(x.resumo.repasse) + '</span></div>' + tabela(x) +
        (x.despesas.length ? '<div class="folha-f__conta"><p class="folha-f__rotulo">Despesas pagas por ' + esc(ger.primeiro) + '</p>' + U.extrato(x.despesas.map(function (d) {
          return { rotulo: (d.descricao || d.categoria) + ', ' + CC.dataCurta(d.data), valor: d.valor, sinal: '-' };
        }), { compacto: true }) + '</div>' : '') + '</section>';
    }).join('');

    var comentar = vivo ? '<form class="form folha-f__comentar" id="comentar">' +
      F.campo({ nome: 'comentario', rotulo: 'Escrever para ' + ger.primeiro, tipo: 'area', placeholder: 'Exemplo: a limpeza do dia 14 veio em dobro?' }) +
      '<div class="form__acoes"><button class="botao" type="submit">Enviar comentário</button></div></form>' : '';

    return '<div class="folha-f' + (novo ? '' : ' folha-f--chega') + '"><article class="papel"><p class="folha-f__de">De ' + esc(ger.nome) + ' para ' + esc(f.dono.nome) + '.</p>' +
      U.heroi({ rotulo: 'Seu repasse de ' + CC.mesNome(f.mes, true), valor: f.total.repasse }) +
      U.trilha(f, 'link', novo) + acao + '</article>' +
      '<section class="bloco"><h2>Como chegamos neste valor</h2>' + U.extratoRepasse(f.total, { total: 'Repasse para você' }) + '</section>' +
      '<section class="folha-f__partes"><h2>Por imóvel e por reserva</h2>' + imoveis + '</section>' +
      (vivo ? '<section><h2>Comentários</h2>' + G.comentarios(f, 'Nenhum comentário.', novo === 'comentario') + comentar + '</section>' : '') + '</div>';
  }

  function saida(titulo, texto, botoes) {
    CC.conteudo('<div class="vazio"><h2>' + titulo + '</h2><p>' + texto + '</p><div class="acoes saida__acoes">' + botoes + '</div></div>');
  }
  function botao(href, rotulo, principal) { return '<a class="botao' + (principal ? ' botao--principal' : '') + '" href="' + CC.url(href) + '">' + rotulo + '</a>'; }

  /* novo: 'enviado' | 'conferido' | 'repasse' | 'comentario', o que acabou de acontecer. */
  function desenhar(novo) {
    var f = K.fechamento(id);
    if (!f) {
      var ex = E.situacao() === 'primeiro' ? CC.comSituacao('fechado', function () { var x = K.fechamento(id); return x ? { f: x, html: folha(x, 'exemplo') } : null; }) : null;
      if (ex) {
        CC.titulo('Fechamento de ' + CC.mesNome(ex.f.mes));
        CC.conteudo('<div class="pilha-g">' + U.aviso({ tipo: 'neutro', titulo: 'Este é um exemplo',
          acao: { rotulo: 'Voltar ao início', href: CC.url('visoes.html') } }) + ex.html + '</div>');
        return;
      }
      CC.titulo('Fechamento não encontrado');
      saida('Não encontramos este fechamento', 'Peça a quem cuida do imóvel para enviar de novo.',
        (id !== EXEMPLO ? botao('link/fechamento.html?id=' + EXEMPLO, 'Ver um fechamento de exemplo', true) : '') + botao('visoes.html', 'Voltar ao início', id === EXEMPLO));
      return;
    }
    var ger = f.gerenciador;
    CC.titulo('Fechamento de ' + CC.mesNome(f.mes));
    if (f.estado === 'aberto') {
      var antes = K.fechamento(K.idFechamento(CC.mesVizinho(f.mes, -1), ger.id, f.dono.id));
      saida(CC.mesTitulo(f.mes) + ' ainda não fechou', 'Repasse parcial até hoje: ' + CC.dinheiro(f.total.repasse) + '.',
        (antes && antes.estado !== 'aberto' ? botao('link/fechamento.html?id=' + antes.id, 'Ver o fechamento de ' + CC.mesNome(antes.mes), true) : '') + botao('visoes.html', 'Voltar ao início', !antes));
      return;
    }
    if (f.estado === 'a_enviar') {
      CC.conteudo('<div class="pilha-g"><div class="aviso" role="note"><p class="aviso__titulo">' + esc(ger.primeiro) + ' ainda não enviou este fechamento</p>' +
        '<p>Prévia: ainda pode mudar.</p>' +
        '<div class="acoes acoes--bloco aviso__acoes"><button type="button" class="botao botao--principal" data-simular>Simular o envio de ' + esc(ger.primeiro) + '</button>' +
        '<button type="button" class="botao" data-abrir-ger>Abrir como ' + esc(ger.primeiro) + ' para enviar</button></div>' +
        '<p class="legenda">Só na demonstração.</p></div>' + folha(f, 'previa') + '</div>');
      document.querySelector('[data-simular]').addEventListener('click', function () {
        E.enviarFechamento(id);
        desenhar('enviado'); window.scrollTo(0, 0); CC.avisar('Enviado. Agora é a vez de ' + f.dono.primeiro);
      });
      document.querySelector('[data-abrir-ger]').addEventListener('click', function () {
        E.definirPessoa(ger.id, 'gerenciador'); CC.irCom('gerenciador/fechar.html?dono=' + f.dono.id + '&mes=' + f.mes);
      });
      return;
    }

    /* O comentário que a pessoa estava escrevendo continua lá depois de conferir ou marcar o repasse. */
    var antes = document.getElementById('pagina'), repor = novo && novo !== 'comentario' && antes ? F.lembrar(antes) : null;
    CC.conteudo(folha(f, 'vivo', novo));
    var pagina = document.getElementById('pagina'), conferir = pagina.querySelector('[data-conferir]'), receber = pagina.querySelector('[data-receber]'), form = document.getElementById('comentar');
    if (conferir) conferir.addEventListener('click', function () {
      CC.confirmar({ titulo: 'Conferir o fechamento de ' + CC.mesNome(f.mes) + '?',
        texto: 'Você confirma que o repasse de ' + CC.dinheiro(f.total.repasse) + ' está certo. ' + ger.primeiro + ' fica sabendo.', confirmar: 'Conferir' }).then(function (sim) {
        if (!sim || K.fechamento(id).estado !== 'enviado') return;
        E.conferirFechamento(id);
        desenhar('conferido'); CC.avisar('Conferido. ' + ger.primeiro + ' já fica sabendo');
      });
    });
    if (receber) receber.addEventListener('click', function () {
      CC.confirmar({ titulo: 'Você recebeu o repasse?', texto: CC.dinheiro(f.total.repasse) + ' de ' + ger.nome + '. Marque só depois de ver o dinheiro na sua conta. Isso encerra o mês.',
        confirmar: 'Sim, recebi', cancelar: 'Ainda não' }).then(function (sim) {
        if (!sim || K.fechamento(id).estado !== 'conferido') return;
        E.receberRepasse(id);
        desenhar('repasse'); CC.avisar('Repasse marcado como recebido');
      });
    });
    F.ligar(form, { comentario: { obrigatorio: 'Escreva o comentário antes de enviar.' } }, function (v) {
      E.comentarFechamento(id, v.comentario);
      desenhar('comentario'); CC.avisar('Comentário enviado para ' + ger.primeiro);
      document.getElementById('comentar').scrollIntoView({ block: 'center' });
    });
    if (repor) repor();
  }
  desenhar();
})();
