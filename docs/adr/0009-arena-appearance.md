# 9. Aparência da Arena por navegador

14 de dezembro de 2026 · Aceite para piloto

## Contexto

O layout, o provider e as variáveis globais impunham o modo escuro. É preciso testar outros níveis de iluminação sem alterar o site, o perfil público ou o cronómetro.

## Decisão

Usar o provider next-themes existente e uma preferência por navegador em `jogabola.arena.appearance`. Sistema segue o dispositivo. Claro e Escuro têm precedência. Sem acesso ao armazenamento, a escolha pode perder-se ao recarregar. Evitar sincronização com a conta e alterações ao esquema de dados.

O servidor interpreta `ARENA_THEME_MODE`. A lista de rotas em `src/lib/arena-theme.ts` delimita o piloto. A inicialização antes da hidratação aplica o atributo do tema no elemento raiz, incluindo os portais. A navegação reconcilia a classe e o atributo. Os restantes percursos mantêm o escuro.

1. `off` ou valor desconhecido mantém o escuro e preserva a preferência.
2. `prepare` marca com Escuro os navegadores que visitarem a aplicação sem escolha guardada. Usar antes de uma migração de utilizadores existentes.
3. `pilot` disponibiliza a escolha nas rotas elegíveis. Um navegador sem marca começa em Sistema. Usar num ambiente de teste isolado. O interruptor afeta todos os visitantes desse ambiente.

Para recuar, repor `off` e reiniciar a aplicação. O interruptor controla a aparência. Alterações independentes de comportamento e de conteúdo requerem reversão própria. Não identifica contas existentes em dispositivos novos. Não ampliar a lista sem validar os percursos conforme o [plano](../superpowers/plans/2026-12-14-arena-usabilidade-e-temas.md).

## Extensão visual de 14 de dezembro de 2026

O pedido de continuidade com a homepage substitui a limitação visual inicial. O site público, a autenticação, os perfis públicos e o cronómetro usam a paleta clara. Na Arena, nos eventos, nas transferências e na configuração inicial, o modo normal começa em Claro e respeita a escolha guardada de Claro, Escuro ou Sistema em todos os ecrãs. A escolha de aparência é independente da ativação dos percursos e da medição experimental do piloto.

Sem variável configurada, ou com o valor `standard`, aplica-se o modo normal. O modo `pilot` mantém o arranque em Sistema e os percursos experimentais originais. Os modos explícitos `off` e `prepare` mantêm o recuo para escuro nas rotas da aplicação. As páginas públicas continuam claras. Não alterar escolhas já guardadas.
