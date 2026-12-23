# Arena — perceber, agir e confirmar em qualquer ambiente

**Active · 14 de dezembro de 2026 · Piloto implementado localmente, em validação · [Evidências](../../qa/arena-usabilidade/piloto.md)**

O primeiro teste é abrir uma convocatória à beira do campo e conseguir responder a três perguntas em poucos segundos. Que jogo é este? O que preciso de fazer? A minha resposta ficou registada? A mesma clareza deve existir para quem gere vinte jogadores no escritório ou consulta pagamentos em casa.

## Como executar

Ler o [índice](README.md), AGENTS.md, [produto](../../../.agents/context/PRODUCT.md), [domínio](../../../.agents/context/CONTEXT.md), [design](../../../.agents/context/DESIGN.md) e a [referência de UI](../../../.agents/skills/dev-coder/references/ui-agent.md). Usar dev-coder. Confirmar caminhos e alterações locais antes de editar. Todos os caminhos de código partem da raiz.

- Executar 0 → 1 → 2 → 3 → 4 → 5. Na etapa 3, distribuir uma linha por agente se os ficheiros forem distintos. Um integrador mantém os componentes partilhados, contratos, traduções e este plano. Entregar as chaves dos quatro idiomas com cada alteração.
- Marcar cada caixa apenas após verificar a respetiva condição de saída. Registar em `docs/qa/arena-usabilidade/<etapa>.md` a revisão Git, responsável, ficheiros, cenário, ambiente, antes/depois, testes, falhas e próxima tarefa. Separar observações de hipóteses. Usar dados sintéticos e capturas sem dados pessoais.
- Preservar regras de negócio, permissões no servidor, autenticação, histórico, equipas recreativas e ligações existentes. Consultar ADR 0005–0007 para clubes, staff e arquivo e ADR 0008 para perfil público. Coordenar com os planos activos de staff e AI Club OS. Preservar revisão humana dos envios e esclarecimento de respostas ambíguas. Não introduzir novas capacidades de IA, pagamentos ou gestão.
- A entrega inclui os percursos em `src/app/(mobile)`. Manter o site, perfil público e cronómetro em `(public)` visualmente estáveis. Verificar efeitos do layout global também nessas páginas.

## 0 · Medir a experiência existente

- [ ] **0.1 — Inventário.** Enumerar as páginas com `rg --files src/app | grep 'page.tsx$'`. Seguir cada rota da etapa 3 até aos componentes que renderiza. Registar por papel o ponto de entrada, objetivo, primeira ação visível, toques, recuos, tempo, resultado persistido e obstáculos. Identificar texto pequeno, ações só com ícones, opções escondidas, cores fixas, estados dependentes de cor e sobreposições. Guardar capturas a 360×800 e 1440×900.
- [ ] **0.2 — Referência.** Executar o protocolo da etapa 4 na versão atual. Incluir plantel de 20 atletas, dois nomes semelhantes, uma pessoa sem resposta, outra indisponível e um pagamento pendente. Se faltarem participantes, avançar com medições técnicas, identificar a lacuna e testar a versão anterior em paralelo com o piloto antes da expansão.
- [ ] **0.3 — Priorizar.** Classificar como bloqueante qualquer ação errada, informação crítica ilegível ou tarefa impossível. A seguir resolver hesitação, recuos e passos dispensáveis. Tratar decoração em último lugar. Entregar uma lista por percurso com evidência, impacto e correção proposta.

## 1 · Contrato visual e preferência

- [x] **1.1 — Alinhar as fontes antes do código.** Atualizar DESIGN.md e a referência de UI para distinguir legado e novo padrão. Registar em ADR o âmbito dos temas, persistência, primeira pintura e reversão. A escala atual de corpo de 12–13 px e etiquetas de 9–11 px não serve de referência para informação operacional. Aplicar a tabela seguinte em rem com raiz do navegador inalterada.

| Função | Família e peso | Tamanho de referência | Entrelinha |
| --- | --- | --- | --- |
| Título de ecrã | Exo 2, 700–800 | 22–28 px | 1,2 |
| Secção | Inter, 600–700 | 18–20 px | 1,3 |
| Nomes, hora, local, montante, estado e texto | Inter, 400–600 | 16 px, 18 px em destaque | 1,4–1,5 |
| Botões, campos e opções | Inter, 500–700 | 16 px | 1,35 |
| Informação complementar | Inter, 400–500 | 14 px | 1,4 |

