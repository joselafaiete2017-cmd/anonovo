/* Sons criados no próprio navegador (Web Audio): sem arquivos e sem direitos autorais. */
(function () {
  "use strict";
  var AC = window.AudioContext || window.webkitAudioContext;
  var botao = document.getElementById("som");
  var ctx = null, saida = null, chiado = null, mudo = false;

  function ligado() { return !!ctx && ctx.state === "running" && !mudo; }

  function atualizar() {
    if (!botao) return;
    var ativo = !!ctx && ctx.state === "running";
    botao.textContent = !ativo ? "🔈 Ativar som" : mudo ? "🔇 Som desligado" : "🔊 Som ligado";
    botao.setAttribute("aria-pressed", String(ativo && !mudo));
  }

  /* o navegador só libera áudio dentro de um toque ou clique */
  function liberar() {
    if (!AC) return;
    try {
      if (!ctx) {
        ctx = new AC();
        saida = ctx.createDynamicsCompressor();
        saida.connect(ctx.destination);
        chiado = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        var d = chiado.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        ctx.onstatechange = atualizar;
      }
      if (ctx.state !== "running") ctx.resume().then(atualizar).catch(function () {});
    } catch (e) { console.warn(e); }
    atualizar();
  }

  /* envelope: sobe rápido até o volume e some aos poucos */
  function volume(t, pico, subida, duracao) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + subida);
    g.gain.exponentialRampToValueAtTime(.0001, t + duracao);
    g.connect(saida);
    return g;
  }
  function ruido(t, duracao, tipo, freq, pico, subida) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = chiado; s.loop = true; f.type = tipo; f.frequency.value = freq;
    s.connect(f); f.connect(volume(t, pico, subida || .005, duracao));
    s.start(t, Math.random()); s.stop(t + duracao);
  }
  function tom(t, freq, fim, pico, duracao) {
    var o = ctx.createOscillator();
    o.frequency.setValueAtTime(freq, t);
    if (fim !== freq) o.frequency.exponentialRampToValueAtTime(fim, t + duracao);
    o.connect(volume(t, pico, .004, duracao));
    o.start(t); o.stop(t + duracao);
  }

  var sons = {
    estouro: function (t) {                     /* POP da rolha e champanhe chiando */
      tom(t, 520, 70, .9, .2);
      ruido(t, .16, "bandpass", 1300, 1.1);
      ruido(t + .03, 1.3, "highpass", 1800, .45, .05);
      ruido(t + .5, 7, "highpass", 5200, .16, 1.2);
      for (var i = 0; i < 90; i++) ruido(t + .3 + Math.pow(Math.random(), 1.5) * 6, .025, "bandpass", 3000 + Math.random() * 6000, .09);
    },
    brinde: function (t) {                      /* duas taças se tocando */
      [[0, 2093], [.09, 2489]].forEach(function (n) {
        [[1, .2, 2.2], [2.32, .08, 1.3], [4.25, .035, .7]].forEach(function (p) {
          tom(t + n[0], n[1] * p[0], n[1] * p[0], p[1], p[2]);
        });
      });
    },
    carimbo: function (t) { tom(t, 150, 55, .7, .22); ruido(t, .09, "lowpass", 900, .5); },
    fogo: function (t) {                        /* estampido e estalos */
      tom(t, 110, 40, .55, .5);
      ruido(t, .6, "lowpass", 700, .45);
      for (var i = 0; i < 14; i++) ruido(t + .12 + Math.random() * .7, .03, "highpass", 3500, .12);
    }
  };

  window.Som = {
    liberar: liberar,
    tocar: function (nome, atraso) {
      if (!ligado()) return;
      try { sons[nome](ctx.currentTime + (atraso || 0)); } catch (e) { console.warn(e); }
    }
  };

  if (!AC) { if (botao) botao.hidden = true; return; }
  ["pointerup", "touchend", "click", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target !== botao) liberar(); }, true);
  });
  if (botao) botao.addEventListener("click", function () {
    if (ctx && ctx.state === "running") {
      mudo = !mudo;
      saida.disconnect(); if (!mudo) saida.connect(ctx.destination);
    } else { mudo = false; liberar(); }
    atualizar();
  });
  atualizar();
})();
