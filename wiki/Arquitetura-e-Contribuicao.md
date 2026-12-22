# 🛠️ Arquitetura e Guia de Contribuição

[← Mundos e Dioramas](Mundos-e-Dioramas.md) | [Início](Home.md)

O **Dorvim Sandbox** foi projetado para ser fácil de ler, hackear e modificar: não exige Node.js, Webpack, Vite nem compilação. Você edita um arquivo `.js`, recarrega o navegador e testa na hora.

---

## 1. Estrutura do Projeto

```text
dorvim-sandbox/
├── index.html          # Shell da interface, canvas de simulação e FX, carregamento dos scripts
├── css/
│   └── style.css       # Estilo da interface (computador e celular), sem backdrop-filter
├── js/
│   ├── i18n.js         # Traduções PT-BR / EN, dicas de elementos e busca normalizada
│   ├── audio.js        # Sintetizador Web Audio procedural (respingo, fizz, pop, explosões, descoberta)
│   ├── elements.js     # Registro dos 366 elementos, propriedades físicas, reações e 62 receitas do Almanaque
│   ├── engine.js       # Motor de simulação, hidrodinâmica, termodinâmica, eletricidade, chunks e renderizador
│   ├── dioramas.js     # Construtores procedurais dos 14 mundos jogáveis
│   ├── ui.js           # Interface, barra de ferramentas, Almanaque, 7 recentes, inspetor e atalhos
│   └── main.js         # Bootstrap instant-play, parâmetros de URL e loop adaptativo de 60 FPS
├── tests/              # Testes automáticos em Node (sem dependências)
├── wiki/               # Documentação completa (Markdown pronta para o repo e GitHub Wiki)
├── LICENSE             # Licença GNU General Public License v3.0 (GPL-3.0)
└── README.md           # Página inicial do projeto
```

### Ordem de Carregamento dos Scripts
Os módulos se conectam via *namespaces* globais (`window.DorvimI18n`, `window.DorvimAudio`, `window.DorvimElements`, `window.DorvimEngine`, `window.DorvimDioramas`, `window.DorvimUI`) em ordem estrita no `index.html`, garantindo compatibilidade total tanto em `https://` (GitHub Pages) quanto offline via `file://` sem erros de CORS.

```mermaid
flowchart TD
    I18N[js/i18n.js] --> ELEM[js/elements.js]
    AUDIO[js/audio.js] --> ENG[js/engine.js]
    ELEM --> ENG
    ELEM --> DIO[js/dioramas.js]
    ENG --> UI[js/ui.js]
    DIO --> UI
    I18N --> UI
    AUDIO --> UI
    UI --> MAIN[js/main.js]
```

---

## 2. Como Adicionar um Novo Elemento

1. **Registre o elemento em [`js/elements.js`](../js/elements.js):**
   ```js
   register({
     key: 'meu_elemento',
     cat: 'chemistry',        // terrain | liquids | weather | life | food | building | chemistry | energy | explosives | machines | special
     state: STATE.LIQUID,     // SOLID | POWDER | LIQUID | GAS | ENERGY | CREATURE
     density: 1.15,
     color: [80, 210, 180],   // ou palette: [[r,g,b], ...]
     varAmt: 8,
     viscosity: 0.15,         // 0.0 (água) a 0.95 (piche)
     tempHigh: 120, stateHigh: 'steam',
     tempLow: -10,  stateLow: 'ice',
     reactions: {
       acid: { to1: 'foam', to2: 'smoke', chance: 0.35, sound: 'fizz' }
     }
   });
   ```
2. **Adicione as traduções em [`js/i18n.js`](../js/i18n.js):**
   - Inclua `meu_elemento: { pt: 'Meu Elemento', en: 'My Element' }` no objeto `ELEMENTS`.
   - Opcionalmente, adicione uma dica curta em `HINTS`.
3. **(Opcional) Comportamento especial em [`js/engine.js`](../js/engine.js):**
   - Basta registrar uma função em `specialFn[ID.meu_elemento] = function (x, y, i, id) { ... return true; };` para lógica customizada em `O(1)`.
4. **(Opcional) Receita no Almanaque:**
   - Adicione `{ id: 'minha_receita', a: 'meu_elemento', b: 'acid', result: 'foam' }` no **fim** do array `RECIPES` em `js/elements.js`. Receitas novas criam a reação sozinhas (`a` vira o resultado e `b` é consumido).
   - Registre elementos novos sempre no **fim** do arquivo: os saves guardam o número de cada elemento.

---

## 3. Como Adicionar um Novo Mundo (Diorama)

Em [`js/dioramas.js`](../js/dioramas.js):
1. Adicione o item em `LIST` com `id`, `i18n` e 3 cores de prévia (`colors`).
2. Crie sua função `buildMeuMundo(eng)` usando `fillRect`, `fillCircle`, `drawTree`, `drawCloud` e `eng.setCell`.
3. Conecte no `switch (dioramaId)` da função `load`.
4. Adicione a chave `diorama_meumundo` em PT e EN no [`js/i18n.js`](../js/i18n.js).

---

## 4. Rodando Localmente e Testando

### Abrir no navegador
- **Direto pelo arquivo:** dê duplo clique em `index.html`.
- **Ou com servidor local (Python):**
  ```bash
  python3 -m http.server 8000
  # Depois acesse http://localhost:8000
  ```

### Testes automáticos (Node 18 ou mais novo)
```bash
node --test tests/*.test.js
```
Cobrem líquidos, explosões, fogo, elementos e receitas novas, mundos, traduções, IDs antigos (para os saves continuarem abrindo) e um limite de desempenho. A interface (`ui.js`, `main.js`, `audio.js`) não é coberta: teste no navegador.

---

## 5. Como Contribuir (Open Source · GPL v3)

Contribuições são muito bem-vindas! Se quiser corrigir bugs, criar novos elementos, reações químicas, dioramas ou melhorias de desempenho:

1. Faça um **Fork** do repositório no GitHub.
2. Crie uma branch para sua alteração:
   ```bash
   git checkout -b feat/meu-novo-elemento
   ```
3. Faça commits claros e objetivos.
4. Garanta que o jogo continua rodando em **HTML/CSS/JS puro** sem dependências de build e que todos os novos elementos tenham tradução em **PT-BR e EN**.
5. Abra um **Pull Request** descrevendo o que você criou ou corrigiu.

> **Nota sobre a Licença (GNU GPL v3):** todas as contribuições enviadas a este projeto e quaisquer versões derivadas distribuídas publicamente permanecem licenciadas sob a **GNU General Public License v3.0**, mantendo o Dorvim Sandbox sempre livre e aberto para toda a comunidade.
