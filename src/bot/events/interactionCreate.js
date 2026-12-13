'use strict';

const { MessageFlags } = require('discord.js');
const logger = require('../../lib/logger').createLogger('interaction');
const { CommandContext } = require('../context');
const { runCommand } = require('../dispatch');
const { handleSelect, handleButton } = require('../music/panelActions');
const { buildHelpPayload } = require('../ui/help');
const library = require('../../lib/library');
const theme = require('../ui/theme');

async function safeReply(interaction, content) {
  if (!interaction.isRepliable()) return;
  const payload = { content, flags: MessageFlags.Ephemeral };
  try {
    if (interaction.deferred || interaction.replied) await interaction.followUp(payload);
    else await interaction.reply(payload);
  } catch {
    /* interaction có thể đã hết hạn */
  }
}

async function handleAutocomplete(client, interaction) {
  if (interaction.commandName !== 'play') {
    return interaction.respond([]).catch(() => {});
  }

  const focused = interaction.options.getFocused(true);
  const query = String(focused.value || '').toLowerCase().trim();

  try {
    const tracks = await library.listTracks();
    const matches = tracks
      .filter((track) => {
        if (!query) return true;
        return `${track.title} ${track.artist} ${track.file}`.toLowerCase().includes(query);
      })
      .slice(0, 25)
      .map((track) => ({
        name: theme.truncate(`${track.title} · ${track.formattedDuration}`, 100),
        value: track.id,
      }));

    await interaction.respond(matches);
  } catch (error) {
    logger.debug(`Autocomplete lỗi: ${error.message}`);
    await interaction.respond([]).catch(() => {});
  }
}

async function handleHelp(client, interaction, category) {
  try {
    await interaction.update(buildHelpPayload(client, category));
  } catch (error) {
    logger.debug(`Không cập nhật được help menu: ${error.message}`);
  }
}

module.exports = {
  name: 'interactionCreate',

  async execute(client, interaction) {
    try {
      if (interaction.isAutocomplete()) {
        return handleAutocomplete(client, interaction);
      }

      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);

        if (!command) {
          return safeReply(interaction, '❓ Lệnh này không tồn tại hoặc chưa được đăng ký.');
        }

        const ctx = new CommandContext({ client, source: 'slash', interaction, args: [] });
        return runCommand({ client, command, ctx });
      }

      if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'music:select') {
          return handleSelect(interaction, client);
        }
        if (interaction.customId === 'help:select') {
          return handleHelp(client, interaction, interaction.values[0]);
        }
      }

      if (interaction.isButton()) {
        if (interaction.customId.startsWith('music:')) {
          return handleButton(interaction, client);
        }
        if (interaction.customId.startsWith('help:cat:')) {
          return handleHelp(client, interaction, interaction.customId.slice('help:cat:'.length));
        }
        if (interaction.customId === 'help:home') {
          return handleHelp(client, interaction, 'home');
        }
      }
    } catch (error) {
      logger.error(`Lỗi xử lý interaction (${interaction.type}):`, error);
      await safeReply(interaction, '⚠️ Có lỗi xảy ra khi xử lý tương tác này.');
    }
  },
};
