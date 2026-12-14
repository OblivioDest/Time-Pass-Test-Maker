const STORAGE_KEY = 'quizmaster_tests_v1';
const NOTES_STORAGE_KEY = 'quizmaster_notes_v1';
const STATS_STORAGE_KEY = 'quizmaster_stats_v1';
const NOTE_STATS_STORAGE_KEY = 'quizmaster_note_stats_v1';
const STARRED_STORAGE_KEY = 'quizmaster_starred_v1';
const TIMER_CFG_KEY = 'quizmaster_timer_cfg_v1';
const THEME_KEY = 'quizmaster_theme_v1';
const ADMIN_SESSION_KEY = 'quizmaster_admin_unlocked';
const LETTERS = ['A', 'B', 'C', 'D'];

const MARKS_CORRECT = 1.0;
const MARKS_WRONG = -0.25;
const STREAK_FOR_GREEN = 3;

const ADMIN_PIN_HASH = "52912653ba1b1b5f9916d37030c85d017c5cd6327c26b1ab2ae36819c8f223b3";

const DEFAULT_TESTS = [
  {
    id: 'test-mgmt-ch1',
    category: 'Management',
    title: 'Chapter 1: Principles of Administrative Management',
    description: 'Henri Fayol\'s 14 Principles, Scalar Chain, and Unity of Command.',
    questions: [
      {
        id: 'q-m101',
        text: 'In Henri Fayol\'s principles of management, which concept allows two subordinates at the same level in different departments to communicate directly with each other during emergencies instead of following the strict line of authority?',
        options: [
          'Esprit de Corps',
          'Gang Plank (in Scalar Chain)',
          'Unity of Direction',
          'Subordination of Individual Interest'
        ],
        correctIndex: 1,
        summary: '• Correct Answer: Gang Plank (Option B)\n• Scalar Chain: Refers to the formal line of authority and communication running from the highest executive to the lowest subordinate.\n• Gang Plank Exception: To prevent delays in urgent situations, Fayol introduced the "Gang Plank" (bridge), permitting horizontal communication between employees at the same hierarchical level provided their immediate superiors are informed.'
      },
      {
        id: 'q-m102',
        text: 'Which principle of management states that an employee should receive orders from one and only one superior to avoid confusion and conflict of authority?',
        options: [
          'Unity of Command',
          'Unity of Direction',
          'Centralization',
          'Order'
        ],
        correctIndex: 0,
        summary: '• Correct Answer: Unity of Command (Option A)\n• Key Distinction: Unity of Command focuses on individual employees ("one subordinate, one boss"), whereas Unity of Direction focuses on organizational activities ("one head and one plan" for a group of activities having the same objective).'
      }
    ]
  },
  {
    id: 'test-mgmt-ch2',
    category: 'Management',
    title: 'Chapter 2: Core Functions & Span of Control',
    description: 'Planning, Organizing, Staffing, Directing, and Controlling (POSDCORB).',
    questions: [
      {
        id: 'q-m201',
        text: 'What happens to the organizational structure when a company adopts a "Wide Span of Management" (Span of Control)?',
        options: [
          'The organization becomes taller with more hierarchical levels',
          'The organization becomes flatter with fewer hierarchical levels',
          'Supervisors oversee fewer subordinates directly',
          'Communication channels become longer and slower'
        ],
        correctIndex: 1,
        summary: '• Correct Answer: Flatter structure with fewer levels (Option B)\n• Span of Control: Refers to the number of subordinates that a manager or supervisor can directly and effectively manage.\n• Wide vs. Narrow: A wide span results in fewer management layers (flat structure), while a narrow span creates multiple hierarchical tiers (tall structure).'
      }
    ]
  }
];

const DEFAULT_NOTE_DECKS = [
  {
    id: 'note-deck-1',
    category: 'Indian Constitution',
    title: 'Part V (Ch IV): Union Judiciary & Supreme Court',
    description: 'High-yield revision cards on Articles 124 to 147 for quick active recall.',
    cards: [
      {
        id: 'nc-101',
        front: 'Article 124 — Establishment & Constitution of Supreme Court',
        back: '• Appointed by the President by warrant under hand and seal.\n• Qualification: Citizen of India + (a) 5 years as High Court Judge OR (b) 10 years as High Court Advocate OR (c) Distinguished Jurist in President\'s opinion.\n• Tenure: Until 65 years of age (no minimum age or fixed tenure specified).\n• Removal (Art 124(4)): Passed by special majority in both Houses in the same session on grounds of proved misbehaviour or incapacity.'
      },
      {
        id: 'nc-102',
        front: 'Article 129 vs Article 131 vs Article 143',
        back: '• Article 129 (Court of Record): SC judgments have evidentiary value everywhere + power to punish for contempt of itself.\n• Article 131 (Original Jurisdiction): Exclusive authority in federal disputes between Centre & States or between States.\n• Article 143 (Advisory Jurisdiction): President may refer questions of law/fact of public importance to SC (SC opinion is not binding).'
      }
    ]
  },
  {
    id: 'note-deck-2',
    category: 'Management',
    title: 'Quick Revision: Henri Fayol & Taylor Principles',
    description: 'Key administrative vs scientific management flashcards.',
    cards: [
      {
        id: 'nc-201',
        front: 'Scalar Chain & Gang Plank (Henri Fayol)',
        back: '• Scalar Chain: The unbroken line of authority from top management down to the lowest rank.\n• Gang Plank: A shorter emergency bridge allowing two employees at the same level (e.g., E and O) in different departments to communicate directly without going all the way up and down the hierarchy.'
      }
    ]
  }
];

let tests = [];
let noteDecks = [];
let questionStats = {};
let noteCardStats = {};
let starredQuestions = {}; // { "chapterId__questionId": true }
let timerConfig = { mode: 'off', value: 10 };
let activeAdminTestId = null;
let activeAdminNoteDeckId = null;
let selectedDashboardCategory = null;
let selectedNotesCategory = null;

// 1-Step Navigation History Stack (synced with Browser & Phone Back button)
let navHistoryStack = [];
let ignoreNextPopState = false;

let attemptTimerInterval = null;

let currentAttempt = {
  activeTestObj: null,
  sourceTestId: null,
  mode: null,
  userAnswers: {},
  submitted: false,
  currentIndex: 0,
  isCombinedMock: false,
  isMasteryMock: false,
  masteryBucket: null,
  masteryScopeCategory: null,
  isStarredMock: false,
  starredScopeCategory: null,
  starredScopeTestId: null,
  shuffleQuestionsState: false,
  shuffleOptionsState: false,
  timerEnabled: false,
  totalSeconds: 0,
  remainingSeconds: 0,
  elapsedSeconds: 0,
  timerPaused: false,
  timedOut: false
};

let currentNoteReader = {
  activeDeckObj: null,
  originalCards: [],
  mode: 'flip',
  currentIndex: 0,
  isFlipped: false,
  isShuffled: false
};

// ==================== STARRED / IMPORTANT QUESTIONS SYSTEM ====================
function injectStarStyles() {
  if (document.getElementById('star-system-styles')) return;
  const styleEl = document.createElement('style');
  styleEl.id = 'star-system-styles';
  styleEl.textContent = `
    .star-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.24rem 0.65rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--text-muted);
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      transition: var(--transition);
      user-select: none;
    }
    .star-toggle-btn:hover {
      border-color: var(--warning);
      color: var(--warning-text);
      background: var(--warning-bg);
    }
    .star-toggle-btn.is-starred {
      background: var(--warning-bg);
      color: var(--warning-text);
      border-color: var(--warning);
      box-shadow: 0 1px 4px rgba(245, 158, 11, 0.22);
    }
    .star-admin-btn {
      padding: 0.28rem 0.55rem;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-muted);
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
      transition: var(--transition);
    }
    .star-admin-btn:hover,
    .star-admin-btn.is-starred {
      background: var(--warning-bg);
      color: var(--warning);
      border-color: var(--warning);
    }
    .starred-drill-bar {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.14) 0%, rgba(251, 191, 36, 0.08) 100%);
      border: 1.5px solid var(--warning);
      border-radius: var(--radius-md);
      padding: 0.9rem 1.1rem;
      margin-bottom: 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.85rem;
    }
    .mini-pill.pill-star {
      background: var(--warning-bg);
      color: var(--warning-text);
      border-color: var(--warning-border);
    }
    .mode-btn.mode-btn-star {
      background: var(--warning-bg);
      border-color: var(--warning-border);
      color: var(--warning-text);
    }
    .mode-btn.mode-btn-star:hover {
      border-color: var(--warning);
      background: var(--warning-bg);
      filter: brightness(0.97);
    }
  `;
  document.head.appendChild(styleEl);
}

function loadStarredQuestions() {
  const saved = localStorage.getItem(STARRED_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        starredQuestions = parsed;
        return;
      }
    } catch (e) {}
  }
  starredQuestions = {};
}

function saveStarredQuestions() {
  localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(starredQuestions));
}

function isQuestionStarred(statKey) {
  return Boolean(statKey && starredQuestions[statKey]);
}

function toggleQuestionStar(statKey) {
  if (!statKey) return;
  if (starredQuestions[statKey]) {
    delete starredQuestions[statKey];
    showToast('☆ Removed from Starred Questions');
  } else {
    starredQuestions[statKey] = true;
    showToast('★ Starred as Important Question!');
  }
  saveStarredQuestions();

  if (document.getElementById('view-attempt').classList.contains('active')) {
    if (currentAttempt.mode === 'all') {
      renderAllAtOncePaper();
    } else if (currentAttempt.mode === 'one') {
      renderOneByOneStage();
    }
  } else if (document.getElementById('view-creator').classList.contains('active')) {
    renderAdminView();
  }
}

function countStarredInTests(testSubset) {
  let count = 0;
  testSubset.forEach(t => {
    t.questions.forEach(q => {
      if (isQuestionStarred(buildStatKey(t.id, q.id))) {
        count += 1;
      }
    });
  });
  return count;
}

function startStarredQuestionsTest(scopeCategory, mode, specificTestId) {
  let scopedTests = tests;
  if (specificTestId) {
    scopedTests = tests.filter(t => t.id === specificTestId);
  } else if (scopeCategory) {
    scopedTests = tests.filter(t => ((t.category && t.category.trim()) ? t.category.trim() : 'General') === scopeCategory);
  }

  const shuffleOpt = document.getElementById('global-shuffle-opt').checked;
  const shuffleQ = document.getElementById('global-shuffle-q').checked;

  let matchedQuestions = [];
  scopedTests.forEach(ch => {
    ch.questions.forEach(q => {
      const statKey = buildStatKey(ch.id, q.id);
      if (isQuestionStarred(statKey)) {
        const prepared = prepareQuestionForAttempt(q, shuffleOpt);
        prepared.id = statKey;
        prepared.statKey = statKey;
        prepared.sourceChapterTitle = specificTestId ? null : `${ch.category} — ${ch.title}`;
        matchedQuestions.push(prepared);
      }
    });
  });

  if (matchedQuestions.length === 0) {
    alert('No starred questions found here yet! Tap "☆ Star" on any important MCQ during a quiz to save it here.');
    return;
  }

  if (shuffleQ) {
    shuffleArrayInPlace(matchedQuestions);
  }

  const scopeTitle = specificTestId
    ? scopedTests[0].title
    : (scopeCategory || 'All Subjects');

  const starredTestObj = {
    id: `starred-${scopeTitle}`,
    category: scopeCategory || (specificTestId ? scopedTests[0].category : 'All Subjects'),
    title: `⭐ Starred Important MCQs — ${scopeTitle} (${matchedQuestions.length} Qs)`,
    description: 'High-priority starred questions quiz',
    questions: matchedQuestions
  };

  launchAttemptWithTestObject(starredTestObj, mode, {
    sourceTestId: null,
    isCombinedMock: false,
    isMasteryMock: false,
    masteryBucket: null,
    masteryScopeCategory: null,
    isStarredMock: true,
    starredScopeCategory: scopeCategory || null,
    starredScopeTestId: specificTestId || null,
    shuffleQuestionsState: shuffleQ,
    shuffleOptionsState: shuffleOpt
  });
}

// ==================== 1-STEP BACK NAVIGATION & HISTORY STACK ====================
function injectHeaderBackButton() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks || document.getElementById('nav-back-btn')) return;
  const backBtn = document.createElement('button');
  backBtn.id = 'nav-back-btn';
  backBtn.className = 'nav-btn';
  backBtn.textContent = '← Back';
  backBtn.title = 'Go back one step';
  backBtn.style.display = 'none';
  backBtn.onclick = goBackOneStep;
  navLinks.insertBefore(backBtn, navLinks.firstChild);
}

function updateHeaderBackButtonVisibility() {
  const backBtn = document.getElementById('nav-back-btn');
  if (!backBtn) return;
  backBtn.style.display = navHistoryStack.length > 1 ? 'inline-flex' : 'none';
}

function initNavHistory() {
  injectHeaderBackButton();
  const initialState = {
    view: 'home',
    selectedDashboardCategory: null,
    selectedNotesCategory: null
  };
  navHistoryStack = [initialState];
  try {
    window.history.replaceState({ stackIndex: 0, ...initialState }, '');
  } catch (e) {}
  updateHeaderBackButtonVisibility();
}

function pushNavState(view, dashCat, notesCat) {
  const nextState = {
    view: view,
    selectedDashboardCategory: dashCat || null,
    selectedNotesCategory: notesCat || null
  };

  const top = navHistoryStack[navHistoryStack.length - 1];
  if (
    top &&
    top.view === nextState.view &&
    top.selectedDashboardCategory === nextState.selectedDashboardCategory &&
    top.selectedNotesCategory === nextState.selectedNotesCategory
  ) {
    updateHeaderBackButtonVisibility();
    return;
  }

  const stackIndex = navHistoryStack.length;
  navHistoryStack.push(nextState);
  try {
    window.history.pushState({ stackIndex, ...nextState }, '');
  } catch (e) {}
  updateHeaderBackButtonVisibility();
}

function applyNavState(state) {
  if (!state) return;

  if (state.view !== 'attempt') {
    stopAttemptTimer();
  }
  if (state.view !== 'attempt' && state.view !== 'note-reader') {
    exitFocusFullScreen();
  }

  selectedDashboardCategory = state.selectedDashboardCategory || null;
  selectedNotesCategory = state.selectedNotesCategory || null;

  renderViewOnly(state.view);
  updateHeaderBackButtonVisibility();
}

function goBackOneStep() {
  if (navHistoryStack.length <= 1) {
    selectedDashboardCategory = null;
    selectedNotesCategory = null;
    renderViewOnly('home');
    updateHeaderBackButtonVisibility();
    return;
  }

  navHistoryStack.pop();
  const previousState = navHistoryStack[navHistoryStack.length - 1];
  applyNavState(previousState);

  ignoreNextPopState = true;
  try {
    window.history.back();
  } catch (e) {
    ignoreNextPopState = false;
  }
  setTimeout(() => {
    ignoreNextPopState = false;
  }, 60);
}

window.addEventListener('popstate', () => {
  if (ignoreNextPopState) {
    ignoreNextPopState = false;
    return;
  }

  if (document.body.classList.contains('is-fullscreen-focus')) {
    exitFocusFullScreen();
  }

  if (navHistoryStack.length > 1) {
    navHistoryStack.pop();
    const targetState = navHistoryStack[navHistoryStack.length - 1];
    applyNavState(targetState);
  } else {
    selectedDashboardCategory = null;
    selectedNotesCategory = null;
    renderViewOnly('home');
    updateHeaderBackButtonVisibility();
  }
});

// ==================== FULL SCREEN FOCUS MODE ====================
function enterFocusFullScreen() {
  document.body.classList.add('is-fullscreen-focus');
  const el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement) {
    el.requestFullscreen().catch(() => {});
  }
}

function exitFocusFullScreen() {
  document.body.classList.remove('is-fullscreen-focus');
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && document.body.classList.contains('is-fullscreen-focus')) {
    document.body.classList.remove('is-fullscreen-focus');
  }
});

// ==================== UTILITY: SHUFFLE & TIME FORMATTING ====================
function shuffleArrayInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatClock(totalSec) {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ==================== FLASHCARD RATING & MASTERY TRACKER ====================
function loadNoteCardStats() {
  const saved = localStorage.getItem(NOTE_STATS_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        noteCardStats = parsed;
        return;
      }
    } catch (e) {}
  }
  noteCardStats = {};
}

function saveNoteCardStats() {
  localStorage.setItem(NOTE_STATS_STORAGE_KEY, JSON.stringify(noteCardStats));
}

function buildNoteCardStatKey(deckId, cardId) {
  const prefix = `${deckId}__`;
  return String(cardId).startsWith(prefix) ? String(cardId) : `${prefix}${cardId}`;
}

function getNoteCardRating(statKey) {
  const rec = noteCardStats[statKey];
  if (!rec || !['red', 'orange', 'green'].includes(rec.rating)) {
    return 'new';
  }
  return rec.rating;
}

function setNoteCardRating(statKey, rating) {
  if (!statKey || !['red', 'orange', 'green'].includes(rating)) return;
  noteCardStats[statKey] = {
    rating: rating,
    updatedAt: Date.now()
  };
  saveNoteCardStats();

  const labels = {
    red: '🔴 Marked Red (Forgot / Focus)',
    orange: '🟠 Marked Orange (Reviewing)',
    green: '🟢 Marked Green (Mastered)'
  };
  showToast(labels[rating]);

  if (document.getElementById('view-note-reader').classList.contains('active')) {
    renderNoteReaderStage();
  }
}

function rateCurrentFlashcard(rating) {
  if (!currentNoteReader.activeDeckObj) return;
  const card = currentNoteReader.activeDeckObj.cards[currentNoteReader.currentIndex];
  if (!card || !card.statKey) return;
  setNoteCardRating(card.statKey, rating);
}

function computeNoteMasteryCounts(deckSubset) {
  const counts = { red: 0, orange: 0, green: 0, new: 0, total: 0 };
  deckSubset.forEach(d => {
    d.cards.forEach(c => {
      const r = getNoteCardRating(buildNoteCardStatKey(d.id, c.id));
      counts[r] += 1;
      counts.total += 1;
    });
  });
  return counts;
}

