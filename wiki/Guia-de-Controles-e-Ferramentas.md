# 🎮 Guia de Controles e Ferramentas

[← Voltar ao Início](Home.md)

O Dorvim Sandbox abre direto na tela de jogo (sem janelas bloqueando a entrada) e funciona tanto com **mouse + teclado** quanto em **telas sensíveis ao toque**.

---

## 1. As 10 Ferramentas da Bancada

| Ferramenta | Atalho | O que faz |
| --- | :---: | --- |
| **Pincel** (`brush`) | `B` | Desenha o elemento selecionado. Segure `Shift` entre dois cliques para traçar **linhas retas** com pré-visualização pontilhada. |
| **Borracha** (`erase`) | `X` ou Botão Direito | Apaga células da grade. Funciona a qualquer momento clicando com o botão direito do mouse, mesmo com outra ferramenta ativa. |
| **Agarrar** (`grab`) | `V` | Captura um punhado de partículas (pós, líquidos, criaturas, bombas) e permite **arremessá-las** com física balística real. |
| **Conta-gotas** (`pick`) | Botão do Meio | Copia o elemento sob o cursor diretamente para o pincel ativo. |
| **Vento** (`wind`) | `W` | Sopra uma rajada direcional no campo de vento 2D — gera ondas, levanta respingos d'água, empurra nuvens, fogo, fumaça e folhas. |
| **Aquecer** (`heat`) | `H` | Eleva a temperatura na área do pincel (derrete metais, assa comida, ferve água, inicia combustão). |
| **Resfriar** (`cool`) | `K` | Resfria rapidamente até temperaturas criogênicas (congela líquidos, solidifica lava em basalto, condensa gases). |
| **Misturar** (`mix`) | — | Agita e embaralha células vizinhas dentro do pincel — ótimo para misturar farinha com água, reagentes químicos ou criar redemoinhos. |
| **Choque** (`shock`) | — | Injeta energia elétrica direta ou dispara raios sobre condutores, água (eletrólise!), máquinas e sopa primordial. |
| **Preencher** (`fill`) | `G` | Balde de preenchimento (*flood fill*) para encher reservatórios, tanques ou salas fechadas instantaneamente. |

---

## 2. Controle de Pincel e Modificadores

- **Tamanho do Pincel (`1` a `24`):** use o **scroll do mouse**, o controle deslizante ou as teclas `[` / `-` (diminuir) e `]` / `+` (aumentar).
- **Formatos do Pincel:** alterne entre **Círculo**, **Quadrado** (ótimo para paredes, represas e tubos) e **Spray** (espalha gotas/grãos organicamente).
- **Modo Substituir (`O`):** quando desligado, o pincel desenha apenas no espaço vazio (protegendo paredes e estruturas prontas). Quando **ligado**, sobrescreve os pixels existentes — ideal para esculpir furos em represas ou trocar materiais.
- **Modo Espelho (`S`):** ativa simetria horizontal espelhada com uma linha-guia central pontilhada.
- **Barra de 7 Recentes:** fica ao lado do controle de pincel e guarda os últimos 7 elementos usados para troca em um clique.
- **Busca Instantânea (`/` ou `E`):** filtra os elementos em tempo real tanto pelo nome em **português** quanto em **inglês** (com ou sem acento).

---

## 3. Os 4 Modos de Visualização

Pressione as teclas numéricas ou clique no botão de visualização no topo direito:

| Tecla | Modo | O que mostra |
| :---: | --- | --- |
| `1` | **Normal** | Cores artesanais, texturas procedurais (tijolo, madeira, concreto, vidro, cristal, turbinas girando), água sombreada por profundidade com cáusticas/espuma e brilho (*bloom*). |
| `2` | **Térmico** | Câmera infravermelha mapeando temperaturas de criogenia (azul profundo) até plasma/lava (amarelo e branco incandescente). |
| `3` | **Noite Estrelada** | Céu noturno com lua crescente, estrelas cintilantes, estrelas cadentes e destaque máximo para fogo, neon, lava, vaga-lumes, águas-vivas e radiação Cherenkov. |
| `4` | **Fluxo & Pressão** | Mapa científico da **pressão hidrostática** em líquidos (ciano na superfície → verde → amarelo → laranja intenso no fundo), velocidade de jatos, corrente elétrica em amarelo e vetores de vento. |

---

## 4. Barra Superior, Inspetor e Utilitários

