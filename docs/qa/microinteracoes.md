# Microinterações: inventário e proposta

Estado: **aprovada a versão B · Jogada**, com o interruptor sem aparência de bola (30/12/2026).
Base: `0d88b68b`, branch `feat/microinteracoes`. Demonstração: `docs/qa/microinteracoes-demo/` (porta 3016).

## O que foi percorrido (29/12/2026)

116 visitas a rotas, em 390×844 e 1280×800, tema claro e escuro, como dono, treinador/staff, atleta e convidado, mais folhas e formulários abertos no telemóvel. Sem cortes horizontais.

| Área | Rotas |
|---|---|
| Arena | `/arena`, `/arena/my-games`, `/arena/my-payments`, `/arena/journey` |
| Plantel | `/arena/squads`, `/arena/staff`, `/arena/rankings`, `/arena/historical`, `/arena/simulator` |
| Eventos | `/arena/events`, `/arena/events/[id]`, calendário, criar convocatória |
| Clube e Equipa | `/arena/club/*`, `/arena/team`, `/arena/team/public` (editor) |
| Cobranças | `/arena/payments`, métodos |
| Conta | `/arena/profile`, público, autoavaliação, preferências, `/arena/notifications`, `/auth` |
| Convidado | `/event/[token]`, `/event/[token]/respond`, cronómetro, torneio |

Não vistas no browser, só no código: `/onboarding` (a conta de teste já o tinha concluído), ficha e chat do atleta, detalhe de cobrança, jogo do clube, convites e transferências por ligação. Devem ser percorridas na implementação.
Excluídas: página pública do clube e site público (outras sessões).

## O que já existe

- `.press` / `.btn-press` em quase todos os elementos clicáveis. Exceções: seletores do formulário de jogo do clube e fechar do aviso de passkey.
- Entrada de ecrã (`.jb-screen-fade`), `Loader` com círculo central, `.jb-skeleton`, `.jb-tab-underline`.
- `prefers-reduced-motion` tratado em `accessibility.css`, `globals.css` e em `MotionConfig`.

## O que falta ou está repetido

| Achado | Onde |
|---|---|
| Pelo menos 7 animações de entrada equivalentes, uma por ecrã | `pay-arrive`, `sq-enter`, `pf-rise`, `into-play`, `fixture-arrive`, `journey-enter` (jornada), `journey-rise` (onboarding), `entry-reveal` (acesso) |
| 15 curvas `cubic-bezier` diferentes, sem tokens | CSS das páginas |
| A folha entra com movimento mas desaparece de repente; a pega não arrasta | `bottom-sheet.tsx` |
| A seleção salta entre opções | `segmented-control.tsx`, `bottom-nav.tsx`, `tabs.tsx`, filtros |
| O erro aparece sem transição; não há sinal de campo válido | `form-field.tsx`, `input.tsx` |
| Números mudam a seco | Confirmados, vagas, valores |
| Notificação lida muda a seco | `notifications-list.tsx` |
| Barras animam `width` em vez de `transform` | `callup-roster.tsx`, `progress-bar.tsx`, `equipas-setup-phase.tsx` |
| O botão em espera fica `disabled` e pode perder o foco do teclado | `cta.tsx`, `button.tsx` |

## Sistema proposto

Tokens: toque 120 ms, passe 260 ms, entrada 220 ms, folha 320 ms (saída 200 ms), golo 700 ms. Duas curvas: saída `(.16,1,.3,1)` e chegada `(.22,1.45,.38,1)`.

1. **Toque**: botões cedem e voltam com peso.
2. **Passe**: a seleção viaja entre opções.
3. **Linha de campo**: contorno que se desenha, visto no válido, um abanão no erro.
4. **Presença**: a bola sai do botão e o lugar no campo enche.
5. **Marcador**: só rodam os algarismos que mudaram.
6. **Entrada em campo**: até oito itens, 28 ms entre eles.
7. **Cartão**: sobe 2 px com o rato, a seta avança, o passe desenha-se.
8. **Folha**: entra com peso, arrasta-se, sai em 200 ms.
9. **Golo**: a rede cede. Só em conquistas e sem bloquear.
10. **Apito**: sino e ponto de não lida.
11. **Interruptor**: o botão redondo e liso desliza, sem aparência de bola; a caixa desenha o visto.

Duas intensidades: **A · Discreta** (sem bola, carimbo com impacto, marca do toque nem rede animada) e **B · Jogada** (com esses acentos). O estado muda sempre antes da decoração. Com movimento reduzido, fica o estado e desaparece a deslocação.

## Implementado (30/12/2026)

- Tokens e regras em `src/styles/motion.css`; gestos em `src/components/arena/motion/`; regras de uso no `DESIGN.md`.
- `<FieldGestures />` (layout `(mobile)`) trata do passe, da marca do toque e da devolução do foco aos botões em espera.
- As oito animações de entrada repetidas passaram a uma só (`field-enter`).
- Corrigido nos campos: contorno vermelho no erro, que o tema anulava, e um `⚠` solto junto às datas.

Diferenças face à proposta: o campo válido não mostra visto (a validação da app só acontece ao guardar, por isso o visto podia enganar) e os cartões não desenham o passe tracejado ao passar o rato.

Verificado no browser: 116 visitas por função, navegação, opções, folha (Escape, arrastar, fechar), presença do atleta e do dono, criação de convocatória, validação de pagamento, erros de formulário, interruptor, onboarding e chat.
Também verificado: criação de equipa e de clube, convite de equipa e transferência de equipa aceites por ligação, e página de transferência de clube. A aceitação da transferência de clube não foi concluída: o destinatário de teste não pertencia ao clube e a app recusou, como previsto.

## Imagens (31/12/2026)

- Auditoria de 46 ficheiros; seis fotos novas e o plantel retocado em `public/images/arena/`. Ver `imagens/antes-depois.jpg` e `imagens/fotos-novas.jpg`.
- Cada animação toca uma vez. A luz nas Cobranças espera que a folha de validação feche.
- Contraste do texto sobre as fotos: mínimo 9,6:1 em Arena, Jornada, Perfil, Cobranças, detalhe da convocatória, Clube e Acesso.
- Corrigido: a caixa do avatar tapava o botão "Editar perfil" no desktop; "Alterar imagem" tapava os jogadores.
- Por tratar com o site público: a imagem de partilha (`src/assets/og/pitch-night.jpg`) tem letras falsas e holofotes de cores diferentes.

## Risco de base

`local/unificado` e `claude/ui-review-pages` divergem de `0d88b68b` e alteram muitos dos mesmos componentes, incluindo a troca dos seletores nativos. A implementação partiu de `0d88b68b`; contar com conflitos ao juntar.

## Convite da chave de acesso (02/01/2027)

- Folha da Arena em vez de caixa centrada no telemóvel; a impressão digital desenha-se no círculo central do campo.
- Só aparece no início da Arena, a quem já tem equipa, sem outra janela aberta e num dispositivo que a consiga ativar.
- "Não perguntar novamente" surge a partir da segunda vez. Limite de três mantido.
- Cancelar o pedido do sistema deixou de aparecer como falha (`normalizePasskeyError`), também em Perfil, Segurança.
- Verificado com autenticador simulado: ativar, cancelar, adiar, e não voltar a aparecer com chave. Regras no ADR 0003.
