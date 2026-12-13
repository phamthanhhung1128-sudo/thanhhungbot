/** Ghi chú nhanh: tự động lưu vào localStorage sau mỗi lần gõ. */

import { $, debounce, formatClock, toast } from './utils.js';

const STORAGE_KEY = 'focus.notes.v1';

export function initNotes() {
  const input = $('#notes-input');
  if (!input) return;

  const status = $('#notes-status');
  const words = $('#notes-words');
  const clearButton = $('#notes-clear');

  let lastSavedAt = null;

  const read = () => {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  };

  const write = (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      lastSavedAt = new Date();
      updateStatus('saved');
      return true;
    } catch {
      updateStatus('error');
      return false;
    }
  };

  const updateMeta = () => {
    const text = input.value;
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
    words.textContent = `${wordCount} từ · ${text.length} ký tự`;
  };

  function updateStatus(state) {
    if (!status) return;

    if (state === 'typing') {
      status.textContent = 'Đang lưu…';
      status.className = 'text-[10px] text-mist-500';
      return;
    }

    if (state === 'error') {
      status.textContent = 'Không lưu được';
      status.className = 'text-[10px] text-red-300';
      return;
    }

    if (lastSavedAt) {
      status.textContent = `Đã lưu ${formatClock(lastSavedAt)}`;
      status.className = 'text-[10px] text-mint/80';
      return;
    }

    status.textContent = input.value.trim() ? 'Đã lưu' : 'Chưa có ghi chú';
    status.className = 'text-[10px] text-mist-700';
  }

  const saveNow = () => write(input.value);
  const saveDebounced = debounce(saveNow, 500);

  const initial = read();
  input.value = initial;
  updateMeta();
  updateStatus(initial.trim() ? 'saved' : 'idle');

  input.addEventListener('input', () => {
    updateMeta();
    updateStatus('typing');
    saveDebounced();
  });

  input.addEventListener('blur', saveNow);

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      if (event.target === input) {
        event.preventDefault();
        saveNow();
        toast('Đã lưu ghi chú.', 'success');
      }
    }
  });

  clearButton?.addEventListener('click', () => {
    if (!input.value.trim()) {
      toast('Không có gì để xoá.', 'info');
      return;
    }

    if (!window.confirm('Xoá toàn bộ ghi chú? Hành động này không thể hoàn tác.')) return;

    input.value = '';
    lastSavedAt = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* bỏ qua */
    }
    updateMeta();
    updateStatus('idle');
    toast('Đã xoá ghi chú.', 'success');
    input.focus();
  });
}
