# JogaBola · Cookies V5 · Proposta A

## Avaliação da implementação

| Ronda | UI | Negócio | Verificação |
| --- | ---: | ---: | --- |
| 1 | 9,4/10 | 10/10 após correção | Detetada e corrigida a falha silenciosa de gravação. Ajustar o espaço para Marketing, o fecho e o foco. |
| 2 | 9,8/10 | 10/10 | Dois revisores aprovaram a compilação local com as correções. |

As notas são as avaliações dos dois agentes sobre o design e o percurso de utilização. A equipa pode repetir os seguintes passos em Chromium com um perfil isolado.

## Primeira visita

1. Abrir a página inicial sem escolhas guardadas. Confirmar que «Personalizar», «Rejeitar todos» e «Aceitar todos» estão visíveis e que os dois últimos têm igual destaque.
2. Abrir a personalização. Os essenciais estão sempre ativos e os três opcionais começam desligados. Percorrer os controlos com Tab e Shift+Tab. Alterar um interruptor e fechar com Escape. O foco regressa a «Personalizar», sem registo da alteração.
3. Voltar a abrir, ativar apenas «Preferências» e guardar. O foco regressa ao conteúdo principal. Confirmar que o cookie e o registo local de versão 2 têm as mesmas opções, data e estado. Recarregar e reabrir por «Gerir cookies» no rodapé. Verificar que apenas a escolha guardada está ativa.
4. Aceitar tudo, reabrir, recusar tudo. Confirmar que o registo passa a `declined` nos dois suportes. Repetir com dois separadores abertos. O outro separador fecha a edição antiga. Confirmar o regresso do foco ao botão do rodapé.
5. Visitar `/privacy` sem escolha. O aviso não aparece automaticamente. Abrir «Gerir cookies» e cancelar. Repetir na página inicial com um registo expirado. O aviso volta a aparecer. Validar também as decisões rápidas sem abrir a personalização.
6. Simular escrita de cookies ignorada pelo navegador. A interface indica o erro. A aplicação tenta limpar os registos anteriores. Se o navegador bloquear também a remoção, um cookie anterior pode permanecer.

## Cobertura e diferenças visuais

- Capturas da compilação local em Chromium a 320, 360, 390, 667, 820, 1024 e 1440 px, incluindo autenticação, página inicial e planos. Foram usados PT, EN, ES e FR. A 320 px em francês, com texto ampliado a 200%, os interruptores continuam acessíveis por deslocamento vertical.
- O aviso ocupa a base do ecrã. O painel abre de baixo no telemóvel e ao centro no tablet e computador. A 667 × 375 px o painel desliza por inteiro para permitir chegar às ações em orientação horizontal. As animações de entrada e saída foram observadas no navegador e são desativadas com movimento reduzido.
- Nas comparações a 390 × 844 px o mockup está à esquerda e a aplicação à direita. O aviso começa na mesma posição. O painel de preferências ocupa cerca de 5 px adicionais e o texto de algumas descrições quebra noutra palavra.
- `pnpm test` terminou com 1 172 testes aprovados e 18 ignorados. `pnpm ts-check` e `git diff --check` passaram. O lint reportou 11 avisos anteriores em `src/features/team-page`. A compilação terminou com o aviso existente de Keyv via Ably.
- As verificações usaram navegadores isolados sem envio de telemetria externa. Não houve teste em equipamentos físicos nem publicação.
