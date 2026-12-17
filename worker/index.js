/* ============================================================
   Criou · servidor (Cloudflare Worker)
   - Serve o site estático (assets) e responde em /api/*.
   - Cadastro sem senha: código de 6 dígitos por e-mail, sessão em cookie HttpOnly.
   - Cota do plano gratuito conferida aqui, não no navegador.
   - Assinatura do Essencial pelo Asaas; o plano só muda quando o aviso do Asaas chega.
   Configuração: veja worker/LEIA-ME.md
   ============================================================ */

const VERSAO_TERMOS = '2026-12-15';
const LIMITE_DIA = 10;
const EDICOES_LIVRES = 3;
const SESSAO_DIAS = 30;
/* Premium ainda fechados (os mesmos de FECHADOS em app/js/marca.js). */
const PREMIUM = new Set(['revista', 'mosaico', 'colagem', 'meiotom']);
const PRECOS = {
  mensal: { valor: 29.9, ciclo: 'MONTHLY', dias: 31, nome: 'Criou Essencial · mensal' },
  anual: { valor: 299, ciclo: 'YEARLY', dias: 366, nome: 'Criou Essencial · anual' },
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await rotear(req, env, url);
    } catch (e) {
      if (e instanceof Resposta) return e.r;
      console.error('erro', e && e.stack || e);
      return json({ erro: 'Algo deu errado do nosso lado. Tente de novo em instantes.' }, 500);
    }
  },
};

/* ---------- utilidades ---------- */
class Resposta { constructor(r) { this.r = r; } }
function json(dados, status = 200, extra = {}) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra },
  });
}
function falha(msg, status = 400) { throw new Resposta(json({ erro: msg }, status)); }
const agora = () => Date.now();
const iso = (ms = agora()) => new Date(ms).toISOString();
/* Dia no horário de Brasília (a cota "de hoje" vira à meia-noite daqui). */
const diaBR = (ms = agora()) => new Date(ms - 3 * 3600e3).toISOString().slice(0, 10);
const ligado = (v) => v === '1' || v === 'true';

async function sha256(texto) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function aleatorio(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function codigoSeis() {
  const a = new Uint32Array(1);
  do { crypto.getRandomValues(a); } while (a[0] >= 4294000000); // sem viés
  return String(a[0] % 1000000).padStart(6, '0');
}
function iguais(a, b) {
  const x = new TextEncoder().encode(String(a)), y = new TextEncoder().encode(String(b));
  if (x.length !== y.length) return false;
  return crypto.subtle.timingSafeEqual(x, y);
}
function segredo(env) {
  if (env.SEGREDO && env.SEGREDO.length >= 32) return env.SEGREDO;
  if (ligado(env.MODO_DEV)) return 'segredo-de-desenvolvimento-nao-usar-no-ar';
  falha('O cadastro ainda não está configurado.', 503);
}
function emailValido(e) {
  e = String(e || '').trim().toLowerCase();
  if (e.length > 254 || !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(e)) return null;
  return e;
}
function ip(req) { return req.headers.get('cf-connecting-ip') || 'local'; }

async function corpo(req, max = 8000) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) falha('Formato inválido.', 415);
  const t = await req.text();
  if (t.length > max) falha('Pedido grande demais.', 413);
  try { return JSON.parse(t || '{}'); } catch { falha('Formato inválido.'); }
}

/* Pedidos que mudam algo precisam vir do próprio site (proteção contra CSRF, junto com SameSite). */
function mesmaOrigem(req, url) {
  const o = req.headers.get('origin');
  if (!o || o !== url.origin) falha('Origem não permitida.', 403);
}

/* Limite de tentativas numa janela de tempo. */
async function limitar(env, chave, max, janelaSeg) {
  const j = Math.floor(agora() / 1000 / janelaSeg);
  const r = await env.DB.prepare(
    `INSERT INTO limites (chave, janela, n) VALUES (?1, ?2, 1)
     ON CONFLICT(chave) DO UPDATE SET n = CASE WHEN janela = excluded.janela THEN n + 1 ELSE 1 END, janela = excluded.janela
     RETURNING n`).bind(chave, j).first();
  if (r && r.n > max) falha('Muitas tentativas. Espere alguns minutos e tente de novo.', 429);
}

