# Páginas públicas por equipa — conceito e avaliação técnica

Data: 2026-11-30 · Estado: proposta para decisão (nada implementado)

## 1. Resumo

Cada equipa passa a ter uma página pública própria, em `minha-equipa.jogabola.app`, e no plano pago pode usar um domínio próprio (`fcamigosdobairro.pt`). Hipótese: a página é o primeiro contacto do JogaBola com quem **não** é capitão (adeptos, famílias, adversários, jogadores novos) e cada partilha no WhatsApp traz equipas novas. É o único ponto do produto virado para fora, por isso pode ser motor de aquisição. Mas é uma hipótese: ninguém nos disse ainda que quer isto.

Recomendação em três linhas:
- Construir primeiro por **caminho** (`/t/[slug]`) e ligar o subdomínio como camada de rewrite em cima. O código da página é o mesmo e o risco de DNS fica isolado.
- Lançar o piloto com **5 equipas** a 3 semanas, página mínima (próximo jogo, últimos jogos, plantel opt-in, botão partilhar).
- Domínio personalizado só depois de haver sinal (partilhas e pedidos), e só no plano pago.

## 2. O que sabemos e o que assumimos

Sabemos (lido no repositório):
- `teams.slug` já existe e é único (`src/db/schema/teams.ts`), mas é livre (quem cria a equipa escolhe) e nunca foi pensado como etiqueta DNS.
- `src/proxy.ts` já existe (Next 16) e deixa tudo passar. É o sítio natural para o rewrite por host.
- Alojamento na Vercel (README). Auth Better Auth, sem domínio de cookie partilhado.
- O idioma vem de um cookie `NEXT_LOCALE` (`getUserLocale`), lido em `src/i18n/request.ts`. Ler cookies torna a rota dinâmica, o que não serve para páginas públicas em cache.
- **Não há resultado de jogo persistido.** Nem `match_sessions` nem `fixtures` têm golos ou resultado, e não existe tabela de Relatório de Jogo. A classificação só existe no motor de torneios do timer (cliente). Logo, "resultados" e "classificação" na página dependem de trabalho de produto que ainda não existe.
- `teams.category`, `location`, `homeGround`, `description` existem. Logótipo e cores de equipa: não encontrei campo.
- Planos já definidos (`src/constants/plans.ts`): free, basic 4,99, amateur 9,99, pro 24,99, champion sob contacto.

Assumimos (por validar):
- Capitães querem uma página e vão partilhá-la.
- Pessoas fora da equipa abrem estes links e isso converte em equipas novas.
- Equipas pagam por domínio próprio. Sinal fraco: amadores raramente têm domínio. Pode ser melhor vender o subdomínio "bonito" e o selo removido do que o domínio próprio.
- A Vercel aguenta wildcard e domínios personalizados ao nosso volume e custo (ver 4.2).

## 3. Produto: o que a página mostra

### Público por defeito (equipa publicada)
- Nome, emblema, cores, localidade (concelho), categoria, descrição curta.
- Próximo jogo: data, hora, local. Botão "Adicionar ao calendário" e "Partilhar no WhatsApp".
- Últimos jogos com resultado (quando existir, ver 5.5).
- Plantel **só de quem aceitou**: nome próprio ou alcunha, posição, número. Foto opcional.
- Estatísticas coletivas (jogos, vitórias, golos). Melhor marcador só com opt-in.
- Calendário da época, e classificação quando a equipa estiver num clube/competição com jogos e resultados (ADR 0004).
- CTA: "Seguir esta equipa" e "Pedir para entrar" (link para `jogabola.app`, ver 4.1). Rodapé "Feito com JogaBola".

### Privado, sempre (sem opção de publicar)
Emails e telefones, cobranças, rachas, multas, comprovativos, quem faltou ou pagou, ratings individuais, chat de evento, convidados, dados de staff, e morada exata fora do campo de jogo. A página nunca pode funcionar como "tabela de devedores".

### RGPD e menores (Portugal) — a validar com advogado
- Publicar nome e foto de uma pessoa é tratamento de dados. Base prática: **consentimento de cada atleta**, não decisão do capitão por todos. Fica registado (quem, quando, o quê).
- Não guardamos data de nascimento, por isso não sabemos quem é menor. Regra proposta: equipas com categoria jovem (`sub-*`, formação) **não** mostram plantel nem fotos. Mais seguro do que tentar adivinhar idades. A idade de consentimento digital em Portugal é 13 anos pela Lei 58/2019, mas isto precisa de confirmação jurídica.
- Quem publica é o dono da equipa; o JogaBola fornece a ferramenta. Quem é o responsável pelo tratamento tem de ficar escrito nos termos e na política de privacidade.
- Direito ao apagamento: botão "retirar-me da página" para o atleta, efeito imediato (revalidação de cache).
- Pesquisa: por omissão `noindex`. A equipa ativa "aparecer no Google" com aviso. Protege os atletas no piloto e reduz risco; custa SEO. Decisão 5.3.

