# Página inicial da Arena · Proposta A

## Avaliação da implementação

| Ronda | UI | Negócio | Decisão dos revisores |
| --- | ---: | ---: | --- |
| 1 | 9,2/10 | 8,9/10 | Corrigir |
| 2 | 9,7/10 | 10/10 | Aprovada |

Dois agentes fizeram revisões independentes do código, dos testes e das capturas. As notas exprimem o parecer desses revisores. A verificação de interação decorreu em Chromium com contas fictícias, autenticação da aplicação e PostgreSQL isolado.

## Percursos para repetir

| Captura | Ação e resultado esperado |
| --- | --- |
| 01 | Entrar como gestor. Ver o próximo jogo, convites por responder, plantel, cobranças, clube e evento seguinte. Abrir os formulários de evento e jogador uma vez cada. |
| 02 | Entrar como atleta com um convite pendente. Ver a ação para responder e o acesso à conta pessoal. |
| 03 | Entrar como organizador sem equipa e abrir o formulário de criação de equipa. |
| 04 | Entrar como atleta sem equipa. Consultar a orientação para abrir um convite e o acesso ao perfil. |
| 05 | Abrir uma equipa sem histórico como gestor. Ver a criação do primeiro jogo ou treino. |
| 06 | Deslocar a página 01 até à atividade. O cabeçalho mantém o contexto da equipa e a barra inferior permanece acessível. |
| 07 | A partir de 02, confirmar presença no detalhe e regressar à Arena. O total passa de 10/14 a 11/14, aparece «Confirmaste» e a ação passa a «Ver convocatória». |

A pasta de comparação contém o desenho aprovado à esquerda e a aplicação à direita. O sufixo `-dark` indica o tema escuro. A equipa fictícia não tem emblema nem notificações por ler. «A seguir» identifica um evento fora da semana atual. A contagem do clube inclui apenas equipas da pessoa.

## Correções validadas

- Um pagamento com vários comprovativos conta uma vez. Um pagamento recusado impede a indicação de situação regularizada.
- A recusa do atleta mantém a indicação de ausência. Apenas convites pendentes contam para as respostas em falta.
- O primeiro evento depende de histórico consultado com sucesso. A seleção de equipa aguarda a sessão. A troca para uma equipa independente sobreviveu ao recarregamento, sem apresentar o clube anterior.
- Ajustes de texto a 320 px, enquadramento do jogador no tablet, ordem de foco do aviso e alinhamento do cabeçalho no fim da página.

## Verificação técnica

- Capturas dos sete estados a 390 px nos dois temas. Verificações adicionais a 320, 768, 820, 1024 e 1440 px. O painel do gestor foi verificado em português, inglês, espanhol e francês a 320, 768, 1024 e 1440 px.
- A 390 px, o deslocamento vertical da fotografia foi de 29,25 px após percorrer 195 px. Com redução de movimento o navegador devolveu `transform: none`. Sem suporte para a animação ligada ao deslocamento, a fotografia mantém-se estática. A trajetória tem uma alternativa SVG para ambientes sem WebGL.
- `pnpm test` terminou com 1 167 testes aprovados e 18 ignorados. `pnpm ts-check` e `git diff --check` passaram. `pnpm lint` reportou 11 avisos anteriores em `src/features/team-page`. `pnpm build` concluiu com o aviso da dependência dinâmica de Keyv via Ably.
- A compilação local redirecionou um visitante sem sessão de `/arena` para `/auth` com HTTP 307. O ambiente isolado estava sem credenciais Ably. O pedido de token de chat no detalhe do evento devolveu 500 e não impediu a confirmação de presença. O chat em tempo real e os dispositivos físicos ficam fora da validação.
