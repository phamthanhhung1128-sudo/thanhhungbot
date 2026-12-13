/** Pomodoro: đếm ngược, chu kỳ học/nghỉ, thống kê ngày, âm thanh báo giờ. */

import { $, $$, clamp, formatTime, setIcon, storage, toast, todayKey } from './utils.js';

const SETTINGS_KEY = 'focus.pomodoro.settings.v1';
const STATS_KEY = 'focus.pomodoro.stats.v1';
const RING_LENGTH = 2 * Math.PI * 132;

const MODES = {
  focus: { label: 'Đang học', short: 'Học', color: '#8b93ff', setting: 'focus' },
  short: { label: 'Nghỉ ngắn', short: 'Nghỉ ngắn', color: '#7ee7c7', setting: 'short' },
  long: { label: 'Nghỉ dài', short: 'Nghỉ dài', color: '#f2c879', setting: 'long' },
};

const DEFAULT_SETTINGS = {
  focus: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  sound: true,
};

const MAX_SETTINGS = {
  focus: 180,
  short: 60,
  long: 90,
  longEvery: 12,
};

function loadSettings() {
  const raw = storage.get(SETTINGS_KEY, {});
  const merged = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };

  for (const key of ['focus', 'short', 'long', 'longEvery']) {
    const value = Number(merged[key]);
    const max = MAX_SETTINGS[key];
    merged[key] = Number.isFinite(value) ? clamp(Math.round(value), 1, max) : DEFAULT_SETTINGS[key];
  }

  merged.autoStartBreak = Boolean(merged.autoStartBreak);
  merged.autoStartFocus = Boolean(merged.autoStartFocus);
  merged.sound = merged.sound !== false;

  return merged;
}

