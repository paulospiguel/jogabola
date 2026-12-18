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

### Fase 4 — validação e entrega das interfaces

Validar cada fluxo em tema claro e escuro, tamanhos relevantes e estados de carregamento/vazio/erro/sucesso. Conferir consistência das rotas em inglês, conteúdo traduzido e permissões. Guardar mockup aprovado e captura final lado a lado, apontando diferenças residuais e verificações ainda por fazer.

### Fase 5 — pagamentos e subscrições · última implementação

**Direção definida** — entidade portuguesa, lançamento em Portugal, depois restante Europa e Brasil. Subscrição por cartão com cobertura global das equipas do titular dentro dos limites contratados. Nas cobranças das equipas, oferecer todos os meios elegíveis por mercado e destinatário. O [ADR 0011](../../adr/0011-subscription-billing.md) propõe Stripe Billing para piloto e substitui a comparação preliminar abaixo.

**Após a entrega das interfaces** — validar faturação portuguesa, condições comerciais e renovação por cartão em ambiente de teste. Em separado, confirmar a elegibilidade dos destinatários e das operações dentro da aplicação antes de ativar pagamentos integrados.

## Próximas ações recomendadas

1. Fase 3 em curso. A criação usa B-v1 e o detalhe da convocatória usa C-v1. Convite expirado, organizador fora do plantel e ligação ao chat fechados no servidor (ver «Fecho dos três casos pendentes»). Falta a verificação no navegador.
2. Comparar duas propostas, aprovar o mockup final e implementar o ecrã escolhido.
3. Validar o percurso e repetir para as restantes interfaces. Concluir a fase 4 antes de iniciar os pagamentos.

## Retoma local · 18 de dezembro · 4919b0fe

Revisão parcial da fase 3 em Docker Compose, com a alteração local do seletor de jogador. As fases 1 e 2 mantêm as referências aprovadas. Foram revistas as três comparações do guia visual e abertas as duas galerias locais. A galeria usa dados de demonstração e não comprova a persistência de respostas.

| Percurso e estado inicial | Ação e resultado observado | Por validar |
| --- | --- | --- |
| `/arena/squads/player/[id]` · dono, sem histórico | Cartão → 3D → Cartão. O estado selecionado muda, surgem os controlos de personalização e rotação e volta a aparecer «Virar cartão». A data mostra «Dec» em português. | Carregamento e falha do modelo, teclado, ambos os temas e tamanhos. |
| `/arena/events` · dono, equipa sem eventos | Durante o carregamento surge a instrução para consultar o calendário. Depois aparecem «Criar» e «Criar evento», «Sem eventos» e «Sem mais eventos agendados» em simultâneo. «Criar evento» abre o passo 1 de 4 num toque. | Distinguir carregamento de ausência de eventos. Verificar a vista do atleta sem permissões de gestão. |
| `/arena/events` · criação | A capa opcional precede a escolha do tipo e o título. «Continuar» começa desativado. Nenhum convite enviado. | Confirmar o rascunho ao voltar, a recuperação de falhas e o resultado após envio numa equipa sintética. |
| `/event/[id]` e `/arena/events/[id]` · atleta e responsável | A equipa não tinha uma convocatória disponível. Os critérios A e B do piloto continuam em aberto. | Medir resposta em até dois toques, recarregar e verificar persistência, cancelar com confirmação, testar convite expirado e filtro «Sem resposta» sem ausências declaradas. |

### Criação de convocatória · atualização após a auditoria

[B-v1 aprovada](../../qa/sistema-visual/convocatoria-b-v1.jpg), 1530 × 2720 px. O bilhete editável substitui os quatro passos descritos na observação inicial. A capa vem de uma ilustração independente. A escolha de atletas é explícita. A revisão identifica os destinatários pelo nome antes de criar.

