(() => {
  'use strict';

  const STORAGE_KEY = 'gadzhe_games_anniversary_v1';

  const BOARDS = {
    board1: {
      id: 'board1',
      headerLabel: 'Година №1 — Основна Игра',
      editionTag: 'НИВО 1 • ГОДИНА №1 — ОСНОВНА ИГРА',
      victoryTitle: 'Ниво 1 завършено!',
      shareTitle: 'ГАДЖЕ GAMES • Connections №1 (19.12.2025 – 19.12.2026)',
      categories: [
        {
          color: 'yellow',
          emoji: '🟨',
          title: 'ГРАДОВЕ, В КОИТО МЕ ВОДИ НА ГАЛЕРИИ',
          words: ['МАЛАГА', 'ПЕРНИК', 'БУКУРЕЩ', 'ПАРИЖ'],
          note: '942 снимки на изкуство, Салвадор Дали сред винкелите и един скелет на 4-тия час в Лувъра!'
        },
        {
          color: 'green',
          emoji: '🟩',
          title: 'КУЛИНАРНИ СЮЖЕТНИ ОБРАТИ',
          words: ['ТАРТАР', 'ОХЛЮВИ', 'БУРГЕР', 'БАЗАР'],
          note: 'От Коледния базар преди среща №1 до суровия телешки тартар в Париж и плана за Five Guys в София!'
        },
        {
          color: 'blue',
          emoji: '🟦',
          title: 'ИГРИ И ЕКРАННИ МАНЯЩИНИ',
          words: ['СПЛЕНДОР', 'ФЛИПЕР', 'УЪРДЪЛ', 'ДЕЛЕНА'],
          note: 'Честита историческа първа победа на Splendor (14.12) и вечна вярност към Team Delena!'
        },
        {
          color: 'purple',
          emoji: '🟪',
          title: 'ДУМИ ОТ НАШИЯ ТАЕН РЕЧНИК',
          words: ['СОПОЛИ', 'ПЕТЪК', 'СЛАВЧО', 'АМАЗОНКА'],
          note: 'От „чаках да ми потекат сополи“, през танца „петък, петък, петъъъъък!“, до лъка и лъвчето Славчо от Дюни!'
        }
      ]
    },
    board2: {
      id: 'board2',
      headerLabel: 'Ниво 2: Бис за Шампиони',
      editionTag: 'НИВО 2 • БИС ЗА ШАМПИОНИ',
      victoryTitle: 'Ниво 2 завършено!',
      shareTitle: 'ГАДЖЕ GAMES • Connections №2 (Бис за Шампиони)',
      categories: [
        {
          color: 'yellow',
          emoji: '🟨',
          title: 'ХУДОЖНИЦИ ОТ НАШАТА ГОДИНА',
          words: ['ПИКАСО', 'ДАЛИ', 'ВАН ГОГ', 'РОДЕН'],
          note: 'Пълен курс по история на изкуството от Малага до Париж!'
        },
        {
          color: 'green',
          emoji: '🟩',
          title: 'ПЛАНИНСКИ И ЕЗЕРНИ БЯГСТВА',
          words: ['БОРОВЕЦ', 'ПРАВЕЦ', 'БЕЛЧИН', 'ВЕЛИНГРАД'],
          note: 'От Свети Валентин край езерото и рождения ти ден в Боровец до Рила!'
        },
        {
          color: 'blue',
          emoji: '🟦',
          title: 'НЕЗАБРАВИМИ СЦЕНИ НА ЖИВО',
          words: ['ЦИРК', 'ОПЕРА', 'ПОЕТИТЕ', 'ЩУТГАРТ'],
          note: 'Cirque du Soleil OVO, Турандот, Поетите Live в НДК и билетите за Roger Waters през 2027!'
        },
        {
          color: 'purple',
          emoji: '🟪',
          title: 'СРЕДНОЩНИ КОМПРОМАТИ',
          words: ['СТИКЕРИ', 'ШОРТИ', 'ХАЛАТИ', 'ПЛАТНО'],
          note: '15 котешки стикера под натиск, шортите с 30 твои лица и рисуването в 02:33 ч.!'
        }
      ]
    }
  };

  const WORDLE_SECRET = 'ГАДЖЕ';
  const WORDLE_MAX_ROWS = 6;
  const WORDLE_LEN = 5;
  const WORDLE_KB_ROWS = [
    ['Я', 'В', 'Е', 'Р', 'Т', 'Ъ', 'У', 'И', 'О', 'П', 'Ч'],
    ['А', 'С', 'Д', 'Ф', 'Г', 'Х', 'Й', 'К', 'Л', 'Ш', 'Щ'],
    ['ВЪВЕДИ', 'З', 'Ь', 'Ц', 'Ж', 'Б', 'Н', 'М', 'Ю', '⌫']
  ];
  const BG_ALPHABET = new Set(
    WORDLE_KB_ROWS.flat().filter((k) => k !== 'ВЪВЕДИ' && k !== '⌫')
  );

  // =========================================
  // STATE MANAGEMENT
  // =========================================
  function createBoardState(boardId) {
    const words = BOARDS[boardId].categories.flatMap((cat) =>
      cat.words.map((word) => ({ word, color: cat.color }))
    );
    return {
      remainingWords: smartShuffleWords(words, BOARDS[boardId].categories),
      solvedColors: [],
      selectedWords: [],
      maxHearts: 4,
      hearts: 4,
      triedCombos: [],
      guessHistory: []
    };
  }

  function createInitialState() {
    return {
      view: 'splash', // 'splash' | 'board1' | 'board2' | 'wordle'
      unlockedBoard2: false,
      unlockedWordle: false,
      boards: {
        board1: createBoardState('board1'),
        board2: createBoardState('board2')
      },
      wordle: {
        guesses: [],
        currentGuess: '',
        status: 'playing' // 'playing' | 'won' | 'lost'
      }
    };
  }

  let state = loadState();
  let isAnimating = false;
  let resetArmedUntil = 0;
  let latinHintShown = false;
  let lifelineAction = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.boards || !parsed.boards.board1 || !parsed.wordle) {
        return createInitialState();
      }
      // Ensure structural defaults
      const fresh = createInitialState();
      return {
        ...fresh,
        ...parsed,
        boards: {
          board1: { ...fresh.boards.board1, ...parsed.boards.board1 },
          board2: { ...fresh.boards.board2, ...parsed.boards.board2 }
        },
        wordle: { ...fresh.wordle, ...parsed.wordle }
      };
    } catch (_) {
      return createInitialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota / private mode failures
    }
  }

  // =========================================
  // SHUFFLE & WORD HELPERS
  // =========================================
  function fisherYates(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function maxSameCategoryInAnyRow(items) {
    let maxCount = 0;
    for (let r = 0; r < items.length; r += 4) {
      const row = items.slice(r, r + 4);
      const counts = {};
      for (const item of row) {
        counts[item.color] = (counts[item.color] || 0) + 1;
        if (counts[item.color] > maxCount) maxCount = counts[item.color];
      }
    }
    return maxCount;
  }

  function smartShuffleWords(items) {
    if (items.length <= 4) return fisherYates(items);
    let candidate = fisherYates(items);
    // Prefer at most 2 of the same category on any row; guarantee never all 4 on one row.
    for (let attempt = 0; attempt < 80; attempt++) {
      const shuffled = fisherYates(items);
      const maxRow = maxSameCategoryInAnyRow(shuffled);
      if (maxRow <= 2) return shuffled;
      if (maxRow < 4) candidate = shuffled;
    }
    return candidate;
  }

  // =========================================
  // DOM REFERENCES
  // =========================================
  const el = {
    header: document.getElementById('app-header'),
    headerLevelLabel: document.getElementById('header-level-label'),
    levelSwitcher: document.getElementById('level-switcher'),
    pillBoard2: document.getElementById('pill-board2'),
    pillWordle: document.getElementById('pill-wordle'),
    btnHome: document.getElementById('btn-home'),
    btnReset: document.getElementById('btn-reset'),
    btnHelp: document.getElementById('btn-help'),

    viewSplash: document.getElementById('view-splash'),
    btnStartGame: document.getElementById('btn-start-game'),

    viewConnections: document.getElementById('view-connections'),
    connEditionTag: document.getElementById('conn-edition-tag'),
    connInstruction: document.getElementById('conn-instruction'),
    solvedBanners: document.getElementById('solved-banners'),
    connectionsGrid: document.getElementById('connections-grid'),
    connHud: document.getElementById('conn-hud'),
    heartsContainer: document.getElementById('hearts-container'),
    btnShuffle: document.getElementById('btn-shuffle'),
    btnDeselect: document.getElementById('btn-deselect'),
    btnSubmit: document.getElementById('btn-submit'),

    connVictoryPanel: document.getElementById('conn-victory-panel'),
    connVictoryTitle: document.getElementById('conn-victory-title'),
    connEmojiGrid: document.getElementById('conn-emoji-grid'),
    btnCopyConn: document.getElementById('btn-copy-conn'),
    btnUnlockWordle: document.getElementById('btn-unlock-wordle'),
    btnPlayBonus: document.getElementById('btn-play-bonus'),

    viewWordle: document.getElementById('view-wordle'),
    wordleBoard: document.getElementById('wordle-board'),
    wordleSolvedBar: document.getElementById('wordle-solved-bar'),
    btnOpenFinale: document.getElementById('btn-open-finale'),
    btnCopyWordleInline: document.getElementById('btn-copy-wordle-inline'),
    wordleKeyboard: document.getElementById('wordle-keyboard'),

    modalLifeline: document.getElementById('modal-lifeline'),
    lifelineTitle: document.getElementById('lifeline-title'),
    lifelineMessage: document.getElementById('lifeline-message'),
    btnLifelineAccept: document.getElementById('btn-lifeline-accept'),

    modalHowto: document.getElementById('modal-howto'),
    btnCloseHowto: document.getElementById('btn-close-howto'),

    modalFinale: document.getElementById('modal-finale'),
    btnCloseFinale: document.getElementById('btn-close-finale'),
    wordleEmojiGrid: document.getElementById('wordle-emoji-grid'),
    btnCopyWordle: document.getElementById('btn-copy-wordle'),
    btnFinaleBoard2: document.getElementById('btn-finale-board2'),
    btnFinaleBoard1: document.getElementById('btn-finale-board1'),

    toastContainer: document.getElementById('toast-container'),
    confettiCanvas: document.getElementById('confetti-canvas')
  };

  // =========================================
  // TOAST & CLIPBOARD
  // =========================================
  function showToast(message, options = {}) {
    const { duration = 2300, warm = false } = options;
    // Keep at most 2 active toasts so screen never clogs
    while (el.toastContainer.children.length >= 2) {
      el.toastContainer.firstChild.remove();
    }
    const toast = document.createElement('div');
    toast.className = warm ? 'toast toast-warm' : 'toast';
    toast.textContent = message;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 210);
    }, duration);
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  // =========================================
  // CONFETTI ENGINE
  // =========================================
  const confetti = (() => {
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext('2d');
    const colors = ['#B81D24', '#B68D40', '#F9DF6D', '#A0C35A', '#B0C4EF', '#BA81C5', '#FAF7F2'];
    let particles = [];
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function launch(count = 90) {
      resize();
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
        const speed = 5 + Math.random() * 8.5;
        particles.push({
          x: w * (0.2 + Math.random() * 0.6),
          y: h * (0.35 + Math.random() * 0.25),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 2,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
          decay: 0.006 + Math.random() * 0.006
        });
      }
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      particles = particles.filter((p) => p.life > 0 && p.y < h + 40);
      for (const p of particles) {
        p.vy += 0.22;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.life -= p.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafId = null;
      }
    }

    window.addEventListener('resize', () => {
      if (particles.length > 0) resize();
    });

    return { launch };
  })();

  // =========================================
  // VIEW ROUTING & HEADER
  // =========================================
  function navigate(viewName) {
    state.view = viewName;
    saveState();
    renderApp();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderHeader() {
    const onSplash = state.view === 'splash';
    el.header.classList.toggle('hidden', onSplash);
    if (onSplash) return;

    if (state.view === 'board1' || state.view === 'board2') {
      el.headerLevelLabel.textContent = BOARDS[state.view].headerLabel;
    } else if (state.view === 'wordle') {
      el.headerLevelLabel.textContent = 'Финал: Думата на Годината';
    }

    const showSwitcher = state.unlockedBoard2 || state.unlockedWordle;
    el.levelSwitcher.classList.toggle('hidden', !showSwitcher);
    el.pillBoard2.classList.toggle('hidden', !state.unlockedBoard2);
    el.pillWordle.classList.toggle('hidden', !state.unlockedWordle);

    const pills = el.levelSwitcher.querySelectorAll('.lvl-pill');
    pills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.switch === state.view);
    });
  }

  function renderApp() {
    renderHeader();

    el.viewSplash.classList.toggle('hidden', state.view !== 'splash');
    el.viewConnections.classList.toggle(
      'hidden',
      state.view !== 'board1' && state.view !== 'board2'
    );
    el.viewWordle.classList.toggle('hidden', state.view !== 'wordle');

    if (state.view === 'board1' || state.view === 'board2') {
      renderConnectionsView(state.view);
    } else if (state.view === 'wordle') {
      renderWordleView();
    }
  }

  // =========================================
  // CONNECTIONS LOGIC & RENDERING
  // =========================================
  function activeBoardId() {
    return state.view === 'board2' ? 'board2' : 'board1';
  }

  function fitTileText(tileEl) {
    const label = tileEl.querySelector('.tile-label');
    if (!label) return;

    const maxFont = window.innerWidth <= 400 ? 13.5 : 14.5;
    const minFont = 8.5;
    const availW = tileEl.clientWidth - 10;
    const availH = tileEl.clientHeight - 10;
    if (availW <= 0 || availH <= 0) return;

    let size = maxFont;
    label.style.fontSize = size + 'px';
    while (size > minFont && (label.scrollWidth > availW || label.scrollHeight > availH)) {
      size -= 0.5;
      label.style.fontSize = size + 'px';
    }
  }

  function fitAllTileTexts() {
    const tiles = el.connectionsGrid.querySelectorAll('.conn-tile');
    tiles.forEach(fitTileText);
  }

  function createHeartSVG() {
    return `
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
      </svg>
    `;
  }

  function renderHearts(bState) {
    el.heartsContainer.innerHTML = '';
    const total = Math.max(bState.maxHearts, bState.hearts);
    for (let i = 0; i < total; i++) {
      const span = document.createElement('span');
      const isFilled = i < bState.hearts;
      span.className = 'heart-icon ' + (isFilled ? 'filled' : 'lost');
      span.innerHTML = createHeartSVG();
      el.heartsContainer.appendChild(span);
    }
    el.heartsContainer.setAttribute(
      'aria-label',
      `Оставащи опити: ${bState.hearts} от ${total}`
    );
  }

  function buildConnectionsShareText(boardId) {
    const board = BOARDS[boardId];
    const bState = state.boards[boardId];
    const grid = bState.guessHistory.map((row) => row.join('')).join('\n');
    return `${board.shareTitle}\n${grid}`;
  }

  function renderConnectionsView(boardId, animateShuffle = false) {
    const board = BOARDS[boardId];
    const bState = state.boards[boardId];

    el.connEditionTag.textContent = board.editionTag;

    const allSolved = bState.solvedColors.length === 4;
    el.connInstruction.textContent = allSolved
      ? 'Всички категории са разкрити!'
      : 'Създай четири групи от по четири думи.';

    // Render solved banners
    el.solvedBanners.innerHTML = '';
    for (const color of bState.solvedColors) {
      const cat = board.categories.find((c) => c.color === color);
      if (!cat) continue;
      const banner = document.createElement('article');
      banner.className = `solved-banner cat-${cat.color}`;
      banner.innerHTML = `
        <h3 class="banner-title">${cat.title}</h3>
        <p class="banner-words">${cat.words.join(', ')}</p>
        <p class="banner-note">${cat.note}</p>
      `;
      el.solvedBanners.appendChild(banner);
    }

    // Render remaining 4x4 grid tiles
    el.connectionsGrid.innerHTML = '';
    for (const item of bState.remainingWords) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'conn-tile';
      if (bState.selectedWords.includes(item.word)) {
        tile.classList.add('selected');
      }
      if (animateShuffle) {
        tile.classList.add('shuffle-in');
      }
      tile.dataset.word = item.word;
      tile.setAttribute('aria-pressed', bState.selectedWords.includes(item.word) ? 'true' : 'false');

      const label = document.createElement('span');
      label.className = item.word.includes(' ') ? 'tile-label multi-word' : 'tile-label';
      label.textContent = item.word;
      tile.appendChild(label);

      tile.addEventListener('click', () => onTileTap(boardId, item.word));
      el.connectionsGrid.appendChild(tile);
    }

    requestAnimationFrame(fitAllTileTexts);

    // HUD vs Victory Summary
    el.connHud.classList.toggle('hidden', allSolved);
    el.connVictoryPanel.classList.toggle('hidden', !allSolved);

    if (!allSolved) {
      renderHearts(bState);
      el.btnDeselect.disabled = bState.selectedWords.length === 0;
      el.btnSubmit.disabled = bState.selectedWords.length !== 4;
    } else {
      el.connVictoryTitle.textContent = board.victoryTitle;
      el.connEmojiGrid.textContent = bState.guessHistory.map((r) => r.join('')).join('\n');

      // Show relevant progression actions
      if (boardId === 'board1') {
        el.btnUnlockWordle.textContent = 'Отключи Финалния Wordle (5 букви) →';
        el.btnPlayBonus.textContent = state.boards.board2.solvedColors.length === 4
          ? 'Прегледай Бонус Connections №2'
          : 'Бонус Connections №2 (Още Спомени)';
        el.btnPlayBonus.classList.remove('hidden');
      } else {
        el.btnUnlockWordle.textContent = state.wordle.status === 'won'
          ? 'Виж Финалния Wordle & Картичката ❤️'
          : 'Към Финалния Wordle (5 букви) →';
        el.btnPlayBonus.textContent = 'Обратно към Ниво 1';
        el.btnPlayBonus.classList.remove('hidden');
      }
    }
  }

  function onTileTap(boardId, word) {
    if (isAnimating) return;
    const bState = state.boards[boardId];
    const idx = bState.selectedWords.indexOf(word);

    if (idx >= 0) {
      bState.selectedWords.splice(idx, 1);
    } else {
      if (bState.selectedWords.length >= 4) {
        return;
      }
      bState.selectedWords.push(word);
    }

    saveState();

    // Update DOM selections immediately without full re-render to avoid text-reflow jitter
    const tiles = el.connectionsGrid.querySelectorAll('.conn-tile');
    tiles.forEach((tile) => {
      const active = bState.selectedWords.includes(tile.dataset.word);
      tile.classList.toggle('selected', active);
      tile.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    el.btnDeselect.disabled = bState.selectedWords.length === 0;
    el.btnSubmit.disabled = bState.selectedWords.length !== 4;
  }

  function onShuffle(boardId) {
    if (isAnimating) return;
    const bState = state.boards[boardId];
    bState.remainingWords = fisherYates(bState.remainingWords);
    saveState();
    renderConnectionsView(boardId, true);
  }

  function onDeselect(boardId) {
    if (isAnimating) return;
    const bState = state.boards[boardId];
    if (bState.selectedWords.length === 0) return;
    bState.selectedWords = [];
    saveState();
    renderConnectionsView(boardId);
  }

  function getSelectedTileElements(words) {
    const map = new Map();
    el.connectionsGrid.querySelectorAll('.conn-tile').forEach((tile) => {
      if (words.includes(tile.dataset.word)) {
        map.set(tile.dataset.word, tile);
      }
    });
    // Preserve visual DOM order for sequential hop
    return Array.from(el.connectionsGrid.querySelectorAll('.conn-tile')).filter((tile) =>
      words.includes(tile.dataset.word)
    );
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function onSubmitGuess(boardId) {
    if (isAnimating) return;
    const board = BOARDS[boardId];
    const bState = state.boards[boardId];
    if (bState.selectedWords.length !== 4) return;

    const selected = bState.selectedWords.slice();
    const comboKey = selected.slice().sort().join('|');

    // Duplicate guess safeguard
    if (bState.triedCombos.includes(comboKey)) {
      showToast('Вече пробва тази комбинация!');
      return;
    }

    isAnimating = true;
    el.btnSubmit.disabled = true;

    // Sequential NYT hop animation on selected tiles
    const selectedTiles = getSelectedTileElements(selected);
    selectedTiles.forEach((tile, i) => {
      setTimeout(() => tile.classList.add('hop'), i * 55);
    });
    await sleep(360);
    selectedTiles.forEach((tile) => tile.classList.remove('hop'));

    // Map selected words to categories
    const wordToCat = new Map();
    for (const cat of board.categories) {
      for (const w of cat.words) wordToCat.set(w, cat);
    }

    const catsOfSelection = selected.map((w) => wordToCat.get(w));
    const counts = {};
    for (const c of catsOfSelection) {
      counts[c.color] = (counts[c.color] || 0) + 1;
    }

    const matchedCat = board.categories.find((c) => counts[c.color] === 4);
    bState.guessHistory.push(catsOfSelection.map((c) => c.emoji));

    if (matchedCat) {
      selectedTiles.forEach((tile) => tile.classList.add('solve-pop'));
      await sleep(330);

      bState.solvedColors.push(matchedCat.color);
      bState.remainingWords = bState.remainingWords.filter(
        (item) => !matchedCat.words.includes(item.word)
      );
      bState.selectedWords = [];

      if (bState.solvedColors.length === 4) {
        if (boardId === 'board1') {
          state.unlockedWordle = true;
          state.unlockedBoard2 = true;
        }
      }

      saveState();
      isAnimating = false;
      renderApp();

      if (bState.solvedColors.length === 4) {
        confetti.launch(95);
        setTimeout(() => {
          el.connVictoryPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 160);
      }
      return;
    }

    // Wrong guess
    bState.triedCombos.push(comboKey);
    bState.hearts = Math.max(0, bState.hearts - 1);
    saveState();

    const isOneAway = Object.values(counts).some((cnt) => cnt === 3);
    selectedTiles.forEach((tile) => tile.classList.add('shake'));
    renderHearts(bState);

    if (isOneAway) {
      showToast('Много близо — само на една дума разстояние! (3 от 4)', {
        duration: 2700,
        warm: true
      });
    }

    await sleep(440);
    selectedTiles.forEach((tile) => tile.classList.remove('shake'));
    isAnimating = false;
    el.btnSubmit.disabled = bState.selectedWords.length !== 4;

    // Safeguard: never dead-end Lena if all hearts run out
    if (bState.hearts === 0) {
      openLifelineModal(
        'Жокер от Гаджето ❤️',
        'Играта е много проста, ето още 2 бонус живота!',
        'Продължи играта ❤️❤️',
        () => {
          bState.hearts = 2;
          bState.maxHearts = Math.max(bState.maxHearts, 2);
          saveState();
          renderHearts(bState);
        }
      );
    }
  }

  // =========================================
  // WORDLE LOGIC & RENDERING
  // =========================================
  function evaluateWordleGuess(guess, target) {
    const result = new Array(WORDLE_LEN).fill('absent');
    const remaining = {};

    for (let i = 0; i < WORDLE_LEN; i++) {
      if (guess[i] === target[i]) {
        result[i] = 'correct';
      } else {
        const ch = target[i];
        remaining[ch] = (remaining[ch] || 0) + 1;
      }
    }

    for (let i = 0; i < WORDLE_LEN; i++) {
      if (result[i] === 'correct') continue;
      const ch = guess[i];
      if (remaining[ch] > 0) {
        result[i] = 'present';
        remaining[ch] -= 1;
      }
    }

    return result;
  }

  function computeKeyboardStates() {
    const priority = { absent: 1, present: 2, correct: 3 };
    const map = {};
    for (const guess of state.wordle.guesses) {
      const states = evaluateWordleGuess(guess, WORDLE_SECRET);
      for (let i = 0; i < WORDLE_LEN; i++) {
        const ch = guess[i];
        const st = states[i];
        if (!map[ch] || priority[st] > priority[map[ch]]) {
          map[ch] = st;
        }
      }
    }
    return map;
  }

  function buildWordleShareText() {
    const tries = state.wordle.status === 'won' ? state.wordle.guesses.length : 'X';
    const emojiRows = state.wordle.guesses
      .map((guess) =>
        evaluateWordleGuess(guess, WORDLE_SECRET)
          .map((st) => (st === 'correct' ? '🟩' : st === 'present' ? '🟨' : '⬜'))
          .join('')
      )
      .join('\n');
    return `ГАДЖЕ GAMES • Финален Wordle ${tries}/${WORDLE_MAX_ROWS}\n${emojiRows}`;
  }

  function buildWordleEmojiOnly() {
    return state.wordle.guesses
      .map((guess) =>
        evaluateWordleGuess(guess, WORDLE_SECRET)
          .map((st) => (st === 'correct' ? '🟩' : st === 'present' ? '🟨' : '⬜'))
          .join('')
      )
      .join('\n');
  }

  function renderWordleBoard() {
    el.wordleBoard.innerHTML = '';
    const { guesses, currentGuess } = state.wordle;

    for (let r = 0; r < WORDLE_MAX_ROWS; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wordle-row';
      rowEl.dataset.row = String(r);

      const submittedGuess = guesses[r];
      const evalStates = submittedGuess ? evaluateWordleGuess(submittedGuess, WORDLE_SECRET) : null;
      const isCurrentRow = r === guesses.length && state.wordle.status === 'playing';

      for (let c = 0; c < WORDLE_LEN; c++) {
        const cell = document.createElement('div');
        cell.className = 'wordle-cell';
        if (submittedGuess) {
          cell.textContent = submittedGuess[c];
          cell.classList.add('filled', `state-${evalStates[c]}`);
        } else if (isCurrentRow && currentGuess[c]) {
          cell.textContent = currentGuess[c];
          cell.classList.add('filled');
        }
        rowEl.appendChild(cell);
      }

      el.wordleBoard.appendChild(rowEl);
    }
  }

  function renderWordleKeyboard() {
    el.wordleKeyboard.innerHTML = '';
    const keyStates = computeKeyboardStates();

    for (const row of WORDLE_KB_ROWS) {
      const rowEl = document.createElement('div');
      rowEl.className = 'kb-row';

      for (const key of row) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kb-key';
        btn.textContent = key;
        btn.dataset.key = key;

        if (key === 'ВЪВЕДИ') {
          btn.classList.add('kb-enter');
          btn.setAttribute('aria-label', 'Въведи дума');
        } else if (key === '⌫') {
          btn.classList.add('kb-backspace');
          btn.setAttribute('aria-label', 'Изтрий буква');
        } else if (keyStates[key]) {
          btn.classList.add(`state-${keyStates[key]}`);
        }

        btn.addEventListener('click', () => handleWordleKey(key));
        rowEl.appendChild(btn);
      }

      el.wordleKeyboard.appendChild(rowEl);
    }
  }

  function renderWordleView() {
    renderWordleBoard();
    renderWordleKeyboard();
    el.wordleSolvedBar.classList.toggle('hidden', state.wordle.status !== 'won');
  }

  async function handleWordleKey(key) {
    if (state.view !== 'wordle' || isAnimating) return;
    if (state.wordle.status !== 'playing') return;

    if (key === '⌫' || key === 'Backspace') {
      if (state.wordle.currentGuess.length > 0) {
        state.wordle.currentGuess = state.wordle.currentGuess.slice(0, -1);
        saveState();
        renderWordleBoard();
      }
      return;
    }

    if (key === 'ВЪВЕДИ' || key === 'Enter') {
      await submitWordleGuess();
      return;
    }

    const upper = key.toLocaleUpperCase('bg-BG') === 'Ѝ' ? 'И' : key.toLocaleUpperCase('bg-BG');
    if (BG_ALPHABET.has(upper) && state.wordle.currentGuess.length < WORDLE_LEN) {
      state.wordle.currentGuess += upper;
      saveState();
      renderWordleBoard();
    }
  }

  async function submitWordleGuess() {
    const guess = state.wordle.currentGuess;
    const rowIdx = state.wordle.guesses.length;
    const rowEl = el.wordleBoard.querySelector(`.wordle-row[data-row="${rowIdx}"]`);

    if (guess.length < WORDLE_LEN) {
      if (rowEl) {
        rowEl.classList.remove('shake');
        void rowEl.offsetWidth;
        rowEl.classList.add('shake');
      }
      showToast('Трябват ти 5 букви!');
      return;
    }

    // Validate all characters are uppercase Cyrillic А-Я
    if (!/^[\u0410-\u042F]{5}$/.test(guess)) {
      if (rowEl) {
        rowEl.classList.remove('shake');
        void rowEl.offsetWidth;
        rowEl.classList.add('shake');
      }
      showToast('Използвай само български букви!');
      return;
    }

    isAnimating = true;
    const evalStates = evaluateWordleGuess(guess, WORDLE_SECRET);

    // Flip animation cell-by-cell
    if (rowEl) {
      const cells = rowEl.querySelectorAll('.wordle-cell');
      for (let i = 0; i < WORDLE_LEN; i++) {
        const cell = cells[i];
        setTimeout(() => {
          cell.classList.add('flip');
          setTimeout(() => {
            cell.classList.add(`state-${evalStates[i]}`);
          }, 220);
        }, i * 115);
      }
    }

    await sleep(WORDLE_LEN * 115 + 340);

    state.wordle.guesses.push(guess);
    state.wordle.currentGuess = '';

    if (guess === WORDLE_SECRET) {
      state.wordle.status = 'won';
      saveState();
      renderWordleKeyboard();
      el.wordleSolvedBar.classList.remove('hidden');

      // Winning bounce on the solved row
      if (rowEl) {
        const cells = rowEl.querySelectorAll('.wordle-cell');
        cells.forEach((cell, i) => {
          setTimeout(() => cell.classList.add('win-bounce'), i * 75);
        });
      }

      confetti.launch(130);
      setTimeout(() => confetti.launch(75), 520);
      await sleep(700);
      isAnimating = false;
      openFinaleModal();
      return;
    }

    if (state.wordle.guesses.length >= WORDLE_MAX_ROWS) {
      state.wordle.status = 'lost';
      saveState();
      renderWordleKeyboard();
      isAnimating = false;

      openLifelineModal(
        'Жокер от Гаджето ❤️',
        'Играта е много проста! Тайната дума е от 5 букви, започва с „Г“ и е любимото ни обръщение — опитай отново!',
        'Опитай пак ❤️',
        () => {
          state.wordle = { guesses: [], currentGuess: '', status: 'playing' };
          saveState();
          renderWordleView();
        }
      );
      return;
    }

    saveState();
    renderWordleKeyboard();
    isAnimating = false;
  }

  // =========================================
  // MODALS
  // =========================================
  function openLifelineModal(title, message, btnText, onAccept) {
    el.lifelineTitle.textContent = title;
    el.lifelineMessage.textContent = message;
    el.btnLifelineAccept.textContent = btnText;
    lifelineAction = onAccept;
    el.modalLifeline.classList.remove('hidden');
  }

  function closeLifelineModal() {
    el.modalLifeline.classList.add('hidden');
    if (typeof lifelineAction === 'function') {
      const fn = lifelineAction;
      lifelineAction = null;
      fn();
    }
  }

  function openFinaleModal() {
    el.wordleEmojiGrid.textContent = buildWordleEmojiOnly();
    el.modalFinale.classList.remove('hidden');
  }

  function closeFinaleModal() {
    el.modalFinale.classList.add('hidden');
  }

  function anyModalOpen() {
    return (
      !el.modalLifeline.classList.contains('hidden') ||
      !el.modalHowto.classList.contains('hidden') ||
      !el.modalFinale.classList.contains('hidden')
    );
  }

  // =========================================
  // EVENT BINDINGS
  // =========================================
  el.btnStartGame.addEventListener('click', () => {
    navigate('board1');
  });

  el.btnHome.addEventListener('click', () => {
    navigate('splash');
  });

  el.levelSwitcher.querySelectorAll('.lvl-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      if (isAnimating) return;
      navigate(pill.dataset.switch);
    });
  });

  el.btnReset.addEventListener('click', () => {
    if (isAnimating) return;
    const now = Date.now();
    if (now < resetArmedUntil) {
      resetArmedUntil = 0;
      state = createInitialState();
      saveState();
      renderApp();
      showToast('Играта е нулирана — приятно решаване!');
    } else {
      resetArmedUntil = now + 3500;
      showToast('Натисни отново бутона ↻ за нова игра', { duration: 3000 });
    }
  });

  el.btnHelp.addEventListener('click', () => {
    el.modalHowto.classList.remove('hidden');
  });

  el.btnCloseHowto.addEventListener('click', () => {
    el.modalHowto.classList.add('hidden');
  });

  el.modalHowto.addEventListener('click', (e) => {
    if (e.target === el.modalHowto) el.modalHowto.classList.add('hidden');
  });

  el.btnShuffle.addEventListener('click', () => onShuffle(activeBoardId()));
  el.btnDeselect.addEventListener('click', () => onDeselect(activeBoardId()));
  el.btnSubmit.addEventListener('click', () => onSubmitGuess(activeBoardId()));

  el.btnCopyConn.addEventListener('click', async () => {
    const ok = await copyToClipboard(buildConnectionsShareText(activeBoardId()));
    showToast(ok ? 'Резултатът е копиран! 📋' : 'Маркирай и копирай решетката горе.');
  });

  el.btnUnlockWordle.addEventListener('click', () => {
    state.unlockedWordle = true;
    navigate('wordle');
    if (state.wordle.status === 'won') {
      openFinaleModal();
    }
  });

  el.btnPlayBonus.addEventListener('click', () => {
    if (activeBoardId() === 'board1') {
      state.unlockedBoard2 = true;
      navigate('board2');
    } else {
      navigate('board1');
    }
  });

  el.btnLifelineAccept.addEventListener('click', closeLifelineModal);

  el.btnOpenFinale.addEventListener('click', openFinaleModal);
  el.btnCloseFinale.addEventListener('click', closeFinaleModal);
  el.modalFinale.addEventListener('click', (e) => {
    if (e.target === el.modalFinale) closeFinaleModal();
  });

  async function handleCopyWordle() {
    const ok = await copyToClipboard(buildWordleShareText());
    showToast(ok ? 'Wordle резултатът е копиран! 📋' : 'Копирането не е налично тук.');
  }

  el.btnCopyWordle.addEventListener('click', handleCopyWordle);
  el.btnCopyWordleInline.addEventListener('click', handleCopyWordle);

  el.btnFinaleBoard2.addEventListener('click', () => {
    closeFinaleModal();
    state.unlockedBoard2 = true;
    navigate('board2');
  });

  el.btnFinaleBoard1.addEventListener('click', () => {
    closeFinaleModal();
    navigate('board1');
  });

  // Physical keyboard support for Wordle
  document.addEventListener('keydown', (e) => {
    if (state.view !== 'wordle' || anyModalOpen()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Enter' || e.key === 'Backspace') {
      e.preventDefault();
      handleWordleKey(e.key);
      return;
    }

    if (e.key.length === 1) {
      const upper = e.key.toLocaleUpperCase('bg-BG') === 'Ѝ' ? 'И' : e.key.toLocaleUpperCase('bg-BG');
      if (BG_ALPHABET.has(upper)) {
        e.preventDefault();
        handleWordleKey(upper);
      } else if (/^[a-zA-Z]$/.test(e.key) && !latinHintShown) {
        latinHintShown = true;
        showToast('Превключи на българска кирилица или ползвай клавиатурата долу!');
      }
    }
  });

  window.addEventListener('resize', () => {
    if (state.view === 'board1' || state.view === 'board2') {
      fitAllTileTexts();
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (state.view === 'board1' || state.view === 'board2') {
        fitAllTileTexts();
      }
    });
  }

  // Initial render
  renderApp();
})();
