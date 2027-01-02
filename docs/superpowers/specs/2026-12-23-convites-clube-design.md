# Convites para o Clube

Data: 2026-12-23 · Decisão: [ADR 0015](../../adr/0015-club-invitations.md) (proposto)

## Objetivo

Um Clube passa a poder ter várias pessoas: o Dono ou um administrador convida por email, a pessoa aceita, e passa a constar da lista de pessoas do Clube.

## Fora de âmbito

Mudar o papel de quem já é membro (remove-se e convida-se de novo), sair do Clube por iniciativa própria, cargos de Equipa no convite, limites por plano.

## Percursos

1. **Convidar** — Definições do Clube → «Pessoas» → «Convidar». Email e papel. Um administrador que não é Dono não vê a escolha de papel. No fim: confirmação e «Copiar link».
2. **Aceitar** — `/club-invite/[token]`. Sem sessão, vai a `/auth?next=…` e volta. Mostra Clube, quem convidou, papel e validade, com «Aceitar» e «Recusar».
3. **Convite recebido na app** — aparece em `/arena/club`, como as transferências recebidas.
4. **Pendentes** — lista com email, papel e validade; «Cancelar» e «Novo link» (gera outro token, renova os 7 dias, invalida o anterior e reenvia o email).
5. **Remover** — folha de confirmação que diz o que a pessoa perde.

## Dados

Tabela `club_invitations`: `id`, `club_id`, `invited_by`, `to_email` (minúsculas, sem espaços), `role`, `token_hash` (único), `status` (`pending`, `accepted`, `cancelled`, `expired`), `expires_at`, `created_at`, `resolved_at`. Índice único parcial em (`club_id`, `to_email`) para `pending`.

`club_audit_events` ganha `invitation_sent`, `invitation_cancelled`, `invitation_accepted`, `invitation_expired`, `member_removed`.

## Regras no servidor

- Tudo passa por transação com a linha do Clube bloqueada; o papel de quem age é lido nessa transação.
- Clube arquivado: não convida, não aceita, não remove (`CLUB_ARCHIVED`).
- Erros: `ALREADY_MEMBER`, `INVITE_ALREADY_PENDING`, `INVITE_LIMIT` (20 pendentes por Clube), `CANNOT_INVITE_SELF`, `RECIPIENT_NOT_ELIGIBLE`, `INVITE_NOT_FOUND`, `INVITE_NOT_FOR_YOU`, `EMAIL_NOT_VERIFIED`, `INVITE_EXPIRED`, `FORBIDDEN`.
- Ao aceitar, quem convidou tem de continuar a poder atribuir aquele papel; caso contrário, `INVITE_NOT_FOUND`.
- Aceitar duas vezes é sucesso sem efeito. Quem entretanto já é membro mantém o papel que tem.
- Falha no email não anula o convite: a resposta diz que não foi enviado e mostra o link.
- O convite não revela se o email tem conta. A lista de pessoas, só visível ao Dono e administradores, mostra nome e papel.
- Eliminar uma conta apaga os convites dirigidos ao seu email.

## Interface

Textos nos quatro idiomas, alvos de 44 px, telemóvel e computador, temas claro e escuro. Estados vazio, a carregar e de erro.

## Verificação

Testes de integração por regra acima, incluindo concorrência (dois aceites, cancelar contra aceitar) e outro Clube. Percurso no browser com Mailpit: convidar, aceitar com conta nova e existente, recusar, remover.
