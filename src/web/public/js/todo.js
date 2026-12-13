/** To-do list: thêm / hoàn thành / sửa / xoá, lọc, lưu localStorage. */

import { $, $$, escapeHtml, storage, toast, uid } from './utils.js';

const STORAGE_KEY = 'focus.todos.v1';

let items = [];
let filter = 'all';
let els = null;

function save() {
  storage.set(STORAGE_KEY, items);
}

function sanitize(raw) {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((item) => item && typeof item.text === 'string' && item.text.trim())
    .slice(0, 500)
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : uid(),
      text: item.text.trim().slice(0, 180),
      done: Boolean(item.done),
      createdAt: Number(item.createdAt) || Date.now(),
    }));
}

function visibleItems() {
  if (filter === 'active') return items.filter((item) => !item.done);
  if (filter === 'done') return items.filter((item) => item.done);
  return items;
}

function render() {
  if (!els) return;

  const list = els.list;
  const visible = visibleItems();
  const doneCount = items.filter((item) => item.done).length;

  list.innerHTML = visible
    .map(
      (item) => `
        <li class="todo-item group flex items-start gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-3 transition duration-150 hover:border-white/10 hover:bg-white/[0.035] ${item.done ? 'is-done' : ''}" data-id="${item.id}">
          <button type="button" class="todo-check mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${
            item.done ? 'border-mint/70 bg-mint/15 text-mint' : 'border-white/20 text-transparent hover:border-mint/60 hover:text-mint/70'
          }" data-action="toggle" aria-label="${item.done ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}" aria-pressed="${item.done}">
            <svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><use href="#i-check" /></svg>
          </button>

          <p class="todo-text min-w-0 flex-1 break-words text-[13px] leading-relaxed text-mist-100" data-action="edit" title="Nháy đúp để sửa">${escapeHtml(item.text)}</p>

          <button type="button" class="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg text-mist-700 opacity-50 transition hover:bg-red-500/10 hover:text-red-300 hover:opacity-100 group-hover:opacity-100" data-action="delete" aria-label="Xoá việc">
            <svg viewBox="0 0 24 24" class="h-3.5 w-3.5"><use href="#i-trash" /></svg>
          </button>
        </li>
      `,
    )
    .join('');

  els.empty.classList.toggle('hidden', visible.length !== 0);
  els.empty.querySelector('p').textContent =
    items.length === 0 ? 'Chưa có việc nào' : 'Không có việc nào trong mục này';
  els.empty.querySelectorAll('p')[1].textContent =
    items.length === 0
      ? 'Thêm việc đầu tiên để bắt đầu một ngày tập trung.'
      : 'Thử đổi bộ lọc hoặc thêm việc mới.';

  els.count.textContent = `${items.length} việc`;
  els.progress.style.width = items.length ? `${(doneCount / items.length) * 100}%` : '0%';
  els.progressLabel.textContent = `${doneCount}/${items.length}`;

  els.clearDone.disabled = doneCount === 0;
  els.clearDone.classList.toggle('opacity-40', doneCount === 0);
}

function addItem(text) {
  const value = text.trim();
  if (!value) {
    toast('Nhập nội dung việc cần làm trước đã.', 'error');
    return;
  }

  items.unshift({ id: uid(), text: value.slice(0, 180), done: false, createdAt: Date.now() });
  save();
  filter = 'all';
  syncFilterButtons();
  render();
}

function toggleItem(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) return;
  item.done = !item.done;
  save();
  render();
}

function deleteItem(id) {
  const removed = items.find((entry) => entry.id === id);
  items = items.filter((entry) => entry.id !== id);
  save();
  render();
  if (removed) toast('Đã xoá một việc.', 'info');
}

function startEdit(id) {
  const item = items.find((entry) => entry.id === id);
  const row = els.list.querySelector(`[data-id="${id}"]`);
  if (!item || !row) return;

  const textEl = row.querySelector('.todo-text');
  if (!textEl || row.querySelector('input[data-edit]')) return;

  const input = document.createElement('input');
  input.dataset.edit = 'true';
  input.value = item.text;
  input.maxLength = 180;
  input.className =
    'w-full rounded-lg border border-accent/40 bg-black/40 px-2 py-1 text-[13px] text-white focus:outline-none focus:ring-2 focus:ring-accent/20';

  textEl.replaceWith(input);
  input.focus();
  input.select();

  let finished = false;
  const finish = (commit) => {
    if (finished) return;
    finished = true;

    if (commit) {
      const value = input.value.trim();
      if (value) item.text = value.slice(0, 180);
    }

    save();
    render();
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') finish(true);
    if (event.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));
}

function syncFilterButtons() {
  $$('[data-filter]').forEach((button) => {
    button.classList.toggle('chip-active', button.dataset.filter === filter);
  });
}

export function initTodo() {
  const list = $('#todo-list');
  if (!list) return;

  els = {
    list,
    form: $('#todo-form'),
    input: $('#todo-input'),
    empty: $('#todo-empty'),
    count: $('#todo-count'),
    progress: $('#todo-progress'),
    progressLabel: $('#todo-progress-label'),
    clearDone: $('#todo-clear-done'),
  };

  items = sanitize(storage.get(STORAGE_KEY, []));

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    addItem(els.input.value);
    els.input.value = '';
    els.input.focus();
  });

  els.list.addEventListener('click', (event) => {
    const actionEl = event.target.closest('[data-action]');
    const row = event.target.closest('[data-id]');
    if (!actionEl || !row) return;

    const { action } = actionEl.dataset;
    const id = row.dataset.id;

    if (action === 'toggle') toggleItem(id);
    if (action === 'delete') deleteItem(id);
  });

  els.list.addEventListener('dblclick', (event) => {
    const textEl = event.target.closest('.todo-text');
    const row = event.target.closest('[data-id]');
    if (textEl && row) startEdit(row.dataset.id);
  });

  $$('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      syncFilterButtons();
      render();
    });
  });

  els.clearDone.addEventListener('click', () => {
    const done = items.filter((item) => item.done);
    if (!done.length) return;

    items = items.filter((item) => !item.done);
    save();
    render();
    toast(`Đã xoá ${done.length} việc hoàn thành.`, 'success');
  });

  syncFilterButtons();
  render();
}