### Grátis vs pago (proposta)
| | Grátis | Pago (a partir de Básico?) |
|---|---|---|
| Subdomínio `equipa.jogabola.app` | sim | sim, e renomeável |
| Conteúdo base | sim | sim |
| Selo "Feito com JogaBola" | obrigatório | removível |
| Cartão de partilha (OG) | genérico | personalizado com emblema e último resultado |
| Domínio próprio | não | sim (Amador+?) |
| Histórico de épocas e estatísticas completas | última época | tudo |

Princípio já no AGENTS: privacidade e isolamento nunca são upsell. Também aqui: o controlo do que é público é igual em todos os planos.

### Mobile-first
Quem abre o link vem do WhatsApp, num telemóvel, de pé. Topo com emblema, nome, próximo jogo numa linha e dois botões (Partilhar, Seguir) acima da dobra. Resto em blocos curtos com `stagger` suave. Desktop: duas colunas (jogos à esquerda, plantel e classificação à direita), não uma coluna esticada. Segue o DESIGN.md: stroke icons, 44px, contraste AA, sem emoji (exceto 🏆). Tema da equipa (2 cores) mas sempre dentro de limites de contraste automáticos, senão há páginas ilegíveis.

## 4. Abordagem técnica (Next.js 16)

### 4.1 Arquitetura
- Rota pública `src/app/(sites)/t/[slug]/...` (server components, sem sessão, sem cookies). Funciona logo por `jogabola.app/t/<slug>`.
- `src/proxy.ts` lê `Host`. Se for `<slug>.jogabola.app` (slug válido, não reservado) faz `NextResponse.rewrite` para `/t/<slug>/<resto>`. Se for um host registado em `team_domains` e verificado, igual. Todo o resto passa como hoje. O matcher atual já apanha estes pedidos.
- Toda a **escrita** continua em `jogabola.app` (login, seguir, pedir entrada). A página é só leitura. Assim a sessão não precisa de partilhar cookie com subdomínios: manter o cookie do Better Auth **sem** `Domain=.jogabola.app`. É uma decisão de segurança importante: conteúdo escrito por utilizadores num subdomínio nunca deve poder tocar na sessão do app.
- Cabeçalhos: o `X-Frame-Options: DENY` global mantém-se. Sem HTML livre do utilizador na página (só texto escapado) para evitar XSS.
- Dados: query única por equipa (`getPublicTeamPage(slug)`) que devolve só campos permitidos (lista branca, nunca `select *`), com a flag de consentimento aplicada no servidor.
- Cache: `unstable_cache`/`use cache` com tag `team:<id>`; as Server Actions que mudam jogos, plantel ou consentimento fazem `revalidateTag`. Hoje só fazem `revalidatePath("/arena","layout")`, que não chega aqui.

### 4.2 Subdomínios, DNS e certificados
- DNS wildcard `*.jogabola.app` para a Vercel. **A verificar:** a Vercel só emite certificado wildcard automaticamente se o domínio usar os nameservers da Vercel (desafio DNS-01). Se o `jogabola.app` estiver noutro DNS, ou se muda de nameservers, ou se usa um certificado wildcard próprio. Isto decide-se em 1 hora, mas tem de ser confirmado antes de prometer datas.
- Qual domínio-raiz? O código usa `jogabola.app` (emails, base) mas o suporte usa `suporte@jogabola.pt`. Para o Brasil, `.app` é neutro; `.pt` não. Recomendo `.app` (preload HSTS, só HTTPS, bom).
- Nome de equipa em DNS: 1 a 63 caracteres, `a-z0-9-`, sem hífen no início/fim, sem `xn--`. Novo campo `teams.public_slug` (nullable, opt-in), **não** reutilizar `teams.slug` (valores atuais livres, sem garantias).
- Nomes reservados: `www app api admin auth login mail email smtp status docs blog help suporte support ajuda static cdn assets dev staging test pricing roadmap waitlist contact terms privacy` e afins, mais lista de marcas (clubes profissionais: `benfica`, `sporting`, `porto`, `fcporto`, `braga`...) e palavrões. Uma equipa amadora chamada "Benfica" é risco de imitação: reservar, e criar processo de denúncia/retirada rápido.
- Renomear: o slug antigo fica 30 dias a fazer 301 para o novo, depois liberta. Evita links partidos no WhatsApp e evita squatting rotativo.
- Cada equipa só tem 1 slug ativo; limite de 1 mudança por mês.

