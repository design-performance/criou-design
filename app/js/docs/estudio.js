/* ============================================================
   Criou · Estúdio de apresentações e documentos
   Mesmo jeito do estúdio de peças: você escreve, o Criou monta.
   À esquerda as informações, no meio a prévia, e as opções de
   visual e de download logo abaixo. A marca é a mesma do estúdio.
   ============================================================ */
(function () {
  'use strict';
  var M = window.CriouMarca, D = window.CriouDocs, MD = window.CriouMarcaDoc, X = window.CriouExportarDoc;
  var C = window.CriouConta, I = window.CriouImportar;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function adiar(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function aviso(t) { var a = document.createElement('div'); a.className = 'toast'; a.setAttribute('role', 'status'); a.textContent = t; document.body.appendChild(a); setTimeout(function () { a.remove(); }, 3200); }
  var WA = 'https://wa.me/5534999078347?text=' + encodeURIComponent('Oi, Joander! Vi o Criou e quero um sistema desse para a minha empresa.');

  /* ---------- Exemplos (aparecem na primeira vez, para a prévia não abrir vazia) ---------- */
  var HOJE = new Date().toISOString().slice(0, 10);
  var EXEMPLOS = {
    apresentacao: {
      titulo: 'Resultados do trimestre', subtitulo: 'O que fizemos, o que aprendemos e os próximos passos', cabecalho: 'Equipe comercial', data: HOJE,
      roteiro: '# Onde estamos\n\n## Números do trimestre\n1.240 | novos clientes\n+18% | faturamento\n92% | clientes satisfeitos\n\n## O que funcionou\n- Atendimento no mesmo dia\n- Propostas com três opções de preço\n- Parceria com o estúdio de fotos\n\n## Uma frase que ficou\n> Pela primeira vez entendi o orçamento antes de pedir desconto.\n— Cliente do plano anual\n\n# Próximos passos\n\n## Plano para o próximo trimestre\n1. Abrir o atendimento aos sábados\n2. Lançar o programa de indicação\n3. Revisar a tabela de preços',
      encerramento: 'Obrigado', contato: 'contato@suamarca.com.br', icones: 'Com ícones', espacos: 'Com espaços para imagem'
    },
    documento: {
      titulo: 'Guia de boas-vindas', donoProcesso: 'Pessoas e cultura', classificacao: 'Interno', versao: '1.0', dataAprovacao: HOJE, dataRevisao: HOJE, tamanho: 'A4',
      tabelaCabecalho: 'Com tabela em todas as páginas', icones: 'Com ícones', destaques: 'Com destaques', espacos: 'Com espaços para imagens',
      texto: '1. Boas-vindas\n\nQue bom ter você com a gente. Este guia reúne o que você precisa saber nas primeiras semanas: horários, canais de contato e como pedir ajuda.\n\n2. Horários\n\nAtendemos de segunda a sexta, das 8h às 18h. Aos sábados, só com agendamento.\n\n- Entrada até as 8h15\n- Almoço de uma hora, combinado com a equipe\n- Saída a partir das 17h\n\nImportante: avise com um dia de antecedência se precisar sair mais cedo.\n\n3. Canais de contato\n\nDúvidas do dia a dia vão para o grupo da equipe. Assuntos pessoais, direto com a sua liderança.\n\n>> **Dica:** salve os contatos do RH e do suporte no celular logo no primeiro dia.\n\n4. Benefícios\n\n- Vale-refeição\n- Plano de saúde\n- Folga no aniversário\n- Programa de cursos'
    }
  };
  EXEMPLOS.cartilha = Object.assign({}, EXEMPLOS.documento, { titulo: 'Cartilha de boas-vindas' });

  var TIPOS = {
    apresentacao: { nome: 'Apresentação', desc: 'Slides 16:9 a partir de um roteiro em texto. Sai em PowerPoint editável e PDF.' },
    documento: { nome: 'Documento', desc: 'Política, manual ou guia em A4, A5 ou A3, com ficha no cabeçalho. Sai em Word e PDF.' },
    cartilha: { nome: 'Cartilha', desc: 'Documento ilustrado: seções com ícone, frases em destaque e listas em cartões.' }
  };

  var CHAVE = 'criou.docs.v1';
  var est = (function () {
    try { var s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (s && TIPOS[s.tipo]) return s; } catch (e) { }
    return { tipo: 'apresentacao', dados: { apresentacao: Object.assign({}, EXEMPLOS.apresentacao), documento: Object.assign({}, EXEMPLOS.documento), cartilha: Object.assign({}, EXEMPLOS.cartilha) } };
  })();
  var imagens = []; // imagens do documento (só nesta sessão)
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(est)); } catch (e) { } }
  function dados() { return est.dados[est.tipo]; }

  var marca = M.ler(), mdoc = null, chaveMarca = '';
  var ultimo = null;

  /* ---------- Formulário ---------- */
  function campo(id, rot, tipo, extra) {
    extra = extra || {};
    var v = dados()[id] == null ? '' : dados()[id];
    var opc = extra.opcional ? ' <span class="opc">· opcional</span>' : '';
    if (tipo === 'escolha') {
      return '<div class="campo"><span class="rot">' + rot + '</span><div class="chips" role="group" data-escolha="' + id + '">' +
        extra.opcoes.map(function (o) { return '<button type="button" class="chip" data-v="' + esc(o) + '" aria-pressed="' + (o === v) + '">' + esc(o.replace(/^(Com|Sem) /, function (x) { return x; })) + '</button>'; }).join('') + '</div></div>';
    }
    if (tipo === 'area') return '<div class="campo"><label for="d-' + id + '">' + rot + opc + '</label><textarea id="d-' + id + '" data-c="' + id + '" rows="' + (extra.linhas || 14) + '" spellcheck="true">' + esc(v) + '</textarea>' + (extra.ajuda ? '<p class="ajuda">' + extra.ajuda + '</p>' : '') + '</div>';
    return '<div class="campo"><label for="d-' + id + '">' + rot + opc + '</label><input id="d-' + id + '" data-c="' + id + '" type="' + (tipo || 'text') + '" value="' + esc(v) + '"' + (extra.max ? ' maxlength="' + extra.max + '"' : '') + (extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + '>' + (extra.ajuda ? '<p class="ajuda">' + extra.ajuda + '</p>' : '') + '</div>';
  }
  function montarForm() {
    var t = est.tipo, h = '';
    $$('#tipos .tipo').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === t)); });
    $('#tipo-desc').textContent = TIPOS[t].desc;
    var importar = '<div class="campo importar"><span class="rot">Já tem o texto num arquivo?</span><label class="btn-mini" for="d-arquivo">Importar Word ou PowerPoint</label><input id="d-arquivo" type="file" accept=".docx,.pptx" hidden><p class="ajuda">O texto entra como está, sem mudar nenhuma palavra.</p></div>';
    if (t === 'apresentacao') {
      h += '<div class="secao"><h2>Capa</h2>' + campo('titulo', 'Título da apresentação', 'text', { max: 90 }) + campo('subtitulo', 'Subtítulo', 'text', { max: 140, opcional: true }) +
        '<div class="linha2">' + campo('cabecalho', 'Área, projeto ou evento', 'text', { max: 60, opcional: true }) + campo('data', 'Data', 'date', { opcional: true }) + '</div></div>';
      h += '<div class="secao"><h2>Roteiro</h2>' + importar + campo('roteiro', 'Escreva os slides', 'area', { linhas: 18,
        ajuda: '<b># Seção</b> abre uma divisória. <b>## Título</b> abre um slide. Embaixo: parágrafos, tópicos com "- " ou "1.", números como <b>18% | crescimento</b> e citações com <b>&gt;</b>. Texto sem marcação também funciona: linha curta sozinha vira título.' }) + '</div>';
      h += '<div class="secao"><h2>Encerramento</h2><div class="linha2">' + campo('encerramento', 'Frase final', 'text', { max: 40, ph: 'Obrigado' }) + campo('contato', 'Contato', 'text', { max: 120, opcional: true }) + '</div></div>';
    } else {
      h += '<div class="secao"><h2>Documento</h2>' + campo('titulo', 'Título', 'text', { max: 120 }) + importar +
        campo('texto', 'Texto', 'area', { linhas: 20, ajuda: 'Linha curta sozinha, sem ponto final, vira título de seção (pode começar com 1., 2.1…). Tópicos com "- ". Parágrafo que começa com <b>&gt;&gt;</b> vira caixa de destaque. "Importante:", "Atenção:" e "Dica:" viram aviso. Imagens entram com <b>[[imagem 1]]</b>.' }) +
        '<div class="campo"><span class="rot">Imagens do documento <span class="opc">· opcional</span></span><div class="imgs-doc" id="imgs-doc"></div><label class="btn-mini" for="d-imgs">+ Enviar imagens</label><input id="d-imgs" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden><p class="ajuda">Cada imagem ganha um número. Escreva [[imagem 1]] no texto onde ela deve entrar.</p></div></div>';
      h += '<div class="secao"><h2>Ficha</h2><div class="linha2">' + campo('donoProcesso', 'Área responsável', 'text', { max: 60 }) + campo('classificacao', 'Classificação', 'text', { max: 30, ph: 'Interno' }) + '</div>' +
        '<div class="linha3">' + campo('versao', 'Versão', 'text', { max: 10 }) + campo('dataAprovacao', 'Aprovado em', 'date') + campo('dataRevisao', 'Revisado em', 'date') + '</div></div>';
    }
    $('#form-doc').innerHTML = h;
    desenharImagens();
    montarOpcoes();
  }
  function montarOpcoes() {
    var t = est.tipo, h = '';
    if (t === 'apresentacao') {
      h += campo('icones', 'Ícones nos títulos', 'escolha', { opcoes: ['Com ícones', 'Sem ícones'] });
      h += campo('espacos', 'Espaço para foto nos slides de texto curto', 'escolha', { opcoes: ['Com espaços para imagem', 'Sem espaços'] });
    } else {
      h += campo('tamanho', 'Tamanho', 'escolha', { opcoes: ['A4', 'A5', 'A3'] });
      if (t === 'documento') h += campo('tabelaCabecalho', 'Cabeçalho das páginas', 'escolha', { opcoes: ['Com tabela em todas as páginas', 'Sem tabela de cabeçalho'] });
      h += campo('icones', 'Ícones nas seções', 'escolha', { opcoes: ['Com ícones', 'Sem ícones'] });
      h += campo('destaques', 'Avisos e destaques automáticos', 'escolha', { opcoes: ['Com destaques', 'Sem destaques'] });
      if (t === 'cartilha') h += campo('espacos', 'Espaços sugeridos para imagens', 'escolha', { opcoes: ['Com espaços para imagens', 'Sem espaços'] });
    }
    $('#opcoes-doc').innerHTML = h;
  }
  function desenharImagens() {
    var cx = $('#imgs-doc'); if (!cx) return;
    cx.innerHTML = imagens.map(function (im, i) { return '<figure><img src="' + esc(im.arquivo) + '" alt=""><figcaption>[[imagem ' + (i + 1) + ']]</figcaption><button type="button" class="btn-mini" data-tirar-img="' + i + '" aria-label="Tirar a imagem ' + (i + 1) + '">×</button></figure>'; }).join('');
  }
  function lerImagem(f) {
    return new Promise(function (ok) {
      if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 20 * 1024 * 1024) return ok(null);
      var r = new FileReader();
      r.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          ok({ arquivo: c.toDataURL('image/jpeg', 0.88), nome: f.name.replace(/\.[^.]+$/, ''), w: c.width, h: c.height });
        };
        im.onerror = function () { ok(null); };
        im.src = r.result;
      };
      r.readAsDataURL(f);
    });
  }

  /* ---------- Prévia ---------- */
  async function marcaDoc() {
    var chave = JSON.stringify(marca);
    if (!mdoc || chave !== chaveMarca) { mdoc = await MD.criar(marca); chaveMarca = chave; }
    return mdoc;
  }
  function gratis() { var c = C && C.estado && C.estado.conta; return !(c && c.plano === 'essencial'); }
  function selo(html, ehApresentacao) {
    if (!gratis()) return html;
    if (ehApresentacao) return html.replace(/<\/section>/g, '<p data-x="texto" style="position:absolute;right:40px;bottom:26px;margin:0;font:600 18px Arial,sans-serif;letter-spacing:.5px;color:rgba(128,128,128,.75);">feito no Criou</p></section>');
    return html.replace(/(<span class="pg" data-x="texto"><\/span>)/, '<span data-x="texto">feito no Criou</span>$1');
  }
  async function montar() {
    var m = await marcaDoc(), d = dados(), t = est.tipo, plano, html, largura;
    if (t === 'apresentacao') {
      plano = D.apresentacao.decidir({}, m, null, d);
      html = selo(D.apresentacao.render(plano, d, m, {}), true);
      largura = 1920;
    } else {
      var dd = Object.assign({}, d, { estilo: t === 'cartilha' ? 'Cartilha elaborada' : 'Documento interno', imagensDoc: imagens });
      if (t === 'cartilha') dd.tabelaCabecalho = 'Sem tabela de cabeçalho';
      plano = D.documento.decidir({ arvore: { secaoMaxCaracteres: 90 } }, m, null, dd);
      html = selo(D.documento.render(plano, dd, m, {}), false);
      largura = plano.pagina.w + 40;
      d = dd;
    }
    ultimo = { plano: plano, html: html, dados: d, largura: largura, tipo: t, marca: m };
    return ultimo;
  }
  var vez = 0;
  var redesenhar = adiar(async function () {
    var minha = ++vez;
    var r;
    try { r = await montar(); } catch (e) { if (window.console) console.error(e); $('#porque').innerHTML = '<li>Não consegui montar a prévia. Confira o texto.</li>'; return; }
    if (minha !== vez) return;
    var palco = $('#palco'), alvo = Math.max(260, palco.clientWidth - 8);
    var k = alvo / r.largura;
    var q = document.createElement('div'); q.className = 'quadro-doc';
    var f = document.createElement('iframe');
    f.title = 'Prévia'; f.tabIndex = -1;
    f.style.width = r.largura + 'px'; f.style.height = '1200px'; f.style.transform = 'scale(' + k + ')';
    function medir() { try { var h = f.contentDocument.documentElement.scrollHeight; f.style.height = h + 'px'; q.style.height = Math.ceil(h * k) + 'px'; } catch (e) { } }
    f.addEventListener('load', function () { medir(); setTimeout(medir, 400); setTimeout(medir, 1200); });
    window.addEventListener('message', function ouvir(ev) { if (ev.source === f.contentWindow && ev.data && ev.data.tipo === 'criou-paginado') medir(); });
    f.srcdoc = r.html;
    q.style.width = Math.round(r.largura * k) + 'px'; q.style.height = '400px';
    q.appendChild(f);
    var antigo = palco.firstChild;
    palco.appendChild(q);
    f.addEventListener('load', function () { if (antigo && antigo.parentNode) antigo.remove(); }, { once: true });
    $('#chips-doc').innerHTML = (r.plano.chips || []).filter(Boolean).map(function (c) { return '<span class="chip-info">' + esc(c) + '</span>'; }).join('');
    $('#porque').innerHTML = (r.plano.porque || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    montarDownloads();
  }, 260);

  /* ---------- Downloads ---------- */
  var SAIDAS = {
    apresentacao: [['pptx', 'PowerPoint'], ['pdf', 'PDF'], ['htmlpagina', 'HTML']],
    documento: [['pdf', 'PDF'], ['docx', 'Word'], ['pptx', 'PowerPoint'], ['htmlpagina', 'HTML']]
  };
  function montarDownloads() {
    var cx = $('#baixar-doc'), lista = SAIDAS[est.tipo === 'apresentacao' ? 'apresentacao' : 'documento'];
    cx.innerHTML = lista.map(function (s) { return '<button type="button" class="btn-mini" data-baixar="' + s[0] + '">' + s[1] + ' ↓</button>'; }).join('') +
      (gratis() ? '<p class="ajuda">Grátis, com um selo discreto "feito no Criou". Quer um sistema desse feito para a sua empresa, com os modelos dela? <a href="' + WA + '" target="_blank" rel="noopener">Fale comigo</a>.</p>' : '');
  }
  function nomeArquivo() {
    var t = (dados().titulo || TIPOS[est.tipo].nome) + '-' + (marca.nome || 'criou');
    return t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 80);
  }
  async function podeBaixar() {
    if (!C || !C.estado.api) return true; // sem servidor (teste local): libera
    if (C.estado.conta) return true;
    return C.entrar();
  }
  async function baixar(tipo, botao) {
    if (!(await podeBaixar())) return;
    var rot = botao.textContent; botao.disabled = true; botao.textContent = 'Preparando…';
    try {
      var r = ultimo || await montar();
      window.CriouFontesAtivas = [marca.fontes.titulo, marca.fontes.texto];
      var info = { largura: r.largura, codigo: '', empresa: marca.nome, autor: marca.nome, fonte: marca.fontes.texto };
      var nome = nomeArquivo();
      if (tipo === 'docx' && r.tipo !== 'apresentacao') {
        await X.carregar('pptx');
        var blob = await D.documento.docx(r.plano, r.dados, r.marca, {});
        await X.arquivo(blob, nome + '.docx');
      } else await X[tipo](r.html, nome, info);
      aviso(tipo === 'pptx' ? 'PowerPoint pronto: os textos continuam editáveis.' : 'Download pronto.');
    } catch (e) { if (window.console) console.error(e); aviso('Não consegui gerar o arquivo. Tente de novo.'); }
    botao.disabled = false; botao.textContent = rot;
  }

  /* ---------- Ligações ---------- */
  function ligar() {
    $('#tipos').addEventListener('click', function (e) {
      var b = e.target.closest('.tipo'); if (!b) return;
      est.tipo = b.dataset.t; salvar(); montarForm(); redesenhar();
    });
    $('#form-doc').addEventListener('input', function (e) {
      var c = e.target.getAttribute('data-c'); if (!c) return;
      dados()[c] = e.target.value; salvar(); redesenhar();
    });
    document.addEventListener('click', function (e) {
      var ch = e.target.closest('[data-escolha] .chip');
      if (ch) {
        var g = ch.parentNode; dados()[g.dataset.escolha] = ch.dataset.v;
        $$('.chip', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === ch)); });
        salvar(); redesenhar(); return;
      }
      var bx = e.target.closest('[data-baixar]'); if (bx) { baixar(bx.dataset.baixar, bx); return; }
      var ti = e.target.closest('[data-tirar-img]'); if (ti) { imagens.splice(Number(ti.dataset.tirarImg), 1); desenharImagens(); redesenhar(); return; }
      var ex = e.target.closest('#usar-exemplo'); if (ex) { est.dados[est.tipo] = Object.assign({}, EXEMPLOS[est.tipo]); salvar(); montarForm(); redesenhar(); return; }
      var lp = e.target.closest('#limpar-doc'); if (lp) { var d = dados(); ['titulo', 'subtitulo', 'roteiro', 'texto', 'contato'].forEach(function (k) { if (k in d) d[k] = ''; }); salvar(); montarForm(); redesenhar(); }
    });
    document.addEventListener('change', async function (e) {
      if (e.target.id === 'd-imgs') {
        for (var i = 0; i < e.target.files.length; i++) { var im = await lerImagem(e.target.files[i]); if (im) imagens.push(im); }
        e.target.value = ''; desenharImagens(); redesenhar(); return;
      }
      if (e.target.id === 'd-arquivo') {
        var f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try {
          await X.carregar('pptx');
          var r = await I.ler(f, { modo: est.tipo === 'apresentacao' ? 'roteiro' : 'texto' });
          var d = dados();
          if (est.tipo === 'apresentacao') { d.roteiro = r.texto; if (r.titulo) d.titulo = r.titulo; if (r.subtitulo) d.subtitulo = r.subtitulo; }
          else {
            var base = imagens.length, txt = r.texto;
            for (var k = 0; r.imagens && k < r.imagens.length; k++) imagens.push(r.imagens[k]);
            if (base) txt = txt.replace(/\[\[imagem (\d+)\]\]/g, function (m0, n) { return '[[imagem ' + (Number(n) + base) + ']]'; });
            d.texto = txt; if (r.titulo && !d.titulo) d.titulo = r.titulo;
            if (r.ficha) Object.keys(r.ficha).forEach(function (kk) { if (r.ficha[kk]) d[kk] = r.ficha[kk]; });
          }
          salvar(); montarForm(); redesenhar(); aviso('Arquivo importado. Confira a prévia.');
        } catch (err) { aviso('Não consegui ler esse arquivo: ' + (err.message || 'formato não reconhecido')); }
      }
    });
    window.addEventListener('resize', adiar(redesenhar, 200));
  }

  async function iniciar() {
    $('#tipos').innerHTML = Object.keys(TIPOS).map(function (k) { return '<button type="button" class="tipo" data-t="' + k + '" aria-pressed="false"><b>' + TIPOS[k].nome + '</b></button>'; }).join('');
    $('#empresa-link').href = WA;
    montarForm(); ligar(); redesenhar();
    if (C) {
      C.aoMudar(function () { montarDownloads(); atualizarConta(); });
      try {
        await C.iniciar();
        if (C.estado.conta) { var mc = await C.marcaDaConta(); if (mc) { marca = M.limpar ? M.limpar(mc) : mc; redesenhar(); } }
      } catch (e) { }
      atualizarConta();
    }
  }
  function atualizarConta() {
    var b = $('#conta-btn'); if (!b || !C) return;
    b.hidden = !C.estado.api;
    b.textContent = C.estado.conta ? 'Minha conta' : 'Entrar';
    b.onclick = function () { if (C.estado.conta) C.minhaConta(); else C.entrar(); };
  }
  iniciar();
})();
