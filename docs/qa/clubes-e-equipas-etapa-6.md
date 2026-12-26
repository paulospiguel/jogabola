# Clube e Equipa · preparação da etapa 6

23 de dezembro de 2026 · [Plano](../superpowers/plans/2026-12-20-clubes-e-equipas.md) · [Especificação, secção 6](../superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md#6-medição-e-decisões-fora-do-âmbito) · [Etapa 5 em develop](https://github.com/paulospiguel/jogabola/commit/2e748ce4e0fa8f8609ce1c549acd16b2efb0d13d)

**A etapa 6 permanece aberta.** O responsável confirmou que ainda não houve lançamento nem existem dados agregados ou sessões com organizadores. A preparação é local. O push de `develop` não aciona o trabalho de produção em [CI](../../.github/workflows/ci.yml). Não foram ativadas integrações nem alterada a recolha da aplicação.

| Evidência de campo | Referência | Comparação |
| --- | --- | --- |
| Versão, autorização, período e cobertura | Por registar | Por registar |
| Funil consentido de Equipa e de Clube | Sem dados | Sem dados |
| Compreensão e início autónomo por perfil | Sem sessões | Sem sessões |
| Dificuldades, desistências e ajustes | Por observar | Por observar |

Não é possível inferir conversão do tráfego de QA. Se não existir uma referência comparável, estabelecer a primeira janela prospetiva com o mesmo contrato antes de comparar uma versão posterior. Não atribuir ao histórico a intenção que a pessoa expressou depois.

## Teste de compreensão

[Abrir a ficha local do moderador](clubes-e-equipas/etapa-6/ensaio.html) · [Telemóvel](clubes-e-equipas/etapa-6/ficha-m.jpg) · [Tablet](clubes-e-equipas/etapa-6/ficha-t.jpg) · [Computador](clubes-e-equipas/etapa-6/ficha-d.jpg)

A ficha é um documento de QA em português. Abre o HTML no navegador a partir da cópia local. Usa apenas os recursos do repositório, sem pedidos a serviços, cookies ou armazenamento persistente. O modo inicial é «Ensaio fictício». O CSV desse modo fica identificado como ensaio e deve ser excluído das decisões de produto.

1. Após autorização, selecionar voluntários que organizem jogos recreativos e responsáveis pela gestão de clubes. Usar grupos comparáveis em experiência, frequência e dispositivo. Para evitar aprendizagem, cada pessoa participa uma vez, numa versão. Registar separadamente a versão exata, a data, o dispositivo e as condições de acesso.
2. Usar uma ficha por versão e tipo de dispositivo. Selecionar «Campo autorizado» só após validar o lançamento e o âmbito. Explicar a finalidade, a participação voluntária e a possibilidade de interromper. Confirmar a aceitação de cada pessoa. Recusa ou retirada implica excluir a observação. O consentimento para este teste é independente das estatísticas opcionais da aplicação.
3. Mostrar ao participante apenas a página inicial, sem sessão iniciada, em condições idênticas. Ler o cenário do perfil sem sugerir termos, botões ou o percurso. Disponibilizar conta e dados de ensaio. Interromper antes de convites ou pagamentos reais.
4. Deixar a pessoa agir primeiro. Perguntar depois «Para que serve cada opção? O que aconteceria se quisesses organizar só um jogo?» Se for preciso ajudar, usar uma pergunta neutra, como «O que esperavas encontrar aqui?» e registar a ajuda. Evitar ensinar a resposta.
5. Registar a primeira tentativa mesmo que a pessoa pare. Distinguir ajuda, insucesso, interrupção e algo que não se conseguiu observar. Se a pessoa retira a autorização, eliminar a linha e substituir eventuais resumos já exportados. Não conservar nomes, contactos, citações identificáveis, capturas de contas reais ou gravações.
6. Rever os registos, descarregar o CSV e confirmar que abriu antes de fechar ou limpar. Guardar os dados de campo fora do repositório. O ficheiro inclui só totais por perfil, versão, modo e dispositivo. Os números temporários não saem da página. Um ficheiro substitui o anterior da mesma sessão. Não somar exportações sucessivas da mesma amostra.

| Perfil | Cenário lido à pessoa | Sinal de início adequado |
| --- | --- | --- |
| Organizador recreativo | Juntas amigos para jogar à quinta-feira. Mostra-me como começarias a organizar o próximo jogo. | Começa uma equipa independente e encontra a criação da convocatória sem criar um clube. |
| Responsável de clube | És responsável por dois escalões e precisas de organizar a época e os adversários. Mostra-me por onde começarias. | Escolhe gerir o clube e identifica a primeira equipa a associar, com confirmação explícita. |

**Compreensão** exige explicar que é possível marcar um jogo só com a equipa e que o clube organiza equipas, épocas e competições. Para contar **autonomia**, tanto a explicação como a ação têm de ocorrer sem ajuda e sem interrupção. Dividir pelo total de observações aceites do mesmo perfil. Apresentar também os totais por pergunta. Ajuda, interrupção e falta de observação podem coincidir na mesma tentativa. Conservar números absolutos em grupos pequenos.

Registar, por perfil e versão, a dificuldade observada, frequência, o efeito na tarefa, o ajuste proposto, o responsável e a decisão após repetir o teste. Se alguém julgar obrigatório abrir um clube para jogar com amigos, rever primeiro a linguagem e a sequência apresentadas a esse perfil.

## Medição do produto

A [definição de produto](../../.agents/context/PRODUCT.md) de equipas ativas semanais mantém-se autónoma. Este ensaio compara novos organizadores consentidos. A pergunta é se chegam à primeira convocatória com confirmação de outra pessoa, protegendo em especial o percurso de Equipa independente.

- Usar períodos UTC com a mesma duração em semanas completas, início incluído e fim excluído. A hipótese de trabalho é acompanhar cada entrada durante 168 horas desde a decisão inicial, com o limite final excluído. Aguardar pelo menos sete dias completos entre o fim da entrada de referência e o início da comparação e após a última entrada de cada grupo. Validar esta escolha com produto antes de recolher.
- Preparar um par de períodos por dimensão inicial de ecrã, seguindo [os limites da Arena](../../src/lib/arena-task.ts). `small` corresponde a menos de 768 px, `medium` a 768–1023 px e `large` a partir de 1024 px. Manter ambiente, acesso, regras de consentimento, tratamento de repetições, elegibilidade e cobertura equivalentes. Comparar apenas versões distintas e grupos sem sobreposição. Excluir testes, equipa interna e tráfego artificial.
- Usar o [logger existente](../../src/lib/analytics-server.ts) e a [política de consentimento](../adr/0011-observability.md). Verificar elegibilidade e consentimento válido na origem para cada ação. Excluir dados sem prova, recusados, expirados ou revogados. Não transmitir ao fornecedor novos identificadores, URLs, horários de jogos, dados do plantel, contactos, pagamentos ou texto livre. Nunca associar o histórico anónimo a contas.

| Contagem por intenção | Definição para o comparador | Cobertura atual e decisão |
| --- | --- | --- |
| `clicks` | Cliques distintos nos dois percursos da homepage por intenção. | [ImpactSection](../../src/app/%28public%29/%28website%29/_components/impact-section.tsx) envia `landing_cta_clicked` com `location=impact` e `intent=team/club`. Excluir a lista de espera, o piloto de IA e repetições da entrega. Cliques não identificam pessoas. Mantê-los separados dos denominadores após login. |
| `organisers` | Uma entrada por nova conta organizadora com intenção guardada de Equipa ou Clube. | [Onboarding](../../src/actions/onboarding.actions.ts) permite alterar a função, saltar o questionário e ficar indeciso. Esses dois últimos casos e a função de atleta ficam fora das intenções. Um clique ou `onboarding_role_selected` não prova conclusão. Falta a decisão persistida no catálogo Statsig. |
| `firstTeams` | Organizadores que criaram a primeira equipa no período de acompanhamento. | [createTeam](../../src/actions/teams.actions.ts) envia `team_created`. Verificar primeira criação, incluindo caminhos automáticos quando cobertos. Não inferir autoria pela propriedade atual após uma transferência. |
| `newClubs`, `existingClubs` | Primeira associação daquela equipa a clube novo ou existente. Uma só categoria por pessoa. | [Ações de clube](../../src/actions/clubs.actions.ts) distinguem criar e associar após sucesso. Falta esta distinção na telemetria. É um ramo opcional mesmo para quem inicialmente escolheu Clube. |
| `firstCallups` | Organizadores que criaram a primeira convocatória da sua primeira equipa. | [createEvent](../../src/actions/match-sessions.actions.ts) evita repetir `event_created` na repetição do pedido. Contar a primeira publicação da série uma vez. Excluir rascunhos, sucessos de outro autor e operações falhadas. Verificar a autoria na origem. |
| `firstOther` | Organizadores cuja primeira convocatória recebeu uma primeira resposta confirmada de outro atleta dentro da janela. | [attendance_confirmed](../../src/actions/attendance.actions.ts) e [guest_rsvp_completed](../../src/actions/guest-rsvp.actions.ts) também ocorrem em reservas. Exigir resposta efetiva do atleta, estado `confirmed`, autoria comprovada da convocatória e pessoas distintas. Excluir ações por terceiros, lista de espera, autoinscrição do organizador e repetições. A mera linha atual de presença não prova a resposta nem a hora original. |

**Limite da fonte.** Os eventos atuais do Statsig são insuficientes para reconstruir todo o funil. Os nomes `onboarding_completed`, `club_created` e `team_attached` no ensaio representam factos locais verificados. Não são novos envios. Validar o catálogo, a minimização dos metadados existentes e a cobertura por dispositivo antes de ativar recolha. Onde não houver cobertura completa, indicar `null` na etapa e nas dependentes. Zero exige observação completa. Uma consulta operacional adicional requer autorização própria e deve produzir apenas os agregados necessários.

### Comparação reproduzível

A partir da raiz, com as dependências do projeto instaladas, executar o exemplo **inteiramente fictício**.

```sh
node --import tsx scripts/club-team-report.ts < docs/qa/clubes-e-equipas/etapa-6/exemplo-sintetico.json
```

O [comparador](../../src/lib/club-team-measurement.ts) lê pela entrada padrão uma cópia do [modelo](clubes-e-equipas/etapa-6/exemplo-sintetico.json) preenchida só com agregados. O formato tem versão 1. Para a medição autorizada, substituir todos os valores e indicar `production` apenas se ambos os períodos forem de produção. Usar `release` para o commit de cada versão, `start` e `endExclusive` para a entrada, `observedThrough` para o corte, todos os dias às 00h00 UTC. Os campos `consentVerified` e `sameDefinitions` exigem verificação documental na origem. Escrever `true` não substitui essa verificação.

A saída contém contagens e proporções entre 0 e 1. As variações são expressas em pontos percentuais, comparação menos referência. A taxa fica sem valor quando falta evidência ou o denominador é zero.

| Indicador | Cálculo por intenção |
| --- | --- |
| Ativação | `firstOther / organisers` |
| Chegada à primeira convocatória | `firstCallups / organisers` |
| Criação de equipa | `firstTeams / organisers` |
| Resposta de outra pessoa | `firstOther / firstCallups` |
| Associação opcional | `(newClubs + existingClubs) / firstTeams` |

No exemplo sintético, a primeira convocatória de Equipa fica em 4/8 e 5/10. A ativação passa de 3/8 para 3/10, uma diferença simulada de −7,5 pontos percentuais. Em Clube, a referência sem cobertura da confirmação devolve `null`. Estes valores servem para conferir a aritmética. Não são dados do JogaBola em utilização real.

**Decisão de campo.** Comparar primeiro a chegada à convocatória e a ativação do perfil recreativo. Se alguma cair, investigar por dispositivo e dificuldade observada antes de expandir. Não compensar uma queda nesse percurso com mais associações ao clube. Mostrar amostras e diferenças de cobertura por versão. Sem grupos equivalentes ou sem prova do resultado, adiar a decisão. Uma comparação descritiva não permite atribuir causalidade.

## Ensaio técnico

- A [derivação local](../../src/lib/club-team-cohort.ts) usa apenas sequências controladas de factos consentidos, com referências temporárias por ensaio. A ordem de origem desempata ações com a mesma hora. Rejeita ordem ambígua. Não há entrada de eventos brutos no comando nem ligação do comparador à base ou ao fornecedor.
- Nos [dois novos testes de integração](../../src/actions/__tests__/management-start.integration.test.ts), os perfis fictícios guardaram a intenção, criaram a equipa, confirmaram a associação quando aplicável e publicaram uma convocatória. Repetir o pedido gerou uma única emissão simulada. Confirmar a própria presença não ativou o organizador. Um segundo atleta confirmou na equipa independente e ficou em reserva no clube com lotação esgotada. Estes dois casos exercitam a regra em ambos os lados.
- A primeira execução completa encontrou a base vazia no teste da página de equipa. Aplicadas as 15 migrações existentes apenas ao PostgreSQL descartável. Na repetição, `pnpm test` passou nos 145 ficheiros, com 1 428 testes, incluindo 84 de integração. Os 34 testes de medição cobrem coerência, consentimento, ordem, tempo, autoria, reservas e dados ausentes. O comando recusou um campo adicional e uma janela por concluir, sem imprimir a entrada.
- `pnpm ts-check`, `pnpm lint` e a compilação local de produção passaram. Mantêm-se os [13 avisos anteriores](clubes-e-equipas-etapa-3.md#verificação-técnica) do Biome e o aviso de Webpack em `keyv` através de Ably. A compilação gerou 42 páginas estáticas.
- Em Chromium foram testados os temas claro e escuro a 320, 390, 480, 620, 820, 950 e 1440 px, o modo de impressão, o teclado e a preferência de movimento reduzido. Nas 14 combinações de largura e tema, a ficha não apresentou deslocamento horizontal. O menor contraste medido no texto visível sobre fundos uniformes foi 4,83 para 1. Testados o bloqueio sem aceitação, a mudança de número, a limpeza das respostas, o número repetido, a edição, a remoção e a exportação do CSV. Não houve entrevistas, testes em equipamentos físicos ou validação com leitores de ecrã reais.

## Revisões independentes

Dois revisores avaliaram a preparação local com dados fictícios. Um reviu a interface e o percurso do moderador. O outro reviu as regras de negócio, os cálculos e os testes de integração.

| Ronda | UI | Negócio | Resultado |
| --- | --- | --- | --- |
| 1 | 8,5/10 | 9,3/10 | Corrigir a transição entre participantes, a proteção dos registos, a distinção entre ajuda e insucesso e a ordem de factos simultâneos. |
| 2 | 9,8/10 | 10/10 | Preparação local aprovada. A ficha limpa respostas e consentimento entre pessoas. O CSV separa os resultados das duas perguntas em 27 colunas no total. O revisor de negócio confirmou o mesmo resultado nas 720 permutações dos seis factos simultâneos com ordem de origem definida. |

As notas avaliam os instrumentos de teste. A compreensão dos organizadores e o efeito sobre a primeira convocatória continuam por medir.
