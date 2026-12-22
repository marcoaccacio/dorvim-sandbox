# 🗺️ Mundos e Dioramas (14 Cenários)

[← Almanaque de Reações](Almanaque-de-Reacoes.md) | [Início](Home.md) | [Arquitetura e Contribuição →](Arquitetura-e-Contribuicao.md)

O Dorvim Sandbox inclui **14 mundos prontos** (acessíveis pelo botão **Mundos** no topo da tela ou diretamente pela URL `?world=<id>`). Todos são 100% destrutíveis, editáveis e interativos.

---

## Quintal (`backyard`) — o mundo que abre primeiro
- **Link direto:** [`?world=backyard`](https://marcoaccacio.github.io/dorvim-sandbox/?world=backyard)
- **O que tem lá:** um lago com peixes e vitórias-régias, um monte de areia, uma cabana de madeira, árvore, pinheiro, um coelho e um caixote de **TNT** ligado a um pavio.
- **Experimente:** escolha **Fogo** e encoste na ponta solta do pavio. Depois use **Desfazer** e tente outra coisa: despeje água, jogue lava na cabana ou solte uma bomba no lago.

---

## Destaques da Nova Física e Química

### 1. Usina Hidrelétrica (`hydro`)
- **Link direto:** [`?world=hydro`](https://marcoaccacio.github.io/dorvim-sandbox/?world=hydro) · [**Ver no modo Fluxo & Pressão**](https://marcoaccacio.github.io/dorvim-sandbox/?world=hydro&view=flow)
- **O que tem lá:** Um reservatório profundo alimentado por nascente com patos, cortiças e gelo boiando, uma barragem de concreto com comporta pressurizada disparando jato parabólico sobre duas **rodas d'água**, cabeamento de cobre acendendo lâmpadas e filamento de tungstênio numa cabana ribeirinha, e um **tubo em U de vidro** igualando níveis ao vivo pela Lei de Pascal.
- **Experimente:**
  - Aperte `4` (Fluxo & Pressão) para enxergar o gradiente de pressão da represa e do tubo em U.
  - Use o modo **Substituir (`O`)** + Borracha para abrir um segundo furo na barragem e ver o jato mais profundo sair mais longe!
  - Jogue **TNT** ou **C4** na barragem para causar uma enchente catastrófica.

### 2. Lab de Química (`chemlab`)
- **Link direto:** [`?world=chemlab`](https://marcoaccacio.github.io/dorvim-sandbox/?world=chemlab)
- **O que tem lá:** Quatro bancadas vivas de química acontecendo simultaneamente:
  1. **Eletrólise:** pilha energizando eletrodos de cobre na água, liberando bolhas de Hidrogênio (`H₂`) e Oxigênio (`O₂`).
  2. **Vulcão Ácido-Base:** bicarbonato de sódio + vinagre transbordando espuma efervescente.
  3. **Gêiser de Mentos + Refrigerante:** jato explosivo de espuma e gotas balísticas.
  4. **Coluna de Densidade:** Mercúrio, Água e Óleo separados em camadas perfeitas.
  - Nas prateleiras superiores: blocos de **Gálio**, **Ferrugem**, **Alumínio** e um prato de **Sopa Primordial** sob uma **Bobina de Tesla** gerando vida!
- **Experimente:**
  - Aproxime **Fogo** da bancada de eletrólise para detonar o `H₂` acumulado.
  - Use **Aquecer (`H`)** no Gálio (derrete já a 30 °C!) ou misture Ferrugem + Alumínio e acenda para criar **Termita**.

### 3. Terrário Vivo (`terrarium`)
- **Link direto:** [`?world=terrarium`](https://marcoaccacio.github.io/dorvim-sandbox/?world=terrarium)
- **O que tem lá:** Penhasco rochoso com cachoeira espumante desaguando num prado verde com árvores, girassóis, trigo, plantas carnívoras, fazendeiro, gato, rato, galinha, abelhas, borboletas e pássaros, terminando num recife oceânico com corais, algas, peixes, tubarão e águas-vivas bioluminescentes.
- **Experimente:**
  - Aperte `3` (Noite Estrelada) para ver as águas-vivas brilhando no recife.
  - Use **Vento (`W`)** para empurrar abelhas e pólen, ou jogue **Gafanhoto** / **Vírus** para testar o equilíbrio do ecossistema.

---

## Todos os Outros Mundos Jogáveis

| ID | Nome (PT-BR / EN) | O que esperar e testar |
| --- | --- | --- |
| `nuclear` | **Usina Nuclear** / *Nuclear Plant* | Reator completo com barras de combustível de Urânio, barras de controle de grafite, tanque de água refrigerante com efeito Cherenkov e turbinas a vapor. Remova as barras de controle ou drene a água para assistir a um *meltdown* real gerando Cório Nuclear! (Ótimo no modo Térmico `2`.) |
| `island` | **Ilha Viva** / *Living Island* | Ilha tropical cercada por mar, com árvores, flores, vida silvestre e nuvens trazendo chuva e ciclos naturais. |
| `campfire` | **Acampamento** / *Starry Camp* | Abre automaticamente em **Noite Estrelada (`3`)** com fogueira acesa, vaga-lumes, tendas/cabana e céu estrelado. |
| `aquarium` | **Aquário Marinho** / *Marine Aquarium* | Tanque profundo com recifes de coral, algas, bolhas, cardumes de peixes, caranguejos, tartarugas e criaturas marinhas. |
| `volcano` | **Vulcão Ativo** / *Active Volcano* | Cone vulcânico com câmara de magma pressurizada pronta para entrar em erupção, lançando lava, cinzas e formando basalto/obsidiana ao encontrar água ou neve. |
| `kitchen` | **Cozinha Quente** / *Hot Kitchen* | Fogão quente, panelas e ingredientes prontos para fritar batatas, estourar pipoca, assar pão/pizza/bolo e testar reações culinárias do Almanaque. |
| `storm` | **Costa Tempestuosa** / *Stormy Coast* | Nuvens de tempestade com chuva forte, raios, vento intenso, ondas agitadas e estruturas costeiras com para-raios. |
| `workshop` | **Oficina & Fogos** / *Fireworks Lab* | Laboratório elétrico e pirotécnico com circuitos, interruptores, fogos de artifício, lasers e máquinas interativas. |
| `blast` | **Campo de Explosões** / *Blast Range* | Bancada de testes com bunkers de concreto, torres de tijolo e vidro, bacia d'água (para ver tsunamis por onda de choque) e carga de TNT com pavio pronta para detonação. |
| `blank` | **Tela Limpa** / *Blank Canvas* | Lousa escura vazia para construir do zero (`?world=blank`). |

---

**Próxima página:** [🛠️ Arquitetura e Contribuição →](Arquitetura-e-Contribuicao.md)
