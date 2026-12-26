# Homepage do JogaBola

A [etapa 3 de Clube e Equipa](clubes-e-equipas-etapa-3.md) atualiza a entrada da V5 e substitui a prancheta da página inicial pela demonstração interativa do Secretário IA. As verificações anteriores ficam como referência.

A [etapa 4](clubes-e-equipas-etapa-4.md) passa a demonstração completa para `/ai-secretary`. As ligações a `/ai` e `/ia` nos registos históricos continuam válidas por redirecionamento permanente.

## V5 · Oito páginas complementares

| Ronda | UI | Negócio | Resultado da revisão |
| --- | ---: | ---: | --- |
| 1 | 9,0 | 8,8 | Rever a comparação de preços, índices legais, recortes, envio do formulário e acesso à Arena |
| 2 | 9,6 | 10 | Aprovada a composição. A primeira medição da paralaxe revelou que a fotografia não se deslocava |
| 3 | 9,7 | 10 | Confirmados os movimentos, o cabeçalho com resposta rápida da sessão e a ligação à proposta Campeão |

### Como repetir

1. Abrir `/pricing`, `/ai`, `/roadmap`, `/waitlist`, `/contact`, `/privacy`, `/terms` e `/disclaimer`. Comparar com os mockups a 390 px, repetir a 820 e 1440 px. Para a primeira visita, verificar também os botões com o aviso de cookies aberto. A grelha em Chromium cobriu as oito páginas e a página inicial em quatro idiomas e 12 larguras de 320 a 1920 px, sem excesso horizontal.
2. Em Planos, trocar de mensal para anual com Enter. Verificar os totais e limites, a lista geral e o pedido de proposta com assunto preenchido. Com o acesso limitado, os botões de entrada da página inicial e do plano gratuito devem levar visitantes sem acesso à lista. Com acesso aberto devem levar visitantes sem sessão à autenticação.
3. Na lista, testar a validação do email, a recuperação de uma falha e o foco na confirmação. Sem JavaScript, os campos e a submissão devem ficar desativados. A simulação de sessão sem autorização deve mostrar a opção de terminar sessão e impedir o ciclo de regresso à Arena.
4. No menu móvel, abrir o exemplo do Secretário. Na privacidade, testar a navegação por teclado para a segunda secção, o regresso ao topo e as preferências de cookies.
5. A 390 px, verificar o passe, a remoção do canvas após a animação e a ausência do passe animado com movimento reduzido. Em Planos, a paralaxe deslocou a fotografia 10,14 e 20,54 px com a página a 160 e 240 px do topo. Repetir a abertura com uma resposta de sessão imediata. Cinco ciclos pelas oito páginas terminaram sem erros de hidratação.

As classificações referem-se à revisão por dois agentes. A sessão autenticada e as respostas da inscrição foram simuladas no navegador. Não se testaram credenciais reais, escrita no Notion, validade jurídica dos textos ou conversão. A compilação local e a verificação de tipos passaram. O Vitest registou 1 143 testes aprovados e 18 ignorados. Mantêm-se 11 avisos de lint em `src/features/team-page` e um aviso de compilação em `keyv` através de Ably.

## V5 · Dentro do jogo · 21 de dezembro de 2026

Esta revisão abrange a página inicial pública. A Arena e as páginas de destino conservam os seus percursos. As verificações de 14 de dezembro mais abaixo documentam a versão anterior.

### Como repetir