Reutilizar `src/styles/fonts.ts`. Verificar a fonte computada, acentos e números tabulares para valores e horas. Reservar itálico e maiúsculas extensas para marca. Se faltar espaço, quebrar linhas ou retirar dados acessórios da primeira vista. Manter nomes distinguíveis e valores completos.

- [ ] **1.2 — Cores.** Em `src/styles/globals.css`, rever `:root`, `.dark`, `@theme`, variantes, sidebar e variáveis dos componentes UI. Mapear as classes Arena existentes para variáveis semânticas por tema. Estes pares são candidatos a medir antes de fechar o contrato.

| Função | Claro | Escuro |
| --- | --- | --- |
| Fundo / superfície | #F5F8F5 / #FFFFFF | #0B0F14 / #151C26 |
| Texto / secundário | #102E22 / #496456 | #F5F7FA / #A7B0BE |
| Ação / texto sobre ação | #087A48 / #FFFFFF | #7CFF4F / #0B0F14 |
| Seleção / texto | #E1F4E7 / #102E22 | #1B2430 / #7CFF4F |
| Foco / limite de controlo | #075D39 / #63776B | #7CFF4F / #8B94A5 |

Definir também sucesso, pendente, erro, informação, destaque, bordas decorativas e superfícies elevadas. Medir a cor final com opacidade, incluindo foco, seleção, passagem do cursor e pressão. Exigir 4,5:1 para texto e 3:1 para limites necessários, indicadores e foco face ao entorno. Usar contorno duplo se necessário. Estado sempre com texto e ícone. Evitar texto diretamente sobre capas. Testar pares em Vitest e confirmar no navegador. Sem cores estáticas em JSX.

- [x] **1.3 — Preferência.** Em `src/app/layout.tsx` e `src/providers/index.tsx`, substituir a classe fixa e o tema forçado no âmbito migrado. Reutilizar `src/providers/theme.provider.tsx` e next-themes. Uma fonte de preferência por navegador, com chave própria. Sistema segue o dispositivo em tempo real. Claro e Escuro mantêm-se até nova escolha. Não criar coluna na base de dados.
- [ ] **1.4 — Transição.** Antes da ativação, marcar nos navegadores que usam a versão atual a preferência inicial Escuro apenas se ainda não existir escolha. Após a ativação, usar Sistema na ausência de preferência. Este método não identifica contas antigas em novos dispositivos ou ausentes nessa janela. Documentar a limitação. Com armazenamento bloqueado, manter o ecrã utilizável e permitir mudança na sessão.
- [x] **1.5 — Descoberta.** Em `src/app/(mobile)/(protected)/arena/profile/_components/profile-container.tsx`, expor «Aparência» e valor atual em linha própria. Usar grupo de escolha única com pré-visualização imediata, sem guardar extra. Preservar `/arena/settings` → `/arena/profile?sheet=notifications`. Permitir escolha discreta no primeiro acesso e convite sem obrigar a escolher.
- [ ] **Saída.** Testar os três modos, recarga, mudança do sistema, navegação pública ↔ aplicação, separadores, portais e primeira pintura com rede lenta. Sem clarão, aviso de hidratação ou tema misto. Manter o piloto isolado em ambiente de teste até cobrir todas as rotas que recebem o tema.

## 2 · Componentes e uso do ecrã

- [ ] **2.1 — Base.** Rever `src/components/arena` e `src/components/ui`, incluindo botões, campos, listas, navegação, bottom sheet, toast e diálogos. Reutilizar componentes existentes. Uma ação principal por decisão, verbo e objeto visíveis. Mostrar opções avançadas a pedido e manter acessíveis ações frequentes. Usar texto simples em next-intl e paridade em `src/locales/{pt,en,es,fr}.json`.
- [ ] **2.2 — Telemóvel.** Margens de 16 px, alvos mínimos de 44×44 px, ação principal com 48 px de altura mínima e 8 px entre ações vizinhas. Priorizar tarefa e dados essenciais antes de capas e gráficos. A 360×800, mostrar o próximo passo sem deslocamento nos estados iniciais simples. Usar rodapé fixo apenas se não tapar conteúdo, foco ou teclado. Respeitar área segura e permitir deslocamento com texto ampliado.
- [ ] **2.3 — Escritório.** Manter barra lateral e lista com detalhe adjacente quando couber. Em largura intermédia, recolher o detalhe para painel acessível. Limitar formulários a 40rem e aproveitar a largura em listas e tabelas. Preservar seleção, filtros e posição ao voltar.
- [ ] **2.4 — Resposta.** Mostrar pressão e progresso imediatos, bloquear submissão repetida, confirmar sucesso após resposta do servidor e manter o resultado visível após recarga. Em erro, preservar dados, explicar a recuperação e reconciliar resultados incertos antes de repetir. Vazio com ícone, título, explicação e ação autorizada. Respeitar movimento reduzido e foco ao abrir e fechar painéis.
- [ ] **Saída.** Demonstrar estados normal, selecionado, indisponível, carregamento, vazio, erro e sucesso nos dois temas com teclado e toque. Corrigir na origem qualquer falha partilhada antes de distribuir percursos.

