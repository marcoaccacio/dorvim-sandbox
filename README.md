# Dorvim Sandbox

> **Simulador indie *open source* de física de partículas, química e fluidos no navegador.**
> 366 elementos · Hidrodinâmica real (tubos em U & jatos de represa) · 62 receitas no Almanaque · 14 mundos jogáveis · 100% HTML5/JS puro (zero dependências).

[![Licença: GPL v3](https://img.shields.io/badge/Licen%C3%A7a-GPLv3-blue.svg)](LICENSE)
[![Jogar Online](https://img.shields.io/badge/Jogar%20Online-GitHub%20Pages-2ea043.svg)](https://marcoaccacio.github.io/dorvim-sandbox/)
[![Idiomas](https://img.shields.io/badge/Idiomas-PT--BR%20%7C%20EN-orange.svg)](#como-jogar)

---

## ▶️ Jogar Agora (GitHub Pages)

- **Abrir o jogo:** [https://marcoaccacio.github.io/dorvim-sandbox/](https://marcoaccacio.github.io/dorvim-sandbox/) — começa no **Quintal**: encoste fogo na ponta do pavio.
- **Usina Hidrelétrica (Fluxo & Pressão):** [`?world=hydro&view=flow`](https://marcoaccacio.github.io/dorvim-sandbox/?world=hydro&view=flow)
- **Laboratório de Química:** [`?world=chemlab`](https://marcoaccacio.github.io/dorvim-sandbox/?world=chemlab)
- **Terrário Vivo:** [`?world=terrarium`](https://marcoaccacio.github.io/dorvim-sandbox/?world=terrarium)
- **Usina Nuclear (Visão Térmica):** [`?world=nuclear&view=thermal`](https://marcoaccacio.github.io/dorvim-sandbox/?world=nuclear&view=thermal)

---

## O que é o Dorvim Sandbox?

O **Dorvim Sandbox** é um jogo *falling-sand* de código aberto inspirado em clássicos como *Sandboxels* e *The Powder Toy*, feito para abrir instantaneamente e rodar liso em qualquer navegador — até offline, abrindo o `index.html` direto do computador.

### Principais Destaques

- **🌊 Física Real de Água e Líquidos**
  - **Lei de Pascal & Vasos Comunicantes:** tubos em U e sifões igualam os níveis da água ao vivo, conservando massa.
  - **Lei de Torricelli:** furos na base de represas disparam jatos parabólicos proporcionais à pressão da coluna d'água, girando rodas d'água e gerando energia.
  - **Ondas, Respingos e Espuma:** momento horizontal/vertical por célula, impacto que vira onda e gotículas balísticas no ar, além de espuma branca de aeração em cachoeiras.
  - **Viscosidade Dinâmica & Fluidos Especiais:** lava, mel, piche e chocolate afinam no calor; *Oobleck* endurece no impacto; *Hélio Líquido* escala paredes; *Mercúrio* tem alta tensão superficial; cortiça, pedra-pomes, gelo e patos boiam e surfam correntes; água quente sobe por convecção; correntes erodem areia e terra.
- **🧪 366 Elementos em 11 Categorias**
  - Terra, Líquidos, Clima, Vida, Cozinha, Construir, **Química**, Energia, Explosivos, Máquinas e Especial.
  - Inclui eletrólise (`H₂ + O₂`), bicarbonato + vinagre, Mentos + refrigerante, termita, gálio (derrete a 30 °C), ligas metálicas (bronze/latão), culinária completa (pão, pizza, batata frita, sonho, pipoca, vinho), reator nuclear com Cório, lógica digital (diodo, inversor, Wi-Fi, `E-Wall`) e ecossistemas vivos.
  - Novidades: dinamite, granada, foguete, bombas de gelo, água, sementes e implosão, querosene, ferrofluido, resina, tinta, zumbi, coelho, pinguim, cerejeira, gêiser, fenda vulcânica e mais.
- **💥 Explosões, Fogo e Líquidos**
  - Bola de fogo, detritos, fuligem e reações em cadeia; fogo que se espalha, brasas que precisam de ar e poças de combustível que queimam por cima; líquidos caindo mais devagar.
- **📖 Almanaque de Reações (`D`)**
  - **62 receitas descobríveis** com alertas ao vivo e progresso salvo localmente.
- **🗺️ 14 Mundos Jogáveis**
  - Quintal, Usina Hidrelétrica, Lab de Química, Terrário Vivo, Usina Nuclear, Ilha Viva, Acampamento, Aquário Marinho, Vulcão Ativo, Cozinha Quente, Costa Tempestuosa, Oficina & Fogos, Campo de Explosões e Tela Limpa.
- **👁️ 4 Modos de Visualização**
  - `1` **Normal** (profundidade na água, cáusticas, menisco, texturas) · `2` **Térmico** · `3` **Noite Estrelada** · `4` **Fluxo & Pressão** (mapa de pressão hidrostática, corrente elétrica e vento).
- **⚡ Leve, Tátil e Sem Dependências**
  - Motor otimizado com *chunk sleeping* `16×16`, despacho `O(1)`, renderização por *dirty chunks*, **modo leve automático para computadores fracos** (ou `?quality=lite`), áudio 100% procedural (Web Audio API), layout próprio para celular e bilíngue nativo (**PT-BR** e **EN**).

---

## 📚 Documentação Completa (Wiki)

Toda a documentação do projeto está organizada na pasta [`wiki/`](wiki/Home.md):

| Página da Wiki | Conteúdo |
| --- | --- |
| [🏠 Início da Wiki](wiki/Home.md) | Visão geral do projeto e mapa completo da documentação |
| [🎮 Guia de Controles e Ferramentas](wiki/Guia-de-Controles-e-Ferramentas.md) | As 10 ferramentas, formatos de pincel, Substituir/Espelho, modos de visão, URLs e todos os atalhos |
| [🌊 Física e Hidrodinâmica](wiki/Fisica-e-Hidrodinamica.md) | Como funcionam a Lei de Pascal, jatos de Torricelli, viscosidade, empuxo, fogo, explosões e o motor |
| [🧪 Enciclopédia de Elementos (366)](wiki/Enciclopedia-de-Elementos.md) | Tabela completa de todos os 366 elementos (PT-BR/EN, estado, densidade, pontos de fusão/ebulição e dicas) |
| [📖 Almanaque de Reações (62)](wiki/Almanaque-de-Reacoes.md) | Todas as 62 receitas descobríveis + experimentos avançados |
| [🗺️ Mundos e Dioramas (14)](wiki/Mundos-e-Dioramas.md) | Guia dos 14 cenários jogáveis e ideias do que testar em cada um |
| [🛠️ Arquitetura e Contribuição](wiki/Arquitetura-e-Contribuicao.md) | Estrutura do código, como criar novos elementos/mundos e como contribuir |

---

## Como Jogar e Rodar Localmente

Não precisa instalar Node.js, npm nem nenhuma ferramenta de build.

### Opção 1 — Abrir direto no navegador
1. Clone ou baixe o repositório:
   ```bash
   git clone https://github.com/marcoaccacio/dorvim-sandbox.git
   cd dorvim-sandbox
   ```
2. Abra o arquivo `index.html` com um duplo clique (Chrome, Firefox, Edge ou Safari).

### Opção 2 — Servidor HTTP local
```bash
python3 -m http.server 8000
```
Depois acesse `http://localhost:8000`.

### Atalhos Essenciais

| Tecla / Ação | Função |
| --- | --- |
| `Clique Esquerdo` / `Botão Direito` | Desenhar / Apagar |
| `Scroll` ou `[` / `]` | Ajustar tamanho do pincel |
| `Shift + Clique` | Desenhar linha reta |
| `Espaço` / `.` | Pausar / Avançar 1 tick |
| `1` / `2` / `3` / `4` | Visão Normal / Térmica / Noite / Fluxo & Pressão |
| `O` / `S` / `Z` | Modo Substituir / Espelho / Gravidade Zero |
| `D` / `/` | Abrir Almanaque / Buscar elemento |
| `Ctrl+Z` / `Ctrl+Y` | Desfazer / Refazer |
| `C` / `M` / `Tab` | Foto PNG / Som / Ocultar HUD |

> Lista completa de ferramentas e atalhos em [wiki/Guia-de-Controles-e-Ferramentas.md](wiki/Guia-de-Controles-e-Ferramentas.md).

---

## Contribuições

Pull Requests, relatos de bugs, novos elementos, reações químicas e dioramas são muito bem-vindos! Leia o [Guia de Arquitetura e Contribuição](wiki/Arquitetura-e-Contribuicao.md) para ver como o código está organizado e como adicionar conteúdo novo em poucos minutos.

---

## 📜 Licença Open Source — GNU GPL v3

Este projeto é **Software Livre (Open Source)** licenciado sob a **GNU General Public License v3.0 (GPL-3.0)** — veja o texto legal completo em [`LICENSE`](LICENSE).

**Em termos simples, o que a licença GPL v3 permite e exige:**
- ✅ **Você PODE** jogar, copiar, estudar o código-fonte, modificar, criar seus próprios mods/forks e distribuir o jogo (inclusive comercialmente).
- 📌 **Você DEVE** manter **todo projeto derivado que distribuir** também como software livre sob a **mesma licença GNU GPL v3**, disponibilizando o código-fonte completo.
- 📌 **Você DEVE** manter os avisos originais de copyright e a cópia da licença [`LICENSE`](LICENSE), além de indicar claramente as modificações feitas.
- ⚠️ **Sem garantias:** o software é fornecido *"como está"*, sem garantias expressas ou implícitas.

```text
Dorvim Sandbox — Simulador Open Source de Física de Partículas e Fluidos
Copyright (C) 2026 Marco Accacio (marcoaccacio)

Este programa é um software livre: você pode redistribuí-lo e/ou modificá-lo
sob os termos da Licença Pública Geral GNU (GNU General Public License)
publicada pela Free Software Foundation, na versão 3 da Licença, ou
(a seu critério) qualquer versão posterior.

Este programa é distribuído na esperança de que seja útil, mas SEM NENHUMA
GARANTIA; sem mesmo a garantia implícita de COMERCIALIZAÇÃO ou ADEQUAÇÃO A
UM DETERMINADO FIM. Consulte o arquivo LICENSE para mais detalhes.
```

---

<details>
<summary><strong>🇬🇧 English Summary</strong></summary>

**Dorvim Sandbox** is a zero-dependency, vanilla HTML5/JS open-source falling-sand & hydrodynamics simulator featuring **366 elements**, real **Pascal's Law U-tube & Torricelli dam-jet fluid physics**, **62 discoverable Almanac recipes**, **14 playable worlds**, **4 view modes** (Normal, Thermal, Starry Night, Flow & Pressure), procedural Web Audio, and instant **PT-BR / EN** language switching.

- **Play online:** [https://marcoaccacio.github.io/dorvim-sandbox/?lang=en](https://marcoaccacio.github.io/dorvim-sandbox/?lang=en)
- **Run locally:** clone the repo and open `index.html` directly in any modern browser.
- **License:** [GNU General Public License v3.0 (GPL-3.0)](LICENSE).

</details>
