'use strict';

/**
 * Xử lý tương tác trên "Phòng nhạc": dropdown chọn bài, nút điều khiển, phân trang.
 */

const { MessageFlags } = require('discord.js');
const logger = require('../../lib/logger').createLogger('panel');
const panelUI = require('../ui/panel');
const library = require('../../lib/library');

function ephemeral(content, extra = {}) {
  return { content, flags: MessageFlags.Ephemeral, ...extra };
}

function getPlayer(interaction, client) {
  return client.music.get(interaction.guildId);
}

async function replyClosed(interaction, reason = 'Phòng nhạc đã đóng.') {
  await interaction.reply(
    ephemeral(`💤 ${reason}\nDùng \`/play\` hoặc \`hplay\` để mở lại phòng nhạc.`),
  );
}

/**
 * Người dùng phải ở cùng kênh thoại với bot để điều khiển.
 */
function inSameVoice(interaction, player, { allowStop = false } = {}) {
  const memberChannel = interaction.member?.voice?.channel;
  const botChannel = player.voiceChannel;

  if (allowStop) return true;
  if (!botChannel) return false;
  return Boolean(memberChannel && memberChannel.id === botChannel.id);
}

async function ensureAllowed(interaction, player, options) {
  if (inSameVoice(interaction, player, options)) return true;

  await interaction.reply(
    ephemeral('🔊 Bạn cần vào cùng kênh thoại với bot để điều khiển nhạc.'),
  );
  return false;
}

/* ─────────────────────────  Select menu  ───────────────────────── */

async function handleSelect(interaction, client) {
  const player = getPlayer(interaction, client);
  if (!player) return replyClosed(interaction);
  if (!(await ensureAllowed(interaction, player))) return;

  const value = interaction.values?.[0] || '';
  const trackId = value.startsWith('track:') ? value.slice('track:'.length) : value;

  const track = player.tracks.find((item) => item.id === trackId) || (await library.getTrackById(trackId));
  if (!track) {
    return interaction.reply(
      ephemeral('⚠️ Không tìm thấy bài này nữa. Có thể file đã bị xoá hoặc đổi tên — hãy mở lại menu.'),
    );
  }

  const wasIdle = !player.current;
  const result = player.addToQueue(track, interaction.user.id);

  await interaction.deferUpdate();

  const panelUpdated = await player.updatePanel();
  if (!panelUpdated) {
    await player.sendPanel(interaction.channel).catch(() => {});
  }

  const note = wasIdle
    ? `▶️ Đang phát **${track.title}** · ${track.formattedDuration}`
    : `➕ Đã thêm **${track.title}** vào hàng đợi — vị trí #${result.position}`;

  await interaction.followUp(ephemeral(note)).catch(() => {});
}

/* ─────────────────────────  Buttons  ───────────────────────── */

async function handleButton(interaction, client) {
  const player = getPlayer(interaction, client);
  const [, action, sub] = interaction.customId.split(':');

  if (!player) return replyClosed(interaction);

  if (action === 'stop') {
    client.music.destroy(interaction.guildId, 'Đã dừng và rời kênh thoại.');
    return interaction.reply(ephemeral('⏹️ Đã dừng phát nhạc và rời kênh thoại. Hẹn gặp lại!'));
  }

  if (!(await ensureAllowed(interaction, player))) return;

  try {
    switch (action) {
      case 'pause': {
        const result = player.togglePause();
        if (!result.ok) {
          return interaction.reply(ephemeral('💤 Chưa có bài nào đang phát.'));
        }
        return interaction.update(panelUI.buildPanelPayload(player));
      }

      case 'skip': {
        const result = player.skip();
        if (!result.ok) {
          return interaction.reply(ephemeral('📭 Hàng đợi đang trống, không có bài nào để bỏ qua.'));
        }
        return interaction.update(panelUI.buildPanelPayload(player));
      }

      case 'loop': {
        player.cycleLoop();
        return interaction.update(panelUI.buildPanelPayload(player));
      }

      case 'page': {
        if (sub === 'info') {
          return interaction.reply(ephemeral(`📄 Trang ${player.page + 1}/${panelUI.totalPages(player)}`));
        }

        const currentPage = player.page;
        player.setPage(sub === 'next' ? currentPage + 1 : currentPage - 1);
        return interaction.update(panelUI.buildPanelPayload(player));
      }

      default:
        return interaction.reply(ephemeral('❓ Nút này không còn được hỗ trợ.'));
    }
  } catch (error) {
    logger.error(`Lỗi xử lý nút music:${action}:`, error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction
        .reply(ephemeral('⚠️ Có lỗi xảy ra khi xử lý thao tác. Thử lại nhé!'))
        .catch(() => {});
    }
  }
}

/* ─────────────────────────  Help menu  ───────────────────────── */

module.exports = { handleSelect, handleButton, getPlayer, inSameVoice };
