'use strict';

/**
 * Quét thư mục ./music, chỉ lấy file .mp3 ở cấp đầu tiên.
 * Thời lượng đọc bằng music-metadata (thuần JavaScript, không cần ffprobe).
 */

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

const { config } = require('../config');
const { cleanTrackName, formatDuration } = require('./format');

/** Cache thời lượng theo đường dẫn + mtime + size để không parse lại mỗi lần /play. */
const durationCache = new Map();

/** music-metadata phiên bản mới là ESM nên phải import động trong dự án CommonJS. */
let metadataLibraryPromise = null;

function loadMetadataLibrary() {
  if (!metadataLibraryPromise) {
    metadataLibraryPromise = import('music-metadata').catch((error) => {
      console.warn(`[scanMusic] Không tải được music-metadata: ${error.message}`);
      return null;
    });
  }

  return metadataLibraryPromise;
}

/**
 * Đọc thời lượng (giây) của file MP3.
 * File hỏng → trả về 0 và hiển thị "--:--" trong menu.
 *
 * @param {string} filePath
 * @param {{ mtimeMs: number, size: number }} stat
 * @returns {Promise<number>}
 */
async function readDuration(filePath, stat) {
  const cacheKey = `${stat.mtimeMs}:${stat.size}`;
  const cached = durationCache.get(filePath);

  if (cached && cached.cacheKey === cacheKey) return cached.seconds;

  let seconds = 0;

  try {
    const metadata = await loadMetadataLibrary();

    if (metadata) {
      const parsed = await metadata.parseFile(filePath, { duration: true, skipCovers: true });
      seconds = Number(parsed.format?.duration) || 0;
    }
  } catch (error) {
    console.warn(`[scanMusic] Không đọc được metadata "${path.basename(filePath)}": ${error.message}`);
    seconds = 0;
  }

  durationCache.set(filePath, { cacheKey, seconds });
  return seconds;
}

/**
 * Chạy mapper song song có giới hạn để tránh mở quá nhiều file cùng lúc.
 *
 * @param {string[]} items
 * @param {number} limit
 * @param {(item: string) => Promise<any>} mapper
 * @returns {Promise<any[]>}
 */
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
 * Quét toàn bộ file .mp3 trong thư mục nhạc.
 *
 * @returns {Promise<{
 *   exists: boolean,
 *   folder: string,
 *   tracks: Array<{
 *     id: string,
 *     file: string,
 *     path: string,
 *     name: string,
 *     durationSeconds: number,
 *     durationLabel: string,
 *     size: number,
 *     modifiedAt: number
 *   }>
 * }>}
 */
async function scanMusic() {
  let entries;

  try {
    entries = await fs.readdir(config.musicDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { exists: false, folder: config.musicDir, tracks: [] };
    }

    throw error;
  }

  const fileNames = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .filter((entry) => path.extname(entry.name).toLowerCase() === '.mp3')
    .map((entry) => entry.name);

  const scanned = await mapLimit(fileNames, 4, async (fileName) => {
    const filePath = path.join(config.musicDir, fileName);

    let stat;

    try {
      stat = await fs.stat(filePath);
    } catch {
      return null;
    }

    const seconds = await readDuration(filePath, stat);

    return {
      id: crypto.createHash('sha1').update(fileName).digest('hex').slice(0, 12),
      file: fileName,
      path: filePath,
      name: cleanTrackName(fileName),
      durationSeconds: seconds,
      durationLabel: formatDuration(seconds),
      size: stat.size,
      modifiedAt: Math.round(stat.mtimeMs),
    };
  });

  const tracks = scanned
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true, sensitivity: 'base' }));

  return { exists: true, folder: config.musicDir, tracks };
}

module.exports = { scanMusic, readDuration };
