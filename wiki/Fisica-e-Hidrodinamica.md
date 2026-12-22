# 🌊 Física e Hidrodinâmica

[← Controles e Ferramentas](Guia-de-Controles-e-Ferramentas.md) | [Início](Home.md) | [Enciclopédia de Elementos →](Enciclopedia-de-Elementos.md)

Diferente de simuladores *falling-sand* básicos em que líquidos apenas escorrem aleatoriamente para a esquerda ou direita, o motor do **Dorvim Sandbox** ([`js/engine.js`](../js/engine.js)) implementa física contínua sobre uma grade celular discreta — mantendo **60 FPS** sem sacrificar realismo.

---

## 1. Hidrodinâmica Real de Líquidos

Cada célula líquida armazena três grandezas dinâmicas em *TypedArrays* compactos:
- `gridVx` (`Int8Array`): momento linear horizontal (`-7` a `+7`)
- `gridVy` (`Int8Array`): velocidade vertical de queda e impacto (a queda acelera aos poucos, até 2 células por tick nos líquidos finos e 1 nos grossos)
- `gridPress` (`Uint16Array`): carga piezométrica hidrostática (`4 × (512 - y_superfície)`)

### Lei de Pascal & Vasos Comunicantes (Tubos em U)
Toda coluna contínua de líquido transmite sua **elevação piezométrica** verticalmente sem perda e lateralmente com pequena fricção discreta. Quando um braço de um tubo em U está mais alto que o outro:
1. A superfície do braço mais baixo detecta que a carga hidrostática vizinha excede sua própria cota atmosférica (`maxNbH > ownHead + 10`).
2. Uma busca em largura (*BFS*) pré-alocada (alocação zero de memória, limite de 960 células e orçamento por tick) percorre o líquido conectado e transfere partículas da superfície mais alta para a superfície mais baixa.
3. Os dois lados **se equilibram exatamente na mesma altura**, com conservação de massa e sem atravessar paredes sólidas.

> **Teste ao vivo:** abra o mundo **Usina Hidrelétrica** (`?world=hydro&view=flow`) e observe o tubo de vidro em U no canto direito nivelando os braços automaticamente.

### Jatos Pressurizados (Lei de Torricelli)
Quando há uma abertura lateral na base de um reservatório com coluna d'água pressurizada (`p >= 6`) dando para ar livre, e a abertura tem parede sólida logo acima ou abaixo (um furo de verdade, não a borda de uma pilha de água), a água é expelida como partículas balísticas (`flyingCells`) com velocidade horizontal proporcional à raiz da profundidade (`√p`), descrevendo um **arco parabólico real** capaz de girar rodas d'água distantes.

### Ondas, Impacto, Respingos e Espuma
- Líquidos em queda aceleram suavemente (`gridVy`), e ao atingir uma superfície ou o fundo, convertem energia vertical em **momento horizontal (`gridVx`)**, propagando ondas que batem em paredes e refletem de volta.
- Impactos rápidos lançam gotículas balísticas no ar (`flyingCells`) e injetam **espuma branca de aeração** (`gridLife`), que vai se dissipando suavemente na superfície da água.
- O vento acopla com a superfície líquida gerando marolas, cristas e spray.

### Viscosidade Dinâmica, Fluido Não-Newtoniano e Superfluidez
| Comportamento | Elementos | Como funciona |
| --- | --- | --- |
| **Viscosidade térmica** | Lava, Vidro/Metal fundido, Mel, Piche, Cera, Caramelo, Chocolate | Quanto maior a temperatura, mais fino e rápido o fluido escorre; ao esfriar, engrossa progressivamente antes de solidificar. |
| **Não-Newtoniano** | Oobleck | Escorre como líquido devagar, mas **endurece instantaneamente** sob impactos rápidos ou ondas de choque. |
| **Superfluidez** | Hélio Líquido | Viscosidade quase nula e leve efeito de escalada em paredes sólidas (*filme de Rollin*). |
| **Tensão superficial** | Mercúrio | Coesão forte entre células vizinhas, formando gotas densas e brilhantes. |
| **Estratificação por densidade** | Mercúrio (`13.6`) > Água (`1.0`) > Óleo (`0.78`) > Gasolina (`0.71`) | Líquidos mais densos afundam sob líquidos mais leves formando camadas nítidas. |

### Empuxo, Convecção Térmica, Bolhas e Erosão
- **Empuxo:** elementos marcados com `buoyant` (cortiça, pedra-pomes, gelo em blocos, espuma, madeira leve, patos) flutuam na água e surfam correntes horizontais.
- **Convecção térmica:** em líquidos aquecidos por baixo, células mais quentes trocam de posição com células mais frias acima delas, criando correntes de convecção naturais.
- **Bolhas subaquáticas:** gases liberados debaixo d'água (como `H₂`, `O₂`, `CO₂` ou vapor) sobem atravessando a coluna líquida até estourar na superfície.
- **Erosão hidráulica:** correntes velozes carregam e desgastam grãos de areia e terra ao longo de leitos de rio.