/* ---------- sessão ---------- */
function lerCookie(req, nome) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + nome + '=([^;]+)'));
  return m ? m[1] : null;
}
function cookieSessao(url, token, maxAge) {
  const seguro = url.protocol === 'https:' ? '; Secure' : '';
  return `criou_s=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${seguro}`;
}
async function contaDaSessao(req, env) {
  const t = lerCookie(req, 'criou_s');
  if (!t || t.length > 100) return null;
  const h = await sha256(t);
  return env.DB.prepare(
    `SELECT c.* FROM sessoes s JOIN contas c ON c.id = s.conta_id WHERE s.hash = ?1 AND s.expira > ?2`).bind(h, agora()).first();
}
async function exigirConta(req, env) {
  const c = await contaDaSessao(req, env);
  if (!c) falha('Entre na sua conta para continuar.', 401);
  return c;
}
function planoDe(c) {
  return c.plano === 'essencial' && c.plano_ate && Date.parse(c.plano_ate) > agora() ? 'essencial' : 'gratuito';
}
async function usoHoje(env, contaId) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM pecas WHERE conta_id = ?1 AND dia = ?2').bind(contaId, diaBR()).first();
  return r ? r.n : 0;
}
async function resumoConta(env, c) {
  return {
    email: c.email,
    plano: planoDe(c),
    planoAte: c.plano_ate,
    periodo: c.periodo,
    assinaturaAtiva: !!c.asaas_assinatura,
    usoHoje: await usoHoje(env, c.id),
    limite: LIMITE_DIA,
  };
}

/* ---------- rotas ---------- */
async function rotear(req, env, url) {
  const m = req.method, p = url.pathname;
  if (m !== 'GET' && p !== '/api/asaas') mesmaOrigem(req, url);

  if (p === '/api/eu' && m === 'GET') return eu(req, env);
  if (p === '/api/codigo' && m === 'POST') return pedirCodigo(req, env);
  if (p === '/api/entrar' && m === 'POST') return entrar(req, env, url);
  if (p === '/api/sair' && m === 'POST') return sair(req, env, url);
  if (p === '/api/evento' && m === 'POST') return registrarEvento(req, env);
  if (p === '/api/peca' && m === 'POST') return registrarPeca(req, env);
  if (p === '/api/pecas' && m === 'GET') return listarPecas(req, env);
  if (p === '/api/peca/apagar' && m === 'POST') return apagarReceita(req, env);
  if (p === '/api/marca' && m === 'GET') return lerMarca(req, env);
  if (p === '/api/marca' && m === 'POST') return salvarMarca(req, env);
  if (p === '/api/conta/dados' && m === 'GET') return meusDados(req, env);
  if (p === '/api/conta' && m === 'DELETE') return excluirConta(req, env, url);
  if (p === '/api/assinar' && m === 'POST') return assinar(req, env);
  if (p === '/api/cancelar' && m === 'POST') return cancelar(req, env);
  if (p === '/api/asaas' && m === 'POST') return avisoAsaas(req, env);
  return json({ erro: 'Não encontrado.' }, 404);
}

/* Medição anônima: só contagem por dia, evento e origem (sem e-mail, sem IP guardado). */
const EVENTOS = new Set(['site', 'app', 'docs', 'salvar', 'pediu-cadastro', 'peca', 'baixou', 'docs-baixou']);
function origemLimpa(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'direto'; }
async function registrarEvento(req, env) {
  const b = await corpo(req);
  const ev = String(b.evento || '');
  if (!EVENTOS.has(ev)) return json({ ok: false }, 400);
  await limitar(env, 'ev:' + ip(req), 120, 3600);
  await env.DB.prepare('INSERT INTO uso (dia, evento, origem, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(dia, evento, origem) DO UPDATE SET n = n + 1')
    .bind(iso().slice(0, 10), ev, origemLimpa(b.origem)).run();
  return json({ ok: true });
}

async function eu(req, env) {
  const c = await contaDaSessao(req, env);
  return json({
    cadastroAberto: ligado(env.CADASTRO_ABERTO),
    pagamento: !!env.ASAAS_API_KEY,
    turnstile: env.TURNSTILE_SECRET ? env.TURNSTILE_SITE_KEY || '' : '',
    precos: { mensal: PRECOS.mensal.valor, anual: PRECOS.anual.valor },
    conta: c ? await resumoConta(env, c) : null,
  });
}

