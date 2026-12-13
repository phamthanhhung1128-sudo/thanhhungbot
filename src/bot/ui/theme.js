'use strict';

/** Nguyên liệu UI dùng chung: màu, đường kẻ, escape markdown, embed thông báo. */

const { EmbedBuilder } = require('discord.js');
const { config } = require('../../config');

const DIVIDER = '━'.repeat(20);

/** Cắt chuỗi an toàn theo giới hạn của Discord. */
function truncate(text, max = 100) {
  const value = String(text ?? '');
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1))}…`;
}

/** Escape ký tự markdown để tên bài lạ không phá layout embed. */
function escapeMarkdown(text) {
  return String(text ?? '').replace(/([*_`~\\>|])/g, '\\$1');
}

function escapeInline(text) {
  return String(text ?? '').replace(/`/g, "'");
}

function mentionUser(userId) {
  return userId ? `<@${userId}>` : 'Không rõ';
}

function baseEmbed(color = config.colors.primary) {
  return new EmbedBuilder().setColor(color).setFooter({ text: config.brand.tagline });
}

function successEmbed(title, description) {
  return baseEmbed(config.colors.success).setTitle(`✅ ${title}`).setDescription(description || null);
}

function errorEmbed(title, description) {
  return baseEmbed(config.colors.danger).setTitle(`⚠️ ${title}`).setDescription(description || null);
}

function infoEmbed(title, description) {
  return baseEmbed(config.colors.primary).setTitle(title).setDescription(description || null);
}

/** Embed thông báo gọn: icon + tiêu đề + mô tả + footer tuỳ chọn. */
function noticeEmbed({ tone = 'info', title, description, footer }) {
  const colors = {
    info: config.colors.primary,
    success: config.colors.success,
    warning: config.colors.warning,
    danger: config.colors.danger,
    muted: config.colors.base,
  };
  const icons = { info: '🎧', success: '✅', warning: '⚠️', danger: '⛔', muted: '💤' };

  const embed = baseEmbed(colors[tone] ?? config.colors.primary)
    .setTitle(`${icons[tone] ?? '🎧'} ${title}`)
    .setDescription(description || null);

  if (footer) embed.setFooter({ text: footer });
  return embed;
}

/** Thanh tiến trình dạng ▬▬🔘▬▬ cho embed nowplaying. */
function progressBar(positionMs, durationMs, size = 16) {
  const ratio = durationMs > 0 ? Math.min(1, Math.max(0, positionMs / durationMs)) : 0;
  const index = Math.min(size - 1, Math.max(0, Math.floor(ratio * size)));
  return Array.from({ length: size }, (_, i) => (i === index ? '🔘' : '▬')).join('');
}

module.exports = {
  DIVIDER,
  progressBar,
  truncate,
  escapeMarkdown,
  escapeInline,
  mentionUser,
  baseEmbed,
  successEmbed,
  errorEmbed,
  infoEmbed,
  noticeEmbed,
};
