/* Reserva vista pelo gerenciador: marcar recebida, corrigir valores com histórico, cancelar com motivo. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, G = CC.ger, esc = CC.esc;
  var id = CC.parametro('id'), achada = CC.reserva(id);
  if (achada && G.assumir(achada, 'dono/reserva.html?id=' + id)) return;
  var doCalendario = CC.parametro('de') === 'calendario';
  var voltar = doCalendario && achada ? { href: 'gerenciador/calendario.html?mes=' + CC.mesDe(achada.entrada), rotulo: 'Calendário' } : { href: 'gerenciador/agenda.html', rotulo: 'Agenda' };
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, secao: doCalendario ? 'calendario' : 'agenda', titulo: 'Reserva', voltar: voltar });
  if (!achada || !G.cuida(ctx.pessoa, achada.imovel)) {
    CC.conteudo(U.naoAchado({ titulo: 'Não encontramos esta reserva', voltar: { rotulo: 'Voltar para a agenda', href: CC.url('gerenciador/agenda.html') } }));
    return;
  }
  var corrigindo = false;

  function desenhar(agora) {
    var r = CC.reserva(id), im = CC.imovel(r.imovel), dono = G.dono(im), d = K.divisao(r), sit = U.reservaSituacao(r);
    var f = G.fechamentoDe(im, K.mesDaReserva(r)), enviado = r.recebidaEm && G.jaEnviado(f);
    CC.titulo('Reserva de ' + r.hospede, im.apelido + ', de ' + dono.primeiro + '. ' + CC.periodo(r.entrada, r.saida) + '.');

    var avisos = '';
    if (r.cancelada) avisos += U.aviso({ tipo: 'perigo', titulo: 'Reserva cancelada', texto: 'Ela não entra na agenda, no calendário nem nas contas.' + (r.motivo ? ' Motivo: ' + r.motivo : '') });
    else if (enviado) avisos += U.aviso({ titulo: 'Já está no fechamento de ' + CC.mesNome(f.mes) + ', enviado para ' + dono.primeiro,
      texto: 'Se você corrigir ou cancelar, o total do fechamento muda. Avise ' + dono.primeiro + '.', acao: { rotulo: 'Abrir o fechamento', href: G.linkFechar(f) } });
    else if (!r.recebidaEm && r.entrada <= CC.HOJE) avisos += U.aviso({ titulo: 'O hóspede já entrou e o valor ainda não foi marcado',
      texto: 'Enquanto não for marcada como recebida, a reserva fica como prevista e não entra no fechamento.' });

    var acoes = r.cancelada || corrigindo ? '' : '<div class="acoes acoes--bloco">' +
      (r.recebidaEm ? '' : '<button type="button" class="botao botao--principal" data-receber>Marcar como recebida</button>') +
      '<button type="button" class="botao" data-corrigir>Corrigir valores</button>' +
      '<button type="button" class="botao botao--texto" data-cancelar>Cancelar reserva</button></div>';

    var formulario = corrigindo ? '<form class="form bloco bloco--destaque" id="f"><h2>Corrigir valores</h2>' +
      '<p class="apoio">A correção fica no histórico, com os valores de antes e o motivo.</p>' +
      F.campo({ nome: 'diarias', rotulo: 'Diárias', tipo: 'dinheiro', valor: G.campoValor(r.diarias), ajuda: 'Sem a limpeza.' }) +
      '<div class="campos-2">' + F.campo({ nome: 'limpeza', rotulo: 'Limpeza cobrada', tipo: 'dinheiro', valor: G.campoValor(r.limpeza), opcional: true, placeholder: '0,00' }) +
        F.campo({ nome: 'taxa', rotulo: 'Taxa da plataforma', tipo: 'dinheiro', valor: G.campoValor(r.taxa), opcional: true, placeholder: '0,00' }) + '</div>' +
      F.campo({ nome: 'motivo', rotulo: 'Motivo da correção', tipo: 'area', ajuda: 'Exemplo: o hóspede ficou uma noite a mais.' }) +
      '<p class="legenda" data-previa aria-live="polite"></p>' +
      '<div class="form__acoes"><button type="button" class="botao" data-desistir>Desistir</button><button class="botao botao--principal" type="submit">Salvar correção</button></div></form>' : '';

    var mesConta = K.mesDaReserva(r);
    CC.conteudo('<div class="colunas colunas--form"><div class="pilha-g">' + avisos +
      U.heroi({ rotulo: 'O hóspede ' + (r.recebidaEm ? 'pagou' : 'paga'), valor: d.bruto, nota: U.situacao(sit.tipo, sit.texto, agora === true) +
        (r.cancelada ? '' : '<span class="heroi__mais">' + (r.recebidaEm ? 'Conta em ' + CC.mesNome(mesConta) + '.' : 'Ainda não soma no recebido.') + '</span>') }) +
      acoes + formulario +
      (corrigindo ? '' : U.secao('Como o dinheiro se divide', U.divisao(d, { dono: dono.primeiro, gerenciador: 'Você' }) +
        '<div style="margin-top:16px">' + U.extrato([
          { rotulo: 'Diárias', valor: d.diarias }, d.limpezaCobrada ? { rotulo: 'Limpeza cobrada', valor: d.limpezaCobrada } : null,
          d.taxa ? { rotulo: 'Taxa da plataforma', valor: d.taxa, sinal: '-' } : null,
          { rotulo: 'Sua comissão de ' + d.pct + '%', valor: d.comissao, sinal: '-', detalhe: 'Só sobre as diárias' },
          d.limpeza ? { rotulo: 'Limpeza', valor: d.limpeza, sinal: '-', detalhe: 'Fica com você, para pagar a equipe' } : null,
          { rotulo: 'Vai para ' + dono.primeiro, valor: d.dono, tipo: r.recebidaEm ? 'total' : 'previsto-total' }], { compacto: true }) + '</div>')) +
      '</div><aside class="pilha-g"><div class="bloco"><h2>Dados da reserva</h2>' + U.fatos([
        ['Imóvel', esc(im.apelido)], ['Dono', esc(dono.nome)], ['Entrada', CC.dataExtenso(r.entrada)], ['Saída', CC.dataExtenso(r.saida)],
        ['Noites', String(CC.noites(r.entrada, r.saida))], ['Canal', esc(r.canal)],
        f && !r.cancelada ? ['Fechamento', '<span><a href="' + G.linkFechar(f) + '">' + CC.mesTitulo(f.mes) + ', para ' + esc(dono.primeiro) + '</a></span>'] : null
      ]) + '</div>' + U.secao('Histórico', G.historico('reservas', r.id)) + '</aside></div>');
    ligar(r, d, dono);
  }

  function ligar(r, d, dono) {
    var pagina = document.getElementById('pagina');
    function clique(seletor, fn) { var b = pagina.querySelector(seletor); if (b) b.addEventListener('click', fn); }
    clique('[data-receber]', function () {
      CC.confirmar({ titulo: 'Marcar como recebida?', texto: CC.dinheiro(d.bruto) + ' de ' + r.hospede + ', com a data de hoje, ' + CC.data(CC.HOJE) +
        '. A reserva entra no fechamento de ' + CC.mesNome(CC.mesAtual()) + '.', confirmar: 'Marcar como recebida' }).then(function (sim) {
        if (!sim) return;
        E.alterar('reservas', r.id, { recebidaEm: CC.HOJE }, 'Recebimento registrado');
        desenhar(true); CC.avisar('Marcada como recebida');
      });
    });
    clique('[data-corrigir]', function () { corrigindo = true; desenhar(); document.getElementById('f-diarias').focus(); });
    clique('[data-desistir]', function () { corrigindo = false; desenhar(); });
    clique('[data-cancelar]', function () {
      CC.confirmar({ titulo: 'Cancelar esta reserva?', texto: 'Ela sai da agenda, do calendário e das contas. O registro continua aqui, com o motivo.',
        confirmar: 'Cancelar reserva', cancelar: 'Manter reserva', perigo: true, motivo: { rotulo: 'Motivo do cancelamento', obrigatorio: true } }).then(function (motivo) {
        if (!motivo) return;
        E.alterar('reservas', r.id, { cancelada: true, motivo: motivo }, 'Reserva cancelada.\nMotivo: ' + motivo);
        desenhar(); CC.avisar('Reserva cancelada');
      });
    });

    var form = document.getElementById('f');
    if (!form) return;
    function previa() {
      var v = F.ler(form), novo = K.divisao({ imovel: r.imovel, diarias: G.numero(v.diarias), limpeza: G.numero(v.limpeza), taxa: G.numero(v.taxa) });
      form.querySelector('[data-previa]').textContent = 'Com estes valores: ' + CC.dinheiro(novo.dono) + ' para ' + dono.primeiro + ' e ' + CC.dinheiro(novo.gerenciador) + ' para você. Antes: ' +
        CC.dinheiro(d.dono) + ' e ' + CC.dinheiro(d.gerenciador) + '.';
    }
    form.addEventListener('input', previa); previa();
    F.ligar(form, {
      diarias: { obrigatorio: 'Digite o valor das diárias.', dinheiro: true, minimo: 0.01, teste: function (valor, v) {
        return valor === r.diarias && G.numero(v.limpeza) === (r.limpeza || 0) && G.numero(v.taxa) === (r.taxa || 0) ? 'Nenhum valor mudou. Altere um valor ou desista da correção.' : null;
      } },
      limpeza: { dinheiro: true }, taxa: { dinheiro: true },
      motivo: { obrigatorio: 'Escreva o motivo da correção.' }
    }, function (v) {
      var mudou = [];
      [['diarias', 'Diárias'], ['limpeza', 'Limpeza'], ['taxa', 'Taxa']].forEach(function (c) {
        if ((v[c[0]] || 0) !== (r[c[0]] || 0)) mudou.push(c[1] + ' de ' + CC.dinheiro(r[c[0]] || 0) + ' para ' + CC.dinheiro(v[c[0]] || 0) + '.');
      });
      E.alterar('reservas', r.id, { diarias: v.diarias, limpeza: v.limpeza || 0, taxa: v.taxa || 0 }, 'Valores corrigidos.\n' + mudou.join(' ') + ' Motivo: ' + v.motivo);
      corrigindo = false; desenhar(); CC.avisar('Correção salva');
    });
  }
  desenhar();
})();
