'use strict';

/**
 * Cấu hình trung tâm của bot.
 * Đọc biến môi trường từ file .env, không hardcode token.
 */

const path = require('node:path');

require('dotenv').config({ quiet: true });

const ROOT_DIR = path.resolve(__dirname, '..');
const PREFIX = (process.env.PREFIX || 'h').trim().toLowerCase() || 'h';

const config = {
  rootDir: ROOT_DIR,

  token: (process.env.DISCORD_TOKEN || '').trim(),
  clientId: (process.env.CLIENT_ID || '').trim(),
  guildId: (process.env.GUILD_ID || '').trim(),

  prefix: PREFIX,
  musicDir: path.resolve(ROOT_DIR, (process.env.MUSIC_DIR || 'music').trim()),

  /** Một biến màu dùng thống nhất cho toàn bộ embed. */
  colors: {
    primary: 0x2ecc71,
    warning: 0xfee75c,
    danger: 0xed4245,
    neutral: 0x2b2d31,
  },

  /** Discord giới hạn 25 option cho mỗi StringSelectMenu. */
  pageSize: 25,

  /** Tên bài hiển thị tối đa 90 ký tự theo yêu cầu. */
  maxTrackNameLength: 90,

  /** Chờ 5 phút sau khi hết hàng đợi rồi mới rời kênh. */
  idleLeaveMs: 5 * 60 * 1000,

  /** Menu chọn bài hết hạn sau 15 phút để tránh giữ dữ liệu vô hạn. */
  menuTtlMs: 15 * 60 * 1000,
};

/**
 * Kiểm tra cấu hình bắt buộc trước khi login.
 * @returns {string[]} danh sách lỗi, rỗng nghĩa là hợp lệ.
 */
function validateConfig() {
  const errors = [];

  if (!config.token) {
    errors.push('Thiếu DISCORD_TOKEN trong file .env (lấy tại Discord Developer Portal → Bot → Reset Token).');
  }

  return errors;
}

module.exports = { config, validateConfig };
