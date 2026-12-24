/* Conta da Casa: estado da apresentação (sessionStorage, com reserva em memória)
   e a base em uso: dados de exemplo + situação + o que foi criado ou alterado. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var CHAVE = 'conta-da-casa:v1';
  var TIPOS = { imoveis: 'i', reservas: 'r', despesas: 'd', ocorrencias: 'o', parcelas: 'p', vinculos: 'v' };
  var memoria = null, forcada = null;

  function novo() {
    return { pessoa: null, visao: null, situacao: 'andamento', entrou: false, seq: 100,
      criados: {}, alteracoes: {}, fechamentos: {}, historico: {}, extras: {}, aviso: null, recem: null };
  }
  function ler() {
    if (forcada) return forcada;
    if (memoria) return memoria;
    try {
      var t = g.sessionStorage && g.sessionStorage.getItem(CHAVE);
      if (t) memoria = Object.assign(novo(), JSON.parse(t));
    } catch (e) { memoria = null; }
    if (!memoria) memoria = novo();
    return memoria;
  }
  function gravar(muda) {
    var e = ler();
    if (muda) muda(e);
    try { if (g.sessionStorage) g.sessionStorage.setItem(CHAVE, JSON.stringify(e)); } catch (err) { /* fica só em memória */ }
    return e;
  }
  function limparCriacoes(e) {
    e.criados = {}; e.alteracoes = {}; e.fechamentos = {}; e.historico = {}; e.extras = {}; e.seq = 100; e.recem = null;
  }
  function quem() { return ler().pessoa || 'helena'; }
  function parte(id, n) { return String(id).split('-')[n] || quem(); }
  function temPapel(pessoa, visao) { return pessoa && (pessoa.papel === visao || pessoa.papel === 'ambos'); }

  var E = CC.estado = {
    ler: ler,
    gravar: gravar,

    /* Pessoa em uso (objeto de CC.dados.pessoas) ou null. */
    pessoa: function () { return CC.dados.pessoas[ler().pessoa] || null; },
    visao: function () { return ler().visao; },
    definirPessoa: function (id, visao) {
      var p = CC.dados.pessoas[id];
      gravar(function (e) { e.pessoa = id; e.visao = visao || (p.papel === 'ambos' ? null : p.papel); });
    },
    /* Garante uma pessoa que sirva para a visão da página (link aberto direto). */
    entrarNaVisao: function (visao) {
      var p = E.pessoa();
      if (!temPapel(p, visao)) E.definirPessoa(visao === 'dono' ? 'helena' : 'caio', visao);
      else if (ler().visao !== visao) gravar(function (e) { e.visao = visao; });
      return E.pessoa();
    },

    situacao: function () { return ler().situacao; },
    situacaoNome: function () {
      var s = E.situacao();
      return CC.dados.situacoes.filter(function (x) { return x.id === s; })[0].nome;
    },
    /* Trocar a situação limpa o que foi criado, mantém a pessoa. */
    definirSituacao: function (id) {
      if (!CC.dados.fechamentos[id]) return;
      gravar(function (e) { if (e.situacao !== id) { limparCriacoes(e); e.situacao = id; } });
    },
    recomecar: function () { memoria = novo(); gravar(); },
    /* Há algo criado, alterado ou marcado nesta apresentação? (para confirmar antes de apagar) */
    temCriacoes: function () {
      var e = ler();
      return ['criados', 'alteracoes', 'fechamentos', 'historico'].some(function (k) { return Object.keys(e[k] || {}).length > 0; });
    },

    entrou: function () { return !!ler().entrou; },
    marcarEntrada: function (email) { gravar(function (e) { e.entrou = true; e.extras.email = email || null; }); },

    /* Cria item e devolve com id. tipo: imoveis, reservas, despesas, ocorrencias, parcelas, vinculos. */
    criar: function (tipo, item, texto) {
      var feito = null;
      gravar(function (e) {
        e.seq += 1;
        feito = Object.assign({}, item, { id: item.id || TIPOS[tipo] + e.seq, criadoNaDemo: true });
        (e.criados[tipo] = e.criados[tipo] || []).push(feito);
        e.recem = { chave: tipo + ':' + feito.id, em: Date.now() };
      });
      E.registrar(tipo, feito.id, texto || 'Lançamento criado');
      return feito;
    },
    /* Altera campos de qualquer item (de exemplo ou criado). texto vai para o histórico. */
    alterar: function (tipo, id, campos, texto) {
      gravar(function (e) {
        var t = e.alteracoes[tipo] = e.alteracoes[tipo] || {};
        t[id] = Object.assign({}, t[id], campos);
      });
      if (texto) E.registrar(tipo, id, texto);
    },
    registrar: function (tipo, id, texto, autor) {
      gravar(function (e) {
        var k = tipo + ':' + id;
        (e.historico[k] = e.historico[k] || []).push({ em: CC.HOJE, quem: autor || quem(), texto: texto });
      });
    },
    /* Histórico gravado nesta apresentação, do mais antigo ao mais novo. */
    historico: function (tipo, id) { return (ler().historico[tipo + ':' + id] || []).slice(); },

    /* Item recém-salvo: criar() marca sozinho; marcarRecem serve para o que foi só alterado.
       recem(tipo, id) responde true uma vez só (até 2 minutos depois) e apaga a marca. Na tela, use CC.recem. */
    marcarRecem: function (tipo, id) { gravar(function (e) { e.recem = { chave: tipo + ':' + id, em: Date.now() }; }); },
    recem: function (tipo, id) {
      var r = ler().recem;
      if (!r || r.chave !== tipo + ':' + id) return false;
      gravar(function (e) { e.recem = null; });
      return Date.now() - r.em < 120000;
    },

    /* Envio e conferência: situação de exemplo + o que foi feito agora. */
    fechamento: function (id) {
      var e = ler();
      return Object.assign({ enviadoEm: null, conferidoEm: null, repasseEm: null, comentarios: [], marcas: {} },
        CC.dados.fechamentos[e.situacao][id], e.fechamentos[id]);
    },
    mudarFechamento: function (id, campos, texto, autor) {
      gravar(function (e) { e.fechamentos[id] = Object.assign({}, e.fechamentos[id], campos); });
      if (texto) E.registrar('fechamentos', id, texto, autor);
    },
    /* Marcas de conferência de quem fecha (ex.: imóvel conferido). Ficam no estado e somem ao trocar a situação.
       marcaFechamento(id, 'mirante') -> valor ou undefined; marcasFechamento(id) -> { chave: valor } */
    marcasFechamento: function (id) { return Object.assign({}, E.fechamento(id).marcas); },
    marcaFechamento: function (id, chave) { return E.fechamento(id).marcas[chave]; },
    marcarFechamento: function (id, chave, valor) {
      var m = E.marcasFechamento(id);
      if (valor === false || valor == null) delete m[chave]; else m[chave] = valor;
      E.mudarFechamento(id, { marcas: m });
    },
    /* O autor sai do próprio fechamento (mês-gerenciador-dono), não de quem está com a tela aberta:
       quem envia é sempre o gerenciador; quem confere, comenta e recebe é sempre o dono. */
    enviarFechamento: function (id) { E.mudarFechamento(id, { enviadoEm: CC.HOJE }, 'Fechamento enviado pelo WhatsApp', parte(id, 2)); },
    conferirFechamento: function (id) { E.mudarFechamento(id, { conferidoEm: CC.HOJE }, 'Fechamento conferido', parte(id, 3)); },
    receberRepasse: function (id) { E.mudarFechamento(id, { repasseEm: CC.HOJE }, 'Repasse marcado como recebido', parte(id, 3)); },
    comentarFechamento: function (id, texto) {
      var lista = E.fechamento(id).comentarios.concat([{ de: parte(id, 3), em: CC.HOJE, texto: texto }]);
      E.mudarFechamento(id, { comentarios: lista }, 'Comentário: ' + texto, parte(id, 3));
    },

    /* Gaveta livre para o que não couber acima. */
    obter: function (chave, padrao) { var v = ler().extras[chave]; return v === undefined ? padrao : v; },
    guardar: function (chave, valor) { gravar(function (e) { e.extras[chave] = valor; }); },

    /* Aviso rápido que aparece na próxima página aberta. */
    avisarDepois: function (texto) { gravar(function (e) { e.aviso = texto; }); },
    pegarAviso: function () { var a = ler().aviso; if (a) gravar(function (e) { e.aviso = null; }); return a; }
  };

  /* Base em uso. Sempre ler por aqui (ou pelas contas), nunca direto de CC.dados. */
  CC.base = function () {
    var e = ler(), vazio = e.situacao === 'primeiro', b = {};
    Object.keys(TIPOS).forEach(function (tipo) {
      var alt = e.alteracoes[tipo] || {};
      b[tipo] = (vazio ? [] : CC.dados[tipo]).concat(e.criados[tipo] || []).map(function (o) {
        return alt[o.id] ? Object.assign({}, o, alt[o.id]) : o;
      });
    });
    return b;
  };
  function achar(tipo) {
    return function (id) { return CC.base()[tipo].filter(function (o) { return o.id === id; })[0] || null; };
  }
  CC.imovel = achar('imoveis');
  CC.reserva = achar('reservas');
  CC.despesa = achar('despesas');
  CC.ocorrencia = achar('ocorrencias');
  CC.parcela = achar('parcelas');
  CC.vinculo = achar('vinculos');
  /* Roda fn vendo os dados de exemplo de outra situação, sem mexer no estado. Para ilustrações. */
  CC.comSituacao = function (situacao, fn) {
    forcada = Object.assign(novo(), { situacao: situacao, pessoa: ler().pessoa });
    try { return fn(); } finally { forcada = null; }
  };
  CC.pessoa = function (id) { return CC.dados.pessoas[id] || null; };
  CC.temPapel = temPapel;

  /* Atalhos de apresentação: ?situacao=fechado e ?pessoa=livia no endereço. */
  if (g.location && g.location.search) {
    var s = CC.parametro('situacao'), p = CC.parametro('pessoa');
    if (s) E.definirSituacao(s);
    if (p && CC.dados.pessoas[p] && p !== 'otavio') E.definirPessoa(p);
    if (s || p) {
      try {
        var u = new URL(g.location.href);
        u.searchParams.delete('situacao'); u.searchParams.delete('pessoa');
        g.history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) { /* endereço fica como está */ }
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
