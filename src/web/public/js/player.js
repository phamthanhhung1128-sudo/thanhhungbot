/** Trình phát nhạc học tập, dùng chung thư viện ./music với Discord bot. */

import { $, clamp, escapeHtml, formatTime, setIcon, setRangeProgress, storage, toast } from './utils.js';

const STORAGE_KEY = 'focus.player.v1';
const REPEAT_ORDER = ['off', 'all', 'one'];
const REPEAT_LABEL = { off: 'Tắt lặp', all: 'Lặp cả danh sách', one: 'Lặp một bài' };

export function initPlayer() {
  const els = {
    count: $('#music-count'),
    refresh: $('#music-refresh'),
    disc: $('#music-disc'),
    label: $('#music-label'),
    title: $('#music-title'),
    artist: $('#music-artist'),
    seek: $('#music-seek'),
    current: $('#music-current-time'),
    duration: $('#music-duration'),
    shuffle: $('#music-shuffle'),
    prev: $('#music-prev'),
    play: $('#music-play'),
    playIcon: $('#music-play-icon'),
    next: $('#music-next'),
    repeat: $('#music-repeat'),
    repeatIcon: $('#music-repeat-icon'),
    volume: $('#music-volume'),
    volumeLabel: $('#music-volume-label'),
    search: $('#music-search'),
    list: $('#music-list'),
    empty: $('#music-empty'),
  };

  if (!els.list) return;

  const saved = storage.get(STORAGE_KEY, {}) || {};
  const audio = new Audio();
  audio.preload = 'metadata';

  let tracks = [];
  let currentIndex = -1;
  let query = '';
  let dragging = false;
  let errorSkipTimer = null;

  let repeat = REPEAT_ORDER.includes(saved.repeat) ? saved.repeat : 'off';
  let shuffle = Boolean(saved.shuffle);

  audio.volume = clamp(Number(saved.volume) || 0.7, 0, 1);

  const persist = () => storage.set(STORAGE_KEY, { volume: audio.volume, repeat, shuffle });
  const currentTrack = () => tracks[currentIndex] || null;

  function durationOfCurrent() {
    if (Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
    const track = currentTrack();
    return track && Number.isFinite(track.duration) ? track.duration : 0;
  }

  /* ── render ─────────────────────────────────────────────── */

  function renderVolume() {
    const percent = Math.round(audio.volume * 100);
    els.volume.value = String(percent);
    els.volumeLabel.textContent = `${percent}%`;
    setRangeProgress(els.volume, percent / 100);
  }

  function renderRepeat() {
    setIcon(els.repeatIcon, repeat === 'one' ? 'i-repeat-one' : 'i-repeat');
    els.repeat.classList.toggle('is-active', repeat !== 'off');
    els.repeat.title = REPEAT_LABEL[repeat];
    els.repeat.setAttribute('aria-label', REPEAT_LABEL[repeat]);
  }

  function renderShuffle() {
    els.shuffle.classList.toggle('is-active', shuffle);
    els.shuffle.setAttribute('aria-pressed', String(shuffle));
  }

  function renderList() {
    const filtered = tracks
      .map((track, index) => ({ track, index }))
      .filter(({ track }) => {
        if (!query) return true;
        return `${track.title} ${track.artist} ${track.file}`.toLowerCase().includes(query);
      });

    if (!tracks.length) {
      els.list.innerHTML = '';
      els.empty.classList.remove('hidden');
      return;
    }

    els.empty.classList.add('hidden');

    if (!filtered.length) {
      els.list.innerHTML = `<li class="px-3 py-6 text-center text-[11px] leading-relaxed text-mist-700">Không tìm thấy bài nào khớp với<br /><span class="text-mist-500">“${escapeHtml(query)}”</span></li>`;
      return;
    }

    els.list.innerHTML = filtered
      .map(({ track, index }) => {
        const active = index === currentIndex;
        const duration = track.formattedDuration || formatTime(track.duration);

        return `
          <li>
            <button type="button" class="music-row ${
              active ? 'bg-accent/10 ring-1 ring-inset ring-accent/25' : 'hover:bg-white/[0.04]'
            }" data-index="${index}" aria-label="Phát ${escapeHtml(track.title)}">
              <span class="grid w-5 shrink-0 place-items-center">
                ${
                  active
                    ? '<span class="eq text-accent"><span style="height:55%"></span><span style="height:100%"></span><span style="height:75%"></span></span>'
                    : `<span class="font-mono text-[10px] text-mist-700">${String(index + 1).padStart(2, '0')}</span>`
                }
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[12.5px] ${active ? 'text-white' : 'text-mist-300'}">${escapeHtml(track.title)}</span>
                <span class="mt-0.5 block truncate text-[10.5px] text-mist-700">${escapeHtml(track.artist)}</span>
              </span>
              <span class="shrink-0 font-mono text-[10px] text-mist-700">${escapeHtml(duration)}</span>
            </button>
          </li>
        `;
      })
      .join('');
  }

  function updateNowPlaying() {
    const track = currentTrack();
    const playing = Boolean(track) && !audio.paused;

    setIcon(els.playIcon, playing ? 'i-pause' : 'i-play');
    els.disc.classList.toggle('is-playing', playing);
    els.play.setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát nhạc');

    els.label.textContent = track ? (playing ? 'Đang phát' : 'Đang tạm dừng') : 'Sẵn sàng';
    els.title.textContent = track ? track.title : 'Chưa chọn bài';
    els.artist.textContent = track
      ? `${track.artist}${track.album ? ` · ${track.album}` : ''}`
      : 'Chọn một bài trong danh sách';

    if (!track) {
      els.current.textContent = '0:00';
      els.duration.textContent = '0:00';
      els.seek.value = '0';
      setRangeProgress(els.seek, 0);
    }

    if ('mediaSession' in navigator && track) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album || 'Focus Studio',
        });
      } catch {
        /* MediaMetadata không được hỗ trợ */
      }
    }
  }

  /* ── phát nhạc ──────────────────────────────────────────── */

  function playIndex(index, { autoplay = true } = {}) {
    if (!tracks.length) return;

    const safeIndex = ((index % tracks.length) + tracks.length) % tracks.length;
    const track = tracks[safeIndex];
    if (!track) return;

    currentIndex = safeIndex;
    audio.src = track.url;
    audio.load();

    if (autoplay) {
      audio.play().catch((error) => {
        console.warn('[player]', error);
        toast('Không phát được bài này. Kiểm tra file trong ./music.', 'error');
      });
    }

    updateNowPlaying();
    renderList();
  }

  function togglePlayback() {
    if (!tracks.length) {
      toast('Thư viện đang trống. Thả file .mp3 vào ./music rồi bấm quét lại.', 'error');
      return;
    }

    if (currentIndex === -1) {
      playIndex(0);
      return;
    }

    if (audio.paused) {
      audio.play().catch(() => toast('Không phát được bài này.', 'error'));
    } else {
      audio.pause();
    }
  }

  function nextTrack(manual = true) {
    if (!tracks.length) return;

    if (repeat === 'one' && !manual) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }

    let nextIndex;

    if (shuffle && tracks.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * tracks.length);
      } while (nextIndex === currentIndex);
    } else {
      nextIndex = (Math.max(currentIndex, 0) + 1) % tracks.length;
    }

    playIndex(nextIndex);
  }

  function prevTrack() {
    if (!tracks.length) return;

    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }

    let prevIndex;

    if (shuffle && tracks.length > 1) {
      do {
        prevIndex = Math.floor(Math.random() * tracks.length);
      } while (prevIndex === currentIndex);
    } else {
      prevIndex = (Math.max(currentIndex, 0) - 1 + tracks.length) % tracks.length;
    }

    playIndex(prevIndex);
  }

  /* ── thư viện ───────────────────────────────────────────── */

  async function loadLibrary(force = false) {
    const icon = els.refresh.querySelector('svg');
    icon?.classList.add('animate-spin');
    els.refresh.disabled = true;

    try {
      const response = await fetch(`/api/music${force ? '?refresh=1' : ''}`, {
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      tracks = Array.isArray(data.tracks) ? data.tracks : [];

      if (currentIndex >= tracks.length) currentIndex = -1;

      els.count.textContent = String(tracks.length);
      renderList();
      updateNowPlaying();

      if (force) toast(`Đã quét lại thư viện: ${tracks.length} bài.`, 'success');
      return data;
    } catch (error) {
      console.error('[player]', error);
      toast('Không tải được thư viện nhạc. Kiểm tra server đang chạy.', 'error');
      return null;
    } finally {
      icon?.classList.remove('animate-spin');
      els.refresh.disabled = false;
    }
  }

  /* ── sự kiện audio ──────────────────────────────────────── */

  audio.addEventListener('play', () => {
    updateNowPlaying();
    renderList();
  });

  audio.addEventListener('pause', () => {
    updateNowPlaying();
  });

  audio.addEventListener('timeupdate', () => {
    const duration = durationOfCurrent();
    const ratio = duration > 0 ? clamp(audio.currentTime / duration, 0, 1) : 0;

    if (!dragging) {
      els.seek.value = String(Math.round(ratio * 1000));
      setRangeProgress(els.seek, ratio);
    }

    els.current.textContent = formatTime(audio.currentTime);
    els.duration.textContent = formatTime(duration);
  });

  audio.addEventListener('loadedmetadata', () => {
    els.duration.textContent = formatTime(durationOfCurrent());
  });

  audio.addEventListener('ended', () => {
    if (repeat === 'one') {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }

    const isLast = !shuffle && currentIndex === tracks.length - 1;

    if (isLast && repeat !== 'all') {
      updateNowPlaying();
      els.seek.value = '1000';
      setRangeProgress(els.seek, 1);
      els.current.textContent = formatTime(durationOfCurrent());
      return;
    }

    nextTrack(false);
  });

  audio.addEventListener('error', () => {
    if (!audio.src || audio.error?.code === 4) return;

    clearTimeout(errorSkipTimer);
    toast('File nhạc bị lỗi hoặc không tồn tại. Đang thử bài khác…', 'error');

    errorSkipTimer = setTimeout(() => {
      if (tracks.length > 1) nextTrack(false);
    }, 1200);
  });

  /* ── binding UI ─────────────────────────────────────────── */

  els.play.addEventListener('click', togglePlayback);
  els.next.addEventListener('click', () => nextTrack(true));
  els.prev.addEventListener('click', prevTrack);
  els.refresh.addEventListener('click', () => loadLibrary(true));

  els.shuffle.addEventListener('click', () => {
    shuffle = !shuffle;
    renderShuffle();
    persist();
    toast(shuffle ? 'Đã bật phát ngẫu nhiên.' : 'Đã tắt phát ngẫu nhiên.', 'info');
  });

  els.repeat.addEventListener('click', () => {
    repeat = REPEAT_ORDER[(REPEAT_ORDER.indexOf(repeat) + 1) % REPEAT_ORDER.length];
    renderRepeat();
    persist();
    toast(REPEAT_LABEL[repeat], 'info');
  });

  els.volume.addEventListener('input', () => {
    audio.volume = clamp(Number(els.volume.value) / 100, 0, 1);
    renderVolume();
    persist();
  });

  els.seek.addEventListener('input', () => {
    dragging = true;
    const ratio = Number(els.seek.value) / 1000;
    setRangeProgress(els.seek, ratio);
    els.current.textContent = formatTime(ratio * durationOfCurrent());
  });

  els.seek.addEventListener('change', () => {
    const duration = durationOfCurrent();
    const ratio = Number(els.seek.value) / 1000;

    if (duration > 0) {
      try {
        audio.currentTime = ratio * duration;
      } catch {
        /* bỏ qua */
      }
    }

    dragging = false;
  });

  els.list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-index]');
    if (!button) return;

    const index = Number(button.dataset.index);
    if (!Number.isFinite(index)) return;

    if (index === currentIndex) {
      togglePlayback();
      return;
    }

    playIndex(index);
  });

  els.search.addEventListener('input', () => {
    query = els.search.value.trim().toLowerCase();
    renderList();
  });

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack(true));
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
    } catch {
      /* trình duyệt không hỗ trợ */
    }
  }

  renderVolume();
  renderRepeat();
  renderShuffle();
  renderList();
  loadLibrary(false);
}
