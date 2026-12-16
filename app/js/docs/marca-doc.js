/* ============================================================
   Criou · Documentos · marca
   Traduz a marca do Criou (nome, cores, fontes, logotipos) para o
   formato que os modelos de apresentação e documento usam.
   Cores com papel fixo: escura (títulos e fundos), principal
   (números, marcadores), destaque (detalhes), apoio (caixas claras).
   ============================================================ */
(function (raiz) {
  'use strict';
  var M = raiz.CriouMarca;

  function medir(src) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var im = new Image();
      im.onload = function () { ok({ src: src, w: im.naturalWidth || 1, h: im.naturalHeight || 1 }); };
      im.onerror = function () { ok(null); };
      im.src = src;
    });
  }
  /* Logotipo para fundo escuro: usa a versão clara; sem ela, pinta o logotipo de branco. */
  function branco(src) {
    return new Promise(function (ok) {
      if (!src) return ok('');
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        var x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
        ok(c.toDataURL('image/png'));
      };
      im.onerror = function () { ok(''); };
      im.src = src;
    });
  }

  async function criar(m) {
    var P = M.paleta(m);
    var C = M.cor;
    var claro = await medir(m.logo), escuro = await medir(m.logoClaro || await branco(m.logo));
    var base = claro || escuro;
    var logo = base ? { nome: m.nome, claro: (claro || escuro).src, escuro: (escuro || claro).src, proporcao: base.w / base.h } : null;
    var realces = {};
    M.realces(m).forEach(function (r) { realces[r.id] = { fundo: r.fundo, texto: r.texto }; });
    var fTit = m.fontes.titulo, fTxt = m.fontes.texto;
    return {
      nome: m.nome || 'Sua marca',
      forma: m.forma,
      rodape: m.rodape || {},
      cores: {
        verdeEscuro: P.escura, institucional: P.principalLegivel, citrico: P.destaque, laranja: P.acao,
        texto: P.texto, textoSuave: P.suave, borda: P.linha,
        apoioVerde: C.mix(P.principal, '#ffffff', 0.84), apoioAreia: P.fundo, branco: '#ffffff', principal: P.principal
      },
      realces: realces,
      realcesLista: M.realces(m).map(function (r) { return { id: r.id, cor: r.fundo, texto: r.texto }; }),
      tipografia: {
        familia: M.pilha(fTxt), familiaSlab: M.pilha(fTit), nomeTexto: fTxt, nomeTitulo: fTit,
        css: '@import url("' + M.urlFontes([fTit, fTxt]) + '");'
      },
      logo: logo
    };
  }
  raiz.CriouMarcaDoc = { criar: criar };
})(window);
