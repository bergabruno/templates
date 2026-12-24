/* Nova reserva lançada pelo gerenciador. Mostra a divisão enquanto digita e avisa se as datas batem com outra reserva. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, titulo: 'Nova reserva', sub: 'Hóspede, datas e valores.', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  var eu = ctx.pessoa, imoveis = G.meus(eu);
  if (!imoveis.length) { CC.conteudo(G.semImoveis('lançar uma reserva')); return; }

  var pedido = CC.parametro('imovel'), entrada = CC.parametro('entrada');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entrada || '')) entrada = '';
  var inicial = imoveis.some(function (i) { return i.id === pedido; }) ? pedido : imoveis.length === 1 ? imoveis[0].id : '';
  var doCalendario = !!(inicial && pedido && entrada);
  if (doCalendario) CC.voltar('gerenciador/calendario.html?mes=' + CC.mesDe(entrada), 'Calendário');
  var caixa = '<div class="bloco"><h2>Como o dinheiro se divide</h2><div data-divisao></div></div>';

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    F.campo({ nome: 'imovel', rotulo: 'Imóvel', tipo: 'select', valor: inicial, opcoes: G.opcoesImovel(imoveis) }) +
    F.campo({ nome: 'hospede', rotulo: 'Nome do hóspede', atributos: 'maxlength="40" autocomplete="off"' }) +
    '<div class="campos-2">' + F.campo({ nome: 'entrada', rotulo: 'Entrada', tipo: 'data', valor: entrada }) +
      F.campo({ nome: 'saida', rotulo: 'Saída', tipo: 'data', valor: entrada ? CC.somarDias(entrada, 1) : '' }) + '</div>' +
    '<div data-conflito aria-live="polite"></div>' +
    F.opcoes({ nome: 'canal', rotulo: 'Por onde veio', lado: true, itens: CC.dados.canais.map(function (c) { return { valor: c, rotulo: c }; }) }) +
    F.campo({ nome: 'diarias', rotulo: 'Diárias', tipo: 'dinheiro', ajuda: 'O total das diárias, sem a limpeza. A comissão é calculada só sobre este valor.', placeholder: '0,00' }) +
    '<div class="campos-2">' + F.campo({ nome: 'limpeza', rotulo: 'Limpeza cobrada', tipo: 'dinheiro', opcional: true, placeholder: '0,00' }) +
      F.campo({ nome: 'taxa', rotulo: 'Taxa da plataforma', tipo: 'dinheiro', opcional: true, placeholder: '0,00' }) + '</div>' +
    '<div class="so-celular">' + caixa + '</div>' +
    '<p class="legenda">A reserva entra como prevista. Quando o dinheiro chegar, marque como recebida na tela da reserva.</p>' +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
    '<button class="botao botao--principal" type="submit">Salvar reserva</button></div></form>' +
    '<aside class="so-computador colunas__fixa">' + caixa + '</aside></div>');

  var form = document.getElementById('f');
  function conflito(v) { return K.conflitos(v.imovel, v.entrada, v.saida); }
  function mostrar() {
    var v = F.ler(form), im = CC.imovel(v.imovel), html;
    var rascunho = { imovel: v.imovel, diarias: G.numero(v.diarias), limpeza: G.numero(v.limpeza), taxa: G.numero(v.taxa) };
    if (!im || !rascunho.diarias) html = '<p class="apoio">Escolha o imóvel e digite as diárias. A divisão aparece aqui na hora.</p>';
    else {
      var d = K.divisao(rascunho), dono = G.dono(im);
      html = U.divisao(d, { dono: dono.primeiro, gerenciador: 'Você' }) +
        '<p class="legenda" style="margin-top:12px">O hóspede paga ' + CC.dinheiro(d.bruto) + '. Você repassa ' + CC.dinheiro(d.dono) + ' para ' + esc(dono.primeiro) + ' no fechamento do mês em que receber.</p>';
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-divisao]'), function (el) { el.innerHTML = html; });

    /* O aviso das datas aparece uma vez só, no cartão abaixo delas; os dois campos ficam marcados, sem repetir o texto. */
    var bate = conflito(v);
    form.querySelector('[data-conflito]').innerHTML = U.conflito(bate, 'gerenciador');
    if (!bate.length) ['entrada', 'saida'].forEach(function (n) { if (form.querySelector('#f-' + n + '[aria-invalid]') && !form.querySelector('#f-' + n + '-erro:not(:empty)')) F.erro(form, n, null); });
  }
  form.addEventListener('input', mostrar);
  form.addEventListener('change', mostrar);
  mostrar();

  F.ligar(form, {
    imovel: { obrigatorio: 'Escolha o imóvel.' },
    hospede: { obrigatorio: 'Digite o nome do hóspede.' },
    entrada: { obrigatorio: 'Escolha o dia da entrada.', teste: function (x, v) { return conflito(v).length ? true : null; } },
    saida: { obrigatorio: 'Escolha o dia da saída.', depoisDe: 'entrada', teste: function (x, v) { return conflito(v).length ? true : null; } },
    canal: { obrigatorio: 'Escolha por onde veio.' },
    diarias: { obrigatorio: 'Digite o valor das diárias.', dinheiro: true, minimo: 0.01 },
    limpeza: { dinheiro: true }, taxa: { dinheiro: true, teste: function (valor, v) {
      var d = G.numero(v.diarias); return valor && d && valor >= d ? 'A taxa não pode ser maior que as diárias.' : null;
    } }
  }, function (v) {
    var r = E.criar('reservas', { imovel: v.imovel, hospede: v.hospede, entrada: v.entrada, saida: v.saida, canal: v.canal,
      diarias: v.diarias, limpeza: v.limpeza || 0, taxa: v.taxa || 0, recebidaEm: null }, 'Reserva lançada');
    CC.irCom('gerenciador/reserva.html?id=' + r.id + (doCalendario ? '&de=calendario' : ''), 'Reserva salva');
  });
})();
