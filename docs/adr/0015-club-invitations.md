# 15. Adesão ao Clube por convite

Data: 2026-12-23

## Estado

Proposto. Substitui, quando for aceite, o ponto 1 do ADR 0013 (convites sem prioridade) e responde ao «fluxo de convites» deixado em aberto no ADR 0005.

## Contexto

`club_members` só ganha linhas na criação do Clube, na transferência de propriedade e na concessão de `fixtures.manage`. Não há forma de juntar uma pessoa a um Clube.

## Decisão

1. **Papéis.** O convite atribui `member` (por omissão) ou `admin`.
2. **Quem gere.** O Dono convida, cancela e remove `admin` e `member`. Um administrador que não seja Dono faz o mesmo apenas com `member`. O Dono não pode ser removido.
3. **Destinatário.** O convite é nominal: só a conta com o email convidado, verificado, o aceita. Expira em 7 dias. Guarda-se apenas o hash do token.
4. **Entrega.** Email, com o link também disponível para copiar no momento da criação.
5. **Âmbito.** O convite só dá pertença ao Clube. Cargos de Equipa continuam no ecrã Staff (ADR 0006).

## Consequências

Aderir não dá acesso a plantel, pagamentos ou jogos de nenhuma Equipa. Remover uma pessoa corta de imediato o acesso ao Clube e as escritas competitivas; as suas Equipas continuam associadas.