function formatNoteRatingBadgeHTML(rating) {
  if (rating === 'red') return `<span class="mini-pill pill-red">🔴 Red</span>`;
  if (rating === 'orange') return `<span class="mini-pill pill-orange">🟠 Orange</span>`;
  if (rating === 'green') return `<span class="mini-pill pill-green">🟢 Green</span>`;
  return `<span class="mini-pill pill-new">⚪ Unrated</span>`;
}

function renderNotesMasteryTrackerPanel(scopeCategory) {
  const panel = document.getElementById('notes-mastery-tracker-panel');
  const scopedDecks = scopeCategory
    ? noteDecks.filter(d => ((d.category && d.category.trim()) ? d.category.trim() : 'General') === scopeCategory)
    : noteDecks;

  if (scopedDecks.length === 0) {
    panel.style.display = 'none';
    return;
  }

  const c = computeNoteMasteryCounts(scopedDecks);
  if (c.total === 0) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'block';
  const scopeLabel = scopeCategory ? `${scopeCategory} Flashcard Tracker` : 'Overall Flashcard Mastery Tracker (All Subjects)';
  const safeScopeArg = scopeCategory ? `'${escapeHTML(scopeCategory).replace(/'/g, "\\'")}'` : 'null';

  const redPct = (c.red / c.total) * 100;
  const orangePct = (c.orange / c.total) * 100;
  const greenPct = (c.green / c.total) * 100;
  const ratedTotal = c.red + c.orange + c.green;
  const redOrangeCount = c.red + c.orange;

  panel.innerHTML = `
    <div class="mastery-header">
      <div>
        <h2 style="margin: 0; font-size: 1.08rem;">📊 ${escapeHTML(scopeLabel)}</h2>
        <p class="subtitle" style="font-size: 0.83rem;">
          Rated <strong>${ratedTotal} of ${c.total}</strong> cards (${c.new} unrated) • Rate cards while revising to focus on 🔴 Red and 🟠 Orange.
        </p>
      </div>
      <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
        <button type="button" class="btn btn-secondary btn-xs" onclick="exportNoteProgressJSON()" title="Save your flashcard ratings to a file">⬇ Backup Ratings</button>
        <label class="btn btn-secondary btn-xs" style="margin: 0; cursor: pointer;" title="Load your saved flashcard ratings">
          ⬆ Load Ratings
          <input type="file" accept=".json" style="display: none;" onchange="importNoteProgressJSON(event)" />
        </label>
        <button type="button" class="btn btn-danger btn-xs" onclick="resetNoteMasteryStats(${safeScopeArg})">Reset Ratings</button>
      </div>
    </div>

    <div class="mastery-bar-track" title="Red: ${c.red} | Orange: ${c.orange} | Green: ${c.green} | Unrated: ${c.new}">
      <div class="mastery-bar-seg seg-red" style="width: ${redPct}%;"></div>
      <div class="mastery-bar-seg seg-orange" style="width: ${orangePct}%;"></div>
      <div class="mastery-bar-seg seg-green" style="width: ${greenPct}%;"></div>
    </div>

    <div class="mastery-combined-drill-bar">
      <div>
        <div style="font-weight: 800; font-size: 0.94rem; color: var(--text-main);">
          🔥 Red + Orange Combined Revision (${redOrangeCount} ${redOrangeCount === 1 ? 'Card' : 'Cards'} to Master)
        </div>
        <div style="font-size: 0.8rem; color: var(--text-muted);">
          Practice only the cards you marked 🔴 Red or 🟠 Orange — 🔴 Red cards appear first.
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <button type="button" class="btn btn-primary btn-sm" ${redOrangeCount === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('red-orange', ${safeScopeArg}, 'flip')">🗂️ Drill Flashcards</button>
        <button type="button" class="btn btn-secondary btn-sm" ${redOrangeCount === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('red-orange', ${safeScopeArg}, 'list')">📖 Quick-Read Sheet</button>
      </div>
    </div>

    <div class="mastery-buckets-grid">
      <div class="mastery-bucket-card bucket-red">
        <div>
          <div class="bucket-top-row">
            <span class="bucket-title">🔴 Red — Can't Remember</span>
            <span class="bucket-count">${c.red}</span>
          </div>
          <p class="bucket-desc">Cards you forgot or struggled to recall.</p>
        </div>
        <div class="bucket-actions">
          <button type="button" class="btn btn-secondary btn-xs" ${c.red === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('red', ${safeScopeArg}, 'flip')">🗂️ Flashcards</button>
          <button type="button" class="btn btn-secondary btn-xs" ${c.red === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('red', ${safeScopeArg}, 'list')">📖 Quick-Read</button>
        </div>
      </div>

      <div class="mastery-bucket-card bucket-orange">
        <div>
          <div class="bucket-top-row">
            <span class="bucket-title">🟠 Orange — Reviewing</span>
            <span class="bucket-count">${c.orange}</span>
          </div>
          <p class="bucket-desc">Cards you partially recall and want to reinforce.</p>
        </div>
        <div class="bucket-actions">
          <button type="button" class="btn btn-secondary btn-xs" ${c.orange === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('orange', ${safeScopeArg}, 'flip')">🗂️ Flashcards</button>
          <button type="button" class="btn btn-secondary btn-xs" ${c.orange === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('orange', ${safeScopeArg}, 'list')">📖 Quick-Read</button>
        </div>
      </div>

      <div class="mastery-bucket-card bucket-green">
        <div>
          <div class="bucket-top-row">
            <span class="bucket-title">🟢 Green — Mastered</span>
            <span class="bucket-count">${c.green}</span>
          </div>
          <p class="bucket-desc">Cards you remember confidently every time.</p>
        </div>
        <div class="bucket-actions">
          <button type="button" class="btn btn-secondary btn-xs" ${c.green === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('green', ${safeScopeArg}, 'flip')">🗂️ Flashcards</button>
          <button type="button" class="btn btn-secondary btn-xs" ${c.green === 0 ? 'disabled' : ''} onclick="startMasteryNoteReader('green', ${safeScopeArg}, 'list')">📖 Quick-Read</button>
        </div>
      </div>
    </div>
  `;
}

function startMasteryNoteReader(bucket, scopeCategory, mode, specificDeckId) {
  let scopedDecks = noteDecks;
  if (specificDeckId) {
    scopedDecks = noteDecks.filter(d => d.id === specificDeckId);
  } else if (scopeCategory) {
    scopedDecks = noteDecks.filter(d => ((d.category && d.category.trim()) ? d.category.trim() : 'General') === scopeCategory);
  }

  const shouldShuffle = document.getElementById('global-shuffle-note-cards')?.checked || false;
  let matchedCards = [];

  scopedDecks.forEach(deck => {
    deck.cards.forEach(c => {
      const statKey = buildNoteCardStatKey(deck.id, c.id);
      const rating = getNoteCardRating(statKey);
      const matches = bucket === 'red-orange'
        ? (rating === 'red' || rating === 'orange')
        : (rating === bucket);

      if (matches) {
        matchedCards.push({
          ...JSON.parse(JSON.stringify(c)),
          id: statKey,
          statKey: statKey,
          _ratingPriority: rating === 'red' ? 0 : 1,
          sourceDeckTitle: specificDeckId ? null : `${deck.category} — ${deck.title}`
        });
      }
    });
  });

  if (matchedCards.length === 0) {
    alert('No matching cards found in this rating bucket yet!');
    return;
  }

  if (shouldShuffle && matchedCards.length > 1) {
    shuffleArrayInPlace(matchedCards);
  } else if (bucket === 'red-orange') {
    matchedCards.sort((a, b) => a._ratingPriority - b._ratingPriority);
  }

  const bucketLabels = {
    'red': '🔴 Red (Can\'t Remember)',
    'orange': '🟠 Orange (Reviewing)',
    'green': '🟢 Green (Mastered)',
    'red-orange': '🔥 Red + Orange Only'
  };

  const scopeTitle = specificDeckId
    ? scopedDecks[0].title
    : (scopeCategory || 'All Subjects');

  const originalCards = JSON.parse(JSON.stringify(matchedCards));

  currentNoteReader = {
    activeDeckObj: {
      id: `mastery-notes-${bucket}-${scopeTitle}`,
      category: scopeCategory || (specificDeckId ? scopedDecks[0].category : 'All Subjects'),
      title: `${bucketLabels[bucket]} — ${scopeTitle} (${matchedCards.length} Cards)`,
      cards: matchedCards
    },
    originalCards: originalCards,
    mode: mode,
    currentIndex: 0,
    isFlipped: false,
    isShuffled: shouldShuffle && matchedCards.length > 1
  };

  renderNoteReaderStage();
  switchView('note-reader');
}

function resetNoteMasteryStats(scopeCategory) {
  const targetName = scopeCategory ? `all flashcard ratings for "${scopeCategory}"` : 'ALL Red/Orange/Green flashcard ratings across every subject';
  if (!confirm(`Reset ${targetName}?`)) return;
  if (!confirm(`FINAL WARNING: Click OK to permanently clear ${targetName}.`)) return;

  if (!scopeCategory) {
    noteCardStats = {};
  } else {
    noteDecks.forEach(deck => {
      const cat = (deck.category && deck.category.trim()) ? deck.category.trim() : 'General';
      if (cat === scopeCategory) {
        deck.cards.forEach(c => {
          delete noteCardStats[buildNoteCardStatKey(deck.id, c.id)];
        });
      }
    });
  }
  saveNoteCardStats();
  renderNotesDashboard();
  showToast('📊 Flashcard ratings reset.');
}

function exportNoteProgressJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(noteCardStats, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute("href", dataStr);
  dlAnchor.setAttribute("download", "my_flashcard_progress.json");
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
  showToast('Downloaded my_flashcard_progress.json!');
}

function importNoteProgressJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid progress file');
      }
      noteCardStats = parsed;
      saveNoteCardStats();
      renderNotesDashboard();
      showToast('📊 Loaded your flashcard ratings!');
    } catch (err) {
      alert('Could not load file. Make sure it is a valid my_flashcard_progress.json file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ==================== COUNTDOWN TIMER ENGINE ====================
function initTimerConfigUI() {
  const saved = localStorage.getItem(TIMER_CFG_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && ['off', 'total_min', 'per_q_sec'].includes(parsed.mode)) {
        timerConfig.mode = parsed.mode;
        timerConfig.value = Math.max(1, parseInt(parsed.value, 10) || 10);
      }
    } catch (e) {}
  }
  const modeSel = document.getElementById('timer-mode-select');
  const valInput = document.getElementById('timer-value-input');
  if (modeSel) modeSel.value = timerConfig.mode;
  if (valInput) valInput.value = timerConfig.value;
  syncTimerConfigVisibility();
}

function syncTimerConfigVisibility() {
  const mode = document.getElementById('timer-mode-select').value;
  const valInput = document.getElementById('timer-value-input');
  const unitLabel = document.getElementById('timer-unit-label');

  if (mode === 'off') {
    valInput.style.display = 'none';
    unitLabel.style.display = 'none';
  } else {
    valInput.style.display = 'inline-block';
    unitLabel.style.display = 'inline-block';
    if (mode === 'total_min') {
      unitLabel.textContent = 'mins total';
      valInput.max = 300;
    } else {
      unitLabel.textContent = 'sec / Q';
      valInput.max = 600;
    }
  }
}

function handleTimerConfigChange() {
  const modeSel = document.getElementById('timer-mode-select');
  const valInput = document.getElementById('timer-value-input');
  const prevMode = timerConfig.mode;
  const newMode = modeSel.value;

  if (prevMode !== newMode) {
    if (newMode === 'per_q_sec' && (parseInt(valInput.value, 10) <= 15 || !valInput.value)) {
      valInput.value = 45;
    } else if (newMode === 'total_min' && (parseInt(valInput.value, 10) > 30 || !valInput.value)) {
      valInput.value = 10;
    }
  }

  timerConfig.mode = newMode;
  timerConfig.value = Math.max(1, parseInt(valInput.value, 10) || 1);
  localStorage.setItem(TIMER_CFG_KEY, JSON.stringify(timerConfig));
  syncTimerConfigVisibility();
}

function computeInitialTimerSeconds(questionCount) {
  if (timerConfig.mode === 'total_min') {
    return Math.max(1, timerConfig.value) * 60;
  }
  if (timerConfig.mode === 'per_q_sec') {
    return Math.max(1, timerConfig.value) * Math.max(1, questionCount);
  }
  return 0;
}

function stopAttemptTimer() {
  if (attemptTimerInterval) {
    clearInterval(attemptTimerInterval);
    attemptTimerInterval = null;
  }
}

function startAttemptTimer(questionCount) {
  stopAttemptTimer();
  const totalSec = computeInitialTimerSeconds(questionCount);
  currentAttempt.timerEnabled = totalSec > 0;
  currentAttempt.totalSeconds = totalSec;
  currentAttempt.remainingSeconds = totalSec;
  currentAttempt.elapsedSeconds = 0;
  currentAttempt.timerPaused = false;
  currentAttempt.timedOut = false;

  updateTimerUI();

  attemptTimerInterval = setInterval(() => {
    if (currentAttempt.submitted || currentAttempt.timerPaused) return;
    currentAttempt.elapsedSeconds += 1;

    if (currentAttempt.timerEnabled) {
      currentAttempt.remainingSeconds = Math.max(0, currentAttempt.remainingSeconds - 1);
      updateTimerUI();
      if (currentAttempt.remainingSeconds <= 0) {
        handleAttemptTimeUp();
      }
    }
  }, 1000);
}

function updateTimerUI() {
  const pill = document.getElementById('attempt-timer-pill');
  const pauseBtn = document.getElementById('attempt-timer-pause-btn');
  const pausedBanner = document.getElementById('timer-paused-banner');

  if (!currentAttempt.timerEnabled) {
    pill.style.display = 'none';
    pauseBtn.style.display = 'none';
    pausedBanner.style.display = 'none';
    return;
  }

  pill.style.display = 'inline-flex';
  pauseBtn.style.display = currentAttempt.submitted ? 'none' : 'inline-flex';
  pausedBanner.style.display = (!currentAttempt.submitted && currentAttempt.timerPaused) ? 'flex' : 'none';

  pill.classList.remove('timer-warn', 'timer-danger', 'timer-paused');

  if (currentAttempt.submitted) {
    pill.textContent = currentAttempt.timedOut
      ? '⏰ Time Up (00:00)'
      : `⏱️ Left: ${formatClock(currentAttempt.remainingSeconds)}`;
    return;
  }

  if (currentAttempt.timerPaused) {
    pill.classList.add('timer-paused');
    pill.textContent = `⏸ ${formatClock(currentAttempt.remainingSeconds)}`;
    pauseBtn.textContent = '▶ Resume';
    return;
  }

  pauseBtn.textContent = '⏸ Pause';
  pill.textContent = `⏱️ ${formatClock(currentAttempt.remainingSeconds)}`;

  const pctLeft = currentAttempt.totalSeconds > 0
    ? (currentAttempt.remainingSeconds / currentAttempt.totalSeconds)
    : 1;
  if (currentAttempt.remainingSeconds <= 60 || pctLeft <= 0.1) {
    pill.classList.add('timer-danger');
  } else if (pctLeft <= 0.25) {
    pill.classList.add('timer-warn');
  }
}

function toggleAttemptTimerPause() {
  if (!currentAttempt.timerEnabled || currentAttempt.submitted) return;
  currentAttempt.timerPaused = !currentAttempt.timerPaused;
  updateTimerUI();
  if (currentAttempt.mode === 'all') {
    renderAllAtOncePaper();
  } else {
    renderOneByOneStage();
  }
}

function handleAttemptTimeUp() {
  stopAttemptTimer();
  currentAttempt.timedOut = true;
  currentAttempt.timerPaused = false;
  exitFocusFullScreen();

  if (currentAttempt.mode === 'all') {
    submitAllAtOnceMode(true);
  } else {
    finishOneByOneMode(true);
  }
  showToast("⏰ Time's up! Test finished automatically.");
}

// ==================== MCQ MASTERY TRACKER ENGINE (RED / ORANGE / GREEN) ====================
function loadQuestionStats() {
  const saved = localStorage.getItem(STATS_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        questionStats = parsed;
        return;
      }
    } catch (e) {}
  }
  questionStats = {};
}

function saveQuestionStats() {
  localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(questionStats));
}

function buildStatKey(chapterId, questionId) {
  const prefix = `${chapterId}__`;
  return String(questionId).startsWith(prefix) ? String(questionId) : `${prefix}${questionId}`;
}

function getQuestionMastery(statKey) {
  const rec = questionStats[statKey];
  if (!rec || !rec.attempts) {
    return { bucket: 'new', correct: 0, wrong: 0, attempts: 0, streak: 0, manualGreen: false, pct: 0 };
  }
  const correct = rec.correct || 0;
  const wrong = rec.wrong || 0;
  const attempts = rec.attempts || (correct + wrong);
  const streak = rec.streak || 0;
  const manualGreen = Boolean(rec.manualGreen);
  const pct = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;

  let bucket = 'red';
  if ((wrong === 0 && correct > 0) || streak >= STREAK_FOR_GREEN || manualGreen) {
    bucket = 'green';
  } else if (correct >= wrong) {
    bucket = 'orange';
  } else {
    bucket = 'red';
  }
  return { bucket, correct, wrong, attempts, streak, manualGreen, pct };
}

function recordQuestionAttempt(statKey, isCorrect) {
  if (!statKey) return;
  const prevBucket = getQuestionMastery(statKey).bucket;

  if (!questionStats[statKey]) {
    questionStats[statKey] = { correct: 0, wrong: 0, attempts: 0, streak: 0, manualGreen: false, lastAttempt: 0 };
  }
  const rec = questionStats[statKey];
  rec.attempts = (rec.attempts || 0) + 1;

  if (isCorrect) {
    rec.correct = (rec.correct || 0) + 1;
    rec.streak = (rec.streak || 0) + 1;
  } else {
    rec.wrong = (rec.wrong || 0) + 1;
    rec.streak = 0;
    rec.manualGreen = false;
  }
  rec.lastAttempt = Date.now();
  saveQuestionStats();

  const newBucket = getQuestionMastery(statKey).bucket;
  if ((prevBucket === 'red' || prevBucket === 'orange') && newBucket === 'green') {
    showToast('🎉 Streak 3/3! Question graduated to 🟢 Green (Mastered)!');
  }
}

