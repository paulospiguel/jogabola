# Etapa D · Entrada na Arena

Revisão técnica de 23 de dezembro de 2026, sobre a base Git `808ffa3f` e as alterações locais da V5. O PR #60 abrange a etapa anterior. Esta etapa é local.

## O que muda em /onboarding

| Momento | Comportamento verificado |
| --- | --- |
| 1 · Papel | «Capitão ou treinador» cria convocatórias e gere o plantel. «Atleta» responde a convites e confirma presenças. A fotografia, o texto, o visto e o estado acessível identificam a seleção. A mesma pessoa pode jogar e organizar. |
| 2 · Objetivos | A contagem acompanha a pergunta. Ao selecionar a terceira opção, as restantes ficam indisponíveis com um traço e contorno descontínuo. Desmarcar uma volta a permitir a troca. |
| 3 · Contexto | O capitão pode indicar equipa, clube ou indecisão. O atleta pode indicar a situação da equipa e vê como responder a um convite. Os campos complementares são facultativos e estão recolhidos à partida. |
| Entrada | Só é obrigatório escolher o papel. A partir do primeiro ecrã, bastam três toques para escolher o papel, continuar e saltar. Com respostas, a alternativa ao envio diz «Entrar sem guardar respostas». Sem respostas, o último passo permite entrar diretamente. |
| Arena | O capitão sem equipa vê como começar a primeira convocatória sem clube. O atleta sem equipa encontra o perfil e as instruções do convite. Nenhum papel, objetivo ou preferência confere permissões ou cria estruturas. |

O servidor guarda o papel ao continuar. Recarregar depois disso retoma o passo 2. Enquanto o formulário está aberto, cada papel tem o seu rascunho em memória. Voltar, experimentar o outro papel e regressar recupera as escolhas. Recarregar ou fechar o separador elimina as respostas por enviar.

## Rondas independentes

| Ronda | UI | Negócio | Decisão |
| --- | ---: | ---: | --- |
| 1 | 9,1 | 8,2 | Distinguir as perguntas, os papéis e o limite de seleção. Proteger a conta inicial, reconciliar conclusões concorrentes e isolar falhas de telemetria. |
| 2 | 9,5 | 10 | Corrigir a quebra de palavras em francês com texto a 200% e confirmar a chegada à Arena após o carregamento. |
| 3 | 9,8 | 10 | Critérios técnicos atingidos nos dois percursos e na recuperação de erros. |
| 4 | 9,8 | 10 | Aprovação mantida depois de explicitar a obtenção da sessão em cada ação para o contrato QA-045. |

As notas são pareceres de dois agentes que reviram a implementação, as capturas, as árvores de acessibilidade e os testes. Não medem o comportamento de participantes reais.

## Como repetir

Usar contas fictícias sem entrada concluída, uma base PostgreSQL local descartável com as migrações atuais e o piloto de temas ativo. Confirmar os dois percursos com sessão autenticada e sem equipas.

1. Escolher capitão. Interromper a gravação, repetir e recarregar. Confirmar que o passo 2 é retomado. Selecionar três objetivos, tentar um quarto, desmarcar um e escolher outro.
2. Avançar, escolher Clube, abrir os campos facultativos e indicar a situação e a nacionalidade. Voltar duas vezes. Experimentar atleta e confirmar que os objetivos começam vazios. Regressar a capitão e conferir as escolhas do primeiro rascunho.
3. Interromper a conclusão. Verificar o foco no aviso, a preservação dos dados e a nova tentativa. Com atraso na resposta, carregar duas vezes em guardar. Foi observado um único pedido de conclusão. Conferir os dados e a ação de criar equipa na Arena.
4. Com outra conta, escolher atleta, interromper a opção de saltar e repetir. Verificar a ausência de questionário. Num percurso com respostas, mudar o tema e o idioma e confirmar que o passo e os valores se mantêm.
5. Depois de o servidor concluir, perder a resposta HTTP e escolher a ação oposta. Repetir nos dois sentidos. Confirmar que o aviso identifica se as respostas ficaram guardadas ou foram saltadas, sem alterar a primeira decisão.
6. Alterar o papel noutro separador antes de concluir. Confirmar o regresso ao primeiro passo, voltar a escolher e recuperar o rascunho. Trocar a sessão por outra conta e confirmar que nenhuma delas recebe os dados da página desatualizada.
7. Usar Tab, Espaço, Enter e Escape. Verificar o foco no título, nos avisos, no botão e após fechar a pesquisa. Procurar «sao tome» e confirmar «São Tomé e Príncipe» com área visível reduzida.

## Verificação e limites

- Chromium local com Better Auth, ações reais e PostgreSQL descartável. Larguras de 320, 360, 390, 768, 1024 e 1440 px em ambos os temas, incluindo 360 × 640. Ensaio horizontal a 844 × 390 e simulação de teclado a 320 × 370. Amostras em PT, EN, ES e FR, incluindo texto a 200%. Sem deslocamento horizontal nas amostras. O conteúdo ampliado e os campos expandidos admitem deslocamento vertical.
- O foco foi verificado no navegador com movimento reduzido e a transição para a Arena com movimento ativo. As falhas de rede e a perda de respostas foram provocadas no navegador de teste.
- `src/actions/__tests__/onboarding.integration.test.ts` cobre a autorização, a validação, a troca de papel, os dados anteriores do perfil, o salto e decisões simultâneas. Os outros testes cobrem o limite de escolhas, o esquema, o contrato de sessão e as falhas do fornecedor de analytics.
- `pnpm lint`, `pnpm ts-check`, `pnpm test` e `pnpm build` concluídos. Passaram 1 283 testes em 133 ficheiros. Mantêm-se 11 avisos de lint em `src/features/team-page` e o aviso de dependência dinâmica de Keyv através de Ably. A etapa D não requer migração.
- Ficam para a etapa 4 as provas com participantes, equipamentos físicos, leitores de ecrã, teclado nativo, ambientes de luz reais e a comparação de tempos. Não houve ativação do piloto em produção.
