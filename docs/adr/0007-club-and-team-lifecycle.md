# 7. Ciclo de vida, propriedade, transferência e encerramento de Clubes e Equipas

Data: 2026-12-01

## Estado

Aceite. Complementa o [ADR 0004](0004-competitive-calendar.md), o [ADR 0005](0005-club-calendar-authorization.md) e o [ADR 0006](0006-team-staff-and-roster.md), substituindo a nota do ADR 0004 que permitia a eliminação definitiva em cascata de equipas com histórico ao apagar a conta do dono.

## Contexto

Com a introdução de Staff e transferência de propriedade de equipas (ADR 0006), o fluxo «Transferir equipa» ficou alojado em `/arena/staff`, misturando gestão de privilégios diários com decisões estruturais de propriedade e encerramento.

Ao mesmo tempo:
- Os **Clubes** (`clubs`) só tinham papéis `admin` e `member`, sem um **Dono único**, sem transferência de propriedade e sem encerramento controlado.
- Não existia uma ação de **eliminar ou arquivar** para Equipas nem para Clubes — e apagar uma Equipa diretamente em PostgreSQL disparava `ON DELETE CASCADE` sobre `fixtures`, `match_sessions`, `match_reservations` e `payments`, destruindo histórico competitivo e financeiro.
- Em [src/actions/account.actions.ts](../../src/actions/account.actions.ts), `deleteAccount` apagava `user` diretamente, disparando `ON DELETE CASCADE` via `teams.owner_id` e permitindo contornar qualquer proteção de histórico.

## Decisão

### 1. Separação de espaços de gestão e hierarquia sem «Organização» obrigatória

- Um utilizador pode gerir **Clubes** (gestão completa com épocas, adversários, calendário competitivo e 1 ou mais equipas/escalões internos) e **Equipas recreativas independentes** (`teams.club_id = null`, gestão simplificada) lado a lado, sem vínculo entre os dois.
- A relação é opcional: uma Equipa pertence a zero ou um Clube. Um Clube pode organizar uma única Equipa ou várias; pode ficar sem Equipas no ciclo de vida permitido. No fluxo atual, a criação de um Clube exige a associação da primeira Equipa elegível na mesma transação (ADR 0005), não a conversão ou duplicação dessa Equipa. Criar várias Equipas independentes não cria um Clube. Ações, propriedade e histórico de cada Equipa permanecem no seu próprio âmbito. Ver [especificação das jornadas](../superpowers/specs/2026-12-20-clubes-e-equipas-jornadas.md).
- **Não introduzimos** uma entidade obrigatória `Organização` acima de Clubes e Equipas. A conta do utilizador serve de ponto de entrada unificado para os seus Clubes e Equipas; uma camada `Organização` só será considerada como funcionalidade opcional num plano empresarial futuro.
- **Transferir equipa** sai de `/arena/staff`. `/arena/staff` foca-se exclusivamente em pessoas, cargos e privilégios.
- Cada entidade passa a ter o seu espaço próprio de gestão:
  - **Perfil / Definições da Equipa** (acessível a partir da equipa ativa, quer pertença a um clube quer seja independente): dados da equipa, **Transferir equipa** e **Eliminar / Arquivar equipa** (ações estruturais reservadas ao Dono da equipa).
  - **Perfil / Gestão do Clube** (em `/arena/club/[clubId]/settings`): dados do clube, **Transferir clube** e **Eliminar / Arquivar clube** (ações estruturais reservadas ao Dono do clube).

### 2. Dono único e transferência de propriedade no Clube

- `clubs` ganha `owner_id` (Dono único do Clube). Na migração, o dono inicial é `created_by` quando ainda existe e é membro, ou o `admin` mais antigo do clube.
- Só o **Dono do Clube** pode transferir o clube ou acionar eliminar/arquivar. Os restantes `admin` mantêm a gestão operacional de épocas, adversários e associações (ADR 0005).
- A **Transferência de clube** (`club_ownership_transfers`) segue exatamente o padrão do ADR 0006 para equipas:
  - Só o Dono do Clube pode iniciar; exige confirmação escrevendo o nome do clube.
  - Destinatário: membro do clube ou endereço de email; token com hash SHA-256 armazenado, validade de 7 dias, no máximo um pedido `pending` por clube e registo em log de auditoria.
  - Ao aceitar, o destinatário passa a `clubs.owner_id` e garante-se a sua presença como `admin` em `club_members`.

### 3. Política de encerramento em dois níveis (garantia para competições e histórico)

Tanto para **Equipas** como para **Clubes**, aplicar a mesma regra no servidor:

| Estado da entidade | Ação permitida | Comportamento |
| --- | --- | --- |
| **Vazia / sem histórico** | **Eliminar definitivamente** (hard-delete) | Requer confirmação forte (escrever o nome). Para **Equipa**: 0 `fixtures`, 0 `match_sessions` e 0 `payments`. Para **Clube**: 0 `teams` associadas e 0 `fixtures` (mantendo `ON DELETE RESTRICT`). |
| **Com histórico** | **Arquivar** (`archived_at`) — eliminação definitiva bloqueada | Marca `archived_at = now()`. Oculta das listas e seletores ativos, bloqueia novas mutações operacionais (convocatórias, jogos, staff, épocas, adversários) e mantém o registo acessível em modo só-leitura numa secção «Arquivados». |

