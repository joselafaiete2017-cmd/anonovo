/* Convite de Ano Novo — JL. Sequência: espera → pressão → estouro → espuma → revelação. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var palco = $("palco"), botao = $("garrafa"), corpo = botao.querySelector(".corpo"),
      capsula = $("img-capsula"), revelacao = $("revelacao"), clarao = $("clarao"),
      permitir = $("permitir"), aviso = $("aviso");
  var cvF = $("fundo"), cvE = $("efeitos"), cvS = $("espuma");
  var F = cvF.getContext("2d"), E = cvE.getContext("2d");
  var calmo = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var rolha = new Image(); rolha.src = "assets/rolha.webp";

  function tocar(n, atraso) { if (window.Som) window.Som.tocar(n, atraso); }

  /* ---------- mensagem ---------- */
  var texto = typeof window.MENSAGEM_DE_ANO_NOVO === "string" ? window.MENSAGEM_DE_ANO_NOVO.replace(/^\s*\n|\s+$/g, "") : "";
  $("mensagem").textContent = texto || "[ESCREVA AQUI SUA MENSAGEM DE ANO NOVO]";

  /* ---------- utilidades ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function suave(a, b, x) { var t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  var W = 0, H = 0, D = 1;
  function redimensionar() {
    W = innerWidth; H = innerHeight; D = Math.min(window.devicePixelRatio || 1, 2);
    [cvF, cvE].forEach(function (c) { c.width = Math.round(W * D); c.height = Math.round(H * D); });
    F.setTransform(D, 0, 0, D, 0, 0); E.setTransform(D, 0, 0, D, 0, 0);
  }
  addEventListener("resize", redimensionar);
  redimensionar();

  /* ponto de brilho pré-desenhado (muito mais leve que shadowBlur) */
  function sprite(cor) {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.18, "rgba(" + cor + ",.95)");
    g.addColorStop(.5, "rgba(" + cor + ",.18)"); g.addColorStop(1, "rgba(" + cor + ",0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  }
  var OURO = sprite("232,190,96"), PEROLA = sprite("255,240,205"), ROSE = sprite("240,170,130");

  /* ---------- poeira dourada e fogos ---------- */
  var poeira = [], fogos = [], festa = false, proximoFogo = 0, grandeAte = 0;
  for (var i = 0; i < 55; i++) poeira.push({ x: Math.random(), y: Math.random(), r: rnd(1.5, 6), v: rnd(.006, .025), f: rnd(0, 6.3) });

  function explodir(x, y) {
    var n = 46, forca = rnd(.55, 1) * Math.min(W, 700) * .32, cor = [OURO, PEROLA, ROSE][Math.random() * 3 | 0];
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283 + rnd(-.07, .07), v = forca * (i % 3 ? rnd(.85, 1) : rnd(.35, .65));
      fogos.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: rnd(1.1, 1.9), t: 0, s: cor });
    }
  }

  function desenharFundo(dt, t) {
    F.clearRect(0, 0, W, H);
    F.globalCompositeOperation = "lighter";
    for (var i = 0; i < poeira.length; i++) {
      var p = poeira[i];
      if (!calmo) { p.y -= p.v * dt; if (p.y < -.03) { p.y = 1.03; p.x = Math.random(); } }
      var x = p.x * W + (calmo ? 0 : Math.sin(t * .4 + p.f) * 12), y = p.y * H;
      F.globalAlpha = calmo ? .35 : .18 + .4 * Math.abs(Math.sin(t * .9 + p.f));
      F.drawImage(OURO, x - p.r, y - p.r, p.r * 2, p.r * 2);
    }
    var grande = Date.now() < grandeAte;   /* show da meia-noite */
    if (grande && !calmo && t > proximoFogo) {
      for (var g = 0; g < 2; g++) explodir(W * rnd(.08, .92), H * rnd(.08, .6));
      tocar("fogo");
      proximoFogo = t + rnd(.25, .5);
    }
    if (festa && !grande && !calmo && t > proximoFogo) {
      /* fogos nas laterais e no alto, para não atrapalhar a leitura */
      var lado = Math.random() < .5;
      explodir(W * (lado ? rnd(.06, .32) : rnd(.68, .94)), H * rnd(.07, .42));
      proximoFogo = t + rnd(.8, 1.8);
    }
    for (var j = fogos.length - 1; j >= 0; j--) {
      var q = fogos[j]; q.t += dt;
      if (q.t > q.vida) { fogos.splice(j, 1); continue; }
      var freio = Math.pow(.14, dt); q.vx *= freio; q.vy = q.vy * freio + 38 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      var k = 1 - q.t / q.vida;
      F.globalAlpha = Math.min(1, k * 1.5); F.drawImage(q.s, q.x - 7, q.y - 7, 14, 14);
      F.globalAlpha = k * .5; F.drawImage(q.s, q.x - q.vx * .06 - 5, q.y - q.vy * .06 - 5, 10, 10);
      F.globalAlpha = k * .25; F.drawImage(q.s, q.x - q.vx * .13 - 4, q.y - q.vy * .13 - 4, 8, 8);
    }
    F.globalAlpha = 1; F.globalCompositeOperation = "source-over";
  }

  /* ---------- jato, gotas, rolha ---------- */
  var gotas = [], lascas = [], boca = { x: 0, y: 0, alt: 500 }, rolhaVoo = null;

  function medirBoca() {
    var r = botao.getBoundingClientRect();
    boca.x = r.left + r.width / 2; boca.y = r.top + r.height * .079; boca.alt = r.height;
    clarao.style.setProperty("--x", boca.x + "px"); clarao.style.setProperty("--y", boca.y + "px");
  }

  function emitirJato(n, forca) {
    var u = boca.alt / 600;
    for (var i = 0; i < n && gotas.length < 900; i++) {
      var tipo = Math.random(), a = -1.5708 + (Math.random() - .5) * (tipo < .55 ? .42 : 1.5);
      var v = rnd(260, 1000) * u * forca;
      gotas.push({
        x: boca.x + rnd(-6, 6) * u, y: boca.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0,
        k: tipo < .55 ? 0 : tipo < .82 ? 1 : tipo < .965 ? 2 : 3,
        r: rnd(1.4, 4) * Math.max(u, .7), vida: rnd(.7, 1.6)
      });
    }
  }

  function estilhacar() {
    var u = boca.alt / 600;
    for (var i = 0; i < 46; i++) lascas.push({ x: boca.x, y: boca.y + rnd(0, 40) * u, vx: rnd(-330, 330) * u, vy: rnd(-520, 60) * u, g: rnd(0, 6), vg: rnd(-14, 14), s: rnd(3, 11) * u, t: 0 });
  }

  var bolhaImg = (function () {
    var c = document.createElement("canvas"); c.width = c.height = 96;
    var x = c.getContext("2d"), g = x.createRadialGradient(36, 34, 2, 48, 48, 47);
    g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.35, "rgba(255,249,232,.55)");
    g.addColorStop(.8, "rgba(255,240,205,.35)"); g.addColorStop(.94, "rgba(255,226,160,.85)"); g.addColorStop(1, "rgba(255,226,160,0)");
    x.fillStyle = g; x.beginPath(); x.arc(48, 48, 48, 0, 7); x.fill(); return c;
  })();

  function desenharEfeitos(dt, t, apagar) {
    E.clearRect(0, 0, W, H);
    if (apagar >= 1) { gotas.length = lascas.length = 0; rolhaVoo = null; return; }
    var u = boca.alt / 600, G = 900 * u, i;
    E.globalAlpha = 1 - apagar;

    /* coluna de champanhe */
    var idade = t - T_ESTOURO;
    if (idade > 0 && idade < 2.2) {
      var alt = boca.y * suave(0, .28, idade) * (1 - suave(1.4, 2.2, idade)) + 1;
      var larg = (30 + idade * 30) * u;
      var g = E.createLinearGradient(0, boca.y, 0, boca.y - alt);
      g.addColorStop(0, "rgba(255,236,180,.95)"); g.addColorStop(.5, "rgba(255,246,218,.55)"); g.addColorStop(1, "rgba(255,246,218,0)");
      E.fillStyle = g;
      for (var c = 0; c < 3; c++) {
        var l = larg * (1 - c * .3);
        E.beginPath(); E.moveTo(boca.x - 8 * u, boca.y);
        E.quadraticCurveTo(boca.x - l * .35 + Math.sin(t * 31 + c) * 9 * u, boca.y - alt * .55, boca.x - l, boca.y - alt);
        E.lineTo(boca.x + l, boca.y - alt);
        E.quadraticCurveTo(boca.x + l * .35 + Math.sin(t * 27 + c * 2) * 9 * u, boca.y - alt * .55, boca.x + 8 * u, boca.y);
        E.fill();
      }
    }

    for (i = gotas.length - 1; i >= 0; i--) {
      var p = gotas[i]; p.t += dt;
      if (p.t > p.vida || p.y > H + 60) { gotas.splice(i, 1); continue; }
      p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      var k = 1 - p.t / p.vida, a = lim(k * 2) * (1 - apagar);
      E.globalAlpha = a;
      if (p.k === 0) {            /* fio de champanhe */
        E.strokeStyle = "rgba(255,229,160,.85)"; E.lineWidth = p.r; E.lineCap = "round";
        E.beginPath(); E.moveTo(p.x, p.y); E.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); E.stroke();
      } else if (p.k === 1) {     /* flocos de espuma */
        var s = p.r * (2 + p.t * 9);
        E.drawImage(bolhaImg, p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.k === 2) {     /* partículas douradas */
        var q = p.r * 3; E.drawImage(OURO, p.x - q, p.y - q, q * 2, q * 2);
      } else {                    /* gotas que vêm em direção à tela */
        var z = p.r * (1.5 + Math.pow(p.t * 2.6, 3) * 5);
        E.globalAlpha = a * .8;
        E.drawImage(bolhaImg, p.x - z, p.y - z, z * 2, z * 2);
      }
    }

    E.globalAlpha = 1 - apagar;
    for (i = lascas.length - 1; i >= 0; i--) {
      var f = lascas[i]; f.t += dt; if (f.t > 2) { lascas.splice(i, 1); continue; }
      f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.g += f.vg * dt;
      E.save(); E.translate(f.x, f.y); E.rotate(f.g); E.scale(1, Math.cos(f.g * 2.3));
      E.fillStyle = i % 2 ? "#e9c56d" : "#b98a2e";
      E.beginPath(); E.moveTo(-f.s, 0); E.lineTo(0, -f.s * .6); E.lineTo(f.s * .8, f.s * .4); E.fill(); E.restore();
    }

    /* pressão: brilho no gargalo e anel de choque */
    E.globalCompositeOperation = "lighter";
    if (t < T_ESTOURO) {
      var b = suave(0, T_ESTOURO, t), rb = (18 + 50 * b) * u;
      E.globalAlpha = b * .8; E.drawImage(OURO, boca.x - rb, boca.y - rb, rb * 2, rb * 2);
    } else if (idade < .5) {
      E.globalAlpha = 1 - idade * 2; E.strokeStyle = "#ffe9b0"; E.lineWidth = 3;
      E.beginPath(); E.ellipse(boca.x, boca.y, idade * 700 * u, idade * 420 * u, 0, 0, 7); E.stroke();
    }
    E.globalCompositeOperation = "source-over";

    if (rolhaVoo && rolha.complete && rolha.naturalWidth) {
      var r = rolhaVoo; r.t += dt;
      /* sobe girando e cresce, como se passasse rente à câmera */
      var x = boca.x + Math.min(W, 700) * .36 * r.t * r.dir, y = Math.max(34, boca.y - 300 * u * r.t) + 330 * u * r.t * r.t;
      var esc = (boca.alt / 1920) * (1 + Math.pow(r.t * 1.9, 2.2));
      E.globalAlpha = (1 - apagar) * (1 - suave(1.1, 1.5, r.t));
      E.save(); E.translate(x, y); E.rotate(r.t * 9 * r.dir);
      E.drawImage(rolha, 185, 20, 230, 265, -115 * esc, -132 * esc, 230 * esc, 265 * esc);
      E.restore();
      if (r.t > 1.5) rolhaVoo = null;
    }
    E.globalAlpha = 1;
  }

  /* ---------- linha do tempo ---------- */
  var T_ESTOURO = .95, T_ESPUMA = 1.45, T_COBERTA = 3.35, T_ESCORRE = 4.25, T_FIM_ESCORRE = 9.4;
  var iniciado = false, t = 0, marca = {}, espuma = null, falhou = false;

  function uma(nome, quando, fn) { if (!marca[nome] && t >= quando) { marca[nome] = true; fn(); } }

  function mostrarRevelacao() { revelacao.hidden = false; void revelacao.offsetWidth; }

  function encerrarDeVez() {             /* usado se algo der errado: a mensagem nunca se perde */
    falhou = true; palco.hidden = true; mostrarRevelacao();
    revelacao.classList.add("visivel", "encerrado");
    cvE.style.display = "none";
    var s = $("espuma"); if (s) s.style.display = "none";
    festa = true;
  }

  function sequencia(dt) {
    t += dt;
    var tremor = 0;
    if (t < T_ESTOURO && !calmo) {
      tremor = Math.pow(t / T_ESTOURO, 2);
      corpo.style.transform = "translateX(" + (Math.sin(t * 95) * 4 * tremor).toFixed(2) + "px) rotate(" + (Math.sin(t * 71) * 1.4 * tremor).toFixed(2) + "deg) scale(" + (1 + .04 * tremor) + ")";
    } else if (!calmo) {
      var d = t - T_ESTOURO;          /* coice da garrafa */
      corpo.style.transform = "translateY(" + (18 * Math.exp(-d * 7) * Math.sin(Math.min(d * 14, 3.14))).toFixed(2) + "px)";
    }
    if (t < T_ESTOURO) medirBoca();

    uma("estouro", T_ESTOURO, function () {
      medirBoca(); capsula.style.display = "none"; tocar("estouro");
      if (calmo) return;
      clarao.classList.add("ativo"); estilhacar(); emitirJato(170, 1.15); vibrar([60, 40, 130]);
      rolhaVoo = { t: 0, dir: Math.random() < .5 ? -1 : 1 };
    });
    if (!calmo && t > T_ESTOURO && t < 2.9) emitirJato(Math.round(330 * dt * (1 - suave(2, 2.9, t)) + .4), 1 - (t - T_ESTOURO) * .2);

    /* calmo: espuma suave que aparece e se desfaz, sem jato, tremor ou avanço */
    var cover = calmo ? (t > T_ESPUMA ? 1.3 : 0) : Math.pow(suave(T_ESPUMA, T_COBERTA, t), 1.25) * 1.3;
    var drain = suave(T_ESCORRE, T_FIM_ESCORRE, t);
    var tela = $("espuma");
    if (t >= T_ESPUMA && drain < 1) {
      tela.style.display = "block";
      tela.style.opacity = calmo ? suave(T_ESPUMA, T_COBERTA, t) * .96 : 1;
      var ok = espuma.desenhar({ t: calmo ? 0 : t - T_ESPUMA, cover: cover, drain: drain, slide: calmo ? 0 : drain * drain * .62, ox: boca.x, oy: boca.y });
      if (!ok) return encerrarDeVez();
    }
    desenharEfeitos(dt, t, suave(2.7, T_COBERTA, t));

    uma("troca", T_COBERTA + .35, function () { palco.hidden = true; mostrarRevelacao(); });
    uma("texto", T_ESCORRE + 1.1, function () {
      revelacao.classList.add("visivel"); festa = true; tocar("brinde", .4);
      try { revelacao.querySelector("h1").focus({ preventScroll: true }); } catch (e) {}
    });
    uma("limpo", T_FIM_ESCORRE, function () { tela.style.display = "none"; cvE.style.display = "none"; });
    uma("final", T_FIM_ESCORRE - .9, function () { revelacao.classList.add("encerrado"); tocar("carimbo", 2.0); });
  }

  function estourar() {
    if (iniciado) return;              /* acontece uma única vez por visita */
    iniciado = true;
    removeEventListener("devicemotion", aoMover);
    botao.disabled = true; permitir.hidden = true;
    palco.classList.add("abrindo");
    botao.style.animation = "none";
    try {
      medirBoca();
      var antigo = $("espuma");
      espuma = window.criarEspuma(antigo);
      if (espuma.canvas) espuma.canvas.id = "espuma";
    } catch (e) { console.warn(e); encerrarDeVez(); }
  }
  botao.addEventListener("click", function () {
    /* iPhone: pedir autorização no mesmo toque também autoriza agitar depois */
    var DM = window.DeviceMotionEvent;
    if (DM && typeof DM.requestPermission === "function" && !botao.dataset.sensorSolicitado) {
      botao.dataset.sensorSolicitado = "1";
      try {
        DM.requestPermission().then(function (r) {
          permitir.hidden = true;
          if (r === "granted") {
            addEventListener("devicemotion", aoMover);
            aviso.textContent = "Sensor ativo para próximas celebrações.";
          } else {
            aviso.textContent = "Sem problema: toque na garrafa para celebrar.";
          }
        }).catch(function () {});
      } catch (e) {}
    }
    estourar();
  });

  /* ---------- agitar o celular ---------- */
  var picos = [], ultimoPico = 0, grav = null;
  function aoMover(ev) {
    if (iniciado || document.hidden) return;
    var a = ev.acceleration, v;
    if (a && a.x !== null && a.x !== undefined) v = [a.x, a.y || 0, a.z || 0];
    else {
      var g = ev.accelerationIncludingGravity;
      if (!g || g.x === null || g.x === undefined) return;
      var bruto = [g.x, g.y || 0, g.z || 0];
      if (!grav) grav = bruto.slice();
      v = bruto.map(function (n, i) { grav[i] = grav[i] * .8 + n * .2; return n - grav[i]; });
    }
    permitir.hidden = true;            /* o sensor já está respondendo */
    var forca = Math.hypot(v[0], v[1], v[2]), agora = Date.now();
    /* sensores diferentes usam escalas e sinais ligeiramente diferentes */
    if (forca < 8 || agora - ultimoPico < 150) return;
    ultimoPico = agora;
    picos = picos.filter(function (p) { return agora - p.t < 1400; });
    /* aceita o pico forte ou a inversão do movimento: evita disparar por queda */
    var ant = picos[picos.length - 1];
    var inversao = !ant || ant.v[0] * v[0] + ant.v[1] * v[1] + ant.v[2] * v[2] < 0;
    if (inversao || forca >= 14) picos.push({ t: agora, v: v });
    if (picos.length >= 2) estourar();
  }

  (function prepararSensor() {
    var DM = window.DeviceMotionEvent;
    if (!DM) { aviso.textContent = "Neste aparelho, é só tocar na garrafa."; return; }
    /* escuta desde já: onde não há exigência de autorização, os dados já chegam */
    addEventListener("devicemotion", aoMover);
    if (typeof DM.requestPermission !== "function") return;
    permitir.hidden = false;           /* iPhone/iPad (e navegadores novos): pede um toque */
    permitir.addEventListener("click", function () {
      DM.requestPermission().then(function (r) {
        permitir.hidden = true;
        if (r === "granted") { if (!iniciado) addEventListener("devicemotion", aoMover); aviso.textContent = "Pronto! Agora pode agitar."; }
        else aviso.textContent = "Sem problema: toque na garrafa para celebrar.";
      }).catch(function () {
        permitir.hidden = true; aviso.textContent = "Sem problema: toque na garrafa para celebrar.";
      });
    });
  })();

  /* ---------- contagem para a virada (usa o relógio do aparelho) ---------- */
  (function contagem() {
    var ensaio = /[?&]virada=(\d+)/.exec(location.search);     /* teste: ?virada=15 */
    var alvo = ensaio ? Date.now() + ensaio[1] * 1000 : new Date(2027, 0, 1).getTime();
    var campos = document.querySelectorAll(".contagem");
    function escrever(txt, virou) {
      Array.prototype.forEach.call(campos, function (c) {
        c.textContent = txt; c.hidden = false; c.classList.toggle("virou", virou);
      });
    }
    function dois(n) { return (n < 10 ? "0" : "") + n; }
    if (alvo <= Date.now()) return;              /* abriu depois da virada: nada a contar */
    (function passo() {
      var resta = Math.ceil((alvo - Date.now()) / 1000);
      if (resta <= 0) {
        escrever("Feliz 2027!", true);
        grandeAte = Date.now() + 30000; proximoFogo = 0; vibrar([80, 60, 80, 60, 200]);
        return;
      }
      var d = Math.floor(resta / 86400), h = Math.floor(resta / 3600) % 24, m = Math.floor(resta / 60) % 60;
      escrever((d ? d + (d > 1 ? " dias · " : " dia · ") : "") + dois(h) + "h " + dois(m) + "min " + dois(resta % 60) + "s para 2027", false);
      setTimeout(passo, 250);
    })();
  })();

  /* ---------- laço principal ---------- */
  var antes = 0, relogio = 0;
  function quadro(agora) {
    var dt = antes ? Math.min((agora - antes) / 1000, .05) : .016;
    antes = agora; relogio += dt;
    desenharFundo(dt, relogio);
    if (iniciado && !falhou && !marca.limpo) {
      try { sequencia(dt); } catch (e) { console.warn(e); encerrarDeVez(); }
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
})();
