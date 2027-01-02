# JogaBola

O JogaBola é uma plataforma de gestão de equipas de futebol amador: convocatórias, plantel, estatísticas, chat por evento, rankings e histórico de época.

## Stack

- Next.js 16 e React 19
- TypeScript e pnpm
- Drizzle ORM e PostgreSQL
- better-auth com passkeys
- Ably para chat em tempo real
- next-intl com quatro línguas (português, inglês, espanhol e francês)
- Tailwind CSS 4
- Statsig para analytics no cliente e no servidor
- Resend para email transacional
- Cloudflare R2 para armazenamento de ficheiros
- Vercel para alojamento e tarefas cron

## Começar localmente

Executar na raiz do repositório com Docker Compose.

```bash
docker compose up --build -d
docker compose logs -f app
```

Abrir [JogaBola](http://localhost:3000) e entrar com um endereço de teste. O código de acesso chega à [caixa de correio local](http://localhost:8025). A aplicação, PostgreSQL e a captura de email podem arrancar sem credenciais de serviços externos. O primeiro build precisa de ligação à Internet para obter imagens e dependências.

Com Node 22 disponível no host, `node scripts/smoke-local.mjs` cria um atleta sintético, obtém o código no Mailpit e confirma a sessão autenticada. Usar `docker compose down` para parar e conservar o volume PostgreSQL.

O chat em tempo real usa Ably e o envio de comprovativos usa armazenamento compatível com S3 (R2 em produção). Estas integrações são opcionais para o arranque e para o teste de autenticação. A inferência real dos agentes também usa rede e requer configuração explícita do OpenRouter.

As bases vazias arrancam com as migrações atuais através de `db:local-setup`. Para uma base já povoada, ensaia primeiro a atualização numa cópia e aplica-a explicitamente com `pnpm db:migration`.

- [Ambiente local e execução no host](docs/development/local-setup.md)
- [GitHub Actions e revisão do Copilot](docs/development/github-ci.md)
- [Observabilidade — estratégia, operação e custos](docs/development/observability.md) (Statsig existente; Sentry e Better Stack previstos no [ADR 0011](docs/adr/0011-observability.md), ainda não ativados)
- [Plano da reestruturação e sequência de trabalho](docs/superpowers/plans/2026-11-25-ai-club-os.md)
- [Configuração do OpenRouter e execução do agente local](docs/agents/openrouter.md)
- [Subagentes de QA e critérios de revisão](docs/agents/qa-subagents.md)

## Scripts

| Comando | Finalidade |
| --- | --- |
| `pnpm build` | Cria a build de produção com Next.js. |
| `pnpm clean` | Remove `.next` e `node_modules` através de `git clean`. |
| `pnpm dev` | Inicia o servidor de desenvolvimento com Turbopack. |
| `pnpm lint` | Valida `src` com o Biome. |
| `pnpm test` | Executa os testes uma vez com Vitest. |
| `pnpm test:watch` | Executa os testes em modo interativo com Vitest. |
| `pnpm ts-check` | Verifica os tipos TypeScript sem emitir ficheiros. |
| `pnpm start` | Inicia a build de produção do Next.js. |
| `pnpm db:local-setup` | Aplica as migrações numa base local vazia ou verifica as colunas necessárias ao arranque. |
| `pnpm db:push` | Sincroniza diretamente o schema Drizzle numa base descartável de desenvolvimento. |
| `pnpm db:studio` | Abre o Drizzle Studio. |
| `pnpm db:migration` | Aplica as migrações Drizzle pendentes. |
| `pnpm db:generate` | Gera migrações Drizzle a partir do schema. |

## Documentação

| Ficheiro | Conteúdo |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Instruções canónicas do projeto para agentes e contribuidores. |
| [`PRODUCT.md`](.agents/context/PRODUCT.md) | Intenção do produto, utilizadores e princípios. |
| [`CONTEXT.md`](.agents/context/CONTEXT.md) | Glossário de domínio e convenções de código. |
| [`DESIGN.md`](.agents/context/DESIGN.md) | Sistema visual, tokens, componentes e microinterações. |
| [`docs/agents/harness-context.md`](docs/agents/harness-context.md) | Contexto partilhado para Codex, Claude Code e Antigravity. |
| [`docs/adr/`](docs/adr/) | Registos das decisões de arquitetura. |
| [`docs/superpowers/plans/README.md`](docs/superpowers/plans/README.md) | Índice canónico dos planos de implementação revistos e accionáveis. |
| [`docs/archive/`](docs/archive/) | Documentação histórica, planos classificados e registos preservados. |

## Environment variables

| Variável | Finalidade |
| --- | --- |
| `DATABASE_URL` | Ligação PostgreSQL usada pelo Drizzle e pela aplicação. |
| `BETTER_AUTH_SECRET` | Segredo usado para assinar dados de autenticação. |
| `GOOGLE_CLIENT_ID` | Identificador OAuth da aplicação Google. |
| `GOOGLE_CLIENT_SECRET` | Segredo OAuth da aplicação Google. |
| `APPLE_CLIENT_ID` | Identificador opcional do serviço Apple Sign In. |
| `APPLE_CLIENT_SECRET` | Segredo opcional do serviço Apple Sign In. |
| `APPLE_TEAM_ID` | Identificador opcional da equipa Apple Developer. |
| `APPLE_KEY_ID` | Identificador opcional da chave Apple Sign In. |
| `APPLE_PRIVATE_KEY` | Chave privada opcional do Apple Sign In. |
| `PASSKEY_RP_ID` | Hostname opcional que substitui o relying party ID derivado para passkeys. |
| `TRUSTED_ORIGINS` | Origens adicionais opcionais, separadas por vírgulas, aceites pela autenticação. |
| `NEXT_PUBLIC_URL` | URL pública base usada no cliente e em utilitários da aplicação. |
| `NEXT_PUBLIC_APP_URL` | URL canónica da aplicação usada pela autenticação e pelo cliente. |
| `NEXT_PUBLIC_MAIN_DOMAIN` | Domínio público principal opcional; usa `jogabola.app` quando omitido. |
| `RESEND_API_KEY` | Chave da API Resend para envio de emails transacionais. |
| `EMAIL_FROM` | Remetente apresentado nos emails enviados pela aplicação. |
| `NEXT_PUBLIC_IS_BETA` | Ativa a apresentação pública do estado beta. |
| `APP_LAUNCHED` | Controla se a aplicação já foi lançada. |
| `NOTION_API_KEY` | Chave da API Notion usada pela integração de lista de espera. |
| `NOTION_WAITLIST_DATA_SOURCE_ID` | Identificador da fonte de dados Notion da lista de espera. |
| `R2_ENDPOINT` | Endpoint S3 da conta Cloudflare R2. |
| `R2_ACCESS_KEY_ID` | Identificador da chave de acesso ao R2. |
| `R2_SECRET_ACCESS_KEY` | Segredo da chave de acesso ao R2. |
| `R2_BUCKET_NAME` | Bucket R2 de avatares, logótipos e imagens de eventos. |
| `R2_PRIVATE_PROOFS_BUCKET_NAME` | Bucket R2 privado dos comprovativos. Requer a [configuração de armazenamento e retenção](docs/development/payment-proofs.md). |
| `R2_PUBLIC_URL` | URL pública base dos recursos visuais no R2. |
| `JOGABOLA_CONTROLLER_NAME` | Nome do responsável publicado nas páginas legais. |
| `JOGABOLA_CONTROLLER_EMAIL` | Contacto público para exercer direitos de privacidade. |
| `JOGABOLA_CONTROLLER_TAX_NUMBER` e `JOGABOLA_CONTROLLER_ADDRESS` | NIF e morada quando aplicáveis. |
| `ABLY_API_KEY` | Chave do Ably para emitir tokens e suportar chat em tempo real. |
| `NEXT_PUBLIC_STATSIG_CLIENT_KEY` | Chave pública do SDK Statsig no cliente. |
| `STATSIG_SERVER_SECRET_KEY` | Chave secreta do Statsig para eventos do servidor. |
| `CRON_SECRET` | Segredo Bearer que autentica as tarefas cron da Vercel. |
