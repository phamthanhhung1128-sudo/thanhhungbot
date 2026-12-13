'use strict';

const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const { loadCommands } = require('./commands');
const { MusicManager } = require('./music/manager');
const logger = require('../lib/logger').createLogger('client');

/**
 * Tạo Discord client với:
 *  - Intents cần thiết (Guilds, VoiceStates, GuildMessages, MessageContent)
 *  - Bộ lệnh + alias
 *  - MusicManager dùng chung
 */
function createClient() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildMessages,
      // BẮT BUỘC bật "Message Content Intent" trên Developer Portal để dùng prefix `h`
      GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.Channel, Partials.GuildMember],
    allowedMentions: { parse: ['users'], repliedUser: false },
  });

  const { commands, aliases } = loadCommands();

  client.commands = commands;
  client.aliases = aliases;
  client.cooldowns = new Collection();
  client.music = new MusicManager(client);

  logger.info(`Đã nạp ${commands.size} lệnh và ${aliases.size} alias.`);
  return client;
}

module.exports = { createClient };