async function conferirTurnstile(req, env, token) {
  if (!env.TURNSTILE_SECRET) return;
  if (!token || String(token).length > 2048) falha('Confirme que você não é um robô.');
  const f = new FormData();
  f.append('secret', env.TURNSTILE_SECRET);
  f.append('response', token);
  f.append('remoteip', ip(req));
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f });
  const d = await r.json().catch(() => ({}));
  if (!d.success) falha('Não deu para confirmar que você não é um robô. Tente de novo.');
}

async function pedirCodigo(req, env) {
  const b = await corpo(req);
  const email = emailValido(b.email);
  if (!email) falha('Confira o e-mail: parece que falta alguma coisa.');
  await limitar(env, 'ip:' + ip(req), 20, 3600);
  const existe = await env.DB.prepare('SELECT id FROM contas WHERE email = ?1').bind(email).first();
  if (!existe && !b.aceite) falha('Para criar a conta, aceite os Termos de uso e a Política de privacidade.');
  await conferirTurnstile(req, env, b.turnstile);
  await limitar(env, 'cod1:' + email, 1, 50);
  await limitar(env, 'codh:' + email, 6, 3600);

  const codigo = codigoSeis();
  const hash = await sha256(segredo(env) + '|' + email + '|' + codigo);
  await env.DB.prepare(
    `INSERT INTO codigos (email, hash, expira, tentativas) VALUES (?1, ?2, ?3, 0)
     ON CONFLICT(email) DO UPDATE SET hash = excluded.hash, expira = excluded.expira, tentativas = 0`)
    .bind(email, hash, agora() + 10 * 60e3).run();

  if (ligado(env.MODO_DEV)) return json({ ok: true, novo: !existe, dev: codigo });
  await enviarCodigo(env, email, codigo);
  return json({ ok: true, novo: !existe });
}

