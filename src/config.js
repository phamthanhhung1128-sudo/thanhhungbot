'use strict';

/**
 * Cấu hình trung tâm cho cả Discord Bot và Web App.
 * Đọc biến môi trường từ file .env (nếu có).
 */

const fs = require('node:fs');
const path = require('node:path');

require('dotenv').config({ quiet: true });

const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Tìm ffmpeg theo thứ tự ưu tiên:
 *  1. FFMPEG_PATH trong .env (người dùng chỉ định)
 *  2. Binary đi kèm package `ffmpeg-static` (không cần cài ffmpeg hệ thống)
 *  3. `ffmpeg` trong PATH của hệ điều hành
 */
function resolveFfmpegPath() {
  const fromEnv = (process.env.FFMPEG_PATH || '').trim();
  if (fromEnv) {
    return { path: fromEnv, source: 'FFMPEG_PATH' };
  }

  try {
    const ffmpegStatic = require('ffmpeg-static');
    if (typeof ffmpegStatic === 'string' && fs.existsSync(ffmpegStatic)) {
      return { path: ffmpegStatic, source: 'ffmpeg-static' };
    }
  } catch {
    // package chưa cài hoặc chưa tải binary — bỏ qua
  }

  return { path: 'ffmpeg', source: 'system PATH' };
}

function parseExtensions(raw) {
  const list = String(raw || '.mp3')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .map((item) => (item.startsWith('.') ? item : `.${item}`));

  return [...new Set(list.length ? list : ['.mp3'])];
}

const ffmpeg = resolveFfmpegPath();

const config = {
  rootDir: ROOT_DIR,

  token: (process.env.DISCORD_TOKEN || '').trim(),
  clientId: (process.env.CLIENT_ID || '').trim(),
  guildId: (process.env.GUILD_ID || '').trim(),

  prefix: (process.env.PREFIX || 'h').trim().toLowerCase() || 'h',
  port: Number.parseInt(process.env.PORT, 10) || 3000,
  autoDeploy: String(process.env.AUTO_DEPLOY || 'true').toLowerCase() !== 'false',

  musicDir: path.resolve(ROOT_DIR, (process.env.MUSIC_DIR || 'music').trim()),
  musicExtensions: parseExtensions(process.env.MUSIC_EXTENSIONS),

  publicUrl: (process.env.PUBLIC_URL || `http://localhost:${Number.parseInt(process.env.PORT, 10) || 3000}`).replace(/\/$/, ''),

  ffmpegPath: ffmpeg.path,
  ffmpegSource: ffmpeg.source,

  /** Bảng màu dùng chung cho toàn bộ Embed của bot. */
  colors: {
    base: 0x2b2d31,
    primary: 0x5865f2,
    accent: 0x8b93ff,
    success: 0x57f287,
    warning: 0xfee75c,
    danger: 0xed4245,
    muted: 0x4e5058,
  },

  brand: {
    name: 'ThanhHung Bot',
    tagline: 'Thư viện nhạc nội bộ · Góc học tập',
    webName: 'Focus Studio',
  },

  /** Giới hạn UI Discord. */
  limits: {
    selectOptions: 25,
    queuePreview: 5,
    idleLeaveMs: 60_000,
    panelUpdateDelayMs: 350,
  },
};

/**
 * Kiểm tra cấu hình bắt buộc trước khi khởi động bot.
 * @returns {string[]} danh sách lỗi (rỗng nếu hợp lệ)
 */
function validateBotConfig() {
  const errors = [];
  if (!config.token) errors.push('Thiếu DISCORD_TOKEN trong file .env');
  if (!config.clientId) errors.push('Thiếu CLIENT_ID trong file .env');
  return errors;
}

module.exports = { config, validateBotConfig };
