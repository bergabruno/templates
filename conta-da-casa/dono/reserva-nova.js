/* Nova reserva lançada pelo dono. Mostra como o dinheiro se divide enquanto digita. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, titulo: 'Nova reserva', sub: 'Hóspede, datas e valores.', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa;
  var todos = K.imoveisDoDono(eu.id), imoveis = todos.filter(function (i) { return i.tipo === 'temporada'; });

  if (!imoveis.length) {
    CC.conteudo(todos.length
      ? U.vazio({ titulo: 'Reserva é só para imóvel de temporada', texto: 'No contrato anual o aluguel entra como parcela mensal. Para lançar reservas, cadastre um imóvel de temporada.',
        acao: { rotulo: 'Cadastrar imóvel', href: CC.url('dono/imovel-novo.html') } })
      : U.vazio({ titulo: 'Cadastre um imóvel antes da reserva', texto: 'A reserva precisa de um imóvel. O cadastro pede só o apelido e o tipo.',
        acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } }));
    return;
  }

  var pedido = CC.parametro('imovel');
  var inicial = imoveis.some(function (i) { return i.id === pedido; }) ? pedido : imoveis.length === 1 ? imoveis[0].id : '';
  var noImovel = inicial && pedido ? CC.imovel(inicial) : null;
  if (noImovel) CC.voltar('dono/imovel.html?id=' + noImovel.id, noImovel.apelido);
  var caixa = '<div class="bloco"><h2>Como o dinheiro se divide</h2><div data-divisao></div></div>';

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    F.campo({ nome: 'imovel', rotulo: 'Imóvel', tipo: 'select', valor: inicial, opcoes: imoveis.map(function (i) { return { valor: i.id, rotulo: i.apelido }; }) }) +
    F.campo({ nome: 'hospede', rotulo: 'Nome do hóspede', atributos: 'maxlength="40" autocomplete="off"' }) +
    '<div class="campos-2">' + F.campo({ nome: 'entrada', rotulo: 'Entrada', tipo: 'data' }) + F.campo({ nome: 'saida', rotulo: 'Saída', tipo: 'data' }) + '</div>' +
    '<div data-conflito aria-live="polite"></div>' +
    F.opcoes({ nome: 'canal', rotulo: 'Por onde veio', lado: true, itens: CC.dados.canais.map(function (c) { return { valor: c, rotulo: c }; }) }) +
    F.campo({ nome: 'diarias', rotulo: 'Diárias', tipo: 'dinheiro', ajuda: 'O total das diárias, sem a limpeza.', placeholder: '0,00' }) +
    '<div class="campos-2">' + F.campo({ nome: 'limpeza', rotulo: 'Limpeza cobrada', tipo: 'dinheiro', opcional: true, placeholder: '0,00' }) +
      F.campo({ nome: 'taxa', rotulo: 'Taxa da plataforma', tipo: 'dinheiro', opcional: true, placeholder: '0,00' }) + '</div>' +
    F.campo({ nome: 'recebidaEm', rotulo: 'Recebida em', tipo: 'data', opcional: true, ajuda: 'Deixe vazio se ainda não recebeu. Ela fica como prevista e não soma no recebido.' }) +
    '<div class="so-celular">' + caixa + '</div>' +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
    '<button class="botao botao--principal" type="submit">Salvar reserva</button></div></form>' +
    '<aside class="so-computador colunas__fixa">' + caixa + '</aside></div>');

  var form = document.getElementById('f');
  function numero(t) { var n = CC.lerDinheiro(t); return isNaN(n) ? 0 : n; }
  function mostrarDivisao() {
    var v = F.ler(form), im = CC.imovel(v.imovel), html;
    var rascunho = { imovel: v.imovel, diarias: numero(v.diarias), limpeza: numero(v.limpeza), taxa: numero(v.taxa) };
    if (!im || !rascunho.diarias) html = '<p class="apoio">Escolha o imóvel e digite as diárias. A divisão aparece aqui na hora.</p>';
    else {
      var ger = im.adm ? CC.pessoa(im.adm) : null;
      html = U.divisao(K.divisao(rascunho), { dono: 'Você', gerenciador: ger ? ger.primeiro : '' }) +
        '<p class="legenda" style="margin-top:12px">' + (ger ? ger.primeiro + ' cuida do ' + CC.esc(im.apelido) + '. A reserva entra no fechamento dele, com comissão de ' + im.comissao + '% só sobre as diárias.'
          : 'Você administra o ' + CC.esc(im.apelido) + '. Não há comissão, e a limpeza fica com você.') + '</p>';
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-divisao]'), function (el) { el.innerHTML = html; });
  }
  /* Datas ocupadas: um cartão só, logo abaixo das datas. */
  function conflito(v) { return K.conflitos(v.imovel, v.entrada, v.saida); }
  function mostrarConflito() {
    var bate = conflito(F.ler(form));
    form.querySelector('[data-conflito]').innerHTML = U.conflito(bate, 'dono');
    if (!bate.length) ['entrada', 'saida'].forEach(function (n) { if (form.querySelector('#f-' + n + '[aria-invalid]')) F.erro(form, n, null); });
  }
  form.addEventListener('input', function () { mostrarDivisao(); mostrarConflito(); });
  form.addEventListener('change', mostrarConflito);
  mostrarDivisao();

  F.ligar(form, {
    imovel: { obrigatorio: 'Escolha o imóvel.' },
    hospede: { obrigatorio: 'Digite o nome do hóspede.' },
    entrada: { obrigatorio: 'Escolha o dia da entrada.', teste: function (x, v) { return conflito(v).length ? true : null; } },
    saida: { obrigatorio: 'Escolha o dia da saída.', depoisDe: 'entrada', teste: function (x, v) { return conflito(v).length ? true : null; } },
    canal: { obrigatorio: 'Escolha por onde veio a reserva.' },
    diarias: { obrigatorio: 'Digite o valor das diárias.', dinheiro: true, minimo: 0.01 },
    limpeza: { dinheiro: true },
    taxa: { dinheiro: true, teste: function (taxa, v) {
      return typeof taxa === 'number' && typeof v.diarias === 'number' && taxa >= v.diarias ? 'A taxa precisa ser menor que as diárias.' : null;
    } },
    recebidaEm: { teste: function (dia) { return dia && dia > CC.HOJE ? 'Use uma data até hoje, ' + CC.data(CC.HOJE) + '. Se ainda não recebeu, deixe vazio.' : null; } }
  }, function (v) {
    var r = E.criar('reservas', { imovel: v.imovel, entrada: v.entrada, saida: v.saida, hospede: v.hospede, canal: v.canal,
      diarias: v.diarias, limpeza: v.limpeza, taxa: v.taxa, recebidaEm: v.recebidaEm || null }, 'Reserva lançada');
    if (r.recebidaEm) E.registrar('reservas', r.id, 'Recebimento registrado, com data de ' + CC.data(r.recebidaEm));
    CC.irCom('dono/reserva.html?id=' + r.id, 'Reserva salva');
  });
})();
