# Clube e Equipa · Etapa 3 da página inicial

23 de dezembro de 2026 · Validação local em `develop` a partir de `d83c55a6`. Esta revisão cobre a página inicial e a passagem para a Arena. As outras páginas públicas seguem na etapa 4 do [plano](../superpowers/plans/2026-12-20-clubes-e-equipas.md).

## Uma convocatória, duas formas de organizar

A primeira convocatória e o vídeo de quinta-feira vêm antes da escolha entre Equipa e Clube. A ação principal continua direta. As perguntas frequentes explicam a associação opcional, o histórico, os limites e a separação de permissões. Os preços e limites gratuitos continuam ligados a `src/constants/plans.ts`.

| Situação observada em Chromium | Resultado |
| --- | --- |
| Visitante com [acesso limitado](clubes-e-equipas/etapa-3/acesso-limitado.jpg) | Equipa e Clube ficam informativos. A entrada principal, os [planos](clubes-e-equipas/etapa-3/planos-limitados.jpg) na oferta gratuita e a ação final apontam para `/waitlist`. As ligações do Secretário abriram a lista geral e `/ai`. |
| Visitante com acesso aberto | A opção Equipa ou Clube passa por `/auth` com um destino local. O código de acesso chegou ao Mailpit isolado. Após entrar, o passo 1 ficou sem função pré-selecionada. |
| Capitão ou treinador | No passo 3 surge a sugestão de [Equipa](clubes-e-equipas/etapa-3/intencao-equipa.jpg) ou [Clube](clubes-e-equipas/etapa-3/intencao-clube.jpg). Foi possível trocar a escolha. Um valor desconhecido ou uma intenção duplicada deixou as opções por selecionar. |
| Atleta vindo de «Giro um clube» | O passo 3 mostrou o contexto de atleta, sem intenção de gestão selecionada. |
| Nova conta sem equipa, ao guardar Clube | `/arena?start=management` ofereceu criar a primeira equipa ou sair. A pessoa mantém o controlo da associação. |
| Conta com onboarding concluído | Equipa abriu `/arena`. Clube abriu `/arena/club?choose=1`. Não houve nova autenticação nem alteração de permissões. |

O servidor resolve a sessão antes de interpretar a intenção. Só aceita `team` ou `club` e condiciona a segunda opção ao calendário de clubes. A ocultação de Clube com a funcionalidade desativada foi revista no código.

## Secretário IA em ação

Em [telemóvel](clubes-e-equipas/etapa-3/secretario-m.jpg), [tablet](clubes-e-equipas/etapa-3/secretario-t.jpg) e [computador](clubes-e-equipas/etapa-3/secretario-d.jpg), a pessoa pode experimentar três respostas do Tiago depois do exemplo de quinta-feira. Ver também a [versão inglesa](clubes-e-equipas/etapa-3/secretary-en.jpg).

| Resposta simulada | Presenças | Rascunho |
| --- | --- | --- |
| Talvez chegue tarde. | 8 de 10 | Esclarecer se o Tiago vem e quando chega. |
| [Contem comigo!](clubes-e-equipas/etapa-3/confirma.jpg) | 9 de 10 | Perguntar apenas ao André. |
| [Sem resposta](clubes-e-equipas/etapa-3/revisao.jpg) | 8 de 10 | Perguntar ao Tiago e ao André. |

A simulação usa cenários fictícios locais. A escolha altera o resultado e a mensagem. «Rever» abre a edição, Escape cancela e «Concluir» guarda o rascunho na memória do componente para essa resposta. Confirmados o retorno do foco, a alternância entre respostas e a ausência de pedidos de escrita durante esta sequência. Não há chamadas a um modelo, envios ao plantel ou persistência do texto. A lista de espera é geral e não garante o piloto.

## Evidência e alcance

- Chromium em PT, EN, ES e FR, incluindo larguras de 320, 390, 820 e 1440 px, sem deslocamento horizontal do documento. A 390 × 844, a página PT com o aviso fechado mediu 5 970 px. O produto começa aos 759 px. A 1440 × 900, a página mediu 4 637 px. Na primeira visita a 320 × 640, os limites gratuitos ficaram acima do aviso nos quatro idiomas.
- A 640 × 320, o título mantém pelo menos 24 px. Nesse formato baixo, a ação principal requer deslocamento com o aviso aberto. O teclado permite selecionar respostas e rever a mensagem. A preferência de movimento reduzido desativou as animações na secção.
- A 1440 × 900, ao deslocar a secção 328 px, a fotografia do estádio moveu-se 12,8 px em relação ao conteúdo. A troca de resposta ativou a rotação da bola e a propagação do sinal. As seis ações visíveis mediram entre 44 e 61 px de altura.
- Contraste calculado entre o verde do título e o fundo claro de 5,04 para 1, entre o texto e a resposta selecionada de 12,34 para 1 e entre o texto branco e o botão principal de 5,40 para 1. Estas medições cobrem as combinações indicadas.
- Dois revisores independentes avaliaram o código e as capturas. Na primeira ronda, UI 9,5/10 e negócio 9,6/10. Foram corrigidos o título em paisagem, o cabeçalho dos planos limitados e as referências a clubes na navegação e nos metadados com a funcionalidade desligada. Na segunda ronda, já com o novo Secretário, UI 9,8/10 e negócio 10/10. A conversão real fica para a etapa 6.

## Verificação técnica

Biome passou nos 24 ficheiros de código e traduções alterados. O TypeScript passou. Na revisão final, a marca de seleção do onboarding passou a desacelerar sem ressalto em 320 ms. O Impeccable confirmou a correção. A exclusão de `broken-image` fica limitada a `hero-section.tsx` após verificação no navegador das duas imagens fornecidas por `getImageProps`.

O Biome global manteve 13 avisos anteriores em `src/app/(mobile)/(protected)/arena/_components/arena-home.css` (909), `src/components/arena/team-badge.tsx` (23) e em `src/features/team-page/` nos ficheiros `content.tsx` (82, 163, 229), `media.tsx` (72), `navigation.tsx` (65), `section-view.tsx` (66, 88, 295), `site.tsx` (104, 175) e `sponsor-rail.tsx` (21).

A compilação de produção local usou Docker, PostgreSQL e Mailpit isolados, com duas contas fictícias. Permanece o aviso do Webpack em `keyv` na cadeia de dependências de Ably. A verificação desta etapa não incluiu a bateria Vitest, publicação, envio de dados a serviços externos nem validação com clubes reais.
