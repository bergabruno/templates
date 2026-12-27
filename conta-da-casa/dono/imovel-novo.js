/* Cadastrar imóvel: apelido e tipo. Contrato anual pede valor mensal e dia do vencimento; temporada não. */
(function () {
  var K = CC.contas, F = CC.form, E = CC.estado;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, titulo: 'Cadastrar imóvel',
    voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa;
  var meus = K.imoveisDoDono(eu.id);
  if (!meus.length) CC.voltar('dono/primeiro-acesso.html', 'Primeiro acesso');

  CC.conteudo('<div class="colunas colunas--form"><form class="form" id="f">' +
    F.campo({ nome: 'apelido', rotulo: 'Apelido do imóvel', atributos: 'maxlength="40" autocomplete="off"' }) +
    F.opcoes({ nome: 'tipo', rotulo: 'Como ele é alugado', itens: [
      { valor: 'temporada', rotulo: 'Temporada' }, { valor: 'anual', rotulo: 'Contrato anual' }] }) +
    '<div id="anual" hidden><div class="campos-2">' +
      F.campo({ nome: 'valor', rotulo: 'Aluguel mensal', tipo: 'dinheiro', placeholder: '0,00' }) +
      F.campo({ nome: 'dia', rotulo: 'Dia do vencimento', tipo: 'numero', placeholder: '5', atributos: 'maxlength="2"' }) +
    '</div><p class="campo__ajuda" style="margin-top:8px">Use um dia de 1 a 28.</p></div>' +
    '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a><button class="botao botao--principal" type="submit">Cadastrar imóvel</button></div></form></div>');

  var form = document.getElementById('f'), anual = document.getElementById('anual');
  function mostrarAnual() { anual.hidden = F.ler(form).tipo !== 'anual'; }
  form.addEventListener('change', mostrarAnual);
  mostrarAnual();

  F.ligar(form, function (v) {
    var regras = {
      apelido: { obrigatorio: 'Dê um apelido ao imóvel.', teste: function (valor) {
        var igual = meus.some(function (i) { return i.apelido.toLowerCase() === String(valor).toLowerCase(); });
        return igual ? 'Você já tem um imóvel com este apelido.' : null;
      } },
      tipo: { obrigatorio: 'Escolha temporada ou contrato anual.' }
    };
    if (v.tipo === 'anual') {
      regras.valor = { obrigatorio: 'Digite o valor mensal do aluguel.', dinheiro: true, minimo: 0.01 };
      regras.dia = { obrigatorio: 'Digite o dia do vencimento.', entre: [1, 28] };
    }
    return regras;
  }, function (v) {
    var ehAnual = v.tipo === 'anual';
    var item = { apelido: v.apelido, dono: eu.id, adm: null, comissao: 0, tipo: v.tipo };
    if (ehAnual) item.contrato = { valor: v.valor, diaVencimento: v.dia };
    var im = E.criar('imoveis', item, 'Imóvel cadastrado');
    if (ehAnual) {
      /* A parcela do mês atual nasce a receber. O dono marca quando o aluguel entrar. */
      E.criar('parcelas', { imovel: im.id, vencimento: CC.mesAtual() + '-' + ('0' + v.dia).slice(-2), valor: v.valor, recebidaEm: null }, 'Parcela do mês criada');
    }
    CC.irCom('dono/imovel.html?id=' + im.id, 'Imóvel cadastrado');
  });
})();