### 4.3 Domínio personalizado (fase 2)
- Tabela `team_domains` (`team_id`, `hostname` único, `status`: pending / verified / active / failed / removed, `verification_token`, datas).
- Fluxo: dono escreve `www.fcamigos.pt`; mostramos o registo CNAME a criar (para `cname.jogabola.app`) e um TXT de prova; verificamos por DNS; só depois chamamos a API de domínios da Vercel para o adicionar ao projeto (certificado automático via Let's Encrypt). Suportar só subdomínio (`www.`) no início: o apex precisa de registos A e é a maior fonte de tickets de suporte.
- Canónico: com domínio ativo, o subdomínio JogaBola passa a 308 para o domínio próprio. Se o plano lapsar: 30 dias de aviso, depois o domínio é removido da Vercel e passa a redirecionar o utilizador para o subdomínio. Registos a apontar para nós sem estarem no projeto são vetor de domain takeover, por isso a remoção tem de ser automática e testada.
- **A verificar:** limites do número de domínios por projeto no nosso plano Vercel e custo. Alternativa se crescer: Cloudflare for SaaS ou Caddy com TLS on-demand. Não decidir agora.

### 4.4 SEO e partilha
- `generateMetadata` por equipa com `metadataBase` do host certo, `title`, `description`, `alternates.canonical` e `hreflang`.
- Imagem Open Graph por equipa com `opengraph-image.tsx` (`next/og`, 1200x630, pouco peso): emblema, nome, próximo jogo ou último resultado. O WhatsApp faz cache agressivo da imagem; o URL da imagem tem de incluir versão (hash do estado) para refrescar.
- `sitemap.ts` e `robots.ts` dependentes do host; `noindex` por omissão (ver 3).
- JSON-LD `SportsTeam` só quando a equipa permitir indexação.

### 4.5 i18n (pt, en, es, fr)
- O fluxo atual lê cookie → página dinâmica. Para páginas públicas em cache: o idioma não pode vir de cookie. Proposta: idioma por omissão da equipa (`public_locale`, pt) e sufixo `/en`, `/es`, `/fr` opcional; o `proxy` escolhe com `Accept-Language` só na primeira visita e redireciona. A rota `(sites)` fornece o seu próprio `NextIntlClientProvider` com o locale explícito e chama `getTranslations({ locale, namespace })`, sem tocar em cookies.
- Novo namespace `publicTeam` nos 4 ficheiros de tradução, com paridade (regra do AGENTS). Conteúdo escrito pelo capitão (descrição) não se traduz.

## 5. Decisões que só o Paulo pode tomar

**5.1 Domínio-raiz dos subdomínios** — DECIDIDO: jogabola.app.
- (a) `jogabola.app` — recomendado: já é a base do produto e dos emails, funciona no Brasil.
- (b) `jogabola.pt` — mais "português", mas fecha a porta ao Brasil.
- (c) domínio novo só para páginas de equipa — isola risco de reputação, custa mais e dilui a marca.

**5.2 Quem controla a publicação** — DECIDIDO: cada atleta consente por link.
- (a) Dono publica e cada atleta consente a sua presença — recomendado: respeita o RGPD e dá-nos um registo.
- (b) Só o dono decide tudo — mais simples, mas risco legal e de queixas.

**5.3 Indexação nos motores de pesquisa** — DECIDIDO: noindex até a equipa ativar.
- (a) `noindex` até a equipa ativar — recomendado no piloto.
- (b) indexável por omissão — melhor para SEO local, pior para privacidade; avaliar depois do piloto e com parecer jurídico.

**5.4 Mínimo para ser "pago"** — DECIDIDO: subdomínio grátis; domínio próprio e remoção do selo a partir de Amador.
- (a) Subdomínio grátis, domínio próprio + selo removível a partir de Amador — recomendado, mas a validar com o teste.
- (b) Domínio próprio a partir do Básico (4,99) — mais aquisição, menos margem.
- (c) Página toda grátis e só o selo é pago — mais crescimento, mais difícil monetizar.

**5.5 Resultados e classificação** — DECIDIDO: incluir Relatório de Jogo mínimo antes do piloto.
Hoje não há resultado persistido. Opções: (a) incluir "Relatório de Jogo" simples (resultado + marcadores) como pré-requisito do piloto — recomendado, porque uma página sem resultados não dá vontade de partilhar; (b) lançar só com próximo jogo e plantel e acrescentar resultados depois.

## 6. Esforço, riscos e teste

### Esforço (ordem de grandeza, 1 dev, a validar)
| Bloco | Estimativa |
|---|---|
| Página por caminho, consulta pública, consentimentos, cache e tags | 1,5 a 2 semanas |
| Proxy por subdomínio, wildcard DNS/SSL, nomes reservados, slug público e redirecionamentos | 3 a 5 dias |
| Open Graph + metadata + sitemap/robots | 2 a 3 dias |
| i18n (4 idiomas) + testes + QA mobile | 3 a 4 dias |
| Relatório de Jogo mínimo (se opção 5.5a) | 1 a 1,5 semanas, é o maior fator de incerteza |
| Domínio personalizado (verificação DNS, Vercel API, ciclo de vida) | 1,5 a 2 semanas |

Piloto (sem domínio personalizado): cerca de 3 a 4 semanas com Relatório de Jogo, 2 sem ele. São estimativas minhas sem ter medido velocidade da equipa.

### Riscos
- **RGPD / menores / fotos**: mitigado por consentimento por atleta, sem plantel em equipas jovens, `noindex`. Precisa de parecer jurídico antes do lançamento público.
- **Imitação de clubes e conteúdo ofensivo**: lista reservada, denúncia e retirada rápida (admin pode despublicar).
- **Domain takeover e cookies**: cookie sem `Domain` partilhado, página só de leitura, remoção automática de domínios.
- **Dependência do fornecedor**: wildcard e domínios personalizados na Vercel; limites e custos por confirmar.
- **Página vazia**: sem resultados/jogos, a página não é partilhável. Define o critério de "publicável" (ex.: pelo menos 1 jogo marcado).
- **Spam / páginas de equipas falsas para SEO**: `noindex` por omissão ajuda, e limitar a 1 página por equipa.

### Teste mais simples (5 páginas piloto)
1. Escolher 5 capitães ativos de equipas diferentes (ideal: 2 com jogos competitivos).
2. Página mínima, por subdomínio, `noindex`, consentimento de cada atleta recolhido por link.
3. Durante 4 semanas medir: página publicada em menos de 5 min, partilhas (botão), visitas únicas por jogo, visitantes que tocam em "Seguir/Pedir para entrar", e **quantos visitantes novos criam conta ou equipa**. Perguntar ao capitão se voltou a usar a página no jogo seguinte.
4. Sinal para avançar: 4 em 5 partilham 2 vezes ou mais, e pelo menos 1 equipa nova ou pedido de entrada atribuível. Sinal para parar: capitães publicam e não partilham.
5. Antes do domínio personalizado, perguntar a quem partilhou se pagaria por ele (e quanto). Pode fazer-se um botão "Quero domínio próprio" e contar cliques, sem construir nada.

## 7. Ângulos não óbvios
- **Página do atleta** (em vez de só da equipa) é o que faz as pessoas partilharem: "o meu golo, a minha época". Pode ser o verdadeiro motor, mas agrava o tema RGPD.
- **Página de convocatória pública** (já existem links de convidados) pode ser a porta mais barata: reutilizar `/event/[id]` com o mesmo cartão OG.
- **Diretório local** ("equipas em Seixal") é consequência natural se houver indexação, mas também risco de moderação.
- **Adversários**: a página de um clube mostra o próximo jogo e o adversário, o adversário recebe convite para reclamar a sua página. É crescimento viral mais forte do que o selo.

## 8. Próximos passos (se avançarmos)
1. Paulo decide 5.1 a 5.5.
2. ADR "Páginas públicas de equipa" (hospedagem, slug público, consentimento, cookies) e atualizar `CONTEXT.md` (novos termos: Página pública, Slug público).
3. Plano em `docs/superpowers/plans/` seguindo o fluxo Superpowers.
4. Parecer jurídico curto sobre consentimento e menores antes de abrir fora do piloto.

## 9. Perfil mínimo do atleta (decidido em 2026-11-30)

Pedido pelo Paulo: pedir pouca informação, sem fazer o atleta desistir, o suficiente para ter um perfil mínimo.

Campos, por ordem de pedido:
1. **Ano de nascimento** (seletor de 1 toque, sem dia nem mês). Serve a regra dos menores e os escalões. Opção "prefiro não dizer": a conta fica fora das páginas públicas. Não se guarda idade, porque apodrece.
2. **Nickname** (opcional no início, pedido antes da primeira página pública). Na página pública mostra-se o nickname por omissão, nunca o nome completo, a não ser que o atleta escolha o contrário.
3. **Posição preferida** (1 toque).
4. **Consentimento** para aparecer na página pública (ver 5.2).

Quando pedir: ao confirmar presença ou aceitar um convite, nunca no registo. Convidados sem conta não são obrigados a responder. Medir a taxa de conclusão e cortar se cair.

Pendente: parecer jurídico sobre o ano de nascimento como dado pessoal de menores.