## 3 · Piloto por tarefa

Cada linha começa no respetivo `page.tsx` sob `src/app/(mobile)`. Implementar primeiro a convocatória de ponta a ponta. Criar teste de regressão por tarefa e verificar também uma falha recuperável. Contar toques a partir do ecrã carregado, com identidade validada e ação permitida.

| Ordem e entrada | Alteração | Critério de aceitação |
| --- | --- | --- |
| A · `(athlete)/event/[id]` e `(protected)/arena/events/[id]` | Destacar equipa, dia, hora, local e resposta pessoal. Separar resposta pessoal de gestão | Atleta responde em até dois toques e identifica o resultado. Convidado mantém acesso pelo convite e validações existentes. Testar convite expirado |
| B · `(protected)/arena/events/[id]` | Total e filtro «Sem resposta» com lista nominal | Capitão encontra pendentes num toque. Ausência declarada não conta como resposta em falta. Staff sem permissão não ganha controlos |
| C · `(protected)/arena` e `arena/events` sob o mesmo grupo | Próximo compromisso e tarefa por resolver antes de estatísticas. Criação com campos opcionais recolhidos | Abrir evento ou iniciar criação num toque. Sem eventos, mostrar ação adequada ao papel. Voltar preserva rascunho no fluxo |
| D · `(protected)/onboarding` | Uma pergunta por decisão, progresso real, cartões com visto e texto, botão principal próximo do polegar, seguindo a referência Gaio | Distinguir capitão de atleta sem ajuda, voltar sem perder escolhas, sem novos passos obrigatórios |
| E · `(protected)/arena/payments` e `payments/[id]` sob Arena | Destacar valor, pessoa, estado e consequência da ação. Separar consulta de registo | Identificar pendência em até dois toques. Validar montante e destinatário antes de confirmar. Testar toque duplo e falha sem cobrança real |