1. Abrir `/` em sessão anónima com armazenamento limpo. Verificar a demonstração, a primeira convocatória, a ação gratuita e os limites com o aviso de cookies aberto. Repetir a 320 × 640, 390 × 844, 820 × 1180, 1024 × 844, 1280 × 720 e 1440 × 900. Verificar o menu em francês antes e depois dos 1280 px.
2. Rejeitar os cookies, abrir a demonstração com Enter, confirmar a reprodução no idioma escolhido e fechar com Escape. O foco deve regressar ao botão. Reabrir as preferências pelo rodapé.
3. Expandir os dez convocados. Conferir os oito confirmados e os dois sem resposta. Alternar entre custos (48 € divididos por oito), plantel e convocatória. O exemplo do Secretário deve pedir esclarecimento perante a resposta ambígua, sem enviar mensagens.
4. Abrir os planos pelo menu móvel, verificar a âncora abaixo do cabeçalho, a rotação da bola ao deslocar a página e a abertura das perguntas frequentes. Com movimento reduzido, verificar a fotografia sem paralaxe e a bola estática.
5. Repetir em português, inglês, espanhol e francês. No Chromium local, a quarta ronda cobriu 13 larguras entre 320 e 1920 px sem deslocamento horizontal. Nas cinco dimensões de computador verificadas com alturas entre 720 e 1080 px, o aviso deixou livres a ação inicial e os limites. Pode sobrepor-se ao início da secção seguinte.

### Evidência e limites

| Ronda | UI | Negócio | Observação |
| --- | ---: | ---: | --- |
| 1 | 8,9 | 9,1 | Ajustes na abertura móvel, plantel, custos e permissões |
| 2 | 9,5 | 10 | Aprovação nas dimensões revistas |
| 3 | 9,2 | 10 | Aviso sobre o conteúdo da primeira visita em computador |
| 4 | 9,5 | 10 | Correção revista em português e francês |

As notas são avaliações independentes da interface e da proposta de produto. A conversão e o percurso autenticado ficam por medir. Os quatro vídeos em `public/video` duram dez segundos e usam os componentes de criação, bilhete e plantel com dados fictícios em isolamento. Nenhuma convocatória foi publicada.

## Histórico · 14 de dezembro de 2026

[Plano e sequência de implementação](../superpowers/plans/2026-12-14-homepage.md)

## Resultados locais

Chromium com sessão anónima, compilação Next de produção e pedidos externos bloqueados pelo navegador. Medições em píxeis CSS com a página em português, a partir do topo até ao primeiro título da secção de produto.

| Ecrã | Altura anterior | Altura final | Título do produto | Deslocamento horizontal |
| --- | ---: | ---: | ---: | --- |
| 320 × 640 | Sem referência | 6414 | 605 | Nenhum |
| 390 × 844 | 9766 | 5814 | 594, antes 3743 | Nenhum |
| 1440 × 900 | 5955 | 5172 | 774 | Nenhum |

A 390 px a redução foi de 40,5%. A 320 px a altura ultrapassa a meta indicativa de 6000 px. Mantiveram-se o texto legível e os alvos de toque. Com o aviso aberto a 320 px, os dois botões de abertura ficam visíveis e os limites gratuitos ficam parcialmente cobertos até deslocar a página ou fechar o aviso.

## Verificações para repetir

1. Abrir a página com armazenamento limpo. Verificar os botões com aviso aberto, rejeitar cookies e reabrir preferências no rodapé. Repetir com movimento reduzido no telemóvel e movimento normal no computador.
2. Abrir a demonstração, avançar, fechar com Escape e verificar o regresso do foco. Reabrir com Enter, confirmar o reinício no primeiro passo e concluir os três passos.
3. Alternar entre convocatória e plantel, capitães e clubes. Confirmar o estado pressionado e abrir e fechar o rascunho do Secretário. A demonstração não envia mensagens.
4. A 390 px abrir os planos pelo menu móvel. O título ficou a 136 px do topo. As rotas /ia, /pricing, /contact?plan=champion, /waitlist e /auth devolveram HTTP 200. A página /ia usa também o fecho comercial partilhado.
5. Repetir a abertura a 390 px em inglês, espanhol e francês. Nenhum excesso de largura. Testes de contrato cobrem as sete secções, chaves e parâmetros nas quatro línguas.
6. Contraste calculado em cores sólidas. Verde #087a48 sobre #f5f8f5 atingiu 5,05 para 1. Texto #496456 sobre #f8faf8 atingiu 6,18 para 1. Texto #deeee6 sobre #103c2d atingiu 10,24 para 1. Estes pares não cobrem todas as imagens e estados.

