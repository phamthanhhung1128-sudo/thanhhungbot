/* ═══════════════════════════════════════════════════════════
   Study Mate — tương tác cho góc học tập
   Chạy hoàn toàn phía client, dữ liệu nằm trong localStorage.
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var STORAGE_KEY = 'study-mate:v1';
  var CIRCUMFERENCE = 2 * Math.PI * 94;
  var FOCUS_SECONDS = 25 * 60;
  var BREAK_SECONDS = 5 * 60;
  var DEFAULT_TITLE = document.title;

  var DECKS = {
    english: {
      name: 'Tiếng Anh mỗi ngày',
      short: 'Tiếng Anh',
      emoji: '📘',
      description: 'Từ vựng · Ví dụ · Phát âm',
      cards: [
        { term: 'abandon', meaning: 'từ bỏ, ruồng bỏ', example: 'She refused to abandon her dream of studying abroad.' },
        { term: 'benefit', meaning: 'lợi ích, được lợi', example: 'Daily review brings a huge benefit to your memory.' },
        { term: 'curious', meaning: 'tò mò, hiếu kỳ', example: 'I am curious about how the brain stores new words.' },
        { term: 'decide', meaning: 'quyết định', example: 'He decided to study for 25 minutes every morning.' },
        { term: 'effort', meaning: 'nỗ lực, cố gắng', example: 'Small effort every day beats one long cramming session.' },
        { term: 'focus', meaning: 'tập trung', example: 'Turn off notifications so you can focus on one task.' },
        { term: 'generous', meaning: 'hào phóng, rộng lượng', example: 'My classmate is generous with her notes.' },
        { term: 'habit', meaning: 'thói quen', example: 'Reading before bed is a habit worth building.' },
        { term: 'improve', meaning: 'cải thiện, tiến bộ', example: 'Your pronunciation improves when you practice aloud.' },
        { term: 'journey', meaning: 'hành trình', example: 'Learning a language is a long but joyful journey.' },
        { term: 'knowledge', meaning: 'kiến thức', example: 'Knowledge grows when you explain it to someone else.' },
        { term: 'listen', meaning: 'lắng nghe', example: 'Listen to the podcast twice, then note new words.' },
        { term: 'manage', meaning: 'quản lý, xoay xở', example: 'She manages her time with a simple weekly plan.' },
        { term: 'notice', meaning: 'nhận ra, chú ý', example: 'Did you notice the grammar pattern in that sentence?' },
        { term: 'observe', meaning: 'quan sát', example: 'Observe how native speakers link their words.' },
        { term: 'patient', meaning: 'kiên nhẫn', example: 'Be patient — fluency does not happen overnight.' },
        { term: 'practice', meaning: 'luyện tập', example: 'Practice speaking five minutes a day.' },
        { term: 'quick', meaning: 'nhanh, mau lẹ', example: 'A quick quiz before class wakes up your memory.' },
        { term: 'reason', meaning: 'lý do, nguyên nhân', example: 'Give one reason why this answer is correct.' },
        { term: 'review', meaning: 'ôn lại, xem lại', example: 'Review your flashcards right before you sleep.' },
        { term: 'schedule', meaning: 'lịch trình, lên lịch', example: 'Schedule two study blocks on Wednesday.' },
        { term: 'simple', meaning: 'đơn giản', example: 'Keep your notes simple and easy to scan.' },
        { term: 'target', meaning: 'mục tiêu, nhắm tới', example: 'My target is 15 new words each week.' },
        { term: 'useful', meaning: 'hữu ích', example: 'That phrase is useful when you order coffee.' },
        { term: 'value', meaning: 'giá trị, coi trọng', example: 'I value honest feedback on my writing.' },
        { term: 'wonder', meaning: 'tự hỏi, thắc mắc', example: 'I wonder why this word has two pronunciations.' },
        { term: 'achieve', meaning: 'đạt được', example: 'You can achieve a lot with a steady routine.' },
        { term: 'balance', meaning: 'cân bằng', example: 'Balance study time with sleep and friends.' },
        { term: 'challenge', meaning: 'thử thách', example: 'Try the harder deck as a fun challenge.' },
        { term: 'discover', meaning: 'khám phá, phát hiện', example: 'You discover new patterns every time you read.' }
      ]
    },
    science: {
      name: 'Khoa học & đời sống',
      short: 'Khoa học',
      emoji: '🔬',
      description: 'Khám phá · Câu đố · Kiến thức',
      cards: [
        { term: 'Quang hợp là gì?', meaning: 'Quá trình cây xanh dùng ánh sáng để tạo chất hữu cơ', example: 'Quang hợp diễn ra chủ yếu ở lá, nhờ diệp lục.' },
        { term: 'Trọng lực là gì?', meaning: 'Lực hút giữa các vật có khối lượng', example: 'Trọng lực giữ Mặt Trăng quay quanh Trái Đất.' },
        { term: 'Bay hơi là gì?', meaning: 'Nước chuyển từ thể lỏng sang thể khí', example: 'Phơi quần áo ngoài nắng là ứng dụng của bay hơi.' },
        { term: 'Hệ sinh thái là gì?', meaning: 'Cộng đồng sinh vật cùng môi trường sống của chúng', example: 'Một cái ao có cá, rong, vi khuẩn là một hệ sinh thái nhỏ.' },
        { term: 'Phân tử là gì?', meaning: 'Nhóm nguyên tử liên kết với nhau', example: 'Một phân tử nước gồm hai nguyên tử hydro và một oxy.' },
        { term: 'Năng lượng là gì?', meaning: 'Khả năng sinh công hoặc gây ra thay đổi', example: 'Thức ăn cung cấp năng lượng cho cơ thể.' },
        { term: 'Âm thanh truyền được nhờ đâu?', meaning: 'Nhờ dao động của vật chất', example: 'Trong chân không, âm thanh không truyền được.' },
        { term: 'Nam châm hút gì?', meaning: 'Các vật liệu từ tính như sắt, thép', example: 'Nam châm không hút được nhôm hay gỗ.' },
        { term: 'Núi lửa phun trào do đâu?', meaning: 'Áp suất magma dưới lòng đất tăng cao', example: 'Dung nham nguội đi tạo thành đá bazan.' },
        { term: 'Tế bào là gì?', meaning: 'Đơn vị cấu trúc nhỏ nhất của sự sống', example: 'Mọi sinh vật sống đều được tạo từ tế bào.' },
        { term: 'Khối lượng riêng là gì?', meaning: 'Khối lượng của một đơn vị thể tích', example: 'Dầu nổi trên nước vì khối lượng riêng nhỏ hơn.' },
        { term: 'Quỹ đạo là gì?', meaning: 'Đường chuyển động của vật quanh vật khác', example: 'Trái Đất đi một vòng quỹ đạo quanh Mặt Trời mỗi năm.' },
        { term: 'Hô hấp là gì?', meaning: 'Quá trình lấy oxy để giải phóng năng lượng', example: 'Hô hấp tế bào tạo ra năng lượng từ đường.' },
        { term: 'Thích nghi là gì?', meaning: 'Đặc điểm giúp sinh vật sống phù hợp môi trường', example: 'Lạc đà có bướu để thích nghi với sa mạc.' },
        { term: 'Điện là gì?', meaning: 'Dòng chuyển dịch của các điện tích', example: 'Điện chạy trong dây dẫn tạo ra từ trường.' }
      ]
    }
  };

  var DEFAULT_SEARCHES = [
    { label: 'Pomodoro 25 phút', query: 'Pomodoro' },
    { label: 'Tiếng Anh mỗi ngày', query: 'Tiếng Anh' },
    { label: 'Khoa học & đời sống', query: 'Khoa học' }
  ];

  /* ─────────────────────────  Tiện ích  ───────────────────────── */

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad(value) { return String(value).padStart(2, '0'); }

  function formatClock(totalSeconds) {
    var safe = Math.max(0, totalSeconds);
    return pad(Math.floor(safe / 60)) + ':' + pad(safe % 60);
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }

  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  /* ─────────────────────────  Kho dữ liệu  ───────────────────────── */

  function createDefaultState() {
    return {
      version: 1,
      profile: { name: '' },
      tasks: [
        { id: 'seed-1', text: 'Ôn 10 từ vựng Tiếng Anh', done: false },
        { id: 'seed-2', text: 'Làm một phiên Pomodoro 25 phút', done: false },
        { id: 'seed-3', text: 'Ghi lại 3 điều vừa học', done: false }
      ],
      notes: '',
      activeDeck: 'english',
      studyMode: false,
      decks: {
        english: { known: [], index: 0 },
        science: { known: [], index: 0 }
      },
      searches: [],
      timer: {
        mode: 'focus',
        minutesByDay: {},
        sessionsByDay: {}
      }
    };
  }

  function loadState() {
    var fallback = createDefaultState();
    var raw;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return fallback;
    }
    if (!raw) return fallback;

    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      var state = fallback;
      if (parsed.activeDeck === 'english' || parsed.activeDeck === 'science') {
        state.activeDeck = parsed.activeDeck;
      }
      state.studyMode = parsed.studyMode === true;
      state.profile.name = typeof parsed.profile?.name === 'string' ? parsed.profile.name.slice(0, 24) : '';
      state.notes = typeof parsed.notes === 'string' ? parsed.notes.slice(0, 4000) : '';
      if (Array.isArray(parsed.tasks)) {
        state.tasks = parsed.tasks
          .filter(function (task) { return task && typeof task.text === 'string'; })
          .slice(0, 60)
          .map(function (task, index) {
            return {
              id: String(task.id || 'task-' + index),
              text: task.text.slice(0, 90),
              done: Boolean(task.done)
            };
          });
      }
      if (Array.isArray(parsed.searches)) {
        state.searches = parsed.searches
          .filter(function (item) { return typeof item === 'string' && item.trim(); })
          .slice(0, 5);
      }
      ['english', 'science'].forEach(function (deckId) {
        var saved = parsed.decks && parsed.decks[deckId];
        if (!saved) return;
        var total = DECKS[deckId].cards.length;
        if (Array.isArray(saved.known)) {
          state.decks[deckId].known = saved.known
            .map(Number)
            .filter(function (n) { return Number.isInteger(n) && n >= 0 && n < total; });
        }
        var index = Number(saved.index);
        if (Number.isInteger(index) && index >= 0 && index < total) {
          state.decks[deckId].index = index;
        }
      });
      if (parsed.timer && typeof parsed.timer === 'object') {
        if (parsed.timer.mode === 'break' || parsed.timer.mode === 'focus') {
          state.timer.mode = parsed.timer.mode;
        }
        ['minutesByDay', 'sessionsByDay'].forEach(function (bucket) {
          var source = parsed.timer[bucket];
          if (!source || typeof source !== 'object') return;
          Object.keys(source).forEach(function (key) {
            var value = Number(source[key]);
            if (/^\d{4}-\d{2}-\d{2}$/.test(key) && isFinite(value) && value >= 0) {
              state.timer[bucket][key] = Math.round(value);
            }
          });
        });
      }
      return state;
    } catch (error) {
      return fallback;
    }
  }

  var state = loadState();

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* Trình duyệt chặn localStorage — vẫn dùng được trong phiên này. */
    }
  }

  /* ─────────────────────────  Toast  ───────────────────────── */

  var toastHost = $('toastHost');

  function toast(message, variant) {
    if (!toastHost) return;
    var node = document.createElement('div');
    node.className = 'toast' + (variant ? ' toast--' + variant : '');
    node.setAttribute('role', 'status');
    node.textContent = message;
    toastHost.appendChild(node);
    window.requestAnimationFrame(function () { node.classList.add('is-visible'); });

    while (toastHost.children.length > 3) {
      toastHost.removeChild(toastHost.firstElementChild);
    }

    setTimeout(function () {
      node.classList.remove('is-visible');
      setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 260);
    }, 2800);
  }

  /* ─────────────────────────  Điều hướng & header  ───────────────────────── */

  var siteHeader = $('siteHeader');
  var mainNav = $('mainNav');
  var navToggle = $('navToggle');

  function onScroll() {
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function closeNav() {
    if (!mainNav || !navToggle) return;
    mainNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Mở menu');
  }

  function toggleNav() {
    if (!mainNav || !navToggle) return;
    var open = mainNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  }

  navToggle?.addEventListener('click', toggleNav);

  document.querySelectorAll('.nav-link').forEach(function (link) {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('click', function (event) {
    if (!mainNav || !mainNav.classList.contains('is-open')) return;
    if (mainNav.contains(event.target) || navToggle?.contains(event.target)) return;
    closeNav();
  });

  function scrollToTarget(selector) {
    var target = selector === '#top' ? document.body : document.querySelector(selector);
    if (!target) return;
    if (selector === '#top') {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? 'auto' : 'smooth' });
      return;
    }
    target.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  function highlightPanel(panel) {
    if (!panel) return;
    panel.classList.add('is-highlighted');
    setTimeout(function () { panel.classList.remove('is-highlighted'); }, 2200);
  }

  document.querySelectorAll('[data-scroll]').forEach(function (button) {
    button.addEventListener('click', function () {
      closeNav();
      scrollToTarget(button.getAttribute('data-scroll'));
    });
  });

  if ('IntersectionObserver' in window) {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
    var sections = ['top', 'discover', 'workspace']
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { navObserver.observe(section); });
  }

  /* ─────────────────────────  Hồ sơ  ───────────────────────── */

  var profileModal = $('profileModal');
  var profileForm = $('profileForm');
  var profileName = $('profileName');
  var openProfile = $('openProfile');
  var startLearning = $('startLearning');
  var lastFocused = null;

  function updateProfileButton() {
    var name = state.profile.name.trim();
    if (openProfile) {
      openProfile.textContent = name ? 'Chào, ' + name : 'Đăng nhập';
      openProfile.setAttribute('aria-label', name ? 'Hồ sơ của ' + name : 'Đăng nhập');
    }
    document.querySelectorAll('[data-open-profile]').forEach(function (button) {
      button.textContent = name ? 'Hồ sơ: ' + name : 'Hồ sơ & tên hiển thị';
    });
  }

  function openProfileModal() {
    if (!profileModal) return;
    lastFocused = document.activeElement;
    profileModal.hidden = false;
    if (profileName) {
      profileName.value = state.profile.name;
      setTimeout(function () { profileName.focus(); profileName.select(); }, 60);
    }
  }

  function closeProfileModal() {
    if (!profileModal) return;
    profileModal.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  document.querySelectorAll('#openProfile, [data-open-profile]').forEach(function (button) {
    button.addEventListener('click', function () {
      closeNav();
      openProfileModal();
    });
  });
  document.querySelectorAll('[data-close-profile]').forEach(function (button) {
    button.addEventListener('click', closeProfileModal);
  });

  profileModal?.addEventListener('click', function (event) {
    if (event.target === profileModal) closeProfileModal();
  });

  profileForm?.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = profileName ? profileName.value.trim().slice(0, 24) : '';
    state.profile.name = name;
    saveState();
    updateProfileButton();
    closeProfileModal();
    toast(name ? 'Chào ' + name + ', cùng học nhé! 🌸' : 'Đã xoá tên hiển thị.', 'success');
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (profileModal && !profileModal.hidden) {
      closeProfileModal();
      return;
    }
    if (mainNav && mainNav.classList.contains('is-open')) {
      closeNav();
      return;
    }
    if (document.body.classList.contains('is-study-mode')) {
      applyStudyMode(false, { announce: true });
    }
  });

  updateProfileButton();

  /* ─────────────────────────  Hero carousel  ───────────────────────── */

  var heroCarousel = $('heroCarousel');
  var heroSlides = heroCarousel ? Array.prototype.slice.call(heroCarousel.querySelectorAll('.hero-slide')) : [];
  var heroDots = $('heroDots');
  var heroDotButtons = heroDots ? Array.prototype.slice.call(heroDots.querySelectorAll('.hero-dot')) : [];
  var heroPrev = $('heroPrev');
  var heroNext = $('heroNext');
  var heroIndex = 0;
  var heroTimer = null;
  var heroPaused = false;
  var HERO_DELAY = 8000;

  function showSlide(index) {
    if (!heroSlides.length) return;
    heroIndex = (index + heroSlides.length) % heroSlides.length;
    heroSlides.forEach(function (slide, i) {
      var active = i === heroIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    heroDotButtons.forEach(function (dot, i) {
      var active = i === heroIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
      dot.setAttribute('tabindex', active ? '0' : '-1');
    });
    heroCarousel?.classList.toggle('is-light', heroSlides[heroIndex].classList.contains('hero-slide--light'));
    scheduleHero();
  }

  function scheduleHero() {
    clearTimeout(heroTimer);
    if (prefersReducedMotion.matches || heroPaused) return;
    heroTimer = setTimeout(function () {
      if (!document.hidden) showSlide(heroIndex + 1);
    }, HERO_DELAY);
  }

  heroNext?.addEventListener('click', function () { showSlide(heroIndex + 1); });
  heroPrev?.addEventListener('click', function () { showSlide(heroIndex - 1); });

  heroDotButtons.forEach(function (dot) {
    dot.addEventListener('click', function () {
      showSlide(Number(dot.getAttribute('data-slide')) || 0);
    });
  });

  heroCarousel?.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(heroIndex + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(heroIndex - 1); }
  });

  heroCarousel?.addEventListener('mouseenter', function () { heroPaused = true; clearTimeout(heroTimer); });
  heroCarousel?.addEventListener('mouseleave', function () { heroPaused = false; scheduleHero(); });
  heroCarousel?.addEventListener('focusin', function () { heroPaused = true; clearTimeout(heroTimer); });
  heroCarousel?.addEventListener('focusout', function () { heroPaused = false; scheduleHero(); });

  var swipeStartX = null;
  heroCarousel?.addEventListener('touchstart', function (event) {
    swipeStartX = event.touches[0].clientX;
  }, { passive: true });

  heroCarousel?.addEventListener('touchend', function (event) {
    if (swipeStartX === null) return;
    var delta = event.changedTouches[0].clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(delta) < 42) return;
    showSlide(heroIndex + (delta < 0 ? 1 : -1));
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearTimeout(heroTimer);
    } else {
      scheduleHero();
    }
  });

  /* ─────────────────────────  Pomodoro  ───────────────────────── */

  var timerPanel = $('timerPanel');
  var timerRingWrap = document.querySelector('.timer-ring');
  var timerValue = $('timerValue');
  var timerCaption = $('timerCaption');
  var timerModeLabel = $('timerModeLabel');
  var ringValue = $('ringValue');
  var timerStart = $('timerStart');
  var timerReset = $('timerReset');
  var timerSessionInfo = $('timerSessionInfo');
  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-timer-mode]'));

  var timerMode = state.timer.mode === 'break' ? 'break' : 'focus';
  var remaining = timerMode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;
  var timerRunning = false;
  var tickHandle = null;
  var endTimestamp = 0;
  var audioContext = null;

  if (ringValue) {
    ringValue.style.strokeDasharray = String(CIRCUMFERENCE);
    ringValue.style.strokeDashoffset = '0';
  }

  function modeDuration(mode) {
    return mode === 'break' ? BREAK_SECONDS : FOCUS_SECONDS;
  }

  function renderTimer() {
    if (timerValue) timerValue.textContent = formatClock(remaining);
    var duration = modeDuration(timerMode);
    var progress = duration ? Math.min(1, Math.max(0, remaining / duration)) : 0;
    if (ringValue) ringValue.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress));

    if (document.hidden) return;
    document.title = timerRunning ? formatClock(remaining) + ' · Study Mate' : DEFAULT_TITLE;
  }

  function setCaption(text) {
    if (timerCaption) timerCaption.textContent = text;
  }

  function setMode(mode, options) {
    var opts = options || {};
    clearInterval(tickHandle);
    tickHandle = null;
    timerRunning = false;
    timerMode = mode === 'break' ? 'break' : 'focus';
    remaining = modeDuration(timerMode);
    state.timer.mode = timerMode;
    saveState();

    modeButtons.forEach(function (button) {
      var active = button.getAttribute('data-timer-mode') === timerMode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    if (timerModeLabel) timerModeLabel.textContent = timerMode === 'focus' ? 'Tập trung' : 'Nghỉ ngơi';
    if (timerRingWrap) timerRingWrap.classList.remove('is-running');
    if (timerStart) timerStart.textContent = 'Bắt đầu';
    setCaption(opts.caption || (timerMode === 'focus' ? 'Sẵn sàng chưa?' : 'Thả lỏng vai nào'));
    renderTimer();
  }

  function playChime() {
    try {
      if (!audioContext) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioContext = new Ctx();
      }
      if (audioContext.state === 'suspended') audioContext.resume();
      [0, 0.24, 0.48].forEach(function (offset, i) {
        var oscillator = audioContext.createOscillator();
        var gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = [660, 784, 988][i];
        var start = audioContext.currentTime + offset;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.24);
      });
    } catch (error) {
      /* Âm thanh chỉ là phần thưởng thêm. */
    }
  }

  function todayKey() { return dateKey(new Date()); }

  function todayMinutes() {
    return state.timer.minutesByDay[todayKey()] || 0;
  }

  function todaySessions() {
    return state.timer.sessionsByDay[todayKey()] || 0;
  }

  function updateSessionInfo() {
    if (!timerSessionInfo) return;
    timerSessionInfo.textContent = 'Hôm nay: ' + todaySessions() + ' phiên · ' + todayMinutes() + ' phút';
  }

  function recordFocusSession() {
    var key = todayKey();
    state.timer.minutesByDay[key] = (state.timer.minutesByDay[key] || 0) + 25;
    state.timer.sessionsByDay[key] = (state.timer.sessionsByDay[key] || 0) + 1;
    saveState();
    updateSessionInfo();
    renderWeekChart();
    updateGoal();
  }

  function stopTicking() {
    clearInterval(tickHandle);
    tickHandle = null;
    if (timerRingWrap) timerRingWrap.classList.remove('is-running');
  }

  function completeTimer() {
    var finishedMode = timerMode;
    stopTicking();
    timerRunning = false;
    remaining = 0;
    renderTimer();
    playChime();

    if (finishedMode === 'focus') {
      recordFocusSession();
      setMode('break', { caption: 'Nghỉ 5 phút nhé 🍵' });
      toast('Xong một phiên 25 phút! Nghỉ chút rồi học tiếp nhé 🍵', 'success');
    } else {
      setMode('focus', { caption: 'Sẵn sàng cho phiên mới' });
      toast('Hết giờ nghỉ rồi, quay lại thôi ✨', 'success');
    }
  }

  function tick() {
    var secondsLeft = Math.max(0, Math.ceil((endTimestamp - Date.now()) / 1000));
    if (secondsLeft !== remaining) {
      remaining = secondsLeft;
      renderTimer();
    }
    if (secondsLeft <= 0) completeTimer();
  }

  function startTimer() {
    if (timerRunning) {
      remaining = Math.max(0, Math.ceil((endTimestamp - Date.now()) / 1000));
      timerRunning = false;
      stopTicking();
      if (timerStart) timerStart.textContent = 'Tiếp tục';
      setCaption('Tạm dừng một chút');
      renderTimer();
      return;
    }

    if (remaining <= 0) remaining = modeDuration(timerMode);
    timerRunning = true;
    endTimestamp = Date.now() + remaining * 1000;
    clearInterval(tickHandle);
    tickHandle = setInterval(tick, 250);
    if (timerStart) timerStart.textContent = 'Tạm dừng';
    if (timerRingWrap) timerRingWrap.classList.add('is-running');
    setCaption(timerMode === 'focus' ? 'Đang tập trung…' : 'Đang nghỉ ngơi…');
    renderTimer();
    playChime._primed = true;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !audioContext) audioContext = new Ctx();
      if (audioContext && audioContext.state === 'suspended') audioContext.resume();
    } catch (error) { /* bỏ qua */ }
  }

  function startFocusAndReveal() {
    scrollToTarget('#timerPanel');
    highlightPanel(timerPanel);
    if (timerMode !== 'focus' || timerRunning) {
      setMode('focus');
    }
    startTimer();
    toast('Đã bật Pomodoro 25 phút. Tập trung nhé! 🍅');
  }

  timerStart?.addEventListener('click', startTimer);

  timerReset?.addEventListener('click', function () {
    stopTicking();
    timerRunning = false;
    remaining = modeDuration(timerMode);
    if (timerStart) timerStart.textContent = 'Bắt đầu';
    setCaption(timerMode === 'focus' ? 'Sẵn sàng chưa?' : 'Thả lỏng vai nào');
    renderTimer();
    toast('Đã đặt lại đồng hồ.');
  });

  modeButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      if (timerRunning) {
        var goOn = window.confirm('Đồng hồ đang chạy. Đổi chế độ sẽ đặt lại phiên hiện tại, bạn chắc chứ?');
        if (!goOn) return;
      }
      setMode(button.getAttribute('data-timer-mode'));
    });
  });

  document.querySelectorAll('[data-timer-start]').forEach(function (button) {
    button.addEventListener('click', startFocusAndReveal);
  });

  startLearning?.addEventListener('click', function () {
    closeNav();
    startFocusAndReveal();
  });

  /* ─────────────────────────  Chế độ học bài  ───────────────────────── */

  var studyModeToggle = $('studyModeToggle');
  var focusDock = $('focusDock');
  var focusDockExit = $('focusDockExit');
  var focusBadge = $('focusBadge');

  function applyStudyMode(on, options) {
    var opts = options || {};
    var next = Boolean(on);

    state.studyMode = next;
    document.body.classList.toggle('is-study-mode', next);

    if (studyModeToggle) {
      studyModeToggle.setAttribute('aria-checked', String(next));
      studyModeToggle.setAttribute('aria-label', next ? 'Tắt chế độ học bài' : 'Bật chế độ học bài');
    }
    if (focusDock) focusDock.hidden = !next;
    if (focusBadge) focusBadge.hidden = !next;

    if (next) {
      closeNav();
      if (opts.scroll) scrollToTarget('#workspace');
      if (opts.startTimer && !timerRunning) {
        if (timerMode !== 'focus') setMode('focus');
        startTimer();
      }
    }

    if (opts.announce) {
      toast(
        next ? 'Đã bật chế độ học bài. Tập trung 25 phút nhé! 🌿' : 'Đã tắt chế độ học bài.',
        next ? 'success' : undefined
      );
    }

    saveState();
  }

  studyModeToggle?.addEventListener('click', function () {
    var next = !document.body.classList.contains('is-study-mode');
    applyStudyMode(next, { scroll: next, startTimer: next, announce: true });
  });

  focusDockExit?.addEventListener('click', function () {
    applyStudyMode(false, { announce: true });
  });

  /* ─────────────────────────  Việc cần làm  ───────────────────────── */

  var taskForm = $('taskForm');
  var taskInput = $('taskInput');
  var taskList = $('taskList');
  var taskProgressBar = $('taskProgressBar');
  var taskProgressLabel = $('taskProgressLabel');
  var taskHint = $('taskHint');
  var clearDone = $('clearDone');

  function taskStats() {
    var total = state.tasks.length;
    var done = state.tasks.filter(function (task) { return task.done; }).length;
    return { total: total, done: done };
  }

  function renderTasks() {
    if (!taskList) return;
    var stats = taskStats();

    if (!state.tasks.length) {
      taskList.innerHTML = '<li class="task-empty">Chưa có việc nào. Thêm một việc nhỏ để bắt đầu nhé!</li>';
    } else {
      taskList.innerHTML = state.tasks.map(function (task) {
        return '<li class="task-item' + (task.done ? ' is-done' : '') + '" data-task-id="' + escapeHtml(task.id) + '">' +
          '<button class="task-check" type="button" data-task-action="toggle" aria-pressed="' + String(task.done) + '" aria-label="' +
          (task.done ? 'Bỏ đánh dấu: ' : 'Đánh dấu xong: ') + escapeHtml(task.text) + '">✓</button>' +
          '<span class="task-text">' + escapeHtml(task.text) + '</span>' +
          '<button class="task-remove" type="button" data-task-action="remove" aria-label="Xoá việc: ' + escapeHtml(task.text) + '">×</button>' +
          '</li>';
      }).join('');
    }

    if (taskProgressLabel) taskProgressLabel.textContent = stats.done + '/' + stats.total;
    if (taskProgressBar) {
      taskProgressBar.style.width = (stats.total ? Math.round((stats.done / stats.total) * 100) : 0) + '%';
    }
    if (taskHint) {
      if (!stats.total) taskHint.textContent = 'Thêm việc đầu tiên nào';
      else if (stats.done === stats.total) taskHint.textContent = 'Tuyệt vời, xong hết rồi! 🎉';
      else taskHint.textContent = 'Còn ' + (stats.total - stats.done) + ' việc nữa thôi';
    }
    updateGoal();
  }

  taskForm?.addEventListener('submit', function (event) {
    event.preventDefault();
    var text = taskInput ? taskInput.value.trim().slice(0, 90) : '';
    if (!text) {
      toast('Bạn chưa nhập việc cần làm.', 'error');
      taskInput?.focus();
      return;
    }
    state.tasks.push({ id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), text: text, done: false });
    saveState();
    if (taskInput) taskInput.value = '';
    renderTasks();
    toast('Đã thêm việc: ' + text);
  });

  taskList?.addEventListener('click', function (event) {
    var actionButton = event.target.closest('[data-task-action]');
    if (!actionButton) return;
    var item = actionButton.closest('[data-task-id]');
    if (!item) return;
    var id = item.getAttribute('data-task-id');
    var index = state.tasks.findIndex(function (task) { return task.id === id; });
    if (index < 0) return;

    if (actionButton.getAttribute('data-task-action') === 'remove') {
      var removed = state.tasks.splice(index, 1)[0];
      saveState();
      renderTasks();
      toast('Đã xoá việc: ' + removed.text);
      return;
    }

    state.tasks[index].done = !state.tasks[index].done;
    saveState();
    renderTasks();
    if (state.tasks[index].done) toast('Xong rồi, giỏi quá! ✨', 'success');
  });

  clearDone?.addEventListener('click', function () {
    var before = state.tasks.length;
    state.tasks = state.tasks.filter(function (task) { return !task.done; });
    var removed = before - state.tasks.length;
    if (!removed) {
      toast('Chưa có việc nào đã xong.');
      return;
    }
    saveState();
    renderTasks();
    toast('Đã dọn ' + removed + ' việc đã xong.');
  });

  /* ─────────────────────────  Flashcard  ───────────────────────── */

  var deckSelect = $('deckSelect');
  var miniFlashcard = $('miniFlashcard');
  var miniIndex = $('miniIndex');
  var miniFront = $('miniFront');
  var miniBack = $('miniBack');
  var miniExample = $('miniExample');
  var miniPrev = $('miniPrev');
  var miniNext = $('miniNext');
  var miniKnown = $('miniKnown');
  var miniProgress = $('miniProgress');
  var flashcardPanel = $('flashcardPanel');
  var currentDeck = state.activeDeck === 'science' ? 'science' : 'english';

  function deckState() { return state.decks[currentDeck]; }
  function deckCards() { return DECKS[currentDeck].cards; }

  function renderDeck(shouldScroll) {
    var deck = DECKS[currentDeck];
    var cards = deck.cards;
    var deckStateRef = deckState();
    var index = Math.min(Math.max(0, deckStateRef.index || 0), cards.length - 1);
    deckStateRef.index = index;
    var card = cards[index];

    if (deckSelect && deckSelect.value !== currentDeck) deckSelect.value = currentDeck;
    if (miniIndex) miniIndex.textContent = (index + 1) + '/' + cards.length;
    if (miniFront) miniFront.textContent = card.term;
    if (miniBack) miniBack.textContent = card.meaning;
    if (miniExample) miniExample.textContent = card.example;
    if (miniProgress) {
      var known = deckStateRef.known.filter(function (n) { return n >= 0 && n < cards.length; });
      miniProgress.textContent = known.length + '/' + cards.length + ' thẻ đã nhớ';
    }
    if (miniFlashcard) {
      miniFlashcard.classList.remove('is-flipped');
      miniFlashcard.setAttribute('aria-label', 'Lật thẻ ' + card.term);
    }
    if (shouldScroll) {
      scrollToTarget('#flashcardPanel');
      highlightPanel(flashcardPanel);
    }
  }

  function applyDeck(deckId, options) {
    if (!DECKS[deckId]) return;
    currentDeck = deckId;
    state.activeDeck = deckId;
    state.decks[deckId].index = state.decks[deckId].index || 0;
    saveState();
    renderDeck(Boolean(options && options.scroll));
    if (options && options.announce) {
      toast('Đã mở bộ ' + DECKS[deckId].name + ' · ' + DECKS[deckId].cards.length + ' thẻ');
    }
  }

  function moveCard(step) {
    var total = deckCards().length;
    var nextIndex = (deckState().index + step + total) % total;
    deckState().index = nextIndex;
    saveState();
    renderDeck(false);
  }

  function flipCard() {
    if (!miniFlashcard) return;
    miniFlashcard.classList.toggle('is-flipped');
  }

  miniFlashcard?.addEventListener('click', flipCard);
  miniFlashcard?.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      flipCard();
    }
  });

  miniPrev?.addEventListener('click', function () { moveCard(-1); });
  miniNext?.addEventListener('click', function () { moveCard(1); });

  miniKnown?.addEventListener('click', function () {
    var deck = deckCards();
    var index = deckState().index;
    var known = deckState().known;
    if (known.indexOf(index) === -1) {
      known.push(index);
      saveState();
      toast('Đã nhớ “' + deck[index].term + '” ✨', 'success');
    }
    renderDeck(false);
    setTimeout(function () { moveCard(1); }, 260);
  });

  deckSelect?.addEventListener('change', function () {
    applyDeck(deckSelect.value, { announce: true });
  });

  document.querySelectorAll('[data-deck]').forEach(function (card) {
    card.addEventListener('click', function () {
      applyDeck(card.getAttribute('data-deck'), { scroll: true, announce: true });
      closeNav();
    });
  });

  if (miniFlashcard) {
    miniFlashcard.setAttribute('aria-pressed', 'false');
    miniFlashcard.addEventListener('click', function () {
      miniFlashcard.setAttribute('aria-pressed', String(miniFlashcard.classList.contains('is-flipped')));
    });
  }

  /* ─────────────────────────  Ghi chú  ───────────────────────── */

  var noteInput = $('noteInput');
  var noteCount = $('noteCount');
  var noteStatus = $('noteStatus');
  var clearNote = $('clearNote');
  var noteSaved = state.notes;

  function renderNote() {
    if (!noteCount) return;
    var length = noteInput ? noteInput.value.length : 0;
    noteCount.textContent = length + ' ký tự';
  }

  function setNoteStatus(text) {
    if (noteStatus) noteStatus.textContent = text;
  }

  var persistNote = debounce(function () {
    state.notes = noteInput ? noteInput.value.slice(0, 4000) : '';
    saveState();
    noteSaved = state.notes;
    setNoteStatus('Đã lưu');
  }, 500);

  if (noteInput) {
    noteInput.value = state.notes;
    renderNote();

    noteInput.addEventListener('input', function () {
      renderNote();
      setNoteStatus('Đang lưu…');
      persistNote();
    });

    noteInput.addEventListener('blur', function () {
      if (noteInput.value === noteSaved) return;
      state.notes = noteInput.value.slice(0, 4000);
      saveState();
      noteSaved = state.notes;
      setNoteStatus('Đã lưu');
    });
  }

  clearNote?.addEventListener('click', function () {
    if (!noteInput) return;
    if (noteInput.value && !window.confirm('Xoá toàn bộ ghi chú?')) return;
    noteInput.value = '';
    state.notes = '';
    noteSaved = '';
    saveState();
    renderNote();
    setNoteStatus('Đã lưu');
    toast('Đã xoá ghi chú.');
    noteInput.focus();
  });

  /* ─────────────────────────  Biểu đồ tuần & mục tiêu  ───────────────────────── */

  var weekChart = $('weekChart');
  var weekTotal = $('weekTotal');
  var streakText = $('streakText');
  var goalRing = $('goalRing');
  var goalPercent = $('goalPercent');
  var goalText = $('goalText');

  function lastSevenDays() {
    var days = [];
    for (var i = 6; i >= 0; i -= 1) {
      var date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - i);
      days.push(date);
    }
    return days;
  }

  function weekdayShort(date) {
    return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()];
  }

  function renderWeekChart() {
    if (!weekChart) return;
    var days = lastSevenDays();
    var today = todayKey();
    var values = days.map(function (date) {
      return state.timer.minutesByDay[dateKey(date)] || 0;
    });
    var max = Math.max(25, Math.max.apply(null, values));

    weekChart.innerHTML = days.map(function (date, i) {
      var minutes = values[i];
      var isToday = dateKey(date) === today;
      var height = minutes === 0 ? 0 : Math.max(8, Math.round((minutes / max) * 100));
      return '<div class="bar-column' + (isToday ? ' is-today' : '') + '">' +
        '<div class="bar-track">' +
        '<div class="bar-fill' + (minutes === 0 ? ' bar-fill--empty' : '') + '" style="height:' + height + '%">' +
        (minutes > 0 ? '<span class="bar-value">' + minutes + '′</span>' : '') +
        '</div></div>' +
        '<small>' + weekdayShort(date) + '</small>' +
        '</div>';
    }).join('');

    var total = values.reduce(function (sum, value) { return sum + value; }, 0);
    if (weekTotal) weekTotal.textContent = total + ' phút';

    if (streakText) {
      var streak = 0;
      var cursor = new Date();
      cursor.setHours(12, 0, 0, 0);
      if (!(state.timer.minutesByDay[dateKey(cursor)] > 0)) cursor.setDate(cursor.getDate() - 1);
      while (state.timer.minutesByDay[dateKey(cursor)] > 0) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
      streakText.textContent = streak > 0 ? '🔥 ' + streak + ' ngày liên tiếp' : '🔥 Bắt đầu chuỗi hôm nay nhé';
    }

    updateGoal();
  }

  function updateGoal() {
    var stats = taskStats();
    var minutes = todayMinutes();
    var taskScore = Math.min(1, stats.done / 3);
    var minuteScore = Math.min(1, minutes / 25);
    var percent = Math.round((taskScore * 0.5 + minuteScore * 0.5) * 100);
    if (goalRing) goalRing.style.setProperty('--value', String(percent));
    if (goalPercent) goalPercent.textContent = percent + '%';
    if (goalText) goalText.textContent = stats.done + '/3 việc · ' + minutes + ' phút tập trung';
  }

  /* ─────────────────────────  Tìm kiếm  ───────────────────────── */

  var searchForm = $('searchForm');
  var searchInput = $('searchInput');
  var recentChips = $('recentChips');
  var searchResults = $('searchResults');

  function searchItems(query) {
    var needle = query.trim().toLowerCase();
    var results = [];

    if (!needle) return results;

    Object.keys(DECKS).forEach(function (deckId) {
      var deck = DECKS[deckId];
      if (deck.name.toLowerCase().indexOf(needle) !== -1 || deck.short.toLowerCase().indexOf(needle) !== -1) {
        results.push({
          kind: 'deck',
          deck: deckId,
          title: deck.name,
          subtitle: deck.cards.length + ' thẻ · ' + deck.description
        });
      }
      deck.cards.forEach(function (card, index) {
        var haystack = (card.term + ' ' + card.meaning + ' ' + card.example + ' ' + deck.short).toLowerCase();
        if (haystack.indexOf(needle) === -1) return;
        results.push({
          kind: 'card',
          deck: deckId,
          index: index,
          title: card.term,
          subtitle: deck.short + ' · ' + card.meaning
        });
      });
    });

    var topics = [
      { label: 'Pomodoro 25 phút', subtitle: 'Hẹn giờ tập trung', target: '#timerPanel', words: 'pomodoro hẹn giờ tập trung 25 phút' },
      { label: 'Ghi chú nhanh', subtitle: 'Viết lại bằng lời của mình', target: '#notesPanel', words: 'ghi chú note viết' },
      { label: 'Tiến độ tuần', subtitle: 'Xem phút tập trung từng ngày', target: '#progressPanel', words: 'tiến độ tuần thống kê biểu đồ' }
    ];

    topics.forEach(function (topic) {
      if ((topic.label + ' ' + topic.words).toLowerCase().indexOf(needle) === -1) return;
      results.push({ kind: 'jump', target: topic.target, title: topic.label, subtitle: topic.subtitle });
    });

    return results.slice(0, 7);
  }

  function hideSearchResults() {
    if (!searchResults) return;
    searchResults.hidden = true;
    searchResults.innerHTML = '';
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    var items = searchItems(query);
    var trimmed = query.trim();

    if (!trimmed) {
      hideSearchResults();
      return;
    }

    var head = '<div class="search-results-head">' +
      '<strong>Kết quả cho “' + escapeHtml(trimmed) + '”</strong>' +
      '<button class="text-button" type="button" data-close-search>Đóng</button>' +
      '</div>';

    if (!items.length) {
      searchResults.innerHTML = head +
        '<p class="search-empty">Chưa tìm thấy gì khớp. Thử “Tiếng Anh”, “Pomodoro” hoặc “quang hợp” nhé.</p>';
      searchResults.hidden = false;
      return;
    }

    var list = items.map(function (item) {
      var icon = item.kind === 'card' ? '🃏' : item.kind === 'deck' ? '📚' : '🌸';
      var attrs = item.kind === 'card'
        ? ' data-result-deck="' + item.deck + '" data-result-index="' + item.index + '"'
        : item.kind === 'deck'
          ? ' data-result-deck="' + item.deck + '"'
          : ' data-result-target="' + item.target + '"';
      return '<button class="result-item" type="button"' + attrs + '>' +
        '<span class="result-icon" aria-hidden="true">' + icon + '</span>' +
        '<span class="result-copy"><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.subtitle) + '</small></span>' +
        '<span class="result-arrow" aria-hidden="true">→</span>' +
        '</button>';
    }).join('');

    searchResults.innerHTML = head + '<div class="result-list">' + list + '</div>';
    searchResults.hidden = false;

    searchResults.querySelector('[data-close-search]')?.addEventListener('click', function () {
      hideSearchResults();
      searchInput?.focus();
    });

    searchResults.querySelectorAll('.result-item').forEach(function (button) {
      button.addEventListener('click', function () {
        var deck = button.getAttribute('data-result-deck');
        var index = button.getAttribute('data-result-index');
        var target = button.getAttribute('data-result-target');

        if (deck && index !== null) {
          applyDeck(deck, { scroll: true });
          var deckStateRef = state.decks[deck];
          deckStateRef.index = Number(index);
          saveState();
          renderDeck(true);
        } else if (deck) {
          applyDeck(deck, { scroll: true, announce: true });
        } else if (target) {
          scrollToTarget(target);
          if (target === '#timerPanel') highlightPanel(timerPanel);
          if (target === '#notesPanel') highlightPanel($('notesPanel'));
          if (target === '#progressPanel') highlightPanel($('progressPanel'));
        }
      });
    });
  }

  function pushSearch(query) {
    var trimmed = query.trim();
    if (!trimmed) return;
    state.searches = [trimmed].concat(state.searches.filter(function (item) {
      return item.toLowerCase() !== trimmed.toLowerCase();
    })).slice(0, 5);
    saveState();
    renderRecentChips();
  }

  function renderRecentChips() {
    if (!recentChips) return;
    var items = state.searches.length
      ? state.searches.map(function (item) { return { label: item, query: item }; })
      : DEFAULT_SEARCHES;

    recentChips.innerHTML = items.map(function (item, index) {
      var dark = !state.searches.length && index === 2 ? ' chip--dark' : '';
      return '<button class="chip' + dark + '" type="button" data-query="' + escapeHtml(item.query) + '">' +
        '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"></circle><path d="M12 8v4.4l2.6 1.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg>' +
        '<span>' + escapeHtml(item.label) + '</span>' +
        '</button>';
    }).join('');

    recentChips.querySelectorAll('[data-query]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var query = chip.getAttribute('data-query');
        if (searchInput) searchInput.value = query;
        renderSearchResults(query);
        pushSearch(query);
        scrollToTarget('.discovery-search');
      });
    });
  }

  var liveSearch = debounce(function () {
    if (!searchInput) return;
    var query = searchInput.value;
    if (query.trim().length < 2) {
      hideSearchResults();
      return;
    }
    renderSearchResults(query);
  }, 240);

  searchInput?.addEventListener('input', liveSearch);

  searchInput?.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      hideSearchResults();
    }
  });

  searchForm?.addEventListener('submit', function (event) {
    event.preventDefault();
    var query = searchInput ? searchInput.value.trim() : '';
    if (!query) {
      toast('Nhập từ khoá để tìm chủ đề hoặc flashcard nhé.', 'error');
      searchInput?.focus();
      return;
    }
    renderSearchResults(query);
    pushSearch(query);
  });

  document.querySelectorAll('.mini-topic[data-query]').forEach(function (button) {
    button.addEventListener('click', function () {
      var query = button.getAttribute('data-query');
      if (searchInput) searchInput.value = query;
      renderSearchResults(query);
      pushSearch(query);
      scrollToTarget('.discovery-search');
      highlightPanel(null);
      toast('Chưa có bộ thẻ cho “' + query + '”. Xem thử Tiếng Anh hoặc Khoa học nhé!');
    });
  });

  var extraTopics = $('extraTopics');
  var viewMoreTopics = $('viewMoreTopics');
  var allTopicsButton = $('allTopicsButton');

  function setExtraTopics(open) {
    if (!extraTopics || !viewMoreTopics) return;
    extraTopics.hidden = !open;
    viewMoreTopics.setAttribute('aria-expanded', String(open));
    var label = viewMoreTopics.querySelector('span');
    if (label) label.textContent = open ? 'Thu gọn chủ đề' : 'Xem thêm chủ đề';
  }

  viewMoreTopics?.addEventListener('click', function () {
    setExtraTopics(extraTopics ? extraTopics.hidden : true);
  });

  allTopicsButton?.addEventListener('click', function () {
    setExtraTopics(true);
    scrollToTarget('#discover');
    toast('Đã mở thêm chủ đề. Bộ thẻ đầy đủ nằm trong Flashcard Studio nhé!');
  });

  /* ─────────────────────────  Thẻ gợi ý có thể ẩn  ───────────────────────── */

  document.querySelectorAll('[data-dismiss]').forEach(function (button) {
    button.addEventListener('click', function () {
      var card = button.closest('.mascot-card, .buddy-item');
      if (!card) return;
      card.classList.add('is-hiding');
      var isBuddy = card.classList.contains('buddy-item');
      setTimeout(function () {
        card.remove();
        if (isBuddy) {
          var list = document.querySelector('.buddy-list');
          if (list && !list.querySelector('.buddy-item')) {
            list.innerHTML = '<li class="search-empty">Danh sách bạn học sẽ trở lại khi bạn tải lại trang.</li>';
          }
        }
      }, 180);
      toast('Đã ẩn thẻ gợi ý.');
    });
  });

  /* ─────────────────────────  Khởi động  ───────────────────────── */

  renderRecentChips();
  renderTasks();
  renderDeck(false);
  setMode(timerMode, { caption: timerMode === 'focus' ? 'Sẵn sàng chưa?' : 'Thả lỏng vai nào' });
  updateSessionInfo();
  renderWeekChart();
  updateGoal();
  updateProfileButton();
  applyStudyMode(state.studyMode, {});

  if (heroSlides.length) {
    showSlide(0);
    heroDots?.querySelectorAll('.hero-dot').forEach(function (dot, i) {
      dot.setAttribute('tabindex', i === 0 ? '0' : '-1');
    });
  }

  window.addEventListener('beforeunload', function () {
    state.notes = noteInput ? noteInput.value.slice(0, 4000) : state.notes;
    saveState();
  });
})();
