# Clube e Equipa · Etapa 2 da Arena

23 de dezembro de 2026 · Validação local em `codex/clube-equipa-contexto-2`, a partir de [889308b2](https://github.com/paulospiguel/jogabola/commit/889308b22b4798c3015e1727348331cbe69c223a) e da V5 já presente na cópia de trabalho. O [PR #65](https://github.com/paulospiguel/jogabola/pull/65) contém a etapa 1. A etapa 2 continua local.

## O que muda

- Em `/arena/club`, a equipa ativa abre o clube correspondente se a pessoa for membro. Um vínculo a outro clube deixa a escolha à pessoa. A entrada «Os teus clubes» permite voltar à lista mesmo com uma equipa associada.
- `/arena/club/[clubId]` reúne o próximo jogo autorizado, a época, as equipas visíveis e os atalhos de gestão. As abas `/teams`, `/calendar` e `/settings` mantêm o contexto. Os filtros do calendário persistem durante a navegação no mesmo clube. O seletor de equipa preserva o clube aberto.
- O perfil distingue a equipa independente da associada. O dono pode confirmar o destino da equipa livre. Os atalhos para o editor público exigem propriedade e atividade da equipa e do clube. A área de Staff e a abertura de convocatórias a partir de uma equipa validam o utilizador e a equipa antes de navegar.
- A criação no clube reutiliza o fluxo de equipa, com as quotas do dono e a escolha de entrar no plantel. A associação é uma segunda operação explícita. Em caso de desistência ou erro, é possível retomar em Equipas sem voltar a criar a equipa.
- Ao criar um clube com a primeira equipa, a transação inclui a época. Se houver mais equipas próprias disponíveis, a pessoa pode escolher as que quer associar. Cada pedido tem um resultado separado. Uma resposta perdida ou a indicação de equipa já associada desencadeia uma leitura autorizada. Só se confirma a associação quando a mesma equipa pertence ao destino pedido e a conta continua autorizada.

## Verificação

| Critério | Prova local |
| --- | --- |
| CE-04 e CE-12 | Seleção entre equipas independentes e associadas, preservação do clube escolhido, abertura explícita de Staff e convocatórias, retorno do jogo ao calendário e manutenção dos filtros entre abas. Os endereços antigos de definições e calendário de equipa continuam a funcionar. |
| CE-05 e CE-06 | PostgreSQL descartável com tentativas concorrentes. Em Chromium, simulação de uma alteração entre a seleção e a confirmação, tanto no mesmo clube como noutro. O resultado parcial preservou o ID da equipa, dono, contagem de equipas, plantel, staff, eventos e pagamentos. O nome do outro clube ficou privado. Cobertos zero, uma e várias equipas adicionais, duplo clique, desistência e retoma. |
| CE-07 e CE-08 | A consulta exige pertença ao clube e propriedade, staff ou plantel da equipa, incluindo equipas sem jogos. O servidor restringe as contagens e decisões de encerramento aos donos. O perfil oculta o nome do clube a quem só tem vínculo à equipa. Os testes de regressão incluem os contratos de acesso e a primeira convocatória. |
| CE-09 | Só leitura para o calendário arquivado. A equipa ativa mantém a operação recreativa. As consultas distinguem clube e equipa arquivados, incluindo a elegibilidade da página pública. Mantêm-se as guardas existentes de transferência, arquivo e propriedade. |
| CE-11 | 98 capturas de Chromium em 320, 390, 568, 820 e 1440 px, temas claro e escuro, PT, EN, ES e FR. Sem excesso de largura no documento nas medições. Texto a 200% em paisagem, ativação por Espaço, saída com Escape e retorno do foco à ação de origem. Simulação de falha de ligação e repetição das consultas. |

A bateria de desenvolvimento passou `pnpm lint` com 11 avisos prévios, `pnpm ts-check`, `pnpm test` com 1368 testes em 142 ficheiros e `pnpm build` com o aviso existente da cadeia Ably e Keyv. Os ensaios usaram cópias isoladas, PostgreSQL local e oito contas fictícias. As verificações do PR da etapa 1 correm sobre a respetiva árvore isolada e têm outra contagem de testes.

## Comparação visual

As imagens mostram sessões fictícias em diferentes passos. Os dados do ensaio variam entre contas. O navegador usou movimento reduzido.

| Percurso | Primeira vista | Segunda vista |
| --- | --- | --- |
| Resumo | [Telemóvel](clubes-e-equipas/etapa-2/geral-m.jpg) | [Computador](clubes-e-equipas/etapa-2/geral-d.jpg) |
| Equipas | [Vista por equipa](clubes-e-equipas/etapa-2/equipas-m.jpg) | [Tablet](clubes-e-equipas/etapa-2/equipas-t.jpg) |
| Seletor | [Antes de mudar](clubes-e-equipas/etapa-2/seletor-m.jpg) | [Clube preservado](clubes-e-equipas/etapa-2/dois-m.jpg) |
| Perfil e definições | [Equipa independente](clubes-e-equipas/etapa-2/cta-m.jpg) | [Clube autorizado](clubes-e-equipas/etapa-2/ligada-m.jpg) |
| Criar e associar | [Clube com equipa inicial](clubes-e-equipas/etapa-2/primeira-m.jpg) | [Escolha opcional](clubes-e-equipas/etapa-2/adicionais-m.jpg) |
| Adiar e retomar | [Equipa criada](clubes-e-equipas/etapa-2/criada-m.jpg) | [Associação concluída](clubes-e-equipas/etapa-2/retomada-m.jpg) |
| Concorrência | [Sucesso parcial](clubes-e-equipas/etapa-2/parcial-m.jpg) | [Mesmo destino](clubes-e-equipas/etapa-2/simultanea-s.jpg) |
| Permissões | [Staff sem clube](clubes-e-equipas/etapa-2/staffEquipa-m.jpg) | [Admin sem equipa](clubes-e-equipas/etapa-2/admin-m.jpg) |
| Calendário e arquivo | [Jogos do clube](clubes-e-equipas/etapa-2/agenda-d.jpg) | [Consulta do arquivo](clubes-e-equipas/etapa-2/arquivo-m.jpg) |
| Falha de leitura | [Ligação interrompida](clubes-e-equipas/etapa-2/erro-m.jpg) | [Após recuperar](clubes-e-equipas/etapa-2/repetir-m.jpg) |
| Operação da equipa | [Staff da equipa escolhida](clubes-e-equipas/etapa-2/staffLigado-m.jpg) | [Cobranças](clubes-e-equipas/etapa-2/cobrancas-d.jpg) |
| Acessibilidade | [Francês a 320 px](clubes-e-equipas/etapa-2/escolher-fr-s.jpg) | [Texto a 200%](clubes-e-equipas/etapa-2/ampliar-h.jpg) |

## Rondas independentes

| Ronda | UI | Negócio | Resultado |
| --- | --- | --- | --- |
| 1 | 8,9 | 8,8 | Restringir os dados de encerramento, proteger os atalhos do perfil, reconciliar associações, preservar o clube aberto e corrigir texto e deslocação dos painéis. |
| 2 | 9,5 | 10 | Corrigir a hidratação do estado do plano e os alvos de toque, permitir a deslocação do título em paisagem e distinguir as tentativas de recuperação das duas consultas. |
| 3 | 9,8 | 10 | Ambos aprovaram a correção. A lista recuperou após falha, os alvos de toque foram revistos, o painel manteve as duas ações acessíveis em paisagem e a repetição do ensaio de hidratação passou. |

As notas são avaliações dos dois agentes sobre o código e a evidência local. A validação de campo continua pendente. A etapa usa as permissões em vigor e cobre a parte conservadora da [fase 1 da jornada](../superpowers/plans/2026-12-20-jornada-futebol.md). O [ADR 0012](../adr/0012-journey-and-club-structure.md) continua proposto. Sem migrações, ativação de serviços ou publicação.
