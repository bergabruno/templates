/* Convite do dono: quem convidou, imóveis e combinados antes de aceitar.
   Sem entrar, vai para entrar.html e volta para este mesmo convite. */
(function () {
  var K = CC.contas, U = CC.ui, E = CC.estado, G = CC.ger, esc = CC.esc;
  var primeiro = E.situacao() === 'primeiro';
  var pessoa = E.pessoa();
  var quem = pessoa && CC.temPapel(pessoa, 'gerenciador') ? pessoa.id : 'caio';

  /* No primeiro uso os convites de exemplo ainda estão pendentes: vêm dos dados, não da base (que está vazia). */
  function achar(id) {
    var v = CC.vinculo(id);
    if (v) return { v: v, exemplo: false };
    var d = primeiro ? CC.dados.vinculos.filter(function (x) { return x.id === id; })[0] : null;
    return d ? { v: d, exemplo: true } : null;
  }
  function situacaoDe(c) {
    var r = E.obter('convite:' + c.v.id, null);
    return r ? r.estado : (!c.exemplo && c.v.situacao === 'ativo') ? 'aceito' : 'pendente';
  }
  function convitesDe(ger) {
    var ids = CC.base().vinculos.concat(primeiro ? CC.dados.vinculos : []).filter(function (v) { return v.gerenciador === ger; }).map(function (v) { return v.id; });
    return ids.filter(function (id, i) { return ids.indexOf(id) === i; }).map(achar);
  }

  var pedido = CC.parametro('id'), convite = pedido ? achar(pedido) : null;
  if (!pedido) {
    var lista = convitesDe(quem);
    convite = lista.filter(function (c) { return situacaoDe(c) === 'pendente'; })[0] || lista[0] || null;
  }
  var aqui = 'gerenciador/convite.html' + (convite ? '?id=' + convite.v.id : '');
  var entrar = 'entrar.html?voltar=' + encodeURIComponent(aqui);

  CC.pagina({ visao: 'publica', largura: 'media', titulo: 'Convite', voltar: { href: 'visoes.html', rotulo: 'Início' },
    topo: E.entrou() || !convite ? null : { href: entrar, rotulo: 'Entrar' } });

  if (!convite) {
    CC.conteudo(U.naoAchado({ titulo: pedido ? 'Não encontramos este convite' : 'Nenhum convite para você',
      texto: pedido ? 'O link pode estar incompleto ou o convite foi encerrado. Peça ao dono para enviar de novo.' : 'Peça ao dono o link do convite. Ele cria o convite na página do imóvel e envia pelo WhatsApp.',
      voltar: { rotulo: 'Voltar ao início', href: CC.url('visoes.html') } }));
    return;
  }

  var v = convite.v, dono = CC.pessoa(v.dono) || { nome: 'O dono', primeiro: 'o dono' };
  var ger = CC.pessoa(v.gerenciador) ? v.gerenciador : quem;
  var imoveis = (v.imoveis || []).map(function (id) {
    return CC.imovel(id) || CC.dados.imoveis.filter(function (i) { return i.id === id; })[0];
  }).filter(Boolean);
  var n = imoveis.length;

  function aceitar() {
    E.definirPessoa(ger, 'gerenciador');
    if (convite.exemplo) {
      imoveis.forEach(function (im) { if (!CC.imovel(im.id)) E.criar('imoveis', Object.assign({}, im), 'Imóvel recebido pelo convite'); });
      E.criar('vinculos', Object.assign({}, v, { situacao: 'ativo' }), 'Convite aceito');
    } else {
      E.alterar('vinculos', v.id, { situacao: 'ativo' }, 'Convite aceito');
      imoveis.forEach(function (im) { E.alterar('imoveis', im.id, { adm: ger, comissao: v.comissao, limpezaCom: v.limpeza }); });
    }
    E.guardar('convite:' + v.id, { estado: 'aceito', em: CC.HOJE });
    /* Sem nenhuma reserva ainda, o passo a passo mostra o que vem depois. */
    var temReserva = CC.base().reservas.some(function (r) { return v.imoveis.indexOf(r.imovel) >= 0; });
    CC.irCom(temReserva ? 'gerenciador/agenda.html' : 'gerenciador/primeiro-acesso.html', 'Convite aceito. Você já cuida de ' + CC.plural(n, 'imóvel', 'imóveis') + ' de ' + dono.primeiro + '.');
  }
  function recusar() {
    CC.confirmar({ titulo: 'Recusar o convite de ' + dono.primeiro + '?', texto: dono.primeiro + ' fica sabendo que você recusou. Para aceitar depois, será preciso um novo convite.',
      confirmar: 'Recusar convite', cancelar: 'Voltar', perigo: true }).then(function (sim) {
      if (!sim) return;
      E.guardar('convite:' + v.id, { estado: 'recusado', em: CC.HOJE });
      desenhar(); CC.avisar('Convite recusado');
    });
  }

  /* O combinado em poucas linhas, logo acima dos botões: no celular a resposta vem antes dos detalhes. */
  function resumo() {
    return '<ul class="pontos" aria-label="O combinado, em resumo"><li>' + CC.plural(n, 'imóvel', 'imóveis') + ': ' + esc(imoveis.map(function (im) { return im.apelido; }).join(', ')) + '</li>' +
      '<li><b>' + v.comissao + '%</b> de comissão, só sobre as diárias</li>' +
      '<li>Limpeza fica com ' + (v.limpeza === 'dono' ? esc(dono.primeiro) : 'você') + '</li>' +
      '<li>Repasse até o dia ' + v.diaRepasse + ', gasto sem avisar até ' + CC.valor(v.limiteGasto) + '</li></ul>';
  }

  function resposta(estado) {
    var feito = E.obter('convite:' + v.id, null), em = feito ? ' em ' + CC.data(feito.em) : '';
    if (estado === 'aceito') {
      return U.aviso({ tipo: 'ok', titulo: 'Convite aceito' + em, texto: 'Os imóveis de ' + dono.primeiro + ' já aparecem na agenda de quem cuida.' }) +
        '<div class="acoes acoes--bloco"><a class="botao botao--principal" href="' + CC.url(CC.inicioDe('gerenciador', ger)) + '">Abrir a agenda</a></div>';
    }
    if (estado === 'recusado') {
      return U.aviso({ tipo: 'neutro', titulo: 'Você recusou este convite' + em, texto: 'Nada muda nos imóveis. Se mudar de ideia, peça um novo convite para ' + dono.primeiro + '.' }) +
        '<div class="acoes acoes--bloco"><a class="botao" href="' + CC.url('visoes.html') + '">Voltar ao início</a></div>';
    }
    if (!E.entrou()) {
      return '<p>Para responder, entre com o seu e-mail. Depois você volta para este mesmo convite.</p>' + resumo() +
        '<div class="acoes acoes--bloco"><a class="botao botao--principal" href="' + CC.url(entrar) + '">Entrar para responder</a></div>' +
        '<p class="legenda">Não precisa de senha. Ninguém passa a ver nada antes de você aceitar.</p>';
    }
    var email = E.obter('email', '');
    return '<p>' + (email ? 'Você entrou como <b>' + esc(email) + '</b>. ' : '') + 'Se o combinado está certo, é só aceitar.</p>' + resumo() +
      '<div class="acoes acoes--bloco acoes--iguais"><button type="button" class="botao botao--principal" data-aceitar>Aceitar convite</button>' +
      '<button type="button" class="botao" data-recusar>Recusar</button></div>' +
      '<p class="legenda">Se algum número estiver diferente do que vocês conversaram, fale com ' + esc(dono.primeiro) + ' antes de aceitar.</p>';
  }

  function desenhar() {
    var estado = situacaoDe(convite);
    var titulos = { pendente: dono.primeiro + ' convidou você', aceito: 'Convite de ' + dono.primeiro, recusado: 'Convite de ' + dono.primeiro };
    CC.titulo(titulos[estado], dono.nome + ' quer que você cuide das contas de ' + CC.plural(n, 'imóvel', 'imóveis') + ' no Conta da Casa.');
    var outros = convitesDe(ger).filter(function (c) { return c && c.v.id !== v.id; });

    var el = CC.conteudo('<div class="ordenada"><div class="colunas"><div>' +
      '<div class="ordem-2">' + U.secao(n === 1 ? 'O imóvel' : 'Os imóveis', U.lista(imoveis.map(function (im) {
        return U.linha({ foto: U.foto(im.id, null, true), titulo: im.apelido, detalhe: im.tipo === 'anual' ? 'Contrato anual' : 'Aluguel por temporada', nota: v.comissao + '% de comissão' });
      }), 'fechada')) + '</div><div class="ordem-3">' +
      U.secao('O combinado', U.fatos([
        ['Sua comissão', '<b>' + v.comissao + '%</b> sobre as diárias'],
        ['Limpeza', v.limpeza === 'dono' ? 'Fica com ' + esc(dono.primeiro) : 'Fica com você, para pagar a equipe'],
        ['Repasse', 'Até o dia ' + v.diaRepasse + ' do mês seguinte'],
        ['Gasto sem avisar', 'Até ' + CC.valor(v.limiteGasto) + ' por despesa']
      ]) + '<p class="legenda fechar__fica">Exemplo: numa reserva com ' + CC.dinheiro(1000) + ' em diárias, ' + CC.dinheiro(1000 * v.comissao / 100) +
        ' ficam com você. A comissão não incide sobre a limpeza.</p>', { nota: 'Foi ' + dono.primeiro + ' quem definiu. Confira antes de aceitar.' }) +
      '</div></div><aside><div class="bloco bloco--destaque pilha ordem-1"><h2>Sua resposta</h2>' + resposta(estado) + '</div>' +
      '<div class="convite__passos ordem-4"><h2>Ao aceitar, você passa a</h2><ol class="passos">' +
        '<li><b>Lançar reservas, despesas e ocorrências</b><p>Só dos imóveis deste convite.</p></li>' +
        '<li><b>Fechar o mês e enviar</b><p>' + esc(dono.primeiro) + ' confere pelo WhatsApp e marca quando receber o repasse.</p></li></ol></div>' +
      (outros.length ? '<div class="ordem-5">' + U.secao('Outros convites', U.lista(outros.map(function (c) {
        var d = CC.pessoa(c.v.dono), s = situacaoDe(c);
        return U.linha({ href: CC.url('gerenciador/convite.html?id=' + c.v.id), titulo: 'Convite de ' + (d ? d.nome : 'outro dono'),
          detalhe: CC.plural(c.v.imoveis.length, 'imóvel', 'imóveis'),
          situacao: s === 'pendente' ? { tipo: 'atencao', texto: 'Aguardando resposta' } : s === 'aceito' ? { tipo: 'ok', texto: 'Aceito' } : { tipo: 'neutro', texto: 'Recusado' } });
      }), 'fechada')) + '</div>' : '') +
      '</aside></div></div>');
    var a = el.querySelector('[data-aceitar]'), r = el.querySelector('[data-recusar]');
    if (a) a.addEventListener('click', aceitar);
    if (r) r.addEventListener('click', recusar);
  }
  desenhar();
})();
