# Auditoria dos temas de equipa · 16 de dezembro de 2026

**Integridade aprovada após correções.** Comercial, Recreativo e Comunidade mantêm a navegação exterior do JogaBola. Cada tema destaca um elemento diferente da equipa, respetivamente a camisola e o patrocínio, a fotografia do grupo e o próximo encontro. As oito secções partilham a lógica de apresentação e usam as cores do tema. A camisola é uma ilustração SVG personalizável. A textura fotográfica dos mockups não foi reproduzida.

## Avaliação técnica

| Dimensão | Antes | Depois | Evidência |
|---|---:|---:|---|
| Acessibilidade | 2 | 3 | Contraste calculado, secção ativa assinalada e foco no título ao navegar |
| Desempenho | 2 | 2 | Carregamento diferido das miniaturas, mas o conteúdo das imagens continua incluído nos dados da página |
| Adaptação aos ecrãs | 2 | 3 | Menu único a 360 px e navegação horizontal no computador |
| Temas | 2 | 3 | Cores por tema e apresentação própria mesmo sem fotografia ou emblema |
| Integridade da implementação | 2 | 4 | Vistas específicas, ligações diretas e filtragem das secções privadas |
| **Total** | **10/20** | **15/20** | **Aceitável → Bom** |

Avaliação por inspeção e ensaio local. Não certifica conformidade WCAG. Foram registados 0 problemas P0, 3 P1, 3 P2 e 1 P3. A prioridade foi tornar o menu utilizável, proteger a legibilidade e evitar anunciar um espaço já vendido.

## Constatações e intervenções

As linhas referem-se à versão inspecionada em `src/features/team-page/`, antes da reorganização, salvo indicação em contrário.

| Prioridade e área | Local | Efeito e intervenção | Comando |
|---|---|---|---|
| P1 · Integridade | site.tsx 74–85, 191–239 | Secções ativas desapareciam sem conteúdo e vários destinos mostravam texto corrido. Criadas vistas específicas com estados vazios e ligações diretas. Secções desativadas continuam excluídas. | `$impeccable harden` |
| P1 · Acessibilidade | site.tsx 95, model.ts 146 atual | Combinações de cores do dono podiam dificultar a leitura. A escolha de texto sobre a cor de fundo passou a usar contraste relativo, com referência de 4,5 para 1 para texto normal, WCAG 1.4.3. | `$impeccable colorize` |
| P1 · Integridade | site.tsx 70–74 atual | A chamada comercial podia sugerir uma manga ocupada. O destaque de disponibilidade fica oculto quando a manga tem parceiro ou a campanha tem uma meta financeira. | `$impeccable harden` |
| P2 · Adaptação | navigation.tsx 77–103 atual, site.module.css | A 360 px surgiam dois menus durante os ensaios. Corrigida a precedência dos estilos e confirmada a apresentação de um único seletor. | `$impeccable adapt` |
| P2 · Temas | site.tsx 145 | Sem fotografia, o ícone genérico ocupava o destaque. O campo gráfico e as iniciais preservam a identidade da equipa sem inventar imagens. | `$impeccable layout` |
| P2 · Desempenho | site.tsx 222, section-view.tsx 65 e 87 atuais | Uma galeria extensa pode aumentar o volume transferido. Miniaturas com carregamento diferido. Falta medir a transferência com uma galeria cheia e avaliar a entrega separada de imagens. | `$impeccable optimize` |
| P3 · Temas | site.module.css 292 | A barra lateral espessa competia com a proposta de patrocínio. Removida a barra sinalizada pelo detetor. A análise final devolveu zero ocorrências. | `$impeccable polish` |

O problema recorrente era tratar conteúdos diferentes como texto corrido. O editor aceita os registos anteriores e explica o formato opcional por linha. A seleção de dados públicos continua centralizada. A apresentação mantém os três tons configuráveis e as traduções em português, inglês, espanhol e francês.

## Verificação e seguimento

- Ensaio local das oito secções com dados fictícios, pesquisa por posição, avanço e fecho da galeria. Inspeção a 360, 1060, 1280 e 1366 px, incluindo uma equipa com poucos dados.
- TypeScript e compilação concluídos. 1093 testes passaram e 17 foram ignorados. Após distinguir as chaves React do menu e da vista, repetiram-se o TypeScript e os testes da funcionalidade, com 9 a passar e 1 ignorado.
- O lint registou 8 avisos de imagens e 3 de índices usados como chaves no editor. A compilação avisou sobre uma dependência dinâmica de keyv através de Ably.
- Não se repetiu o percurso autenticado de edição nesta auditoria. Os dados públicos são preenchidos pelo responsável. A agenda e o plantel privados não são importados automaticamente.

Para a próxima revisão, recomenda-se `$impeccable harden` para testar a reordenação no editor autenticado, `$impeccable optimize` para medir a galeria e `$impeccable polish` para a revisão visual final. Podes pedir estas verificações em conjunto, uma a uma ou pela ordem que preferires. Repete `$impeccable audit` após as alterações para comparar a pontuação.
