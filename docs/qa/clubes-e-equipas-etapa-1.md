# Clube e Equipa · onboarding da etapa 1

23 de dezembro de 2026 · [Plano](../superpowers/plans/2026-12-20-clubes-e-equipas.md) · [Critérios de aceitação](../superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md) · [Referência da etapa 0](clubes-e-equipas.md)

Partimos do commit [99100663](https://github.com/paulospiguel/jogabola/commit/99100663944562e6399a4221a7de69a57dcfb67e), no [PR #64](https://github.com/paulospiguel/jogabola/pull/64), sobre a expansão da Arena. A verificação da etapa 1 inclui o trabalho local pré-existente de perfil, staff e V5. A validação de campo da Arena continua pendente.

## Continuidade das escolhas

- A conta mantém as funções `captain` e `athlete`. A pergunta sobre equipa ou clube continua opcional no terceiro passo. É possível voltar, alterar a escolha, entrar sem guardar ou adiar a decisão.
- Ao guardar uma escolha de gestão, o endereço `/arena?start=management` indica o ponto de entrada. O servidor consulta a resposta da própria conta em `survey_v1` e valida a função, a conclusão e a disponibilidade do calendário de clube. A URL não transporta a resposta nem identifica uma equipa ou um clube.
- Quem organiza uma equipa chega à primeira convocatória pelo percurso existente. Quando há várias equipas, a escolha de uma equipa própria atualiza a sessão antes de abrir a Arena. Os limites vêm do plano em vigor.
- Quem gere um clube pode abrir um clube autorizado, escolher uma equipa própria ativa e livre ou criar uma. Os atalhos do cabeçalho, do seletor lateral e do aviso de equipa em falta partilham a criação. Depois de criar, o dono escolhe se também entra no plantel. Só depois confirma o clube. A desistência preserva a equipa independente.
- A confirmação identifica a equipa e o destino. O servidor exige propriedade para criar o clube e exige também administração do destino para associar a um existente. As transações do calendário mantêm os controlos de concorrência. A criação do clube inclui a época inicial. Os arquivos próprios têm ligações de consulta separadas.
- O identificador de conta esperado permite rejeitar uma sessão trocada nos passos de criação, seleção, adesão e associação. O servidor obtém sempre o autor da sessão. O encaminhamento não concede permissões.

## Evidência visual

Capturas de Chromium com dados fictícios e movimento reduzido. As imagens comparam larguras ou momentos do percurso. As sessões são independentes. As provas com texto ampliado usaram 32 px na raiz do documento.

| Situação | Primeira vista | Segunda vista |
| --- | --- | --- |
| Escolher a função | [Funções · 390 px](clubes-e-equipas/etapa-1/papel-m.jpg) | [Computador · 1440 px](clubes-e-equipas/etapa-1/papel-d.jpg) |
| Contexto de gestão | [Opção de clube · 390 px](clubes-e-equipas/etapa-1/contexto-m.jpg) | [Tablet · 820 px](clubes-e-equipas/etapa-1/contexto-t.jpg) |
| Primeira equipa | [Telemóvel · 390 px](clubes-e-equipas/etapa-1/primeira-m.jpg) | [Computador · 1440 px](clubes-e-equipas/etapa-1/primeira-d.jpg) |
| Criar sem clube | [Equipa pronta · 390 px](clubes-e-equipas/etapa-1/equipa-pronta-m.jpg) | [Convocatória criada · 390 px](clubes-e-equipas/etapa-1/sucesso-m.jpg) |
| Equipas próprias | [Seleção · 390 px](clubes-e-equipas/etapa-1/troca-m.jpg) | [Nova equipa ativa · 390 px](clubes-e-equipas/etapa-1/ativa-m.jpg) |
| Escolher um destino | [Telemóvel · 390 px](clubes-e-equipas/etapa-1/escolher-m.jpg) | [Computador · 1440 px](clubes-e-equipas/etapa-1/escolher-d.jpg) |
| Criar clube e época | [Confirmação · 390 px](clubes-e-equipas/etapa-1/confirmar-sim-m.jpg) | [Clube criado · 390 px](clubes-e-equipas/etapa-1/criado-m.jpg) |
| Usar um clube existente | [Destino · 320 px](clubes-e-equipas/etapa-1/associar-s.jpg) | [Clube atualizado · 390 px](clubes-e-equipas/etapa-1/associada-m.jpg) |
| Adiar a associação | [Após o Plantel · 390 px](clubes-e-equipas/etapa-1/via-menu-m.jpg) | [Primeira convocatória · 390 px](clubes-e-equipas/etapa-1/adiar-m.jpg) |
| Consultar o arquivo | [Telemóvel · 390 px](clubes-e-equipas/etapa-1/arquivos-m.jpg) | [Computador · 1440 px](clubes-e-equipas/etapa-1/arquivos-d.jpg) |
| Mudança de conta | [Criar equipa · 390 px](clubes-e-equipas/etapa-1/cabecalho-conta-m.jpg) | [Confirmar clube · 390 px](clubes-e-equipas/etapa-1/conta-m.jpg) |
| Texto ampliado e teclado | [Título · 320 px](clubes-e-equipas/etapa-1/confirmar-zoom.jpg) | [Ações · 320 px](clubes-e-equipas/etapa-1/zoom-fim.jpg) |

## Verificação

| Critério | Ensaio e resultado |
| --- | --- |
| CE-02 | Criação da equipa, adesão voluntária, revisão e primeira convocatória sem convites. Nenhum clube criado. A seleção de Sub-19 também foi confirmada na sessão PostgreSQL. |
| CE-03 | Testadas as entradas pelo botão principal, cabeçalho e aviso de Plantel. A desistência manteve a equipa independente. A confirmação criou um clube, uma associação e uma época. Recarregar manteve uma única criação. O envio em curso bloqueou a segunda ação e a saída por Escape. A associação a um clube administrado manteve a contagem de clubes. |
| CE-08 | Atleta com e sem equipa, presença em evento e acesso sem sessão. Uma intenção incompatível com a função foi ignorada. O staff sem propriedade não pôde associar a equipa. |
| CE-12 | Testados regresso, recarregamento, salto, resposta indecisa, entrada sem guardar, pré-lançamento, convite, agenda, cobranças e ligação antiga de equipa pública. Uma conta diferente durante a criação de equipa, adesão ao plantel ou criação de clube recebeu a opção de atualizar sem gravar a ação. |

A bateria local usou PostgreSQL descartável, contas fictícias e Chromium com pedidos externos bloqueados. As 94 capturas abrangem 320, 390, 820 e 1440 px, temas claro e escuro e PT, EN, ES e FR. Nenhuma apresentou excesso horizontal do documento. A verificação de teclado percorreu fecho, campo do nome e ambas as ações. A disponibilidade do calendário desligado foi testada nas funções de escolha e destino. A configuração de produto permaneceu inalterada.

A cópia isolada passou `pnpm lint` com 11 avisos anteriores, `pnpm ts-check`, `pnpm test` com 1359 testes em 140 ficheiros e `pnpm build` com o aviso existente de dependência dinâmica na cadeia Keyv/Ably. O ensaio não enviou convites, não validou serviços externos nem ativou a expansão.

## Revisões independentes

Os dois revisores avaliaram o código e a evidência recolhida em cada ronda. As notas exprimem a avaliação dos agentes sobre a etapa 1.

| Ronda | UI | Negócio | Resultado |
| --- | --- | --- | --- |
| 1 | 9,4 | 8,9 | Corrigir ampliação, foco, mensagens e recuperação de erros. Unificar atalhos, tornar os arquivos acessíveis e aplicar a configuração do calendário à escolha. |
| 2 | 9,6 | 10 | A sessão trocada ainda permitia repetir uma submissão rejeitada na criação de equipa. Bloquear os campos e oferecer a atualização da página. |
| 3 | 9,8 | 10 | Ambos aprovaram a recuperação na criação, na adesão e na confirmação. |

A etapa 2 revê o contexto geral da Arena. Incluir na revisão o seletor habitual de equipa fora do onboarding. Esse caminho continua a validar o acesso no servidor e ainda não passa o identificador esperado da conta para a seleção.

## Integração no PR da etapa 1

A árvore isolada sobre o PR #64 passou 1318 testes em 139 ficheiros com PostgreSQL local. A contagem difere da bateria de desenvolvimento porque o PR exclui outras alterações pendentes de perfil e staff. Os testes novos em `management-start.integration.test.ts` verificam a disputa pela última vaga de equipa e o arquivo concorrente com a adesão ao plantel. A base descartável usa UTF-8 com distinção entre maiúsculas e minúsculas acentuadas na conversão de nomes.

| Ronda de integração | UI | Negócio | Decisão |
| --- | --- | --- | --- |
| 1 | 9,8 | 9,4 | Manter os blocos transacionais de criação e adesão presentes na versão validada localmente. |
| 2 | 9,5 | 10 | Incluir o erro específico de lotação do plantel e a tradução nos quatro idiomas. |
| 3 | 9,8 | 10 | Ambos os revisores aprovaram a árvore isolada. |
