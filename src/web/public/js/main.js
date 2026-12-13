/** Điểm khởi động giao diện: đồng hồ, lời chào, trạng thái bot và các module. */

import { $, formatClock, formatDate } from './utils.js';
import { initPomodoro } from './pomodoro.js';
import { initTodo } from './todo.js';
import { initNotes } from './notes.js';
import { initPlayer } from './player.js';

function greetingForHour(hour) {
  if (hour < 5) return 'Khuya rồi, nhớ nghỉ ngơi 🌙';
  if (hour < 11) return 'Chào buổi sáng ☀️';
  if (hour < 14) return 'Chào buổi trưa 🌤️';
  if (hour < 18) return 'Chào buổi chiều 🌿';
  if (hour < 23) return 'Chào buổi tối 🌙';
  return 'Đêm muộn rồi, giữ sức nhé 🌌';
}

function updateClock() {
  const now = new Date();
  const clock = $('#clock');
  const date = $('#date');
  const greeting = $('#greeting');

  if (clock) clock.textContent = formatClock(now);
  if (date) date.textContent = formatDate(now);
  if (greeting) greeting.textContent = greetingForHour(now.getHours());
}

async function refreshBotStatus() {
  const pill = $('#bot-status');
  const label = $('#bot-status-text');
  const invite = $('#invite-link');
  if (!pill || !label) return;

  try {
    const response = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const bot = data.bot || {};

    pill.classList.toggle('is-online', Boolean(bot.ready));
    pill.title = bot.ready
      ? `${bot.tag} · ${bot.guilds} server · ${bot.players?.playing ?? 0} phòng đang phát`
      : 'Bot chưa kết nối Discord — website vẫn hoạt động bình thường';
    label.textContent = bot.ready ? 'Bot trực tuyến' : 'Bot ngoại tuyến';

    if (invite) {
      if (data.inviteUrl) {
        invite.href = data.inviteUrl;
        invite.style.display = '';
      } else {
        invite.style.display = 'none';
      }
    }
  } catch {
    pill.classList.remove('is-online');
    pill.title = 'Không kết nối được API của website';
    label.textContent = 'Mất kết nối';
  }
}

function bindStatsBridge() {
  window.addEventListener('focus:stats', (event) => {
    const detail = event.detail || {};
    const minutes = Number(detail.minutes) || 0;
    const streak = Number(detail.streak) || 0;

    const heroMinutes = $('#hero-minutes');
    const heroStreak = $('#hero-streak');

    if (heroMinutes) heroMinutes.textContent = `${minutes} phút`;
    if (heroStreak) heroStreak.textContent = `${streak} ngày`;
  });
}

function init() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  bindStatsBridge();
  updateClock();
  setInterval(updateClock, 1000);

  initPomodoro();
  initTodo();
  initNotes();
  initPlayer();

  refreshBotStatus();
  setInterval(refreshBotStatus, 30_000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