- [x] A revista tecnicamente em 23 de dezembro de 2026. [Presença nas duas rotas, convidado e fim do jogo](../../qa/arena-usabilidade/etapa-4.md#percursos-verificados). A identificação do resultado por participantes continua na etapa 4.
- [x] B concluída e revista tecnicamente em 22 de dezembro de 2026. [Provas da tarefa do capitão](../../qa/convocatorias-v5.md#piloto-b--quem-ainda-não-respondeu). A validação com participantes continua na etapa 4.
- [x] C concluída e revista tecnicamente em 22 de dezembro de 2026. [Provas da Arena e da criação](../../qa/arena-usabilidade/etapa-c.md). A validação com participantes continua na etapa 4.
- [x] D concluída e revista tecnicamente em 23 de dezembro de 2026. [Provas da entrada na Arena](../../qa/arena-usabilidade/etapa-d.md). A validação com participantes continua na etapa 4.
- [x] E concluída e revista tecnicamente em 23 de dezembro de 2026. [Provas das cobranças](../../qa/arena-usabilidade/etapa-e.md). A validação com participantes continua na etapa 4.

## 4 · Verificar antes de expandir

[Relatório da etapa 4](../../qa/arena-usabilidade/etapa-4.md) · [Ficha de campo](../../qa/arena-usabilidade/ensaio.html) · A verificação automatizada cobre os percursos A–E. Continuam pendentes as sessões com participantes e a validação em equipamento real. A expansão permanece por aprovar.

- [ ] **4.1 — Teste sem orientação.** Recrutar pelo menos cinco participantes por perfil prioritário (capitão e atleta), incluindo diferentes idades e níveis de experiência digital. Incluir convidados de primeira utilização e staff com permissões limitadas em sessões próprias. Alternar a ordem dos temas com tarefas equivalentes e dados diferentes. Manter dispositivo e brilho comparáveis. Comparar primeiro a versão atual com o novo escuro para avaliar o desenho e depois os dois novos temas com a mesma hierarquia.
- [ ] **4.2 — Cenários reais.** No campo com sol e sombra, pedir «Vais ao próximo jogo. Avisa a equipa» e «Quem ainda não disse se vai?». Em casa com pouca luz, pedir «Entra na equipa que te convidou» e «Mostra quando voltas a jogar». No escritório, pedir «Descobre o que falta receber e de quem». Pedir também que alterem a aparência. Evitar mencionar nomes de botões. Perguntar no fim o que ficou registado.
- [ ] **4.3 — Medir.** Registar por tarefa, perfil, ambiente e tema a primeira escolha, tempo até à ação correta, conclusão sem ajuda, erros, recuos e desistências. Se a pessoa encontra o comando mas lê mal o valor, rever contraste e tamanho. Se procura noutro menu, rever hierarquia e nome. Se repete a ação, rever confirmação. Registar latência separadamente.
- [ ] **4.4 — Decisão.** Metas iniciais do piloto por tarefa principal e perfil com cinco ou mais participantes: pelo menos 4 em 5 identificam a ação em 5 s e concluem sem ajuda, mediana até 10 s para responder ou localizar pendentes e zero erros críticos (pessoa, resposta, valor, duplicação ou acesso indevido). Comparar com a referência, investigar qualquer regressão e repetir cenários falhados. Reportar contagens brutas em grupos pequenos. São metas de produto, sem inferência estatística. Sem ensaio exterior real, manter validação de campo pendente.
- [ ] **4.5 — QA técnica.** Executar A–E nos dois temas a 320, 360, 390, 768, 1024 e 1440 px, incluindo 360×640, orientação horizontal, zoom a 200%, teclado virtual, teclado físico, leitor de ecrã, movimento reduzido e rede lenta. Verificar PT, EN, ES e FR com nomes longos. Sem cortes, deslocamento horizontal da página, foco oculto ou dependência exclusiva da cor. Verificar Safari em iOS, Chrome em Android e navegador desktop. Distinguir emulação de equipamento real.
- [x] **4.6 — Revisão independente.** Seguir [QA](../../agents/qa-subagents.md). Atribuir percursos, localização e acessibilidade a qa-journeys-ui. Atribuir autorização, persistência de respostas, consentimento e repetição de pedidos a qa-integration-database quando aplicável. Revisão sem escrita. Consolidar falhas por gravidade e repetir após correção. Executar `pnpm lint`, `pnpm ts-check`, `pnpm test` e `pnpm build`. Registar comandos e resultados reais, incluindo bloqueios.

## 5 · Expansão e acompanhamento

[Preparação local, evidência por rota e protocolo de lançamento](../../qa/arena-usabilidade/etapa-5.md). Quatro rondas de revisão técnica, UI 9,8/10 e negócio 10/10. Medição verificada com adaptadores simulados. A decisão de campo da etapa 4 e a verificação de receção externa continuam pendentes. Não ativar equipas com base exclusiva nas provas técnicas.

- [ ] **5.1 — Cobertura.** Após aprovação do piloto, migrar por lotes as rotas restantes do inventário. Primeiro autenticação, perfil, notificações e transferências. Depois plantel, staff, clubes, calendário e chat. Por fim histórico, rankings e simulador. Validar também páginas de erro, carregamento, consentimento e retorno de pagamento. Repetir 4.5 e 4.6 no âmbito de cada lote. Exigir uma linha de evidência por rota antes da ativação geral.
- [x] **5.2 — Medição.** Antes de disponibilizar a primeira coorte, rever eventos existentes em `src/providers/analytics.tsx` e `src/lib/analytics-client-gate.ts`. Reutilizar Statsig com consentimento. Medir início, primeira ação, conclusão confirmada e erro por percurso, tema efetivo, preferência e classe de ecrã. Não enviar nomes, contactos, valores, tokens, conteúdo ou localização. Testar ausência de eventos sem consentimento e deduplicação em re-renderizações.
- [ ] **5.3 — Lançamento.** Começar por equipas piloto e manter grupo comparável na versão anterior. Medir conclusões por início único, abandonos (sem conclusão em 30 minutos), tempos medianos, erros e mudança voluntária de tema. Acompanhar retenção aos 7 e 30 dias como sinal secundário. Separar sessões sem consentimento da análise e evitar atribuir causalidade a escolhas voluntárias.
- [ ] **5.4 — Reversão.** Testar antes do lançamento um interruptor de configuração que restaure o escuro sem apagar a escolha. Em falha de contraste bloqueante, suspender expansão e voltar ao tema validado. Em regressão funcional, reverter a entrega afetada, incluindo estrutura e navegação. Repetir o percurso antes de retomar. Fechar o plano e atualizar o índice apenas com evidência das etapas e riscos residuais registados.
