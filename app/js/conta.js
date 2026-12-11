/* ============================================================
   Criou · Conta (cadastro sem senha, plano e assinatura)
   Conversa com o servidor em /api/*. Se o servidor não estiver presente
   (por exemplo, no GitHub Pages), fica desligado e o estúdio segue na versão de teste.
   A sessão fica num cookie HttpOnly: este arquivo nunca vê nem guarda o token.
   ============================================================ */
(function () {
  'use strict';
  var estado = { api: false, cadastroAberto: false, pagamento: false, turnstile: '', precos: { mensal: 29.9, anual: 299 }, conta: null };
  var ouvintes = [];
  function avisar() { ouvintes.forEach(function (f) { try { f(estado); } catch (e) { } }); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function reais(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  function data(isoTxt) { var d = new Date(isoTxt); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR'); }

  function api(metodo, caminho, dados) {
    var op = { method: metodo, credentials: 'same-origin', headers: {} };
    if (dados !== undefined) { op.headers['content-type'] = 'application/json'; op.body = JSON.stringify(dados); }
    return fetch(caminho, op).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; });
    });
  }

  function iniciar() {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    return fetch('/api/eu', { credentials: 'same-origin', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw 0; return r.json(); })
      .then(function (d) {
        estado.api = true; estado.cadastroAberto = !!d.cadastroAberto; estado.pagamento = !!d.pagamento;
        estado.turnstile = d.turnstile || ''; if (d.precos) estado.precos = d.precos; estado.conta = d.conta || null;
        avisar(); return estado;
      })
      .catch(function () { clearTimeout(t); estado.api = false; avisar(); return estado; });
  }
  function atualizar() { return estado.api ? iniciar() : Promise.resolve(estado); }

  /* ---------- Turnstile (antirrobô), só quando configurado ---------- */
  var tsCarregando = null;
  function carregarTurnstile() {
    if (!estado.turnstile) return Promise.resolve(null);
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (tsCarregando) return tsCarregando;
    tsCarregando = new Promise(function (ok) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.onload = function () { ok(window.turnstile || null); }; s.onerror = function () { ok(null); };
      document.head.appendChild(s);
    });
    return tsCarregando;
  }

  /* ---------- Janela ---------- */
  var dlg;
  function janela() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'conta-dlg'; dlg.setAttribute('aria-labelledby', 'conta-tit');
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) fechar(); });
    dlg.addEventListener('close', function () { if (dlg._aoFechar) { var f = dlg._aoFechar; dlg._aoFechar = null; f(false); } });
    return dlg;
  }
  function abrir(html) {
    var d = janela();
    d.innerHTML = '<button type="button" class="conta-x" aria-label="Fechar">×</button>' + html;
    d.querySelector('.conta-x').addEventListener('click', fechar);
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    var f = d.querySelector('[autofocus], input, button.btn'); if (f) setTimeout(function () { f.focus(); }, 30);
    return d;
  }
  function fechar() { if (dlg && dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  function erro(d, msg) { var e = d.querySelector('.conta-erro'); if (e) { e.textContent = msg || ''; e.hidden = !msg; } }
  function ocupado(botao, sim, texto) { if (!botao) return; if (sim) { botao._t = botao.textContent; botao.textContent = texto || 'Aguarde…'; botao.disabled = true; } else { botao.textContent = botao._t || botao.textContent; botao.disabled = false; } }

  /* Entrar ou criar conta. motivo: frase curta do porquê (ex.: "Para baixar, entre na sua conta."). */
  function entrar(motivo) {
    return new Promise(function (resolver) {
      passoEmail(motivo, resolver);
    });
  }
  function passoEmail(motivo, resolver, emailAntes) {
    var d = abrir(
      '<h2 id="conta-tit">Entrar no <em>Criou</em></h2>' +
      '<p class="conta-lede">' + esc(motivo || 'Sem senha: mandamos um código de 6 números para o seu e-mail.') + '</p>' +
      '<form class="conta-form" novalidate>' +
      '<label for="conta-email">Seu e-mail</label>' +
      '<input id="conta-email" type="email" inputmode="email" autocomplete="email" maxlength="254" required placeholder="voce@exemplo.com" value="' + esc(emailAntes || '') + '" autofocus>' +
      '<label class="conta-aceite"><input type="checkbox" id="conta-aceite"> <span>Li e aceito os <a href="../termos/" target="_blank" rel="noopener">Termos de uso</a> e a <a href="../privacidade/" target="_blank" rel="noopener">Política de privacidade</a>.</span></label>' +
      '<div class="conta-ts"></div>' +
      '<p class="conta-erro" role="alert" hidden></p>' +
      '<button class="btn" type="submit">Receber código</button>' +
      '<p class="conta-nota">Já tem conta? É o mesmo caminho: digite o e-mail e receba o código.</p>' +
      '</form>');
    d._aoFechar = resolver;
    var tsId = null, tsToken = '';
    carregarTurnstile().then(function (ts) {
      if (!ts || !d.open) return;
      tsId = ts.render(d.querySelector('.conta-ts'), { sitekey: estado.turnstile, language: 'pt-BR', callback: function (t) { tsToken = t; } });
    });
    d.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = d.querySelector('#conta-email').value.trim(), aceite = d.querySelector('#conta-aceite').checked, b = d.querySelector('button[type=submit]');
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) { erro(d, 'Confira o e-mail: parece que falta alguma coisa.'); return; }
      erro(d, ''); ocupado(b, true, 'Enviando…');
      api('POST', '/api/codigo', { email: email, aceite: aceite, turnstile: tsToken }).then(function (r) {
        ocupado(b, false);
        if (r.ok) { passoCodigo(email, aceite, r, motivo, resolver); return; }
        erro(d, r.erro || 'Não consegui enviar agora. Tente de novo.');
        if (tsId != null && window.turnstile) { window.turnstile.reset(tsId); tsToken = ''; }
      }).catch(function () { ocupado(b, false); erro(d, 'Sem conexão. Confira a internet e tente de novo.'); });
    });
  }
  function passoCodigo(email, aceite, r, motivo, resolver) {
    var d = abrir(
      '<h2 id="conta-tit">Confira seu <em>e-mail</em></h2>' +
      '<p class="conta-lede">Mandamos um código de 6 números para <b>' + esc(email) + '</b>. Ele vale por 10 minutos. Se não aparecer, olhe também no spam.</p>' +
      (r.dev ? '<p class="conta-nota">Modo de desenvolvimento: o código é <b>' + esc(r.dev) + '</b>.</p>' : '') +
      '<form class="conta-form" novalidate>' +
      '<label for="conta-codigo">Código</label>' +
      '<input id="conta-codigo" class="conta-codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required placeholder="000000" autofocus>' +
      '<p class="conta-erro" role="alert" hidden></p>' +
      '<button class="btn" type="submit">Entrar</button>' +
      '<p class="conta-nota"><button type="button" class="conta-link" data-voltar>Trocar e-mail ou pedir outro código</button></p>' +
      '</form>');
    d._aoFechar = resolver;
    var campo = d.querySelector('#conta-codigo');
    campo.addEventListener('input', function () { campo.value = campo.value.replace(/\D/g, '').slice(0, 6); var fm = d.querySelector('form'); if (campo.value.length === 6 && fm.requestSubmit) fm.requestSubmit(); });
    d.querySelector('[data-voltar]').addEventListener('click', function () { passoEmail(motivo, resolver, email); });
    d.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var b = d.querySelector('button[type=submit]');
      if (campo.value.length !== 6) { erro(d, 'Digite os 6 números.'); return; }
      erro(d, ''); ocupado(b, true, 'Entrando…');
      api('POST', '/api/entrar', { email: email, codigo: campo.value, aceite: aceite }).then(function (res) {
        ocupado(b, false);
        if (res.ok) { estado.conta = res.conta; avisar(); d._aoFechar = null; fechar(); resolver(true); return; }
        erro(d, res.erro || 'Não deu certo. Tente de novo.'); campo.select();
      }).catch(function () { ocupado(b, false); erro(d, 'Sem conexão. Confira a internet e tente de novo.'); });
    });
  }

  /* ---------- Minha conta ---------- */
  function minhaConta() {
    var c = estado.conta; if (!c) return entrar();
    var ess = c.plano === 'essencial';
    var planoTxt = ess
      ? '<b>Essencial</b>' + (c.planoAte ? ' · pago até ' + data(c.planoAte) : '') + (c.assinaturaAtiva ? '' : ' · assinatura cancelada')
      : '<b>Gratuito</b> · ' + c.usoHoje + ' de ' + c.limite + ' peças hoje';
    var assinar = '';
    if (!ess && estado.pagamento) {
      assinar = '<div class="conta-bloco"><h3>Plano Essencial</h3><p>Todos os layouts, sem marca d’água, em PNG, JPG, PDF e PowerPoint, sem limite no uso normal.</p>' +
        '<div class="conta-periodo" role="radiogroup" aria-label="Período">' +
        '<label><input type="radio" name="conta-per" value="mensal" checked> Mensal · ' + reais(estado.precos.mensal) + '</label>' +
        '<label><input type="radio" name="conta-per" value="anual"> Anual · ' + reais(estado.precos.anual) + '</label></div>' +
        '<button class="btn" type="button" data-assinar>Assinar o Essencial</button></div>';
    } else if (!ess) {
      assinar = '<div class="conta-bloco"><h3>Plano Essencial</h3><p>A assinatura abre em breve. Você será avisado por e-mail.</p></div>';
    }
    var d = abrir(
      '<h2 id="conta-tit">Minha <em>conta</em></h2>' +
      '<p class="conta-lede">' + esc(c.email) + '</p>' +
      '<p class="conta-plano">Plano: ' + planoTxt + '</p>' +
      assinar +
      '<p class="conta-erro" role="alert" hidden></p>' +
      '<div class="conta-acoes">' +
      (c.assinaturaAtiva ? '<button class="btn sec" type="button" data-cancelar>Cancelar assinatura</button>' : '') +
      '<a class="btn sec" href="/api/conta/dados" download="meus-dados-criou.json">Baixar meus dados</a>' +
      '<button class="btn sec" type="button" data-sair>Sair</button>' +
      '</div>' +
      '<details class="conta-perigo"><summary>Excluir conta</summary><p>Apaga sua conta e o registro das peças no servidor' + (c.assinaturaAtiva ? ' e cancela a assinatura' : '') + '. As peças guardadas neste aparelho continuam aqui.</p><button class="btn esc perigo" type="button" data-excluir>Excluir minha conta</button></details>');
    var on = function (sel, fn) { var b = d.querySelector(sel); if (b) b.addEventListener('click', function () { fn(b); }); };
    on('[data-sair]', function (b) { ocupado(b, true); api('POST', '/api/sair', {}).then(function () { estado.conta = null; avisar(); fechar(); }); });
    on('[data-assinar]', function (b) {
      var per = (d.querySelector('[name=conta-per]:checked') || {}).value || 'mensal';
      assinarFluxo(per, d);
    });
    on('[data-cancelar]', function (b) {
      ocupado(b, true, 'Cancelando…');
      api('POST', '/api/cancelar', {}).then(function (r) { ocupado(b, false); if (r.ok) { atualizar().then(minhaConta); } else erro(d, r.erro); });
    });
    on('[data-excluir]', function (b) {
      if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Tem certeza? Toque de novo para excluir'; return; }
      ocupado(b, true, 'Excluindo…');
      api('DELETE', '/api/conta').then(function (r) { if (r.ok) { estado.conta = null; avisar(); fechar(); } else { ocupado(b, false); erro(d, r.erro); } });
    });
  }
  /* O pagamento acontece na página segura do Asaas. O plano só muda quando o Asaas avisa o servidor. */
  function assinarFluxo(periodo, dAntes) {
    var c = estado.conta;
    var precisaDados = !c.assinaturaAtiva;
    var d = abrir(
      '<h2 id="conta-tit">Assinar o <em>Essencial</em></h2>' +
      '<p class="conta-lede">' + (periodo === 'anual' ? 'Anual · ' + reais(estado.precos.anual) : 'Mensal · ' + reais(estado.precos.mensal)) + '. Você paga por Pix, boleto ou cartão na página segura do Asaas e pode cancelar quando quiser.</p>' +
      '<form class="conta-form" novalidate>' +
      (precisaDados ? '<label for="conta-nome">Nome completo</label><input id="conta-nome" autocomplete="name" maxlength="100" required autofocus>' +
        '<label for="conta-cpf">CPF <span class="opc">· exigido para emitir a cobrança</span></label><input id="conta-cpf" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="000.000.000-00" required>' : '') +
      '<p class="conta-nota">O CPF vai direto para o Asaas, que faz a cobrança. O Criou não guarda CPF nem dados de cartão.</p>' +
      '<p class="conta-erro" role="alert" hidden></p>' +
      '<button class="btn" type="submit">Ir para o pagamento</button>' +
      '</form>');
    var cpf = d.querySelector('#conta-cpf');
    if (cpf) cpf.addEventListener('input', function () { var v = cpf.value.replace(/\D/g, '').slice(0, 11); cpf.value = v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); });
    d.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var b = d.querySelector('button[type=submit]'); erro(d, ''); ocupado(b, true, 'Abrindo pagamento…');
      var corpo = { periodo: periodo };
      if (precisaDados) { corpo.nome = d.querySelector('#conta-nome').value; corpo.cpf = cpf.value; }
      api('POST', '/api/assinar', corpo).then(function (r) {
        if (r.ok && /^https:\/\/([a-z0-9-]+\.)*asaas\.com\//i.test(r.url || '')) { location.assign(r.url); return; }
        ocupado(b, false); erro(d, r.erro || 'Não consegui abrir o pagamento agora.');
      }).catch(function () { ocupado(b, false); erro(d, 'Sem conexão. Confira a internet e tente de novo.'); });
    });
  }

  /* Registra a peça no servidor (cota e premium conferidos lá). */
  function registrarPeca(codigo, layout, receita) {
    return api('POST', '/api/peca', { codigo: codigo, layout: layout, receita: receita || null }).then(function (r) {
      if (r.ok && estado.conta) { estado.conta.usoHoje = r.usoHoje; estado.conta.plano = r.plano; avisar(); }
      if (r._status === 401) { estado.conta = null; avisar(); }
      return r;
    });
  }

  /* Minhas peças e marca na conta (aparecem em qualquer aparelho com o mesmo e-mail). */
  function pecasDaConta() { return api('GET', '/api/pecas').then(function (r) { return r.ok && Array.isArray(r.pecas) ? r.pecas : []; }).catch(function () { return []; }); }
  function marcaDaConta() { return api('GET', '/api/marca').then(function (r) { return r.ok ? r.marca : null; }).catch(function () { return null; }); }
  function salvarMarcaNaConta(m) { if (!estado.conta) return Promise.resolve(false); return api('POST', '/api/marca', { marca: m }).then(function (r) { return !!r.ok; }).catch(function () { return false; }); }
  function apagarPecaDaConta(codigo) { if (!estado.conta) return Promise.resolve(false); return api('POST', '/api/peca/apagar', { codigo: codigo }).then(function (r) { return !!r.ok; }).catch(function () { return false; }); }

  window.CriouConta = {
    estado: estado, iniciar: iniciar, atualizar: atualizar, entrar: entrar, minhaConta: minhaConta,
    registrarPeca: registrarPeca, aoMudar: function (f) { ouvintes.push(f); },
    pecasDaConta: pecasDaConta, marcaDaConta: marcaDaConta, salvarMarcaNaConta: salvarMarcaNaConta, apagarPecaDaConta: apagarPecaDaConta,
  };
})();
