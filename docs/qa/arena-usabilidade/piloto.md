# Piloto de usabilidade da Arena

14 de dezembro de 2026 · Base local `1b657c83` · Implementação e revisão coordenadas por Astra com dois agentes Luna.

## Reproduzir

Usar uma base local de teste com dados sintéticos. Iniciar com `ARENA_THEME_MODE=pilot pnpm dev`. Testar num perfil novo do navegador e noutro preparado com `ARENA_THEME_MODE=prepare`. Para reverter usar `ARENA_THEME_MODE=off` e reiniciar. Consultar [ADR 0009](../../adr/0009-arena-appearance.md). A preferência não é partilhada entre dispositivos. Nenhuma ativação em produção.

## Inventário do piloto e evidência técnica

| Percurso | Problema observado no código inicial | Alteração e verificação |
| --- | --- | --- |
| Perfil e entradas sem conta | Tema imposto pelo layout e provider | Seletor, persistência e rotas delimitadas. Testes do bootstrap, armazenamento indisponível e reversão em arena-theme.test.ts |
| A · /event/[id] e /arena/events/[id] | Difícil distinguir o estado individual da lotação | Resposta pessoal, local, data e equipa quando autorizada. Testes de tradução de estados em arena-personal-response.test.ts |
| B · Plantel da convocatória | Recusas, convites duplicados e respostas recebidas durante a revisão | O filtro mostra apenas convites sem resposta. A lista e a permissão de comunicação são revistas antes da cópia. [Ver cenários, três rondas e resultados técnicos](../convocatorias-v5.md#piloto-b--quem-ainda-não-respondeu) |
| C · /arena e criação | Ação «Ver» pouco descritiva, título truncado e opções secundárias concorrentes | [Etapa C](etapa-c.md) com abertura e criação num toque, ações por papel e retoma do rascunho entre Arena e agenda. Cinco rondas de revisão técnica. Faltam os ensaios de campo. |
| D · /onboarding | Perguntas agrupadas, texto pequeno e papel de capitão pouco explícito | [Três passos e recuperação de escolhas](etapa-d.md). Quatro rondas de revisão técnica, incluindo conflitos entre contas, separadores e respostas perdidas. Faltam os ensaios de campo. |
| E · /arena/payments e /arena/payments/[id] | Decisão antes de identificar a transação e janela para duplo toque | [Consulta e revisão das cobranças](etapa-e.md). Lista de pendentes num toque e detalhe em dois. Quatro rondas de revisão técnica, incluindo destinatário alterado, decisões concorrentes e recuperação de pedidos de comprovativo. Faltam os ensaios de campo. |

O CSS compilado foi medido numa página sintética. Em Chromium a 320×640, com provider e seletor reais e navegação e traduções simuladas, o modo Sistema mudou de claro para escuro. Escolher Claro persistiu após recarregar e /timer voltou a escuro sem seletor. Largura observada de 320 px. Este ensaio não inclui a hidratação da aplicação completa. Os testes CSS validam os pares opacos de texto, estados e limites. Sobreposições, fotografias e opacidades requerem inspeção visual.

## Medição e limites

A [etapa 5](etapa-5.md) define a medição do piloto. Com autorização para estatísticas e o cliente pronto, `arena_task` regista a resposta do próprio atleta autenticado, a escolha de «Por responder», a criação de uma convocatória, a entrada e a revisão de uma cobrança. Um identificador aleatório junta as fases da mesma tentativa. Os identificadores locais de conta, equipa, evento e cobrança não seguem para o fornecedor. Os visitantes sem consentimento ficam fora da análise. Os ensaios locais ainda não produzem resultados de retenção nem de adoção.

## Seguimento

A [etapa 4](etapa-4.md) compara as duas versões locais, documenta as correções dos percursos A–E e distingue a matriz técnica da validação de campo. Usar a [ficha do moderador](ensaio.html) nas sessões com participantes. Antes de avançar para a expansão, concluir as observações da referência, os ensaios no exterior e os testes com equipamentos e tecnologias de apoio previstos no [plano](../../superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md).

## Verificação local

Executados os binários instalados de Biome, TypeScript, Vitest e Next.js. Biome verificou 784 ficheiros. TypeScript sem erros. Vitest registou 1045 testes aprovados e 17 ignorados, incluindo seis testes aprovados de contraste. O teste de âmbito de leitura das convocatórias precisou de declarar o mock em falta de withAuthAction para carregar a ação de capa. A compilação webpack com o piloto ativo terminou com sucesso e um aviso de dependência dinâmica em keyv através de Ably. Nenhuma alteração ao código de produção dessa integração.

## Revisão visual do painel claro

O teste inicial do seletor não cobria a composição do painel. A captura do utilizador revelou gradientes escuros, grelha e bordas excessivas. Separámos limites de controlo e divisórias, removemos a decoração escura no modo claro e revimos as superfícies, os ícones, as métricas e os botões. Sem evento, omitimos métricas de presença vazias e comandos já disponíveis no cartão principal.

Verificação adicional em Chromium com ArenaDashboard, ArenaStatTile, ArenaEmptyState e Cta reais, CSS compilado e dados simulados sem eventos. A 320, 390 e 1440 px, o cartão de estatísticas apresentou fundo branco opaco, a grelha ficou oculta e o documento manteve a largura do ecrã. Corrigida a quebra de «Verificados» a 320 px. Navegação externa, barra lateral, fontes do dispositivo, sessão e dados do servidor não foram reproduzidos integralmente neste ensaio. Sete novos testes de regressão de CSS cobrem a decoração, os fundos e a distinção entre bordas e controlos.
