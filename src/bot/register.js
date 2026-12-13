'use strict';

/** Đăng ký slash command với Discord API. */

const { REST, Routes } = require('discord.js');
const { config } = require('../config');
const logger = require('../lib/logger').createLogger('deploy');

/**
 * @param {import('discord.js').Client} client
 * @param {{ guildId?: string }} options
 */
async function registerCommands(client, options = {}) {
  const guildId = options.guildId ?? config.guildId;
  const body = [...client.commands.values()].map((command) => command.data.toJSON());
  const rest = new REST({ version: '10' }).setToken(config.token);

  const route = guildId
    ? Routes.applicationGuildCommands(config.clientId, guildId)
    : Routes.applicationCommands(config.clientId);

  const data = await rest.put(route, { body });

  logger.ready(
    `Đã đăng ký ${data.length} slash command ${guildId ? `cho server ${guildId} (tức thì)` : 'global (có thể mất vài phút để hiển thị)'}.`,
  );

  return data;
}

module.exports = { registerCommands };
