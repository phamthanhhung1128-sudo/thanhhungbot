'use strict';

/**
 * Thư viện nhạc dùng chung cho Discord Bot và Web App.
 * Quét thư mục `./music`, đọc metadata (ID3) và cache lại để tránh I/O lặp.
 */

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const crypto = require('node:crypto');

const { config } = require('../config');
const logger = require('./logger').createLogger('library');

const collator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });

const MIME_BY_EXT = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.mp4': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.aac': 'audio/aac',
  '.webm': 'audio/webm',
};

/** Cache danh sách (ngắn) + cache metadata theo file/mtime. */
const state = {
  listCache: null,
  listCacheAt: 0,
  listTtlMs: 3000,
  metadata: new Map(), // absolutePath -> { key, data }
  metadataLoader: null,
  scanning: null,
};

function idFor(relativeFile) {
  return crypto.createHash('sha1').update(relativeFile).digest('hex').slice(0, 12);
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function stripExtension(fileName) {
  return fileName.replace(/\.[^.]+$/, '');
}

/**
 * Đoán tên bài / nghệ sĩ từ tên file: "Artist - Title.mp3".
 */
function guessFromFileName(fileName) {
  const base = stripExtension(fileName).replace(/_/g, ' ').trim();
  const parts = base.split(/\s+-\s+/);

  if (parts.length >= 2) {
    const artist = parts.shift().trim();
    const title = parts.join(' - ').trim();
    return { title: title || base, artist: artist || 'Khuyết danh' };
  }

  return { title: base || fileName, artist: 'Khuyết danh' };
}

function formatDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '--:--';
  const seconds = Math.round(totalSeconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function mimeFor(file) {
  return MIME_BY_EXT[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

/** Duyệt đệ quy, bỏ qua thư mục ẩn. */
async function walk(dir, acc = []) {
  let entries;
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fsp.mkdir(dir, { recursive: true }).catch(() => {});
      return acc;
    }
    throw error;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await walk(full, acc);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (config.musicExtensions.includes(ext)) acc.push(full);
    }
  }

  return acc;
}

/** Load music-metadata một lần duy nhất (package ESM → dynamic import). */
async function loadMetadataParser() {
  if (!state.metadataLoader) {
    state.metadataLoader = import('music-metadata').catch((error) => {
      logger.warn('Không tải được music-metadata — dùng tên file thay cho ID3.', error.message);
      return null;
    });
  }
  return state.metadataLoader;
}

async function readTags(filePath) {
  const parser = await loadMetadataParser();
  if (!parser) return null;

  try {
    const parsed = await parser.parseFile(filePath, { duration: true, skipCovers: true });
    const common = parsed.common || {};
    const format = parsed.format || {};

    return {
      title: typeof common.title === 'string' ? common.title.trim() : '',
      artist: typeof common.artist === 'string' ? common.artist.trim() : '',
      album: typeof common.album === 'string' ? common.album.trim() : '',
      duration: Number.isFinite(format.duration) ? format.duration : 0,
      bitrate: Number.isFinite(format.bitrate) ? format.bitrate : 0,
    };
  } catch (error) {
    logger.debug(`Không đọc được metadata: ${path.basename(filePath)} — ${error.message}`);
    return null;
  }
}

function buildTrack(filePath, relativeFile, stat) {
  const fileName = path.basename(filePath);
  const guessed = guessFromFileName(fileName);
  const id = idFor(relativeFile);

  return {
    id,
    file: toPosix(relativeFile),
    name: fileName,
    path: filePath,
    title: guessed.title,
    artist: guessed.artist,
    album: '',
    duration: 0,
    formattedDuration: '--:--',
    size: stat.size,
    mtimeMs: Math.round(stat.mtimeMs),
    mime: mimeFor(filePath),
    streamUrl: `/api/music/${id}/stream`,
  };
}

async function enrichTrack(track) {
  const key = `${track.size}:${track.mtimeMs}`;
  const cached = state.metadata.get(track.path);

  if (cached && cached.key === key) {
    return { ...track, ...cached.data };
  }

  const tags = await readTags(track.path);
  const data = {
    title: (tags && tags.title) || track.title,
    artist: (tags && tags.artist) || track.artist,
    album: (tags && tags.album) || '',
    duration: (tags && tags.duration) || 0,
    bitrate: (tags && tags.bitrate) || 0,
  };

  data.formattedDuration = formatDuration(data.duration);
  state.metadata.set(track.path, { key, data });

  return { ...track, ...data };
}

/** Chạy song song có giới hạn (tránh mở quá nhiều file cùng lúc). */
async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await mapper(items[index], index);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}

/**
 * Quét thư mục nhạc.
 * @param {{ fresh?: boolean }} options fresh = true để bỏ cache danh sách
 * @returns {Promise<Array>} danh sách track đã sắp xếp theo tên
 */
async function listTracks({ fresh = false } = {}) {
  const now = Date.now();
  if (!fresh && state.listCache && now - state.listCacheAt < state.listTtlMs) {
    return state.listCache;
  }

  if (state.scanning) return state.scanning;

  state.scanning = (async () => {
    const files = await walk(config.musicDir);

    const entries = await Promise.all(
      files.map(async (filePath) => {
        try {
          const stat = await fsp.stat(filePath);
          const relativeFile = path.relative(config.musicDir, filePath);
          return buildTrack(filePath, relativeFile, stat);
        } catch (error) {
          logger.debug(`Bỏ qua file lỗi: ${filePath} — ${error.message}`);
          return null;
        }
      }),
    );

    const baseTracks = entries.filter(Boolean);
    const enriched = await mapLimit(baseTracks, 8, enrichTrack);

    enriched.sort((a, b) => collator.compare(a.title, b.title));

    state.listCache = enriched;
    state.listCacheAt = Date.now();

    logger.info(`Đã quét thư viện: ${enriched.length} bài trong ${toPosix(path.relative(config.rootDir, config.musicDir))}/`);
    return enriched;
  })();

  try {
    return await state.scanning;
  } finally {
    state.scanning = null;
  }
}

async function getTrackById(id) {
  if (!id) return null;
  const tracks = await listTracks();
  return tracks.find((track) => track.id === id) || null;
}

/**
 * Tìm bài theo id, tên file hoặc từ khoá trong tên bài / nghệ sĩ.
 */
async function findTrack(query) {
  if (!query) return null;
  const needle = String(query).trim().toLowerCase();
  if (!needle) return null;

  const tracks = await listTracks();
  const byId = tracks.find((track) => track.id === needle);
  if (byId) return byId;

  const byFile = tracks.find((track) => track.file.toLowerCase() === needle);
  if (byFile) return byFile;

  return (
    tracks.find((track) => track.title.toLowerCase() === needle) ||
    tracks.find((track) => `${track.artist} - ${track.title}`.toLowerCase().includes(needle)) ||
    tracks.find((track) => track.title.toLowerCase().includes(needle)) ||
    null
  );
}

/** Xoá cache (dùng cho nút "quét lại" trên web hoặc khi thêm nhạc). */
function invalidate() {
  state.listCache = null;
  state.listCacheAt = 0;
}

module.exports = {
  listTracks,
  getTrackById,
  findTrack,
  invalidate,
  formatDuration,
  mimeFor,
  guessFromFileName,
};
