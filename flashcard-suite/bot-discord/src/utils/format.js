'use strict';

/**
 * Các hàm định dạng dùng chung: thời lượng, tên bài, cắt chuỗi.
 */

/**
 * Đổi số giây thành chuỗi "3:45" hoặc "1:02:05".
 * Không đọc được thời lượng → "--:--".
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatDuration(totalSeconds) {
  const seconds = Math.round(Number(totalSeconds) || 0);

  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;

  const mm = hours > 0 ? String(minutes).padStart(2, '0') : String(minutes);
  const ss = String(rest).padStart(2, '0');

  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Tên hiển thị của bài hát: bỏ đuôi file, đổi "_" thành dấu cách.
 * Ví dụ: "Lo-fi_Focus_-_Mua_Dem.mp3" → "Lo-fi Focus - Mua Dem".
 *
 * @param {string} fileName
 * @returns {string}
 */
function cleanTrackName(fileName) {
  const base = String(fileName || '').replace(/\.[^.]+$/, '');
  const cleaned = base.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

  return cleaned || 'Không tên';
}

/**
 * Cắt chuỗi an toàn theo giới hạn của Discord.
 *
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
function truncate(text, maxLength = 90) {
  const value = String(text ?? '');
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

/**
 * Escape ký tự markdown để tên file lạ không phá layout embed.
 *
 * @param {string} text
 * @returns {string}
 */
function escapeMarkdown(text) {
  return String(text ?? '').replace(/([*_`~\\>|])/g, '\\$1');
}

module.exports = {
  formatDuration,
  cleanTrackName,
  truncate,
  escapeMarkdown,
};
