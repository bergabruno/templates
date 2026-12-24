/* Conta da Casa: campos e validação. O erro aponta o campo e nada do que foi digitado se perde. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var doc = g.document, esc = CC.esc;
  var vigiados = []; // formulários ligados: { form, base } para saber se algo foi digitado e não salvo
  function retrato(form) { return JSON.stringify(F.ler(form)); }

  var F = CC.form = {
    /* campo({ nome, rotulo, tipo, valor, ajuda, opcional, placeholder, opcoes, atributos })
       tipo: 'texto' (padrão) | 'dinheiro' | 'data' | 'email' | 'numero' | 'select' | 'area'
       opcoes (para select): [{ valor, rotulo }] ou ['Airbnb', ...] */
    campo: function (o) {
      var id = 'f-' + o.nome, v = o.valor == null ? '' : o.valor;
      var descr = (o.ajuda ? id + '-ajuda ' : '') + id + '-erro';
      var comum = ' id="' + id + '" name="' + esc(o.nome) + '" aria-describedby="' + descr + '"' + (o.atributos ? ' ' + o.atributos : '') +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '');
      var entrada;
      if (o.tipo === 'select') {
        entrada = '<select' + comum + '><option value="">Escolha</option>' + (o.opcoes || []).map(function (x) {
          var val = x.valor == null ? x : x.valor, rot = x.rotulo == null ? x : x.rotulo;
          return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(rot) + '</option>';
        }).join('') + '</select>';
      } else if (o.tipo === 'area') {
        entrada = '<textarea rows="3"' + comum + '>' + esc(v) + '</textarea>';
      } else if (o.tipo === 'dinheiro') {
        entrada = '<div class="campo__dinheiro"><input type="text" inputmode="decimal" autocomplete="off"' + comum + ' value="' + esc(v) + '"></div>';
      } else {
        var tipos = { data: 'type="date"', email: 'type="email" autocomplete="email" inputmode="email"', numero: 'type="text" inputmode="numeric" autocomplete="off"' };
        entrada = '<input ' + (tipos[o.tipo] || 'type="text"') + comum + ' value="' + esc(v) + '">';
      }
      return '<div class="campo" data-campo="' + esc(o.nome) + '"><label class="campo__rotulo" for="' + id + '">' + esc(o.rotulo) +
        (o.opcional ? ' <small>(opcional)</small>' : '') + '</label>' + entrada +
        (o.ajuda ? '<p class="campo__ajuda" id="' + id + '-ajuda">' + esc(o.ajuda) + '</p>' : '') +
        '<p class="campo__erro" id="' + id + '-erro" role="alert"></p></div>';
    },

    /* opcoes({ nome, rotulo, itens: [{ valor, rotulo, nota }], valor, lado, varios })
       Rádio em cartões de toque. varios: true vira caixas de marcar. */
    opcoes: function (o) {
      var marcados = [].concat(o.valor == null ? [] : o.valor).map(String);
      return '<div class="campo" data-campo="' + esc(o.nome) + '"><fieldset class="opcoes' + (o.lado ? ' opcoes--lado' : '') + '" aria-describedby="f-' + o.nome + '-erro">' +
        '<legend class="campo__rotulo" style="margin-bottom:6px;padding:0">' + esc(o.rotulo) + '</legend>' + o.itens.map(function (x, i) {
          var id = 'f-' + o.nome + '-' + i;
          return '<div><input type="' + (o.varios ? 'checkbox' : 'radio') + '" id="' + id + '" name="' + esc(o.nome) + '" value="' + esc(x.valor) + '"' +
            (marcados.indexOf(String(x.valor)) >= 0 ? ' checked' : '') + '><label for="' + id + '">' + esc(x.rotulo) + (x.nota ? '<small>' + esc(x.nota) + '</small>' : '') + '</label></div>';
        }).join('') + '</fieldset><p class="campo__erro" id="f-' + o.nome + '-erro" role="alert"></p></div>';
    },

    /* ler(form) -> { nome: valor }. Caixas com o mesmo nome viram lista. */
    ler: function (form) {
      var v = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name) return;
        if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; else if (!(el.name in v)) v[el.name] = ''; }
        else if (el.type === 'checkbox') { v[el.name] = v[el.name] || []; if (el.checked) v[el.name].push(el.value); }
        else v[el.name] = el.value.trim();
      });
      return v;
    },

    erro: function (form, nome, mensagem) {
      var caixa = form.querySelector('[data-campo="' + nome + '"]');
      if (!caixa) return;
      caixa.classList.add('campo--erro');
      caixa.querySelector('.campo__erro').textContent = mensagem === true ? '' : mensagem; // true: só marca o campo
      var el = caixa.querySelector('input, select, textarea');
      if (el) el.setAttribute('aria-invalid', 'true');
    },
    limpar: function (form, nome) {
      var alvo = nome ? form.querySelectorAll('[data-campo="' + nome + '"]') : form.querySelectorAll('.campo--erro');
      Array.prototype.forEach.call(alvo, function (caixa) {
        caixa.classList.remove('campo--erro');
        Array.prototype.forEach.call(caixa.querySelectorAll('[aria-invalid]'), function (el) { el.removeAttribute('aria-invalid'); });
      });
      if (!nome) { var r = form.querySelector('.form__erros'); if (r) r.remove(); }
    },

    /* validar(form, regras) -> { ok, valores, erros }
       regras: { nome: { obrigatorio: 'Mensagem', dinheiro: true, minimo: 0.01, inteiro: true, entre: [1, 31],
                         email: true, depoisDe: 'outroCampo', teste: function (valor, valores) { return 'mensagem' ou null; } } }
       teste pode devolver true: o campo fica marcado sem texto (quando o aviso já está em outro lugar da tela).
       Campos de dinheiro e inteiro voltam como número em valores. Mostra os erros e leva o foco ao primeiro. */
    validar: function (form, regras) {
      var v = F.ler(form), erros = {};
      F.limpar(form);
      Object.keys(regras).forEach(function (nome) {
        var r = regras[nome], bruto = v[nome], vazio = bruto == null || bruto === '' || (Array.isArray(bruto) && !bruto.length), msg = null;
        if (vazio) { if (r.obrigatorio) msg = r.obrigatorio === true ? 'Preencha este campo.' : r.obrigatorio; else if (r.dinheiro) v[nome] = 0; }
        else if (r.dinheiro) {
          var n = CC.lerDinheiro(bruto);
          if (isNaN(n)) msg = 'Digite só o valor, como 1.200,00.';
          else if (r.minimo != null && n < r.minimo) msg = r.minimo > 0 && r.minimo <= 0.01 ? 'O valor precisa ser maior que zero.' : 'O valor mínimo é ' + CC.dinheiro(r.minimo) + '.';
          else v[nome] = n;
        } else if (r.inteiro || r.entre) {
          var i = Number(bruto);
          if (!/^\d+$/.test(bruto)) msg = 'Digite só números.';
          else if (r.entre && (i < r.entre[0] || i > r.entre[1])) msg = 'Use um número de ' + r.entre[0] + ' a ' + r.entre[1] + '.';
          else v[nome] = i;
        } else if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(bruto)) msg = 'Confira o e-mail. Exemplo: nome@email.com';
        if (!msg && !vazio && r.depoisDe && v[r.depoisDe] && bruto <= v[r.depoisDe]) msg = 'A saída precisa ser depois da entrada.';
        if (!msg && r.teste) msg = r.teste(v[nome], v) || null;
        if (msg) erros[nome] = msg;
      });
      var nomes = Object.keys(erros);
      nomes.forEach(function (nome) { F.erro(form, nome, erros[nome]); });
      if (nomes.length) {
        var resumo = doc.createElement('div');
        resumo.className = 'form__erros'; resumo.setAttribute('role', 'alert'); resumo.tabIndex = -1;
        resumo.innerHTML = '<b>' + 'Falta acertar ' + CC.plural(nomes.length, 'campo', 'campos') + '.' + '</b>' +
          'O que você digitou continua aqui.';
        form.insertBefore(resumo, form.firstChild);
        var primeiro = form.querySelector('.campo--erro input, .campo--erro select, .campo--erro textarea');
        if (primeiro) { primeiro.focus({ preventScroll: true }); primeiro.closest('.campo').scrollIntoView({ block: 'center', behavior: g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      }
      return { ok: !nomes.length, valores: v, erros: erros };
    },

    /* Liga o formulário: tira o erro do campo quando a pessoa corrige e chama aoEnviar(valores) só se tudo estiver certo.
       CC.form.ligar(form, regras, function (valores) { ... }, { semGuarda: true })
       Sem a opção, sair da página com algo digitado pergunta "Sair sem salvar?" (a casca cuida disso). Dois envios seguidos contam um. */
    ligar: function (form, regras, aoEnviar, o) {
      var item = { form: form, base: retrato(form) }, ultimo = 0;
      if (!(o && o.semGuarda)) vigiados.push(item);
      form.setAttribute('novalidate', '');
      form.addEventListener('input', function (ev) {
        var caixa = ev.target.closest('.campo--erro');
        if (caixa) F.limpar(form, caixa.getAttribute('data-campo'));
      });
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (Date.now() - ultimo < 700) return;
        var r = F.validar(form, typeof regras === 'function' ? regras(F.ler(form)) : regras);
        if (!r.ok) return;
        ultimo = Date.now(); item.base = null; // salvo: não pergunta mais
        aoEnviar(r.valores);
        setTimeout(function () { if (form.isConnected) item.base = retrato(form); }, 0);
      });
    },

    /* Há formulário na tela com algo digitado e ainda não salvo? */
    alterado: function () {
      return vigiados.some(function (i) { return i.base != null && i.form.isConnected && retrato(i.form) !== i.base; });
    },
    /* Trata o que está digitado agora como ponto de partida (ex.: depois de preencher o formulário por código). */
    semAlteracao: function (form) { vigiados.forEach(function (i) { if (i.form === form) i.base = retrato(form); }); },

    /* Guarda o que foi digitado antes de redesenhar a tela: var repor = CC.form.lembrar(raiz); desenhar(); repor();
       Vale para campos com id que continuam existindo depois. */
    lembrar: function (raiz) {
      var guardado = [];
      Array.prototype.forEach.call((raiz || doc).querySelectorAll('textarea[id], input[id], select[id]'), function (el) {
        if (el.type === 'radio' || el.type === 'checkbox') guardado.push([el.id, 'checked', el.checked]); else guardado.push([el.id, 'value', el.value]);
      });
      return function () { guardado.forEach(function (x) { var el = doc.getElementById(x[0]); if (el) el[x[1]] = x[2]; }); };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