async function enviarCodigo(env, email, codigo) {
  if (!env.EMAIL && !env.CORREIO) falha('O envio de e-mail ainda não está configurado.', 503);
  const de = env.REMETENTE || 'acesso@crioudesign.com.br';
  const assunto = `${codigo} é o seu código do Criou`;
  const texto = `Seu código para entrar no Criou: ${codigo}\n\nEle vale por 10 minutos. Se não foi você que pediu, pode ignorar este e-mail.\n\nCriou · Você pediu, criou.`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#111">
<p style="font-size:22px;font-weight:800;letter-spacing:.02em;margin:0 0 18px">CRI<span style="color:#ff2e88">OU</span></p>
<p style="font-size:16px;margin:0 0 12px">Seu código para entrar no Criou:</p>
<p style="font-size:34px;font-weight:800;letter-spacing:.18em;background:#d7ff3a;display:inline-block;padding:10px 16px;border-radius:10px;margin:0 0 16px">${codigo}</p>
<p style="font-size:14px;color:#555;margin:0">Ele vale por 10 minutos. Se não foi você que pediu, pode ignorar este e-mail.</p>
</div>`;
  // 1º: correio interno (Brevo do Briefly). 2º: Email Sending da Cloudflare.
  if (env.CORREIO) {
    try { await env.CORREIO.enviar({ para: email, assunto, html, texto, nome: 'Criou' }); return; }
    catch (e) { console.error('correio', e && e.message); }
  }
  if (env.EMAIL) {
    try { await env.EMAIL.send({ to: email, from: { email: de, name: 'Criou' }, subject: assunto, text: texto, html }); return; }
    catch (e) { console.error('email', e && e.code, e && e.message); }
  }
  falha('Não consegui enviar o e-mail agora. Tente de novo em alguns minutos.', 502);
}

async function entrar(req, env, url) {
  const b = await corpo(req);
  const email = emailValido(b.email);
  const codigo = String(b.codigo || '').replace(/\D/g, '');
  if (!email || codigo.length !== 6) falha('Digite os 6 números que chegaram no seu e-mail.');
  await limitar(env, 'ent:' + ip(req), 30, 3600);

  const reg = await env.DB.prepare('SELECT * FROM codigos WHERE email = ?1').bind(email).first();
  if (!reg || reg.expira < agora()) falha('Esse código expirou. Peça um novo.');
  if (reg.tentativas >= 5) falha('Muitas tentativas com esse código. Peça um novo.', 429);
  const hash = await sha256(segredo(env) + '|' + email + '|' + codigo);
  if (!iguais(hash, reg.hash)) {
    await env.DB.prepare('UPDATE codigos SET tentativas = tentativas + 1 WHERE email = ?1').bind(email).run();
    falha('Código incorreto. Confira e tente de novo.');
  }
  await env.DB.prepare('DELETE FROM codigos WHERE email = ?1').bind(email).run();

  let c = await env.DB.prepare('SELECT * FROM contas WHERE email = ?1').bind(email).first();
  if (!c) {
    if (!b.aceite) falha('Para criar a conta, aceite os Termos de uso e a Política de privacidade.');
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO contas (id, email, criada_em, termos_em, termos_versao, origem) VALUES (?1, ?2, ?3, ?3, ?4, ?5)')
      .bind(id, email, iso(), VERSAO_TERMOS, origemLimpa(b.origem)).run();
    c = await env.DB.prepare('SELECT * FROM contas WHERE id = ?1').bind(id).first();
  }
  const token = aleatorio(32);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessoes WHERE expira < ?1').bind(agora()),
    env.DB.prepare('INSERT INTO sessoes (hash, conta_id, expira) VALUES (?1, ?2, ?3)').bind(await sha256(token), c.id, agora() + SESSAO_DIAS * 86400e3),
  ]);
  return json({ ok: true, conta: await resumoConta(env, c) }, 200, { 'set-cookie': cookieSessao(url, token, SESSAO_DIAS * 86400) });
}

async function sair(req, env, url) {
  const t = lerCookie(req, 'criou_s');
  if (t) await env.DB.prepare('DELETE FROM sessoes WHERE hash = ?1').bind(await sha256(t)).run();
  return json({ ok: true }, 200, { 'set-cookie': cookieSessao(url, '', 0) });
}

/* ---------- Minhas peças e marca na conta ----------
   Para quem entrou com o e-mail: a "receita" de cada peça (recado, formato, layout, cores)
   e a marca (com o logo) ficam na conta, para aparecerem em qualquer aparelho.
   Fotos das peças continuam só no aparelho. */
let tabelasContaOk = false;
async function tabelasConta(env) {
  if (tabelasContaOk) return;
  for (const col of ['receita TEXT', 'quando TEXT']) {
    try { await env.DB.prepare('ALTER TABLE pecas ADD COLUMN ' + col).run(); } catch (e) { /* já existe */ }
  }
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS marcas (conta_id TEXT PRIMARY KEY, dados TEXT NOT NULL, atualizada TEXT NOT NULL)').run();
  tabelasContaOk = true;
}
const RECEITA_MAX = 16000, MARCA_MAX = 1500000;
function receitaTexto(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const t = JSON.stringify(r);
  return t.length <= RECEITA_MAX ? t : null;
}
async function listarPecas(req, env) {
  const c = await exigirConta(req, env);
  await tabelasConta(env);
  const r = await env.DB.prepare('SELECT codigo, receita, quando FROM pecas WHERE conta_id = ?1 AND receita IS NOT NULL ORDER BY quando DESC LIMIT 200').bind(c.id).all();
  const pecas = [];
  for (const x of r.results || []) { try { pecas.push(Object.assign(JSON.parse(x.receita), { codigo: x.codigo, quando: x.quando })); } catch (e) { } }
  return json({ ok: true, pecas });
}
async function apagarReceita(req, env) {
  const c = await exigirConta(req, env);
  const b = await corpo(req);
  const codigo = String(b.codigo || '');
  if (!/^[A-Z0-9-]{4,20}$/i.test(codigo)) falha('Código de peça inválido.');
  await tabelasConta(env);
  // Só tira a receita da conta; o registro continua contando na cota do dia.
  await env.DB.prepare('UPDATE pecas SET receita = NULL WHERE conta_id = ?1 AND codigo = ?2').bind(c.id, codigo).run();
  return json({ ok: true });
}
async function lerMarca(req, env) {
  const c = await exigirConta(req, env);
  await tabelasConta(env);
  const r = await env.DB.prepare('SELECT dados, atualizada FROM marcas WHERE conta_id = ?1').bind(c.id).first();
  let marca = null; try { marca = r ? JSON.parse(r.dados) : null; } catch (e) { }
  return json({ ok: true, marca, atualizada: r ? r.atualizada : null });
}
async function salvarMarca(req, env) {
  const c = await exigirConta(req, env);
  await limitar(env, 'marca:' + c.id, 60, 3600);
  const b = await corpo(req, MARCA_MAX + 2000);
  const m = b.marca;
  if (!m || typeof m !== 'object' || Array.isArray(m)) falha('Marca inválida.');
  const t = JSON.stringify(m);
  if (t.length > MARCA_MAX) falha('O logotipo é grande demais. Use um arquivo menor.', 413);
  await tabelasConta(env);
  await env.DB.prepare('INSERT INTO marcas (conta_id, dados, atualizada) VALUES (?1, ?2, ?3) ON CONFLICT(conta_id) DO UPDATE SET dados = excluded.dados, atualizada = excluded.atualizada')
    .bind(c.id, t, new Date().toISOString()).run();
  return json({ ok: true });
}

/* Registrar uma peça: aqui a cota do gratuito e os layouts premium são conferidos de verdade. */
async function registrarPeca(req, env) {
  const c = await exigirConta(req, env);
  const b = await corpo(req, RECEITA_MAX + 2000);
  const codigo = String(b.codigo || '');
  const layout = String(b.layout || '');
  if (!/^[A-Z0-9-]{4,20}$/i.test(codigo)) falha('Código de peça inválido.');
  await limitar(env, 'peca:' + c.id, 120, 3600);
  const plano = planoDe(c);
  if (plano === 'gratuito' && PREMIUM.has(layout)) falha('Esse layout premium ainda está fechado.', 402);

  const antiga = await env.DB.prepare('SELECT * FROM pecas WHERE conta_id = ?1 AND codigo = ?2').bind(c.id, codigo).first();
  const edicoes = antiga ? antiga.edicoes + 1 : 0;
  const nova = !antiga || edicoes > EDICOES_LIVRES;
  if (plano === 'gratuito' && nova && (await usoHoje(env, c.id)) >= LIMITE_DIA) {
    return json({ erro: 'limite', mensagem: `O plano gratuito cria até ${LIMITE_DIA} peças por dia.`, usoHoje: LIMITE_DIA, limite: LIMITE_DIA }, 429);
  }
  await env.DB.prepare(
    `INSERT INTO pecas (conta_id, codigo, dia, edicoes) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(conta_id, codigo) DO UPDATE SET dia = excluded.dia, edicoes = excluded.edicoes`)
    .bind(c.id, codigo, nova ? diaBR() : antiga.dia, nova ? 0 : edicoes).run();
  const rec = receitaTexto(b.receita);
  if (rec) {
    await tabelasConta(env);
    await env.DB.prepare('UPDATE pecas SET receita = ?3, quando = ?4 WHERE conta_id = ?1 AND codigo = ?2').bind(c.id, codigo, rec, new Date().toISOString()).run();
  }
  return json({ ok: true, plano, novaPeca: nova, usoHoje: await usoHoje(env, c.id), limite: LIMITE_DIA });
}

/* LGPD: a pessoa pode ver o que guardamos e apagar a conta. */
async function meusDados(req, env) {
  const c = await exigirConta(req, env);
  await tabelasConta(env);
  const pecas = await env.DB.prepare('SELECT codigo, dia, edicoes, receita, quando FROM pecas WHERE conta_id = ?1 ORDER BY dia DESC').bind(c.id).all();
  const mr = await env.DB.prepare('SELECT dados, atualizada FROM marcas WHERE conta_id = ?1').bind(c.id).first();
  let marca = null; try { marca = mr ? JSON.parse(mr.dados) : null; } catch (e) { }
  return json({
    conta: { email: c.email, criadaEm: c.criada_em, termosAceitosEm: c.termos_em, versaoDosTermos: c.termos_versao, plano: planoDe(c), planoAte: c.plano_ate, periodo: c.periodo },
    pecasRegistradas: (pecas.results || []).map(x => { let r = null; try { r = x.receita ? JSON.parse(x.receita) : null; } catch (e) { } return { codigo: x.codigo, dia: x.dia, edicoes: x.edicoes, salvaEm: x.quando, receita: r }; }),
    marca, marcaAtualizada: mr ? mr.atualizada : null,
    observacao: 'Guardamos a receita de cada peça (recado, formato, layout e cores) e a sua marca (com o logotipo) para elas aparecerem em qualquer aparelho. As fotos das peças ficam só no seu aparelho.',
  }, 200, { 'content-disposition': 'attachment; filename="meus-dados-criou.json"' });
}

async function excluirConta(req, env, url) {
  const c = await exigirConta(req, env);
  if (c.asaas_assinatura && env.ASAAS_API_KEY) {
    try { await asaas(env, 'DELETE', '/subscriptions/' + encodeURIComponent(c.asaas_assinatura)); } catch (e) { console.error('cancelar ao excluir', e.detalhe || e); }
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM pecas WHERE conta_id = ?1').bind(c.id),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS marcas (conta_id TEXT PRIMARY KEY, dados TEXT NOT NULL, atualizada TEXT NOT NULL)'),
    env.DB.prepare('DELETE FROM marcas WHERE conta_id = ?1').bind(c.id),
    env.DB.prepare('DELETE FROM sessoes WHERE conta_id = ?1').bind(c.id),
    env.DB.prepare('DELETE FROM codigos WHERE email = ?1').bind(c.email),
    env.DB.prepare('DELETE FROM contas WHERE id = ?1').bind(c.id),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': cookieSessao(url, '', 0) });
}

/* ---------- pagamento (Asaas) ---------- */
async function asaas(env, metodo, caminho, dados) {
  const base = env.ASAAS_AMBIENTE === 'producao' ? 'https://api.asaas.com/v3' : 'https://api-sandbox.asaas.com/v3';
  const r = await fetch(base + caminho, {
    method: metodo,
    headers: { access_token: env.ASAAS_API_KEY, 'content-type': 'application/json', 'user-agent': 'Criou/1.0' },
    body: dados ? JSON.stringify(dados) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error('asaas ' + r.status); e.status = r.status; e.detalhe = d; throw e; }
  return d;
}
function cpfValido(v) {
  const c = String(v || '').replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return null;
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i);
    if (((s * 10) % 11) % 10 !== +c[t]) return null;
  }
  return c;
}

async function assinar(req, env) {
  const c = await exigirConta(req, env);
  if (!env.ASAAS_API_KEY) falha('O Criou não tem assinatura paga. Para a versão da sua empresa, fale com criou.design.br@gmail.com.', 503);
  const b = await corpo(req);
  const preco = PRECOS[b.periodo] || PRECOS.mensal;
  const periodo = PRECOS[b.periodo] ? b.periodo : 'mensal';
  await limitar(env, 'ass:' + c.id, 8, 3600);
  if (planoDe(c) === 'essencial' && c.asaas_assinatura) falha('Sua assinatura do Essencial já está ativa.');

  try {
    /* Assinatura criada antes e ainda não paga: devolve a mesma fatura em vez de criar outra. */
    if (c.asaas_assinatura) {
      const pg = await asaas(env, 'GET', `/subscriptions/${encodeURIComponent(c.asaas_assinatura)}/payments?status=PENDING`);
      const f = pg.data && pg.data[0];
      if (f && f.invoiceUrl && c.periodo === periodo) return json({ ok: true, url: f.invoiceUrl });
      await asaas(env, 'DELETE', '/subscriptions/' + encodeURIComponent(c.asaas_assinatura)).catch(() => {});
    }
    let cliente = c.asaas_cliente;
    if (!cliente) {
      const nome = String(b.nome || '').trim().replace(/\s+/g, ' ').slice(0, 100);
      const cpf = cpfValido(b.cpf);
      if (nome.length < 3) falha('Escreva seu nome completo, como no documento.');
      if (!cpf) falha('Confira o CPF: os números não batem.');
      const cli = await asaas(env, 'POST', '/customers', { name: nome, cpfCnpj: cpf, email: c.email, externalReference: c.id });
      cliente = cli.id;
    }
    const ass = await asaas(env, 'POST', '/subscriptions', {
      customer: cliente, billingType: 'UNDEFINED', value: preco.valor, nextDueDate: diaBR(),
      cycle: preco.ciclo, description: preco.nome, externalReference: c.id,
    });
    await env.DB.prepare('UPDATE contas SET asaas_cliente = ?1, asaas_assinatura = ?2, periodo = ?3 WHERE id = ?4')
      .bind(cliente, ass.id, periodo, c.id).run();
    const pg = await asaas(env, 'GET', `/subscriptions/${encodeURIComponent(ass.id)}/payments`);
    const f = pg.data && pg.data[0];
    if (!f || !f.invoiceUrl) falha('A assinatura foi criada, mas a fatura ainda não ficou pronta. Tente de novo em instantes.', 502);
    return json({ ok: true, url: f.invoiceUrl });
  } catch (e) {
    if (e instanceof Resposta) throw e;
    console.error('assinar', e.status, JSON.stringify(e.detalhe || e.message));
    const msg = e.detalhe && e.detalhe.errors && e.detalhe.errors[0] && e.detalhe.errors[0].description;
    falha(msg && e.status === 400 ? msg : 'Não consegui abrir o pagamento agora. Tente de novo em alguns minutos.', 502);
  }
}

async function cancelar(req, env) {
  const c = await exigirConta(req, env);
  if (!c.asaas_assinatura) falha('Você não tem assinatura ativa.');
  try { await asaas(env, 'DELETE', '/subscriptions/' + encodeURIComponent(c.asaas_assinatura)); }
  catch (e) { if (e.status !== 404) { console.error('cancelar', e.detalhe || e); falha('Não consegui cancelar agora. Tente de novo em alguns minutos.', 502); } }
  await env.DB.prepare('UPDATE contas SET asaas_assinatura = NULL WHERE id = ?1').bind(c.id).run();
  return json({ ok: true, planoAte: c.plano_ate, mensagem: c.plano_ate ? 'Assinatura cancelada. O Essencial continua até o fim do período pago.' : 'Assinatura cancelada.' });
}

/* Aviso do Asaas: é isto, e nunca o navegador, que liga ou desliga o Essencial. */
async function avisoAsaas(req, env) {
  const tok = req.headers.get('asaas-access-token') || '';
  if (!env.ASAAS_WEBHOOK_TOKEN || !iguais(tok, env.ASAAS_WEBHOOK_TOKEN)) return json({ erro: 'não autorizado' }, 401);
  const b = await req.json().catch(() => null);
  if (!b || !b.event) return json({ ok: true });
  if (b.id) {
    const visto = await env.DB.prepare('SELECT id FROM eventos WHERE id = ?1').bind(String(b.id)).first();
    if (visto) return json({ ok: true, repetido: true });
  }
  const p = b.payment;
  const s = b.subscription;
  let conta = null;
  if (p) {
    conta = (p.subscription && await env.DB.prepare('SELECT * FROM contas WHERE asaas_assinatura = ?1').bind(p.subscription).first())
      || (p.externalReference && await env.DB.prepare('SELECT * FROM contas WHERE id = ?1').bind(p.externalReference).first())
      || (p.customer && await env.DB.prepare('SELECT * FROM contas WHERE asaas_cliente = ?1').bind(p.customer).first());
  } else if (s) {
    conta = await env.DB.prepare('SELECT * FROM contas WHERE asaas_assinatura = ?1').bind(s.id).first();
  }

  if (conta) {
    if (p && (b.event === 'PAYMENT_RECEIVED' || b.event === 'PAYMENT_CONFIRMED')) {
      const dias = conta.periodo === 'anual' ? PRECOS.anual.dias : PRECOS.mensal.dias;
      const base = Math.max(Date.parse(p.dueDate || '') || agora(), agora() - 86400e3);
      const ate = Math.max(base + (dias + 3) * 86400e3, Date.parse(conta.plano_ate || '') || 0);
      await env.DB.prepare("UPDATE contas SET plano = 'essencial', plano_ate = ?1 WHERE id = ?2").bind(iso(ate), conta.id).run();
    } else if (p && (b.event === 'PAYMENT_REFUNDED' || b.event === 'PAYMENT_CHARGEBACK_REQUESTED')) {
      await env.DB.prepare("UPDATE contas SET plano = 'gratuito', plano_ate = NULL WHERE id = ?1").bind(conta.id).run();
    } else if (s && b.event === 'SUBSCRIPTION_DELETED') {
      await env.DB.prepare('UPDATE contas SET asaas_assinatura = NULL WHERE id = ?1').bind(conta.id).run();
    }
  }
  if (b.id) await env.DB.prepare('INSERT OR IGNORE INTO eventos (id, recebido) VALUES (?1, ?2)').bind(String(b.id), iso()).run();
  return json({ ok: true });
}
