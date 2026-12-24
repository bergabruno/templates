/* Primeiro acesso do gerenciador: os passos até o primeiro fechamento, com o que já foi feito. */
(function () {
  var K = CC.contas, U = CC.ui, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, titulo: 'Primeiro acesso', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  var eu = ctx.pessoa, meus = G.meus(eu), ids = meus.map(function (i) { return i.id; });
  var b = CC.base();
  function meu(o) { return ids.indexOf(o.imovel) >= 0; }
  var fechamentos = K.fechamentosDoGerenciador(eu.id);
  var aEnviar = fechamentos.filter(function (f) { return f.estado === 'a_enviar'; })[0];
  var donos = K.donosDoGerenciador(eu.id).map(function (d) { return CC.pessoa(d); }).filter(Boolean);

  var passos = [
    { feito: meus.length > 0, titulo: 'Aceite o convite do dono',
      texto: 'O dono envia o link pelo WhatsApp. Nele estão a comissão, a limpeza, o dia do repasse e o limite de gasto.',
      pronto: meus.length ? 'Você cuida de ' + meus.map(function (i) { return i.apelido; }).join(', ') + '.' : '',
      acao: { rotulo: 'Abrir o convite', href: 'gerenciador/convite.html' } },
    { feito: b.reservas.some(meu), titulo: 'Lance a primeira reserva',
      texto: 'Hóspede, datas e valores. A tela mostra na hora quanto vai para o dono e quanto fica com você.',
      pronto: CC.plural(b.reservas.filter(meu).length, 'reserva lançada', 'reservas lançadas') + '.',
      acao: { rotulo: 'Lançar reserva', href: 'gerenciador/reserva-nova.html' } },
    { feito: b.despesas.some(function (d) { return meu(d) && d.pagaPor === 'gerenciador'; }) || b.ocorrencias.some(meu), titulo: 'Lance despesas e ocorrências',
      texto: 'O que você pagar pelo imóvel é descontado do repasse. Quando algo quebrar, registre: o app avisa se virar repetição.',
      pronto: 'Você já lançou por aqui.', opcional: true,
      acao: { rotulo: 'Lançar despesa', href: 'gerenciador/despesa-nova.html' } },
    { feito: fechamentos.some(function (f) { return G.jaEnviado(f); }), titulo: 'Feche o mês e envie',
      texto: 'Você confere os itens de cada imóvel e envia o link pelo WhatsApp. O dono confere sem instalar nada.',
      pronto: 'Você já enviou um fechamento.',
      acao: aEnviar ? { rotulo: 'Fechar ' + CC.mesNome(aEnviar.mes) + ' para ' + aEnviar.dono.primeiro, href: 'gerenciador/fechar.html?dono=' + aEnviar.dono.id + '&mes=' + aEnviar.mes }
        : { rotulo: 'Ver fechamentos', href: 'gerenciador/fechamentos.html' } }
  ];
  /* O próximo passo é o primeiro que falta, sem contar o opcional enquanto houver outro. */
  var faltam = passos.filter(function (p) { return !p.feito; });
  var proximo = !meus.length ? passos[0] : faltam.filter(function (p) { return !p.opcional; })[0] || faltam[0] || null;
  var feitos = passos.length - faltam.length;

  CC.titulo(proximo ? 'Olá, ' + eu.primeiro + '. ' + (feitos ? 'Falta pouco.' : 'Vamos começar.') : 'Tudo pronto, ' + eu.primeiro,
    proximo ? CC.plural(feitos, 'passo feito', 'passos feitos') + ' de ' + passos.length + ' até o primeiro fechamento.' : 'Você já passou pelos quatro passos.');

  var lista = '<ol class="passos passos--feito">' + passos.map(function (p) {
    var eProximo = p === proximo, travado = !meus.length && p !== passos[0];
    return '<li' + (p.feito ? ' class="feito"' : '') + (eProximo ? ' aria-current="step"' : '') + '><b>' + p.titulo + '</b>' +
      '<p>' + (p.feito ? esc(p.pronto) : p.texto) + '</p>' +
      (eProximo ? '<p style="margin-top:12px"><a class="botao botao--principal" href="' + CC.url(p.acao.href) + '">' + esc(p.acao.rotulo) + '</a></p>'
        : !p.feito && !travado ? '<p>' + G.elo(p.acao.href, p.acao.rotulo) + '</p>' : '') + '</li>';
  }).join('') + '</ol>';

  var lado;
  if (!meus.length) {
    lado = '<div class="bloco"><h2>Ainda sem convite?</h2><p class="apoio">Peça ao dono. Ele cadastra o imóvel, define o combinado e envia o link para você pelo WhatsApp.</p>' +
      '<p class="apoio" style="margin-top:12px">Você não paga nem cadastra imóvel para cuidar do imóvel de outra pessoa.</p></div>';
  } else {
    lado = '<div class="bloco"><h2>Seus combinados</h2>' + U.lista(b.vinculos.filter(function (v) { return v.gerenciador === eu.id; }).map(function (v) {
      var d = CC.pessoa(v.dono);
      return U.linha({ href: CC.url('gerenciador/convite.html?id=' + v.id), titulo: d ? d.nome : 'Dono',
        detalhe: v.comissao + '% sobre as diárias. Repasse até o dia ' + v.diaRepasse + '. Gasto sem avisar até ' + CC.dinheiro(v.limiteGasto) + '.' });
    })) + '</div>';
  }
  lado += '<p>' + G.elo('instalar.html', 'Instalar no celular') + '</p>';

  CC.conteudo('<div class="colunas"><div class="pilha-g">' +
    (proximo ? '' : U.aviso({ tipo: 'ok', titulo: 'Nada pendente por aqui', texto: 'O dia a dia fica na agenda. Os fechamentos de cada mês ficam em Fechamentos.',
      acao: { rotulo: 'Abrir a agenda', href: CC.url('gerenciador/agenda.html') } })) +
    lista + (meus.length && proximo ? '<p>' + G.elo('gerenciador/agenda.html', 'Ir para a agenda') + '</p>' : '') +
    '</div><aside>' + lado + '</aside></div>');
})();
