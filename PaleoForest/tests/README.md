# tests/

[PaleoForest 2.6.0](../README.md) · 2026-12-28 · [Español](#español) · [English](#english) · [Português](#português)

## Español

Ejecuta cada comando desde la raíz de PaleoForest con Node.js 18 o posterior. Las pruebas cargan los scripts con una ventana simulada y no requieren paquetes externos.

| Comando | Qué comprueba |
|---|---|
| `node tests/catalogue.cjs` | Las 71 fichas, las 83 combinaciones de fila y matriz y los 7.043 rótulos de las 34 matrices al importar TNT y NEXUS. |
| `node tests/trees.cjs` | Cada selección tiene datos y al menos un árbol. Las hojas coinciden con las filas de la matriz y el taxón elegido aparece una sola vez por árbol. Al excluir los consensos deben quedar 2.407 árboles de análisis, contando cada conjunto una sola vez. |
| `node tests/numeric-audit.cjs --completa` | Contrasta los puntajes con un cálculo independiente de Sankoff en todos los árboles, incluidos los consensos y el de referencia. |
| `node tools/calcular.cjs pelagornis-musser` | La búsqueda TBR sin restricciones con 10 réplicas y semilla 1 recupera tres árboles de 2.850 pasos. |
| `node tests/characters.cjs` | Descripciones, estados de los taxones y conservación de caracteres al exportar y reimportar TNT. |
| `node tests/nexus-labels.cjs` | Etiquetas y celdas al exportar y reimportar NEXUS. |
| `node tests/chile-ages.cjs` | Aplicación de edades de referencia a los taxones y conservación de las edades existentes. |
| `node tools/auditar.cjs` | Revisa celdas y códigos sin definición, cobertura por fila y edades. Con `--exportar` regenera `FILAS_260.tsv`, `COBERTURA_260.tsv` y `ESTADOS_260.tsv`. |
| `node tests/imports.cjs` | Lectura de matrices, árboles y edades, equivalencia entre TNT y Newick, parsimonia, distancias Robinson-Foulds, agrupamiento, pesos y entradas inválidas. |
| `node tests/mesquite.cjs` | Intercambio entre NEXUS, TNT y Newick, polimorfismos, configuración de caracteres y errores de formato. |

Para verificar los puntajes y la unicidad de las topologías almacenadas, ejecuta `node tools/calcular.cjs goeppertella --solo-verificar`. También puedes usar las claves `lyreidus` y `homocopris`. Omite `--solo-verificar` para repetir una búsqueda y comparar sus topologías con las guardadas. Consulta las [notas de cada matriz](../examples/README.md) para interpretar los resultados.

### Comprobaciones manuales en el navegador

1. Abre `index.html` y comprueba que haya 71 fichas. **Registro fósil** debe mostrar 64 y **Arqueozoología**, siete. Vuelve a **Todos los grupos**, busca **Algarrobo** y abre *Belonostomus*. Pulsa **Ver árboles** y localiza el pez resaltado antes de ejecutar un análisis.
2. En la ficha de *Aristonectes*, usa **Matriz y ejemplar**. Elige el adulto de Otero et al. (2014) y después el juvenil `SGO_PV_260`. La cobertura debe cambiar de 58 a 38 caracteres de 90. Ambos deben mostrar 54 árboles.
3. Abre la matriz de *Goeppertella*. Pulsa un nombre con ficha y otro sin ella. Comprueba que la ficha o el resumen de fila se puedan leer sin modificar la matriz. Usa el lápiz para editar el taxón y cancela el cambio.
4. Abre *Pelagornis chilensis*. En **Matriz y ejemplar**, elige primero Field et al. (2020) y luego Musser y Clarke (2024). Verifica que la primera opción muestre un árbol y la segunda, tres. En esta última, abre **Ver árbol depositado** y comprueba que `MorphWWilaru` aparezca por separado y quede fuera del análisis. Comprueba 161 de 297 y 269 de 719 caracteres con datos, respectivamente. La segunda matriz tiene 715 columnas activas y el código 3 del carácter 424 carece de definición verificada. El árbol depositado debe puntuar 2.853 pasos.
5. En **Historial**, abre la versión 2.6.0. Compara las 7 fichas nuevas con la [distribución de las ilustraciones](../assets/README.md). Cambia de idioma y repite la prueba.
6. Comprueba los datos de *Megatherium medinae* (25 de 34, 300 árboles) y *Domeykodactylus ceciliae* (30 de 220, 50 árboles). Alterna las dos matrices de *Caraguatypotherium* y verifica 32 de 33 en Croft y 31 de 32 en Flynn.

## English

Run each command from the PaleoForest root with Node.js 18 or later. The tests load scripts with a simulated window and require no external packages.

| Command | What it checks |
|---|---|
| `node tests/catalogue.cjs` | All 71 profiles, 83 combinations of row and matrix and 7,043 labels across 34 matrices on TNT and NEXUS import. |
| `node tests/trees.cjs` | Each selection has scores and at least one tree. Tips match matrix rows and each tree contains the selected taxon exactly once. Excluding consensus trees leaves 2,407 trees for analysis, counting each dataset once. |
| `node tests/numeric-audit.cjs --completa` | Checks every tree score against an independent Sankoff calculation, including consensus and reference trees. |
| `node tools/calcular.cjs pelagornis-musser` | An unconstrained TBR search with 10 replicates and seed 1 recovers three trees of 2,850 steps. |
| `node tests/characters.cjs` | Character descriptions, taxon states and TNT round trips. |
| `node tests/nexus-labels.cjs` | Labels and cells across NEXUS round trips. |
| `node tests/chile-ages.cjs` | Application of reference ages and preservation of existing ages. |
| `node tools/auditar.cjs` | Checks cells, undefined state codes, row coverage and ages. With `--exportar` it regenerates `FILAS_260.tsv`, `COBERTURA_260.tsv` and `ESTADOS_260.tsv`. |
| `node tests/imports.cjs` | Matrix, tree and age readers, TNT and Newick equivalence, parsimony, Robinson-Foulds distances, clustering, weights and invalid inputs. |
| `node tests/mesquite.cjs` | Exchange across NEXUS, TNT and Newick, polymorphisms, character settings and format errors. |

Run `node tools/calcular.cjs goeppertella --solo-verificar` to check stored scores and topology uniqueness. You can also use `lyreidus` and `homocopris`. Omit `--solo-verificar` to rerun a search and compare its topologies with the stored trees. See the [matrix notes](../examples/README.md) to interpret the results.

### Manual browser checks

1. Open `index.html` and check for 71 profiles. **Fossil record** should return 64 and **Zooarchaeology** should return seven. Select **All groups**, search for **Algarrobo** and open *Belonostomus*. Select **View trees** and find the highlighted fish before running an analysis.
2. Open *Aristonectes*. Under **Matrix and specimen**, select the adult from Otero et al. (2014) and then the juvenile `SGO_PV_260`. Coverage should change from 58 to 38 characters out of 90. Both should show 54 trees.
3. Open the *Goeppertella* matrix. Click a name with a profile and one without. Check that reading the profile or row summary leaves the matrix unchanged. Use the pencil to edit a taxon and cancel the change.
4. Open *Pelagornis chilensis*. Under **Matrix and specimen**, select Field et al. (2020), then Musser and Clarke (2024). Check for one tree in the first option and three in the second. In the second option, click **View deposited tree** and check that `MorphWWilaru` appears separately and stays out of the analysis. Check for 161 of 297 and 269 of 719 characters scored, respectively. The second matrix has 715 active columns and no verified definition for state 3 of character 424. The deposited tree should score 2,853 steps.
5. In **History**, expand version 2.6.0. Compare the 7 additions with the [illustration layout](../assets/README.md). Switch languages and repeat.
6. Check *Megatherium medinae* (25 of 34, 300 trees) and *Domeykodactylus ceciliae* (30 of 220, 50 trees). Switch between the two *Caraguatypotherium* matrices and confirm 32 of 33 in Croft and 31 of 32 in Flynn.

## Português

Execute os comandos na raiz do PaleoForest com Node.js 18 ou posterior. Os testes usam uma janela simulada e dispensam pacotes externos.

| Comando | O que verifica |
|---|---|
| `node tests/catalogue.cjs` | As 71 fichas, as 83 combinações de linha e matriz e os 7.043 rótulos das 34 matrizes ao importar TNT e NEXUS. |
| `node tests/trees.cjs` | Cada opção tem dados e pelo menos uma árvore. As folhas correspondem às linhas da matriz e cada árvore inclui o táxon escolhido uma única vez. Excluindo os consensos e contando cada conjunto uma vez, restam 2.407 árvores para análise. |
| `node tests/numeric-audit.cjs --completa` | Confere as pontuações de todas as árvores com um cálculo independente de Sankoff, incluindo os consensos e a árvore de referência. |
| `node tools/calcular.cjs pelagornis-musser` | A busca TBR sem restrições com 10 réplicas e semente 1 resulta em três árvores de 2.850 passos. |
| `node tests/characters.cjs` | Descrições, estados de cada táxon e preservação dos caracteres ao exportar e reimportar TNT. |
| `node tests/nexus-labels.cjs` | Rótulos e células ao exportar e reimportar NEXUS. |
| `node tests/chile-ages.cjs` | Idades de referência e preservação das idades existentes. |
| `node tools/auditar.cjs` | Verifica células, códigos de estado sem definição, cobertura por linha e idades. Com `--exportar` regenera `FILAS_260.tsv`, `COBERTURA_260.tsv` e `ESTADOS_260.tsv`. |
| `node tests/imports.cjs` | Leitura de matrizes, árvores e idades, equivalência entre TNT e Newick, parcimônia, distâncias Robinson–Foulds, agrupamento, pesos e entradas inválidas. |
| `node tests/mesquite.cjs` | Intercâmbio entre NEXUS, TNT e Newick, polimorfismos, configurações dos caracteres e erros de formato. |

Execute `node tools/calcular.cjs goeppertella --solo-verificar` para conferir as pontuações e a unicidade das topologias salvas. Também é possível usar `lyreidus` e `homocopris`. Omita `--solo-verificar` para repetir a busca e comparar as topologias. Consulte as [notas de cada matriz](../examples/README.md) para interpretar os resultados.

### Verificações manuais no navegador

1. Abra `index.html` e confira se há 71 fichas. **Registro fóssil** deve mostrar 64 e **Zooarqueologia**, sete. Selecione **Todos os grupos**, pesquise **Algarrobo** e abra *Belonostomus*. Selecione **Ver árvores** e localize o peixe destacado antes de executar uma análise.
2. Abra *Aristonectes*. Em **Matriz e exemplar**, selecione o adulto de Otero et al. (2014) e depois o juvenil `SGO_PV_260`. A cobertura deve mudar de 58 para 38 caracteres de 90. Ambos devem mostrar 54 árvores.
3. Abra a matriz de *Goeppertella*. Clique em um nome com ficha e em outro sem ficha. Verifique se a leitura da ficha ou do resumo da linha mantém a matriz intacta. Use o lápis para editar um táxon e cancele a edição.
4. Abra *Pelagornis chilensis*. Em **Matriz e exemplar**, selecione Field et al. (2020) e depois Musser e Clarke (2024). Confira se há uma árvore na primeira opção e três na segunda. Nesta última, clique em **Ver árvore depositada** e verifique se `MorphWWilaru` aparece em separado e fica fora da análise. Confira se há 161 de 297 e 269 de 719 caracteres com dados, respectivamente. A segunda matriz tem 715 colunas ativas e o estado 3 do caractere 424 não tem definição verificada. A árvore depositada deve ter 2.853 passos.
5. Em **Histórico**, abra a versão 2.6.0. Compare as 7 fichas novas com a [distribuição das ilustrações](../assets/README.md). Mude de idioma e repita a verificação.
6. Confira *Megatherium medinae* (25 de 34, 300 árvores) e *Domeykodactylus ceciliae* (30 de 220, 50 árvores). Alterne as duas matrizes de *Caraguatypotherium* e confirme 32 de 33 em Croft e 31 de 32 em Flynn.