Biome passou em 786 ficheiros. TypeScript passou. Vitest registou 1060 testes com sucesso e 17 ignorados. Next compilou com um aviso de dependência dinâmica em keyv através de Ably. Executaram-se os binários locais equivalentes aos scripts do projeto porque o pnpm não conseguiu validar a assinatura no registo. Revisão independente de código dos seletores, ligações e traduções.

## Após publicação autorizada

Medir por dispositivo a proporção de visitantes que criam equipa, publicam a primeira convocatória e recebem a primeira confirmação de outro atleta. Comparar períodos equivalentes e separar o interesse no piloto dos registos gratuitos. Respeitar o consentimento. Não houve publicação, teste com conta real, validação em campo ao sol ou medição de conversão. Fotografias de clientes e testemunhos ficam dependentes de autorização.

Durante o teste local, o servidor registou um erro de escrita na base de dados da autenticação. O HTTP 200 confirma apenas a abertura de /auth. A criação de conta e a entrada na Arena continuam por validar num ambiente com base de dados operacional.

## Revisão posterior da paleta clara

A revisão visual substituiu as faixas escuras por uma paleta clara comum. As medições de altura e de contraste acima referem-se à versão anterior. Em localhost:3000, com Chromium configurado para modo escuro, a 320, 390 e 1440 px, os fundos das sete secções e do rodapé foram branco, #f5f8f5 ou #eaf3eb. O diálogo da demonstração usou #102e22 sobre #f5f8f5. Verificaram-se o menu móvel, os idiomas, o aviso de cookies e a separação da página /ia. Mesmo simulando o atributo escuro da Arena, a abertura manteve #f5f8f5. Biome e TypeScript passaram, com 1061 testes aprovados e 17 ignorados.

## Extensão às restantes páginas · 14 de dezembro

A paleta clara passou a abranger todo o site, incluindo /ia. Esta revisão substitui a separação visual anterior. A aparência da aplicação segue o [ADR 0009](../adr/0009-arena-appearance.md). A preferência e as funcionalidades experimentais têm controlos independentes.

- Em Chromium com o sistema escuro e sem sessão, verificaram-se a home, IA, planos, contactos, lista de espera, evolução, termos, privacidade, aviso legal, cronómetro, torneio, autenticação e página inexistente a 390 e 1440 px. As páginas públicas mantiveram o fundo base #f5f8f5.
- A 320 px verificaram-se também os cartões anuais, o painel de criação do cronómetro, a IA, a lista de espera e as páginas informativas. Corrigiram-se cortes nos contactos e no cabeçalho de torneio e repetiu-se a verificação local.
- Na página de um evento inexistente, Claro e ausência de escolha abriram em claro. Escuro e Sistema com o dispositivo escuro abriram em escuro. A página de planos manteve-se clara nos quatro casos e a preferência guardada foi preservada.
- O servidor de desenvolvimento emitiu um erro de medição temporal de AthleteEventPage no cenário 404. Na compilação de produção local o erro não se repetiu. A compilação registou o aviso de keyv através de Ably. Os últimos ajustes de classes de contactos e torneios foram verificados no servidor de desenvolvimento.
- A Arena redirecionou a sessão anónima para /auth. As vistas privadas, os estados com dados reais de clubes, os resultados de pagamentos e os perfis com identificadores válidos continuam sem validação visual autenticada. Não foram efetuadas operações de escrita na aplicação.

## Arena · 15 de dezembro

- Componente ArenaDashboard isolado com modelo de apresentação real, equipa fictícia sem eventos, integrações simuladas e CSS de produção. A 390 px, nos temas claro e escuro, o documento ocupou 390 px e os atalhos Staff, Cronómetro, Jogador e Evento mediram 44 px de altura cada.
- Verificação visual limitada ao painel isolado. A sessão local anónima redirecionou para /auth. Falta validar a navegação autenticada, a leitura do QR num dispositivo e os fluxos de pagamento com dados de teste.
- Biome, TypeScript e compilação de produção com webpack passaram. Vitest registou 1 079 testes aprovados e 17 ignorados.
