/* Conta da Casa: apresentação (index.html). Os números vêm das contas comuns, nunca digitados.
   Movimento: seções entram ao rolar, a folha de dezembro se monta uma vez e os passos trocam de tela no toque.
   Sem IntersectionObserver ou com "reduzir movimento", nada fica escondido. */
(function () {
  var U = CC.ui, K = CC.contas, esc = CC.esc, doc = document, raiz = doc.documentElement;
  var FECH = '2026-12-caio-helena';
  CC.pagina({ visao: 'publica', apresentacao: true, semCabeca: true, largura: 'larga', topo: { href: 'visoes.html', rotulo: 'Abrir o protótipo' } });

  function todos(sel, de) { return Array.prototype.slice.call((de || doc).querySelectorAll(sel)); }
  function por(sel, html) { todos(sel).forEach(function (e) { e.innerHTML = html; }); }
  function lista(nomes) { return nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0] || ''; }

  /* Exemplo fixo: dezembro, como fica na situação "Mês em andamento", seja qual for a situação escolhida. */
  CC.comSituacao('andamento', function () {
    var f = K.fechamento(FECH), ger = f.gerenciador, dono = f.dono, mes = CC.mesNome(f.mes);
    var apelidos = f.imoveis.map(function (x) { return x.imovel.apelido; });
    por('[data-folha]', '<article class="papel" aria-label="Exemplo de fechamento">' +
      '<div class="papel__topo"><h2>Fechamento de ' + mes + '</h2><span class="legenda">Exemplo</span></div>' +
      '<p class="papel__de">De ' + esc(ger.nome) + ' para ' + esc(dono.nome) + '. ' + esc(lista(apelidos)) + '.</p>' +
      U.extratoRepasse(f.total, { total: 'Repasse para ' + dono.primeiro, compacto: true }) +
      '<p class="papel__pe">Assim o mês chega ao dono, com cada número aberto.</p></article>');
    por('[data-dono]', esc(dono.primeiro));
    por('[data-mes]', mes);
    por('[data-repasse]', CC.valor(f.total.repasse));
    por('[data-por-imovel]', lista(f.imoveis.map(function (x) { return esc(x.imovel.apelido) + ' com ' + CC.valor(x.resumo.repasse); })));
    var imoveis = K.imoveisDoGerenciador(ger.id), donos = K.donosDoGerenciador(ger.id);
    por('[data-cuida]', 'No exemplo, ' + esc(ger.primeiro) + ' cuida de ' + imoveis.length + ' imóveis de ' + donos.length + ' donos.');
  });
  var sits = CC.dados.situacoes.map(function (s) { return s.nome.toLowerCase(); });
  por('[data-situacoes]', esc(sits.slice(0, -1).join(', ') + ' ou ' + sits[sits.length - 1]));

  /* Entradas das visões: o mesmo destino de visoes.html, resolvido na situação em uso. */
  var VISOES = {
    dono: { pessoa: 'helena', visao: 'dono' },
    gerenciador: { pessoa: 'caio', visao: 'gerenciador' },
    'os-dois': { pessoa: 'livia', visao: null, href: 'os-dois/index.html' },
    link: { href: 'link/fechamento.html?id=' + FECH }
  };
  todos('[data-ver]').forEach(function (a) {
    var v = VISOES[a.getAttribute('data-ver')];
    a.setAttribute('href', v.href || CC.inicioDe(v.visao, v.pessoa));
    if (v.pessoa) a.addEventListener('click', function () { CC.estado.definirPessoa(v.pessoa, v.visao); });
  });
  /* O link não força a situação. Quando o destino difere da foto, a legenda avisa o que vem na próxima tela. */
  var nota = doc.querySelector('[data-nota-link]'), fl = K.fechamento(FECH), aviso = '';
  if (CC.estado.situacao() === 'primeiro') aviso = 'No primeiro uso ainda não existe fechamento enviado. A próxima tela mostra um exemplo.';
  else if (fl && fl.estado === 'a_enviar') aviso = 'Nesta situação, ' + fl.gerenciador.primeiro + ' ainda não enviou. Na próxima tela, toque em Simular o envio de ' + fl.gerenciador.primeiro + '.';
  if (nota && aviso) { nota.textContent = aviso; nota.hidden = false; }

  /* Passos: abas. Um toque mostra a tela do passo; setas do teclado andam entre eles. */
  var passos = doc.querySelector('[data-passos]');
  if (passos) {
    var abas = todos('[role="tab"]', passos), paineis = todos('.ap-passo', passos), trilho = passos.querySelector('.ap-passos__trilho');
    var mostrar = function (i, focar) {
      abas.forEach(function (a, n) {
        a.setAttribute('aria-selected', String(n === i)); a.tabIndex = n === i ? 0 : -1;
        a.classList.toggle('feito', n < i);
        paineis[n].hidden = n !== i;
      });
      trilho.style.setProperty('--p', String(i / (abas.length - 1)));
      if (focar) abas[i].focus();
    };
    paineis.forEach(function (p) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', p.id.replace('passo-', 'aba-')); });
    passos.querySelector('[role="tablist"]').hidden = false;
    passos.classList.add('ap-passos--abas');
    abas.forEach(function (a, i) {
      a.addEventListener('click', function () { mostrar(i); });
      a.addEventListener('keydown', function (ev) {
        var para = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: abas.length - 1 }[ev.key];
        if (para == null) return;
        ev.preventDefault(); mostrar((para + abas.length) % abas.length, true);
      });
    });
    mostrar(0);
  }

  /* Entrada ao rolar. A classe que esconde só entra se der para mostrar depois. */
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.IntersectionObserver || calmo) return;
  try {
    var alvos = todos('[data-entra], [data-folha]');
    var ver = function (e) { e.classList.add('ap-vista'); olheiro.unobserve(e); };
    var olheiro = new IntersectionObserver(function (vistos) {
      vistos.forEach(function (v) {
        if (!v.isIntersecting) return;
        /* Quem pulou para o fim por um link não deixa nada escondido para trás. */
        var ate = alvos.indexOf(v.target);
        alvos.forEach(function (e, n) { if (n <= ate && !e.classList.contains('ap-vista')) ver(e); });
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
    raiz.classList.add('ap-anima');
    alvos.forEach(function (e) { olheiro.observe(e); });
  } catch (e) { raiz.classList.remove('ap-anima'); }
})();