function loadStats() {
  const raw = storage.get(STATS_KEY, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw;
}

function pruneStats(stats) {
  const keys = Object.keys(stats).sort();
  const limit = 180;

  if (keys.length > limit) {
    for (const key of keys.slice(0, keys.length - limit)) delete stats[key];
  }

  return stats;
}

function computeStreak(stats) {
  const cursor = new Date();
  const hasToday = (stats[todayKey(cursor)]?.minutes ?? 0) > 0;

  if (!hasToday) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  for (let i = 0; i < 3650; i += 1) {
    const record = stats[todayKey(cursor)];
    if (!record || !(record.minutes > 0)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

class Pomodoro {
  constructor() {
    this.settings = loadSettings();
    this.stats = pruneStats(loadStats());
    this.mode = 'focus';
    this.remaining = this.durationFor('focus');
    this.running = false;
    this.endAt = 0;
    this.audioCtx = null;
    this.ticker = null;

    this.els = {
      time: $('#pomo-time'),
      ring: $('#pomo-ring'),
      modeLabel: $('#pomo-mode-label'),
      dots: $('#pomo-dots'),
      toggle: $('#pomo-toggle'),
      reset: $('#pomo-reset'),
      skip: $('#pomo-skip'),
      modes: $('#pomo-modes'),
      settingsToggle: $('#pomo-settings-toggle'),
      settingsPanel: $('#pomo-settings'),
      statSessions: $('#pomo-stat-sessions'),
      statMinutes: $('#pomo-stat-minutes'),
      statStreak: $('#pomo-stat-streak'),
      inputs: {
        focus: $('#set-focus'),
        short: $('#set-short'),
        long: $('#set-long'),
        longEvery: $('#set-longEvery'),
        autoStartBreak: $('#set-autoStartBreak'),
        autoStartFocus: $('#set-autoStartFocus'),
        sound: $('#set-sound'),
      },
    };

    this.bind();
    this.syncSettingsInputs();
    this.renderState();
    this.render();
    this.ticker = setInterval(() => this.tick(), 250);
    this.emitStats();
  }

  /* ── trạng thái ───────────────────────────────────────────── */

  durationFor(mode) {
    return Math.max(1, this.settings[MODES[mode].setting]) * 60;
  }

  today() {
    const key = todayKey();
    if (!this.stats[key]) this.stats[key] = { sessions: 0, minutes: 0 };
    return this.stats[key];
  }

  emitStats() {
    const today = this.stats[todayKey()] || { sessions: 0, minutes: 0 };
    window.dispatchEvent(
      new CustomEvent('focus:stats', {
        detail: { minutes: today.minutes || 0, sessions: today.sessions || 0, streak: computeStreak(this.stats) },
      }),
    );
  }

  /* ── vòng đời ─────────────────────────────────────────────── */

  bind() {
    this.els.toggle?.addEventListener('click', () => this.toggle());

    this.els.reset?.addEventListener('click', () => {
      this.stopTimer();
      this.remaining = this.durationFor(this.mode);
      this.renderState();
      this.render();
      toast('Đã đặt lại bộ đếm.', 'info');
    });

    this.els.skip?.addEventListener('click', () => this.skip());

    this.els.modes?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-mode]');
      if (!button) return;
      const mode = button.dataset.mode;
      if (mode === this.mode) return;
      this.stopTimer();
      this.setMode(mode);
      toast(`Chuyển sang: ${MODES[mode].short}`, 'info');
    });

    this.els.settingsToggle?.addEventListener('click', () => {
      const hidden = this.els.settingsPanel?.classList.toggle('hidden');
      this.els.settingsToggle.setAttribute('aria-expanded', String(!hidden));
      setIcon(this.els.settingsToggle.querySelector('use'), hidden ? 'i-settings' : 'i-x');
    });

    const inputs = this.els.inputs;
    for (const key of ['focus', 'short', 'long', 'longEvery']) {
      inputs[key]?.addEventListener('change', () => this.applySettings());
    }
    for (const key of ['autoStartBreak', 'autoStartFocus', 'sound']) {
      inputs[key]?.addEventListener('change', () => this.applySettings());
    }

    document.addEventListener('keydown', (event) => {
      if (event.target.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;

      if (event.code === 'Space') {
        event.preventDefault();
        this.toggle();
      } else if (event.key.toLowerCase() === 'r') {
        this.stopTimer();
        this.remaining = this.durationFor(this.mode);
        this.renderState();
        this.render();
      }
    });

    // Khi chuyển ngày, cập nhật lại thống kê "hôm nay".
    setInterval(() => {
      const today = this.today();
      if (today.minutes === 0 && today.sessions === 0) this.renderStats();
    }, 60_000);
  }

  syncSettingsInputs() {
    const inputs = this.els.inputs;
    if (inputs.focus) inputs.focus.value = String(this.settings.focus);
    if (inputs.short) inputs.short.value = String(this.settings.short);
    if (inputs.long) inputs.long.value = String(this.settings.long);
    if (inputs.longEvery) inputs.longEvery.value = String(this.settings.longEvery);
    if (inputs.autoStartBreak) inputs.autoStartBreak.checked = this.settings.autoStartBreak;
    if (inputs.autoStartFocus) inputs.autoStartFocus.checked = this.settings.autoStartFocus;
    if (inputs.sound) inputs.sound.checked = this.settings.sound;
  }

  applySettings() {
    const inputs = this.els.inputs;
    const previousDuration = this.durationFor(this.mode);

    for (const key of ['focus', 'short', 'long', 'longEvery']) {
      const value = Number(inputs[key]?.value);
      if (!Number.isFinite(value)) continue;
      this.settings[key] = clamp(Math.round(value), 1, MAX_SETTINGS[key]);
    }

    this.settings.autoStartBreak = Boolean(inputs.autoStartBreak?.checked);
    this.settings.autoStartFocus = Boolean(inputs.autoStartFocus?.checked);
    this.settings.sound = inputs.sound ? Boolean(inputs.sound.checked) : true;

    this.syncSettingsInputs();
    storage.set(SETTINGS_KEY, this.settings);

    // Nếu đồng hồ đang đứng ở mốc đầu, cập nhật luôn theo thời lượng mới.
    if (!this.running && this.remaining === previousDuration) {
      this.remaining = this.durationFor(this.mode);
    }

    this.renderState();
    this.render();
    toast('Đã lưu cài đặt Pomodoro.', 'success');
  }

  /* ── điều khiển ───────────────────────────────────────────── */

  toggle() {
    if (this.running) this.pause();
    else this.start();
  }

  start() {
    if (this.running) return;
    if (this.remaining <= 0.5) this.remaining = this.durationFor(this.mode);

    this.ensureAudio();
    this.endAt = Date.now() + this.remaining * 1000;
    this.running = true;
    this.renderState();
    this.render();
  }

  pause() {
    if (!this.running) return;
    this.remaining = Math.max(0, (this.endAt - Date.now()) / 1000);
    this.running = false;
    this.renderState();
    this.render();
  }

  stopTimer() {
    this.running = false;
    this.endAt = 0;
  }

  tick() {
    if (!this.running) return;

    const remaining = (this.endAt - Date.now()) / 1000;

    if (remaining <= 0) {
      this.remaining = 0;
      this.running = false;
      this.render();
      this.complete();
      return;
    }

    this.remaining = remaining;
    this.render();
  }

  setMode(mode, { autoStart = false } = {}) {
    this.mode = mode;
    this.remaining = this.durationFor(mode);
    this.running = false;
    this.renderState();
    this.render();

    if (autoStart) this.start();
  }

  complete() {
    const finishedMode = this.mode;
    this.playChime();

    if (finishedMode === 'focus') {
      const minutes = Math.round(this.durationFor('focus') / 60);
      const today = this.today();
      today.sessions += 1;
      today.minutes += minutes;
      storage.set(STATS_KEY, this.stats);

      const every = Math.max(2, this.settings.longEvery);
      const nextMode = today.sessions % every === 0 ? 'long' : 'short';
      const breakMinutes = this.settings[nextMode === 'long' ? 'long' : 'short'];

      toast(`Xong ${minutes} phút tập trung! Nghỉ ${breakMinutes} phút nhé.`, 'success');
      this.setMode(nextMode, { autoStart: this.settings.autoStartBreak });
    } else {
      toast('Hết giờ nghỉ — quay lại bàn học nào!', 'info');
      this.setMode('focus', { autoStart: this.settings.autoStartFocus });
    }

    this.renderStats();
    this.emitStats();
  }

  skip() {
    this.stopTimer();
    this.remaining = 0;

    const nextMode = this.mode === 'focus' ? 'short' : 'focus';
    toast(
      this.mode === 'focus'
        ? 'Đã bỏ qua phiên học (không tính vào thống kê).'
        : 'Đã bỏ qua giờ nghỉ.',
      'info',
    );

    this.setMode(nextMode);
  }

  /* ── render ───────────────────────────────────────────────── */

  render() {
    const total = this.durationFor(this.mode);
    const remaining = clamp(this.remaining, 0, total);
    const elapsedRatio = total > 0 ? (total - remaining) / total : 0;
    const meta = MODES[this.mode];

    if (this.els.time) this.els.time.textContent = formatTime(Math.ceil(remaining));

    if (this.els.ring) {
      this.els.ring.style.strokeDashoffset = String(RING_LENGTH * (1 - elapsedRatio));
      this.els.ring.style.stroke = meta.color;
    }

    if (this.els.modeLabel) {
      const fresh = remaining >= this.durationFor(this.mode) - 1;
      this.els.modeLabel.textContent = this.running
        ? meta.label
        : fresh
          ? this.mode === 'focus'
            ? 'Sẵn sàng học'
            : meta.label
          : `${meta.label} · tạm dừng`;
    }

    document.title = this.running
      ? `${formatTime(Math.ceil(remaining))} · ${meta.short} — Focus Studio`
      : 'Focus Studio · Góc học tập';
  }

  renderState() {
    const isFresh = Math.abs(this.remaining - this.durationFor(this.mode)) < 1;

    if (this.els.toggle) {
      this.els.toggle.textContent = this.running ? 'Tạm dừng' : isFresh ? 'Bắt đầu' : 'Tiếp tục';
    }

    $$('[data-mode]', this.els.modes || document).forEach((button) => {
      button.classList.toggle('chip-active', button.dataset.mode === this.mode);
    });

    this.renderDots();
    this.renderStats();
    this.render();
  }

  renderDots() {
    if (!this.els.dots) return;

    const total = Math.max(2, this.settings.longEvery);
    const sessions = this.stats[todayKey()]?.sessions ?? 0;
    const filled = total > 0 ? sessions % total : 0;

    this.els.dots.innerHTML = Array.from({ length: total }, (_, index) => {
      const done = index < filled;
      return `<span class="h-1.5 w-1.5 rounded-full transition ${done ? 'bg-accent' : 'bg-white/15'}"></span>`;
    }).join('');
  }

  renderStats() {
    const today = this.stats[todayKey()] || { sessions: 0, minutes: 0 };
    if (this.els.statSessions) this.els.statSessions.textContent = String(today.sessions || 0);
    if (this.els.statMinutes) this.els.statMinutes.textContent = String(today.minutes || 0);
    if (this.els.statStreak) this.els.statStreak.textContent = String(computeStreak(this.stats));
  }

  /* ── âm thanh ─────────────────────────────────────────────── */

  ensureAudio() {
    if (!this.settings.sound) return null;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx) {
      try {
        this.audioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
    return this.audioCtx;
  }

  playChime() {
    const ctx = this.ensureAudio();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99];
    const start = ctx.currentTime + 0.02;

    notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const noteStart = start + index * 0.17;

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.16, noteStart + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 1.6);

      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 1.7);
    });
  }
}

export function initPomodoro() {
  if (!$('#pomo-time')) return null;
  return new Pomodoro();
}

