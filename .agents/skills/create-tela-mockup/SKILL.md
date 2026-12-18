---
name: create-tela-mockup
description: >
  Usa esta skill quando o utilizador pedir aprovação visual antes de programar,
  comparar duas direções de design, escolher entre mockups ou validar um
  redesenho de ecrã do JogaBola. Conduz a entrevista, gera propostas 2K no
  Google AI Studio, espera pela aprovação explícita e compara a implementação
  com o mockup final. Não se aplica a uma simples auditoria ou correção técnica.
---

# Aprovação visual de um ecrã

Segue as etapas por ordem, uma de cada vez. Até à aprovação do mockup final, limita-te à leitura do contexto, à entrevista e ao trabalho visual no navegador. Não escrevas código, protótipos HTML/CSS, scripts ou testes, nem delegues implementação. Podes guardar as imagens originais para revisão.

Em cada pausa, mostra o que precisa de decisão e espera por uma resposta real. Não escolhas pelo utilizador. Para retomar, identifica na conversa o ecrã, o estado, a versão mostrada e a última decisão. Se faltar a imagem aprovada, pede-a antes de implementar. Uma aprovação vale apenas para o âmbito e a versão apresentados.

## 1. Pedido

Usa a descrição recebida. Se faltar o ecrã, pergunta «Que ecrã queres criar ou redesenhar e o que deve permitir fazer?» e espera. Exemplo de invocação:

> $create-tela-mockup Redesenha o Plantel para um capitão encontrar um jogador e convocá-lo no telemóvel.

Consulta AGENTS.md, o índice de planos, .agents/context/PRODUCT.md e .agents/context/DESIGN.md, a rota e os componentes existentes. Se disponível, usa Impeccable para avaliar hierarquia, identidade e legibilidade. A opinião de um agente nunca substitui a decisão do utilizador.

## 2. Entrevista

Faz **até cinco perguntas numa única ronda**. Adapta as seguintes ao que falta, sem repetir informação fornecida. Se o pedido já estiver completo, resume-o e pede confirmação nessa ronda.

1. Quem usa o ecrã, em que situação e em que aparelho ou dimensão de janela?
2. Que informação, ações, imagens e estado precisam de aparecer?
3. O que deve sobressair e que tarefa deve ser possível concluir primeiro?
4. Que ambiente visual, tema ou referências queres explorar?
5. O que queres evitar e o que tem de ficar como está?

**Pára e espera pelas respostas.** Não abras uma sessão de geração antes disso.

## 3. Duas propostas divergentes

Resume o objetivo, papel, conteúdo, ação principal, idioma, tema, estado e dimensões. Usa PT-PT no JogaBola salvo indicação expressa. Define a largura e altura da janela em píxeis CSS e a proporção correspondente. Mantém iguais o pedido, os dados de exemplo e o aparelho nas duas propostas.

Abre [Google AI Studio](https://aistudio.google.com/) **no navegador** com a sessão já iniciada do utilizador. Confirma no seletor que o modelo pedido, **Nano Banana 3**, está disponível e selecionado. Seleciona saída **2K** e a proporção do aparelho. Se faltar sessão, modelo, resolução, proporção ou quota, explica a limitação e espera por uma solução ou autorização explícita para uma alternativa. Não mudes de fornecedor, modelo ou formato por iniciativa própria. Não peças credenciais no chat. Usa dados fictícios e apenas referências autorizadas para envio ao serviço.

Gera **duas imagens separadas**. Planeia primeiro duas hipóteses para a mesma tarefa. Varia simultaneamente a estrutura, a ordem de leitura e a linguagem visual. Por exemplo, para uma convocatória, A pode partir de uma lista compacta centrada nas respostas em falta e B de uma composição de campo centrada nas posições disponíveis. Mantém em ambas a ação principal e todos os requisitos.

Adapta este pedido a cada direção e substitui os campos entre parênteses retos:

> Cria um único mockup frontal de [ecrã] para [público e situação], em 2K, proporção [largura:altura], [tema]. Mostra apenas a interface, de margem a margem, sem moldura do aparelho nem notas de apresentação. O primeiro olhar deve encontrar [prioridade]. Estrutura [composição]. Ordem de leitura [sequência]. Ambiente [direção artística]. Usa estes textos exatos em [idioma] e estes dados [conteúdo]. Inclui [ações e recursos]. Preserva [identidade e restrições]. Evita [exclusões]. Texto nítido e legível à escala do aparelho.

Descarrega os originais. Verifica resolução, proporção, texto, alinhamento, contraste, identidade e diferenças entre propostas. Regenera a que falhar. Guarda versões distintas, por exemplo A-v1 e B-v1.

## 4. Escolha visual

Mostra as duas imagens na conversa, lado a lado quando possível, com acesso aos originais. Escreve **uma linha por proposta** a explicar a aposta e pergunta «Preferes A, B, uma combinação ou outra direção?».

**Pára e espera.** Se o utilizador pedir outro caminho, volta à geração e apresenta a nova comparação. Se combinar elementos, regista quais pertencem a cada proposta. Uma preferência por A ou B ainda não aprova a imagem final.

## 5. Mockup final

Gera no mesmo modelo uma imagem final 2K com as escolhas feitas, anexando as propostas relevantes como referência. Confere o resultado e mostra o original identificado pela versão, com as dimensões, tema e estado. Pergunta «Aprovas esta versão para implementação?».

**Pára até haver aprovação explícita desta imagem.** Se houver alterações, gera outra versão e volta a mostrá-la. Conserva a versão aprovada sem a substituir. Ela é o contrato visual. Se uma limitação funcional ou de acessibilidade exigir uma diferença visível, explica-a e volta a obter aprovação da solução.

## 6. Implementação

Só agora aplica o fluxo de implementação do projeto e a skill dev-coder. Usa a proporção entre as dimensões reais da imagem e a janela CSS para medir os elementos. Reproduz estrutura, proporções, margens, alinhamentos, espaçamento, cores, tipografia, textos e estados. Mantém controlos funcionais e acessíveis, dados dinâmicos e traduções do projeto. Não uses o mockup como fundo da página.

Reutiliza recursos existentes que correspondam ao contrato. Para cada ilustração, ícone ou estado visual em falta, anexa o **mockup final aprovado** ao Nano Banana 3 no Google AI Studio e pede o recurso isolado, no tamanho e formato de uso, com transparência quando necessária. Não recortes nem amplies partes do mockup para as usar como arte. Implementa o texto e os controlos de cada estado como interface real.

## 7. Conferência e entrega

1. Abre o resultado no navegador. Reproduz a janela CSS, tema, idioma, dados, posição de deslocamento e estado aprovados. Aguarda fontes, imagens, dados e fim das transições.
2. Ajusta a escala de captura para obter exatamente a largura e altura em píxeis do original 2K. Confirma as dimensões dos dois ficheiros. Não estiques a imagem nem alteres o original para ocultar diferenças.
3. Compara lado a lado à escala real e por sobreposição. Verifica primeiro as grandes áreas e depois quebras de linha, pesos, ícones, recortes das fotografias, contrastes e estados. Corrige o código e repete a captura até não detetares diferenças percetíveis. Se houver um bloqueio, identifica-o e não declares equivalência.
4. Testa a ação principal, teclado, larguras adjacentes e temas relevantes. Executa as verificações de AGENTS.md.
5. Entrega o **mockup aprovado e a captura final lado a lado**, com ligações aos originais, dimensões e uma lista de diferenças residuais. Se não encontrares nenhuma, escreve «Sem diferenças visíveis detetadas». Distingue sempre o que foi verificado do que ficou por testar.
