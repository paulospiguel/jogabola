# JogaBola Avatar Factory

A bancada vive neste diretório. As regras do [JogaBola](../../../AGENTS.md) continuam a aplicar-se. Mantém a configuração e as dependências próprias deste pacote isoladas da aplicação Arena.

- Antes de mudar IDs de módulos, materiais, morphs, eixos ou esqueleto, lê o [contrato técnico](README.md#contrato-dos-ativos) e atualiza o validador, o manifesto e o playground em conjunto. Incrementa a versão do contrato se a compatibilidade mudar.
- Antes de chamar um fornecedor, começa por `python3 -m factory build <manifesto> --dry-run`. Para um novo POST Meshy, exige autorização explícita para os créditos e acrescenta `--allow-paid` só para o lote autorizado. Mantém `MESHY_API_KEY` no ambiente do processo.
- Qualifica um ativo novo com Khronos, com o relatório local e no playground. Revê anatomia, deformação, encaixe e legibilidade do equipamento de frente, lado e costas antes de acrescentar novas referências.
- Mantém o ativo, o relatório e o manifesto de cada jogador de referência sincronizados. Modelos incompatíveis ficam em `.work/rejected/` e ativos tecnicamente válidos aguardam revisão artística.
