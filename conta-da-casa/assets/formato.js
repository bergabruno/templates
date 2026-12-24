/* Conta da Casa: dinheiro, datas e texto. Datas sempre como 'AAAA-MM-DD', meses como 'AAAA-MM'. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var NBSP = '\u00a0';
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  CC.esc = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function milhar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  /* 6430 -> "R$ 6.430,00" (espaço que não quebra). opcoes.sinal: true mostra + ou −. */
  CC.dinheiro = function (v, opcoes) {
    opcoes = opcoes || {};
    var n = Math.round(Math.abs(Number(v) || 0) * 100);
    var texto = 'R$' + NBSP + milhar(Math.floor(n / 100)) + ',' + ('0' + (n % 100)).slice(-2);
    var negativo = Number(v) < 0;
    if (opcoes.sinal) return (negativo ? '\u2212' : '+') + NBSP + texto;
    return negativo ? '\u2212' + NBSP + texto : texto;
  };

  /* HTML do valor com centavos menores. opcoes.sinal: '+', '-' ou true (pelo valor). */
  CC.valor = function (v, opcoes) {
    opcoes = opcoes || {};
    var n = Math.round(Math.abs(Number(v) || 0) * 100);
    var sinal = opcoes.sinal === true ? (Number(v) < 0 ? '-' : '+') : (opcoes.sinal || (Number(v) < 0 ? '-' : ''));
    var marca = sinal === '-' ? '\u2212' + NBSP : sinal === '+' ? '+' + NBSP : '';
    var falado = (sinal === '-' ? 'menos ' : '') + CC.dinheiro(Math.abs(v));
    return '<span class="valor' + (opcoes.classe ? ' ' + opcoes.classe : '') + '" aria-label="' + falado + '">' +
      '<span aria-hidden="true">' + marca + '<span class="valor__rs">R$</span>' + NBSP + milhar(Math.floor(n / 100)) +
      '<span class="valor__cent">,' + ('0' + (n % 100)).slice(-2) + '</span></span></span>';
  };

  /* "1.234,50" ou "1234.5" -> 1234.5. Vazio ou inválido -> NaN. */
  CC.lerDinheiro = function (texto) {
    var t = String(texto == null ? '' : texto).replace(/[R$\s\u00a0]/g, '');
    if (!t) return NaN;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : NaN;
  };

  function partes(iso) { var p = String(iso).split('-'); return { a: +p[0], m: +p[1], d: +p[2] }; }
  function dois(n) { return ('0' + n).slice(-2); }
  function utc(iso) { var p = partes(iso); return Date.UTC(p.a, p.m - 1, p.d || 1); }

  CC.data = function (iso) { if (!iso) return ''; var p = partes(iso); return dois(p.d) + '/' + dois(p.m) + '/' + p.a; };
  CC.dataCurta = function (iso) { if (!iso) return ''; var p = partes(iso); return dois(p.d) + '/' + dois(p.m); };
  CC.diaSemana = function (iso) { return DIAS[new Date(utc(iso)).getUTCDay()]; };
  /* "quinta, 7 de janeiro" */
  CC.dataExtenso = function (iso) { var p = partes(iso); return CC.diaSemana(iso) + ', ' + p.d + ' de ' + MESES[p.m - 1]; };
  /* "04 a 08/12" ou "26/12 a 02/01" */
  CC.periodo = function (entrada, saida) {
    var a = partes(entrada), b = partes(saida);
    return a.m === b.m ? dois(a.d) + ' a ' + CC.dataCurta(saida) : CC.dataCurta(entrada) + ' a ' + CC.dataCurta(saida);
  };
  CC.noites = function (entrada, saida) { return Math.round((utc(saida) - utc(entrada)) / 864e5); };
  CC.diasEntre = function (de, ate) { return Math.round((utc(ate) - utc(de)) / 864e5); };
  CC.somarDias = function (iso, n) { return new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10); };

  CC.mesDe = function (iso) { return iso ? String(iso).slice(0, 7) : null; };
  CC.mesAtual = function () { return CC.mesDe(CC.HOJE); };
  /* "dezembro" ou, com ano, "dezembro de 2026" */
  CC.mesNome = function (mes, comAno) { var p = partes(mes + '-01'); return MESES[p.m - 1] + (comAno ? ' de ' + p.a : ''); };
  CC.mesTitulo = function (mes, comAno) { var t = CC.mesNome(mes, comAno); return t.charAt(0).toUpperCase() + t.slice(1); };
  CC.mesVizinho = function (mes, passo) {
    var p = partes(mes + '-01'); var d = new Date(Date.UTC(p.a, p.m - 1 + passo, 1));
    return d.getUTCFullYear() + '-' + dois(d.getUTCMonth() + 1);
  };
  /* "hoje", "amanhã", "sábado, 09/01" */
  CC.quando = function (iso) {
    var d = CC.diasEntre(CC.HOJE, iso);
    if (d === 0) return 'hoje'; if (d === 1) return 'amanhã'; if (d === -1) return 'ontem';
    return CC.diaSemana(iso) + ', ' + CC.dataCurta(iso);
  };

  /* Lê parâmetro do endereço. CC.parametro('id') */
  CC.parametro = function (nome) {
    try { return new URLSearchParams(g.location.search).get(nome); } catch (e) { return null; }
  };

  CC.plural = function (n, um, varios) { return n + ' ' + (n === 1 ? um : varios); };
})(typeof window !== 'undefined' ? window : globalThis);
