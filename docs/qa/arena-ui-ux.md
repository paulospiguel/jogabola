# JogaBola · Auditoria de interface e percursos

Base de comparação `57e5680`. Cinco agentes GPT-6 Luna dividiram a leitura dos fluxos. Um revisor GPT-6.3 Astra confrontou os achados com os componentes em uso e com as capturas antes da implementação e voltou a rever as decisões. A análise seguiu os guias de auditoria e crítica do Impeccable 4.13.16 e as regras do piloto em `.agents/context/DESIGN.md`. A cache do motor Impeccable não estava acessível. As medições de navegador foram feitas com Chromium e Playwright. A pontuação é uma apreciação editorial da base inicial, sem certificação WCAG.

## Decisão visual

A identidade mais forte vem da vida da equipa. No site, a fotografia do capitão junto à rede acompanha a promessa de organizar o jogo. Na Arena, o emblema, os nomes, a hora e as presenças identificam a próxima tarefa. Dar o primeiro plano a esses elementos. Preservar Inter nos textos e Exo 2 nos títulos de operação. Reservar a cor mais intensa para a ação, usar texto nos estados e alinhar valores numéricos. O tema da equipa não deve determinar a legibilidade dos controlos.

| Dimensão inicial | Nota em 4 | Evidência que orientou a decisão |
|---|---:|---|
| Acessibilidade | 2 | Seletores de consentimento sem nome e notificações sem foco por teclado |
| Desempenho | 2 | O perfil e a seleção de equipa mudavam durante o carregamento. Faltava resposta visual em páginas do cronómetro. Sem medição de Core Web Vitals |
| Temas | 2 | O destaque de confirmados perdia contraste no tema claro e o gráfico tinha legendas brancas fixas |
| Adaptação | 2 | O seletor de equipa ficava reduzido a uma letra e os indicadores de cobranças ocupavam cerca de 335 px em coluna |
| Coerência da implementação | 2 | A área de segurança mostrava dados fictícios, a escala OVR não correspondia à média e o calendário abria a lista |
| Total | 10/20 | A base partilhada é útil. Os desvios repetidos impediam uma leitura coerente entre fluxos. |

## O que mudou e como verificar

| Prioridade | Percurso | Alteração e critério |
|---|---|---|
| Alta | Perfil → Segurança | Removidos dispositivo, data, localização e IP fictícios e o botão que apenas ocultava a chave localmente. A informação distingue a sessão atual e a existência de chave. A gestão real de remoção continua por implementar. |
| Alta | Plantel → atleta | Confirmados usa texto escuro sobre fundo claro. O radar segue a paleta ativa. A média é localizada e a escala indicada é 1–10. Enquanto se carregam os dados, evitar apresentar zero como resultado definitivo. |
| Alta | Início → semana → calendário | O atalho abre `/arena/events?view=calendar`. O carregamento deixa de afirmar que falta escolher equipa. Os controlos do carrossel saem das laterais do título. |
| Alta | Cobranças → filtros | Pendente, recusado e pago têm rótulos distintos. O pendente usa aviso. As três contagens partilham a mesma linha e os valores são alinhados à direita na lista. Verificar também montantes longos e recusas com dados reais antes do lançamento. |
| Média | Navegação e consentimento | O nome da equipa ganha espaço no topo. O menu de perfil recebe a identidade inicial do servidor. Os interruptores de cookies têm nome e o aviso preserva espaço para a navegação inferior. |
| Média | Eventos e notificações | O evento dispõe da largura do cartão, com setas de 44 px e contador anunciado. As notificações por ler entram na ordem de tabulação e aceitam Enter e espaço. |
| Média | Site → entrada e cronómetro | As ações iniciais alinham-se e a fotografia existente tem recorte móvel. O idioma ativo usa um ícone local. Cronómetro e jogo indicam carregamento. |

## Cobertura e limites

A matriz abaixo separa os grupos de páginas identificados no código. Um grupo inclui também os seus estados de carregamento, vazio ou erro quando existem. A leitura de uma rota não equivale à conclusão de todos os seus percursos.

