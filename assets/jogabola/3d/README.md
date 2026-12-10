# JogaBola Avatar Factory

Bancada local de produção 3D para o JogaBola. Quatro jogadores baseados nas fichas PNG fornecidas demonstram a importação, o equipamento modular, o rig humanoide, os morphs e a personalização em Three.js. Cada jogador inclui um GLB autónomo, um manifesto, um relatório e nove PNG transparentes.

## Iniciar no macOS

Requer Node 24, pnpm 11.5.0, Python 3.11+ e Blender 4.5 LTS. O instalador pode descarregar o Blender oficial, verificar o SHA-256 e instalá-lo em `.tools/`. Usa `BLENDER_BIN` para indicar outro executável.

```sh
cd assets/jogabola/3d
./scripts/install.sh --blender --browser
pnpm dev
```

Abre o endereço apresentado pelo Vite e escolhe **JB-001**, **JB-002**, **JB-003** ou **JB-004**. Roda o jogador com o rato ou com toque. Usa **Descarregar GLB** para guardar o modelo selecionado. Usa **Frente** e **Costas** para testar os detalhes, **Animar** para o clip de demonstração e o painel para alterar o equipamento. O emblema carregado é desenhado no browser. A bancada usa PT-PT por predefinição e aceita `?lang=en`, `?lang=es` e `?lang=fr`.

```sh
python3 -m factory doctor
python3 -m factory build reference/jb-001.json --dry-run
python3 -m factory build reference/jb-001.json
python3 -m factory build reference/jb-002.json reference/jb-003.json reference/jb-004.json
pnpm check
pnpm test
pnpm build
```

Por predefinição são produzidas oito vistas a 45°. Usa `--views 12` para intervalos de 30°. Para um lote, passa vários manifestos ao mesmo comando. O processo continua se um jogador falhar e devolve código diferente de zero se existir pelo menos uma falha. Para testes num Chromium já instalado, define `AVATAR_CHROMIUM_BIN`.

## Fornecedores e cache

| Fornecedor | Entradas |
| --- | --- |
| `local-import` | O PNG de referência e um `source` GLB existente. É o fornecedor dos quatro jogadores incluídos. |
| `local-command` | Um comando local de confiança em `command`, como lista de argumentos, e a versão do ambiente/modelo em `providerVersion`. O executor acrescenta o caminho do PNG e o caminho de saída temporário. Pode invocar um wrapper TRELLIS que escreva um GLB. |
| `meshy` | Um PNG de referência, `MESHY_API_KEY` no ambiente e autorização explícita para gerar. As opções foram configuradas para GLB com PBR e pose A. |

Usa um manifesto semelhante a [reference/jb-001.json](reference/jb-001.json). O perfil `football-reference` usa bases Quaternius compatíveis, equipamento ajustado à topologia e parâmetros de aparência revistos a partir de cada ficha. Para uma malha nova omite `profile` ou usa `import`. Os caminhos são relativos ao manifesto. Define `sourceForward` no espaço Blender depois da importação glTF, com Z para cima. Aceita `-Y`, `+Y`, `+X` e `-X`. O valor por defeito é `+Y`. Customiza a altura com `heightMeters`.

A chave do cache depende do PNG, fornecedor, opções, versão e GLB local quando aplicável. O cache fica em `.cache/`. A repetição recupera um GLB validado ou retoma a tarefa Meshy identificada no cache. Em caso de resposta ambígua ao criar uma tarefa Meshy, consulta o painel e acrescenta `existingMeshyTask` com o ID correspondente ao manifesto. Usa `--allow-paid` apenas para uma geração nova autorizada. Mantém o cache enquanto existirem tarefas em curso.

