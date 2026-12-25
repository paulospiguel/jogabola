# Autenticação e entrada na Arena · Proposta A

## Resultado

| Ronda | UI | Negócio | Verificação |
| --- | ---: | ---: | --- |
| 1 | 9,1 | 9,5 | Largura do código, legibilidade do cartão de atleta, final do passo 3 e erros de validação |
| 2 | 9,6 | 10 | Correções revistas com novas capturas e testes de integração |
| 3 | 9,7 | 10 | Erro no primeiro passo e traduções da Arena do atleta revistas |

As notas são as avaliações dos dois agentes revisores. A primeira ronda exigiu correções. As duas rondas seguintes ultrapassaram o limiar de UI de 9,3 e atingiram 10 em negócio.

A [revisão da etapa D](arena-usabilidade/etapa-d.md) atualiza a escolha de papel, os objetivos e a recuperação de falhas no onboarding. As notas acima pertencem à proposta A original.

## Percurso verificado

1. Abrir `/auth` ou `/auth?mode=register`. A entrada privilegia o email. O registo distingue a utilização de uma chave de acesso existente.
2. Confirmar o código. Um código inválido conserva os dígitos para correção. A expiração e o esgotamento das tentativas limpam os dígitos. O bloqueio respeita o tempo comunicado pelo servidor.
3. Escolher gerir ou jogar. A falha de gravação mantém a escolha e permite tentar de novo. Depois de gravar, recarregar a página retoma o passo 2.
4. Escolher até três objetivos. Ao voltar atrás, as respostas de cada papel ficam separadas durante a sessão do formulário.
5. Preencher o contexto opcional. A pesquisa de nacionalidade aceita texto sem acentos. Equipa, Clube e indecisão são intenções. As permissões de acesso continuam a ser verificadas separadamente.
6. Guardar e entrar na Arena ou saltar nos passos 2 e 3. Saltar conclui a entrada sem guardar o questionário. O regresso a `/onboarding` depois da conclusão redireciona para a Arena.

## Evidências e limites

- Chromium com ecrãs de 320 a 1440 px, temas claro e escuro, movimento normal e reduzido. O ensaio A07 reduz a área visível para simular o teclado. Não houve ensaio em teclado nativo de um telemóvel.
- Verificação de largura nos três passos e no registo em português, inglês, espanhol e francês. Na chegada à Arena, o atleta sem equipa usa as traduções de `profilePage.dashboard` e `arenaSelfAssessment`.
- PostgreSQL temporário, Better Auth e contas fictícias. O ambiente de desenvolvimento entregou o código localmente. Confirmou-se a gravação da preferência Clube com três objetivos e nacionalidade, bem como a ausência de questionário depois de saltar. A repetição da entrada por chave de acesso usou um autenticador virtual do Chromium em localhost.
- As respostas de código inválido, expirado, bloqueado, tentativas esgotadas e falhas de gravação foram simuladas no navegador. O vídeo junta uma demonstração de email e código fictícios ao percurso gravado de uma conta de teste autenticada.
- Na pré-visualização com a configuração habitual, o pedido automático do desafio da chave de acesso devolveu HTTP 500 com ECONNRESET. No ambiente isolado, o registo e a autenticação WebAuthn devolveram HTTP 200. Fica por verificar a ligação do ambiente habitual, o Google, a entrega externa de email e a biometria num dispositivo físico.
- Compilação de produção local e verificação de tipos concluídas. O lint terminou com 11 avisos em `src/features/team-page`. A compilação assinalou o aviso de dependência dinâmica em Keyv através de Ably. A bateria de testes teve 1157 aprovações e 18 testes ignorados.

## Como ler o pacote de revisão

Na pasta `pares`, cada imagem apresenta o mockup aprovado à esquerda e a aplicação à direita. A07 compara o desenho do teclado com o espaço disponível para o formulário. As capturas individuais indicam a largura em píxeis no início do nome.