---

## 2. Termodinâmica e Mudanças de Fase

Cada pixel (inclusive o ar) mantém temperatura em `Float32Array` (padrão ambiente: `22 °C`), com condução térmica proporcional à condutividade de cada material (`heatCond`):
- Metais (cobre, ouro, alumínio, prata, tungstênio) conduzem calor rapidamente; madeira, vidro e **aerogel** atuam como isolantes térmicos extremos.
- A maioria dos materiais possui limiares reais de **fusão, ebulição, solidificação e condensação** (`tempHigh`/`stateHigh`, `tempLow`/`stateLow`), como:
  - `Gelo` → `Água` (`0 °C`) → `Vapor` (`100 °C`)
  - `Gálio` sólido → `Gálio Líquido` já a `30 °C`!
  - `Areia` → `Vidro Fundido` (`1400 °C`) → `Vidro`
  - `Cobre` + `Estanho` fundidos → `Bronze`; `Cobre` + `Zinco` → `Latão`
  - `Água Salgada` fervendo separa-se em `Vapor` + cristais de `Sal`.

---

## 3. Eletricidade, Lógica e Eletrólise

- Materiais condutores (fio, cobre, ouro, ferro, aço, água salgada, grafite) propagam `gridCharge` em pulsos rápidos com faíscas visuais.
- **Eletrólise:** onde a corrente entra na água (junto a um eletrodo energizado, uma pilha ou uma faísca), ela se decompõe em **Hidrogênio (`H₂`)** e **Oxigênio (`O₂`)** (água salgada acelera o processo). Um raio no mar eletriza a água sem transformar o mar inteiro em gás.
- **Componentes lógicos:** `Diodo` (condução direcional), `Inversor` (porta NOT), `Placa de Pressão` (dispara carga quando algo pisa em cima), `Parede Elétrica (E-Wall)` (abre passagem quando energizada), `Antena Wi-Fi` (transmite pulso sem fio entre todas as antenas do mapa), `Roda d'Água` e `Turbina Eólica` (convertem movimento de água/vento em energia).

---

## 4. Fogo

- A chama **se agarra** ao combustível por um tempo em vez de subir direto, então o fogo se espalha de verdade.
- **Brasas precisam de ar:** enterradas (uma camada fina de cinza ainda deixa passar ar), elas se apagam e viram carvão.
- **Poças de combustível** (óleo, querosene, óleo de cozinha, piche, napalm) queimam pela superfície e vão sendo consumidas; cobertas, apagam.

---

## 5. Explosões

Cada explosão desenha uma **bola de fogo** que vira fumaça, lança **detritos** e líquido para cima e para fora, e deixa **fuligem** no que sobrou. Reações em cadeia grandes são distribuídas ao longo de vários ticks (no máximo 4 explosões por tick) para o jogo não travar.

Explosões (TNT, C4, Nitro, Termobárica, Bomba de Fragmentação, Nuclear, Antimatéria) emitem **ondas de choque setoriais** (48 setores radiais):
- Cada setor perde energia ao atravessar paredes espessas (concreto, aço, titânio, tungstênio), criando **sombras reais de proteção atrás de bunkers**.
- Vidro e gelo estilhaçam em cacos balísticos; líquidos recebem impulsos de tsunami; partículas leves são lançadas pelos ares.

---

## 6. Como o Motor Se Mantém Leve

```mermaid
flowchart LR
    A["Grade Adaptativa<br/>(≤ 74.000 células)"] --> B["Chunk Sleeping 16×16<br/>(só simula blocos ativos)"]
    B --> C["Despacho O(1)<br/>specialFn[id] + Tabela Plana"]
    C --> D["Fast-Path Submerso<br/>(pula varredura em água profunda)"]
    D --> E["Renderização por Dirty Chunks<br/>+ Bloom Mipmap opcional"]
```

1. **Grade adaptativa (`MAX_SIM_CELLS = 74000`):** ajusta o tamanho da célula conforme a tela para nunca sobrecarregar CPUs em monitores 4K/ultrawide.
2. **Dormência por chunks `16×16`:** áreas paradas (paredes, montanhas, oceanos calmos) dormem completamente e custam zero CPU até algo tocá-las.
3. **Despacho `O(1)`:** comportamentos especiais usam uma tabela indexada por ID (`specialFn[id]`) e reações usam matriz pré-compilada (`elReactTable`), sem cadeias gigantes de `if/else`.
4. **Fast-path de líquido interior:** células cercadas por líquido idêntico atualizam pressão e pulam a varredura horizontal de dispersão — cortando o custo de grandes aquários e represas em cerca de 3×.
5. **Renderização suja (*dirty chunks*) + Bloom Mipmap:** só redesenha blocos alterados ou animados e gera o brilho em 2 passos leves sem usar `CSS filter: blur`.

---

**Próxima página:** [🧪 Enciclopédia de Elementos (366) →](Enciclopedia-de-Elementos.md)
