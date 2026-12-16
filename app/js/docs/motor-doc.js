/* ============================================================
   Criou · Documentos · regras de texto
   Lê o texto como veio: parágrafos, intertítulos (linha curta sem
   ponto final), listas ("- " ou "1.") e boxes (parágrafo que começa
   com >>). Nada é reescrito; só a estrutura é reconhecida.
   ============================================================ */
(function (raiz) {
  'use strict';
  function limpar(v) { return String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim(); }
  var MARCA_BOX = /^>>(?:\(([a-z0-9-]+)\))?\s*/i;
  function semMarcas(texto) {
    return String(texto == null ? '' : texto)
      .replace(/(^|\n)[ \t]*>>(?:\([a-z0-9-]+\))?[ \t]*/gi, '$1')
      .replace(/==\([a-z0-9-]+\)([\s\S]+?)==/gi, '$1')
      .replace(/==([\s\S]+?)==/g, '$1')
      .replace(/\*\*([\s\S]+?)\*\*/g, '$1')
      .replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)/g, '$1$2');
  }
  function contar(texto) { return semMarcas(limpar(texto)).replace(/\s+/g, ' ').length; }
  var MARCA_LISTA = /^\s*(?:[-•*–]|\d+[.)])\s+/;
  function partesDoBox(linhas) {
    var out = [], prosa = [], itens = [];
    function fp() { if (prosa.length) { out.push({ tipo: 'paragrafo', texto: prosa.join(' ') }); prosa = []; } }
    function fl() { if (itens.length) { out.push({ tipo: 'lista', itens: itens }); itens = []; } }
    linhas.forEach(function (l) {
      if (!l) return;
      if (MARCA_LISTA.test(l)) { fp(); itens.push(l.replace(MARCA_LISTA, '')); } else { fl(); prosa.push(l); }
    });
    fp(); fl();
    return out;
  }
  function dividirTexto(texto, maxIntertitulo, permitirIntertitulo) {
    var blocos = [];
    var partes = limpar(texto).split(/\n\s*\n/).filter(function (p) { return p.trim(); });
    partes.forEach(function (parte) {
      var linhas = parte.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      var mb = linhas.length && MARCA_BOX.exec(linhas[0]);
      if (mb) {
        linhas[0] = linhas[0].replace(MARCA_BOX, '');
        var txt = linhas.join(' ').trim();
        if (txt) blocos.push({ tipo: 'box', cor: mb[1] || null, texto: txt, partes: partesDoBox(linhas) });
        return;
      }
      var prosa = [], itens = [];
      function fecharProsa() { if (prosa.length) { blocos.push({ tipo: 'paragrafo', texto: prosa.join(' ') }); prosa = []; } }
      function fecharLista() { if (itens.length) { blocos.push({ tipo: 'lista', itens: itens }); itens = []; } }
      linhas.forEach(function (l) {
        if (MARCA_LISTA.test(l)) { fecharProsa(); itens.push(l.replace(MARCA_LISTA, '')); }
        else { fecharLista(); prosa.push(l); }
      });
      fecharProsa(); fecharLista();
    });
    return blocos.map(function (b, i) {
      if (b.tipo !== 'paragrafo') return b;
      var puro = semMarcas(b.texto);
      var curta = puro.length <= maxIntertitulo && !/[.!?:;,…]$/.test(puro);
      if (permitirIntertitulo && curta && i < blocos.length - 1) return { tipo: 'intertitulo', texto: b.texto };
      return b;
    });
  }
  raiz.CriouMotorDoc = { limpar: limpar, semMarcas: semMarcas, contar: contar, dividirTexto: dividirTexto };
})(window);
