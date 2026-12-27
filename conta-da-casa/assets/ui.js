/* Conta da Casa: peças de tela. Cada função devolve HTML (texto) pronto para colar. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var esc = CC.esc;
  var atual = g.document && g.document.currentScript;

  /* Raiz do site, calculada pelo lugar deste arquivo. CC.url('dono/carteira.html') funciona em qualquer pasta. */
  CC.raiz = atual ? new URL('..', atual.src).href : '';
  CC.url = function (caminho) { return CC.raiz + String(caminho || '').replace(/^\//, ''); };

  var TRACOS = {
    carteira: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
    imoveis: '<path d="M4 11.5 12 4.5l8 7V20H4z"/><path d="M10 20v-5h4v5"/>',
    fechamentos: '<path d="M6.5 3.5h8l4 4v13h-12z"/><path d="M14.5 3.5v4h4M9.5 14l2 2 3.5-4"/>',
    agenda: '<path d="M9.5 7h10M9.5 12h10M9.5 17h10"/><path d="M5 7h.5M5 12h.5M5 17h.5" stroke-width="2.4"/>',
    calendario: '<rect x="4" y="5.5" width="16" height="15" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    mais: '<path d="M12 5.5v13M5.5 12h13"/>',
    voltar: '<path d="m14.5 6-6 6 6 6"/>',
    fechar: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    ok: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    despesa: '<path d="M6.5 3.5h11v17l-2.75-1.8L12 20.5l-2.75-1.8L6.5 20.5z"/><path d="M9.5 8.5h5M9.5 12.5h5"/>',
    ocorrencia: '<path d="M12 4.5 21 19.5H3z"/><path d="M12 10.5v4"/><path d="M12 17.2h.01" stroke-width="2.4"/>',
    mensagem: '<path d="M4 5.5h16v11h-9.5l-4.5 3.5v-3.5H4z"/>',
    trocar: '<path d="M4.5 8.5h14l-3-3M19.5 15.5h-14l3 3"/>',
    celular: '<rect x="7" y="3.5" width="10" height="17" rx="2"/><path d="M11 17.5h2"/>',
    recomecar: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M5 5v4h4"/>',
    copiar: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>',
    seta: '<path d="m9.5 6 6 6-6 6"/>'
  };
  CC.icone = function (nome, tamanho) {
    var t = tamanho || 24;
    return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (TRACOS[nome] || '') + '</svg>';
  };
  CC.marcaSvg = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 14.2 16 5l11 9.2V27H5z"/><path d="M11.5 17.2h9M11.5 21.6h9"/></svg>';

  /* Fotos de exemplo dos imóveis de exemplo (créditos em assets/fotos/CREDITOS.txt). O texto é o alt, curto. */
  var FOTOS = { mirante: 'Varanda com vista do mar', jardim: 'Casa amarela com plantas', cais: 'Canto de sala com planta', patio: 'Pátio coberto com sofás',
    quintal: 'Casa com quintal florido', varanda: 'Sala com varanda' };
  var MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function envolver(href, classe, dentro) {
    return href ? '<a class="' + classe + '" href="' + esc(href) + '">' + dentro + '</a>' : '<div class="' + classe + '">' + dentro + '</div>';
  }
  function acao(a, classe) { return a ? '<a class="' + (classe || 'botao botao--principal') + '" href="' + esc(a.href) + '">' + esc(a.rotulo) + '</a>' : ''; }

  var U = CC.ui = {
    /* situacao('ok', 'Recebida', true) : o terceiro argumento anima o ponto uma vez (acabou de mudar). */
    situacao: function (tipo, texto, agora) { return '<span class="situacao situacao--' + esc(tipo || 'neutro') + (agora ? ' situacao--agora' : '') + '">' + esc(texto) + '</span>'; },

    /* heroi({ rotulo, valor, nota, menor }) : o número principal da tela. nota aceita HTML. */
    heroi: function (o) {
      return '<div class="heroi' + (o.menor ? ' heroi--menor' : '') + '"><span class="heroi__rotulo">' + esc(o.rotulo) + '</span>' +
        '<strong class="heroi__numero">' + CC.valor(o.valor) + '</strong>' + (o.nota ? '<p class="heroi__nota">' + o.nota + '</p>' : '') + '</div>';
    },

    /* extrato([{ rotulo, valor, sinal: '+'|'-', detalhe, href, tipo: 'total'|'sub'|'previsto'|'previsto-total' }], { compacto })
       'total' (régua dupla) é só para dinheiro recebido; soma de previsto usa 'previsto-total' (linha tracejada). */
    extrato: function (linhas, o) {
      return '<ul class="extrato' + (o && o.compacto ? ' extrato--compacto' : '') + '">' + linhas.filter(Boolean).map(function (l) {
        var classes = 'extrato__linha' + (l.tipo ? ' extrato__linha--' + l.tipo : '') + (l.sinal === '-' ? ' extrato__linha--menos' : '');
        var dentro = '<span class="extrato__rotulo">' + esc(l.rotulo) + '</span><span class="extrato__pontos" aria-hidden="true"></span>' +
          '<span class="extrato__valor">' + (l.valorHtml || CC.valor(l.valor, { sinal: l.sinal })) + '</span>';
        return '<li class="' + classes + '">' + (l.href ? '<a href="' + esc(l.href) + '">' + dentro + '</a>' : dentro) +
          (l.detalhe ? '<span class="extrato__detalhe">' + esc(l.detalhe) + '</span>' : '') + '</li>';
      }).join('') + '</ul>';
    },

    /* lancamento({ data, titulo, detalhe, valor, valorHtml, situacao: { tipo, texto }, href, recem }) */
    lancamento: function (l) {
      var m = l.data ? MES_CURTO[+l.data.slice(5, 7) - 1] : '';
      var lado = (l.valorHtml != null ? l.valorHtml : l.valor != null ? CC.valor(l.valor, { sinal: true, classe: l.valor < 0 ? 'valor--saida' : '' }) : '') +
        (l.situacao ? U.situacao(l.situacao.tipo, l.situacao.texto, l.situacao.agora) : '');
      return envolver(l.href, 'lanc' + (l.recem ? ' recem' : ''),
        '<span class="lanc__data"><b>' + (l.data ? l.data.slice(8, 10) : '') + '</b><small>' + m + '</small></span>' +
        '<span class="lanc__corpo"><span class="lanc__titulo">' + esc(l.titulo) + '</span>' + (l.detalhe ? '<span class="lanc__detalhe">' + esc(l.detalhe) + '</span>' : '') + '</span>' +
        '<span class="lanc__lado">' + lado + '</span>');
    },

    /* foto(idDoImovel, icone, muda) : miniatura do imóvel (assets/fotos/<id>.webp). Sem foto, um quadro neutro com desenho.
       muda: true quando o nome do imóvel já está escrito ao lado (alt vazio, para o leitor de tela não repetir). */
    temFoto: function (id) { return !!FOTOS[id]; },
    foto: function (id, icone, muda) {
      return FOTOS[id] ? '<img class="foto" src="' + CC.url('assets/fotos/' + id + '.webp') + '" alt="' + (muda ? '' : FOTOS[id]) + '" width="64" height="64" loading="lazy" decoding="async">'
        : '<span class="foto" aria-hidden="true">' + CC.icone(icone || 'imoveis', 24) + '</span>';
    },

    /* fotoLarga(idDoImovel) : a foto grande do imóvel, 4 por 3 (assets/fotos/<id>-grande.webp). Sem foto, um quadro neutro com desenho. */
    fotoLarga: function (id) {
      return FOTOS[id] ? '<img class="foto-larga" src="' + CC.url('assets/fotos/' + id + '-grande.webp') + '" alt="' + FOTOS[id] + '" width="800" height="600" loading="lazy" decoding="async">'
        : '<span class="foto-larga" aria-hidden="true">' + CC.icone('imoveis', 32) + '</span>';
    },

    /* cartaoImovel({ href, id, titulo, detalhe, valor (HTML), nota, previsto (texto) }) : foto larga, nome e a conta do imóvel. Vai dentro de U.fileira. */
    cartaoImovel: function (o) {
      return '<a class="imovel-cartao" href="' + esc(o.href) + '">' + U.fotoLarga(o.id) + '<span class="imovel-cartao__nome">' + esc(o.titulo) + '</span>' +
        (o.detalhe ? '<span class="imovel-cartao__detalhe">' + esc(o.detalhe) + '</span>' : '') +
        '<span class="imovel-cartao__conta"><b>' + o.valor + '</b>' + (o.nota ? ' ' + esc(o.nota) : '') + '</span>' +
        (o.previsto ? '<span class="imovel-cartao__previsto">' + esc(o.previsto) + '</span>' : '') + '</a>';
    },

    /* fileira(['<a ...>', ...]) : cartões lado a lado. No celular desliza com o dedo e o próximo aparece na borda; com espaço, vira grade. */
    fileira: function (itens) {
      return '<ul class="fileira">' + itens.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>';
    },

    /* meses([{ nome, href, atual, valor (HTML), sobrou, previsto }]) : uma barra por mês que tem dado, na mesma medida.
       Cheia é o que sobrou; listrada é o que ainda está previsto. Só recebe números já calculados por CC.contas. */
    meses: function (itens) {
      var maior = Math.max.apply(null, itens.map(function (m) { return Math.max(m.sobrou, 0) + Math.max(m.previsto || 0, 0); })) || 1;
      function parte(v) { return Math.max(v, 0) / maior * 100; }
      return '<ul class="meses">' + itens.map(function (m) {
        return '<li><a class="meses__item" href="' + esc(m.href) + '"' + (m.atual ? ' aria-current="true"' : '') + '><span class="meses__nome">' + esc(m.nome) + '</span>' +
          '<span class="meses__valor">' + m.valor + '</span><span class="meses__trilho" aria-hidden="true">' +
          (m.sobrou > 0 ? '<i style="width:' + parte(m.sobrou).toFixed(2) + '%"></i>' : '') +
          (m.previsto > 0 ? '<i class="meses__previsto" style="width:' + parte(m.previsto).toFixed(2) + '%"></i>' : '') + '</span></a></li>';
      }).join('') + '</ul>';
    },

    /* linha({ href, titulo, detalhe, lado (HTML), nota, situacao: { tipo, texto, agora }, larga, recem, foto (HTML de U.foto) }) : item que abre.
       recem: true pinta o fundo de verde claro uma vez (item recém-salvo). */
    linha: function (l) {
      var lado = (l.lado || '') + (l.nota ? '<small>' + esc(l.nota) + '</small>' : '') + (l.situacao ? U.situacao(l.situacao.tipo, l.situacao.texto, l.situacao.agora) : '');
      return envolver(l.href, 'linha' + (l.href ? '' : ' linha--parada') + (l.larga ? ' linha--larga' : '') + (l.foto ? ' linha--foto' : '') + (l.recem ? ' recem' : ''),
        (l.foto || '') + '<span class="linha__corpo"><span class="linha__titulo">' + esc(l.titulo) + '</span>' + (l.detalhe ? '<span class="linha__detalhe">' + esc(l.detalhe) + '</span>' : '') + '</span>' +
        '<span class="linha__lado">' + lado + '</span>' + (l.href ? '<span class="linha__seta">' + CC.icone('seta', 16) + '</span>' : ''));
    },

    /* lista(['<a ...>', ...], 'fechada' | 'cartoes') : divisória clara entre os itens; 'cartoes' separa por espaço, sem divisória. */
    lista: function (itens, variante) {
      return '<ul class="lista' + (variante ? ' lista--' + variante : '') + '">' + itens.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>';
    },

    /* seletorMes({ mes, meses, nota }) : setas trocam ?mes= na mesma página. Leia com CC.mesDaPagina(meses). */
    seletorMes: function (o) {
      var i = o.meses.indexOf(o.mes);
      function seta(m, rotulo, icone) {
        if (!m) return '<span class="mes__seta" aria-hidden="true">' + CC.icone(icone, 20) + '</span>';
        var u = new URL(g.location.href); u.searchParams.set('mes', m);
        return '<a class="mes__seta" href="' + esc(u.pathname.split('/').pop() + u.search) + '" aria-label="' + rotulo + ': ' + CC.mesNome(m, true) + '">' + CC.icone(icone, 20) + '</a>';
      }
      return '<nav class="mes" aria-label="Mês">' + seta(o.meses[i - 1], 'Mês anterior', 'voltar') +
        '<div class="mes__atual" aria-live="polite"><b>' + CC.mesTitulo(o.mes, true) + '</b>' + (o.nota ? '<small>' + esc(o.nota) + '</small>' : '') + '</div>' +
        seta(o.meses[i + 1], 'Mês seguinte', 'seta') + '</nav>';
    },

    /* historico([{ em, texto, quem (id da pessoa), nota }]) : mostra o mais novo primeiro. */
    historico: function (itens) {
      if (!itens.length) return '<p class="apoio">Nada registrado ainda.</p>';
      return '<ol class="historico">' + itens.slice().reverse().map(function (h) {
        var p = CC.pessoa(h.quem);
        return '<li><span class="historico__texto">' + esc(h.texto) + '</span><span class="historico__meta">' +
          (h.em ? (h.em === CC.HOJE ? 'Hoje, ' : '') + CC.data(h.em) + (p ? ' · ' : '') : '') + (p ? esc(p.nome) : '') + '</span>' +
          (h.nota ? '<span class="historico__nota">' + esc(h.nota) + '</span>' : '') + '</li>';
      }).join('') + '</ol>';
    },

    /* fatos([['Rótulo', 'valor em HTML'], ...]) */
    fatos: function (pares) {
      return '<dl class="fatos">' + pares.filter(Boolean).map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + p[1] + '</dd>'; }).join('') + '</dl>';
    },

    /* tabela({ legenda, colunas: [{ rotulo, num }], linhas: [[html, ...]], rodape: [html, ...] })
       A primeira coluna é o nome da linha. Vem dentro de .tabela-caixa: vira lista empilhada quando a caixa tem menos de 680px. */
    tabela: function (o) {
      function celulas(l, pe) {
        return l.map(function (c, i) {
          var col = o.colunas[i] || {};
          if (i === 0) return (pe ? '<th scope="row">' : '<td class="tabela__principal">') + c + (pe ? '</th>' : '</td>');
          return '<td' + (col.num ? ' class="num"' : '') + ' data-rotulo="' + esc(col.rotulo) + '">' + c + '</td>';
        }).join('');
      }
      return '<div class="tabela-caixa"><table class="tabela">' + (o.legenda ? '<caption>' + esc(o.legenda) + '</caption>' : '') +
        '<thead><tr>' + o.colunas.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : '') + '>' + esc(c.rotulo) + '</th>'; }).join('') + '</tr></thead>' +
        '<tbody>' + o.linhas.map(function (l) { return '<tr>' + celulas(l) + '</tr>'; }).join('') + '</tbody>' +
        (o.rodape ? '<tfoot><tr>' + celulas(o.rodape, true) + '</tr></tfoot>' : '') + '</table></div>';
    },

    /* vazio({ titulo, texto, acao: { rotulo, href }, menor }) */
    vazio: function (o) {
      return '<div class="vazio' + (o.menor ? ' vazio--menor' : '') + '"><h2>' + esc(o.titulo) + '</h2>' + (o.texto ? '<p>' + esc(o.texto) + '</p>' : '') + acao(o.acao) + '</div>';
    },

    /* aviso({ tipo: 'atencao'|'ok'|'perigo'|'neutro', titulo, texto, acao: { rotulo, href } }) */
    aviso: function (o) {
      return '<div class="aviso aviso--' + (o.tipo || 'atencao') + '" role="note">' + (o.titulo ? '<p class="aviso__titulo">' + esc(o.titulo) + '</p>' : '') +
        (o.texto ? '<p>' + esc(o.texto) + '</p>' : '') + (o.acao ? '<p>' + acao(o.acao, 'aviso__acao') + '</p>' : '') + '</div>';
    },

    /* secao(titulo, html, { id, acao: { rotulo, href }, nota }) */
    secao: function (titulo, html, o) {
      o = o || {};
      return '<section' + (o.id ? ' id="' + esc(o.id) + '"' : '') + '><div class="secao__cabeca"><h2>' + esc(titulo) + '</h2>' + acao(o.acao, 'secao__acao') + '</div>' +
        (o.nota ? '<p class="secao__nota">' + esc(o.nota) + '</p>' : '') + html + '</section>';
    },

    /* Saída útil para ?id= que não existe. */
    naoAchado: function (o) {
      return U.vazio({ titulo: o.titulo || 'Não encontramos este item', texto: o.texto || 'O endereço pode estar incompleto, ou o item não existe mais.', acao: o.voltar });
    }
  };

  /* Mês da página: ?mes=AAAA-MM se existir na lista; senão o mais recente. */
  CC.mesDaPagina = function (meses) {
    var m = CC.parametro('mes');
    return meses.indexOf(m) >= 0 ? m : (meses[meses.length - 1] || CC.mesAtual());
  };
})(typeof window !== 'undefined' ? window : globalThis);