No navegador local em PT-PT e tema claro, verificámos o treino preenchido a 396 × 704, o cancelamento e a gravação da seleção, as opções avançadas, a revisão e o regresso com Enter. Verificámos também a largura a 360 e 1280 px. A capa, os tipos de letra e as alturas dos controlos diferem da imagem. Faltam a captura comparativa em resolução integral, o tema escuro, a troca de capa, falhas de rede e a submissão real numa equipa sintética.

### Detalhe da convocatória · atualização após a auditoria

[C-v1 aprovada](../../qa/sistema-visual/detalhe-c-v1.jpg), 2048 × 2048 px. O seletor alterna entre o campo de B e a lista de A. Cada vista móvel corresponde a 390 × 780 px CSS. A Arena usa duas colunas em computador. O convite mantém o percurso anterior nos eventos pagos. «Rever lembrete» permite copiar a mensagem sem os nomes dos destinatários e sem envio automático.

Em Docker local, com uma convocatória temporária entretanto removida, foram verificadas a confirmação e a ausência após recarregar, a manutenção e o cancelamento da vaga, a entrada e saída da lista de espera, os três pendentes separados das duas ausências e a revisão do lembrete. O cancelamento passou a verificar a equipa dentro da mesma transação para evitar bloquear a única ligação ao Postgres.

Revistos os temas claro e escuro, larguras de 360, 390 e 1280 px e a navegação com Enter e Escape. A navegação global, as ações de gestão, a capa e os avatares diferem do mockup. Falta a comparação por sobreposição em 2K. A subscrição do canal Ably falhou localmente.

### Fecho dos três casos pendentes · 18 de dezembro

- **Convite expirado:** `confirmUserAttendance`, `requestGuestOTP` e `verifyGuestOTP` rejeitavam apenas eventos cancelados, por isso era possível confirmar presença num evento já terminado. Passam a devolver `EVENT_ENDED` quando `endsAt` (ou `startsAt`, sem `endsAt`) já passou (`src/lib/event-time.ts`, com testes). A mensagem `errors.eventEnded` existe em pt/en/es/fr e aparece nas vistas do atleta e da Arena. Recusar a presença («Não posso») continua permitido.
- **Organizador fora do plantel:** `canParticipateInChat` aceita o dono e o staff com `events.manage` sem exigir presença confirmada (teste existente), e a página da Arena autoriza pela visibilidade da equipa, não pelo plantel. Na página pública `/event/[id]` o chat continua limitado a presenças confirmadas; o organizador usa a Arena.
- **Por validar no navegador:** estado de erro ao tentar confirmar um evento terminado, nos dois temas e em 360/390/1280 px; organizador sem presença a abrir o chat na Arena.

## Subscrições · comparação preliminar da fase 5

Hipótese de trabalho para comparar preços públicos em Portugal, em euros, com cartões normais do EEE. Estas subscrições dão acesso aos planos JogaBola e são independentes da divisão de custos de uma convocatória.

| Opção | Preço de referência | Responsabilidade e questões a validar |
| --- | --- | --- |
| [Stripe Payments](https://stripe.com/pt/pricing) e [Billing](https://stripe.com/pt/billing/pricing) por utilização | 1,5% + 0,25 € pelo cartão e 0,7% pelo Billing. Numa mensalidade de 10 €, cerca de 0,47 € antes de extras. | No modelo direto, o JogaBola vende ao cliente. Orçamentar separadamente faturação, impostos e gestão de disputas. |
| [Paddle](https://www.paddle.com/pricing) | 5% + 50¢ por transação. Confirmar a parcela fixa na moeda contratada e as condições para planos de baixo valor. | A Paddle atua como vendedor perante o cliente e inclui gestão dos impostos sobre vendas. Validar elegibilidade, documentação para clubes e condições de repasse. |

Para os cálculos com preços do produto, condições comerciais pendentes e cenários de teste, consultar o [ADR 0011](../../adr/0011-subscription-billing.md).

## Registo de proveniência

Este resumo consolida as decisões preservadas nesta branch, nos documentos de QA e na skill. Decisões que existam apenas no histórico da conversa e não estejam refletidas nestes artefactos não devem ser inferidas; confirmar com o utilizador quando forem necessárias.
