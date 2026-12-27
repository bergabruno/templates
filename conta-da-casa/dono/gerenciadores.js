/* Quem cuida: convite (link e mensagem simulada), combinado (comissão, repasse, limpeza, limite de gasto) e encerrar.
   ?id= aceita o id do imóvel ou o id do combinado. ?convite=novo abre o convite. Sem nada, abre o combinado do dono ou o convite. */
(function () {
  var K = CC.contas, U = CC.ui, F = CC.form, E = CC.estado, esc = CC.esc;
  var ctx = CC.pagina({ visao: 'dono', ativo: null, secao: 'carteira', titulo: 'Quem cuida', voltar: { href: 'dono/carteira.html', rotulo: 'Carteira' } });
  var eu = ctx.pessoa, GER = 'caio'; // na demonstração, quem aceita o convite é o Caio
  var raiz = document.getElementById('pagina'), atual = null;

  function lista(nomes) { return nomes.join(', ').replace(/, ([^,]*)$/, ' e $1'); }
  function apelidos(ids) { return lista((ids || []).map(function (i) { var im = CC.imovel(i); return im ? im.apelido : ''; }).filter(Boolean)); }
  function vinculos() { return CC.base().vinculos.filter(function (v) { return v.dono === eu.id && v.situacao !== 'encerrado'; }); }
  function livres() {
    var presos = [].concat.apply([], vinculos().map(function (v) { return v.imoveis || []; }));
    return K.imoveisDoDono(eu.id).filter(function (i) { return i.tipo === 'temporada' && !i.adm && presos.indexOf(i.id) < 0; });
  }
  function nomeDe(v) { return v.situacao === 'ativo' ? CC.pessoa(v.gerenciador).nome : (v.nome || CC.pessoa(v.gerenciador).nome); }
  /* mudou: o combinado antigo fica guardado no imóvel, para os meses anteriores não mudarem. */
  function aplicarNosImoveis(v, campos, mudou) {
    (v.imoveis || []).forEach(function (i) { E.alterar('imoveis', i, Object.assign(mudou ? K.guardarAcordo(CC.imovel(i)) : {}, campos)); });
  }

  function camposCombinado(v) {
    return '<div class="campos-2">' +
      F.campo({ nome: 'comissao', rotulo: 'Comissão, em %', tipo: 'numero', valor: v.comissao, ajuda: 'Só sobre as diárias.', atributos: 'maxlength="2"' }) +
      F.campo({ nome: 'dia', rotulo: 'Dia do repasse', tipo: 'numero', valor: v.diaRepasse, ajuda: 'Do mês seguinte.', atributos: 'maxlength="2"' }) + '</div>' +
      F.opcoes({ nome: 'limpeza', rotulo: 'Quem recebe a limpeza e paga a equipe', valor: v.limpeza, itens: [
        { valor: 'gerenciador', rotulo: 'Quem cuida' },
        { valor: 'dono', rotulo: 'Você' }] }) +
      F.campo({ nome: 'limite', rotulo: 'Limite de gasto sem avisar', tipo: 'dinheiro', valor: CC.dinheiro(v.limiteGasto).replace(/^R\$\s/, '') });
  }
  var REGRAS = { comissao: { obrigatorio: 'Digite a comissão.', entre: [0, 50] }, dia: { obrigatorio: 'Digite o dia do repasse.', entre: [1, 28] },
    limpeza: { obrigatorio: 'Escolha quem fica com a limpeza.' }, limite: { obrigatorio: 'Digite o limite de gasto.', dinheiro: true } };

  /* Convite novo */
  function convite(pre, encerrado) {
    var opcoes = livres();
    CC.titulo('Convidar quem cuida');
    if (pre) CC.voltar('dono/imovel.html?id=' + pre, CC.imovel(pre).apelido);
    if (!opcoes.length) {
      raiz.innerHTML = U.vazio({ titulo: 'Nenhum imóvel de temporada livre para convidar',
        acao: { rotulo: 'Cadastrar imóvel', href: CC.url('dono/imovel-novo.html') } });
      return;
    }
    raiz.innerHTML = '<div class="colunas colunas--form"><form class="form" id="f">' +
      (encerrado ? U.aviso({ tipo: 'neutro', titulo: 'O combinado anterior foi encerrado' }) : '') +
      F.campo({ nome: 'nome', rotulo: 'Nome de quem vai cuidar', valor: CC.pessoa(GER).nome, atributos: 'maxlength="40"' }) +
      F.opcoes({ nome: 'imoveis', rotulo: 'Imóveis que a pessoa vai cuidar', varios: true, valor: pre ? [pre] : opcoes.length === 1 ? [opcoes[0].id] : [],
        itens: opcoes.map(function (i) { return { valor: i.id, rotulo: i.apelido }; }) }) +
      camposCombinado({ comissao: 20, diaRepasse: 10, limpeza: 'gerenciador', limiteGasto: 300 }) +
      '<div class="form__acoes"><a class="botao" href="' + CC.url(ctx.voltar.href) + '">Cancelar</a>' +
      '<button class="botao botao--principal" type="submit">Criar convite</button></div></form></div>';
    F.ligar(document.getElementById('f'), Object.assign({ nome: { obrigatorio: 'Digite o nome de quem vai cuidar.' }, imoveis: { obrigatorio: 'Marque pelo menos um imóvel.' } }, REGRAS), function (v) {
      var id = eu.id + '-' + GER;
      var dados = { dono: eu.id, gerenciador: GER, nome: v.nome, comissao: v.comissao, diaRepasse: v.dia, limpeza: v.limpeza, limiteGasto: v.limite, imoveis: v.imoveis, situacao: 'convidado' };
      if (CC.vinculo(id)) E.alterar('vinculos', id, dados, 'Convite criado'); else E.criar('vinculos', Object.assign({ id: id }, dados), 'Convite criado');
      E.guardar('convite:' + id, null); E.guardar('conviteNovo', id);
      CC.irCom('dono/gerenciadores.html?id=' + id); // a folha da mensagem abre na chegada e já confirma
    });
  }

  function mensagem(v) {
    CC.whatsapp({ para: nomeDe(v), mensagem: CC.textos.convite(eu.primeiro, String(v.nome || CC.pessoa(v.gerenciador).primeiro).split(' ')[0], v),
      link: CC.url('gerenciador/convite.html?id=' + v.id), enviar: 'Entendi' });
  }

  /* Combinado em vigor ou convite aguardando */
  function combinado(v) {
    atual = v;
    var ativo = v.situacao === 'ativo', nome = nomeDe(v), primeiro = nome.split(' ')[0], soltos = ativo ? livres() : [];
    var recusou = !ativo && (E.obter('convite:' + v.id, null) || {}).estado === 'recusado';
    CC.titulo(nome);
    var pendente = ativo ? '' : (recusou ? U.aviso({ tipo: 'perigo', titulo: primeiro + ' recusou o convite' })
      : U.aviso({ titulo: 'Aguardando ' + primeiro + ' aceitar' })) +
      '<div class="bloco"><h2>Link do convite</h2><p class="apoio" data-link style="overflow-wrap:anywhere">' + esc(CC.url('gerenciador/convite.html?id=' + v.id).replace(/^https?:\/\//, '')) + '</p>' +
      '<div class="acoes acoes--bloco" style="margin-top:16px"><button type="button" class="botao botao--principal" data-mensagem>' + CC.icone('mensagem', 20) + 'Enviar pelo WhatsApp</button>' +
      '<button type="button" class="botao" data-copiar>' + CC.icone('copiar', 20) + 'Copiar link</button></div></div>';
    var form = U.secao('Combinado', '<form class="form" id="f">' + camposCombinado(v) +
      '<div class="form__acoes"><button class="botao' + (ativo ? ' botao--principal' : '') + '" type="submit">Salvar combinado</button></div></form>');

    var secImoveis = U.secao(ativo ? 'Imóveis que ' + primeiro + ' cuida' : 'Imóveis do convite', U.lista((v.imoveis || []).map(function (i) {
      var im = CC.imovel(i);
      return U.linha({ href: CC.url('dono/imovel.html?id=' + i), titulo: im ? im.apelido : i });
    }), 'fechada') + soltos.map(function (i) {
      return '<p style="margin-top:12px"><button type="button" class="botao botao--menor" data-incluir="' + esc(i.id) + '">Incluir o ' + esc(i.apelido) + '</button></p>';
    }).join(''));
    var demo = ativo ? '' : '<p><button type="button" class="botao botao--menor" data-aceitar>Simular o aceite do convite</button></p>';
    var fim = '<p><button type="button" class="botao botao--perigo" data-encerrar>' + (ativo ? 'Encerrar com ' + esc(primeiro) : 'Cancelar convite') + '</button></p>';

    raiz.innerHTML = '<div class="ordenada"><div class="colunas"><div>' + (pendente ? '<div class="pilha ordem-1">' + pendente + '</div>' : '') +
      '<div class="ordem-2">' + form + '</div></div>' +
      '<aside><div class="ordem-3">' + secImoveis + '</div>' + (demo ? '<div class="ordem-5">' + demo + '</div>' : '') + '<div class="ordem-6">' + fim + '</div></aside></div></div>';

    F.ligar(document.getElementById('f'), REGRAS, function (x) {
      E.alterar('vinculos', v.id, { comissao: x.comissao, diaRepasse: x.dia, limpeza: x.limpeza, limiteGasto: x.limite }, 'Combinado alterado');
      if (ativo && (Number(x.comissao) !== Number(v.comissao) || x.limpeza !== v.limpeza)) aplicarNosImoveis(v, { comissao: x.comissao, limpezaCom: x.limpeza }, true);
      abrir(); CC.avisar('Combinado salvo');
    });
    if (E.obter('conviteNovo') === v.id) { E.guardar('conviteNovo', null); mensagem(v); }
  }

  function abrir() {
    var id = CC.parametro('id'), meus = K.imoveisDoDono(eu.id), ativos = vinculos();
    if (!meus.length) {
      CC.titulo('Quem cuida');
      raiz.innerHTML = U.vazio({ titulo: 'Cadastre um imóvel antes do convite', acao: { rotulo: 'Cadastrar o primeiro imóvel', href: CC.url('dono/imovel-novo.html') } });
      return;
    }
    if (CC.parametro('convite') && !id) return livres().length || !ativos[0] ? convite(null) : combinado(ativos[0]);
    if (!id) return ativos[0] ? combinado(ativos[0]) : convite(null);
    var v = ativos.filter(function (x) { return x.id === id || (x.imoveis || []).indexOf(id) >= 0; })[0];
    if (v) return combinado(v);
    var im = meus.filter(function (i) { return i.id === id; })[0], antigo = CC.vinculo(id);
    if (im && im.tipo === 'temporada') return convite(im.id);
    if (antigo && antigo.dono === eu.id) return convite(null, true);
    CC.titulo('Quem cuida');
    raiz.innerHTML = im ? U.vazio({ titulo: 'O ' + im.apelido + ' é de contrato anual', texto: 'Convite é só para imóvel de temporada.',
      acao: { rotulo: 'Voltar para o ' + im.apelido, href: CC.url('dono/imovel.html?id=' + im.id) } })
      : U.naoAchado({ titulo: 'Não encontramos este combinado', voltar: { rotulo: 'Voltar para a carteira', href: CC.url('dono/carteira.html') } });
  }

  raiz.addEventListener('click', function (ev) {
    var v = atual, alvo = ev.target.closest('button'); if (!v || !alvo) return;
    var primeiro = nomeDe(v).split(' ')[0], ativo = v.situacao === 'ativo';
    if (alvo.hasAttribute('data-mensagem')) mensagem(v);
    else if (alvo.hasAttribute('data-copiar')) {
      CC.copiar(CC.url('gerenciador/convite.html?id=' + v.id), { ok: 'Link copiado', alvo: raiz.querySelector('[data-link]') });
    } else if (alvo.hasAttribute('data-aceitar')) {
      E.alterar('vinculos', v.id, { situacao: 'ativo' }, 'Convite aceito');
      E.guardar('convite:' + v.id, { estado: 'aceito', em: CC.HOJE });
      aplicarNosImoveis(v, { adm: v.gerenciador, comissao: v.comissao, limpezaCom: v.limpeza });
      abrir(); CC.avisar('Convite aceito por ' + primeiro);
    } else if (alvo.hasAttribute('data-incluir')) {
      var im = CC.imovel(alvo.getAttribute('data-incluir'));
      CC.confirmar({ titulo: 'Incluir o ' + im.apelido + '?', texto: primeiro + ' passa a cuidar dele com o mesmo combinado: comissão de ' + v.comissao + '% sobre as diárias.', confirmar: 'Incluir imóvel' }).then(function (sim) {
        if (!sim) return;
        E.alterar('vinculos', v.id, { imoveis: (v.imoveis || []).concat([im.id]) }, im.apelido + ' incluído');
        E.alterar('imoveis', im.id, { adm: v.gerenciador, comissao: v.comissao, limpezaCom: v.limpeza });
        abrir(); CC.avisar(im.apelido + ' incluído');
      });
    } else if (alvo.hasAttribute('data-encerrar')) {
      CC.confirmar(ativo ? { titulo: 'Encerrar com ' + primeiro + '?', texto: primeiro + ' deixa de cuidar de ' + apelidos(v.imoveis) + '. Você passa a administrar, sem comissão, e a limpeza fica com você. Os meses anteriores não mudam.',
        confirmar: 'Encerrar', cancelar: 'Manter', perigo: true }
        : { titulo: 'Cancelar o convite?', texto: 'O link deixa de valer. Nada muda nas contas.', confirmar: 'Cancelar convite', cancelar: 'Manter convite', perigo: true }).then(function (sim) {
        if (!sim) return;
        E.alterar('vinculos', v.id, { situacao: 'encerrado' }, ativo ? 'Combinado encerrado' : 'Convite cancelado');
        if (ativo) aplicarNosImoveis(v, { adm: null, comissao: 0, limpezaCom: null }, true);
        CC.irCom('dono/carteira.html', ativo ? 'Combinado com ' + primeiro + ' encerrado' : 'Convite cancelado');
      });
    }
  });
  abrir();
})();
