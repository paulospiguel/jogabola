# Perfil, Plantel, Staff e transferência de equipa · Arena V5

Validação local de 22 de dezembro de 2026. A [tarefa 11](../superpowers/plans/2026-11-26-team-staff-and-roster.md#task-11-final-qa) cobre a passagem entre o Perfil, o Plantel, o Staff e a titularidade da equipa. O [ADR 0006](../adr/0006-team-staff-and-roster.md) define os poderes de cada pessoa. O Perfil combina o cabeçalho da proposta A com fotografia ou iniciais. A personalização 3D foi descontinuada.

## Rondas

Em cada ronda, um revisor avaliou a interface e outro a lógica de negócio. As notas aplicam-se aos percursos abaixo. A execução em PostgreSQL e Chromium foi local. Os revisores analisaram o código e a evidência disponível em cada ronda.

| Ronda | UI | Negócio | Resultado da revisão |
| --- | ---: | ---: | --- |
| 1 | 8,4 | 8,5 | Corrigir o limite do plantel, a reconfiguração de cobranças, a criação da primeira equipa, o destino do Staff e a remoção de cargos. |
| 2 | 9,5 | 9,3 | Alinhar a equipa do cabeçalho com a página e rever as alterações simultâneas de titularidade, permissões e plano. |
| 3 | 9,7 | 10 | Metas atingidas. Separar as ações da equipa arquivada e ocultar o título de gestão vazio. |
| 4 | 9,8 | 10 | Corrigir o singular no resumo de um atleta e tornar a confirmação de transferência neutra. |
| 5 | 9,9 | 10 | Aprovação final. Pedido e aceitação na mesma equipa, com verificação dos dois perfis e da ligação por email. |

## Percursos no navegador

Usar contas e equipas fictícias num ambiente descartável. As rotas abaixo são caminhos da aplicação. Os dados de teste não são necessários em produção.

| Rota e estado inicial | Ação e resultado esperado |
| --- | --- |
| `/arena/profile` com conta completa | Editar o telefone, guardar, recarregar e reabrir o formulário. O campo mantém o valor. Com o fornecedor da bandeira indisponível, a bandeira local continua visível. |
| `/arena/profile/public` com página privada | Rever os dados, publicar e visitar `/players/[handle]` sem sessão. Confirmar que nome e dados desportivos ficam visíveis e que telefone, email e data de nascimento não aparecem. Ocultar, recarregar e voltar a abrir a ligação sem sessão. A página devolve 404. |
| `/arena/profile` sem equipas | Criar a primeira equipa. A pergunta sobre jogar sobrevive à atualização da página. Aceitar, recarregar e confirmar o papel de titular e atleta. |
| `/arena/profile` com quatro equipas de outros titulares | Abrir a criação de equipa no seletor. O formulário está disponível. O limite do plano incide sobre equipas ativas de que a própria pessoa é titular. |
| `/arena/profile` com duas equipas | Sair e voltar a entrar no plantel. Confirmar a mudança de três para dois atletas e o regresso a três. Noutra equipa, com um atleta e 24 convites, a tentativa de entrada mostra o limite e mantém o cargo. |
| `/arena/team?teamId=…` com outra equipa ativa | O cabeçalho identifica a equipa aberta. Ao escolher Staff, a sessão muda antes da navegação para `/arena/staff`. A legenda distingue gestão e consulta. A equipa arquivada mostra cobranças e reativação quando disponível, sem atalho para Staff. |
| `/arena/staff` com uma pessoa fora do plantel | Abrir a confirmação de remoção do cargo. O aviso explica a perda de acesso. Cancelar mantém a pessoa no Staff. |
| `/arena/team` → `/arena` → `/arena/profile` | Na União do Vale, selecionar uma atleta e escrever primeiro um nome incorreto. O envio só fica ativo com o nome correto. Abrir o pedido na conta destinatária e aceitar. A equipa passa para a nova titular, que continua atleta. A equipa desaparece da lista do antigo titular sem vínculo desportivo. |
| `/transfer/[token]` | No Futebol do Parque, pedir a transferência por email. Uma conta diferente vê os dados do convite ao abrir a ligação, mas a aceitação é recusada e permite mudar de conta. A conta correta aceita e recebe o aviso para rever os pagamentos. A titularidade não cria inscrição no plantel. |

O Chromium local cobriu larguras de 320, 390, 768, 820, 1280, 1366 e 1440 px, temas claro e escuro, movimento normal e reduzido. O aviso de lotação foi aberto a 320 px em PT, EN, ES e FR, sem deslocamento horizontal. O teste de email usou um recetor SMTP em loopback, sem reencaminhamento. A pré-visualização e o envio para fornecedores externos ficaram fora da validação.

## Persistência e concorrência

O [teste de integração](../../src/actions/__tests__/profile-staff.integration.test.ts) aplica as migrações numa base própria. As sessões são simuladas no Vitest. O ensaio no Chromium usou sessões locais do Better Auth. Não se guardam credenciais nem ligações privadas na evidência.

- A autoavaliação persiste. Um ano de nascimento isolado não desbloqueia a publicação. Uma alteração que retire a elegibilidade oculta a página. Recuperar a elegibilidade exige nova publicação explícita.
- Dois pedidos simultâneos para a última vaga criam apenas uma entrada. A repetição da adesão não duplica o registo de auditoria. As presenças confirmadas continuam no histórico após sair do plantel.
- A escrita espera pela conclusão da alteração em curso na equipa. O teste usa `pg_blocking_pids` para confirmar essa espera antes de concluir a transação. São abrangidas a mudança de titular, a saída do plantel antes de uma promoção, a revogação de Staff e a reconfiguração de cobranças.
- Uma criação e uma aceitação simultâneas usam a última vaga do plano uma única vez. A aceitação repetida pelo destinatário regista apenas uma mudança de titular.
- Com ou sem definições de pagamento anteriores, a transferência exige nova configuração pelo titular. Nos dois percursos de aceitação no navegador, o PostgreSQL confirmou a nova titularidade, zero cargos do antigo titular, uma aceitação, meios online desligados e o estado de numerário preservado.

## Reprodução técnica

Usar o [ambiente local](../development/local-setup.md), PostgreSQL descartável com suporte Unicode e uma base de testes migrada para a página de equipa. Definir `JOGABOLA_TEST_DATABASE_URL` para a base administrativa local com permissão de criar bases. Definir `DATABASE_URL` para a base descartável migrada em `127.0.0.1` e `TEAM_PAGE_DISPOSABLE=1` apenas nesse ambiente.

- `pnpm lint` passou com 11 avisos já existentes sobre imagens em `src/features/team-page`.
- `pnpm ts-check` passou.
- `pnpm test` passou com 1 236 testes em 129 ficheiros, sem omissões. Inclui os 11 novos casos em PostgreSQL.
- `pnpm build` terminou numa cópia isolada do código com as dependências locais. O Webpack assinalou a dependência dinâmica de `keyv` através de Ably.

Na primeira execução, a configuração `C` do PostgreSQL tratou «Á» e «á» como diferentes em `lower(name)`. O ensaio completo passou em PostgreSQL 16 com ICU `pt-PT` e UTF-8. A regra e o teste de unicidade do calendário foram mantidos. A configuração da produção não foi verificada. Não houve publicação, operações financeiras ou email externo.
