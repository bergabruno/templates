/* Nova ocorrência: algo quebrou ou precisa de reparo. Avisa na hora quando o mesmo item se repete. */
(function () {
  var U = CC.ui, F = CC.form, E = CC.estado, G = CC.ger, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'gerenciador', ativo: null, titulo: 'Nova ocorrência', sub: 'Algo quebrou ou precisa de reparo.', voltar: { href: 'gerenciador/agenda.html', rotulo: 'Agenda' } });
  var eu = ctx.pessoa, imoveis = G.meus(eu);
  if (!imoveis.length) { CC.conteudo(G.semImoveis('registrar uma ocorrência')); return; }

  var pedido = CC.parametro('imovel');
  var inicial = imoveis.some(function (i) { return i.id === pedido; }) ? pedido : imoveis.length === 1 ? imoveis[0].id : '';
  var ITENS = ['Chuveiro', 'Ar-condicionado', 'Geladeira', 'Fechadura', 'Internet', 'Torneira', 'Fogão', 'Televisão'];
  var caixa = '<div class="bloco"><h2>Para que serve</h2><ol class="passos">' +
    '<li><b>Fica registrado</b><p>Com data, imóvel e o que aconteceu. O dono também vê.</p></li>' +
    '<li><b>Liga com a despesa</b><p>Se o conserto custar, lance a despesa a partir da ocorrência.</p></li>' +
    '<li><b>Avisa a repetição</b><p>O mesmo item, no mesmo imóvel, 3 vezes em 90 dias vira alerta.</p></li></ol></div>';

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    F.campo({ nome: 'imovel', rotulo: 'Imóvel', tipo: 'select', valor: inicial, opcoes: G.opcoesImovel(imoveis) }) +
    F.campo({ nome: 'item', rotulo: 'O que deu problema', placeholder: 'Exemplo: chuveiro', ajuda: 'Use sempre o mesmo nome para o mesmo item. É assim que o app percebe a repetição.',
      atributos: 'list="itens" maxlength="40" autocomplete="off"' }) +
    '<datalist id="itens">' + ITENS.map(function (i) { return '<option value="' + i + '">'; }).join('') + '</datalist>' +
    '<div data-repete aria-live="polite"></div>' +
    F.campo({ nome: 'descricao', rotulo: 'O que aconteceu', tipo: 'area', placeholder: 'Exemplo: parou de esquentar no meio da estadia.' }) +
    F.campo({ nome: 'data', rotulo: 'Quando', tipo: 'data', valor: CC.HOJE }) +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
    '<button class="botao botao--principal" type="submit">Salvar ocorrência</button></div></form>' +
    '<aside class="colunas__fixa">' + caixa + '</aside></div>');

  var form = document.getElementById('f');
  /* Mesmo item, mesmo imóvel, nos 90 dias antes de hoje. */
  function repetidas(v) {
    var item = String(v.item || '').toLowerCase(), desde = CC.somarDias(CC.HOJE, -90);
    if (!item || !v.imovel) return [];
    return CC.base().ocorrencias.filter(function (o) {
      return o.imovel === v.imovel && String(o.item).toLowerCase() === item && o.data >= desde && o.data <= CC.HOJE;
    }).sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  }
  function mostrar() {
    var v = F.ler(form), lista = repetidas(v), im = CC.imovel(v.imovel), html = '';
    if (lista.length >= 2) html = U.aviso({ titulo: 'Com esta, são ' + (lista.length + 1) + ' vezes em 90 dias',
      texto: v.item + ' do ' + im.apelido + ' já teve ocorrência em ' + lista.map(function (o) { return CC.dataCurta(o.data); }).join(', ') +
        '. O alerta de repetição aparece para você e para ' + G.dono(im).primeiro + '. Pode valer mais trocar do que consertar de novo.',
      acao: { rotulo: 'Ver a última ocorrência', href: CC.url('gerenciador/ocorrencia.html?id=' + lista[lista.length - 1].id) } });
    else if (lista.length === 1) html = U.aviso({ tipo: 'neutro', texto: 'Este item já teve 1 ocorrência no ' + im.apelido + ' em ' + CC.data(lista[0].data) + '. Na terceira em 90 dias, vira alerta.' });
    form.querySelector('[data-repete]').innerHTML = html;
  }
  form.addEventListener('input', mostrar); form.addEventListener('change', mostrar); mostrar();

  F.ligar(form, {
    imovel: { obrigatorio: 'Escolha o imóvel.' }, item: { obrigatorio: 'Diga o que deu problema.' },
    descricao: { obrigatorio: 'Conte em uma frase o que aconteceu.' },
    data: { obrigatorio: 'Escolha a data.', teste: function (valor) { return valor > CC.HOJE ? 'A data não pode ser depois de hoje.' : null; } }
  }, function (v) {
    var item = v.item.charAt(0).toUpperCase() + v.item.slice(1);
    var o = E.criar('ocorrencias', { imovel: v.imovel, item: item, descricao: v.descricao, data: v.data, despesa: null }, 'Ocorrência registrada');
    CC.irCom('gerenciador/ocorrencia.html?id=' + o.id, 'Ocorrência salva');
  });
})();
