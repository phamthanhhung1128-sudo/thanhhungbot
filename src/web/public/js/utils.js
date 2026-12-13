/** Tiện ích dùng chung cho toàn bộ giao diện. */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours > 0 ? `${hours}:${pad2(minutes)}:${pad2(rest)}` : `${minutes}:${pad2(rest)}`;
}

export function formatClock(date = new Date()) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function debounce(fn, wait = 400) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* bỏ qua */
    }
  },
};

/** Cập nhật phần tô màu của input[type=range] (dùng biến --range-progress). */
export function setRangeProgress(input, ratio) {
  if (!input) return;
  input.style.setProperty('--range-progress', `${clamp(ratio, 0, 1) * 100}%`);
}

const TOAST_ICONS = { info: '🎧', success: '✅', error: '⚠️' };

export function toast(message, tone = 'info') {
  const container = $('#toasts');
  if (!container) return;

  const element = document.createElement('div');
  element.className = 'toast';
  element.innerHTML = `
    <span class="text-base leading-none">${TOAST_ICONS[tone] ?? TOAST_ICONS.info}</span>
    <span class="leading-snug">${escapeHtml(message)}</span>
  `;

  container.append(element);

  const remove = () => {
    element.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => element.remove(), 280);
  };

  setTimeout(remove, 3400);
  element.addEventListener('click', remove);
}

/** Bật/tắt icon trong sprite. */
export function setIcon(useElement, iconId) {
  if (useElement) useElement.setAttribute('href', `#${iconId}`);
}

export function scrollIntoViewSoft(element) {
  element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
