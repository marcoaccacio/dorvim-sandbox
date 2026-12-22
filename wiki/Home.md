# 🏠 Dorvim Sandbox — Wiki Oficial

Bem-vindo à documentação completa do **Dorvim Sandbox**, um jogo indie *open source* de simulação de partículas (*falling-sand*) inspirado em clássicos como *Sandboxels* e *The Powder Toy*, construído 100% em **HTML5 Canvas + JavaScript Vanilla** (zero dependências, zero build, roda direto no navegador ou offline via `file://`).

> **Jogar agora:** [https://marcoaccacio.github.io/dorvim-sandbox/](https://marcoaccacio.github.io/dorvim-sandbox/)
> **Licença:** Software Livre sob [GNU General Public License v3.0 (GPL-3.0)](../LICENSE)

---

## O que é o Dorvim Sandbox?

O **Dorvim Sandbox** simula um mundo inteiro célula por célula em tempo real. Cada pixel carrega seu próprio **estado físico**, **densidade**, **temperatura em °C**, **velocidade hidrodinâmica (`vx`, `vy`)**, **pressão hidrostática**, **carga elétrica**, **oxidação** e **reações químicas**.

Você pode:
- **Construir represas, tubulações e vasos comunicantes** onde a água obedece à **Lei de Pascal** (tubos em U se nivelam ao vivo) e à **Lei de Torricelli** (jatos pressurizados giram rodas d'água e geram eletricidade).
- **Fazer experimentos de química e alquimia** — da eletrólise que separa água em Hidrogênio e Oxigênio ao vulcão de bicarbonato com vinagre, gêiser de Mentos com refrigerante, termita, gálio derretendo em baixa temperatura e reatores nucleares.
- **Cozinhar de verdade** — misturar farinha e água para fazer massa, assar pão e pizza, fritar batata e sonho em óleo quente (cuidado ao jogar água no óleo fervente!), fermentar vinho ou estourar pipoca.
- **Criar ecossistemas vivos** — abelhas polinizando flores, gatos caçando ratos, plantas carnívoras, recifes de coral com tubarões e águas-vivas bioluminescentes.
- **Projetar circuitos e máquinas** — fios, diodos, inversores lógicos, placas de pressão, antenas Wi-Fi, pistões, aspersores, trituradores, portais e canhões.
- **Descobrir todas as 62 receitas do Almanaque** conforme experimenta combinações no laboratório.

---

## Mapa da Wiki

| Página | O que você encontra lá |
| --- | --- |
| [🎮 Controles e Ferramentas](Guia-de-Controles-e-Ferramentas.md) | Todas as 10 ferramentas, formatos de pincel, modo Substituir e Espelho, 4 modos de visão, inspetor de pixel, parâmetros de URL e tabela completa de atalhos. |
| [🌊 Física e Hidrodinâmica](Fisica-e-Hidrodinamica.md) | Como funcionam o fogo, a pressão hidrostática, tubos em U, jatos de represa, ondas, espuma, viscosidade térmica, empuxo, convecção, erosão, eletricidade, ondas de choque e o motor de chunks. |
| [🧪 Enciclopédia de Elementos](Enciclopedia-de-Elementos.md) | Catálogo completo de todos os **366 elementos** nas **11 categorias** (nomes em PT-BR e EN, estado, densidade, pontos de fusão/ebulição e dicas). |
| [📖 Almanaque de Reações](Almanaque-de-Reacoes.md) | Guia das **62 receitas descobríveis** + roteiros de experimentos avançados de química, culinária, metalurgia e energia nuclear. |
| [🗺️ Mundos e Dioramas](Mundos-e-Dioramas.md) | Guia interativo dos **14 mundos prontos** (incluindo Quintal, Usina Hidrelétrica, Lab de Química, Terrário Vivo e Usina Nuclear) com links diretos. |
| [🛠️ Arquitetura e Contribuição](Arquitetura-e-Contribuicao.md) | Estrutura interna do código, como adicionar novos elementos, reações e mundos, como rodar os testes em Node e como contribuir sob GPL v3. |

---

## Números do Projeto

- **366 elementos simulados** (324 selecionáveis na paleta + 42 emergentes criados por reações, fusão e culinária)
- **11 categorias temáticas** (Terra, Líquidos, Clima, Vida, Cozinha, Construir, Química, Energia, Explosivos, Máquinas, Especial)
- **62 receitas registradas no Almanaque** com progresso persistente
- **14 mundos jogáveis** prontos para testar e destruir
- **10 ferramentas interativas** + modo Substituir + modo Espelho + Desfazer/Refazer (12 níveis)
- **4 modos de visualização** (Normal, Térmico, Noite Estrelada, Fluxo & Pressão)
- **Bilíngue nativo** (Português do Brasil e Inglês, alternáveis a qualquer instante)
- **Áudio 100% procedural** via Web Audio API (sem arquivos MP3/WAV externos)
