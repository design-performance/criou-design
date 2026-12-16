# Criou · Design por perguntas

**Você pediu, criou.** Design por perguntas, não por arrastar. Quem não entende de design responde o que sabe (formato, público, assunto, mensagem, data, foto) e recebe a peça pronta, dentro da identidade visual da marca, com a explicação de cada decisão.

Não é um editor. Não tem tela de edição livre: só aparecem escolhas seguras, como combinações de cores que passam no teste de contraste.

![Criou](og-criou.png)

> **No ar desde 11/12/2026** em crioudesign.com.br. **Desde 15/12/2026 é tudo grátis** (cadastro só com e-mail e código, 10 peças por dia, todos os formatos e quase todos os layouts, marca d'água ou selo discreto "feito no Criou"). Alguns premium seguem fechados (`FECHADOS` em `app/js/marca.js` e `PREMIUM` no Worker). Não há assinatura: o que se vende é o **serviço** de construir e implantar um sistema desse dentro de empresas, com o design system delas (proposta e contrato próprios, fora do site). O código da assinatura Essencial (Asaas) continua no Worker, desligado.

## O que está no ar

- **Página de venda** (`/`): como funciona, exemplos reais gerados pelo motor (marcas fictícias), "Grátis para testar. Sob medida para a sua empresa." e dúvidas frequentes.
- **Demonstração sem cadastro** (`/criar/`): etapa 1 (nome, logotipo opcional, cor principal) e etapa 2 (formato, público, assunto, mensagem, data, ação, foto). Prévia com marca d'água em resolução de tela, campanha completa (post, story e banner), "Por que ficou assim" e os gatilhos comerciais da Parte 6.2. "Salvar e baixar" abre o aviso de cadastro (nenhum dado é coletado ainda).
- **Protótipo original** (`/prototipo/`): a primeira versão, com a aba Marca, troca de marcas e o pacote de marca em JSON.

## Como está organizado

```
index.html            Página de venda
criar/index.html      Demonstração sem cadastro
prototipo/            Protótipo original
testes/enxame/        Enxame de agentes que testam o site (personas.json + enxame.py)
testes/seguranca/     Conferência da CSP
_headers              Cabeçalhos de segurança no Worker
SECURITY.md           O que protege o Criou e o plano do backend
js/motor.js           Motor: decisões (com o porquê), desenho em canvas, prévia com marca d'água, eventos
wrangler.jsonc        Worker da Cloudflare que serve o site (.assetsignore lista o que não vai para o ar)
.nojekyll             Faz o GitHub Pages publicar os arquivos como estão
```

O motor (`js/motor.js`) é um só para qualquer marca: recebe o pacote de marca, o formato e as respostas, e devolve a peça e as decisões. Os eventos de conversão da Parte 6.3 já são registrados em `window.__eventos`; vão para a API quando o backend existir.

## Apresentações e documentos (`/app/documentos.html`)

Estúdio separado, no mesmo jeito do estúdio de peças (informações, criação, opções), com a marca salva:

- **Apresentação 16:9:** roteiro em texto (`# Seção`, `## Slide`, tópicos, `18% | crescimento`, `> citação`) vira capa, divisórias, cartões, indicadores, passo a passo, citação e encerramento. PowerPoint com textos editáveis, PDF e HTML.
- **Documento:** política, manual ou guia em A4, A5 ou A3, com capa, ficha de cabeçalho em todas as páginas e seções numeradas. Word nativo (abre igual no Word Online), PDF, PowerPoint e HTML.
- **Cartilha:** o mesmo texto em layout ilustrado: aberturas de seção com ícone, frases em destaque, listas em cartões, avisos ("Importante:", "Dica:") e espaços sugeridos para imagem.
- **Importar Word ou PowerPoint:** o texto entra como está; imagens do Word viram `[[imagem N]]`.

Os modelos vêm do gerador de peças que Joander Santos desenhou para uso corporativo, sem nenhuma marca de terceiros: a marca do Criou (cores com papel fixo, fontes, logotipo) entra pelo adaptador `app/js/docs/marca-doc.js`. Arquivos em `app/js/docs/`. As páginas são montadas e paginadas dentro de um iframe; os dois scripts embutidos estão liberados por hash na CSP (`_headers` e a meta de `documentos.html`).

Formatos novos no estúdio de peças: telão/TV 16:9, papel de parede do computador, banner de aplicativo e flyer A5.

## Conta, acesso e segurança (`worker/index.js`)

- **Entrar sem senha:** a pessoa digita o e-mail e recebe um **código de 6 números** (Cloudflare Email Sending, remetente `acesso@crioudesign.com.br`). O código vale 10 minutos, é guardado só como hash (SHA-256 com o segredo `SEGREDO`), conta as tentativas erradas e some depois de usado. Funciona em qualquer aparelho: dá para abrir o e-mail no celular e digitar o código no computador.
- **Minhas peças em qualquer aparelho:** com a conta, a receita de cada peça (recado, formato, layout, cores) vai junto ao registrar (`POST /api/peca`, coluna `receita`) e a marca com o logo fica em `marcas` (`GET/POST /api/marca`, até 1,5 MB). Ao entrar em outro aparelho, `GET /api/pecas` e `GET /api/marca` trazem tudo e o app mescla com o que já está no aparelho. Fotos das peças ficam só no aparelho. "Baixar meus dados" inclui receitas e marca; "Excluir conta" apaga tudo.
- **Sessão** em cookie HttpOnly, Secure e SameSite; o app nunca vê o token.
- **Proteções:** conferência de origem nas chamadas da API, limite de pedidos, bloqueio de e-mail temporário, Turnstile opcional (`TURNSTILE_SITE_KEY`) e cota diária do uso gratuito conferida no servidor (todos os layouts livres desde 15/12/2026).
- **Cabeçalhos** em `_headers` (CSP, HSTS, X-Frame-Options, Permissions-Policy); `node testes/seguranca/conferir.mjs` confere o hash da CSP.
- **Assinatura Essencial** pelo Asaas: código pronto e desligado (o Criou não cobra no site); passo a passo em `worker/LEIA-ME.md`.

## Compartilhamento e ícone

Todas as páginas têm ícone da aba (`favicon-32.png`, `apple-touch-icon.png`) e cartão de compartilhamento (Open Graph/Twitter) com `og-criou.png` (1200×630), no bloco entre `<!--seo-->` e `<!--/seo-->` logo depois do `<title>`. As fontes do cartão e do ícone ficam em `ferramentas/og/` (fora da publicação; renderize com Playwright usando Anton e Inter do `@fontsource`).

**Quando ligar o domínio:** troque `https://design-por-pergunta.joandersantos.workers.dev/` por `https://crioudesign.com.br/` nos blocos `<!--seo-->` (um comando: `grep -rl 'joandersantos.workers.dev' --include=index.html . | xargs sed -i 's#https://design-por-pergunta.joandersantos.workers.dev/#https://crioudesign.com.br/#g'`).

## Próximos passos (lançamento)

1. ~~Domínio `crioudesign.com.br` na Cloudflare~~ (feito) e Email Sending ativo.
2. ~~Segredo `SEGREDO` e `CADASTRO_ABERTO=1`~~ (feito); Turnstile pendente.
3. ~~Faixa de lançamento e cartão de compartilhamento no domínio~~ (feito).
- **E-mail do código:** sai pelo correio interno do Briefly (service binding `CORREIO` → entrypoint `Correio` do Worker do Briefly, Brevo), porque o Email Sending da Cloudflare no plano gratuito só entrega para endereços verificados. Remetente: "Criou" <acesso@briefly.app.br> até o domínio do Criou ser verificado no Brevo.
- **Publicação:** Workers Builds ligado ao repositório (ramo main) desde 11/12/2026.
4. ~~Assinatura Essencial~~ substituída pela implantação para empresas (15/12/2026).
5. Carrossel de Instagram e newsletter no estúdio (vindos do gerador corporativo).

## Testar no computador

```
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Testar com o enxame de agentes

Inspirado em simuladores de população como o MiroFish: vários agentes com perfis diferentes usam o site ao mesmo tempo e o relatório soma o que cada um encontrou.

| Persona | O que testa |
|---|---|
| Dona Lúcia (iniciante) | Celular, primeira vez: chega na prévia, registra e entende o download? |
| Rafa (apressado) | Troca layout e cor sem parar, mede a velocidade, baixa em menos de 1 minuto |
| Bia (designer) | Todos os formatos × layouts com título curto e longo, texto girado: algo sai da peça ou corta? |
| Zé Malandro (hacker) | Injeção de código nos campos, na URL e nos dados do aparelho, SVG com script, arquivo falso ou gigante, burla do plano |
| Caio (teclado) | Só Tab e Enter: foco visível e caminho até registrar |
| Seu Antônio (3G) | Rede lenta e celular fraco: quanto demora a primeira tela e a prévia |
| Gremlin (caótico) | Cliques e textos aleatórios, gira o celular, volta a página |

```bash
pip install playwright && python3 -m playwright install chromium
python3 testes/enxame/enxame.py --agentes 21 --semente 7
# relatório em testes/enxame/saida/relatorio.html
```

## Publicar

A publicação é automática pelo **Workers Builds** da Cloudflare, ligado a este repositório: todo push na `main` publica o Worker `design-por-pergunta` (configurado em `wrangler.jsonc`, servindo a raiz do repositório). O mesmo conteúdo também sai no GitHub Pages: design-performance.github.io/criou-design/. O Worker manteve o nome `design-por-pergunta` para não quebrar a publicação já ligada.

Para ligar (uma vez só): Cloudflare → **Workers & Pages → Create → Import a repository** → escolher `design-performance/criou-design` → **Save and Deploy**. Não precisa de token.

O site fica em `https://design-por-pergunta.<seu-subdominio>.workers.dev`. Domínio próprio: **Workers → design-por-pergunta → Settings → Domains & Routes**.

## Roadmap

1. Motor genérico: pacote de marca + modelos que leem os traços da marca.
2. E-mail marketing (HTML pronto para disparo).
3. Cadastro de marca guiado.
4. Contas, empresas e aprovação (Worker + D1 + R2).
5. Testes com 5–6 pessoas que não são designers, comparando com o Canva.
6. Publicação: landing, plano grátis com limite e case em joandersantos.com.br.


## Estúdio (`/app/`)

A plataforma: o cliente cadastra a marca (cores, fontes, logotipo, forma, rodapé, texto legal e regras de linguagem), entra com nome, cor e logo e cria numa tela só: formato, recado, foto, layout (básico, elaborado ou premium), combinação de fontes e cor e recebe a peça pronta, com o porquê de cada decisão.

- `app/js/marca.js` · marca do cliente, paleta derivada com contraste conferido, fontes e formas
- `app/js/formatos.js` · formatos: Instagram, YouTube, LinkedIn e campanha completa; banner, e-mail, cartaz e outdoor em "mais formatos"
- `app/js/motor.js` · validação, revisão de linguagem e árvore de decisão
- `app/js/modelos.js` · seis layouts (Limpo, Só texto, Bloco de cor, Foto de fundo, Editorial, Gradiente), adaptados a cada proporção, e o e-mail em tabelas
- `app/js/recorte.js`, `formatacao.js`, `exportar.js` · enquadramento da foto, negrito/itálico/realce e exportação (PNG, JPG, PDF, PowerPoint editável, HTML)

Enquanto o cadastro não abre, tudo fica no aparelho e o download sai em PNG com marca d'água (`LIBERADO = false` em `app/js/app.js`).
