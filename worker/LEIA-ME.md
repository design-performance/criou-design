# Servidor do Criou: como ligar

O Worker `design-por-pergunta` serve o site e responde em `/api/*`. O banco D1 `criou` já existe e já tem as tabelas (`worker/schema.sql`).
Enquanto `CADASTRO_ABERTO` for `"0"`, o estúdio segue na versão de teste para todo mundo; o botão de conta só aparece com `?conta=1` na URL (para você testar).

## 1. Domínio e e-mail (uma vez)
1. Cloudflare → **Add a domain** → `crioudesign.com.br`. No registro.br, troque os servidores DNS pelos dois que a Cloudflare mostrar.
2. Cloudflare → **Compute → Email Service → Email Sending** → ativar para `crioudesign.com.br` (a Cloudflare cria os registros de DNS sozinha). O remetente é `acesso@crioudesign.com.br`.
3. Workers → `design-por-pergunta` → **Settings → Domains & Routes** → adicionar `crioudesign.com.br`.

## 2. Segredos (Workers → design-por-pergunta → Settings → Variables and Secrets → Add → tipo *Secret*)
| Nome | Valor |
|---|---|
| `SEGREDO` | um texto aleatório com 40+ caracteres (nunca reutilize nem publique) |
| `TURNSTILE_SECRET` | chave secreta do widget Turnstile (opcional, recomendado) |
| `ASAAS_API_KEY` | chave da API do Asaas (quando a conta existir) |
| `ASAAS_WEBHOOK_TOKEN` | o mesmo token configurado no webhook do Asaas (32+ caracteres) |

Segredos não somem quando o site é publicado de novo. As variáveis comuns (`CADASTRO_ABERTO`, `ASAAS_AMBIENTE`, `TURNSTILE_SITE_KEY`) ficam no `wrangler.jsonc`.

## 3. Antirrobô (Turnstile)
Cloudflare → **Turnstile → Add widget** → domínio `crioudesign.com.br` → modo *Managed*. A chave pública vai em `TURNSTILE_SITE_KEY` (wrangler.jsonc) e a secreta no segredo `TURNSTILE_SECRET`.

## 4. Pagamento (Asaas)
1. Crie a conta no Asaas (pode ser no CPF; depois dá para migrar para o CNPJ do MEI).
2. Teste primeiro no sandbox (`ASAAS_AMBIENTE: "sandbox"`, chave do sandbox).
3. Asaas → **Integrações → Webhooks → Criar**: URL `https://crioudesign.com.br/api/asaas`, token = `ASAAS_WEBHOOK_TOKEN`, eventos `PAYMENT_RECEIVED`, `PAYMENT_CONFIRMED`, `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `SUBSCRIPTION_DELETED`.
4. Para valer de verdade: chave de produção em `ASAAS_API_KEY`, `ASAAS_AMBIENTE: "producao"` e o webhook recriado na conta de produção.

O plano Essencial só é ligado quando o aviso do Asaas chega ao servidor. O Criou não guarda CPF nem cartão.

## 5. Abrir o cadastro
Troque `"CADASTRO_ABERTO": "0"` por `"1"` no `wrangler.jsonc` e publique. A partir daí, baixar pede conta, e a cota e os layouts premium passam a ser conferidos no servidor.

## Testar no computador
```bash
printf 'MODO_DEV="1"\nCADASTRO_ABERTO="1"\n' > .dev.vars   # o código aparece na tela, sem mandar e-mail
npx wrangler d1 execute criou --local --file worker/schema.sql
npx wrangler dev
```

## API
| Rota | O que faz |
|---|---|
| `GET /api/eu` | estado do cadastro e da conta |
| `POST /api/codigo` | manda o código de 6 números (limites por IP e por e-mail) |
| `POST /api/entrar` | confere o código, cria a conta se for nova e abre a sessão (cookie HttpOnly) |
| `POST /api/sair` | encerra a sessão |
| `POST /api/peca` | registra a peça; confere cota diária e layout premium |
| `GET /api/conta/dados` · `DELETE /api/conta` | baixar meus dados · excluir conta (LGPD) |
| `POST /api/assinar` · `POST /api/cancelar` | assinatura do Essencial no Asaas |
| `POST /api/asaas` | aviso (webhook) do Asaas, conferido pelo token |
