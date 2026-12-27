/* Conta da Casa: casca comum. Monta topo, menu, voltar, "+", rodapé de protótipo e a folha da demonstração. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var doc = g.document, esc = CC.esc;
  if (!doc) return;

  var MENUS = {
    dono: {
      inicio: 'dono/carteira.html',
      itens: [
        { id: 'carteira', rotulo: 'Carteira', href: 'dono/carteira.html', icone: 'carteira' },
        { id: 'imoveis', rotulo: 'Imóveis', href: 'dono/carteira.html#imoveis', icone: 'imoveis' },
        { id: 'fechamentos', rotulo: 'Fechamentos', href: 'dono/fechamentos.html', icone: 'fechamentos' }
      ],
      mais: [
        { rotulo: 'Reserva', nota: 'Hóspede, datas e valores', href: 'dono/reserva-nova.html', icone: 'calendario' },
        { rotulo: 'Despesa', nota: 'Conserto, conta ou imposto', href: 'dono/despesa-nova.html', icone: 'despesa' }
      ]
    },
    gerenciador: {
      inicio: 'gerenciador/agenda.html',
      itens: [
        { id: 'agenda', rotulo: 'Agenda', href: 'gerenciador/agenda.html', icone: 'agenda' },
        { id: 'calendario', rotulo: 'Calendário', href: 'gerenciador/calendario.html', icone: 'calendario' },
        { id: 'fechamentos', rotulo: 'Fechamentos', href: 'gerenciador/fechamentos.html', icone: 'fechamentos' }
      ],
      mais: [
        { rotulo: 'Reserva', nota: 'Hóspede, datas e valores', href: 'gerenciador/reserva-nova.html', icone: 'calendario' },
        { rotulo: 'Despesa', nota: 'Gasto que você pagou pelo imóvel', href: 'gerenciador/despesa-nova.html', icone: 'despesa' },
        { rotulo: 'Ocorrência', nota: 'Algo quebrou ou precisa de reparo', href: 'gerenciador/ocorrencia-nova.html', icone: 'ocorrencia' }
      ]
    }
  };
  var pagina = null; // opções da página atual
  var E = CC.estado, voltar = null; // voltar: destino único de Voltar e Cancelar desta página

  /* De onde a pessoa veio. Ao seguir um link de dentro do app, a página de saída fica anotada; a de chegada só a aceita
     como destino do Voltar se for mais "funda" que ela (lista 0, imóvel ou fechamento 1, lançamento 2, formulário novo 3). */
  var NIVEIS = [[/-nov[ao]\.html$/, 3], [/(reserva|despesa|ocorrencia|gerenciadores|convite)\.html$/, 2], [/(imovel|fechamento|fechar|primeiro-acesso)\.html$/, 1]];
  function nivel(caminho) { for (var i = 0; i < NIVEIS.length; i++) if (NIVEIS[i][0].test(caminho)) return NIVEIS[i][1]; return 0; }
  function relativo(href) { return href.indexOf(CC.raiz) === 0 ? href.slice(CC.raiz.length) : null; }
  function partes(rel) {
    var u = new URL(rel, CC.raiz), p = new URLSearchParams(u.search);
    ['mes', 'pessoa', 'situacao'].forEach(function (k) { p.delete(k); }); p.sort();
    var caminho = relativo(u.origin + u.pathname) || '';
    return { caminho: caminho, pasta: caminho.split('/').length > 1 ? caminho.split('/')[0] : '', chave: caminho + '?' + p };
  }
  /* O mês escolhido acompanha a pessoa na volta para carteira ou imóvel. */
  function comMes(rel) {
    var mes = CC.parametro('mes');
    if (!mes || !/(carteira|imovel)\.html/.test(rel)) return rel;
    var u = new URL(rel, CC.raiz); u.searchParams.set('mes', mes);
    return relativo(u.href);
  }
  function anotarSaida(a) {
    var para = relativo(a.href), secao = a.closest('section[id]');
    if (!para || !pagina) return;
    var u = new URL(g.location.href), ativo = ativoAgora();
    if (secao && !a.closest('dialog')) u.hash = secao.id;
    if (pagina.ativo === 'carteira' && u.hash === '#imoveis') ativo = 'imoveis';
    var menu = MENUS[pagina.visao] && MENUS[pagina.visao].itens.filter(function (i) { return i.id === ativo; })[0];
    var eu = partes(relativo(u.href) || '');
    E.guardar('rota', { de: relativo(u.href), para: partes(para).chave, nivel: nivel(eu.caminho), secao: ativo,
      rotulo: nivel(eu.caminho) === 0 && menu ? menu.rotulo : (doc.getElementById('titulo-pagina') || {}).textContent || 'Voltar' });
  }
  function origemDaPagina() {
    var rota = E.obter('rota'), eu = partes(relativo(g.location.href) || ''), origens = E.obter('origens', {});
    if (rota) {
      if (rota.para === eu.chave && rota.de && partes(rota.de).pasta === eu.pasta && rota.nivel < nivel(eu.caminho)) {
        origens[eu.chave] = { href: rota.de, rotulo: rota.rotulo, secao: rota.secao };
        E.guardar('origens', origens);
      }
      E.guardar('rota', null);
    }
    return origens[eu.chave] || null;
  }
  /* Link clicado: pergunta antes de perder o que foi digitado e anota a saída. Fase de captura, para valer em qualquer página. */
  function aoSeguirLink(ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    var cru = a.getAttribute('href');
    if (cru.charAt(0) === '#' || !/^(https?|file):/.test(a.href)) return;
    if (a.closest('.troca')) E.guardar('trocou', true);
    if (!CC.form.alterado || !CC.form.alterado()) { anotarSaida(a); return; }
    ev.preventDefault(); ev.stopPropagation();
    CC.confirmar({ titulo: 'Sair sem salvar?', texto: 'O que você digitou nesta página será perdido.', confirmar: 'Sair sem salvar', cancelar: 'Continuar aqui' })
      .then(function (sim) { if (sim) { anotarSaida(a); g.location.href = a.href; } });
  }
  doc.addEventListener('click', aoSeguirLink, true);

  /* CC.voltar('dono/imovel.html?id=mirante', 'Mirante 204') : destino padrão do Voltar quando a página só o descobre depois
     de ler os dados. Se a pessoa veio de outro lugar do app, vale a origem. Devolve { href, rotulo } em uso; use no Cancelar. */
  CC.voltar = function (href, rotulo) {
    if (!voltar) return null;
    if (href && !voltar.daOrigem) {
      voltar.href = comMes(href); voltar.rotulo = rotulo || voltar.rotulo;
      Array.prototype.forEach.call(doc.querySelectorAll('.cabeca__voltar, .topo__voltar'), function (a) {
        a.setAttribute('href', CC.url(voltar.href)); (a.querySelector('span') || a.lastChild).textContent = voltar.rotulo;
      });
    }
    return voltar;
  };

  /* Primeira página de cada visão. No primeiro uso, sem imóvel, leva ao primeiro acesso. */
  CC.inicioDe = function (visao, pessoaId) {
    var K = CC.contas, id = pessoaId || (CC.estado.pessoa() || {}).id;
    if (visao === 'dono') return K.imoveisDoDono(id).length ? 'dono/carteira.html' : 'dono/primeiro-acesso.html';
    return K.imoveisDaAgenda(id).length ? 'gerenciador/agenda.html' : 'gerenciador/primeiro-acesso.html';
  };

  function elemento(tag, classe, html) { var e = doc.createElement(tag); if (classe) e.className = classe; if (html != null) e.innerHTML = html; return e; }
  function marca(href) { return '<a class="marca" href="' + CC.url(href) + '" aria-label="Conta da Casa, início">' + CC.marcaSvg + '<span class="marca__nome">Conta da Casa</span></a>'; }
  function ativoAgora() { return pagina.ativo === 'carteira' && g.location.hash === '#imoveis' ? 'imoveis' : pagina.ativo; }
  function itensMenu(visao, classe) {
    var ativo = ativoAgora();
    return MENUS[visao].itens.map(function (i) {
      return '<a class="' + classe + '" data-menu="' + i.id + '" href="' + CC.url(i.href) + '"' + (i.id === ativo ? ' aria-current="page"' : '') + '>' + CC.icone(i.icone) + '<span>' + i.rotulo + '</span></a>';
    }).join('');
  }
  function troca(pessoa, visao) {
    if (!pessoa || pessoa.papel !== 'ambos') return '';
    var veio = E.obter('trocou') ? ' troca--veio' : '';
    function lado(v, rotulo) {
      return '<a href="' + CC.url(MENUS[v].inicio) + '"' + (v === visao ? ' aria-current="true"' : '') + ' aria-label="Ver como ' + rotulo.toLowerCase() + '">' + rotulo + '</a>';
    }
    return '<nav class="troca troca--' + visao + veio + '" aria-label="Trocar de visão">' + lado('dono', 'Dona') + lado('gerenciador', 'Gerenciadora') + '</nav>';
  }

  /* Folha do "+": o que lançar. */
  CC.lancar = function () {
    var m = MENUS[pagina.visao]; if (!m) return;
    CC.folha.abrir({ titulo: 'O que você quer lançar?', html: '<ul class="escolhas">' + m.mais.map(function (x) {
      return '<li><a class="escolha" href="' + CC.url(x.href) + '">' + CC.icone(x.icone) + '<span><b>' + x.rotulo + '</b><small>' + x.nota + '</small></span>' + CC.icone('seta', 16) + '</a></li>';
    }).join('') + '</ul>' });
  };

  /* Folha da demonstração: quem está vendo, trocar visão, situação do mês, recomeçar. */
  CC.demonstracao = function () {
    var p = CC.estado.pessoa(), atual = CC.estado.situacao();
    var quem = p && pagina.visao !== 'publica' ? '<p class="apoio">Você está vendo como <b>' + esc(p.nome) + '</b>, ' + esc(p.rotulo) + '. Os dados são de exemplo.</p>'
      : '<p class="apoio">Protótipo com dados de exemplo. Nada aqui é real nem fica salvo.</p>';
    var d = CC.folha.abrir({ titulo: 'Demonstração', html: quem +
      '<h3>Situação do mês</h3><ul class="escolhas" style="margin-top:4px">' + CC.dados.situacoes.map(function (s) {
        return '<li><button type="button" class="escolha escolha--sem-icone" data-situacao="' + s.id + '"' + (s.id === atual ? ' aria-current="true"' : '') + '><span><b>' + s.nome + '</b><small>' + s.texto + '</small></span>' +
          (s.id === atual ? '<span class="escolha__marca">Em uso</span>' : CC.icone('seta', 16)) + '</button></li>';
      }).join('') + '</ul><h3>Apresentação</h3><ul class="escolhas" style="margin-top:4px">' +
      '<li><a class="escolha" href="' + CC.url('visoes.html') + '">' + CC.icone('trocar') + '<span><b>Trocar visão</b><small>Voltar ao início e escolher dono, gerenciador ou os dois</small></span>' + CC.icone('seta', 16) + '</a></li>' +
      (pagina.apresentacao ? '' : '<li><a class="escolha" href="' + CC.url('index.html') + '">' + CC.icone('fechamentos') + '<span><b>Sobre o projeto</b><small>A apresentação: o que é e como funciona</small></span>' + CC.icone('seta', 16) + '</a></li>') +
      '<li><a class="escolha" href="' + CC.url('instalar.html') + '">' + CC.icone('celular') + '<span><b>Instalar no celular</b><small>Passo a passo para Android e iPhone</small></span>' + CC.icone('seta', 16) + '</a></li>' +
      '<li><button type="button" class="escolha" data-recomecar>' + CC.icone('recomecar') + '<span><b>Recomeçar demonstração</b><small>Apaga o que foi criado nesta apresentação</small></span>' + CC.icone('seta', 16) + '</button></li></ul>' });
    d.addEventListener('click', function (ev) {
      var s = ev.target.closest('button[data-situacao]'); /* o body também tem data-situacao */
      if (s) {
        if (s.getAttribute('data-situacao') === atual) { d.close(); return; }
        CC.trocarSituacao(s.getAttribute('data-situacao')).then(function (sim) {
          if (sim) { E.avisarDepois('Situação: ' + E.situacaoNome()); g.location.reload(); }
        });
      } else if (ev.target.closest('[data-recomecar]')) CC.recomecar();
    });
  };
  /* Trocar a situação apaga o que foi criado: se houver algo, pergunta antes. Devolve Promise de true (trocou) ou false. */
  CC.trocarSituacao = function (id) {
    var pergunta = E.temCriacoes() && id !== E.situacao()
      ? CC.confirmar({ titulo: 'Trocar a situação do mês?', texto: 'O que você criou ou marcou nesta apresentação será apagado.', confirmar: 'Trocar e apagar', cancelar: 'Continuar aqui' })
      : Promise.resolve(true);
    return pergunta.then(function (sim) { if (sim) E.definirSituacao(id); return !!sim; });
  };
  CC.recomecar = function () {
    CC.confirmar({ titulo: 'Recomeçar a demonstração?', texto: 'Tudo o que foi criado ou marcado nesta apresentação volta ao estado inicial.', confirmar: 'Recomeçar', cancelar: 'Continuar aqui' })
      .then(function (sim) { if (sim) { CC.estado.recomecar(); CC.irCom('index.html', 'Demonstração recomeçada'); } });
  };

  function cabeca(o) {
    var v = o.voltar ? '<a class="cabeca__voltar" href="' + CC.url(o.voltar.href) + '">' + CC.icone('voltar', 20) + esc(o.voltar.rotulo || 'Voltar') + '</a>' : '';
    return v + '<div class="cabeca__linha"><div><h1 id="titulo-pagina">' + esc(o.titulo || '') + '</h1><p class="cabeca__sub"' + (o.sub ? '' : ' hidden') + '>' + esc(o.sub || '') + '</p></div>' +
      '<div class="cabeca__acoes">' + (o.acoes || '') + '</div></div>';
  }

  /* CC.pagina({ visao: 'dono'|'gerenciador'|'publica', ativo, titulo, sub, voltar: { href, rotulo }, acoes (HTML),
                 largura: 'media'|'larga' (só páginas abertas), semCabeca, inicio (visoes.html), apresentacao (index.html), topo: { href, rotulo } })
     ativo: item do menu aceso; com ativo: null, acende a seção de onde a pessoa veio, ou a de `secao` (padrão da página).
     Chame uma vez, no começo do script da página. Devolve { pessoa, visao, situacao, voltar: { href, rotulo } }.
     voltar já considera de onde a pessoa veio: use o mesmo no Cancelar do formulário (CC.url(ctx.voltar.href)). */
  CC.pagina = function (o) {
    pagina = o = Object.assign({ visao: 'publica' }, o);
    var visao = o.visao, comMenu = !!MENUS[visao];
    var pessoa = comMenu ? CC.estado.entrarNaVisao(visao) : CC.estado.pessoa();
    var corpo = doc.body, main = doc.getElementById('conteudo');
    var origem = comMenu && o.voltar ? origemDaPagina() : null;
    if (o.voltar) {
      voltar = origem ? { href: comMes(origem.href), rotulo: origem.rotulo, daOrigem: true } : { href: comMes(o.voltar.href), rotulo: o.voltar.rotulo || 'Voltar' };
      o.voltar = voltar;
    }
    if (o.ativo == null) o.ativo = (origem && origem.secao) || o.secao || null;
    corpo.classList.add('visao-' + visao); if (comMenu) corpo.classList.add('com-barra');
    corpo.setAttribute('data-situacao', CC.estado.situacao());

    var dentro = elemento('div'); dentro.id = 'pagina';
    while (main.firstChild) dentro.appendChild(main.firstChild);
    main.classList.add('conteudo'); if (o.largura) main.classList.add('conteudo--' + o.largura); main.setAttribute('aria-labelledby', 'titulo-pagina');
    if (!o.semCabeca) main.appendChild(elemento('header', 'cabeca', cabeca(o)));
    main.appendChild(dentro);

    var casca = elemento('div', 'casca' + (comMenu ? ' casca--menu' : '')), palco = elemento('div', 'palco');
    var pessoaRotulo = pessoa ? esc(pessoa.nome) + ', ' + esc(pessoa.rotulo) + '. ' : '';
    var topoEsq = comMenu && o.voltar ? '<a class="topo__voltar" href="' + CC.url(o.voltar.href) + '">' + CC.icone('voltar') + '<span>' + esc(o.voltar.rotulo || 'Voltar') + '</span></a>'
      : marca(comMenu ? MENUS[visao].inicio : (o.inicio || o.apresentacao) ? 'index.html' : 'visoes.html');
    var topoDir = comMenu ? '<button type="button" class="topo__pessoa" data-demo aria-label="' + pessoaRotulo + 'Opções da demonstração"><span class="sigla" aria-hidden="true">' + pessoa.iniciais + '</span></button>'
      : o.topo ? '<a class="topo__acao" href="' + CC.url(o.topo.href) + '">' + esc(o.topo.rotulo) + '</a>' : '';
    palco.appendChild(elemento('header', 'topo', topoEsq + topoDir));
    var trocaHtml = comMenu ? troca(pessoa, visao) : '';
    if (trocaHtml) { palco.insertAdjacentHTML('beforeend', trocaHtml); E.guardar('trocou', null); }
    corpo.insertBefore(casca, main);
    palco.appendChild(main);
    palco.appendChild(elemento('footer', 'proto' + (o.largura ? ' conteudo--' + o.largura : ''),
      '<p class="proto__aviso">Protótipo com dados de exemplo. As fotos também são de exemplo, não dos imóveis.</p><div class="proto__links">' +
      (o.apresentacao ? '<a href="' + CC.url('visoes.html') + '">Abrir o protótipo</a>' : '<a href="' + CC.url('index.html') + '">Sobre o projeto</a>' + (o.inicio ? '' : '<a href="' + CC.url('visoes.html') + '">Trocar visão</a>')) +
      '<button type="button" data-demo>Situação: ' + CC.estado.situacaoNome() + '</button>' +
      '<button type="button" data-recomecar>Recomeçar demonstração</button></div>'));

    if (comMenu) {
      casca.appendChild(elemento('aside', 'lateral', marca(MENUS[visao].inicio) + trocaHtml +
        '<nav class="menu" aria-label="Principal">' + itensMenu(visao, 'menu__item') + '</nav>' +
        '<button type="button" class="botao botao--principal botao--bloco" data-lancar>' + CC.icone('mais', 20) + 'Lançar</button>' +
        '<div class="lateral__pe"><button type="button" class="lateral__pessoa" data-demo aria-label="' + pessoaRotulo + 'Opções da demonstração"><span class="sigla" aria-hidden="true">' + pessoa.iniciais + '</span>' +
        '<span><b>' + esc(pessoa.nome) + '</b><small>' + esc(pessoa.rotulo.charAt(0).toUpperCase() + pessoa.rotulo.slice(1)) + '</small></span></button></div>'));
    }
    casca.appendChild(palco);
    if (comMenu) {
      casca.appendChild(elemento('nav', 'barra', itensMenu(visao, 'barra__item') +
        '<button type="button" class="barra__item barra__mais" data-lancar aria-haspopup="dialog"><span class="barra__sinal">' + CC.icone('mais') + '</span><span>Lançar</span></button>'));
      casca.lastChild.setAttribute('aria-label', 'Principal');
    }
    corpo.insertBefore(elemento('a', 'pular', 'Pular para o conteúdo'), corpo.firstChild).setAttribute('href', '#conteudo');

    corpo.addEventListener('click', function (ev) {
      if (ev.target.closest('dialog')) return;
      if (ev.target.closest('[data-lancar]')) CC.lancar();
      else if (ev.target.closest('[data-demo]')) CC.demonstracao();
      else if (ev.target.closest('[data-recomecar]')) CC.recomecar();
    });
    g.addEventListener('hashchange', function () {
      var ativo = ativoAgora();
      Array.prototype.forEach.call(doc.querySelectorAll('[data-menu]'), function (a) {
        if (a.getAttribute('data-menu') === ativo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    });
    g.addEventListener('pageshow', function (ev) { if (ev.persisted) g.location.reload(); });
    var aviso = CC.estado.pegarAviso();
    if (aviso) setTimeout(function () { CC.avisar(aviso); }, 250);
    return { pessoa: pessoa, visao: visao, situacao: CC.estado.situacao(), voltar: voltar };
  };

  /* Item recém-salvo (.recem): o destaque só começa quando o item aparece na tela. Sem IntersectionObserver, roda na chegada. */
  var olheiro = null;
  if (g.IntersectionObserver) {
    try {
      olheiro = new g.IntersectionObserver(function (vistos) {
        vistos.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('recem--acesa'); olheiro.unobserve(v.target); } });
      }, { threshold: 0.6, rootMargin: '-56px 0px -64px 0px' }); /* desconta a barra de cima e a de baixo */
      doc.documentElement.classList.add('recem-espera');
    } catch (e) { olheiro = null; }
  }
  function acenderRecem(raiz) {
    if (!olheiro) return;
    Array.prototype.forEach.call(raiz.querySelectorAll('.recem:not(.recem--acesa)'), function (el) { olheiro.observe(el); });
  }
  CC.acenderRecem = acenderRecem;
  /* Item que entra na página por outro caminho (sem CC.conteudo) também é observado. */
  if (olheiro && g.MutationObserver) {
    var espera = 0;
    new g.MutationObserver(function () {
      if (espera) return;
      espera = g.setTimeout(function () { espera = 0; acenderRecem(doc); }, 50);
    }).observe(doc.documentElement, { childList: true, subtree: true });
  }

  /* CC.conteudo(html): põe o HTML na página (abaixo do título) e devolve o elemento. */
  CC.conteudo = function (html) {
    var el = doc.getElementById('pagina');
    el.innerHTML = html;
    acenderRecem(el);
    if (g.location.hash.length > 1) { var alvo = doc.getElementById(g.location.hash.slice(1)); if (alvo) alvo.scrollIntoView(); }
    return el;
  };
  /* CC.titulo('Reserva de Bia', 'Mirante 204'): troca título, subtítulo e o título da aba. */
  CC.titulo = function (titulo, sub) {
    doc.getElementById('titulo-pagina').textContent = titulo;
    var s = doc.querySelector('.cabeca__sub'); s.textContent = sub || ''; s.hidden = !sub;
    doc.title = titulo + ' · Conta da Casa';
  };
  CC.acoes = function (html) { doc.querySelector('.cabeca__acoes').innerHTML = html; };
})(typeof window !== 'undefined' ? window : globalThis);
