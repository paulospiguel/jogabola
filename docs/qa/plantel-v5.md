# Plantel da Arena · V5

Verificação local em 22 de dezembro de 2026. A lista por posição da proposta A abre por defeito. A grelha usa os cartões da proposta B e conserva a pesquisa e os filtros.

## Auditorias da implementação

Dois revisores independentes avaliaram o desenho e o percurso de negócio em cada ronda. As notas aplicam-se aos cenários revistos.

| Ronda | UI | Negócio | Resultado |
| --- | ---: | ---: | --- |
| 1 | 9,2 | 8,6 | Rever contraste, foco, cartões compactos, posição opcional, convites a contas por verificar, histórico e credencial. |
| 2 | 9,7 | 9,8 | Recuperar a seleção quando o plantel muda durante a criação de uma convocatória. |
| 3 | 9,7 | 10 | Aprovado. Uma remoção durante a revisão preserva o rascunho e exige nova confirmação. |

## Reprodução

Usar uma base local isolada com contas fictícias. As 50 capturas em Chromium cobrem 320, 390, 820 e 1440 px, os temas claro e escuro e exemplos em PT, EN, ES e FR. Os retratos de teste são recursos locais do projeto. As equipas independentes sem emblema nem clube usam o escudo genérico e o nome da equipa.

- **Dono** — Carregar 18 atletas, dois por verificar. Alternar entre lista e cartões, combinar posição e verificação, limpar a pesquisa sem resultados e consultar um nome comprido. Abrir o formulário por teclado e confirmar que Escape devolve o foco ao botão inicial.
- **Movimento** — A 390 px, uma deslocação vertical de 200 px moveu a imagem em 27,14 px. Com movimento reduzido, a transformação ficou desativada. A gravação omite o carregamento inicial.
- **Atleta e staff sem gestão** — Confirmar que não aparecem botões de adição, email e remoção. O acesso ao staff está disponível para o membro do staff. Consultar a própria ficha e a de outro atleta.
- **Ficha** — Expandir os sete atributos do guarda-redes e o histórico até ao fim. Verificar os estados de resposta, o ano e a credencial. Uma confirmação não comprova participação física. A posição é opcional e o número da camisola determina a ordem dentro de cada setor.
- **Convidados** — Verificar duplicado, adicionar uma convidada sem posição, abrir a ficha pelo nome e identificador abreviado, remover e confirmar o regresso de 19 para 18 atletas. Selecionar uma equipa vazia e outra com 35 atletas no plano Básico.
- **Email** — A contagem mensal é local ao navegador e o limite mostrado depende do plano do dono. Verificar o formulário e a alternativa de cópia ao atingir o limite. Não foi enviado email externo.
- **Convocatória em duas sessões** — Selecionar a convidada no primeiro ecrã de revisão, removê-la na outra sessão e tentar confirmar. Verificar o aviso, a preservação dos campos e a nova revisão sem convidados. Confirmar no PostgreSQL que o primeiro pedido criou zero eventos.

## Verificação técnica

- `pnpm test` passou com 1183 testes e 19 ignorados. A bateria de integração `src/db/queries/__tests__/match-sessions.integration.test.ts` foi executada separadamente com um PostgreSQL descartável. Passaram os seis testes, incluindo contas por verificar, convidados, duplicados e rejeição de um identificador de fora do plantel.
- `pnpm ts-check`, `pnpm build` e `git diff --check` passaram. O build mantém o aviso de dependência dinâmica de Keyv via Ably.
- `pnpm lint` terminou com 11 avisos anteriores em `src/features/team-page`.
- Em ambas as pré-visualizações locais, a página pública devolveu HTTP 200. A lista e a ficha sem sessão devolveram HTTP 307 para `/auth`.