Regras complementares do arquivo:
- **Reversível pelo Dono**: o Dono pode **desarquivar (reativar)** o Clube ou Equipa mais tarde, desde que respeite os limites de entidades ativas do seu plano. Enquanto arquivada, uma Equipa não conta para o limite de equipas ativas do plano.
- **Pré-condição operacional para arquivar Equipa**: bloqueia o arquivo enquanto existirem **convocatórias futuras ativas** (`scheduled` / `confirmed` com `starts_at > now()`) ou **pagamentos com comprovativo por validar (`TO_VALIDATE`)**, apresentando as contagens e atalhos para cancelar/fechar primeiro.
- **Autonomia ao arquivar Clube**: arquivar um Clube congela em só-leitura a camada competitiva do clube (épocas, adversários e novos `fixtures`), mas **não** arquiva automaticamente nem destrói as convocatórias recreativas das equipas associadas (cujo dono pode ser outra pessoa).
- **Competições futuras**: o calendário competitivo interno mantém-se no Clube (ADR 0004). Futuras competições/torneios externos poderão inscrever tanto equipas de clube como equipas recreativas; ambas ficam desde já protegidas pela regra de arquivo quando existir histórico.

### 4. Fecho da cascata em `deleteAccount`

- `teams.owner_id` e `clubs.owner_id` deixam de usar `ON DELETE CASCADE` e passam a `ON DELETE RESTRICT` (permitindo `owner_id` nulo apenas quando `archived_at IS NOT NULL`, por constraint `CHECK`, caso o dono de uma entidade já arquivada elimine a sua conta).
- `deleteAccount` verifica no servidor antes de eliminar `user`:
  - Se o utilizador for Dono de qualquer **Clube ativo** ou **Equipa ativa** (`archived_at IS NULL`), a eliminação da conta é **recusada** com código de erro explícito, instruindo a transferir a propriedade ou a encerrar (eliminar se vazio / arquivar se tiver histórico) esses espaços primeiro.
  - Em entidades **já arquivadas** (`archived_at IS NOT NULL`), `owner_id` é libertado (`NULL`) numa transação antes de apagar o utilizador, preservando intactos os jogos competitivos, estatísticas e registos financeiros.

## Alternativas consideradas

- **Introduzir `Organização` obrigatória acima de Clubes e Equipas (sem vínculo entre eles)**: rejeitada porque adiciona fricção no onboarding de equipas recreativas, cria uma camada extra de permissões, dificulta transferir um Clube sem expor as equipas pessoais do mesmo utilizador e impediria um Clube de gerir múltiplos escalões (Seniores, Sub-19).
- **Permitir hard-delete com `CASCADE` mesmo com histórico**: rejeitada porque apaga registos financeiros/comprovativos e corromperia estatísticas de atletas e futuras competições partilhadas entre clubes.
- **Manter apenas vários `admin` no Clube sem `owner_id`**: rejeitada porque gera conflitos de autoridade sobre quem pode transferir ou encerrar o clube.

## Consequências

- É necessária uma migração de base de dados para:
  1. `clubs.owner_id` (nullable apenas quando `archived_at IS NOT NULL`) + backfill a partir de `created_by` / primeiro `admin`.
  2. `clubs.archived_at` e `teams.archived_at` (`timestamptz`, nullable) + constraint `CHECK (owner_id IS NOT NULL OR archived_at IS NOT NULL)` em ambas as tabelas.
  3. Alteração das FKs `teams.owner_id` e `clubs.owner_id` para `ON DELETE RESTRICT`.
  4. Novas tabelas `club_ownership_transfers` e `club_audit_events` (ou equivalentes) para auditoria de transferência e arquivo do Clube.
- As leituras de equipas/clubes ativos (seletor de equipa, dashboard, contagem de limites de plano) passam a filtrar `archived_at IS NULL`, com uma vista dedicada para consultar/reativar arquivados.

## Verificação

- Confirmar que `/arena/staff` já não mostra o cartão de transferência de equipa e que o fluxo funciona no novo Perfil/Definições da Equipa.
- Testar eliminação definitiva de Equipa vazia e de Clube vazio (sucesso apenas com nome confirmado pelo Dono).
- Testar tentativa de eliminação definitiva de Equipa com convocatória/pagamento/jogo e de Clube com equipa/jogo (recusada no servidor; alternativa de Arquivar funcional).
- Testar bloqueio de arquivo de Equipa com convocatória futura ativa ou comprovativo `TO_VALIDATE`, e sucesso após regularização.
- Testar reativação de Equipa/Clube arquivado respeitando o limite de plano.
- Testar `deleteAccount` quando o utilizador é Dono de Equipa/Clube ativo (bloqueado) vs. apenas entidades arquivadas (permitido preservando histórico).
