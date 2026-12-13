'use strict';

/**
 * Xử lý các nút điều khiển: Tạm dừng / Tiếp tục, Bỏ qua, Dừng & rời kênh.
 * Chỉ người dùng đang ở cùng kênh thoại với bot mới bấm được.
 */

const { MessageFlags } = require('discord.js');

const { createLogger } = require('../utils/logger');

const logger = createLogger('buttons');

/**
 * Trả lời tạm, tránh lỗi "This interaction failed".
 *
 * @param {import('discord.js').ButtonInteraction} interaction
 * @param {string} content
 */
async function replyEphemeral(interaction, content) {
  const payload = { content, flags: MessageFlags.Ephemeral };

  if (interaction.deferred || interaction.replied) {
    await interaction.followUp(payload).catch(() => {});
    return;
  }

  await interaction.reply(payload).catch(() => {});
}

/**
 * @param {import('discord.js').ButtonInteraction} interaction
 * @param {import('./manager').GuildMusicPlayer} player
 * @returns {boolean}
 */
function isSameVoiceChannel(interaction, player) {
  const memberChannelId = interaction.member?.voice?.channelId;
  return Boolean(memberChannelId) && memberChannelId === player.voiceChannelId;
}

/**
 * @param {import('discord.js').ButtonInteraction} interaction
 * @param {import('discord.js').Client} client
 */
async function handleButton(interaction, client) {
  const [namespace, action] = interaction.customId.split(':');

  if (namespace !== 'player') return;

  const player = client.players.get(interaction.guildId);

  if (!player) {
    await replyEphemeral(
      interaction,
      '⏹️ Không có trình phát nào đang hoạt động trong server này. Hãy dùng `/play` hoặc `hplay` để bắt đầu.',
    );
    return;
  }

  if (!isSameVoiceChannel(interaction, player)) {
    await replyEphemeral(interaction, 'Bạn cần vào cùng kênh thoại với bot.');
    return;
  }

  switch (action) {
    case 'pause': {
      if (!player.current) {
        await replyEphemeral(interaction, '⏹️ Hiện không có bài nào đang phát.');
        return;
      }

      player.togglePause();

      await interaction
        .update({ embeds: [player.buildEmbed()], components: [player.buildButtons()] })
        .catch((error) => logger.warn(`Không cập nhật được nút tạm dừng: ${error.message}`));

      return;
    }

    case 'skip': {
      if (!player.current) {
        await replyEphemeral(interaction, '⏹️ Không có bài nào để bỏ qua.');
        return;
      }

      await interaction.deferUpdate().catch(() => {});
      player.skip();

      return;
    }

    case 'stop': {
      await replyEphemeral(interaction, '⏹️ Đã dừng phát nhạc và rời kênh thoại.');
      await player.destroy({ reason: 'Người dùng bấm nút dừng' });

      return;
    }

    default: {
      await replyEphemeral(interaction, '⚠️ Nút này không còn được hỗ trợ.');
    }
  }
}

module.exports = { handleButton };
