# Clube e Equipa · Etapa 4 das páginas públicas

23 de dezembro de 2026 · Verificação local em `develop` a partir de `73c535e1`. Abrange CE-08, CE-10 e CE-11 do [plano](../superpowers/plans/2026-12-20-clubes-e-equipas.md). A validação transversal dos perfis da Arena fica para a etapa 5.

## Experimentar o Secretário IA

Em `/ai-secretary`, «Ver a IA em ação» abre a convocatória fictícia de quinta-feira. Ver a entrada em [telemóvel](clubes-e-equipas/etapa-4/secretario-m.jpg), [primeira visita com cookies](clubes-e-equipas/etapa-4/cookies.jpg) e [computador](clubes-e-equipas/etapa-4/secretario-d.jpg).

| Passo | Estado observado no campo | Revisão humana |
| --- | --- | --- |
| [Pedido](clubes-e-equipas/etapa-4/campo-t.jpg) | 10 convocados para um jogo de cinco contra cinco | O responsável pode rever a hora, o local e o texto do pedido. |
| [Respostas](clubes-e-equipas/etapa-4/respostas.jpg) | Oito confirmados. O Tiago tem dúvidas e o André ainda não respondeu. | O rascunho pede ao Tiago que esclareça se vem e quando chega. |
| [Seguimento](clubes-e-equipas/etapa-4/seguimento.jpg) | Depois da confirmação do Tiago, nove confirmados e um por confirmar. | O lembrete dirige-se apenas ao André. Repetir repõe a convocatória e limpa as edições. |

O exemplo corre no navegador com dados fictícios. Não invoca um modelo, não envia mensagens e não grava rascunhos no servidor. A página identifica o piloto, descreve a autorização por equipa, a revisão humana, o registo das ações, os limites e a revogação. A lista de espera é geral.

## Percursos e contratos

- `/ai`, `/ai/`, `/ia` e `/ia/` responderam com 308 direto para `/ai-secretary`. O pedido com `?ref=demo%2Btest%2F123%3D&source=partilha` conservou ambos os parâmetros. O navegador manteve `#control` e `#evolution` e converteu `#controlo` e `#evolucao`. O endereço canónico e o Open Graph apontam para `https://jogabola.app/ai-secretary`.
- Em [Planos](clubes-e-equipas/etapa-4/limites.jpg), cada equipa ativa do dono conta uma vez, com ou sem clube. A quota mensal de eventos é partilhada e o limite de atletas aplica-se por equipa. Alternar entre mensal e anual preservou os limites de `src/constants/plans.ts` e a ligação de cada plano à lista. O plano Campeão abriu `/contact?plan=champion#champion` com o assunto certo. Não se enviou correio.
- A ligação do roadmap abriu o Secretário e a ação final abriu `/waitlist`. Mantiveram-se os campos de nome e email. Foram revistas no código as variantes com calendário de clubes desativado e os estados de disponibilidade, piloto e planeamento.
- A leitura em `src/features/team-page/data.ts` continua limitada à publicação voluntária e aos dados públicos validados. O arquivo da equipa ou do clube suspende a página. O teste de integração de publicação, isolamento de rascunhos, conflito de versões, arquivo e retirada passou.

## Revisões independentes

| Ronda | UI | Negócio | Resultado |
| --- | --- | --- | --- |
| 1 | 9,5/10 | 9,7/10 | Ajustados o espaço da ação principal com o aviso de cookies, o alinhamento dos limites, a transição da página inicial, a linguagem em francês e espanhol e as variantes sem calendário de clubes. |
| 2 | 9,8/10 | 10/10 | Ambos os revisores aprovaram. Ajustada também a margem da âncora em ecrãs baixos. A 320 × 640, a demonstração inicia aos 60 px, imediatamente abaixo do cabeçalho. |

As notas são avaliações dos revisores. A medição com organizadores reais pertence à etapa 6.

## Verificação técnica

- Chromium local na compilação de produção, com `/pricing`, `/roadmap`, `/contact`, `/waitlist` e `/ai-secretary` em PT, EN, ES e FR, a 320, 390, 820 e 1440 px. Nas 80 combinações, as páginas responderam com 200, idioma e endereço canónico corretos, sem deslocamento horizontal do documento. As ligações e botões visíveis no conteúdo principal mediram pelo menos 44 px de altura.
- Com o aviso de cookies aberto, a ação inicial ficou visível nos quatro idiomas. Em PT, com o aviso fechado, a 390 × 844, a primeira ação da simulação e a nota sobre o envio cabem no ecrã depois de seguir a âncora. A 320 × 640 é preciso deslocar para chegar ao botão de simulação. Foram verificados teclado, edição, cancelamento com Escape, regresso do foco e preferência por movimento reduzido.
- TypeScript e Biome passaram. Mantêm-se os [13 avisos anteriores](clubes-e-equipas-etapa-3.md#verificação-técnica) do Biome fora dos ficheiros desta etapa. A compilação local com Next.js e Webpack gerou as 42 páginas estáticas e manteve o aviso de `keyv` na cadeia de Ably.
- Vitest passou em 142 ficheiros, com 1 377 testes, incluindo 76 de integração. A primeira tentativa em Docker sofreu tempos de espera. A instância descartável sem regras de idioma distinguiu indevidamente as maiúsculas de «Adversário». Repetiu-se a suite com PostgreSQL local, 15 migrações e `en_US.UTF-8`, sem alterar o teste ou a lógica de negócio. O ambiente temporário foi removido. Verificou-se a resposta 308 seguida de 200 na aplicação de desenvolvimento na porta 3000.