| Grupo | Páginas | Verificação e limites |
|---|---:|---|
| Site | 9 | Início, preços, IA, roadmap, contacto, lista de espera, termos, privacidade e aviso legal. Inspeção de páginas, sem enviar formulários externos |
| Identidade pública | 2 | Perfis de equipa e atleta. Falta publicação real com dados autorizados e imagens próprias |
| Cronómetro | 6 | Início, torneio e dois resultados. Jogo e torneio com identificador precisam de partidas guardadas para testar a recuperação |
| Entrada e transferências | 4 | Autenticação local por código e redirecionamento de conta já integrada. Faltam nova adesão completa, transferência de clube e de equipa com convites válidos |
| Arena | 26 | Início, eventos, calendário, cobranças, histórico, notificações, rankings, simulador, plantel, conversa, staff, equipa, clube, definições e perfil. A equipa sintética não cobre todos os papéis, jogos de clube, cobrança individual, comprovativos nem conversa em tempo real |
| Atleta | 2 | Evento e resultado de pagamento. Sem transação real ou retorno do fornecedor |
| Total | 49 | Inventário de ficheiros page.tsx |

O ambiente local usa Os Lobos FC, com 14 atletas sintéticos. As verificações em português não garantem que todos os textos caibam em inglês, espanhol e francês. A pausa da animação da página inicial, a política de movimento reduzido e a existência de temas já estavam implementadas. Não foram contabilizadas como correções.

## Próxima verificação com dados representativos

1. Repetir convocatória, confirmação, reserva e pagamento nas perspetivas de capitão e atleta. Confirmar que os mesmos estados usam a mesma palavra nos dois lados.
2. Abrir o perfil público com uma fotografia vertical, um emblema largo e um nome comprido. Validar o corte das imagens a 320 px e o texto alternativo com leitor de ecrã.
3. Validar a navegação com teclado, ampliação a 200%, temas de equipa e mensagens de erro de rede. Medir o carregamento com cache fria em telemóvel real.

## Evidência visual

Capturas do Chromium com a equipa de demonstração e o aviso de cookies dispensado. O site público mantém a paleta clara. Na Arena, a mesma tarefa conserva a sua posição nos dois temas.

| Início · 390 px | Eventos · claro | Eventos · escuro |
|---|---|---|
| ![Fotografia e ações de entrada](arena-usabilidade/capturas/390-lighthome.jpg) | ![Convocatória no tema claro](arena-usabilidade/capturas/390-light-arena-events.jpg) | ![Convocatória no tema escuro](arena-usabilidade/capturas/390-dark-arena-events.jpg) |
| **Cobranças · 320 px** | **Plantel · claro** | **Plantel · escuro** |
| ![Contagens e cinco filtros de cobrança](arena-usabilidade/capturas/320-light-arena-payments.jpg) | ![Plantel e avaliação em escala de dez](arena-usabilidade/capturas/390-light-arena-squads.jpg) | ![Contraste das presenças no tema escuro](arena-usabilidade/capturas/390-dark-arena-squads.jpg) |

### Verificação no navegador

- A matriz de produção incluiu 42 capturas em diferentes combinações de página, largura e tema. Não houve deslocamento horizontal do documento. A 320 px, os nomes longos de equipa podem ficar abreviados e as posições do plantel continuam a permitir deslocação lateral.
- No início, nos eventos, no plantel e nas cobranças, comparei 320, 390 e 1440 px no tema claro e 390 px no escuro. Verifiquei a mudança do título ao avançar o carrossel nas quatro combinações.
- A 320 px, abri as preferências de cookies, confirmei o nome dos quatro interruptores e guardei a escolha. Abri a vista de calendário e selecionei os filtros de recusados e reservas. Os controlos indicaram o novo estado.
- O servidor local devolveu erro de autenticação do Ably por falta de `ABLY_API_KEY`. A página de evento e o percurso de atleta abriram. A entrega de mensagens em tempo real não foi validada.
- A matriz revelou o título cortado no detalhe de treino e o rótulo «Vagas» sem contraste suficiente. Após a correção, repeti a vista a 390 px em desenvolvimento nos temas claro e escuro. O título ficou completo e o rótulo passou a usar a cor de texto da Arena.

### Parecer independente após a execução

O revisor confirmou o alinhamento de Eventos e Plantel nos dois temas e a legibilidade dos filtros a 320 px. Ficaram três pontos de atenção. O primeiro atleta ainda exige deslocação vertical. No escuro, o cartão de confirmados compete visualmente com a ação de criar. A captura de cobranças demonstra apenas o estado sem movimentos. Antes de alterar a disposição de novos elementos, convém testar a procura de um jogador e a leitura de uma lista de pagamentos preenchida.
