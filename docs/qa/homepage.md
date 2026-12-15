# Homepage do JogaBola · 14 de dezembro de 2026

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
