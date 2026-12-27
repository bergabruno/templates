/* Painel do dono: protótipo navegável.
   Tudo neste arquivo é SIMULAÇÃO: os dados ficam no navegador (localStorage) e "salvar" só espera
   um instante. */
(function () {
  "use strict";

  var CHAVE = "painel-prototipo-v1";
  var CHAVE_CENARIO = "painel-prototipo-cenario";
  var SITE = "vitrine.example"; // no produto, o endereço vem do ambiente em que a página está

  var DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  var CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  var SEMANA = [1, 2, 3, 4, 5, 6, 0]; // a página mostra de segunda a domingo
  var LIMITE = 4; // links com nome, contando os desligados

  var BOTOES = {
    pedir: { rotulo: "Pedir pelo WhatsApp", pedido: "quero fazer um pedido" },
    agendar: { rotulo: "Agendar pelo WhatsApp", pedido: "quero agendar um horário" },
    chamar: { rotulo: "Chamar no WhatsApp", pedido: "quero mais informações" }
  };

  var FIXOS = [
    { chave: "instagram", nome: "Instagram", tipo: "rede", dominios: ["instagram.com", "instagr.am"], modelo: "https://instagram.com/seunome" },
    { chave: "tiktok", nome: "TikTok", tipo: "rede", dominios: ["tiktok.com"], modelo: "https://www.tiktok.com/@seunome" },
    { chave: "facebook", nome: "Facebook", tipo: "rede", dominios: ["facebook.com"], modelo: "https://facebook.com/seunome" },
    { chave: "youtube", nome: "YouTube", tipo: "rede", dominios: ["youtube.com", "youtu.be"], modelo: "https://youtube.com/@seunome" },
    { chave: "ifood", nome: "iFood", tipo: "app", dominios: ["ifood.com.br"], modelo: "https://www.ifood.com.br/delivery/..." },
    { chave: "99food", nome: "99Food", tipo: "app", dominios: ["99app.com"], modelo: "https://99app.com/..." },
    { chave: "keeta", nome: "Keeta", tipo: "app", dominios: ["keeta-global.com"], modelo: "https://keeta-global.com/..." }
  ];

  // "jeito" é a palavra simples que o dono lê. Anton é letra de título: o painel não a oferece para os textos.
  var FONTES = {
    "Playfair Display": { jeito: "Clássica", corpo: 32, peso: 700 },
    Inter: { jeito: "Simples", corpo: 32, peso: 700 },
    Poppins: { jeito: "Redonda", corpo: 30, peso: 700 },
    Anton: { jeito: "Forte", corpo: 44, peso: 400, soTitulo: true },
    Nunito: { jeito: "Suave", corpo: 32, peso: 700 }
  };

  // Combinações prontas: todas passam de 4,5 no texto sobre o fundo.
  var COMBINACOES = [
    { nome: "Azul e laranja", primaria: "#1f4e79", destaque: "#e07a1f", fundo: "#f7f9fc", texto: "#1b2430" },
    { nome: "Verde e amarelo", primaria: "#1e5b3a", destaque: "#f2b705", fundo: "#f8faf5", texto: "#17251c" },
    { nome: "Vinho e rosa", primaria: "#6d1f3a", destaque: "#e9a0b4", fundo: "#fdf7f8", texto: "#2a141b" },
    { nome: "Vermelho e amarelo", primaria: "#b3261e", destaque: "#f4b400", fundo: "#fffaf0", texto: "#2b1a12" },
    { nome: "Roxo e lilás", primaria: "#4a2a7a", destaque: "#b79be8", fundo: "#f8f5fd", texto: "#1f1830" },
    { nome: "Preto e dourado", primaria: "#171717", destaque: "#c9a227", fundo: "#ffffff", texto: "#171717" }
  ];

  // Descrição de cada extra.
  var MODULOS = {
    catalogo: { nome: "Cardápio ou catálogo", texto: "Seus produtos com foto e preço, na própria página." },
    agenda: { nome: "Agenda online", texto: "O cliente marca um horário sozinho, sem precisar chamar." }
  };

  var CENARIOS = [
    { id: "normal", nome: "Página pronta" },
    { id: "vazio", nome: "Página vazia" },
    { id: "erro", nome: "Erro ao salvar" },
    { id: "limite", nome: "Limite de 4 links" }
  ];

  var TELAS = [
    { id: "inicio", nome: "Início", arquivo: "inicio.html" },
    { id: "horario", nome: "Horário", arquivo: "horario.html", grupo: true },
    { id: "links", nome: "Links", arquivo: "links.html" },
    { id: "dados", nome: "Dados da página", arquivo: "dados.html" },
    { id: "aparencia", nome: "Aparência", arquivo: "aparencia.html" },
    { id: "qr", nome: "QR Code", arquivo: "qr-code.html", grupo: true },
    { id: "extras", nome: "Extras", arquivo: "extras.html" }
  ];

  /* ---------- Dados de exemplo ---------- */
  function exemplo() {
    var util = { tipo: "aberto", periodos: [{ abre: "07:00", fecha: "12:00" }, { abre: "14:00", fecha: "19:00" }] };
    return {
      nome: "Padaria Aurora",
      slug: "padaria-aurora",
      frase: "Pão quente o dia todo, feito aqui mesmo.",
      servicos: "Pães · Doces · Encomendas",
      endereco: "Rua de Exemplo, 123, Cidade Fictícia",
      botao: "pedir",
      whatsapp: "5500000000000",
      fixos: {
        instagram: "https://instagram.com/padaria.aurora.exemplo",
        facebook: "https://facebook.com/padaria.aurora.exemplo",
        ifood: "https://www.ifood.com.br/delivery/padaria-aurora-exemplo"
      },
      outros: [
        { id: 1, nome: "Cardápio em PDF", endereco: "https://vitrine.example/arquivos/cardapio.pdf", ligado: true },
        { id: 2, nome: "Encomendas de bolo", endereco: "https://vitrine.example/encomendas", ligado: false }
      ],
      horario: [{ tipo: "fechado", periodos: [] }, util, util, util, util, util, { tipo: "aberto", periodos: [{ abre: "07:00", fecha: "13:00" }] }],
      tema: { primaria: "#1f4e79", destaque: "#e07a1f", fundo: "#f7f9fc", texto: "#1b2430", titulos: "Poppins", corpo: "Inter" },
      logo: "imagens/logo.svg",
      capa: "imagens/capa.jpg",
      modulos: ["catalogo"]
    };
  }

  function semente(qual) {
    var d = JSON.parse(JSON.stringify(exemplo()));
    if (qual === "limite") {
      d.outros.push(
        { id: 3, nome: "Clube do pão", endereco: "https://vitrine.example/clube", ligado: true },
        { id: 4, nome: "Trabalhe com a gente", endereco: "https://vitrine.example/vagas", ligado: true }
      );
    }
    if (qual === "vazio") {
      d.frase = d.servicos = d.endereco = d.whatsapp = "";
      d.botao = "chamar";
      d.fixos = {};
      d.outros = [];
      d.horario = null;
      d.tema = { primaria: "#222222", destaque: "#222222", fundo: "#ffffff", texto: "#222222", titulos: "Inter", corpo: "Inter" };
      d.logo = d.capa = null;
      d.modulos = [];
    }
    return d;
  }

  /* ---------- Guarda no navegador ---------- */
  var memoria = {};
  function pegar(k) {
    if (k in memoria) return memoria[k];
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function por(k, v) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
      delete memoria[k];
    } catch (e) {
      memoria[k] = v;
    }
  }

  var cenario = pegar(CHAVE_CENARIO) || "normal";
  (function () {
    var p = new URLSearchParams(location.search), pedido = p.get("cenario");
    if (!pedido || !CENARIOS.some(function (c) { return c.id === pedido; })) return;
    cenario = pedido;
    por(CHAVE_CENARIO, cenario);
    por(CHAVE, null); // trocar de cenário recomeça com os dados dele
    p.delete("cenario");
    try {
      history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "") + location.hash);
    } catch (e) {}
  })();

  function ler() {
    var bruto = pegar(CHAVE);
    if (bruto) {
      try {
        return JSON.parse(bruto);
      } catch (e) {}
    }
    return semente(cenario);
  }

  // Salvar de mentira: espera um instante. No cenário "erro", falha na primeira vez e passa na segunda.
  var tentativas = 0;
  function gravar(alterar) {
    return new Promise(function (ok, falha) {
      setTimeout(function () {
        tentativas += 1;
        if (cenario === "erro" && tentativas % 2 === 1) return falha(new Error("sem internet (simulado)"));
        var d = ler();
        alterar(d);
        por(CHAVE, JSON.stringify(d));
        ok(d);
      }, 900);
    });
  }

  /* ---------- Texto ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function juntar(l) {
    return l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : l[0] || "";
  }
  function enderecoDaPagina(d) {
    return SITE + "/" + d.slug;
  }
  function telefone(digitos) {
    var n = digitos.replace(/^55/, "");
    return "(" + n.slice(0, 2) + ") " + n.slice(2, n.length - 4) + "-" + n.slice(-4);
  }
  function semHttps(u) {
    return u.replace(/^https:\/\/(www\.)?/, "");
  }

  /* ---------- Horário ---------- */
  function hora(hhmm) {
    var p = hhmm.split(":");
    return +p[0] + "h" + (p[1] === "00" ? "" : p[1]);
  }
  function horas(dia) {
    if (!dia || dia.tipo === "fechado") return "";
    if (dia.tipo === "24h") return "24 horas";
    return juntar(dia.periodos.map(function (p) { return hora(p.abre) + " às " + hora(p.fecha); }));
  }
  function minutos(hhmm) {
    var p = hhmm.split(":");
    return +p[0] * 60 + +p[1];
  }
  // Cada período vira um trecho da semana em minutos. Fecha antes de abrir = fecha no dia seguinte.
  function trechos(horario) {
    var l = [];
    (horario || []).forEach(function (dia, i) {
      if (dia.tipo === "24h") l.push({ dia: i, ini: i * 1440, fim: (i + 1) * 1440, abre: "00:00", fecha: "00:00" });
      if (dia.tipo === "aberto") {
        dia.periodos.forEach(function (p) {
          var a = minutos(p.abre), f = minutos(p.fecha);
          l.push({ dia: i, ini: i * 1440 + a, fim: i * 1440 + (f <= a ? f + 1440 : f), abre: p.abre, fecha: p.fecha });
        });
      }
    });
    return l;
  }
  var SEMANA_EM_MINUTOS = 10080;
  // O selo que o cliente vê agora. Mesmos textos da página pública.
  function agoraNaPagina(horario, quando) {
    if (!horario) return null;
    var hoje = quando.getDay(), agora = hoje * 1440 + quando.getHours() * 60 + quando.getMinutes(), l = trechos(horario);
    var aberto = l.some(function (x) {
      return (agora >= x.ini && agora < x.fim) || (agora + SEMANA_EM_MINUTOS >= x.ini && agora + SEMANA_EM_MINUTOS < x.fim);
    });
    if (aberto) return { aberto: true, texto: "Aberto agora" };
    var perto = null;
    l.forEach(function (x) {
      var falta = (x.ini - agora + SEMANA_EM_MINUTOS) % SEMANA_EM_MINUTOS;
      if (!perto || falta < perto.falta) perto = { falta: falta, x: x };
    });
    if (!perto) return { aberto: false, texto: "Fechado" };
    var x = perto.x;
    var dia = x.dia === hoje && x.ini > agora ? "" : x.dia === (hoje + 1) % 7 ? "amanhã " : DIAS[x.dia].toLowerCase() + " ";
    return { aberto: false, texto: "Fechado, abre " + dia + "às " + hora(x.abre) };
  }
  function inteiro(x) {
    return x.fim - x.ini === 1440 && x.abre === "00:00";
  }
  function nomeDoTrecho(x) {
    return DIAS[x.dia].toLowerCase() + (inteiro(x) ? " o dia todo" : " das " + hora(x.abre) + " às " + hora(x.fecha));
  }
  // Devolve a frase que diz qual par se cruza, ou "". Curta, para caber no recado da barra.
  function cruzamento(horario) {
    var l = trechos(horario);
    for (var i = 0; i < l.length; i++) {
      for (var j = i + 1; j < l.length; j++) {
        var a = l[i], b = l[j];
        var cruza = [0, SEMANA_EM_MINUTOS, -SEMANA_EM_MINUTOS].some(function (k) { return a.ini < b.fim + k && b.ini + k < a.fim; });
        if (!cruza) continue;
        if (a.dia === b.dia && !inteiro(a) && !inteiro(b)) {
          return "Dois horários de " + DIAS[a.dia].toLowerCase() + " se cruzam: " + hora(a.abre) + " às " + hora(a.fecha) + " e " + hora(b.abre) + " às " + hora(b.fecha) + ".";
        }
        var nome = nomeDoTrecho(a);
        return nome.charAt(0).toUpperCase() + nome.slice(1) + " cruza com " + nomeDoTrecho(b) + ".";
      }
    }
    return "";
  }

  /* ---------- Cores ---------- */
  function luz(hex) {
    var n = parseInt(hex.slice(1), 16);
    var c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contraste(a, b) {
    var x = luz(a), y = luz(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function sobre(cor) {
    return contraste("#ffffff", cor) >= 4.5 ? "#ffffff" : contraste("#222222", cor) >= 4.5 ? "#222222" : "#000000";
  }
  // As variáveis que a página pública recebe (page.tsx, função aparencia).
  function varsDoTema(t) {
    return {
      "--fundo": t.fundo,
      "--texto": t.texto,
      "--primaria": t.primaria,
      "--sobre-primaria": sobre(t.primaria),
      "--destaque": t.destaque,
      "--sobre-destaque": sobre(t.destaque),
      "--borda": contraste(t.primaria, t.fundo) >= 3 ? t.primaria : t.texto,
      "--fonte-titulos": '"' + t.titulos + '", system-ui, sans-serif',
      "--corpo-do-nome": FONTES[t.titulos].corpo + "px",
      "--peso-dos-titulos": FONTES[t.titulos].peso,
      "--fonte-texto": '"' + t.corpo + '", system-ui, sans-serif'
    };
  }
  // O painel veste as cores do dono só na fachada e no botão principal. O papel continua branco.
  function vestir(t) {
    var v = varsDoTema(t), raiz = document.documentElement.style;
    ["--primaria", "--sobre-primaria", "--destaque", "--sobre-destaque", "--fonte-titulos", "--corpo-do-nome", "--peso-dos-titulos"].forEach(function (k) {
      raiz.setProperty(k, v[k]);
    });
    raiz.setProperty("--borda", contraste(t.primaria, "#ffffff") >= 3 ? t.primaria : "#171717");
  }

  /* ---------- Links ---------- */
  // O que está na página, na ordem em que o cliente vê.
  function links(d) {
    var l = [];
    if (d.whatsapp) l.push({ chave: "whatsapp", nome: "WhatsApp", valor: telefone(d.whatsapp), principal: true });
    FIXOS.forEach(function (f) {
      if (f.tipo === "rede" && d.fixos[f.chave]) l.push({ chave: f.chave, nome: f.nome, valor: semHttps(d.fixos[f.chave]) });
    });
    d.outros.forEach(function (o) {
      l.push({ chave: "outro-" + o.id, nome: o.nome, valor: semHttps(o.endereco), ligado: o.ligado });
    });
    FIXOS.forEach(function (f) {
      if (f.tipo === "app" && d.fixos[f.chave]) l.push({ chave: f.chave, nome: f.nome, valor: semHttps(d.fixos[f.chave]) });
    });
    return l;
  }
  // Aceita o número como o dono digita e guarda como o sistema pede: 55, DDD e número.
  function conferirWhatsapp(valor) {
    var n = valor.replace(/\D/g, "");
    if (n.length === 10 || n.length === 11) n = "55" + n;
    if (!/^55\d{10,11}$/.test(n)) return { erro: "Digite o DDD e o número. Ex.: (00) 00000-0000" };
    return { valor: n };
  }
  // Corrige o que dá (HTTPS:// vira https://) e recusa o resto dizendo o motivo.
  function conferirEndereco(valor, fixo, d, chave) {
    var v = valor.trim();
    if (!v) return { erro: "Cole o endereço aqui." };
    if (/[\s\u200B-\u200D\uFEFF]/.test(v)) return { erro: "O endereço não pode ter espaço. Confira se colou inteiro." };
    if (!/^https:\/\//i.test(v)) return { erro: "O endereço precisa começar com https://" };
    var resto = v.slice(8), barra = resto.search(/[/?#]/);
    var casa = (barra < 0 ? resto : resto.slice(0, barra)).toLowerCase();
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(casa.replace(/:\d+$/, ""))) return { erro: "Esse endereço não está completo. Confira e cole de novo." };
    v = "https://" + casa + (barra < 0 ? "" : resto.slice(barra));
    if (fixo && !fixo.dominios.some(function (dom) { return casa === dom || casa.slice(-dom.length - 1) === "." + dom; })) {
      return { erro: "Esse endereço não é do " + fixo.nome + ". Use o que começa com https://" + fixo.dominios[0] };
    }
    var outros = FIXOS.filter(function (f) { return f.chave !== chave && d.fixos[f.chave]; }).map(function (f) { return d.fixos[f.chave]; })
      .concat(d.outros.filter(function (o) { return "outro-" + o.id !== chave; }).map(function (o) { return o.endereco; }));
    if (outros.indexOf(v) >= 0) return { erro: "Esse endereço já está em outro link da página." };
    return { valor: v };
  }

  /* ---------- A página pública, para as prévias (mesma ordem e classes de page.tsx) ---------- */
  function estiloDaPagina(d) {
    var v = varsDoTema(d.tema);
    return Object.keys(v).map(function (k) { return k + ":" + v[k]; }).join(";");
  }
  function miolo(d) {
    var agora = agoraNaPagina(d.horario, new Date());
    var redes = FIXOS.filter(function (f) { return f.tipo === "rede" && d.fixos[f.chave]; });
    var apps = FIXOS.filter(function (f) { return f.tipo === "app" && d.fixos[f.chave]; });
    var h = "<header>";
    if (d.capa) h += '<div class="pg-foto"><img src="' + esc(d.capa) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%"></div>';
    h += '<div class="pg-letreiro"><div class="pg-coluna">';
    if (d.logo) h += '<div class="pg-logo"><img src="' + esc(d.logo) + '" alt=""></div>';
    h += "<h1>" + esc(d.nome) + "</h1>";
    if (d.frase) h += "<p>" + esc(d.frase) + "</p>";
    if (d.servicos) h += '<p class="pg-servicos">' + esc(d.servicos).replace(/ ·/g, "\u00a0·") + "</p>";
    if (agora) h += '<p class="pg-selo">' + agora.texto + "</p>";
    h += '</div></div></header><div class="pg-coluna">';
    if (d.whatsapp) h += '<a class="pg-whatsapp" href="#">' + BOTOES[d.botao].rotulo + "</a>";
    if (redes.length) {
      h += '<nav class="pg-redes" aria-label="Redes sociais">' + redes.map(function (f) { return '<a class="pg-botao" href="#">' + f.nome + "</a>"; }).join("") + "</nav>";
    }
    if (d.endereco) h += '<a class="pg-botao" href="#">Como chegar</a>';
    d.outros.forEach(function (o) {
      if (o.ligado) h += '<a class="pg-botao" href="#">' + esc(o.nome) + "</a>";
    });
    if (apps.length) {
      h += '<section><h2>Peça pelo app</h2><ul class="pg-lista">' + apps.map(function (f) { return '<li><a href="#">' + f.nome + "</a></li>"; }).join("") + "</ul></section>";
    }
    if (d.endereco || d.horario) {
      h += "<section><h2>" + (d.endereco ? "Onde estamos" : "Horário") + "</h2>";
      if (d.endereco) h += "<p>" + esc(d.endereco) + '</p><div class="pg-mapas"><a href="#">Google Maps</a><a href="#">Waze</a></div>';
      if (d.horario) {
        h += '<table class="pg-horario"><caption>Horário de funcionamento</caption><tbody>' + SEMANA.map(function (i) {
          var partes = (horas(d.horario[i]) || "fechado").split(/(?<=,) | (?=e )/);
          return '<tr><th scope="row">' + DIAS[i] + "</th><td>" + partes.map(function (p) { return "<span>" + p + "</span>"; }).join(" ") + "</td></tr>";
        }).join("") + "</tbody></table>";
      }
      h += "</section>";
    }
    return h + '<footer class="pg-rodape">Feito com Vitrine Digital</footer></div>';
  }
  function pagina(d) {
    return '<div class="pg-pagina" style="' + esc(estiloDaPagina(d)) + '">' + miolo(d) + "</div>";
  }
  // Prévia: é figura, não navegação. Fica fora do Tab e do leitor de tela, mas rola quando a moldura deixa.
  function previa(el, d) {
    var dentro = miolo(d), folha = el.firstElementChild;
    if (folha && el.miolo === dentro) {
      folha.style.cssText = estiloDaPagina(d); // só a aparência mudou: troca as cores sem redesenhar a página
      return;
    }
    var onde = el.scrollTop;
    el.innerHTML = pagina(d);
    el.miolo = dentro;
    el.firstElementChild.inert = true;
    el.scrollTop = el.dataset.mostrar === "fim" ? el.scrollHeight : onde;
  }

  /* ---------- Casca: fachada, trilho e aviso do protótipo ---------- */
  function fachada(d) {
    var agora = agoraNaPagina(d.horario, new Date());
    return '<div class="fachada"><div class="coluna">' +
      (d.logo ? '<span class="fachada-logo"><img src="' + esc(d.logo) + '" alt=""></span>' : "") +
      '<div><p class="fachada-nome">' + esc(d.nome) + "</p>" +
      (agora ? '<p class="selo">' + agora.texto + "</p>" : "") +
      "</div></div></div>";
  }
  function aviso() {
    var aqui = location.pathname.split("/").pop() || "index.html";
    document.body.insertAdjacentHTML("afterbegin",
      '<details class="aviso-prototipo"><summary><span>Protótipo com dados de exemplo</span><u>Testar estados</u></summary><div class="aviso-opcoes">' +
      CENARIOS.map(function (c) {
        return '<a href="' + aqui + "?cenario=" + c.id + '"' + (c.id === cenario ? ' aria-current="true"' : "") + ">" + c.nome + "</a>";
      }).join("") + '<a href="index.html">Mapa das telas</a></div></details>');
  }
  function refrescar() {
    var d = ler(), lugar = document.querySelector("[data-fachada]");
    vestir(d.tema);
    if (lugar) lugar.innerHTML = fachada(d);
    return d;
  }
  function montar() {
    aviso();
    var painel = document.querySelector(".painel");
    if (!painel) return ler();
    var tela = painel.dataset.tela;
    var topo = document.createElement("header");
    topo.className = "topo";
    topo.innerHTML = '<div class="coluna">' + (tela === "inicio"
      ? '<span class="marca">Painel</span><button type="button" class="elo" data-ir="entrar.html">Sair</button>'
      : '<a class="voltar" href="inicio.html">Início</a>') + "</div>";
    var trilho = document.createElement("div");
    trilho.className = "trilho";
    trilho.innerHTML = "<div data-fachada></div>" +
      '<nav class="trilho-nav" aria-label="Telas do painel"><ul>' + TELAS.map(function (t) {
        return "<li" + (t.grupo ? " data-grupo" : "") + '><a href="' + t.arquivo + '"' + (t.id === tela ? ' aria-current="page"' : "") + ">" + t.nome + "</a></li>";
      }).join("") + "</ul></nav>" +
      '<div class="trilho-pe"><span class="marca">Vitrine Digital</span><button type="button" class="elo" data-ir="entrar.html">Sair</button></div>';
    painel.prepend(topo, trilho);
    document.body.insertAdjacentHTML("afterbegin", '<a class="pular" href="#conteudo">Pular para o conteúdo</a>');
    return refrescar();
  }

  /* ---------- Sair com mudança sem salvar: da tela ou de uma folha ---------- */
  function perguntar(sair, salvar) {
    var dlg = document.getElementById("pergunta");
    if (!dlg) {
      document.body.insertAdjacentHTML("beforeend",
        '<dialog class="pergunta" id="pergunta" aria-labelledby="pergunta-titulo"><h2 id="pergunta-titulo">Sair sem salvar?</h2>' +
        "<p>O que você mudou nesta tela ainda não foi salvo.</p>" +
        '<button type="button" class="botao-principal" data-escolha="salvar">Salvar e sair</button>' +
        '<button type="button" class="botao" data-escolha="sair">Sair sem salvar</button>' +
        '<button type="button" class="elo" data-escolha="ficar">Continuar aqui</button></dialog>');
      dlg = document.getElementById("pergunta");
      dlg.addEventListener("click", function (e) {
        var escolha = e.target.dataset.escolha;
        if (!escolha) return;
        dlg.close();
        if (escolha === "sair") dlg.sair();
        if (escolha === "salvar") dlg.salvar().then(dlg.sair, function () {});
      });
    }
    dlg.sair = sair;
    dlg.salvar = salvar;
    dlg.showModal();
  }
  // Fechar uma folha: se o dono mudou algo nela, pergunta antes de jogar fora.
  function fechar(dlg) {
    if (dlg.mudou && dlg.mudou()) perguntar(function () { dlg.close(); }, dlg.salvar);
    else dlg.close();
  }
  document.addEventListener("click", function (e) {
    var alvo = e.target.closest ? e.target.closest(".voltar, .trilho-nav a, [data-ir]") : null;
    if (alvo) {
      var destino = alvo.dataset.ir || alvo.getAttribute("href");
      if (Painel.mudou && Painel.mudou()) {
        e.preventDefault();
        perguntar(function () { location.href = destino; }, Painel.salvar);
      } else if (alvo.dataset.ir) location.href = destino;
      return;
    }
    if (e.target.closest && e.target.closest(".pg-pagina a")) e.preventDefault(); // na prévia, link não sai do protótipo
    var fecha = e.target.closest ? e.target.closest("[data-fechar]") : null;
    if (fecha) fechar(fecha.closest("dialog"));
  });
  // Esc (e o "voltar" de alguns celulares) também pergunta.
  document.addEventListener("cancel", function (e) {
    var dlg = e.target;
    if (dlg.classList && dlg.classList.contains("folha") && dlg.mudou && dlg.mudou()) {
      e.preventDefault();
      perguntar(function () { dlg.close(); }, dlg.salvar);
    }
  }, true);

  /* ---------- Folha: abre por cima, e o "voltar" do celular fecha ---------- */
  function abrir(dlg) {
    dlg.showModal();
    try {
      history.pushState({ folha: true }, "");
    } catch (e) {}
  }
  document.addEventListener("close", function (e) {
    if (e.target.classList && e.target.classList.contains("folha") && history.state && history.state.folha) history.back();
  }, true);
  window.addEventListener("popstate", function () {
    var aberta = document.querySelector("dialog.folha[open]");
    if (aberta) aberta.close();
  });

  /* ---------- Barra de salvar: o recado tem lugar fixo, nada pula ---------- */
  var RECADOS = {
    limpo: "Tudo salvo.",
    mudou: "Você mudou algo. Falta salvar.",
    salvando: "Salvando…",
    salvo: "Salvo. Já aparece na sua página.",
    erro: "Não salvou. Confira a internet e toque em Salvar de novo."
  };
  function barra(el) {
    var recado = el.querySelector(".recado"), botao = el.querySelector(".botao-principal");
    function estado(nome, texto) {
      el.dataset.estado = nome;
      recado.textContent = texto == null ? RECADOS[nome] : texto;
      botao.setAttribute("aria-disabled", String(nome === "salvando"));
    }
    estado("limpo");
    return { estado: estado, agora: function () { return el.dataset.estado; } };
  }
  // O caminho de todo "Salvar": confere, mostra "Salvando…", grava e responde no mesmo lugar.
  // conferir() devolve "" se está tudo certo, o texto do erro, ou true quando o erro já está escrito no campo.
  function enviar(b, conferir, alterar) {
    if (b.agora() === "salvando") return Promise.reject(new Error("já está salvando"));
    var erro = conferir();
    if (erro) {
      b.estado("erro", erro === true ? "Falta acertar o que está em vermelho." : erro);
      return Promise.reject(new Error("conferência"));
    }
    b.estado("salvando");
    return gravar(alterar).then(function (d) {
      b.estado("salvo");
      return d;
    }, function (e) {
      b.estado("erro");
      throw e;
    });
  }
  // Erro no campo: entra no lugar da dica, sem empurrar a tela.
  function marcar(campo, mensagem) {
    var alvo = campo.querySelector(".dica [data-texto]") || campo.querySelector(".dica");
    var entrada = campo.querySelector("input, textarea");
    if (!("dica" in alvo.dataset)) alvo.dataset.dica = alvo.textContent;
    if (mensagem) {
      campo.dataset.erro = "";
      alvo.textContent = mensagem;
      if (entrada) entrada.setAttribute("aria-invalid", "true");
    } else {
      delete campo.dataset.erro;
      alvo.textContent = alvo.dataset.dica;
      if (entrada) entrada.removeAttribute("aria-invalid");
    }
  }

  /* ---------- Fotos ---------- */
  // Limites de tamanho da foto. O painel reduz a foto no aparelho antes de enviar: o dono não precisa saber o que é KB.
  var FOTOS = { logo: { peso: 500 * 1024, lado: 1024, guarda: 320 }, capa: { peso: 2 * 1024 * 1024, lado: 2000, guarda: 960 } };
  function foto(arquivo, tipo) {
    return new Promise(function (ok, falha) {
      var regra = FOTOS[tipo];
      if (["image/png", "image/jpeg", "image/webp"].indexOf(arquivo.type) < 0) {
        var formato = (arquivo.type.split("/")[1] || arquivo.name.split(".").pop() || "outro formato").toUpperCase();
        return falha("Esse arquivo é " + formato + ". Use uma foto PNG, JPEG ou WebP.");
      }
      var endereco = URL.createObjectURL(arquivo), img = new Image();
      img.onload = function () {
        var maior = Math.max(img.naturalWidth, img.naturalHeight);
        var fator = Math.min(1, regra.guarda / maior), tela = document.createElement("canvas");
        tela.width = Math.round(img.naturalWidth * fator);
        tela.height = Math.round(img.naturalHeight * fator);
        tela.getContext("2d").drawImage(img, 0, 0, tela.width, tela.height);
        URL.revokeObjectURL(endereco);
        ok({
          url: tela.toDataURL(arquivo.type === "image/jpeg" ? "image/jpeg" : "image/webp", 0.85),
          reduzida: arquivo.size > regra.peso || maior > regra.lado
        });
      };
      img.onerror = function () {
        URL.revokeObjectURL(endereco);
        falha("Não deu para abrir essa foto. Tente outra.");
      };
      img.src = endereco;
    });
  }

  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
    return new Promise(function (ok, falha) {
      var t = document.createElement("textarea");
      t.value = texto;
      t.setAttribute("readonly", "");
      t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t);
      t.select();
      var deu = false;
      try {
        deu = document.execCommand("copy");
      } catch (e) {}
      t.remove();
      deu ? ok() : falha();
    });
  }

  window.Painel = {
    DIAS: DIAS, CURTOS: CURTOS, SEMANA: SEMANA, LIMITE: LIMITE, BOTOES: BOTOES, FIXOS: FIXOS, FONTES: FONTES,
    COMBINACOES: COMBINACOES, MODULOS: MODULOS,
    cenario: cenario, ler: ler, gravar: gravar, montar: montar, refrescar: refrescar,
    esc: esc, juntar: juntar, enderecoDaPagina: enderecoDaPagina, telefone: telefone,
    hora: hora, horas: horas, agoraNaPagina: agoraNaPagina, cruzamento: cruzamento,
    contraste: contraste, varsDoTema: varsDoTema,
    links: links, conferirWhatsapp: conferirWhatsapp, conferirEndereco: conferirEndereco,
    pagina: pagina, previa: previa, abrir: abrir, barra: barra, enviar: enviar, marcar: marcar, foto: foto, copiar: copiar,
    mudou: null, salvar: null
  };
})();