A adaptabilidade do fornecedor TRELLIS foi prevista através do comando local. A instalação e execução de um backend TRELLIS em Apple Silicon dependem da distribuição escolhida. O Meshy usa a [API oficial Image to 3D](https://docs.meshy.ai/en/api/image-to-3d).

## Contrato dos ativos

- **Coordenadas.** Blender em metros, Z para cima, frente canónica −Y. GLB em metros, +Y para cima, +Z para a frente. Origem centrada junto às solas na pose de referência.
- **Rig e módulos.** Segue [rig.json](rig.json). Cada nó de malha inclui `extras.avatarModule`. Os módulos skinned partilham as articulações identificadas pelo contrato e têm UV, normais, pesos normalizados e material metallic-roughness. Módulos fixos podem ter 100% de peso no osso de montagem. Preserva ordem de vértices e topologia sempre que existam morphs. Para novo equipamento, prova encaixe no bind pose e nas poses do clip antes de o aprovar.
- **Equipamento.** Os slots `Skin`, `Jersey`, `Shorts`, `Socks` e `Boots` têm nomes estáveis. Os quatro materiais de remate terminam em `Trim` e podem ser recoloridos em conjunto. A textura da camisola reserva a metade esquerda às zonas frontais e a direita às traseiras. Mantém os decalques fora das costuras e revê-os no jogador. Os morphs `BodyBuild` e `JawWidth` estão disponíveis nos quatro jogadores.
- **Retarget.** Opcionalmente indica `animation` (GLB com ação ativa) e `boneMap` (JSON do nome do osso destino para o nome na fonte). A rotina coze rotações em pose local a 30 fps. A revisão do clip deve confirmar a pose de repouso, as orientações articulares e o contacto com o chão. Translações do root, IK e adaptação entre proporções estão por validar.
- **Otimização.** O glTF Transform limita texturas a 2048 px e deduplica recursos sem fundir módulos. O relatório mede triângulos, primitivas, bytes, dimensões, texturas, morphs e clips. A referência de orçamento é 20–40 mil triângulos e até 3 MB. Abaixo de 1 MB é aceitável se a qualidade o permitir.
- **Entrega.** `avatar.glb`, `thumbnail.png` e as vistas `turntable/*.png` acompanham `manifest.json` e `quality.json`. A validação Khronos e os gates estruturais determinam se o GLB fica disponível em `playground/public/assets/<id>/` com estado `needs-art-review` ou segue para `.work/rejected/<id>/` como `incompatible`.

A malha base de um fornecedor de imagem requer revisão de anatomia, retopologia, segmentação, unwrap, skinning, fitting e deformação. O perfil `import` preserva os dados compatíveis já preparados num GLB. A geração automática de um rig com qualidade de produção para uma malha arbitrária fica fora desta primeira prova.

## Referências incluídas

| ID | Ficha PNG | Modelo GLB |
| --- | --- | --- |
| JB-001 | [Cabelo ondulado](reference/jb-001.png) | [Descarregar](playground/public/assets/jb-001/avatar.glb) |
| JB-002 | [Cabelo encaracolado](reference/jb-002.png) | [Descarregar](playground/public/assets/jb-002/avatar.glb) |
| JB-003 | [Rabo de cavalo](reference/jb-003.png) | [Descarregar](playground/public/assets/jb-003/avatar.glb) |
| JB-004 | [Tranças](reference/jb-004.png) | [Descarregar](playground/public/assets/jb-004/avatar.glb) |

As imagens guiam a escolha de bases masculinas e femininas, os tons de pele, os penteados, pequenos ajustes de proporções e o equipamento preto com remates verde-lima. As bases anatómicas e as bases de cabelo vêm de **Universal Base Characters [Standard]**, de Quaternius, sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). O equipamento, os caracóis, o rabo de cavalo e as tranças são geometria criada no Blender. [Fonte original](https://quaternius.com/packs/universalbasecharacters.html)

### Usar num projeto Three.js

Os GLB incluem geometria, materiais, texturas, rig, morphs e o clip `KitIdle`. Serve o ficheiro por HTTP e usa `GLTFLoader` para carregar `gltf.scene`. Se precisares de criar várias instâncias animadas do mesmo jogador, usa `SkeletonUtils.clone`. O [renderer do playground](playground/src/Avatar.tsx) mostra como aplicar animação, cores e morphs. O nome, o número e o emblema são desenhados numa textura no browser. O botão de download entrega o GLB de origem.

### Limitações dos quatro jogadores

As malhas são aproximações estilizadas, com rostos derivados das bases e detalhes simplificados. A fidelidade fotográfica, as quedas do tecido, as chuteiras de alta fidelidade e a deformação em movimentos de jogo exigem revisão artística. Os módulos são nós skinned dentro de cada GLB. A distribuição por GLBs independentes e o encaixe entre bases diferentes ficam por validar. A cobertura inclui bases masculinas e femininas com quatro combinações de aparência. A expansão para mais corpos e feições, barba, luvas e outros acessórios de jogo fica aberta. A validação de browser usa Chromium em desktop e em mobile emulado.