- **Indicador de FPS (canto superior esquerdo):** mostra a taxa de quadros ao vivo (verde ≥ 50 fps, amarelo ≥ 30 fps, vermelho < 30 fps).
- **Inspetor de Pixel:** ao passar o mouse sobre qualquer célula, exibe nome do material, **temperatura exata em °C** e, quando aplicável, **pressão hidrostática** (em líquidos) ou **porcentagem de oxidação** (em cobre).
- **Pausar (`Espaço` / `P`) e Passo a Passo (`.`):** congele a simulação para montar circuitos complexos ou avance exatamente 1 tick por vez.
- **Velocidade (`0.5x`, `1x`, `2x`):** desacelere para assistir a explosões e ondas em câmera lenta ou acelere para observar ecossistemas e reações longas.
- **Gravidade Zero (`Z`):** desliga a gravidade — água vira bolhas flutuantes e detritos derivam no espaço.
- **Modo Leve (botão de brilho):** desliga o brilho e reduz destroços e fumaça na hora; a resolução menor vale a partir da próxima vez que o jogo abrir. Em computadores fracos ele é ligado sozinho.
- **Almanaque (`D`):** mostra seu progresso nas 62 receitas descobríveis e dicas de cada combinação.
- **Salvar / Abrir (3 slots):** salva snapshots completos da grade (incluindo temperaturas e metadados) direto no navegador (`localStorage`).
- **Foto PNG (`C`):** baixa instantaneamente uma captura limpa do canvas atual em `.png`.
- **Som (`M`):** ativa/silencia o sintetizador procedural Web Audio.
- **Idioma (`PT` / `EN`):** alterna entre Português e Inglês na hora, sem perder o mundo atual.
- **Ocultar HUD (`Tab` ou `F1`):** modo cinema em tela cheia só com a simulação.

---

## 5. Tabela Resumo de Atalhos

| Tecla / Ação | Função |
| --- | --- |
| `Espaço` ou `P` | Pausar / Retomar simulação |
| `.` ou `>` | Avançar 1 tick (em pausa) |
| `B` / `X` / `V` / `W` / `H` / `K` / `G` | Pincel / Borracha / Agarrar / Vento / Aquecer / Resfriar / Preencher |
| `Botão Direito` | Borracha rápida |
| `Botão do Meio` | Conta-gotas rápido |
| `Shift + Clique` | Traçar linha reta a partir do último ponto |
| `Scroll` ou `[` / `]` ou `-` / `+` | Diminuir / Aumentar tamanho do pincel |
| `O` | Alternar Modo Substituir |
| `S` | Alternar Modo Espelho |
| `1` / `2` / `3` / `4` | Visão Normal / Térmica / Noite / Fluxo & Pressão |
| `D` | Abrir / Fechar Almanaque de Reações |
| `Z` | Ligar / Desligar Gravidade Zero |
| `Ctrl+Z` / `Ctrl+Y` (ou `Ctrl+Shift+Z`) | Desfazer / Refazer (até 12 passos) |
| `R` | Limpar tela |
| `/` ou `E` | Focar na barra de busca |
| `C` | Tirar foto PNG |
| `M` | Silenciar / Ativar áudio |
| `Tab` ou `F1` | Ocultar / Mostrar interface (HUD) |
| `Esc` | Fechar menus ou limpar busca |

---

## 6. No Celular

- Desenhe com o dedo; a paleta rola para o lado, em duas linhas.
- A barra de cima mostra pausar, desfazer, limpar, mundos e Almanaque. O botão **⋯** abre o resto (velocidade, passo, visão, gravidade, salvar, foto, som, idioma).
- A busca é o botão de lupa ao lado das categorias. Substituir e Espelho não aparecem em telas estreitas.

---

## 7. Parâmetros de URL (Links Diretos)

Você pode compartilhar links que já abrem um mundo, idioma e modo de visualização específicos:

- sem parâmetro — abre no **Quintal** (`backyard`)
- `?quality=lite` ou `?quality=full` — força o modo leve ou o completo
- `?world=blank` — abre com a tela vazia
- `?world=hydro` — abre direto na Usina Hidrelétrica
- `?world=hydro&view=flow` — abre a Usina Hidrelétrica já no modo **Fluxo & Pressão**
- `?world=chemlab` — abre o Laboratório de Química
- `?world=terrarium` — abre o Terrário Vivo
- `?world=nuclear&view=thermal` — abre a Usina Nuclear na visão **Térmica**
- `?lang=en` ou `?lang=pt` — força o idioma inicial

Exemplo completo no GitHub Pages:
`https://marcoaccacio.github.io/dorvim-sandbox/?world=hydro&view=flow&lang=pt`

---

**Próxima página:** [🌊 Física e Hidrodinâmica →](Fisica-e-Hidrodinamica.md)
