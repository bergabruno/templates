/* Nova despesa paga pelo gerenciador. Acima do limite de gasto, avisa que precisa ser combinada com o dono. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, titulo: 'Nova despesa', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  var eu = ctx.pessoa, imoveis = G.meus(eu);
  if (!imoveis.length) { CC.conteudo(G.semImoveis('lançar uma despesa')); return; }

  var oc = CC.ocorrencia(CC.parametro('ocorrencia'));
  if (oc && (!G.cuida(eu, oc.imovel) || oc.despesa)) oc = null;
  var pedido = oc ? oc.imovel : CC.parametro('imovel');
  var inicial = imoveis.some(function (i) { return i.id === pedido; }) ? pedido : imoveis.length === 1 ? imoveis[0].id : '';
  if (oc) CC.voltar('gerenciador/ocorrencia.html?id=' + oc.id, oc.item);

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    (oc ? U.aviso({ tipo: 'neutro', titulo: 'Conserto da ocorrência: ' + oc.item }) : '') +
    F.campo({ nome: 'imovel', rotulo: 'Imóvel', tipo: 'select', valor: inicial, opcoes: G.opcoesImovel(imoveis) }) +
    F.campo({ nome: 'descricao', rotulo: 'O que foi', valor: oc ? oc.item : '', placeholder: 'Exemplo: troca do chuveiro', atributos: 'maxlength="60" autocomplete="off"' }) +
    F.campo({ nome: 'categoria', rotulo: 'Categoria', tipo: 'select', valor: oc ? 'Manutenção' : '', opcoes: CC.dados.categorias }) +
    '<div class="campos-2">' + F.campo({ nome: 'valor', rotulo: 'Valor', tipo: 'dinheiro', placeholder: '0,00', ajuda: 'Desconta do repasse.' }) +
      F.campo({ nome: 'data', rotulo: 'Data', tipo: 'data', valor: CC.HOJE }) + '</div>' +
    '<div data-limite aria-live="polite"></div>' +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
    '<button class="botao botao--principal" type="submit">Salvar despesa</button></div></form></div>');

  var form = document.getElementById('f');
  function mostrar() {
    var v = F.ler(form), im = CC.imovel(v.imovel), valor = G.numero(v.valor), limite = '';
    if (im) {
      var dono = G.dono(im), vinc = G.vinculo(im);
      if (valor > vinc.limiteGasto) limite = U.aviso({ titulo: 'Acima do limite de ' + CC.dinheiro(vinc.limiteGasto),
        texto: 'Combine com ' + dono.primeiro + ' antes de gastar.' });
    }
    form.querySelector('[data-limite]').innerHTML = limite;
  }
  form.addEventListener('input', mostrar); form.addEventListener('change', mostrar); mostrar();

  function salvar(v, combinado) {
    var im = CC.imovel(v.imovel), dono = G.dono(im), vinc = G.vinculo(im);
    var d = E.criar('despesas', { imovel: v.imovel, categoria: v.categoria, descricao: v.descricao, valor: v.valor, data: v.data, pagaPor: 'gerenciador',
      ocorrencia: oc ? oc.id : null, combinado: !!combinado },
      'Despesa lançada' + (combinado ? '.\nAcima do limite de ' + CC.dinheiro(vinc.limiteGasto) + '. Combinada com ' + dono.primeiro + ' antes.' : ''));
    if (oc) E.alterar('ocorrencias', oc.id, { despesa: d.id }, 'Despesa do conserto lançada: ' + CC.dinheiro(v.valor));
    CC.irCom('gerenciador/despesa.html?id=' + d.id, 'Despesa salva');
  }
  F.ligar(form, {
    imovel: { obrigatorio: 'Escolha o imóvel.' }, descricao: { obrigatorio: 'Diga o que foi pago.' }, categoria: { obrigatorio: 'Escolha a categoria.' },
    valor: { obrigatorio: 'Digite o valor.', dinheiro: true, minimo: 0.01 },
    data: { obrigatorio: 'Escolha a data.', teste: function (valor) { return valor > CC.HOJE ? 'A data não pode ser depois de hoje.' : null; } }
  }, function (v) {
    var im = CC.imovel(v.imovel), dono = G.dono(im), vinc = G.vinculo(im);
    if (v.valor <= vinc.limiteGasto) { salvar(v, false); return; }
    CC.confirmar({ titulo: 'Você já combinou com ' + dono.primeiro + '?', texto: 'Esta despesa de ' + CC.dinheiro(v.valor) + ' passa do limite de ' + CC.dinheiro(vinc.limiteGasto) +
      ' que vocês combinaram. Ela será descontada do repasse.', confirmar: 'Sim, já combinei', cancelar: 'Ainda não' }).then(function (sim) {
      if (sim) salvar(v, true);
      else CC.avisar('Nada foi salvo. Combine com ' + dono.primeiro + ' e volte para salvar.');
    });
  });
})();
