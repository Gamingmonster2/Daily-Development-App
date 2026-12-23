/* ===========================================
   غرفة اليوم — app.js
   Local-first daily focus app.
   =========================================== */
(() => {
  'use strict';

  // ---------- Utilities ----------
  const $ = (id) => document.getElementById(id);
  const q = (sel, ctx = document) => ctx.querySelector(sel);
  const qa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const todayKey = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const pad2 = (n) => String(n).padStart(2, '0');
  const uid = () => Math.random().toString(36).slice(2, 9);

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function fmtTime(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${pad2(m)}:${pad2(r)}`;
  }
  function arabicDate(d = new Date()) {
    return new Intl.DateTimeFormat('ar-LY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  }
  function greetingForHour(h) {
    if (h < 12) return 'صباح الخير';
    if (h < 17) return 'طاب يومك';
    if (h < 21) return 'مساء الخير';
    return 'مساء هادئ';
  }

  // ---------- Storage ----------
  const STORE_KEY = 'ghurfat_yawm_v1';
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return {};
      return JSON.parse(raw);
    } catch (e) { return {}; }
  }
  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      const el = $('footerSaveState');
      if (el) { el.textContent = 'محفوظ محليًا'; }
    } catch (e) {
      const el = $('footerSaveState');
      if (el) { el.textContent = 'تعذّر الحفظ'; }
    }
  }
  let store = loadStore();
  // ---------- Defaults ----------
  const DEFAULT_QURAN_PAGE = 578;
  const QURAN_BASE = 'https://qaloon.qurancomplex.ly/?mushaf=qaloon&page=';
  const DEFAULT_ROUTINE = [
    { id: 'quran',    name: 'القرآن الكريم',   tag: 'عبادة',    minutes: 10, breakMinutes: 2, view: 'quran',    desc: 'اقرأ صفحة أو صفحتين بتركيز وهدوء. الهدف الثبات اليومي لا الكثرة.', target: 'صفحة واحدة على الأقل (حفظ آخر صفحة).', sourceLabel: 'مصحف قالون', sourceUrl: () => QURAN_BASE + getQuranPage() },
    { id: 'hadith',   name: 'حديث صحيح',        tag: 'سنة',      minutes: 10, breakMinutes: 2, view: 'hadith',   desc: 'اقرأ حديثًا واحدًا من صحيح البخاري، افهم معناه، وكرّره مرة أو مرتين.', target: 'حديث واحد بفهم وتدبّر.', sourceLabel: 'صحيح البخاري (داخل التطبيق)', sourceUrl: () => null },
    { id: 'reading',  name: 'قراءة كتاب',       tag: 'قراءة',    minutes: 10, breakMinutes: 2, view: 'books',    desc: 'اقرأ بضع صفحات من كتابك الحالي. دوّن فكرة واحدة فقط.', target: 'صفحة إلى 5 صفحات حسب الكتاب.', sourceLabel: 'المكتبة', sourceUrl: () => null },
    { id: 'wikipedia',name: 'ويكيبيديا',        tag: 'معرفة',    minutes: 10, breakMinutes: 2, view: 'wikipedia', desc: '5 دقائق مقال عربي للفائدة، ثم 5 دقائق مقال إنجليزي بسيط لتحسين اللغة.', target: 'معلومة واحدة + 3 كلمات إنجليزية.', sourceLabel: 'ويكيبيديا', sourceUrl: () => 'https://ar.wikipedia.org/wiki/%D8%AE%D8%A7%D8%B5:%D8%B9%D8%B4%D9%88%D8%A7%D8%A6%D9%8A' },
    { id: 'english',  name: 'اللغة (إنجليزي)',  tag: 'لغة',      minutes: 10, breakMinutes: 2, view: 'languages', desc: 'تدرّب على الإنجليزية من موقعك. ركّز على درس واحد صغير وأكمله.', target: 'درس/تمرين واحد كامل.', sourceLabel: 'x.com.ly', sourceUrl: () => 'https://x.com.ly/' },
    { id: 'programming', name: 'برمجة',         tag: 'مهارة',    minutes: 10, breakMinutes: 2, view: 'programming', desc: 'تعلّم شيئًا صغيرًا أو طبّق فكرة. الأفضل: 10 دقائق بتركيز كامل.', target: 'مفهوم واحد أو تمرين واحد.', sourceLabel: 'DevDocs', sourceUrl: () => 'https://devdocs.io/' },
  ];

  const QUOTES = [
    { t: '«إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى»', s: 'صحيح البخاري' },
    { t: '«ليس الشديد بالصرعة، إنما الشديد الذي يملك نفسه عند الغضب»', s: 'صحيح البخاري ومسلم' },
    { t: '«احرص على ما ينفعك، واستعن بالله ولا تعجز»', s: 'صحيح مسلم' },
    { t: 'قليل دائم خير من كثير منقطع.', s: 'قاعدة نافعة' },
    { t: 'الصفحة الواحدة كل يوم تصنع كتابًا مع الوقت.', s: 'تذكير' },
  ];
  const BOOKS = [
    { id: 'art-of-war', title: 'فن الحرب', author: 'صن تزو', category: 'strategy', categoryLabel: 'استراتيجية', pages: 120, why: 'كتاب قصير ومكثف عن التخطيط واتخاذ القرار. مناسب للقراءة صفحة يوميًا.', file: '', link: 'https://ar.wikipedia.org/wiki/%D9%81%D9%86_%D8%A7%D9%84%D8%AD%D8%B1%D8%A8' },
    { id: 'prince', title: 'الأمير', author: 'نيكولو مكيافيللي', category: 'strategy', categoryLabel: 'استراتيجية وفكر', pages: 160, why: 'نص كلاسيكي عن السلطة والقيادة. يقرأ ببطء وبعقل ناقد.', file: '', link: 'https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D9%85%D9%8A%D8%B1_(%D9%83%D8%AA%D8%A7%D8%A8)' },
    { id: '7habits', title: 'العادات السبع', author: 'ستيفن كوفي', category: 'mind', categoryLabel: 'تنمية وعقل', pages: 380, why: 'كتاب عملي عن العادات الشخصية والفعالية. مفيد للتطبيق اليومي.', file: '', link: '' },
    { id: 'power-of-habit', title: 'قوة العادة', author: 'تشارلز دويج', category: 'mind', categoryLabel: 'تنمية وعقل', pages: 320, why: 'يفسّر كيف تتكوّن العادة وكيف يمكن تغييرها بخطوات صغيرة.', file: '', link: '' },
    { id: 'atomic-habits', title: 'عادات ذرية', author: 'جيمس كلير', category: 'mind', categoryLabel: 'تنمية وعقل', pages: 320, why: 'مباشر وعملي: تحسين 1% يوميًا وبناء أنظمة بدل الاعتماد على الحماس.', file: '', link: '' },
    { id: 'deep-work', title: 'العمل العميق', author: 'كال نيوبورت', category: 'mind', categoryLabel: 'تنمية وعقل', pages: 300, why: 'مناسب جدًا لهدفك: التركيز بلا تشتت وإنجاز عمل ذي قيمة.', file: '', link: '' },
    { id: 'thinking-fast-slow', title: 'التفكير السريع والبطيء', author: 'دانيال كانيمان', category: 'mind', categoryLabel: 'تنمية وعقل', pages: 500, why: 'كتاب عميق عن انحيازات العقل واتخاذ القرار. خذه ببطء.', file: '', link: '' },
    { id: 'muqaddimah', title: 'مقدمة ابن خلدون', author: 'ابن خلدون', category: 'history', categoryLabel: 'تاريخ وفكر', pages: 900, why: 'نص تأسيسي لفهم العمران والاجتماع والتاريخ. اقرأه على دفعات.', file: '', link: 'https://ar.wikipedia.org/wiki/%D9%85%D9%82%D8%AF%D9%85%D8%A9_%D8%A7%D8%A8%D9%86_%D8%AE%D9%84%D8%AF%D9%88%D9%86' },
    { id: 'rihla', title: 'رحلة ابن بطوطة', author: 'ابن بطوطة', category: 'history', categoryLabel: 'جغرافيا ورحلات', pages: 700, why: 'وصف حيّ لبلدان وشعوب وعادات. يوسّع الخيال الجغرافي.', file: '', link: 'https://ar.wikipedia.org/wiki/%D8%B1%D8%AD%D9%84%D8%A9_%D8%A7%D8%A8%D9%86_%D8%A8%D8%B7%D9%88%D8%B7%D8%A9' },
    { id: 'fadlan', title: 'رسالة ابن فضلان', author: 'أحمد بن فضلان', category: 'history', categoryLabel: 'تاريخ ورحلات', pages: 120, why: 'نص قصير ومثير عن رحلة حقيقية ومشاهَدات تاريخية نادرة.', file: '', link: 'https://ar.wikipedia.org/wiki/%D8%A3%D8%AD%D9%85%D8%AF_%D8%A8%D9%86_%D9%81%D8%B6%D9%84%D8%A7%D9%86' },
    { id: 'kalila', title: 'كليلة ودمنة', author: 'ابن المقفع', category: 'literature', categoryLabel: 'أدب وفكر', pages: 260, why: 'حِكَم وقصص قصيرة بلغة عربية جميلة. مناسب لجلسات قصيرة.', file: '', link: 'https://ar.wikipedia.org/wiki/%D9%83%D9%84%D9%8A%D9%84%D8%A9_%D9%88%D8%AF%D9%85%D9%86%D8%A9' },
    { id: 'ayyiam', title: 'الأيام', author: 'طه حسين', category: 'literature', categoryLabel: 'أدب', pages: 220, why: 'سيرة أدبية مؤثرة ولغة عربية واضحة وقريبة.', file: '', link: 'https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A3%D9%8A%D8%A7%D9%85_(%D9%83%D8%AA%D8%A7%D8%A8)' },
    { id: 'short-history', title: 'تاريخ موجز للزمان', author: 'ستيفن هوكينغ', category: 'history', categoryLabel: 'علم ومعرفة', pages: 240, why: 'مدخل مبسّط لأسئلة الكون والزمن. يفتح أفقًا مختلفًا.', file: '', link: '' },
    { id: 'sapiens', title: 'العاقل: تاريخ موجز للجنس البشري', author: 'يوفال نوح هراري', category: 'history', categoryLabel: 'تاريخ وفكر', pages: 450, why: 'نظرة واسعة على تاريخ الإنسان والأفكار التي شكلت العالم.', file: '', link: '' },
    { id: 'khwarizmi', title: 'البرمجة: تعلم بطريقة عملية', author: 'مورد حر (DevDocs/MDN)', category: 'programming', categoryLabel: 'برمجة', pages: 100, why: 'استخدم هذا “الكتاب” كمسار عملي: صفحة/موضوع يوميًا من توثيق موثوق.', file: '', link: 'https://devdocs.io/' },
    { id: 'clean-coder', title: 'المبرمج المحترف (The Clean Coder)', author: 'روبرت مارتن', category: 'programming', categoryLabel: 'برمجة', pages: 240, why: 'عن عقلية الاحتراف والانضباط في العمل البرمجي.', file: '', link: '' },
  ];

  const BREAK_ITEMS = [
    { id: 'popeye-president', title: 'Popeye for President (1956)', desc: 'كرتون كلاسيكي قصير — مناسب لاستراحة خفيفة.', embed: 'https://archive.org/embed/Popeye_forPresident', link: 'https://archive.org/details/Popeye_forPresident' },
    { id: 'popeye-cookin', title: "Popeye the Sailor: Cookin' with Gags (1955)", desc: 'حلقة قديمة مرحة من باباي.', embed: 'https://archive.org/embed/ClassicT1948_6', link: 'https://archive.org/details/ClassicT1948_6' },
    { id: 'superman', title: 'Superman: Japoteurs (1942)', desc: 'رسوم متحركة كلاسيكية من الأربعينات.', embed: 'https://archive.org/embed/ClassicT1948_2', link: 'https://archive.org/details/ClassicT1948_2' },
    { id: 'news-old', title: 'About Bananas (1935)', desc: 'فيلم أرشيفي قديم/تعليمي — أجواء زمن مختلف.', embed: 'https://archive.org/embed/AboutBan1935', link: 'https://archive.org/details/AboutBan1935' },
    { id: 'prelinger', title: 'Prelinger Archives (مجموعة مختارة)', desc: 'أرشيف أفلام قديمة وإعلانات ومقاطع تاريخية.', embed: 'https://archive.org/embed/prelinger', link: 'https://archive.org/details/prelinger' },
  ];

  const LANG_SOURCES = {
    en: { label: 'مصدر الإنجليزية: موقعك x.com.ly. تعلّم بتركيز 10 دقائق ثم أوقف.', home: 'https://x.com.ly/', name: 'x.com.ly' },
    ja: { label: 'مصدر اليابانية: NHK World Easy Japanese (دروس مجانية للمبتدئين).', home: 'https://www.nhk.or.jp/lesson/en/', name: 'NHK Easy Japanese' },
  };

  const PROG_SOURCES = {
    devdocs: { name: 'DevDocs', url: 'https://devdocs.io/' },
    mdn: { name: 'MDN', url: 'https://developer.mozilla.org/ar/' },
    freecodecamp: { name: 'freeCodeCamp', url: 'https://www.freecodecamp.org/' },
    exercism: { name: 'Exercism', url: 'https://exercism.org/' },
    javascript: { name: 'JavaScript.info', url: 'https://javascript.info/' },
  };
  // ---------- State ----------
  const state = {
    activeView: 'focus',
    routineIndex: 0,
    phase: 'work', // 'work' | 'break'
    remainingSeconds: DEFAULT_ROUTINE[0].minutes * 60,
    totalSeconds: DEFAULT_ROUTINE[0].minutes * 60,
    running: false,
    timerId: null,
    endAt: null,
    today: todayKey(),
    selectedBookId: (store.selectedBookId || BOOKS[0].id),
    bookFilter: 'all',
    currentWiki: null,
    currentLang: 'en',
    audioCtx: null,
  };

  function ensureDay() {
    const tk = todayKey();
    if (!store.days) store.days = {};
    if (!store.days[tk]) {
      store.days[tk] = { completedTaskIds: [], notes: {}, hadithNote: '', wikiNote: '', hadithId: null, bookPagesRead: 0 };
    }
    // reset routine completion if day changed
    if (store.lastDay !== tk) {
      // keep settings, reset daily transient state
      store.lastDay = tk;
      saveStore();
    }
    state.today = tk;
    return store.days[tk];
  }
  function dayData() { return ensureDay(); }

  function getQuranPage() {
    const p = Number(store.quranPage);
    return Number.isFinite(p) && p >= 1 && p <= 610 ? Math.floor(p) : DEFAULT_QURAN_PAGE;
  }
  function setQuranPage(p) {
    store.quranPage = clamp(Math.floor(Number(p) || DEFAULT_QURAN_PAGE), 1, 610);
    saveStore();
  }

  function getBookState(bookId) {
    if (!store.books) store.books = {};
    if (!store.books[bookId]) store.books[bookId] = { page: 0, lastRead: null };
    return store.books[bookId];
  }
  function getSelectedBook() {
    return BOOKS.find(b => b.id === state.selectedBookId) || BOOKS[0];
  }
  // ---------- Clock ----------
  function updateClock() {
    const now = new Date();
    const h = pad2(now.getHours());
    const m = pad2(now.getMinutes());
    const s = pad2(now.getSeconds());
    const el = $('realClock');
    if (el) el.textContent = `${h}:${m}:${s}`;
    const dEl = $('clockDate');
    if (dEl) dEl.textContent = arabicDate(now);
    const g = $('greetingText');
    if (g) g.textContent = greetingForHour(now.getHours());
  }

  // ---------- View / Nav ----------
  const VIEW_TITLES = {
    focus: 'غرفة التركيز',
    quran: 'القرآن الكريم',
    hadith: 'حديث اليوم',
    books: 'المكتبة',
    wikipedia: 'ويكيبيديا',
    languages: 'اللغات',
    programming: 'البرمجة',
    break: 'استراحة',
  };

  function showView(name) {
    state.activeView = name;
    qa('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
    qa('.nav-item').forEach(btn => btn.classList.toggle('active', btn.dataset.view === name));
    const title = $('viewTitle');
    if (title) title.textContent = VIEW_TITLES[name] || 'غرفة اليوم';
    // Lazy-load iframes when view opens
    if (name === 'quran') loadQuranFrame();
    if (name === 'hadith') loadHadithFrame();
    if (name === 'languages') loadLangFrame();
    if (name === 'programming') loadProgFrame();
    if (name === 'break') loadBreakFrame();
    if (name === 'wikipedia' && !state.currentWiki) { /* wait for user */ }
    closeMobileNav();
    saveStore();
  }

  function setupNav() {
    qa('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.view;
        if (v) showView(v);
      });
    });
    const mobBtn = $('mobileMenuBtn');
    const overlay = $('mobileNavOverlay');
    if (mobBtn) mobBtn.addEventListener('click', openMobileNav);
    if (overlay) overlay.addEventListener('click', closeMobileNav);
  }
  function openMobileNav() {
    const sb = q('.sidebar');
    const ov = $('mobileNavOverlay');
    if (sb) sb.classList.add('open');
    if (ov) ov.classList.add('show');
  }
  function closeMobileNav() {
    const sb = q('.sidebar');
    const ov = $('mobileNavOverlay');
    if (sb) sb.classList.remove('open');
    if (ov) ov.classList.remove('show');
  }
  // ---------- Timer / Routine ----------
  function currentTask() { return DEFAULT_ROUTINE[state.routineIndex]; }

  function getPhaseDurationSeconds() {
    const t = currentTask();
    return (state.phase === 'break' ? (t.breakMinutes || 2) : (t.minutes || 10)) * 60;
  }

  function setPhase(phase, opts = {}) {
    state.phase = phase;
    state.totalSeconds = getPhaseDurationSeconds();
    state.remainingSeconds = opts.remaining != null ? opts.remaining : state.totalSeconds;
    state.endAt = null;
    if (!opts.keepRunning) state.running = false;
    updateTimerUI();
    saveTimerState();
  }

  function selectRoutine(index, opts = {}) {
    state.routineIndex = clamp(index, 0, DEFAULT_ROUTINE.length - 1);
    state.phase = 'work';
    state.totalSeconds = getPhaseDurationSeconds();
    state.remainingSeconds = state.totalSeconds;
    state.running = false;
    state.endAt = null;
    stopTick();
    renderPlan();
    renderTaskCard();
    updateTimerUI();
    saveTimerState();
    if (opts.switchView) showView('focus');
  }

  function saveTimerState() {
    store.timer = {
      routineIndex: state.routineIndex,
      phase: state.phase,
      remainingSeconds: state.remainingSeconds,
      totalSeconds: state.totalSeconds,
      running: state.running,
      endAt: state.endAt,
      savedAt: Date.now()
    };
    saveStore();
  }

  function restoreTimerState() {
    const t = store.timer;
    if (!t) { updateTimerUI(); return; }
    if (typeof t.routineIndex === 'number') state.routineIndex = clamp(t.routineIndex, 0, DEFAULT_ROUTINE.length - 1);
    if (t.phase === 'break' || t.phase === 'work') state.phase = t.phase;
    state.totalSeconds = Number(t.totalSeconds) || getPhaseDurationSeconds();
    state.remainingSeconds = Number(t.remainingSeconds) || state.totalSeconds;
    state.running = false;
    state.endAt = null;
    // Don't auto-resume running timer across reload (can be surprising). Just restore remaining.
    if (t.running && t.endAt) {
      const rem = Math.max(0, Math.round((t.endAt - Date.now()) / 1000));
      if (rem > 0) {
        state.remainingSeconds = rem;
        // paused on reload; user presses start to continue
      } else {
        state.remainingSeconds = 0;
      }
    }
    renderPlan();
    renderTaskCard();
    updateTimerUI();
  }
  // ---------- Audio (soft chime) ----------
  function ensureAudio() {
    if (state.audioCtx) return state.audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    state.audioCtx = new Ctx();
    return state.audioCtx;
  }

  function unlockAudio() {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
    // play silent buffer to unlock on iOS/Safari
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch (e) {}
  }

  function playChime(kind = 'end') {
    const enabled = $('soundEnabled');
    if (enabled && !enabled.checked) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.connect(ctx.destination);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.55, now + 0.05);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    // Gentle chord-like chime (soft, bell-ish) - not harsh beep
    const freqs = kind === 'break'
      ? [523.25, 659.25, 783.99, 1046.5]   // C5 E5 G5 C6 (uplifting, rest start)
      : [392.00, 523.25, 659.25, 783.99];  // G4 C5 E5 G5 (calm, session end)

    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      // slight detune for warmth
      osc.detune.setValueAtTime(i === 1 ? 4 : (i === 2 ? -3 : 0), now);
      gain.gain.setValueAtTime(0.0001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.18 / (i * 0.25 + 1), now + i * 0.08 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2 + i * 0.1);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + i * 0.08);
      osc.stop(now + 2.6 + i * 0.1);
    });

    // soft second phrase
    const later = now + 0.9;
    const freqs2 = kind === 'break' ? [659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    freqs2.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, later + i * 0.09);
      gain.gain.setValueAtTime(0.0001, later + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.10 / (i * 0.3 + 1), later + i * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, later + 1.8 + i * 0.1);
      osc.connect(gain);
      gain.connect(master);
      osc.start(later + i * 0.09);
      osc.stop(later + 2.0 + i * 0.1);
    });
  }

  function testSound() {
    unlockAudio();
    playChime('end');
    showToast('تم تشغيل صوت التنبيه.');
  }
  // ---------- Timer UI ----------
  const RING_C = 2 * Math.PI * 118; // 741.46

  function updateTimerUI() {
    const t = currentTask();
    const display = $('timerDisplay');
    const mode = $('timerMode');
    const sub = $('timerSub');
    const phasePill = $('phasePill');
    const phaseLabel = $('phaseLabel');
    const ring = $('ringProgress');
    const ringWrap = q('.timer-ring-wrap');
    const metaTask = $('metaTask');
    const metaNext = $('metaNext');
    const taskName = $('currentTaskName');

    if (display) display.textContent = fmtTime(state.remainingSeconds);
    if (mode) mode.textContent = state.phase === 'break' ? 'راحة' : 'عمل';
    if (taskName) taskName.textContent = t.name;

    const total = state.totalSeconds || 1;
    const progress = clamp((total - state.remainingSeconds) / total, 0, 1);
    const offset = RING_C * (1 - progress);
    if (ring) {
      ring.style.strokeDasharray = `${RING_C}`;
      ring.style.strokeDashoffset = `${offset}`;
    }
    if (ringWrap) ringWrap.classList.toggle('is-break', state.phase === 'break');

    if (phasePill) {
      phasePill.classList.toggle('break', state.phase === 'break');
      phasePill.classList.toggle('running', state.running);
    }
    if (phaseLabel) {
      if (state.running) phaseLabel.textContent = state.phase === 'break' ? 'راحة جارية' : 'جلسة جارية';
      else if (state.remainingSeconds === 0) phaseLabel.textContent = 'انتهى الوقت';
      else if (state.remainingSeconds < state.totalSeconds) phaseLabel.textContent = 'متوقف مؤقتًا';
      else phaseLabel.textContent = 'جاهز للبدء';
    }

    if (sub) {
      if (state.phase === 'break') sub.textContent = state.running ? 'استرخِ قليلاً…' : 'اضغط «ابدأ» لبدء الراحة';
      else sub.textContent = state.running ? 'ركّز على مهمة واحدة فقط' : 'اضغط «ابدأ» لبدء الجلسة';
    }

    if (metaTask) metaTask.textContent = `${state.routineIndex + 1} / ${DEFAULT_ROUTINE.length}`;
    if (metaNext) {
      if (state.phase === 'break') {
        const next = DEFAULT_ROUTINE[state.routineIndex + 1];
        metaNext.textContent = next ? next.name : 'نهاية الروتين';
      } else {
        metaNext.textContent = 'راحة دقيقتين';
      }
    }

    // start button
    const btnLabel = $('btnStartLabel');
    const btnIcon = $('btnStartIcon');
    if (btnLabel) btnLabel.textContent = state.running ? 'إيقاف مؤقت' : (state.remainingSeconds < state.totalSeconds && state.remainingSeconds > 0 ? 'استئناف' : 'ابدأ الجلسة');
    if (btnIcon) {
      btnIcon.innerHTML = state.running
        ? '<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>'
        : '<path d="M8 5l11 7-11 7z"/>';
    }
  }
  function startTimer() {
    unlockAudio();
    if (state.running) return;
    if (state.remainingSeconds <= 0) state.remainingSeconds = state.totalSeconds;
    state.running = true;
    state.endAt = Date.now() + state.remainingSeconds * 1000;
    stopTick();
    state.timerId = setInterval(tick, 250);
    updateTimerUI();
    saveTimerState();
  }
  function pauseTimer() {
    if (!state.running) return;
    // compute remaining from endAt for accuracy
    if (state.endAt) state.remainingSeconds = Math.max(0, Math.round((state.endAt - Date.now()) / 1000));
    state.running = false;
    state.endAt = null;
    stopTick();
    updateTimerUI();
    saveTimerState();
  }
  function toggleStartPause() {
    if (state.running) pauseTimer(); else startTimer();
  }
  function resetTimer() {
    pauseTimer();
    state.remainingSeconds = state.totalSeconds;
    updateTimerUI();
    saveTimerState();
  }
  function stopTick() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  }
  function tick() {
    if (!state.running || !state.endAt) return;
    const rem = Math.max(0, Math.round((state.endAt - Date.now()) / 1000));
    if (rem !== state.remainingSeconds) {
      state.remainingSeconds = rem;
      updateTimerUI();
    }
    if (rem <= 0) {
      state.remainingSeconds = 0;
      pauseTimer();
      onPhaseEnded();
    }
  }
  // ---------- Phase end / modal ----------
  let modalAction = null;

  function showModal({ eyebrow, title, body, primary, secondary, iconBreak = false, onPrimary = null, onSecondary = null }) {
    $('endModalEyebrow').textContent = eyebrow || '';
    $('endModalTitle').textContent = title || '';
    $('endModalBody').textContent = body || '';
    $('btnModalPrimary').textContent = primary || 'حسنًا';
    $('btnModalSecondary').textContent = secondary || 'إغلاق';
    const icon = $('endModalIcon');
    icon.classList.toggle('is-break', !!iconBreak);
    icon.innerHTML = iconBreak
      ? '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 8h9a3 3 0 010 6H6V8zM15 9h1a2 2 0 010 4h-1M8 17h6"/></svg>'
      : '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 8v5l3 2"/><circle cx="12" cy="12" r="9"/></svg>';
    modalAction = { onPrimary, onSecondary };
    $('endModal').classList.add('show');
    $('endModal').setAttribute('aria-hidden', 'false');
  }
  function hideModal() {
    $('endModal').classList.remove('show');
    $('endModal').setAttribute('aria-hidden', 'true');
  }

  function onPhaseEnded() {
    const t = currentTask();
    if (state.phase === 'work') {
      markTaskDone(t.id, { silent: true });
      playChime('end');
      renderPlan();
      renderTodayStats();
      showModal({
        eyebrow: 'انتهت الجلسة',
        title: `انتهت جلسة «${t.name}»`,
        body: 'أحسنت. خذ دقيقتين راحة الآن، ثم انتقل للمهمة التالية بنشاط.',
        primary: 'ابدأ الراحة (دقيقتان)',
        secondary: 'إغلاق',
        iconBreak: false,
        onPrimary: () => { hideModal(); setPhase('break'); startTimer(); showView('break'); },
        onSecondary: () => { hideModal(); setPhase('break'); updateTimerUI(); }
      });
    } else {
      // break ended
      playChime('break');
      const nextIndex = state.routineIndex + 1;
      const next = DEFAULT_ROUTINE[nextIndex];
      renderPlan();
      renderTodayStats();
      if (next) {
        showModal({
          eyebrow: 'انتهت الراحة',
          title: 'انتهت دقيقتا الراحة',
          body: `حان وقت المهمة التالية: «${next.name}».`,
          primary: `ابدأ: ${next.name}`,
          secondary: 'إغلاق',
          iconBreak: true,
          onPrimary: () => { hideModal(); selectRoutine(nextIndex); startTimer(); showView('focus'); },
          onSecondary: () => { hideModal(); selectRoutine(nextIndex); showView('focus'); }
        });
      } else {
        showModal({
          eyebrow: 'اكتمل الروتين',
          title: 'أحسنت، أنهيت روتين اليوم',
          body: 'أنجزت جلسات اليوم. يمكنك أخذ راحة أطول أو إعادة الروتين إذا أردت.',
          primary: 'العودة للبداية',
          secondary: 'إغلاق',
          iconBreak: true,
          onPrimary: () => { hideModal(); selectRoutine(0); showView('focus'); },
          onSecondary: () => { hideModal(); selectRoutine(0); }
        });
      }
    }
  }
  // ---------- Plan rendering / task card ----------
  function renderPlan() {
    const list = $('planList');
    if (!list) return;
    const day = dayData();
    list.innerHTML = DEFAULT_ROUTINE.map((t, i) => {
      const done = day.completedTaskIds.includes(t.id);
      const active = i === state.routineIndex;
      return `
        <li class="plan-item ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}" data-index="${i}">
          <div class="plan-status">${done ? '✓' : (i + 1)}</div>
          <div class="plan-body">
            <span class="plan-name">${escapeHtml(t.name)}</span>
            <span class="plan-meta">${escapeHtml(t.tag)} · ${t.minutes} د عمل + ${t.breakMinutes} د راحة</span>
          </div>
          <div class="plan-dur">${done ? 'تم' : (active ? (state.phase === 'break' ? 'راحة' : 'الآن') : '')}</div>
        </li>`;
    }).join('');

    qa('.plan-item', list).forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.index);
        if (Number.isFinite(idx)) {
          pauseTimer();
          selectRoutine(idx, { switchView: false });
          showToast(`تم اختيار: ${DEFAULT_ROUTINE[idx].name}`);
        }
      });
    });
  }

  function renderTaskCard() {
    const t = currentTask();
    $('taskCardTitle').textContent = taskTitleFor(t);
    $('taskTag').textContent = t.tag;
    $('taskDesc').textContent = t.desc;
    $('taskTarget').textContent = t.target;
    $('taskSourceNote').textContent = t.sourceLabel ? `المصدر: ${t.sourceLabel}` : '—';
    // note
    const day = dayData();
    const noteEl = $('sessionNote');
    if (noteEl) noteEl.value = (day.notes && day.notes[t.id]) || '';

    // open source button behavior
    const btn = $('btnOpenTaskSource');
    btn.onclick = () => openTaskSource(t);
  }

  function taskTitleFor(t) {
    const map = {
      quran: 'اقرأ صفحة من القرآن',
      hadith: 'اقرأ حديثًا من صحيح البخاري',
      reading: 'اقرأ من كتابك الحالي',
      wikipedia: 'اقرأ مقالة من ويكيبيديا',
      english: 'تعلّم الإنجليزية',
      programming: 'جلسة برمجة قصيرة',
    };
    return map[t.id] || t.name;
  }

  function openTaskSource(t) {
    // Switch to the relevant view (in-app). Also open external when needed.
    if (t.view) showView(t.view);
    if (t.id === 'quran') { loadQuranFrame(); }
    if (t.id === 'english') { loadLangFrame(); }
  }
  function markTaskDone(taskId, opts = {}) {
    const day = dayData();
    if (!day.completedTaskIds.includes(taskId)) {
      day.completedTaskIds.push(taskId);
      saveStore();
    }
    renderPlan();
    renderTodayStats();
    if (!opts.silent) showToast('تم تسجيل إنجاز المهمة.');
  }

  function unmarkTaskDone(taskId) {
    const day = dayData();
    day.completedTaskIds = day.completedTaskIds.filter(id => id !== taskId);
    saveStore();
    renderPlan();
    renderTodayStats();
  }

  function resetToday() {
    const tk = todayKey();
    if (!store.days) store.days = {};
    store.days[tk] = { completedTaskIds: [], notes: {}, hadithNote: '', wikiNote: '', hadithId: null, bookPagesRead: 0 };
    saveStore();
    renderPlan();
    renderTodayStats();
    renderTaskCard();
    $('hadithNote').value = '';
    $('wikiNote').value = '';
    showToast('تمت إعادة تعيين يوم اليوم.');
  }

  function renderTodayStats() {
    const day = dayData();
    const done = day.completedTaskIds.length;
    const total = DEFAULT_ROUTINE.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    $('todaySessionsCount').textContent = String(done);
    $('todayPercentMini').textContent = pct + '%';
    $('todayBarMini').style.width = pct + '%';
    $('streakCount').textContent = String(calcStreak());
  }

  function calcStreak() {
    const days = store.days || {};
    // count consecutive days ending today that have >=1 completed task
    let streak = 0;
    let d = new Date();
    for (let i = 0; i < 366; i++) {
      const k = `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
      const entry = days[k];
      const count = entry && Array.isArray(entry.completedTaskIds) ? entry.completedTaskIds.length : 0;
      if (count > 0) { streak++; d.setDate(d.getDate() - 1); }
      else {
        // allow today to be empty without breaking streak from yesterday
        if (i === 0) { d.setDate(d.getDate() - 1); continue; }
        break;
      }
    }
    return streak;
  }
  // ---------- Quran ----------
  function quranUrl() { return QURAN_BASE + getQuranPage(); }
  function loadQuranFrame() {
    const url = quranUrl();
    $('quranUrlLabel').textContent = url;
    $('quranExternalLink').href = url;
    const frame = $('quranFrame');
    if (frame && frame.dataset.loaded !== url) {
      frame.src = url;
      frame.dataset.loaded = url;
    }
    const inp = $('quranPageInput');
    if (inp) inp.value = String(getQuranPage());
  }
  function setupQuran() {
    $('btnQuranGo').addEventListener('click', () => {
      const v = clamp(Number($('quranPageInput').value) || getQuranPage(), 1, 610);
      setQuranPage(v);
      loadQuranFrame();
      showToast('تم فتح الصفحة ' + v);
    });
    $('btnQuranPrev').addEventListener('click', () => {
      setQuranPage(getQuranPage() - 1);
      loadQuranFrame();
    });
    $('btnQuranNext').addEventListener('click', () => {
      setQuranPage(getQuranPage() + 1);
      loadQuranFrame();
    });
    $('btnQuranSavePage').addEventListener('click', () => {
      const v = clamp(Number($('quranPageInput').value) || getQuranPage(), 1, 610);
      setQuranPage(v);
      loadQuranFrame();
      markTaskDone('quran');
      showToast('تم حفظ آخر صفحة: ' + v);
    });
    $('quranPageInput').addEventListener('change', () => {
      const v = clamp(Number($('quranPageInput').value) || getQuranPage(), 1, 610);
      $('quranPageInput').value = String(v);
    });
  }
  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(msg) {
    let el = $('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  // ---------- Hadith ----------
  let hadiths = [];
  let currentHadith = null;

  function loadHadiths() {
    const raw = window.BUKHARI_365;
    if (Array.isArray(raw) && raw.length) {
      hadiths = raw.map((h, i) => ({ n: h.n || (i + 1), t: String(h.t || '').trim() })).filter(h => h.t.length > 20);
    }
    if (!hadiths.length) {
      hadiths = [{ n: 1, t: 'إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله، ومن كانت هجرته لدنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه.' }];
    }
  }

  function dayOfYear(d = new Date()) {
    const start = new Date(d.getFullYear(), 0, 0);
    const diff = d - start;
    return Math.floor(diff / 86400000);
  }

  function pickHadithForToday() {
    const day = dayData();
    const lock = $('hadithDailyLock') ? $('hadithDailyLock').checked : true;
    if (lock && day.hadithId) {
      const found = hadiths.find(h => String(h.n) === String(day.hadithId));
      if (found) return found;
    }
    const idx = dayOfYear() % hadiths.length;
    const h = hadiths[idx];
    if (lock) { day.hadithId = h.n; saveStore(); }
    return h;
  }

  function pickRandomHadith() {
    const day = dayData();
    const h = hadiths[Math.floor(Math.random() * hadiths.length)];
    // when manually switching, don't lock to day unless user wants; but store it
    if ($('hadithDailyLock') && $('hadithDailyLock').checked) { day.hadithId = h.n; saveStore(); }
    return h;
  }

  function renderHadith(h) {
    currentHadith = h;
    $('hadithNumber').textContent = `حديث رقم ${h.n}`;
    $('hadithText').textContent = h.t;
    $('hadithSource').textContent = '— صحيح البخاري (رواه الإمام البخاري)';
    const day = dayData();
    $('hadithNote').value = day.hadithNote || '';
  }

  function loadHadithFrame() {
    const frame = $('bukhariFrame');
    if (frame && !frame.dataset.loaded) {
      frame.src = frame.dataset.src || 'https://sunnah.com/bukhari';
      frame.dataset.loaded = '1';
    }
  }

  function setupHadith() {
    loadHadiths();
    renderHadith(pickHadithForToday());
    $('btnNextHadith').addEventListener('click', () => { renderHadith(pickRandomHadith()); });
    $('btnCopyHadith').addEventListener('click', async () => {
      const txt = currentHadith ? `حديث رقم ${currentHadith.n}\n\n${currentHadith.t}\n\n— صحيح البخاري` : '';
      try { await navigator.clipboard.writeText(txt); showToast('تم نسخ الحديث.'); }
      catch (e) { showToast('تعذّر النسخ تلقائيًا.'); }
    });
    $('btnHadithDone').addEventListener('click', () => {
      markTaskDone('hadith');
      showToast('تم تسجيل قراءة الحديث.');
    });
    $('hadithNote').addEventListener('input', (e) => {
      const day = dayData();
      day.hadithNote = e.target.value;
      saveStore();
    });
    $('hadithDailyLock').addEventListener('change', () => {
      if ($('hadithDailyLock').checked) {
        renderHadith(pickHadithForToday());
      }
    });
  }
  // ---------- Books ----------
  function getCategoryLabel(cat) {
    const map = { strategy: 'استراتيجية', mind: 'تنمية وعقل', history: 'تاريخ وجغرافيا', literature: 'أدب وفكر', programming: 'برمجة' };
    return map[cat] || cat;
  }

  function renderBookList() {
    const list = $('bookList');
    const filter = state.bookFilter || 'all';
    const filtered = BOOKS.filter(b => filter === 'all' || b.category === filter);
    $('booksCountLabel').textContent = `${filtered.length} كتاب`;
    list.innerHTML = filtered.map(b => {
      const active = b.id === state.selectedBookId;
      const st = getBookState(b.id);
      const pct = b.pages ? Math.min(100, Math.round((st.page / b.pages) * 100)) : 0;
      return `
        <li class="book-list-item ${active ? 'active' : ''}" data-book-id="${b.id}">
          <span class="book-list-title">${escapeHtml(b.title)}</span>
          <span class="book-list-meta">${escapeHtml(b.author)} · ${escapeHtml(b.categoryLabel)}${b.pages ? ` · ص ${st.page}/${b.pages}` : ''}</span>
        </li>`;
    }).join('');
    qa('.book-list-item', list).forEach(el => {
      el.addEventListener('click', () => {
        state.selectedBookId = el.dataset.bookId;
        store.selectedBookId = state.selectedBookId;
        saveStore();
        renderBookList();
        renderBookCurrent();
      });
    });
  }

  function renderBookCurrent() {
    const b = getSelectedBook();
    const st = getBookState(b.id);
    $('bookCategory').textContent = b.categoryLabel;
    $('bookTitle').textContent = b.title;
    $('bookAuthor').textContent = b.author;
    $('bookWhy').textContent = b.why || '';
    $('bookPageNow').textContent = String(st.page || 0);
    $('bookPagesTotal').textContent = String(b.pages || 0);
    $('bookPageInput').value = String(st.page || 0);
    const pct = b.pages ? Math.min(100, Math.round(((st.page || 0) / b.pages) * 100)) : 0;
    $('bookProgressBar').style.width = pct + '%';
    // select
    const sel = $('bookSelect');
    if (sel) sel.value = b.id;

    // file/embed
    const frame = $('bookFrame');
    const placeholder = $('bookPlaceholder');
    const urlLabel = $('bookUrlLabel');
    const ext = $('bookExternalLink');
    if (b.file) {
      const src = `books/${b.file}`;
      urlLabel.textContent = `ملف محلي: ${src}`;
      ext.style.display = 'inline';
      ext.href = src;
      placeholder.classList.add('hidden');
      if (frame.dataset.loaded !== src) { frame.src = src; frame.dataset.loaded = src; }
    } else if (b.link) {
      urlLabel.textContent = `لا يوجد PDF محلي — مرجع: ${b.link}`;
      ext.style.display = 'inline';
      ext.href = b.link;
      frame.removeAttribute('src');
      frame.dataset.loaded = '';
      frame.src = 'about:blank';
      placeholder.classList.remove('hidden');
    } else {
      urlLabel.textContent = 'لا يوجد ملف PDF مرفق لهذا الكتاب بعد — يمكنك متابعة التقدم يدويًا أو إضافة ملف PDF.';
      ext.style.display = 'none';
      frame.removeAttribute('src');
      frame.dataset.loaded = '';
      frame.src = 'about:blank';
      placeholder.classList.remove('hidden');
    }
  }

  function setupBooks() {
    // select options
    const sel = $('bookSelect');
    sel.innerHTML = BOOKS.map(b => `<option value="${b.id}">${escapeHtml(b.title)} — ${escapeHtml(b.author)}</option>`).join('');
    sel.value = state.selectedBookId;
    sel.addEventListener('change', () => {
      state.selectedBookId = sel.value;
      store.selectedBookId = state.selectedBookId;
      saveStore();
      renderBookList();
      renderBookCurrent();
    });

    $('btnBookPrevPage').addEventListener('click', () => {
      const b = getSelectedBook(); const st = getBookState(b.id);
      st.page = Math.max(0, (Number(st.page) || 0) - 1);
      saveStore(); renderBookCurrent(); renderBookList();
    });
    $('btnBookNextPage').addEventListener('click', () => {
      const b = getSelectedBook(); const st = getBookState(b.id);
      st.page = Math.min(b.pages || 99999, (Number(st.page) || 0) + 1);
      st.lastRead = todayKey();
      saveStore(); renderBookCurrent(); renderBookList();
    });
    $('bookPageInput').addEventListener('change', () => {
      const b = getSelectedBook(); const st = getBookState(b.id);
      st.page = clamp(Number($('bookPageInput').value) || 0, 0, b.pages || 99999);
      st.lastRead = todayKey();
      saveStore(); renderBookCurrent(); renderBookList();
    });
    $('btnBookMarkRead').addEventListener('click', () => {
      const b = getSelectedBook(); const st = getBookState(b.id);
      st.page = Math.min(b.pages || 99999, (Number(st.page) || 0) + 1);
      st.lastRead = todayKey();
      const day = dayData();
      day.bookPagesRead = (day.bookPagesRead || 0) + 1;
      saveStore(); renderBookCurrent(); renderBookList();
      markTaskDone('reading');
      showToast('تم تسجيل صفحة اليوم. استمر!');
    });

    // local file open (view-only, not stored as file)
    $('bookFileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const frame = $('bookFrame');
      const placeholder = $('bookPlaceholder');
      $('bookUrlLabel').textContent = `ملف من جهازك: ${file.name} (للقراءة الآن)`;
      $('bookExternalLink').style.display = 'none';
      placeholder.classList.add('hidden');
      frame.src = url;
      frame.dataset.loaded = url;
      showToast('تم فتح الملف. (تذكّر: احفظ رقم الصفحة يدويًا)');
    });

    // filters
    qa('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        qa('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        state.bookFilter = chip.dataset.filter || 'all';
        renderBookList();
      });
    });

    renderBookList();
    renderBookCurrent();
  }
  // ---------- Wikipedia ----------
  async function fetchJson(url) {
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  }

  async function loadWikiRandom(lang) {
    // lang: 'ar' | 'en' | 'simple'
    const domain = lang === 'ar' ? 'ar.wikipedia.org' : (lang === 'simple' ? 'simple.wikipedia.org' : 'en.wikipedia.org');
    const badge = $('wikiLangBadge');
    const title = $('wikiTitle');
    const extract = $('wikiExtract');
    const source = $('wikiSourceLabel');
    badge.textContent = lang === 'ar' ? 'العربية' : (lang === 'simple' ? 'Simple English' : 'English');
    title.textContent = 'جارٍ تحميل مقالة...';
    extract.innerHTML = '<p class="muted">لحظة...</p>';
    source.textContent = domain;

    try {
      const data = await fetchJson(`https://${domain}/api/rest_v1/page/random/summary`);
      state.currentWiki = {
        lang,
        title: data.title || '',
        extract: data.extract || '',
        url: (data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page) || data.canonicalurl || `https://${domain}/wiki/${encodeURIComponent(data.title || '')}`,
        description: data.description || ''
      };
      renderWiki();
    } catch (e) {
      title.textContent = 'تعذّر جلب المقالة';
      extract.innerHTML = `<p class="muted">لم نتمكن من الاتصال بويكيبيديا من هنا. يمكنك فتح مقالة عشوائية مباشرة.</p>
        <p><a class="btn-link" href="https://${domain}/wiki/Special:Random" target="_blank" rel="noopener">فتح مقالة عشوائية في تبويب</a></p>`;
      state.currentWiki = { lang, title: '', extract: '', url: `https://${domain}/wiki/Special:Random`, description: '' };
    }
  }

  function renderWiki() {
    const w = state.currentWiki;
    if (!w) return;
    $('wikiLangBadge').textContent = w.lang === 'ar' ? 'العربية' : (w.lang === 'simple' ? 'Simple English' : 'English');
    $('wikiTitle').textContent = w.title || '—';
    $('wikiSourceLabel').textContent = w.description || (w.lang === 'ar' ? 'ar.wikipedia.org' : 'en.wikipedia.org');
    const parts = (w.extract || '').split(/\n+/).filter(Boolean);
    $('wikiExtract').innerHTML = parts.length
      ? parts.map(p => `<p>${escapeHtml(p)}</p>`).join('')
      : '<p class="muted">لا توجد خلاصة متاحة. افتح المقال الكامل.</p>';
  }

  function setupWikipedia() {
    $('btnWikiRandomAr').addEventListener('click', () => loadWikiRandom('ar'));
    $('btnWikiRandomEn').addEventListener('click', () => loadWikiRandom('en'));
    $('btnWikiOpenExternal').addEventListener('click', () => {
      const w = state.currentWiki;
      const url = w && w.url ? w.url : 'https://ar.wikipedia.org/wiki/%D8%AE%D8%A7%D8%B5:%D8%B9%D8%B4%D9%88%D8%A7%D8%A6%D9%8A';
      window.open(url, '_blank', 'noopener');
    });
    qa('[data-wiki-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.wikiType;
        if (t === 'ar-random') loadWikiRandom('ar');
        else if (t === 'en-random') loadWikiRandom('en');
        else if (t === 'simple-random') loadWikiRandom('simple');
        else if (t === 'ar-featured') {
          // Featured content page; show link + try today's featured article summary
          loadWikiFeaturedAr();
        }
      });
    });
    const note = $('wikiNote');
    const day = dayData();
    note.value = day.wikiNote || '';
    note.addEventListener('input', (e) => { dayData().wikiNote = e.target.value; saveStore(); });
  }

  async function loadWikiFeaturedAr() {
    $('wikiLangBadge').textContent = 'العربية';
    $('wikiTitle').textContent = 'جارٍ تحميل مختارة اليوم...';
    $('wikiExtract').innerHTML = '<p class="muted">لحظة...</p>';
    try {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = pad2(now.getMonth() + 1);
      const dd = pad2(now.getDate());
      // featured feed is available on some wikis; ar may not always have TFA. fallback to random.
      const data = await fetchJson(`https://ar.wikipedia.org/api/rest_v1/feed/featured/${yyyy}/${mm}/${dd}`);
      const tfa = data && data.tfa;
      if (tfa) {
        state.currentWiki = {
          lang: 'ar',
          title: tfa.title || 'مختارة اليوم',
          extract: tfa.extract || '',
          url: (tfa.content_urls && tfa.content_urls.desktop && tfa.content_urls.desktop.page) || 'https://ar.wikipedia.org/',
          description: 'مختارة اليوم'
        };
        renderWiki();
      } else {
        await loadWikiRandom('ar');
      }
    } catch (e) {
      // fallback
      await loadWikiRandom('ar');
    }
  }
  // ---------- Languages ----------
  function loadLangFrame() {
    const src = LANG_SOURCES[state.currentLang] || LANG_SOURCES.en;
    const url = src.home;
    $('langHint').innerHTML = `${escapeHtml(src.label)}`;
    $('langUrlLabel').textContent = url;
    $('langExternalLink').href = url;
    const frame = $('langFrame');
    if (frame.dataset.loaded !== url) {
      frame.src = url;
      frame.dataset.loaded = url;
    }
  }
  function setupLanguages() {
    qa('.lang-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        qa('.lang-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        state.currentLang = tab.dataset.lang || 'en';
        loadLangFrame();
      });
    });
    $('btnLangHome').addEventListener('click', () => {
      const frame = $('langFrame');
      const src = LANG_SOURCES[state.currentLang] || LANG_SOURCES.en;
      frame.src = src.home;
      frame.dataset.loaded = src.home;
    });
  }
  // ---------- Programming ----------
  function loadProgFrame() {
    const key = $('progResourceSelect').value || 'devdocs';
    const src = PROG_SOURCES[key] || PROG_SOURCES.devdocs;
    $('progExternalLink').href = src.url;
    const frame = $('progFrame');
    if (frame.dataset.loaded !== src.url) {
      frame.src = src.url;
      frame.dataset.loaded = src.url;
    }
  }
  function setupProgramming() {
    $('progResourceSelect').addEventListener('change', loadProgFrame);
  }
  // ---------- Break / Archive ----------
  let currentBreak = null;
  function renderBreakList() {
    const list = $('breakList');
    list.innerHTML = BREAK_ITEMS.map(item => `
      <li class="break-item ${currentBreak && currentBreak.id === item.id ? 'active' : ''}" data-break-id="${item.id}">
        <span class="break-item-title">${escapeHtml(item.title)}</span>
        <span class="break-item-meta">${escapeHtml(item.desc)}</span>
      </li>
    `).join('');
    qa('.break-item', list).forEach(el => {
      el.addEventListener('click', () => {
        const item = BREAK_ITEMS.find(b => b.id === el.dataset.breakId);
        if (item) selectBreak(item);
      });
    });
  }
  function selectBreak(item) {
    currentBreak = item;
    $('breakTitle').textContent = item.title;
    $('breakDesc').textContent = item.desc;
    $('breakExternalLink').href = item.link;
    const frame = $('breakFrame');
    if (frame.dataset.loaded !== item.embed) {
      frame.src = item.embed;
      frame.dataset.loaded = item.embed;
    }
    renderBreakList();
  }
  function loadBreakFrame() {
    if (!currentBreak) selectBreak(BREAK_ITEMS[0]);
  }
  function setupBreak() {
    renderBreakList();
    selectBreak(BREAK_ITEMS[0]);
    $('btnBreakNext').addEventListener('click', () => {
      const idx = BREAK_ITEMS.findIndex(b => b.id === (currentBreak && currentBreak.id));
      const next = BREAK_ITEMS[(idx + 1) % BREAK_ITEMS.length];
      selectBreak(next);
    });
  }
  // ---------- Stopwatch ----------
  let sw = { running: false, elapsedMs: 0, startedAt: 0, timerId: null, laps: [] };
  function fmtStopwatch(ms) {
    const total = Math.floor(ms / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }
  function renderStopwatch() {
    $('stopwatchDisplay').textContent = fmtStopwatch(sw.elapsedMs);
    $('stopwatchStatus').textContent = sw.running ? 'يعمل' : 'متوقف';
    $('btnStopwatchStart').textContent = sw.running ? 'إيقاف' : (sw.elapsedMs > 0 ? 'استئناف' : 'ابدأ');
    const list = $('lapsList');
    list.innerHTML = sw.laps.map((lap, i) => `
      <li class="lap-item"><span>لفة ${sw.laps.length - i}</span><span>${fmtStopwatch(lap)}</span></li>
    `).join('');
  }
  function swTick() {
    if (!sw.running) return;
    sw.elapsedMs = Date.now() - sw.startedAt;
    $('stopwatchDisplay').textContent = fmtStopwatch(sw.elapsedMs);
  }
  function setupStopwatch() {
    renderStopwatch();
    $('btnStopwatchStart').addEventListener('click', () => {
      if (sw.running) {
        sw.elapsedMs = Date.now() - sw.startedAt;
        sw.running = false;
        clearInterval(sw.timerId); sw.timerId = null;
      } else {
        sw.startedAt = Date.now() - sw.elapsedMs;
        sw.running = true;
        clearInterval(sw.timerId);
        sw.timerId = setInterval(swTick, 250);
      }
      renderStopwatch();
    });
    $('btnStopwatchLap').addEventListener('click', () => {
      if (!sw.running && sw.elapsedMs === 0) return;
      const ms = sw.running ? (Date.now() - sw.startedAt) : sw.elapsedMs;
      sw.laps.unshift(ms);
      sw.laps = sw.laps.slice(0, 10);
      renderStopwatch();
    });
    $('btnStopwatchReset').addEventListener('click', () => {
      sw.running = false;
      clearInterval(sw.timerId); sw.timerId = null;
      sw.elapsedMs = 0; sw.startedAt = 0; sw.laps = [];
      renderStopwatch();
    });
  }
  // ---------- Event wiring ----------
  function setupControls() {
    $('btnStartPause').addEventListener('click', toggleStartPause);
    $('btnReset').addEventListener('click', resetTimer);
    $('btnSkip').addEventListener('click', () => {
      pauseTimer();
      if (state.phase === 'work') {
        // skip to break
        setPhase('break');
        showToast('تم تخطي جلسة العمل إلى الراحة.');
      } else {
        // skip break to next task
        const next = state.routineIndex + 1;
        if (next < DEFAULT_ROUTINE.length) { selectRoutine(next); showToast('تم تخطي الراحة.'); }
        else { selectRoutine(0); showToast('عدنا لبداية الروتين.'); }
      }
    });
    $('btnDone').addEventListener('click', () => {
      const t = currentTask();
      markTaskDone(t.id);
      // move to break if in work phase
      pauseTimer();
      if (state.phase === 'work') {
        showToast('أُنجزت المهمة. يمكنك بدء الراحة.');
        setPhase('break');
      } else {
        const next = state.routineIndex + 1;
        if (next < DEFAULT_ROUTINE.length) selectRoutine(next);
      }
    });
    $('btnTestSound').addEventListener('click', testSound);

    $('btnResetPlan').addEventListener('click', () => {
      if (confirm('هل تريد إعادة تعيين إنجازات اليوم؟')) resetToday();
    });

    // session note save
    $('sessionNote').addEventListener('input', (e) => {
      const day = dayData();
      const t = currentTask();
      if (!day.notes) day.notes = {};
      day.notes[t.id] = e.target.value;
      saveStore();
    });

    // Modal buttons
    $('btnModalPrimary').addEventListener('click', () => {
      if (modalAction && modalAction.onPrimary) modalAction.onPrimary();
      else hideModal();
    });
    $('btnModalSecondary').addEventListener('click', () => {
      if (modalAction && modalAction.onSecondary) modalAction.onSecondary();
      else hideModal();
    });
    $('endModal').addEventListener('click', (e) => {
      if (e.target === $('endModal')) {
        // click outside: close only
        if (modalAction && modalAction.onSecondary) modalAction.onSecondary();
        else hideModal();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('endModal').classList.contains('show')) {
          if (modalAction && modalAction.onSecondary) modalAction.onSecondary();
          else hideModal();
        }
        closeMobileNav();
      }
    });

    // keep timer accurate when tab comes back
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.running && state.endAt) {
        tick();
      }
    });
  }
  // ---------- Quote ----------
  function renderQuote() {
    const i = dayOfYear() % QUOTES.length;
    $('quoteText').textContent = QUOTES[i].t;
    $('quoteSource').textContent = '— ' + QUOTES[i].s;
  }

  // ---------- Init ----------
  function init() {
    ensureDay();
    updateClock();
    setInterval(updateClock, 1000);
    renderQuote();
    setupNav();
    setupControls();
    setupQuran();
    setupHadith();
    setupBooks();
    setupWikipedia();
    setupLanguages();
    setupProgramming();
    setupBreak();
    setupStopwatch();

    // restore
    restoreTimerState();
    renderPlan();
    renderTaskCard();
    renderTodayStats();
    loadQuranFrame(); // preload label
    // ensure timer display matches
    updateTimerUI();

    // default view
    showView('focus');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
