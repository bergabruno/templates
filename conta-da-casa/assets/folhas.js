/* Conta da Casa: folha (diálogo), confirmação, WhatsApp simulado e aviso rápido. */
(function (g) {
  var CC = g.CC = g.CC || {};
  var doc = g.document, esc = CC.esc, n = 0;
  if (!doc) return;

  function semMovimento() { return !!(g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  /* CC.folha.abrir({ titulo, html, aoFechar }) devolve o <dialog>. Fecha com Esc, no X ou tocando fora.
     d.close() sai animado (160ms) e só então dispara aoFechar; clicar de novo durante a saída não faz nada. */
  CC.folha = {
    abrir: function (o) {
      CC.folha.fechar(true);
      var d = doc.createElement('dialog'), id = 'folha-' + (++n);
      d.className = 'folha';
      d.setAttribute('aria-labelledby', id);
      d.innerHTML = '<div class="folha__cabeca"><h2 id="' + id + '" tabindex="-1">' + esc(o.titulo) + '</h2>' +
        '<button type="button" class="folha__fechar" data-fechar aria-label="Fechar">' + CC.icone('fechar', 22) + '</button></div>' +
        '<div class="folha__corpo">' + (o.html || '') + '</div>';
      var nativo = d.close.bind(d), saindo = false;
      d.close = function (valor) {
        if (saindo || !d.open) return;
        saindo = true;
        if (semMovimento()) { nativo(valor); return; }
        d.classList.add('folha--saindo');
        setTimeout(function () { if (d.open) nativo(valor); }, 160);
      };
      d.fecharJa = function () { saindo = true; if (d.open) nativo(); };
      d.addEventListener('cancel', function (ev) { ev.preventDefault(); d.close(); });
      d.addEventListener('click', function (ev) {
        if (ev.target === d || ev.target.closest('[data-fechar]')) d.close();
      });
      d.addEventListener('close', function () { d.remove(); if (o.aoFechar) o.aoFechar(d.returnValue); });
      doc.body.appendChild(d);
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      d.querySelector('h2').focus({ preventScroll: true });
      return d;
    },
    /* fechar(true) fecha na hora, sem animar (usado ao abrir outra folha por cima). */
    fechar: function (ja) { var d = doc.querySelector('dialog.folha[open]'); if (d) { if (ja && d.fecharJa) d.fecharJa(); else d.close(); } }
  };

  /* CC.confirmar({ titulo, texto, confirmar, cancelar, perigo, motivo: { rotulo, obrigatorio } })
     devolve Promise: false se desistiu; true se confirmou; ou o texto do motivo, quando pedido. */
  CC.confirmar = function (o) {
    return new Promise(function (resolve) {
      var resposta = false;
      var campo = o.motivo ? '<div class="campo" data-campo="motivo"><label class="campo__rotulo" for="conf-motivo">' + esc(o.motivo.rotulo || 'Motivo') + '</label>' +
        '<textarea id="conf-motivo" name="motivo" rows="3" aria-describedby="conf-motivo-erro"></textarea><p class="campo__erro" id="conf-motivo-erro" role="alert">Escreva o motivo para continuar.</p></div>' : '';
      var d = CC.folha.abrir({
        titulo: o.titulo,
        html: (o.texto ? '<p>' + esc(o.texto) + '</p>' : '') + campo +
          '<div class="folha__acoes"><button type="button" class="botao" data-fechar>' + esc(o.cancelar || 'Voltar') + '</button>' +
          '<button type="button" class="botao botao--principal' + (o.perigo ? ' botao--perigo' : '') + '" data-sim>' + esc(o.confirmar || 'Confirmar') + '</button></div>',
        aoFechar: function () { resolve(resposta); }
      });
      d.querySelector('[data-sim]').addEventListener('click', function () {
        var area = d.querySelector('textarea');
        if (area && o.motivo.obrigatorio !== false && !area.value.trim()) {
          area.closest('.campo').classList.add('campo--erro'); area.setAttribute('aria-invalid', 'true'); area.focus();
          return;
        }
        resposta = area ? (area.value.trim() || true) : true;
        d.close();
      });
    });
  };

  /* CC.whatsapp({ para, mensagem, link, enviar: 'Marcar como enviado', aoEnviar })
     Só mostra a mensagem que seria enviada. Não abre nada. */
  CC.whatsapp = function (o) {
    var enviou = false;
    var d = CC.folha.abrir({
      /* aoEnviar só roda depois que a folha fechou: o que muda na página não fica escondido atrás dela. */
      aoFechar: function () { if (enviou && o.aoEnviar) o.aoEnviar(); },
      titulo: o.titulo || 'Mensagem para o WhatsApp',
      html: '<div class="zap"><p class="zap__para">Para <b>' + esc(o.para) + '</b></p>' +
        '<div class="zap__balao">' + esc(o.mensagem) + (o.link ? '<a class="zap__link" href="' + esc(o.link) + '">' + esc(o.link.replace(/^https?:\/\//, '')) + '</a>' : '') + '</div></div>' +
        '<p class="zap__nota">Simulação. No app, esta mensagem abre pronta no WhatsApp. Aqui nada é enviado.</p>' +
        '<div class="folha__acoes"><button type="button" class="botao" data-copiar>' + CC.icone('copiar', 20) + 'Copiar texto</button>' +
        '<button type="button" class="botao botao--principal" data-enviar>' + esc(o.enviar || 'Entendi') + '</button></div>'
    });
    d.querySelector('[data-copiar]').addEventListener('click', function () {
      CC.copiar(o.mensagem + (o.link ? '\n' + o.link : ''), { alvo: d.querySelector('.zap__balao') });
    });
    d.querySelector('[data-enviar]').addEventListener('click', function () { enviou = true; d.close(); });
    return d;
  };

  /* CC.copiar(texto, { ok: 'Link copiado', alvo: elemento com o texto }) : só diz que copiou se copiou.
     Se o aparelho não deixar, seleciona o texto do alvo e explica como copiar. Devolve Promise de true ou false. */
  CC.copiar = function (texto, o) {
    o = o || {};
    function certo() { CC.avisar(o.ok || 'Texto copiado'); return true; }
    function antigo() {
      var area = doc.createElement('textarea'), feito = false, pai = doc.querySelector('dialog.folha[open]') || doc.body;
      area.value = texto; area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      pai.appendChild(area); area.select();
      try { feito = doc.execCommand('copy'); } catch (e) { feito = false; }
      area.remove();
      if (feito) return certo();
      if (o.alvo && g.getSelection) { var s = g.getSelection(), r = doc.createRange(); r.selectNodeContents(o.alvo); s.removeAllRanges(); s.addRange(r); }
      CC.avisar(o.alvo ? 'Não deu para copiar sozinho. O texto está selecionado: copie pelo menu do aparelho.' : 'Não deu para copiar. Selecione o texto e copie.', 'atencao');
      return false;
    }
    try { return g.navigator.clipboard.writeText(texto).then(certo, antigo); } catch (e) { return Promise.resolve(antigo()); }
  };

  /* CC.avisar('Reserva salva') : aviso rápido, some sozinho. CC.avisar(texto, 'atencao') troca o visto por um alerta. */
  var caixa = null, relogio = null;
  CC.avisar = function (texto, tipo) {
    if (caixa) caixa.remove();
    caixa = doc.createElement('div');
    caixa.className = 'rapido';
    caixa.setAttribute('role', 'status');
    caixa.innerHTML = CC.icone(tipo === 'atencao' ? 'ocorrencia' : 'ok', 18) + '<span>' + esc(texto) + '</span>';
    doc.body.appendChild(caixa);
    try { caixa.setAttribute('popover', 'manual'); caixa.showPopover(); } catch (e) { caixa.removeAttribute('popover'); }
    var esta = caixa;
    g.requestAnimationFrame(function () { g.requestAnimationFrame(function () { esta.classList.add('rapido--visivel'); }); });
    clearTimeout(relogio);
    relogio = setTimeout(function () {
      esta.classList.remove('rapido--visivel');
      setTimeout(function () { esta.remove(); if (caixa === esta) caixa = null; }, 200);
    }, tipo === 'atencao' ? 6000 : 3200);
  };
  /* CC.irCom('dono/carteira.html', 'Reserva salva') : vai para a página e mostra o aviso lá. */
  CC.irCom = function (caminho, texto) {
    if (texto) CC.estado.avisarDepois(texto);
    g.location.href = /^(https?:|file:)/.test(caminho) ? caminho : CC.url(caminho);
  };
})(typeof window !== 'undefined' ? window : globalThis);