function promoteQuestionToGreen(statKey) {
  if (!statKey) return;
  if (!questionStats[statKey]) {
    questionStats[statKey] = { correct: 1, wrong: 0, attempts: 1, streak: STREAK_FOR_GREEN, manualGreen: true, lastAttempt: Date.now() };
  } else {
    questionStats[statKey].manualGreen = true;
    questionStats[statKey].streak = Math.max(STREAK_FOR_GREEN, questionStats[statKey].streak || 0);
    questionStats[statKey].lastAttempt = Date.now();
  }
  saveQuestionStats();
  showToast('🟢 Marked as Mastered (Moved to Green)!');
  if (currentAttempt.mode === 'all') {
    renderAllAtOncePaper();
  } else if (currentAttempt.mode === 'one') {
    renderOneByOneStage();
  }
}

function computeMasteryCounts(testSubset) {
  const counts = { red: 0, orange: 0, green: 0, new: 0, total: 0 };
  testSubset.forEach(t => {
    t.questions.forEach(q => {
      const m = getQuestionMastery(buildStatKey(t.id, q.id));
      counts[m.bucket] += 1;
      counts.total += 1;
    });
  });
  return counts;
}

function formatMasteryBadgeHTML(statKey, allowManualPromote) {
  const m = getQuestionMastery(statKey);
  const safeKey = escapeHTML(statKey).replace(/'/g, "\\'");
  const promoteBtn = (allowManualPromote && (m.bucket === 'red' || m.bucket === 'orange'))
    ? `<button type="button" class="promote-green-btn" onclick="promoteQuestionToGreen('${safeKey}')" title="Graduate this question to Green immediately">✓ Mark Mastered (🟢)</button>`
    : '';

  if (m.bucket === 'green') {
    const subLabel = m.wrong === 0 ? '100%' : 'Mastered';
    return `<span class="mini-pill pill-green" title="Mastered">🟢 Green (${m.correct}/${m.attempts} • ${subLabel})</span>`;
  }
  if (m.bucket === 'orange') {
    const streakHint = m.streak > 0 ? ` • 🔥 ${m.streak}/${STREAK_FOR_GREEN}→🟢` : '';
    return `<span class="mini-pill pill-orange" title="Get ${STREAK_FOR_GREEN} in a row to graduate to Green">🟠 Orange (${m.correct}/${m.attempts}${streakHint})</span>${promoteBtn}`;
  }
  if (m.bucket === 'red') {
    const streakHint = m.streak > 0 ? ` • 🔥 ${m.streak}/${STREAK_FOR_GREEN}→🟢` : '';
    return `<span class="mini-pill pill-red" title="Get ${STREAK_FOR_GREEN} in a row to graduate to Green">🔴 Red (${m.correct}/${m.attempts}${streakHint})</span>${promoteBtn}`;
  }
  return `<span class="mini-pill pill-new">⚪ New</span>`;
}

function renderMasteryTrackerPanel(scopeCategory) {
  const panel = document.getElementById('mastery-tracker-panel');
  const scopedTests = scopeCategory
    ? tests.filter(t => ((t.category && t.category.trim()) ? t.category.trim() : 'General') === scopeCategory)
    : tests;

  if (scopedTests.length === 0) {
    panel.style.display = 'none';
    return;
  }

  const c = computeMasteryCounts(scopedTests);
  if (c.total === 0) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'block';
  const scopeLabel = scopeCategory ? `${scopeCategory} Mastery Tracker` : 'Overall MCQ Mastery Tracker (All Subjects)';
  const safeScopeArg = scopeCategory ? `'${escapeHTML(scopeCategory).replace(/'/g, "\\'")}'` : 'null';

  const redPct = (c.red / c.total) * 100;
  const orangePct = (c.orange / c.total) * 100;
  const greenPct = (c.green / c.total) * 100;
  const attemptedTotal = c.red + c.orange + c.green;
  const redOrangeCount = c.red + c.orange;
  const starredCount = countStarredInTests(scopedTests);

  panel.innerHTML = `
    <div class="mastery-header">
      <div>
        <h2 style="margin: 0; font-size: 1.08rem;">📊 ${escapeHTML(scopeLabel)}</h2>
        <p class="subtitle" style="font-size: 0.83rem;">
          Tracked <strong>${attemptedTotal} of ${c.total}</strong> MCQs (${c.new} unattempted) • Answer any 🔴/🟠 question right <strong>${STREAK_FOR_GREEN} times in a row</strong> (or click <em>Mark Mastered</em>) to graduate it to 🟢 Green!
        </p>
      </div>
      <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
        <button type="button" class="btn btn-secondary btn-xs" onclick="exportProgressStatsJSON()" title="Save your Red/Orange/Green stats & Stars to a file">⬇ Backup Progress</button>
        <label class="btn btn-secondary btn-xs" style="margin: 0; cursor: pointer;" title="Load your saved progress file">
          ⬆ Load Progress
          <input type="file" accept=".json" style="display: none;" onchange="importProgressStatsJSON(event)" />
        </label>
        <button type="button" class="btn btn-danger btn-xs" onclick="resetMasteryStats(${safeScopeArg})">Reset Tracker</button>
      </div>
    </div>

    <div class="mastery-bar-track" title="Red: ${c.red} | Orange: ${c.orange} | Green: ${c.green} | Unattempted: ${c.new}">
      <div class="mastery-bar-seg seg-red" style="width: ${redPct}%;"></div>
      <div class="mastery-bar-seg seg-orange" style="width: ${orangePct}%;"></div>
      <div class="mastery-bar-seg seg-green" style="width: ${greenPct}%;"></div>
    </div>

    <!-- STARRED / IMPORTANT QUESTIONS DRILL BAR -->
    <div class="starred-drill-bar">
      <div>
        <div style="font-weight: 800; font-size: 0.94rem; color: var(--text-main);">
          ⭐ Starred Important Questions (${starredCount} ${starredCount === 1 ? 'MCQ' : 'MCQs'})
        </div>
        <div style="font-size: 0.8rem; color: var(--text-muted);">
          Attempt only the high-priority questions you starred (tap <strong>☆ Star</strong> or press <strong>S</strong> during any quiz).
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <button type="button" class="btn btn-primary btn-sm" ${starredCount === 0 ? 'disabled' : ''} onclick="startStarredQuestionsTest(${safeScopeArg}, 'one', null)">⚡ Starred One-by-One</button>
        <button type="button" class="btn btn-secondary btn-sm" ${starredCount === 0 ? 'disabled' : ''} onclick="startStarredQuestionsTest(${safeScopeArg}, 'all', null)">📄 Starred Full Paper</button>
      </div>
    </div>

    <!-- RED + ORANGE COMBINED REVISION BAR -->
    <div class="mastery-combined-drill-bar">
      <div>
        <div style="font-weight: 800; font-size: 0.94rem; color: var(--text-main);">
          🔥 Red + Orange Combined Revision (${redOrangeCount} ${redOrangeCount === 1 ? 'MCQ' : 'MCQs'} to Master)
        </div>
        <div style="font-size: 0.8rem; color: var(--text-muted);">
          Focus strictly on everything not yet 🟢 Green — 🔴 Red questions appear first.
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <button type="button" class="btn btn-primary btn-sm" ${redOrangeCount === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('red-orange', ${safeScopeArg}, 'one')">⚡ Drill One-by-One</button>
        <button type="button" class="btn btn-secondary btn-sm" ${redOrangeCount === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('red-orange', ${safeScopeArg}, 'all')">📄 Drill Full Paper</button>
      </div>
    </div>

    <div class="mastery-buckets-grid">
      <div class="mastery-bucket-card bucket-red">
        <div>
          <div class="bucket-top-row">
            <span class="bucket-title">🔴 Red — Weak</span>
            <span class="bucket-count">${c.red}</span>
          </div>
          <p class="bucket-desc">Wrong most of the time (&lt;50%). Get ${STREAK_FOR_GREEN} right in a row to turn 🟢 Green.</p>
        </div>
        <div class="bucket-actions">
          <button type="button" class="btn btn-secondary btn-xs" ${c.red === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('red', ${safeScopeArg}, 'one')">⚡ One-by-One</button>
          <button type="button" class="btn btn-secondary btn-xs" ${c.red === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('red', ${safeScopeArg}, 'all')">📄 Full Paper</button>
        </div>
      </div>

      <div class="mastery-bucket-card bucket-orange">
        <div>
          <div class="bucket-top-row">
            <span class="bucket-title">🟠 Orange — Improving</span>
            <span class="bucket-count">${c.orange}</span>
          </div>
          <p class="bucket-desc">Right most of the time (50%–99%). Get ${STREAK_FOR_GREEN} right in a row to turn 🟢 Green.</p>
        </div>
        <div class="bucket-actions">
          <button type="button" class="btn btn-secondary btn-xs" ${c.orange === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('orange', ${safeScopeArg}, 'one')">⚡ One-by-One</button>
          <button type="button" class="btn btn-secondary btn-xs" ${c.orange === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('orange', ${safeScopeArg}, 'all')">📄 Full Paper</button>
        </div>
      </div>

      <div class="mastery-bucket-card bucket-green">
        <div>
          <div class="bucket-top-row">
            <span class="bucket-title">🟢 Green — Mastered</span>
            <span class="bucket-count">${c.green}</span>
          </div>
          <p class="bucket-desc">Right all the time (100%) or mastered via ${STREAK_FOR_GREEN}-in-a-row streak.</p>
        </div>
        <div class="bucket-actions">
          <button type="button" class="btn btn-secondary btn-xs" ${c.green === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('green', ${safeScopeArg}, 'one')">⚡ One-by-One</button>
          <button type="button" class="btn btn-secondary btn-xs" ${c.green === 0 ? 'disabled' : ''} onclick="startMasteryBucketTest('green', ${safeScopeArg}, 'all')">📄 Full Paper</button>
        </div>
      </div>
    </div>
  `;
}

function startMasteryBucketTest(bucket, scopeCategory, mode) {
  const scopedTests = scopeCategory
    ? tests.filter(t => ((t.category && t.category.trim()) ? t.category.trim() : 'General') === scopeCategory)
    : tests;

  const shuffleOpt = document.getElementById('global-shuffle-opt').checked;
  const shuffleQ = document.getElementById('global-shuffle-q').checked;

  let matchedQuestions = [];
  scopedTests.forEach(ch => {
    ch.questions.forEach(q => {
      const statKey = buildStatKey(ch.id, q.id);
      const mastery = getQuestionMastery(statKey);
      const matches = bucket === 'red-orange'
        ? (mastery.bucket === 'red' || mastery.bucket === 'orange')
        : (mastery.bucket === bucket);

      if (matches) {
        const prepared = prepareQuestionForAttempt(q, shuffleOpt);
        prepared.id = statKey;
        prepared.statKey = statKey;
        prepared._bucketPriority = mastery.bucket === 'red' ? 0 : 1;
        prepared.sourceChapterTitle = `${ch.category} — ${ch.title}`;
        matchedQuestions.push(prepared);
      }
    });
  });

  if (matchedQuestions.length === 0) {
    alert('No matching questions found in this bucket yet!');
    return;
  }

  if (shuffleQ) {
    shuffleArrayInPlace(matchedQuestions);
  } else if (bucket === 'red-orange') {
    matchedQuestions.sort((a, b) => a._bucketPriority - b._bucketPriority);
  }

  const bucketLabels = {
    'red': '🔴 Red (Weak) Drill',
    'orange': '🟠 Orange (Improving) Drill',
    'green': '🟢 Green (Mastered) Revision',
    'red-orange': '🔥 Red + Orange Combined Revision'
  };

  const scopeTitle = scopeCategory ? scopeCategory : 'All Subjects';
  const masteryTestObj = {
    id: `mastery-${bucket}-${scopeTitle}`,
    category: scopeTitle,
    title: `${bucketLabels[bucket]} — ${scopeTitle} (${matchedQuestions.length} Qs)`,
    description: `Targeted practice for ${bucket} MCQs`,
    questions: matchedQuestions
  };

  launchAttemptWithTestObject(masteryTestObj, mode, {
    sourceTestId: null,
    isCombinedMock: false,
    isMasteryMock: true,
    masteryBucket: bucket,
    masteryScopeCategory: scopeCategory,
    isStarredMock: false,
    starredScopeCategory: null,
    starredScopeTestId: null,
    shuffleQuestionsState: shuffleQ,
    shuffleOptionsState: shuffleOpt
  });
}

function resetMasteryStats(scopeCategory) {
  const targetName = scopeCategory ? `all tracking history for "${scopeCategory}"` : 'ALL Red/Orange/Green tracking history across every subject';
  if (!confirm(`Reset ${targetName}?`)) return;
  if (!confirm(`FINAL WARNING: Click OK to permanently clear ${targetName}.`)) return;

  if (!scopeCategory) {
    questionStats = {};
  } else {
    tests.forEach(ch => {
      const cat = (ch.category && ch.category.trim()) ? ch.category.trim() : 'General';
      if (cat === scopeCategory) {
        ch.questions.forEach(q => {
          delete questionStats[buildStatKey(ch.id, q.id)];
        });
      }
    });
  }
  saveQuestionStats();
  renderDashboard();
  showToast('📊 Mastery tracker reset.');
}

function exportProgressStatsJSON() {
  const bundle = {
    questionStats: questionStats,
    starredQuestions: starredQuestions
  };
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(bundle, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute("href", dataStr);
  dlAnchor.setAttribute("download", "my_mcq_progress.json");
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
  showToast('Downloaded my_mcq_progress.json (Stats + Stars)!');
}

function importProgressStatsJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Invalid progress file');
      }
      if (parsed.questionStats && typeof parsed.questionStats === 'object') {
        questionStats = parsed.questionStats;
        if (parsed.starredQuestions && typeof parsed.starredQuestions === 'object') {
          starredQuestions = parsed.starredQuestions;
        }
      } else {
        questionStats = parsed;
      }
      saveQuestionStats();
      saveStarredQuestions();
      renderDashboard();
      showToast('📊 Loaded your MCQ progress & stars!');
    } catch (err) {
      alert('Could not load progress file. Make sure it is a valid my_mcq_progress.json file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ==================== SECURITY & ADMIN ACCESS ====================
function isAdminUnlocked() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
}

function applyAdminUIState() {
  if (isAdminUnlocked()) {
    document.body.classList.add('is-admin');
  } else {
    document.body.classList.remove('is-admin');
    if (
      document.getElementById('view-creator').classList.contains('active') ||
      document.getElementById('view-notes-creator').classList.contains('active')
    ) {
      switchView('home');
    }
  }
}

function sha256PureJS(str) {
  const utf8 = new TextEncoder().encode(str);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  let H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const bitLen = utf8.length * 8;
  const padLen = ((utf8.length + 8) >> 6 << 4) + 16;
  const blocks = new Int32Array(padLen);

  for (let i = 0; i < utf8.length; i++) {
    blocks[i >> 2] |= utf8[i] << (24 - (i & 3) * 8);
  }
  blocks[utf8.length >> 2] |= 0x80 << (24 - (utf8.length & 3) * 8);
  blocks[padLen - 2] = Math.floor(bitLen / 0x100000000);
  blocks[padLen - 1] = bitLen & 0xffffffff;

  const W = new Int32Array(64);
  const rotr = (n, x) => (x >>> n) | (x << (32 - n));

  for (let i = 0; i < padLen; i += 16) {
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      if (t < 16) {
        W[t] = blocks[i + t];
      } else {
        const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
        const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

async function sha256(text) {
  return sha256PureJS(text);
}

async function promptAdminUnlock() {
  if (isAdminUnlocked()) {
    lockAdminMode();
    return;
  }

  const pin = prompt('🔒 Enter Admin Password to unlock Creator Studio:');
  if (!pin) return;

  const hashed = await sha256(pin.trim());
  if (hashed === ADMIN_PIN_HASH) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    applyAdminUIState();
    renderHomePortal();
    renderDashboard();
    renderNotesDashboard();
    showToast('🔓 Admin Mode Unlocked!');
  } else {
    alert('Incorrect Admin Password.');
  }
}

function lockAdminMode() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  applyAdminUIState();
  renderHomePortal();
  renderDashboard();
  renderNotesDashboard();
  showToast('🔒 Returned to Visitor View.');
}

async function openPinGeneratorModal() {
  const newPin = prompt('Enter the new secret password you want to use:');
  if (!newPin) return;
  const hash = await sha256(newPin.trim());
  prompt(
    'Copy this SHA-256 hash and replace ADMIN_PIN_HASH inside app.js:',
    hash
  );
}

// ==================== THEME LOGIC ====================
function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    applyTheme('dark');
  } else {
    applyTheme('light');
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  const icon = document.getElementById('theme-icon');
  const label = document.getElementById('theme-label');
  if (theme === 'dark') {
    icon.textContent = '☀️';
    label.textContent = 'Light';
  } else {
    icon.textContent = '🌙';
    label.textContent = 'Dark';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// ==================== INITIALIZATION & DATA LOADING ====================
function normalizeTestsCategories(list) {
  return (list || []).map(t => ({
    ...t,
    category: (t.category && t.category.trim()) ? t.category.trim() : 'General'
  }));
}

function normalizeNotesCategories(list) {
  return (list || []).map(d => ({
    ...d,
    category: (d.category && d.category.trim()) ? d.category.trim() : 'General',
    cards: Array.isArray(d.cards) ? d.cards : []
  }));
}

function parsePayloadBundle(rawParsed) {
  if (Array.isArray(rawParsed)) {
    return {
      tests: normalizeTestsCategories(rawParsed),
      noteDecks: null
    };
  } else if (rawParsed && typeof rawParsed === 'object') {
    return {
      tests: Array.isArray(rawParsed.tests) ? normalizeTestsCategories(rawParsed.tests) : null,
      noteDecks: Array.isArray(rawParsed.noteDecks) ? normalizeNotesCategories(rawParsed.noteDecks) : null
    };
  }
  return { tests: null, noteDecks: null };
}

async function initApp() {
  injectStarStyles();
  initTheme();
  loadQuestionStats();
  loadNoteCardStats();
  loadStarredQuestions();
  initTimerConfigUI();
  initNavHistory();

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('admin') === '1' && !isAdminUnlocked()) {
    await promptAdminUnlock();
  }
  applyAdminUIState();

  const localDraftTests = localStorage.getItem(STORAGE_KEY);
  const localDraftNotes = localStorage.getItem(NOTES_STORAGE_KEY);

  let hostedBundle = { tests: null, noteDecks: null };
  try {
    const res = await fetch('./questions.json?v=' + Date.now(), { cache: 'no-store' });
    if (res.ok) {
      const parsed = await res.json();
      hostedBundle = parsePayloadBundle(parsed);
    }
  } catch (err) {}

  if (!isAdminUnlocked() && hostedBundle.tests && hostedBundle.tests.length > 0) {
    tests = hostedBundle.tests;
  } else if (localDraftTests) {
    try {
      tests = normalizeTestsCategories(JSON.parse(localDraftTests));
    } catch (e) {
      tests = hostedBundle.tests || normalizeTestsCategories(JSON.parse(JSON.stringify(DEFAULT_TESTS)));
    }
  } else if (hostedBundle.tests && hostedBundle.tests.length > 0) {
    tests = hostedBundle.tests;
    saveToStorage();
  } else {
    tests = normalizeTestsCategories(JSON.parse(JSON.stringify(DEFAULT_TESTS)));
    saveToStorage();
  }

  if (!isAdminUnlocked() && hostedBundle.noteDecks && hostedBundle.noteDecks.length > 0) {
    noteDecks = hostedBundle.noteDecks;
  } else if (localDraftNotes) {
    try {
      noteDecks = normalizeNotesCategories(JSON.parse(localDraftNotes));
    } catch (e) {
      noteDecks = hostedBundle.noteDecks || normalizeNotesCategories(JSON.parse(JSON.stringify(DEFAULT_NOTE_DECKS)));
    }
  } else if (hostedBundle.noteDecks && hostedBundle.noteDecks.length > 0) {
    noteDecks = hostedBundle.noteDecks;
    saveToStorage();
  } else {
    noteDecks = normalizeNotesCategories(JSON.parse(JSON.stringify(DEFAULT_NOTE_DECKS)));
    saveToStorage();
  }

  if (tests.length > 0) activeAdminTestId = tests[0].id;
  if (noteDecks.length > 0) activeAdminNoteDeckId = noteDecks[0].id;

  renderHomePortal();
  renderDashboard();
  renderNotesDashboard();
  renderAdminView();
  renderNotesAdminView();
}

function renderHomePortal() {
  const mcqCats = getUniqueCategories().length;
  const totalQs = tests.reduce((acc, t) => acc + t.questions.length, 0);
  document.getElementById('home-mcq-stats').textContent =
    `${mcqCats} ${mcqCats === 1 ? 'Subject' : 'Subjects'} • ${tests.length} ${tests.length === 1 ? 'Chapter' : 'Chapters'} (${totalQs} Qs)`;

  const noteCats = getUniqueNoteCategories().length;
  const totalCards = noteDecks.reduce((acc, d) => acc + d.cards.length, 0);
  document.getElementById('home-notes-stats').textContent =
    `${noteCats} ${noteCats === 1 ? 'Subject' : 'Subjects'} • ${noteDecks.length} ${noteDecks.length === 1 ? 'Deck' : 'Decks'} (${totalCards} Cards)`;
}

async function syncFromHostedJSON() {
  if (!confirm('Overwrite your local browser drafts with the live hosted questions.json file?')) return;
  try {
    const res = await fetch('./questions.json?v=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('File not found');
    const parsed = await res.json();
    const bundle = parsePayloadBundle(parsed);
    if (bundle.tests) tests = bundle.tests;
    if (bundle.noteDecks) noteDecks = bundle.noteDecks;
    activeAdminTestId = tests[0]?.id || null;
    activeAdminNoteDeckId = noteDecks[0]?.id || null;
    saveToStorage();
    renderHomePortal();
    renderDashboard();
    renderNotesDashboard();
    renderAdminView();
    renderNotesAdminView();
    showToast('Synced with hosted questions.json!');
  } catch (e) {
    alert('Could not fetch ./questions.json. Make sure questions.json is uploaded in the same folder as index.html.');
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
  localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(noteDecks));
  renderHomePortal();
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatMarks(num) {
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function openCategoriesRoot() {
  const prev = navHistoryStack[navHistoryStack.length - 2];
  if (
    document.getElementById('view-dashboard').classList.contains('active') &&
    selectedDashboardCategory !== null &&
    prev &&
    prev.view === 'dashboard' &&
    prev.selectedDashboardCategory === null
  ) {
    goBackOneStep();
    return;
  }
  selectedDashboardCategory = null;
  switchView('dashboard');
}

function openCategoryFolder(categoryName) {
  selectedDashboardCategory = categoryName;
  renderDashboard();
  pushNavState('dashboard', selectedDashboardCategory, selectedNotesCategory);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openNotesRoot() {
  const prev = navHistoryStack[navHistoryStack.length - 2];
  if (
    document.getElementById('view-notes').classList.contains('active') &&
    selectedNotesCategory !== null &&
    prev &&
    prev.view === 'notes' &&
    prev.selectedNotesCategory === null
  ) {
    goBackOneStep();
    return;
  }
  selectedNotesCategory = null;
  switchView('notes');
}

function openNotesCategoryFolder(categoryName) {
  selectedNotesCategory = categoryName;
  renderNotesDashboard();
  pushNavState('notes', selectedDashboardCategory, selectedNotesCategory);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderViewOnly(viewName) {
  document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  if (viewName === 'home') {
    document.getElementById('view-home').classList.add('active');
    document.getElementById('nav-home').classList.add('active');
    renderHomePortal();
  } else if (viewName === 'dashboard') {
    document.getElementById('view-dashboard').classList.add('active');
    document.getElementById('nav-dashboard').classList.add('active');
    renderDashboard();
  } else if (viewName === 'notes') {
    document.getElementById('view-notes').classList.add('active');
    document.getElementById('nav-notes').classList.add('active');
    renderNotesDashboard();
  } else if (viewName === 'note-reader') {
    document.getElementById('view-note-reader').classList.add('active');
    document.getElementById('nav-notes').classList.add('active');
  } else if (viewName === 'creator') {
    document.getElementById('view-creator').classList.add('active');
    document.getElementById('nav-creator').classList.add('active');
    renderAdminView();
  } else if (viewName === 'notes-creator') {
    document.getElementById('view-notes-creator').classList.add('active');
    document.getElementById('nav-notes-creator').classList.add('active');
    renderNotesAdminView();
  } else if (viewName === 'attempt') {
    document.getElementById('view-attempt').classList.add('active');
    document.getElementById('nav-dashboard').classList.add('active');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchView(viewName) {
  if ((viewName === 'creator' || viewName === 'notes-creator') && !isAdminUnlocked()) {
    promptAdminUnlock();
    return;
  }

  const prev = navHistoryStack[navHistoryStack.length - 2];
  if (
    viewName === 'dashboard' &&
    document.getElementById('view-attempt').classList.contains('active') &&
    prev &&
    prev.view === 'dashboard'
  ) {
    goBackOneStep();
    return;
  }
  if (
    viewName === 'notes' &&
    document.getElementById('view-note-reader').classList.contains('active') &&
    prev &&
    prev.view === 'notes'
  ) {
    goBackOneStep();
    return;
  }

  if (viewName !== 'attempt') {
    stopAttemptTimer();
  }
  if (viewName !== 'attempt' && viewName !== 'note-reader') {
    exitFocusFullScreen();
  }

  renderViewOnly(viewName);
  pushNavState(viewName, selectedDashboardCategory, selectedNotesCategory);
}

// ==================== REVISION NOTES & FLASHCARDS MODULE ====================
function getUniqueNoteCategories() {
  const map = new Map();
  noteDecks.forEach(d => {
    const cat = (d.category && d.category.trim()) ? d.category.trim() : 'General';
    if (!map.has(cat)) {
      map.set(cat, { name: cat, deckCount: 0, cardCount: 0, sampleDecks: [], decks: [] });
    }
    const entry = map.get(cat);
    entry.deckCount += 1;
    entry.cardCount += d.cards.length;
    entry.decks.push(d);
    if (entry.sampleDecks.length < 3) {
      entry.sampleDecks.push(d.title);
    }
  });
  return Array.from(map.values());
}

function buildMiniNotePillsHTML(counts) {
  if (counts.red === 0 && counts.orange === 0 && counts.green === 0) return '';
  return `
    <div class="mini-mastery-row">
      ${counts.red > 0 ? `<span class="mini-pill pill-red">🔴 ${counts.red}</span>` : ''}
      ${counts.orange > 0 ? `<span class="mini-pill pill-orange">🟠 ${counts.orange}</span>` : ''}
      ${counts.green > 0 ? `<span class="mini-pill pill-green">🟢 ${counts.green}</span>` : ''}
    </div>
  `;
}

function renderNotesDashboard() {
  const grid = document.getElementById('notes-grid');
  const heading = document.getElementById('notes-dashboard-heading');
  const subtitle = document.getElementById('notes-dashboard-subtitle');
  const breadcrumb = document.getElementById('notes-breadcrumb');
  const combinedBanner = document.getElementById('combined-notes-banner');

  if (noteDecks.length === 0) {
    breadcrumb.style.display = 'none';
    combinedBanner.style.display = 'none';
    document.getElementById('notes-mastery-tracker-panel').style.display = 'none';
    heading.textContent = 'Revision Notes & Flashcards';
    subtitle.textContent = 'Select a subject folder to read revision sheets or practice flashcards.';
    grid.innerHTML = `
      <div class="card" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <h2>No Revision Notes Yet</h2>
        <p class="subtitle" style="margin-bottom: 1.25rem;">Create your first note deck in the Notes Creator.</p>
        <div class="admin-only">
          <button class="btn btn-primary" onclick="openNotesCreatorForNewDeck()">+ Create First Note Deck</button>
        </div>
      </div>
    `;
    return;
  }

  const categories = getUniqueNoteCategories();
  if (selectedNotesCategory && !categories.some(c => c.name === selectedNotesCategory)) {
    selectedNotesCategory = null;
  }

  renderNotesMasteryTrackerPanel(selectedNotesCategory);

  if (!selectedNotesCategory) {
    breadcrumb.style.display = 'none';
    combinedBanner.style.display = 'none';
    heading.textContent = 'Revision Notes & Flashcards';
    subtitle.textContent = 'Click any subject folder below to open its revision sheets and active-recall flashcards.';

    grid.innerHTML = categories.map(cat => {
      const safeCatParam = escapeHTML(cat.name).replace(/'/g, "\\'");
      const previewList = cat.sampleDecks.map(d => `• ${escapeHTML(d)}`).join('<br/>');
      const catCounts = computeNoteMasteryCounts(cat.decks);
      return `
        <div class="category-card" onclick="openNotesCategoryFolder('${safeCatParam}')">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div class="folder-icon">🗂️</div>
              <span class="badge">${cat.deckCount} ${cat.deckCount === 1 ? 'Deck' : 'Decks'}</span>
            </div>
            <h2>${escapeHTML(cat.name)}</h2>
            <p class="subtitle" style="font-size: 0.86rem; margin-top: 0.4rem; line-height: 1.5;">
              ${previewList}
              ${cat.deckCount > 3 ? `<br/><span style="color: var(--primary); font-weight: 600;">+ ${cat.deckCount - 3} more decks...</span>` : ''}
            </p>
            ${buildMiniNotePillsHTML(catCounts)}
          </div>
          <div class="category-meta-row">
            <span>${cat.cardCount} Total Note Cards</span>
            <span style="color: var(--primary);">Open Notes →</span>
          </div>
        </div>
      `;
    }).join('');
    return;
  }

  breadcrumb.style.display = 'flex';
  document.getElementById('current-notes-category-label').textContent = selectedNotesCategory;
  heading.textContent = `${selectedNotesCategory} — Revision Decks`;
  subtitle.textContent = `Choose Quick-Read Sheet Mode for fast revision or Interactive Flip-Card Mode to test your memory.`;

  const decksInCat = noteDecks.filter(
    d => ((d.category && d.category.trim()) ? d.category.trim() : 'General') === selectedNotesCategory
  );

  const totalSubjectCards = decksInCat.reduce((acc, d) => acc + d.cards.length, 0);
  const safeCatParam = escapeHTML(selectedNotesCategory).replace(/'/g, "\\'");

  if (decksInCat.length > 1 && totalSubjectCards > 0) {
    combinedBanner.style.display = 'flex';
    combinedBanner.innerHTML = `
      <div>
        <span class="badge" style="margin-bottom: 0.35rem;">🗂️ Full Subject Combined Flashcards</span>
        <h2 style="margin-bottom: 0.2rem;">All ${escapeHTML(selectedNotesCategory)} Decks Combined</h2>
        <p class="subtitle" style="font-size: 0.88rem;">
          Pools <strong>${totalSubjectCards} note cards</strong> from all <strong>${decksInCat.length} decks</strong> into one revision session.
        </p>
      </div>
      <div class="combined-mock-actions">
        <button class="btn btn-primary" onclick="startCombinedNoteDeckReader('${safeCatParam}', 'flip', true)">
          🔀 Shuffled Flashcards
        </button>
        <button class="btn btn-secondary" onclick="startCombinedNoteDeckReader('${safeCatParam}', 'list', false)">
          📖 Quick-Read All
        </button>
      </div>
    `;
  } else {
    combinedBanner.style.display = 'none';
  }

  grid.innerHTML = decksInCat.map((deck, idx) => {
    const deckCounts = computeNoteMasteryCounts([deck]);
    const deckRedOrange = deckCounts.red + deckCounts.orange;
    const drillDeckBtnHTML = deckRedOrange > 0
      ? `<button class="mode-btn mode-btn-drill" onclick="startMasteryNoteReader('red-orange', null, 'flip', '${deck.id}')">
           <span>🔥 Drill Red + Orange Only</span>
           <span class="mode-tag">${deckRedOrange} Cards →</span>
         </button>`
      : '';

    return `
      <div class="test-card">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
            <span class="badge">Deck ${idx + 1} • ${deck.cards.length} ${deck.cards.length === 1 ? 'Card' : 'Cards'}</span>
            <button class="btn btn-secondary btn-sm admin-only" onclick="editNoteDeckFromDashboard('${deck.id}')">Edit / Add Notes</button>
          </div>
          <h2>${escapeHTML(deck.title)}</h2>
          <p class="subtitle">${escapeHTML(deck.description || 'Revision notes & flashcards.')}</p>
          ${buildMiniNotePillsHTML(deckCounts)}
        </div>

        <div class="mode-actions">
          ${drillDeckBtnHTML}
          <button class="mode-btn" onclick="startNoteDeckReader('${deck.id}', 'list')">
            <span>📖 Mode 1: Quick-Read Sheet</span>
            <span class="mode-tag">All Notes on 1 Page →</span>
          </button>
          <button class="mode-btn" onclick="startNoteDeckReader('${deck.id}', 'flip')">
            <span>🗂️ Mode 2: Flashcard Flip</span>
            <span class="mode-tag">Tap to Reveal Back →</span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function startNoteDeckReader(deckId, mode) {
  const found = noteDecks.find(d => d.id === deckId);
  if (!found || found.cards.length === 0) {
    alert('This deck has no note cards yet! Add cards in the Notes Creator first.');
    return;
  }

  selectedNotesCategory = found.category || 'General';
  const shouldShuffle = document.getElementById('global-shuffle-note-cards')?.checked || false;
  const clonedDeck = JSON.parse(JSON.stringify(found));
  clonedDeck.cards = clonedDeck.cards.map(c => ({
    ...c,
    statKey: buildNoteCardStatKey(found.id, c.id)
  }));
  const originalCards = JSON.parse(JSON.stringify(clonedDeck.cards));

  if (shouldShuffle && clonedDeck.cards.length > 1) {
    shuffleArrayInPlace(clonedDeck.cards);
  }

  currentNoteReader = {
    activeDeckObj: clonedDeck,
    originalCards: originalCards,
    mode: mode,
    currentIndex: 0,
    isFlipped: false,
    isShuffled: shouldShuffle && clonedDeck.cards.length > 1
  };

  renderNoteReaderStage();
  switchView('note-reader');
}

function startCombinedNoteDeckReader(categoryName, mode, forceShuffle) {
  const decksInCat = noteDecks.filter(
    d => ((d.category && d.category.trim()) ? d.category.trim() : 'General') === categoryName
  );

  let combinedCards = [];
  decksInCat.forEach(deck => {
    deck.cards.forEach(c => {
      const statKey = buildNoteCardStatKey(deck.id, c.id);
      combinedCards.push({
        ...JSON.parse(JSON.stringify(c)),
        id: statKey,
        statKey: statKey,
        sourceDeckTitle: deck.title
      });
    });
  });

  if (combinedCards.length === 0) {
    alert(`No note cards found inside ${categoryName}!`);
    return;
  }

  const globalShuffleChecked = document.getElementById('global-shuffle-note-cards')?.checked || false;
  const shouldShuffle = forceShuffle || globalShuffleChecked;
  const originalCards = JSON.parse(JSON.stringify(combinedCards));

  if (shouldShuffle && combinedCards.length > 1) {
    shuffleArrayInPlace(combinedCards);
  }

  selectedNotesCategory = categoryName;
  currentNoteReader = {
    activeDeckObj: {
      id: 'combined-notes-' + categoryName,
      category: categoryName,
      title: `${categoryName} — Combined Revision Deck (${decksInCat.length} Decks)`,
      cards: combinedCards
    },
    originalCards: originalCards,
    mode: mode,
    currentIndex: 0,
    isFlipped: false,
    isShuffled: shouldShuffle && combinedCards.length > 1
  };

  renderNoteReaderStage();
  switchView('note-reader');
}

function toggleNoteReaderMode() {
  if (!currentNoteReader.activeDeckObj) return;
  currentNoteReader.mode = currentNoteReader.mode === 'list' ? 'flip' : 'list';
  currentNoteReader.isFlipped = false;
  renderNoteReaderStage();
}

function shuffleCurrentNoteDeck() {
  if (!currentNoteReader.activeDeckObj) return;
  const cards = currentNoteReader.activeDeckObj.cards;
  if (cards.length <= 1) {
    showToast('Add at least 2 cards to shuffle this deck.');
    return;
  }
  shuffleArrayInPlace(cards);
  currentNoteReader.currentIndex = 0;
  currentNoteReader.isFlipped = false;
  currentNoteReader.isShuffled = true;
  renderNoteReaderStage();
  showToast('🔀 Card deck shuffled!');
}

function resetNoteDeckOrder() {
  if (!currentNoteReader.activeDeckObj) return;
  currentNoteReader.activeDeckObj.cards = JSON.parse(JSON.stringify(currentNoteReader.originalCards));
  currentNoteReader.currentIndex = 0;
  currentNoteReader.isFlipped = false;
  currentNoteReader.isShuffled = false;
  renderNoteReaderStage();
  showToast('↩️ Restored original card order.');
}

function renderNoteReaderStage() {
  const deck = currentNoteReader.activeDeckObj;
  if (!deck) return;

  document.getElementById('reader-category-badge').textContent = `🗂️ ${deck.category || 'General'}`;
  document.getElementById('reader-deck-title').textContent = deck.title;

  const shuffledBadge = document.getElementById('reader-shuffled-badge');
  const resetOrderBtn = document.getElementById('reset-deck-order-btn');
  shuffledBadge.style.display = currentNoteReader.isShuffled ? 'inline-block' : 'none';
  resetOrderBtn.style.display = currentNoteReader.isShuffled ? 'inline-flex' : 'none';

  const listContainer = document.getElementById('reader-list-container');
  const flipContainer = document.getElementById('reader-flip-container');
  const toggleBtn = document.getElementById('toggle-reader-mode-btn');

  if (currentNoteReader.mode === 'list') {
    document.getElementById('reader-mode-badge').textContent = '📖 Quick-Read Sheet View';
    toggleBtn.textContent = '🗂️ Switch to Flashcard Flip Mode';
    listContainer.style.display = 'block';
    flipContainer.style.display = 'none';

    listContainer.innerHTML = deck.cards.map((c, idx) => {
      const rating = c.statKey ? getNoteCardRating(c.statKey) : 'new';
      const borderClass = ['red', 'orange', 'green'].includes(rating) ? `rated-border-${rating}` : '';
      const safeKey = c.statKey ? escapeHTML(c.statKey).replace(/'/g, "\\'") : '';
      const miniRateControls = c.statKey ? `
        <div class="fs-hide" style="display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
          ${formatNoteRatingBadgeHTML(rating)}
          <button type="button" class="rate-btn rate-btn-mini rate-red ${rating === 'red' ? 'active' : ''}" onclick="setNoteCardRating('${safeKey}', 'red')" title="Mark Red">🔴</button>
          <button type="button" class="rate-btn rate-btn-mini rate-orange ${rating === 'orange' ? 'active' : ''}" onclick="setNoteCardRating('${safeKey}', 'orange')" title="Mark Orange">🟠</button>
          <button type="button" class="rate-btn rate-btn-mini rate-green ${rating === 'green' ? 'active' : ''}" onclick="setNoteCardRating('${safeKey}', 'green')" title="Mark Green">🟢</button>
        </div>
      ` : '';

      return `
        <div class="note-sheet-card ${borderClass}">
          ${c.sourceDeckTitle ? `<div class="note-sheet-origin" style="font-size: 0.76rem; color: var(--text-muted); font-weight: 600; margin-bottom: 0.35rem;">📌 From: ${escapeHTML(c.sourceDeckTitle)}</div>` : ''}
          <div class="note-sheet-title">
            <span><span class="note-sheet-num">#${idx + 1}. </span>${escapeHTML(c.front)}</span>
            ${miniRateControls}
          </div>
          <div class="note-sheet-body">${escapeHTML(c.back)}</div>
        </div>
      `;
    }).join('');
  } else {
    document.getElementById('reader-mode-badge').textContent = '🗂️ Interactive Flashcard Mode';
    toggleBtn.textContent = '📖 Switch to Quick-Read Sheet';
    listContainer.style.display = 'none';
    flipContainer.style.display = 'block';

    const total = deck.cards.length;
    const idx = currentNoteReader.currentIndex;
    const card = deck.cards[idx];
    const currentRating = card.statKey ? getNoteCardRating(card.statKey) : 'new';

    const progressPercent = ((idx + 1) / total) * 100;
    document.getElementById('flip-progress-bar').style.width = `${progressPercent}%`;

    document.getElementById('flip-palette').innerHTML = deck.cards.map((item, i) => {
      const r = item.statKey ? getNoteCardRating(item.statKey) : 'new';
      const ratedClass = ['red', 'orange', 'green'].includes(r) ? ` rated-${r}` : '';
      return `<button class="palette-dot ${i === idx ? 'current' : ''}${ratedClass}" onclick="jumpToFlashcard(${i})">${i + 1}</button>`;
    }).join('');

    const box = document.getElementById('flashcard-interactive-box');
    const pill = document.getElementById('flashcard-side-pill');
    const ratingPillEl = document.getElementById('flashcard-rating-pill');
    const sourceDeckEl = document.getElementById('flashcard-source-deck');
    const mainText = document.getElementById('flashcard-main-text');
    const hint = document.getElementById('flashcard-hint-bottom');
    document.getElementById('flashcard-counter-top').textContent = `Card ${idx + 1} of ${total}`;

    if (ratingPillEl) {
      ratingPillEl.outerHTML = `<span id="flashcard-rating-pill" class="mini-pill ${
        currentRating === 'red' ? 'pill-red' :
        currentRating === 'orange' ? 'pill-orange' :
        currentRating === 'green' ? 'pill-green' : 'pill-new'
      }">${
        currentRating === 'red' ? '🔴 Red' :
        currentRating === 'orange' ? '🟠 Orange' :
        currentRating === 'green' ? '🟢 Green' : '⚪ Unrated'
      }</span>`;
    }

    ['red', 'orange', 'green'].forEach(color => {
      const btn = document.getElementById(`rate-card-${color}-btn`);
      if (btn) {
        if (currentRating === color) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    });

    if (card.sourceDeckTitle) {
      sourceDeckEl.style.display = 'block';
      sourceDeckEl.textContent = `📌 From: ${card.sourceDeckTitle}`;
    } else {
      sourceDeckEl.style.display = 'none';
    }

    if (currentNoteReader.isFlipped) {
      box.classList.add('is-flipped');
      pill.textContent = '✅ Key Notes / Explanation (Back)';
      mainText.textContent = card.back;
      hint.textContent = '👆 Click card to flip back to prompt';
    } else {
      box.classList.remove('is-flipped');
      pill.textContent = '📌 Topic / Prompt (Front)';
      mainText.textContent = card.front;
      hint.textContent = '👆 Click anywhere on card (or press Spacebar) to reveal notes';
    }

    document.getElementById('prev-card-btn').disabled = idx === 0;
    document.getElementById('next-card-btn').disabled = idx === total - 1;
  }
}

function flipCurrentFlashcard() {
  if (!currentNoteReader.activeDeckObj || currentNoteReader.mode !== 'flip') return;
  currentNoteReader.isFlipped = !currentNoteReader.isFlipped;
  renderNoteReaderStage();
}

function navigateFlashcard(dir) {
  if (!currentNoteReader.activeDeckObj) return;
  const nextIdx = currentNoteReader.currentIndex + dir;
  if (nextIdx >= 0 && nextIdx < currentNoteReader.activeDeckObj.cards.length) {
    currentNoteReader.currentIndex = nextIdx;
    currentNoteReader.isFlipped = false;
    renderNoteReaderStage();
  }
}

function jumpToFlashcard(index) {
  currentNoteReader.currentIndex = index;
  currentNoteReader.isFlipped = false;
  renderNoteReaderStage();
}

// ==================== GLOBAL KEYBOARD SHORTCUTS (QUIZ A/B/C/D + STAR + FLASHCARDS) ====================
window.addEventListener('keydown', function(e) {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.code === 'Escape' && document.body.classList.contains('is-fullscreen-focus')) {
    exitFocusFullScreen();
    return;
  }

  // 1. Flashcards Flip Mode Shortcuts
  if (document.getElementById('view-note-reader').classList.contains('active') && currentNoteReader.mode === 'flip') {
    if (e.code === 'Space') {
      e.preventDefault();
      flipCurrentFlashcard();
    } else if (e.code === 'ArrowRight') {
      navigateFlashcard(1);
    } else if (e.code === 'ArrowLeft') {
      navigateFlashcard(-1);
    } else if (e.key === '1') {
      rateCurrentFlashcard('red');
    } else if (e.key === '2') {
      rateCurrentFlashcard('orange');
    } else if (e.key === '3') {
      rateCurrentFlashcard('green');
    }
    return;
  }

  // 2. Quiz One-by-One Mode Shortcuts (A/B/C/D or 1/2/3/4, S to Star, Arrows, Enter/Space when locked)
  if (document.getElementById('view-attempt').classList.contains('active') && currentAttempt.mode === 'one') {
    const keyUpper = e.key.toUpperCase();

    if (keyUpper === 'S') {
      const test = currentAttempt.activeTestObj;
      const q = test?.questions[currentAttempt.currentIndex];
      if (q && q.statKey) {
        e.preventDefault();
        toggleQuestionStar(q.statKey);
      }
      return;
    }

    const letterIdx = LETTERS.indexOf(keyUpper);
    const numIdx = ['1', '2', '3', '4'].indexOf(e.key);
    const chosenIdx = letterIdx !== -1 ? letterIdx : numIdx;

    if (chosenIdx !== -1) {
      const test = currentAttempt.activeTestObj;
      const q = test?.questions[currentAttempt.currentIndex];
      if (q && currentAttempt.userAnswers[q.id] === undefined && !currentAttempt.submitted && !currentAttempt.timerPaused) {
        e.preventDefault();
        selectOneByOneOption(q.id, chosenIdx);
      }
      return;
    }

    if (e.code === 'ArrowRight') {
      e.preventDefault();
      navigateOneByOne(1);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      navigateOneByOne(-1);
    } else if (e.code === 'Enter' || e.code === 'Space') {
      const test = currentAttempt.activeTestObj;
      const q = test?.questions[currentAttempt.currentIndex];
      if (q && (currentAttempt.userAnswers[q.id] !== undefined || currentAttempt.submitted)) {
        e.preventDefault();
        if (currentAttempt.currentIndex < test.questions.length - 1) {
          navigateOneByOne(1);
        } else if (!currentAttempt.submitted) {
          finishOneByOneMode(false);
        }
      }
    }
  }
});

// ==================== NOTES CREATOR (ADMIN) FUNCTIONS ====================
function getActiveAdminNoteDeck() {
  return noteDecks.find(d => d.id === activeAdminNoteDeckId) || noteDecks[0] || null;
}

function openNotesCreatorForNewDeck() {
  if (!isAdminUnlocked()) return;
  createNewNoteDeckPrompt(selectedNotesCategory || 'General');
  switchView('notes-creator');
}

function createDeckInCurrentNotesCategory() {
  if (!isAdminUnlocked()) return;
  createNewNoteDeckPrompt(selectedNotesCategory || 'General');
  switchView('notes-creator');
}

function editNoteDeckFromDashboard(deckId) {
  if (!isAdminUnlocked()) return;
  activeAdminNoteDeckId = deckId;
  switchView('notes-creator');
}

function switchNoteCreatorSubTab(tab) {
  const singleP = document.getElementById('note-creator-single-panel');
  const bulkP = document.getElementById('note-creator-bulk-panel');
  const sBtn = document.getElementById('tab-note-single-btn');
  const bBtn = document.getElementById('tab-note-bulk-btn');

  if (tab === 'bulk') {
    singleP.style.display = 'none';
    bulkP.style.display = 'block';
    sBtn.classList.remove('active');
    bBtn.classList.add('active');
  } else {
    singleP.style.display = 'block';
    bulkP.style.display = 'none';
    sBtn.classList.add('active');
    bBtn.classList.remove('active');
  }
}

function renderNotesAdminView() {
  const select = document.getElementById('admin-note-deck-select');
  const catInput = document.getElementById('admin-note-category');
  const datalist = document.getElementById('existing-note-categories-list');
  const titleInput = document.getElementById('admin-note-title');
  const descInput = document.getElementById('admin-note-desc');
  const listEl = document.getElementById('admin-notes-list');
  const countBadge = document.getElementById('admin-note-count');

  if (noteDecks.length === 0) {
    const blank = {
      id: 'note-deck-' + Date.now(),
      category: 'General',
      title: 'Deck 1: Quick Notes',
      description: 'Revision flashcards',
      cards: []
    };
    noteDecks.push(blank);
    activeAdminNoteDeckId = blank.id;
    saveToStorage();
  }

  const currentDeck = getActiveAdminNoteDeck();
  activeAdminNoteDeckId = currentDeck.id;

  const cats = getUniqueNoteCategories();
  datalist.innerHTML = cats.map(c => `<option value="${escapeHTML(c.name)}"></option>`).join('');

  select.innerHTML = noteDecks.map(d => `
    <option value="${d.id}" ${d.id === activeAdminNoteDeckId ? 'selected' : ''}>
      [${escapeHTML(d.category || 'General')}] ${escapeHTML(d.title)} (${d.cards.length} Cards)
    </option>
  `).join('');

  catInput.value = currentDeck.category || 'General';
  titleInput.value = currentDeck.title;
  descInput.value = currentDeck.description || '';
  countBadge.textContent = `${currentDeck.cards.length} ${currentDeck.cards.length === 1 ? 'Card' : 'Cards'}`;

  if (currentDeck.cards.length === 0) {
    listEl.innerHTML = `<p class="subtitle" style="text-align: center; padding: 2rem 0;">No note cards in this deck yet. Add one on the left!</p>`;
  } else {
    listEl.innerHTML = currentDeck.cards.map((c, idx) => `
      <div class="question-list-item">
        <div class="q-item-header">
          <div class="q-item-title">#${idx + 1}. ${escapeHTML(c.front)}</div>
          <div style="display: flex; gap: 0.4rem; flex-shrink: 0;">
            <button class="btn btn-secondary btn-sm" onclick="loadNoteCardIntoForm('${c.id}')">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deleteNoteCard('${c.id}')">Delete</button>
          </div>
        </div>
        <div class="q-item-meta" style="white-space: pre-wrap;">${escapeHTML(c.back.slice(0, 140))}${c.back.length > 140 ? '...' : ''}</div>
      </div>
    `).join('');
  }
}

function handleNoteDeckSelectChange() {
  activeAdminNoteDeckId = document.getElementById('admin-note-deck-select').value;
  resetNoteCardForm();
  renderNotesAdminView();
}

function updateCurrentNoteDeckMeta() {
  if (!isAdminUnlocked()) return;
  const currentDeck = getActiveAdminNoteDeck();
  if (!currentDeck) return;

  currentDeck.category = document.getElementById('admin-note-category').value.trim() || 'General';
  currentDeck.title = document.getElementById('admin-note-title').value.trim() || 'Untitled Deck';
  currentDeck.description = document.getElementById('admin-note-desc').value.trim();
  saveToStorage();

  const select = document.getElementById('admin-note-deck-select');
  const opt = select.querySelector(`option[value="${currentDeck.id}"]`);
  if (opt) {
    opt.textContent = `[${currentDeck.category}] ${currentDeck.title} (${currentDeck.cards.length} Cards)`;
  }
}

function createNewNoteDeckPrompt(defaultCat) {
  if (!isAdminUnlocked()) return;
  const currentDeck = getActiveAdminNoteDeck();
  const targetCat = defaultCat || (currentDeck ? currentDeck.category : 'General');
  const countInCat = noteDecks.filter(d => d.category === targetCat).length;

  const newDeck = {
    id: 'note-deck-' + Date.now(),
    category: targetCat,
    title: `Topic ${countInCat + 1}: Revision Notes`,
    description: 'Key points and flashcards to remember',
    cards: []
  };
  noteDecks.push(newDeck);
  activeAdminNoteDeckId = newDeck.id;
  saveToStorage();
  resetNoteCardForm();
  renderNotesAdminView();
  showToast(`Created new note deck in "${targetCat}"!`);
}

function deleteActiveNoteDeck() {
  if (!isAdminUnlocked()) return;
  if (noteDecks.length <= 1) {
    alert('You must keep at least one note deck. You can delete individual cards instead.');
    return;
  }
  const currentDeck = getActiveAdminNoteDeck();
  if (!confirm(`Delete "${currentDeck.title}" and all ${currentDeck.cards.length} note cards inside it?`)) return;
  if (!confirm(`FINAL WARNING: Are you sure you want to permanently delete this entire note deck?`)) return;

  noteDecks = noteDecks.filter(d => d.id !== currentDeck.id);
  activeAdminNoteDeckId = noteDecks[0].id;
  saveToStorage();
  renderNotesAdminView();
  showToast('Note deck deleted.');
}

function saveNoteCard(e) {
  e.preventDefault();
  if (!isAdminUnlocked()) return;
  const currentDeck = getActiveAdminNoteDeck();
  if (!currentDeck) return;

  const editId = document.getElementById('edit-note-card-id').value;
  const cardData = {
    id: editId || 'nc-' + Date.now(),
    front: document.getElementById('note-front-input').value.trim(),
    back: document.getElementById('note-back-input').value.trim()
  };

  if (editId) {
    const idx = currentDeck.cards.findIndex(c => c.id === editId);
    if (idx !== -1) currentDeck.cards[idx] = cardData;
    showToast('Note card updated!');
  } else {
    currentDeck.cards.push(cardData);
    showToast('Note card added!');
  }

  saveToStorage();
  resetNoteCardForm();
  renderNotesAdminView();
}

function loadNoteCardIntoForm(cardId) {
  if (!isAdminUnlocked()) return;
  switchNoteCreatorSubTab('single');
  const currentDeck = getActiveAdminNoteDeck();
  const card = currentDeck.cards.find(c => c.id === cardId);
  if (!card) return;

  document.getElementById('edit-note-card-id').value = card.id;
  document.getElementById('note-front-input').value = card.front;
  document.getElementById('note-back-input').value = card.back;

  document.getElementById('note-form-heading').textContent = 'Edit Note Card';
  document.getElementById('save-note-card-btn').textContent = 'Update Note Card';
  document.getElementById('cancel-note-edit-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetNoteCardForm() {
  document.getElementById('note-card-form').reset();
  document.getElementById('edit-note-card-id').value = '';
  document.getElementById('note-form-heading').textContent = 'Add New Note Card';
  document.getElementById('save-note-card-btn').textContent = 'Add Note Card to Deck';
  document.getElementById('cancel-note-edit-btn').style.display = 'none';
}

function deleteNoteCard(cardId) {
  if (!isAdminUnlocked()) return;
  if (!confirm('Are you sure you want to delete this note card?')) return;
  if (!confirm('FINAL WARNING: Click OK to permanently delete this note card.')) return;

  const currentDeck = getActiveAdminNoteDeck();
  currentDeck.cards = currentDeck.cards.filter(c => c.id !== cardId);
  saveToStorage();
  if (document.getElementById('edit-note-card-id').value === cardId) {
    resetNoteCardForm();
  }
  renderNotesAdminView();
  showToast('Note card deleted.');
}

function fillBulkNotesSample() {
  document.getElementById('bulk-notes-input-area').value = `FRONT: Article 136 — Special Leave Petition (SLP)
BACK: • Grants discretionary power to the Supreme Court to grant special leave to appeal from any judgment/decree by any court/tribunal in India.
• Exception: Does NOT apply to military tribunals and court-martial.
---
FRONT: Article 142 — Enforcement of Decrees & Complete Justice
BACK: • Empowers the Supreme Court to pass any decree or order necessary for doing "complete justice" in any cause or matter pending before it.`;
  showToast('Loaded sample notes!');
}

function processBulkNotesImport(replaceExisting) {
  if (!isAdminUnlocked()) return;
  const currentDeck = getActiveAdminNoteDeck();
  if (!currentDeck) return;

  const raw = document.getElementById('bulk-notes-input-area').value.trim();
  if (!raw) {
    alert('Paste your FRONT: / BACK: note blocks first.');
    return;
  }

  const blocks = raw.split(/\n\s*---+\s*\n/);
  const parsedCards = [];

  blocks.forEach((b, idx) => {
    const lines = b.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    let frontLines = [];
    let backLines = [];
    let mode = 'front';

    lines.forEach(line => {
      const fMatch = line.match(/^(?:FRONT|TOPIC|TITLE|Q|HEADING)[\s\:\-]+(.*)$/i);
      const bMatch = line.match(/^(?:BACK|NOTE|NOTES|ANS|BODY|DETAILS)[\s\:\-]+(.*)$/i);

      if (fMatch) {
        mode = 'front';
        if (fMatch[1]) frontLines.push(fMatch[1]);
      } else if (bMatch) {
        mode = 'back';
        if (bMatch[1]) backLines.push(bMatch[1]);
      } else if (mode === 'back') {
        backLines.push(line);
      } else {
        frontLines.push(line);
      }
    });

    const fText = frontLines.join(' ').trim();
    const bText = backLines.join('\n').trim();
    if (!fText || !bText) {
      alert(`Note block #${idx + 1} needs both FRONT: and BACK: content.`);
      return;
    }

    parsedCards.push({
      id: 'nc-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 5),
      front: fText,
      back: bText
    });
  });

  if (parsedCards.length === 0) return;

  if (replaceExisting) {
    if (!confirm(`Replace all ${currentDeck.cards.length} existing cards in "${currentDeck.title}" with these ${parsedCards.length} new cards?`)) return;
    currentDeck.cards = parsedCards;
  } else {
    currentDeck.cards.push(...parsedCards);
  }

  saveToStorage();
  document.getElementById('bulk-notes-input-area').value = '';
  renderNotesAdminView();
  showToast(`⚡ Added ${parsedCards.length} note cards!`);
}

// ==================== MOCK TESTS DASHBOARD MODULE ====================
function getUniqueCategories() {
  const map = new Map();
  tests.forEach(t => {
    const cat = (t.category && t.category.trim()) ? t.category.trim() : 'General';
    if (!map.has(cat)) {
      map.set(cat, { name: cat, chapterCount: 0, questionCount: 0, sampleChapters: [], tests: [] });
    }
    const entry = map.get(cat);
    entry.chapterCount += 1;
    entry.questionCount += t.questions.length;
    entry.tests.push(t);
    if (entry.sampleChapters.length < 3) {
      entry.sampleChapters.push(t.title);
    }
  });
  return Array.from(map.values());
}

function buildMiniMasteryPillsHTML(counts, starredCount) {
  if (counts.red === 0 && counts.orange === 0 && counts.green === 0 && (!starredCount || starredCount === 0)) return '';
  return `
    <div class="mini-mastery-row">
      ${starredCount > 0 ? `<span class="mini-pill pill-star">⭐ ${starredCount}</span>` : ''}
      ${counts.red > 0 ? `<span class="mini-pill pill-red">🔴 ${counts.red}</span>` : ''}
      ${counts.orange > 0 ? `<span class="mini-pill pill-orange">🟠 ${counts.orange}</span>` : ''}
      ${counts.green > 0 ? `<span class="mini-pill pill-green">🟢 ${counts.green}</span>` : ''}
    </div>
  `;
}

function renderDashboard() {
  const grid = document.getElementById('tests-grid');
  const heading = document.getElementById('dashboard-heading');
  const subtitle = document.getElementById('dashboard-subtitle');
  const breadcrumb = document.getElementById('category-breadcrumb');
  const combinedBanner = document.getElementById('combined-subject-banner');

  if (tests.length === 0) {
    breadcrumb.style.display = 'none';
    combinedBanner.style.display = 'none';
    document.getElementById('mastery-tracker-panel').style.display = 'none';
    heading.textContent = 'MCQ Subject Categories';
    subtitle.textContent = 'Select a subject folder below to view its chapter-wise tests.';
    grid.innerHTML = `
      <div class="card" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <h2>No Tests Available Yet</h2>
        <p class="subtitle" style="margin-bottom: 1.25rem;">Check back soon for new practice tests.</p>
        <div class="admin-only">
          <button class="btn btn-primary" onclick="openCreatorForNewTest()">+ Create First Chapter Test</button>
          <button class="btn btn-secondary" onclick="resetDefaultSampleData()">Load Sample Tests</button>
        </div>
      </div>
    `;
    return;
  }

  const categories = getUniqueCategories();
  if (selectedDashboardCategory && !categories.some(c => c.name === selectedDashboardCategory)) {
    selectedDashboardCategory = null;
  }

  renderMasteryTrackerPanel(selectedDashboardCategory);

  if (!selectedDashboardCategory) {
    breadcrumb.style.display = 'none';
    combinedBanner.style.display = 'none';
    heading.textContent = 'MCQ Subject Categories';
    subtitle.textContent = 'Click any subject folder below to open its chapter-wise practice tests or attempt a full subject mock.';

    grid.innerHTML = categories.map(cat => {
      const safeCatParam = escapeHTML(cat.name).replace(/'/g, "\\'");
      const previewList = cat.sampleChapters.map(ch => `• ${escapeHTML(ch)}`).join('<br/>');
      const catCounts = computeMasteryCounts(cat.tests);
      const catStarred = countStarredInTests(cat.tests);
      return `
        <div class="category-card" onclick="openCategoryFolder('${safeCatParam}')">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div class="folder-icon">📁</div>
              <span class="badge">${cat.chapterCount} ${cat.chapterCount === 1 ? 'Chapter' : 'Chapters'}</span>
            </div>
            <h2>${escapeHTML(cat.name)}</h2>
            <p class="subtitle" style="font-size: 0.86rem; margin-top: 0.4rem; line-height: 1.5;">
              ${previewList}
              ${cat.chapterCount > 3 ? `<br/><span style="color: var(--primary); font-weight: 600;">+ ${cat.chapterCount - 3} more chapters...</span>` : ''}
            </p>
            ${buildMiniMasteryPillsHTML(catCounts, catStarred)}
          </div>
          <div class="category-meta-row">
            <span>${cat.questionCount} Total Questions (${cat.questionCount} Marks)</span>
            <span style="color: var(--primary);">Open Folder →</span>
          </div>
        </div>
      `;
    }).join('');
    return;
  }

  breadcrumb.style.display = 'flex';
  document.getElementById('current-category-label').textContent = selectedDashboardCategory;
  heading.textContent = `${selectedDashboardCategory} — Chapters`;
  subtitle.textContent = `Attempt individual chapters below or launch a combined mock across all ${selectedDashboardCategory} chapters.`;

  const chapterTests = tests.filter(
    t => ((t.category && t.category.trim()) ? t.category.trim() : 'General') === selectedDashboardCategory
  );

  const totalSubjectQuestions = chapterTests.reduce((acc, t) => acc + t.questions.length, 0);
  const safeCatParam = escapeHTML(selectedDashboardCategory).replace(/'/g, "\\'");

  if (totalSubjectQuestions > 0) {
    combinedBanner.style.display = 'flex';
    combinedBanner.innerHTML = `
      <div>
        <span class="badge" style="margin-bottom: 0.35rem;">🏆 Full Subject Combined Mock</span>
        <h2 style="margin-bottom: 0.2rem;">All ${escapeHTML(selectedDashboardCategory)} Chapters Combined</h2>
        <p class="subtitle" style="font-size: 0.88rem;">
          Pools <strong>${totalSubjectQuestions} questions</strong> from all <strong>${chapterTests.length} chapters</strong> (${totalSubjectQuestions} Max Marks • +1.00 / -0.25).
        </p>
      </div>
      <div class="combined-mock-actions">
        <button class="btn btn-primary" onclick="startCombinedSubjectMock('${safeCatParam}', 'all')">
          📄 Full Paper Mode
        </button>
        <button class="btn btn-secondary" onclick="startCombinedSubjectMock('${safeCatParam}', 'one')">
          ⚡ One-by-One Mode
        </button>
      </div>
    `;
  } else {
    combinedBanner.style.display = 'none';
  }

  grid.innerHTML = chapterTests.map((test, idx) => {
    const chCounts = computeMasteryCounts([test]);
    const chStarred = countStarredInTests([test]);
    const starChapterBtnHTML = chStarred > 0
      ? `<button class="mode-btn mode-btn-star" onclick="startStarredQuestionsTest(null, 'one', '${test.id}')">
           <span>⭐ Starred Only (${chStarred} ${chStarred === 1 ? 'Q' : 'Qs'})</span>
           <span class="mode-tag">One-by-One →</span>
         </button>`
      : '';

    return `
      <div class="test-card">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
            <span class="badge">Chapter ${idx + 1} • ${test.questions.length} ${test.questions.length === 1 ? 'Q' : 'Qs'} (${test.questions.length} Marks)</span>
            <button class="btn btn-secondary btn-sm admin-only" onclick="editTestFromDashboard('${test.id}')">Edit / Bulk Add</button>
          </div>
          <h2>${escapeHTML(test.title)}</h2>
          <p class="subtitle">${escapeHTML(test.description || 'Chapter practice test.')}</p>
          ${buildMiniMasteryPillsHTML(chCounts, chStarred)}
        </div>

        <div class="mode-actions">
          ${starChapterBtnHTML}
          <button class="mode-btn" onclick="startTest('${test.id}', 'all')">
            <span>📄 Mode 1: All-at-Once</span>
            <span class="mode-tag">Full Paper View →</span>
          </button>
          <button class="mode-btn" onclick="startTest('${test.id}', 'one')">
            <span>⚡ Mode 2: One-by-One</span>
            <span class="mode-tag">Instant Study View →</span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function openCreatorForNewTest() {
  if (!isAdminUnlocked()) return;
  createNewTestPrompt(selectedDashboardCategory || 'General');
  switchView('creator');
}

function createChapterInCurrentCategory() {
  if (!isAdminUnlocked()) return;
  createNewTestPrompt(selectedDashboardCategory || 'General');
  switchView('creator');
}

function editTestFromDashboard(testId) {
  if (!isAdminUnlocked()) return;
  activeAdminTestId = testId;
  switchView('creator');
}

// ==================== CREATOR (ADMIN) & BULK IMPORTER MODULE ====================
function switchCreatorSubTab(tabName) {
  const singlePanel = document.getElementById('creator-single-panel');
  const bulkPanel = document.getElementById('creator-bulk-panel');
  const singleBtn = document.getElementById('tab-single-btn');
  const bulkBtn = document.getElementById('tab-bulk-btn');

  if (tabName === 'bulk') {
    singlePanel.style.display = 'none';
    bulkPanel.style.display = 'block';
    singleBtn.classList.remove('active');
    bulkBtn.classList.add('active');
  } else {
    singlePanel.style.display = 'block';
    bulkPanel.style.display = 'none';
    singleBtn.classList.add('active');
    bulkBtn.classList.remove('active');
  }
}

function fillBulkSampleTemplate() {
  const sampleText = `Q: Under which Article of the Constitution of India can the President consult the Supreme Court on a question of law or fact of public importance?
A) Article 131
B) Article 136
C) Article 142
D) Article 143
ANS: D
SUMMARY: • Correct Answer: Article 143 (Advisory Jurisdiction)
• Key Provision: Authorizes the President to seek the opinion of the Supreme Court.
---
Q: Which Article of the Constitution declares the Supreme Court to be a "Court of Record"?
A) Article 124
B) Article 129
C) Article 137
D) Article 141
ANS: B`;
  document.getElementById('bulk-input-area').value = sampleText;
  showToast('Loaded 2 sample questions (1 with summary, 1 without)!');
}

function copyAIGeneratorPrompt() {
  const currentTest = getActiveAdminTest();
  const topicHint = currentTest ? `${currentTest.category} — ${currentTest.title}` : '[INSERT YOUR TOPIC HERE]';
  const promptText = `Generate 20 multiple-choice questions for competitive exam preparation on the topic: "${topicHint}".
Return ONLY a valid JSON array where each object follows this exact structure:
[
  {
    "text": "Full question stem here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "summary": "Optional study notes or explanation (can be left empty string if not needed)"
  }
]
Note: "correctIndex" must be 0 for A, 1 for B, 2 for C, or 3 for D.`;

  navigator.clipboard.writeText(promptText).then(() => {
    showToast('📋 AI Prompt copied! Paste it into Gemini/ChatGPT.');
  }).catch(() => {
    prompt('Copy this prompt and paste it into Gemini or ChatGPT:', promptText);
  });
}

function parseBulkQuestionsInput(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  const cleanedJSON = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  if (cleanedJSON.startsWith('[')) {
    try {
      const arr = JSON.parse(cleanedJSON);
      if (Array.isArray(arr)) {
        return arr.map((item, idx) => {
          if (!item.text || !Array.isArray(item.options) || item.options.length < 4) {
            throw new Error(`Invalid question object at index ${idx + 1}`);
          }
          let cIdx = Number(item.correctIndex);
          if (Number.isNaN(cIdx) || cIdx < 0 || cIdx > 3) cIdx = 0;
          return {
            id: 'q-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 6),
            text: String(item.text).trim(),
            options: item.options.slice(0, 4).map(o => String(o).trim()),
            correctIndex: cIdx,
            summary: item.summary ? String(item.summary).trim() : ''
          };
        });
      }
    } catch (err) {
      throw new Error('JSON Parse Error: ' + err.message);
    }
  }

  const blocks = trimmed.split(/\n\s*---+\s*\n/);
  const parsedQuestions = [];

  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    let qTextLines = [];
    let options = ['', '', '', ''];
    let correctIndex = 0;
    let summaryLines = [];
    let mode = 'question';

    lines.forEach(line => {
      const optMatch = line.match(/^(?:Option\s+)?([A-Da-d])[\)\.\:\-]\s*(.+)$/);
      const ansMatch = line.match(/^(?:ANS|ANSWER|CORRECT)[\s\:\-]+([A-Da-d1-4])/i);
      const sumMatch = line.match(/^(?:SUMMARY|EXPLANATION|NOTES?)[\s\:\-]+(.*)$/i);

      if (sumMatch) {
        mode = 'summary';
        if (sumMatch[1]) summaryLines.push(sumMatch[1]);
      } else if (mode === 'summary') {
        summaryLines.push(line);
      } else if (ansMatch) {
        const val = ansMatch[1].toUpperCase();
        if (['A', 'B', 'C', 'D'].includes(val)) {
          correctIndex = LETTERS.indexOf(val);
        } else {
          correctIndex = Math.max(0, Math.min(3, parseInt(val, 10) - 1));
        }
      } else if (optMatch) {
        mode = 'options';
        const letterIdx = LETTERS.indexOf(optMatch[1].toUpperCase());
        if (letterIdx !== -1) {
          options[letterIdx] = optMatch[2].trim();
        }
      } else if (mode === 'question') {
        const cleanedQ = line.replace(/^(?:Q\d*|Question\s*\d*)[\)\.\:\-]\s*/i, '');
        qTextLines.push(cleanedQ);
      }
    });

    const finalQText = qTextLines.join('\n').trim();
    if (!finalQText || options.some(o => !o)) {
      throw new Error(`Block #${idx + 1} is missing question text or one of the 4 options (A, B, C, D).`);
    }

    parsedQuestions.push({
      id: 'q-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 6),
      text: finalQText,
      options: options,
      correctIndex: correctIndex,
      summary: summaryLines.join('\n').trim()
    });
  });

  return parsedQuestions;
}

function processBulkQuestionImport(replaceExisting) {
  if (!isAdminUnlocked()) return;
  const currentTest = getActiveAdminTest();
  if (!currentTest) return;

  const raw = document.getElementById('bulk-input-area').value;
  if (!raw.trim()) {
    alert('Please paste your questions (Plain Text blocks or JSON array) into the box first.');
    return;
  }

  try {
    const newQuestions = parseBulkQuestionsInput(raw);
    if (newQuestions.length === 0) {
      alert('No valid questions detected. Check the format box above.');
      return;
    }

    if (replaceExisting) {
      if (!confirm(`Replace all ${currentTest.questions.length} existing questions in "${currentTest.title}" with these ${newQuestions.length} new questions?`)) {
        return;
      }
      currentTest.questions = newQuestions;
    } else {
      currentTest.questions.push(...newQuestions);
    }

    saveToStorage();
    document.getElementById('bulk-input-area').value = '';
    renderAdminView();
    showToast(`⚡ Successfully imported ${newQuestions.length} questions!`);
  } catch (err) {
    alert(err.message);
  }
}

function getActiveAdminTest() {
  return tests.find(t => t.id === activeAdminTestId) || tests[0] || null;
}

function renderAdminView() {
  const select = document.getElementById('admin-test-select');
  const categoryInput = document.getElementById('admin-test-category');
  const datalist = document.getElementById('existing-categories-list');
  const titleInput = document.getElementById('admin-test-title');
  const descInput = document.getElementById('admin-test-desc');
  const qList = document.getElementById('admin-questions-list');
  const qCount = document.getElementById('admin-q-count');

  if (tests.length === 0) {
    const defaultNew = {
      id: 'test-' + Date.now(),
      category: 'General',
      title: 'Chapter 1: Introduction',
      description: 'Created in Time Pass Mock',
      questions: []
    };
    tests.push(defaultNew);
    activeAdminTestId = defaultNew.id;
    saveToStorage();
  }

  const currentTest = getActiveAdminTest();
  activeAdminTestId = currentTest.id;

  const categories = getUniqueCategories();
  datalist.innerHTML = categories.map(c => `<option value="${escapeHTML(c.name)}"></option>`).join('');

  select.innerHTML = tests.map(t => `
    <option value="${t.id}" ${t.id === activeAdminTestId ? 'selected' : ''}>
      [${escapeHTML(t.category || 'General')}] ${escapeHTML(t.title)} (${t.questions.length} Qs)
    </option>
  `).join('');

  categoryInput.value = currentTest.category || 'General';
  titleInput.value = currentTest.title;
  descInput.value = currentTest.description || '';
  qCount.textContent = `${currentTest.questions.length} ${currentTest.questions.length === 1 ? 'Question' : 'Questions'}`;

  if (currentTest.questions.length === 0) {
    qList.innerHTML = `<p class="subtitle" style="text-align: center; padding: 2rem 0;">No questions in this chapter yet. Add one on the left or use the ⚡ Bulk Importer.</p>`;
  } else {
    qList.innerHTML = currentTest.questions.map((q, idx) => {
      const statKey = buildStatKey(currentTest.id, q.id);
      const starred = isQuestionStarred(statKey);
      const safeKey = escapeHTML(statKey).replace(/'/g, "\\'");
      return `
        <div class="question-list-item">
          <div class="q-item-header">
            <div class="q-item-title">Q${idx + 1}. ${escapeHTML(q.text)}</div>
            <div style="display: flex; gap: 0.4rem; flex-shrink: 0; align-items: center;">
              <button type="button" class="star-admin-btn ${starred ? 'is-starred' : ''}" onclick="toggleQuestionStar('${safeKey}')" title="Star as Important">${starred ? '★' : '☆'}</button>
              <button class="btn btn-secondary btn-sm" onclick="loadQuestionIntoForm('${q.id}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deleteQuestion('${q.id}')">Delete</button>
            </div>
          </div>
          <div class="q-item-meta">
            <strong>Correct:</strong> Option ${LETTERS[q.correctIndex]} (${escapeHTML(q.options[q.correctIndex])})
            ${q.summary && q.summary.trim() ? ' • <span style="color: var(--primary);">📘 Has Notes</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
  }
}

function handleTestSelectChange() {
  activeAdminTestId = document.getElementById('admin-test-select').value;
  resetQuestionForm();
  renderAdminView();
}

function updateCurrentTestMeta() {
  if (!isAdminUnlocked()) return;
  const currentTest = getActiveAdminTest();
  if (!currentTest) return;

  currentTest.category = document.getElementById('admin-test-category').value.trim() || 'General';
  currentTest.title = document.getElementById('admin-test-title').value.trim() || 'Untitled Chapter';
  currentTest.description = document.getElementById('admin-test-desc').value.trim();
  saveToStorage();

  const select = document.getElementById('admin-test-select');
  const opt = select.querySelector(`option[value="${currentTest.id}"]`);
  if (opt) {
    opt.textContent = `[${currentTest.category}] ${currentTest.title} (${currentTest.questions.length} Qs)`;
  }
}

function createNewTestPrompt(defaultCategory) {
  if (!isAdminUnlocked()) return;
  const currentTest = getActiveAdminTest();
  const targetCategory = defaultCategory || (currentTest ? currentTest.category : 'Management');
  const existingInCat = tests.filter(t => t.category === targetCategory).length;

  const newTest = {
    id: 'test-' + Date.now(),
    category: targetCategory,
    title: `Chapter ${existingInCat + 1}: New Topic`,
    description: 'Chapter-wise practice questions',
    questions: []
  };
  tests.push(newTest);
  activeAdminTestId = newTest.id;
  saveToStorage();
  resetQuestionForm();
  renderAdminView();
  showToast(`Added new chapter in "${targetCategory}"!`);
}

function deleteActiveTest() {
  if (!isAdminUnlocked()) return;
  if (tests.length <= 1) {
    alert('You must keep at least one test in the studio. You can delete individual questions instead.');
    return;
  }
  const currentTest = getActiveAdminTest();
  if (!confirm(`Delete "${currentTest.title}" and all ${currentTest.questions.length} questions inside it?`)) return;
  if (!confirm(`FINAL WARNING: Are you sure you want to permanently delete this entire chapter test? This cannot be undone.`)) return;

  tests = tests.filter(t => t.id !== currentTest.id);
  activeAdminTestId = tests[0].id;
  saveToStorage();
  renderAdminView();
  showToast('Chapter test deleted.');
}

function saveQuestion(event) {
  event.preventDefault();
  if (!isAdminUnlocked()) return;
  const currentTest = getActiveAdminTest();
  if (!currentTest) return;

  const editId = document.getElementById('edit-question-id').value;
  const questionData = {
    id: editId || 'q-' + Date.now(),
    text: document.getElementById('q-text-input').value.trim(),
    options: [
      document.getElementById('opt-a').value.trim(),
      document.getElementById('opt-b').value.trim(),
      document.getElementById('opt-c').value.trim(),
      document.getElementById('opt-d').value.trim()
    ],
    correctIndex: parseInt(document.getElementById('correct-option').value, 10),
    summary: document.getElementById('q-summary-input').value.trim()
  };

  if (editId) {
    const idx = currentTest.questions.findIndex(q => q.id === editId);
    if (idx !== -1) currentTest.questions[idx] = questionData;
    showToast('Question updated!');
  } else {
    currentTest.questions.push(questionData);
    showToast('Question added to chapter!');
  }

  saveToStorage();
  resetQuestionForm();
  renderAdminView();
}

function loadQuestionIntoForm(questionId) {
  if (!isAdminUnlocked()) return;
  switchCreatorSubTab('single');
  const currentTest = getActiveAdminTest();
  const q = currentTest.questions.find(item => item.id === questionId);
  if (!q) return;

  document.getElementById('edit-question-id').value = q.id;
  document.getElementById('q-text-input').value = q.text;
  document.getElementById('opt-a').value = q.options[0];
  document.getElementById('opt-b').value = q.options[1];
  document.getElementById('opt-c').value = q.options[2];
  document.getElementById('opt-d').value = q.options[3];
  document.getElementById('correct-option').value = q.correctIndex;
  document.getElementById('q-summary-input').value = q.summary || '';

  document.getElementById('form-heading').textContent = 'Edit Question';
  document.getElementById('save-q-btn').textContent = 'Update Question';
  document.getElementById('cancel-edit-btn').style.display = 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetQuestionForm() {
  document.getElementById('question-form').reset();
  document.getElementById('edit-question-id').value = '';
  document.getElementById('form-heading').textContent = 'Add New Question';
  document.getElementById('save-q-btn').textContent = 'Add Question to Chapter';
  document.getElementById('cancel-edit-btn').style.display = 'none';
}

function deleteQuestion(questionId) {
  if (!isAdminUnlocked()) return;
  if (!confirm('Are you sure you want to delete this question?')) return;
  if (!confirm('FINAL WARNING: Click OK to permanently delete this question.')) return;

  const currentTest = getActiveAdminTest();
  currentTest.questions = currentTest.questions.filter(q => q.id !== questionId);
  saveToStorage();
  if (document.getElementById('edit-question-id').value === questionId) {
    resetQuestionForm();
  }
  renderAdminView();
  showToast('Question removed.');
}

// ==================== PUBLISH & JSON IMPORT/EXPORT ====================
function exportQuestionsJSONForHosting() {
  if (!isAdminUnlocked()) return;
  const exportBundle = {
    tests: tests,
    noteDecks: noteDecks
  };
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportBundle, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute("href", dataStr);
  dlAnchor.setAttribute("download", "questions.json");
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
  showToast('Downloaded questions.json (Tests + Notes)! Upload to your host.');
}

function importTestsJSON(event) {
  if (!isAdminUnlocked()) return;
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const imported = JSON.parse(e.target.result);
      const bundle = parsePayloadBundle(imported);
      if (!bundle.tests && !bundle.noteDecks) throw new Error('Invalid JSON structure');
      if (bundle.tests) tests = bundle.tests;
      if (bundle.noteDecks) noteDecks = bundle.noteDecks;
      activeAdminTestId = tests[0]?.id || null;
      activeAdminNoteDeckId = noteDecks[0]?.id || null;
      selectedDashboardCategory = null;
      selectedNotesCategory = null;
      saveToStorage();
      renderDashboard();
      renderNotesDashboard();
      renderAdminView();
      renderNotesAdminView();
      showToast('Successfully imported JSON!');
    } catch (err) {
      alert('Could not import file. Make sure it is a valid Time Pass Mock JSON file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function resetDefaultSampleData() {
  if (!isAdminUnlocked()) return;
  if (!confirm('Restore default sample tests & note decks? Your custom items with different IDs will remain intact.')) return;
  DEFAULT_TESTS.forEach(sample => {
    const copy = JSON.parse(JSON.stringify(sample));
    const existingIdx = tests.findIndex(t => t.id === copy.id);
    if (existingIdx !== -1) tests[existingIdx] = copy;
    else tests.push(copy);
  });
  DEFAULT_NOTE_DECKS.forEach(sample => {
    const copy = JSON.parse(JSON.stringify(sample));
    const existingIdx = noteDecks.findIndex(d => d.id === copy.id);
    if (existingIdx !== -1) noteDecks[existingIdx] = copy;
    else noteDecks.push(copy);
  });
  activeAdminTestId = tests[0].id;
  activeAdminNoteDeckId = noteDecks[0].id;
  saveToStorage();
  renderDashboard();
  renderNotesDashboard();
  renderAdminView();
  renderNotesAdminView();
  showToast('Sample tests & revision notes restored!');
}

// ==================== ATTEMPT ENGINE (SHUFFLE, TIMER, STAR & MASTERY) ====================
function prepareQuestionForAttempt(q, shuffleOptions) {
  const clonedQ = JSON.parse(JSON.stringify(q));
  if (shuffleOptions) {
    const indices = shuffleArrayInPlace([0, 1, 2, 3]);
    const newOptions = [];
    let newCorrectIndex = 0;
    for (let i = 0; i < 4; i++) {
      const origIdx = indices[i];
      newOptions.push(clonedQ.options[origIdx]);
      if (origIdx === clonedQ.correctIndex) {
        newCorrectIndex = i;
      }
    }
    clonedQ.options = newOptions;
    clonedQ.correctIndex = newCorrectIndex;
  }
  return clonedQ;
}

function calculateAttemptStats(testObj) {
  const totalQuestions = testObj.questions.length;
  const maxMarks = totalQuestions * MARKS_CORRECT;
  let correct = 0;
  let wrong = 0;
  let attempted = 0;

  testObj.questions.forEach(q => {
    const choice = currentAttempt.userAnswers[q.id];
    if (choice !== undefined) {
      attempted++;
      if (choice === q.correctIndex) {
        correct++;
      } else {
        wrong++;
      }
    }
  });

  const positiveMarks = correct * MARKS_CORRECT;
  const negativePenalty = wrong * Math.abs(MARKS_WRONG);
  const netMarks = positiveMarks - negativePenalty;
  const skipped = totalQuestions - attempted;
  const percentage = maxMarks > 0 ? Math.max(0, Math.round((netMarks / maxMarks) * 100)) : 0;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  return {
    totalQuestions,
    maxMarks,
    correct,
    wrong,
    skipped,
    attempted,
    positiveMarks,
    negativePenalty,
    netMarks,
    percentage,
    accuracy
  };
}

function updateLiveScorePill() {
  const pill = document.getElementById('live-score-pill');
  if (!currentAttempt.activeTestObj || currentAttempt.mode !== 'one') {
    pill.style.display = 'none';
    return;
  }
  pill.style.display = 'inline-flex';
  const stats = calculateAttemptStats(currentAttempt.activeTestObj);
  pill.innerHTML = `Net Marks: <strong>${formatMarks(stats.netMarks)} / ${formatMarks(stats.maxMarks)}</strong>`;
}

function startTest(testId, mode) {
  const found = tests.find(t => t.id === testId);
  if (!found || found.questions.length === 0) {
    alert('This chapter has no questions yet!');
    return;
  }

  selectedDashboardCategory = found.category || 'General';
  const shuffleOpt = document.getElementById('global-shuffle-opt').checked;
  const shuffleQ = document.getElementById('global-shuffle-q').checked;

  let processedQuestions = found.questions.map(q => {
    const prepared = prepareQuestionForAttempt(q, shuffleOpt);
    prepared.statKey = buildStatKey(found.id, q.id);
    return prepared;
  });
  if (shuffleQ) {
    shuffleArrayInPlace(processedQuestions);
  }

  const testCopy = {
    ...JSON.parse(JSON.stringify(found)),
    questions: processedQuestions
  };

  launchAttemptWithTestObject(testCopy, mode, {
    sourceTestId: found.id,
    isCombinedMock: false,
    isMasteryMock: false,
    masteryBucket: null,
    masteryScopeCategory: null,
    isStarredMock: false,
    starredScopeCategory: null,
    starredScopeTestId: null,
    shuffleQuestionsState: shuffleQ,
    shuffleOptionsState: shuffleOpt
  });
}

function startCombinedSubjectMock(categoryName, mode) {
  const chapterTests = tests.filter(
    t => ((t.category && t.category.trim()) ? t.category.trim() : 'General') === categoryName
  );

  const shuffleOpt = document.getElementById('global-shuffle-opt').checked;
  const shuffleQ = document.getElementById('global-shuffle-q').checked;

  let combinedQuestions = [];
  chapterTests.forEach(ch => {
    ch.questions.forEach(q => {
      const statKey = buildStatKey(ch.id, q.id);
      const prepared = prepareQuestionForAttempt(q, shuffleOpt);
      prepared.id = statKey;
      prepared.statKey = statKey;
      prepared.sourceChapterTitle = ch.title;
      combinedQuestions.push(prepared);
    });
  });

  if (combinedQuestions.length === 0) {
    alert(`No questions found inside ${categoryName}!`);
    return;
  }

  if (shuffleQ) {
    shuffleArrayInPlace(combinedQuestions);
  }

  const combinedTestObj = {
    id: 'combined-' + categoryName,
    category: categoryName,
    title: `${categoryName} — Full Subject Combined Mock (${chapterTests.length} Chapters)`,
    description: `Combined test across all chapters in ${categoryName}`,
    questions: combinedQuestions
  };

  selectedDashboardCategory = categoryName;
  launchAttemptWithTestObject(combinedTestObj, mode, {
    sourceTestId: null,
    isCombinedMock: true,
    isMasteryMock: false,
    masteryBucket: null,
    masteryScopeCategory: null,
    isStarredMock: false,
    starredScopeCategory: null,
    starredScopeTestId: null,
    shuffleQuestionsState: shuffleQ,
    shuffleOptionsState: shuffleOpt
  });
}

function launchAttemptWithTestObject(testObj, mode, meta) {
  stopAttemptTimer();

  currentAttempt = {
    activeTestObj: testObj,
    sourceTestId: meta.sourceTestId || null,
    mode: mode,
    userAnswers: {},
    submitted: false,
    currentIndex: 0,
    isCombinedMock: Boolean(meta.isCombinedMock),
    isMasteryMock: Boolean(meta.isMasteryMock),
    masteryBucket: meta.masteryBucket || null,
    masteryScopeCategory: meta.masteryScopeCategory || null,
    isStarredMock: Boolean(meta.isStarredMock),
    starredScopeCategory: meta.starredScopeCategory || null,
    starredScopeTestId: meta.starredScopeTestId || null,
    shuffleQuestionsState: Boolean(meta.shuffleQuestionsState),
    shuffleOptionsState: Boolean(meta.shuffleOptionsState),
    timerEnabled: false,
    totalSeconds: 0,
    remainingSeconds: 0,
    elapsedSeconds: 0,
    timerPaused: false,
    timedOut: false
  };

  document.getElementById('attempt-category-badge').textContent = `📁 ${testObj.category || 'General'}`;
  document.getElementById('attempt-test-title').textContent = testObj.title;
  document.getElementById('attempt-mode-badge').textContent =
    mode === 'all' ? 'Mode 1: All-at-Once (Full Paper)' : 'Mode 2: One-by-One (Interactive Study)';

  document.getElementById('score-result-container').style.display = 'none';
  document.getElementById('score-result-container').innerHTML = '';

  startAttemptTimer(testObj.questions.length);
  updateLiveScorePill();

  if (mode === 'all') {
    document.getElementById('mode-all-container').style.display = 'block';
    document.getElementById('mode-one-container').style.display = 'none';
    renderAllAtOncePaper();
  } else {
    document.getElementById('mode-all-container').style.display = 'none';
    document.getElementById('mode-one-container').style.display = 'block';
    renderOneByOneStage();
  }

  switchView('attempt');
}

function restartCurrentAttempt() {
  if (!currentAttempt.activeTestObj) return;
  if (currentAttempt.isStarredMock) {
    startStarredQuestionsTest(
      currentAttempt.starredScopeCategory,
      currentAttempt.mode,
      currentAttempt.starredScopeTestId
    );
  } else if (currentAttempt.isMasteryMock) {
    startMasteryBucketTest(
      currentAttempt.masteryBucket,
      currentAttempt.masteryScopeCategory,
      currentAttempt.mode
    );
  } else if (currentAttempt.isCombinedMock) {
    startCombinedSubjectMock(currentAttempt.activeTestObj.category, currentAttempt.mode);
  } else if (currentAttempt.sourceTestId) {
    startTest(currentAttempt.sourceTestId, currentAttempt.mode);
  }
}

function buildScoreBannerHTML(testObj) {
  const s = calculateAttemptStats(testObj);
  const timeUsedStr = formatClock(currentAttempt.elapsedSeconds);
  const avgSecPerQ = s.attempted > 0 ? Math.round(currentAttempt.elapsedSeconds / s.attempted) : 0;
  const timeMeta = currentAttempt.timerEnabled
    ? `${timeUsedStr} / ${formatClock(currentAttempt.totalSeconds)}`
    : timeUsedStr;
  const timeUpBadge = currentAttempt.timedOut
    ? `<span class="badge" style="background: rgba(239,68,68,0.35); color: white; margin-left: 0.4rem;">⏰ Auto-Submitted on Timeout</span>`
    : '';

  return `
    <div class="score-banner">
      <div>
        <div>
          <span class="badge" style="background: rgba(255,255,255,0.2); color: white;">Final Scorecard (+1.00 / -0.25)</span>
          ${timeUpBadge}
        </div>
        <h1 style="margin-top: 0.2rem;">Net Marks: ${formatMarks(s.netMarks)} / ${formatMarks(s.maxMarks)}</h1>
        <p style="opacity: 0.92; font-size: 0.92rem;">
          Positive: <strong>+${formatMarks(s.positiveMarks)}</strong> &nbsp;|&nbsp;
          Penalty: <strong>-${formatMarks(s.negativePenalty)}</strong> &nbsp;|&nbsp;
          Accuracy: <strong>${s.accuracy}%</strong> &nbsp;|&nbsp;
          Avg Pace: <strong>${avgSecPerQ}s/Q</strong>
        </p>
      </div>
      <div class="score-stats">
        <div class="stat-item">
          <div class="stat-value">${formatMarks(s.netMarks)}</div>
          <div class="stat-label">Net Marks</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${s.correct}</div>
          <div class="stat-label">Correct (+${formatMarks(s.positiveMarks)})</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${s.wrong}</div>
          <div class="stat-label">Wrong (-${formatMarks(s.negativePenalty)})</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${s.skipped}</div>
          <div class="stat-label">Skipped (0)</div>
        </div>
        <div class="stat-item">
          <div class="stat-value" style="font-size: 1.2rem;">${timeMeta}</div>
          <div class="stat-label">Time Taken</div>
        </div>
      </div>
    </div>
  `;
}

// ---------------- MODE 1: ALL-AT-ONCE LOGIC ----------------
function renderAllAtOncePaper() {
  const test = currentAttempt.activeTestObj;
  const listEl = document.getElementById('all-questions-list');
  const submitBar = document.getElementById('all-submit-bar');
  const isPaused = currentAttempt.timerPaused && !currentAttempt.submitted;

  listEl.innerHTML = test.questions.map((q, qIdx) => {
    const userChoice = currentAttempt.userAnswers[q.id];
    const isSubmitted = currentAttempt.submitted;

    let markBadgeHTML = `<span class="q-mark-pill">+1.00 / -0.25</span>`;
    if (isSubmitted) {
      if (userChoice === undefined) {
        markBadgeHTML = `<span class="q-mark-pill">0.00 Marks (Skipped)</span>`;
      } else if (userChoice === q.correctIndex) {
        markBadgeHTML = `<span class="q-mark-pill earned-pos">+1.00 Mark (Correct)</span>`;
      } else {
        markBadgeHTML = `<span class="q-mark-pill earned-neg">-0.25 Marks (Incorrect)</span>`;
      }
    }

    const starred = q.statKey ? isQuestionStarred(q.statKey) : false;
    const safeKey = q.statKey ? escapeHTML(q.statKey).replace(/'/g, "\\'") : '';
    const starBtnHTML = q.statKey
      ? `<button type="button" class="star-toggle-btn ${starred ? 'is-starred' : ''}" onclick="toggleQuestionStar('${safeKey}')" title="Star this question as important">${starred ? '★ Starred' : '☆ Star'}</button>`
      : '';

    const answeredCorrectly = isSubmitted && userChoice === q.correctIndex;
    const masteryPillHTML = isSubmitted && q.statKey
      ? formatMasteryBadgeHTML(q.statKey, answeredCorrectly)
      : '';

    const chapterOriginTag = q.sourceChapterTitle
      ? `<div class="chapter-origin-tag" style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 0.45rem; font-weight: 600;">📌 From: ${escapeHTML(q.sourceChapterTitle)}</div>`
      : '';

    const optionsHTML = q.options.map((optText, optIdx) => {
      let stateClass = '';
      if (!isSubmitted) {
        if (userChoice === optIdx) stateClass = 'selected';
      } else {
        if (optIdx === q.correctIndex) {
          stateClass = 'correct';
        } else if (userChoice === optIdx && userChoice !== q.correctIndex) {
          stateClass = 'incorrect';
        }
      }

      return `
        <button
          type="button"
          class="option-btn ${stateClass}"
          ${(isSubmitted || isPaused) ? 'disabled' : ''}
          onclick="selectAllAtOnceOption('${q.id}', ${optIdx})"
        >
          <span class="option-letter">${LETTERS[optIdx]}</span>
          <span>${escapeHTML(optText)}</span>
        </button>
      `;
    }).join('');

    const clearBtnHTML = (!isSubmitted && !isPaused && userChoice !== undefined)
      ? `<div class="fs-hide" style="margin-top: 0.65rem; text-align: right;">
           <button type="button" class="btn btn-secondary btn-sm" onclick="clearAllAtOnceOption('${q.id}')">Clear Selection (Avoid -0.25)</button>
         </div>`
      : '';

    const hasSummary = Boolean(q.summary && q.summary.trim());
    const summaryHTML = (isSubmitted && hasSummary) ? `
      <div class="topic-summary-box">
        <div class="summary-title">
          📘 Topic Summary & Related Notes
          ${userChoice === undefined ? '<span style="color: var(--text-muted); margin-left: auto;">(Unattempted • 0 Marks)</span>' : ''}
        </div>
        <div class="summary-content">${escapeHTML(q.summary)}</div>
      </div>
    ` : '';

    return `
      <div class="question-card" id="paper-q-${q.id}" style="${isPaused ? 'opacity: 0.55;' : ''}">
        <div class="q-card-header-row">
          <div class="q-number">Question ${qIdx + 1} of ${test.questions.length}</div>
          <div style="display: flex; gap: 0.45rem; align-items: center; flex-wrap: wrap;">
            ${starBtnHTML}
            ${masteryPillHTML}
            ${markBadgeHTML}
          </div>
        </div>
        ${chapterOriginTag}
        <div class="q-text">${escapeHTML(q.text)}</div>
        <div class="options-list">${optionsHTML}</div>
        ${clearBtnHTML}
        ${summaryHTML}
      </div>
    `;
  }).join('');

  const answeredCount = Object.keys(currentAttempt.userAnswers).length;
  document.getElementById('all-answered-status').textContent =
    `${answeredCount} of ${test.questions.length} questions answered`;
  submitBar.style.display = currentAttempt.submitted ? 'none' : 'flex';
}

function selectAllAtOnceOption(questionId, optionIdx) {
  if (currentAttempt.submitted || currentAttempt.timerPaused) return;
  if (currentAttempt.userAnswers[questionId] === optionIdx) {
    delete currentAttempt.userAnswers[questionId];
  } else {
    currentAttempt.userAnswers[questionId] = optionIdx;
  }
  renderAllAtOncePaper();
}

function clearAllAtOnceOption(questionId) {
  if (currentAttempt.submitted || currentAttempt.timerPaused) return;
  delete currentAttempt.userAnswers[questionId];
  renderAllAtOncePaper();
}

function submitAllAtOnceMode(isAutoSubmit) {
  if (currentAttempt.submitted) return;
  const test = currentAttempt.activeTestObj;
  const answeredCount = Object.keys(currentAttempt.userAnswers).length;
  if (!isAutoSubmit && answeredCount < test.questions.length) {
    const proceed = confirm(
      `You have answered ${answeredCount} out of ${test.questions.length} questions (${test.questions.length - answeredCount} unattempted = 0 marks). Submit test now?`
    );
    if (!proceed) return;
  }

  stopAttemptTimer();
  exitFocusFullScreen();
  currentAttempt.timerPaused = false;

  test.questions.forEach(q => {
    const choice = currentAttempt.userAnswers[q.id];
    if (choice !== undefined && q.statKey) {
      recordQuestionAttempt(q.statKey, choice === q.correctIndex);
    }
  });

  currentAttempt.submitted = true;
  updateTimerUI();

  const scoreContainer = document.getElementById('score-result-container');
  scoreContainer.innerHTML = buildScoreBannerHTML(test);
  scoreContainer.style.display = 'block';

  renderAllAtOncePaper();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (!isAutoSubmit) {
    showToast('📊 Mastery tracker updated!');
  }
}

// ---------------- MODE 2: ONE-BY-ONE LOGIC ----------------
function renderOneByOneStage() {
  const test = currentAttempt.activeTestObj;
  const total = test.questions.length;
  const idx = currentAttempt.currentIndex;
  const q = test.questions[idx];
  const userChoice = currentAttempt.userAnswers[q.id];
  const isLocked = userChoice !== undefined || currentAttempt.submitted;
  const isPaused = currentAttempt.timerPaused && !currentAttempt.submitted;

  updateLiveScorePill();

  const progressPercent = ((idx + 1) / total) * 100;
  document.getElementById('one-progress-bar').style.width = `${progressPercent}%`;
  document.getElementById('one-progress-label').textContent = `Question ${idx + 1} of ${total}`;

  const paletteEl = document.getElementById('one-palette');
  paletteEl.innerHTML = test.questions.map((item, i) => {
    const ans = currentAttempt.userAnswers[item.id];
    const starredItem = item.statKey && isQuestionStarred(item.statKey);
    let dotClass = '';
    if (i === idx) dotClass += ' current';
    if (ans !== undefined) {
      dotClass += ans === item.correctIndex ? ' answered-correct' : ' answered-wrong';
    }
    return `<button class="palette-dot ${dotClass}" onclick="jumpToOneByOneQuestion(${i})" title="${starredItem ? 'Starred Question ' + (i + 1) : 'Question ' + (i + 1)}">${i + 1}${starredItem ? '★' : ''}</button>`;
  }).join('');

  let markBadgeHTML = `<span class="q-mark-pill">+1.00 / -0.25</span>`;
  if (userChoice !== undefined) {
    if (userChoice === q.correctIndex) {
      markBadgeHTML = `<span class="q-mark-pill earned-pos">+1.00 Mark Earned</span>`;
    } else {
      markBadgeHTML = `<span class="q-mark-pill earned-neg">-0.25 Negative Mark</span>`;
    }
  } else if (currentAttempt.submitted) {
    markBadgeHTML = `<span class="q-mark-pill">0.00 Marks (Unattempted)</span>`;
  }

  const starred = q.statKey ? isQuestionStarred(q.statKey) : false;
  const safeKey = q.statKey ? escapeHTML(q.statKey).replace(/'/g, "\\'") : '';
  const starBtnHTML = q.statKey
    ? `<button type="button" class="star-toggle-btn ${starred ? 'is-starred' : ''}" onclick="toggleQuestionStar('${safeKey}')" title="Star this question as important (Shortcut: S)">${starred ? '★ Starred' : '☆ Star'}</button>`
    : '';

  const answeredCorrectly = userChoice !== undefined && userChoice === q.correctIndex;
  const masteryPillHTML = isLocked && q.statKey
    ? formatMasteryBadgeHTML(q.statKey, answeredCorrectly)
    : '';

  const chapterOriginTag = q.sourceChapterTitle
    ? `<div class="chapter-origin-tag" style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 0.45rem; font-weight: 600;">📌 From: ${escapeHTML(q.sourceChapterTitle)}</div>`
    : '';

  const optionsHTML = q.options.map((optText, optIdx) => {
    let stateClass = '';
    if (isLocked) {
      if (optIdx === q.correctIndex) {
        stateClass = 'correct';
      } else if (userChoice === optIdx && userChoice !== q.correctIndex) {
        stateClass = 'incorrect';
      }
    }

    return `
      <button
        type="button"
        class="option-btn ${stateClass}"
        ${(isLocked || isPaused) ? 'disabled' : ''}
        onclick="selectOneByOneOption('${q.id}', ${optIdx})"
      >
        <span class="option-letter">${LETTERS[optIdx]}</span>
        <span>${escapeHTML(optText)}</span>
      </button>
    `;
  }).join('');

  let feedbackBanner = '';
  if (userChoice !== undefined) {
    feedbackBanner = userChoice === q.correctIndex
      ? `<div style="margin-top: 1rem; font-weight: 700; color: var(--success);">✓ Correct! (+1.00 Mark awarded)</div>`
      : `<div style="margin-top: 1rem; font-weight: 700; color: var(--danger);">✕ Incorrect (-0.25 Mark penalty). The right answer is Option ${LETTERS[q.correctIndex]}.</div>`;
  } else if (currentAttempt.submitted) {
    feedbackBanner = `<div style="margin-top: 1rem; font-weight: 700; color: var(--text-muted);">⏰ Time expired before answering. Right answer: Option ${LETTERS[q.correctIndex]}.</div>`;
  }

  const hasSummary = Boolean(q.summary && q.summary.trim());
  const summaryHTML = (isLocked && hasSummary) ? `
    <div class="topic-summary-box">
      <div class="summary-title">📘 Topic Summary & Related Notes</div>
      <div class="summary-content">${escapeHTML(q.summary)}</div>
    </div>
  ` : '';

  const shortcutHintHTML = !isLocked
    ? `<div class="fs-hide" style="margin-top: 0.9rem; font-size: 0.78rem; color: var(--text-muted); text-align: right;">⌨️ Shortcuts: <strong>A / B / C / D</strong> (or <strong>1–4</strong>) to answer • <strong>S</strong> to Star • <strong>← / →</strong> to move</div>`
    : `<div class="fs-hide" style="margin-top: 0.65rem; font-size: 0.78rem; color: var(--text-muted); text-align: right;">⌨️ Press <strong>Enter</strong>, <strong>Space</strong>, or <strong>→</strong> for next • <strong>S</strong> to Star</div>`;

  document.getElementById('single-question-stage').innerHTML = `
    <div class="question-card" style="${isPaused ? 'opacity: 0.55;' : ''}">
      <div class="q-card-header-row">
        <div class="q-number">Question ${idx + 1} of ${total}</div>
        <div style="display: flex; gap: 0.45rem; align-items: center; flex-wrap: wrap;">
          ${starBtnHTML}
          ${masteryPillHTML}
          ${markBadgeHTML}
        </div>
      </div>
      ${chapterOriginTag}
      <div class="q-text">${escapeHTML(q.text)}</div>
      <div class="options-list">${optionsHTML}</div>
      ${feedbackBanner}
      ${summaryHTML}
      ${shortcutHintHTML}
    </div>
  `;

  document.getElementById('prev-q-btn').disabled = idx === 0;
  const nextBtn = document.getElementById('next-q-btn');
  const finishBtn = document.getElementById('finish-one-btn');

  if (idx === total - 1) {
    nextBtn.style.display = 'none';
    finishBtn.style.display = 'inline-flex';
  } else {
    nextBtn.style.display = 'inline-flex';
    finishBtn.style.display = 'none';
  }
}

function selectOneByOneOption(questionId, optionIdx) {
  if (currentAttempt.submitted || currentAttempt.timerPaused) return;
  if (currentAttempt.userAnswers[questionId] !== undefined) return;
  currentAttempt.userAnswers[questionId] = optionIdx;

  const q = currentAttempt.activeTestObj.questions.find(item => item.id === questionId);
  if (q && q.statKey) {
    recordQuestionAttempt(q.statKey, optionIdx === q.correctIndex);
  }

  renderOneByOneStage();
}

function navigateOneByOne(direction) {
  const test = currentAttempt.activeTestObj;
  const nextIdx = currentAttempt.currentIndex + direction;
  if (nextIdx >= 0 && nextIdx < test.questions.length) {
    currentAttempt.currentIndex = nextIdx;
    renderOneByOneStage();
  }
}

function jumpToOneByOneQuestion(index) {
  currentAttempt.currentIndex = index;
  renderOneByOneStage();
}

function finishOneByOneMode(isAutoSubmit) {
  stopAttemptTimer();
  exitFocusFullScreen();
  currentAttempt.submitted = true;
  currentAttempt.timerPaused = false;
  updateTimerUI();

  const test = currentAttempt.activeTestObj;
  const scoreContainer = document.getElementById('score-result-container');
  scoreContainer.innerHTML = buildScoreBannerHTML(test);
  scoreContainer.style.display = 'block';

  if (isAutoSubmit) {
    renderOneByOneStage();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.addEventListener('DOMContentLoaded', initApp);