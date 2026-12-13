'use strict';

/**
 * Điều phối mọi interaction: slash command, menu chọn bài và các nút điều khiển.
 * Toàn bộ lỗi được bắt tại đây để bot không bị crash.
 */

const { Events, MessageFlags } = require('discord.js');

const { CommandContext } = require('../utils/context');
const { handleSelect, handlePage } = require('../player/menu');
const { handleButton } = require('../player/buttons');
const { createLogger } = require('../utils/logger');

const logger = createLogger('interaction');

/**
 * Báo lỗi chung cho người dùng nếu interaction còn có thể trả lời.
 *
 * @param {import('discord.js').Interaction} interaction
 */
async function replyUnexpectedError(interaction) {
  if (!interaction.isRepliable()) return;

  const payload = {
    content: '❌ Có lỗi xảy ra khi xử lý yêu cầu. Hãy thử lại sau ít phút.',
    flags: MessageFlags.Ephemeral,
  };

  if (interaction.deferred || interaction.replied) {
    await interaction.followUp(payload).catch(() => {});
    return;
  }

  await interaction.reply(payload).catch(() => {});
}

/**
 * @param {import('discord.js').Client} client
 */
module.exports = (client) => {
  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);

        if (!command) {
          logger.warn(`Nhận lệnh chưa đăng ký: /${interaction.commandName}`);
          return;
        }

        if (!interaction.inGuild()) {
          await interaction.reply({
            content: 'Lệnh này chỉ dùng được trong server, vì bot cần kênh thoại.',
            flags: MessageFlags.Ephemeral,
          });
          return;
        }

        const ctx = new CommandContext({
          client,
          guild: interaction.guild,
          channel: interaction.channel,
          user: interaction.user,
          member: interaction.member,
          interaction,
        });

        await command.execute(ctx);
        return;
      }

      if (interaction.isStringSelectMenu() && interaction.customId.startsWith('music:select:')) {
        await handleSelect(interaction, client);
        return;
      }

      if (interaction.isButton() && interaction.customId.startsWith('music:page:')) {
        await handlePage(interaction);
        return;
      }

      if (interaction.isButton() && interaction.customId.startsWith('player:')) {
        await handleButton(interaction, client);
      }
    } catch (error) {
      logger.error(`Lỗi interaction "${interaction.customId ?? interaction.commandName}": ${error.stack || error.message}`);
      await replyUnexpectedError(interaction);
    }
  });
};
