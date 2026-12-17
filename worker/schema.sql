-- Banco do Criou (Cloudflare D1). Aplicar com:
--   npx wrangler d1 execute criou --remote --file worker/schema.sql
-- Pode rodar de novo sem problema: só cria o que falta.

-- Uma conta por e-mail. Não guardamos CPF nem dados de cartão: isso fica no Asaas.
CREATE TABLE IF NOT EXISTS contas (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  criada_em     TEXT NOT NULL,
  termos_em     TEXT NOT NULL,            -- quando aceitou termos e política (LGPD)
  termos_versao TEXT NOT NULL,
  plano         TEXT NOT NULL DEFAULT 'gratuito',  -- gratuito | essencial
  plano_ate     TEXT,                     -- até quando o Essencial está pago
  asaas_cliente    TEXT,
  asaas_assinatura TEXT,
  periodo       TEXT,                     -- mensal | anual
  origem        TEXT                      -- de onde veio (utm_source/ref), ou 'direto'
);
CREATE INDEX IF NOT EXISTS contas_assinatura ON contas(asaas_assinatura);
CREATE INDEX IF NOT EXISTS contas_cliente ON contas(asaas_cliente);

-- Código de acesso por e-mail (guardado só como hash), vale 10 minutos e 5 tentativas.
CREATE TABLE IF NOT EXISTS codigos (
  email      TEXT PRIMARY KEY,
  hash       TEXT NOT NULL,
  expira     INTEGER NOT NULL,
  tentativas INTEGER NOT NULL DEFAULT 0
);

-- Sessões: o navegador guarda o token num cookie HttpOnly; aqui fica só o hash.
CREATE TABLE IF NOT EXISTS sessoes (
  hash     TEXT PRIMARY KEY,
  conta_id TEXT NOT NULL,
  expira   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessoes_conta ON sessoes(conta_id);

-- Peças registradas por conta, para a cota diária do gratuito ser conferida no servidor.
CREATE TABLE IF NOT EXISTS pecas (
  conta_id TEXT NOT NULL,
  codigo   TEXT NOT NULL,
  dia      TEXT NOT NULL,     -- dia (horário de Brasília) em que contou como peça nova
  edicoes  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conta_id, codigo)
);
CREATE INDEX IF NOT EXISTS pecas_dia ON pecas(conta_id, dia);
-- Colunas receita (JSON da peça: recado, formato, layout, cores) e quando são criadas pelo Worker
-- (ALTER TABLE) na primeira vez; num banco novo, adicione: ALTER TABLE pecas ADD COLUMN receita TEXT; ALTER TABLE pecas ADD COLUMN quando TEXT;

-- Marca da conta (cores, fontes, logo em data URL), para aparecer em qualquer aparelho.
CREATE TABLE IF NOT EXISTS marcas (
  conta_id   TEXT PRIMARY KEY,
  dados      TEXT NOT NULL,
  atualizada TEXT NOT NULL
);

-- Limite de tentativas (por IP e por e-mail), em janelas de tempo.
CREATE TABLE IF NOT EXISTS limites (
  chave  TEXT PRIMARY KEY,
  janela INTEGER NOT NULL,
  n      INTEGER NOT NULL
);

-- Avisos do Asaas já processados (o Asaas pode mandar o mesmo aviso mais de uma vez).
CREATE TABLE IF NOT EXISTS eventos (
  id        TEXT PRIMARY KEY,
  recebido  TEXT NOT NULL
);

-- Medição anônima do uso (sem e-mail nem IP): quantas vezes cada evento aconteceu por dia e origem.
CREATE TABLE IF NOT EXISTS uso (
  dia    TEXT NOT NULL,
  evento TEXT NOT NULL,   -- site | app | docs | salvar | pediu-cadastro | peca | baixou | docs-baixou
  origem TEXT NOT NULL,   -- utm_source/ref da URL, ou 'direto'
  n      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, evento, origem)
);
