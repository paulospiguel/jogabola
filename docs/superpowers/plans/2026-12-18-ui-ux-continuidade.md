# Continuidade UI/UX — decisões, mockups e próximos passos

Este documento permite retomar o trabalho de produto e UI/UX do JogaBola noutro computador. Regista decisões aprovadas e o estado observado no repositório; não substitui a revisão do código vivo antes de executar novas alterações.

## Estado para retoma

- Branch: `feat/english-routes-player-credential`
- Commit de base: `1a4fa8bea9b598ad6ce7f09eea3431f2df0868e6` (`feat: standardize routes and add player credential`)
- A branch contém a normalização das rotas públicas para inglês, a credencial do jogador e o trabalho visual descrito abaixo.
- Skill de aprovação visual: [create-tela-mockup](../../../.agents/skills/create-tela-mockup/SKILL.md).
- Decisões visuais de referência: [DESIGN.md](../../../.agents/context/DESIGN.md) e [guia de capturas](../../qa/sistema-visual/README.md).

Para continuar noutro computador, obter esta branch e instalar as dependências conforme o README do projeto:

```sh
git clone https://github.com/paulospiguel/jogabola.git
cd jogabola
git fetch origin
git switch feat/english-routes-player-credential
git pull
pnpm install
```

Executar os serviços locais indicados pelo README/AGENTS.md. A galeria visual está em `/design-system`; a demonstração do cartão está em `/design-system/player-card`. Para validar um fluxo autenticado, usar dados de teste locais e gerar um código OTP novo; não guardar códigos nem credenciais neste documento.

## Decisões e fases

### Fase 1 — fundação visual e consistência

**Direção aprovada:** identidade premium, autoral, simétrica e consistente, com uma linguagem visual própria do JogaBola. A agenda, a convocatória em formato de bilhete e os temas claro/escuro são as referências de UI existentes. A direção do bilhete usa uma aparência de ticket; a convocatória deve tornar o estado e a ação de aprovação fáceis de reconhecer.

**Artefactos:**

| Ecrã | Mockup aprovado | Implementação capturada |
| --- | --- | --- |
| Agenda | [agenda-aprovada.png](../../qa/sistema-visual/agenda-aprovada.png) | [agenda.png](../../qa/sistema-visual/agenda.png) |
| Bilhete/convocatória | [bilhete-aprovado.png](../../qa/sistema-visual/bilhete-aprovado.png) | [bilhete.png](../../qa/sistema-visual/bilhete.png) |
| Credencial do jogador | [cartao-aprovado.png](../../qa/sistema-visual/cartao-aprovado.png) | [cartao.png](../../qa/sistema-visual/cartao.png) |

As imagens aprovadas e as capturas têm 1536 × 1024 px. As capturas e diferenças conhecidas estão descritas em [docs/qa/sistema-visual](../../qa/sistema-visual/README.md). A galeria `/design-system` apresenta componentes nos temas claro e escuro.

### Fase 2 — credencial/cartão do jogador

**Decisão visual:** o utilizador preferiu a proposta B e aprovou a versão final. O conceito combina cartão de coleção e credencial de clube; apresenta frente e verso, exemplos compactos e uma aplicação no campo. A referência aprovada é `cartao-aprovado.png`.

**Implementado nesta branch:** cartão público, detalhe privado, cartão compacto, representação no campo e página de demonstração. O detalhe técnico está na própria branch, incluindo `src/components/arena/player-credential.tsx`, `src/components/arena/compact-player.tsx`, `src/components/arena/pitch-marker.tsx` e `src/app/design-system/player-card/page.tsx`.

**Limites já identificados:** alguns valores estatísticos indisponíveis aparecem como travessão; o emblema genérico é usado sem logótipo; avatares e recortes ainda diferem do mockup. As capturas/limites estão anotados no guia visual. Não apresentar valores fictícios como dados reais.

### Fase 3 — revisão de UI/UX e fluxo ponta a ponta

Continuar a auditoria em todas as jornadas, com prioridades orientadas ao produto. Para cada fluxo, registar rota inglesa, perfil/estado inicial, ação principal, resultado, erros e estados vazios/carregamento. Rever texto, hierarquia, alinhamento, tipografia, cores, tema, botões/campos, ícones, imagens/ilustrações, acessibilidade e comportamento em telemóvel/desktop.

Pontos já cobertos por planos e evidências: [plano Arena e temas](2026-12-14-arena-usabilidade-e-temas.md), [plano Homepage](2026-12-14-homepage.md), [auditoria UI/UX da Arena](../../qa/arena-ui-ux.md) e a [página de referência visual](../../qa/sistema-visual/README.md). Revalidar cada proposta contra a aplicação atual antes de a marcar como concluída.

Para um ecrã que necessite redesenho, executar a skill `create-tela-mockup` inteira: entrevista numa única ronda, duas propostas verdadeiramente divergentes, pausa para escolha, mockup final aprovado, implementação, captura do mesmo tamanho e comparação. Não saltar a aprovação explícita do mockup final.

### Fase 4 — pagamentos e subscrições

**Backlog:** estudar e escolher uma integração de pagamentos para as subscrições de clientes que contratam o JogaBola. Esta decisão continua em aberto. Levantar países/moedas, entidade legal, impostos/faturação, pagamentos recorrentes, cancelamentos/reembolsos, gestão de falhas, portal do cliente, webhooks, custos e requisitos de conformidade. Comparar fornecedores e documentar a decisão antes de implementar. Não assumir uma integração sem essa análise.

### Fase 5 — validação final e entregas

Validar cada fluxo em tema claro e escuro, tamanhos relevantes e estados de carregamento/vazio/erro/sucesso. Conferir consistência das rotas em inglês, conteúdo traduzido e permissões. Guardar mockup aprovado e captura final lado a lado, apontando diferenças residuais e verificações ainda por fazer.

## Próximas ações recomendadas

1. Retomar a partir desta branch e confirmar o estado local com `git status`.
2. Abrir `/design-system` e `/design-system/player-card`; rever mockups e capturas acima.
3. Rever o plano ativo da Arena e identificar ecrãs concretos com fricção, sem tratar planos antigos como especificações atuais.
4. Priorizar a próxima jornada com maior impacto, aprovar visualmente e implementar/validar pelo fluxo da skill.
5. Em paralelo, elaborar a comparação de integrações para subscrições e registar a decisão num ADR quando estiver fundamentada.

## Registo de proveniência

Este resumo consolida as decisões preservadas nesta branch, nos documentos de QA e na skill. Decisões que existam apenas no histórico da conversa e não estejam refletidas nestes artefactos não devem ser inferidas; confirmar com o utilizador quando forem necessárias.
