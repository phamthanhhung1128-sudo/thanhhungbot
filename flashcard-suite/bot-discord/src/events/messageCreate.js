'use strict';

/**
 * Lệnh dạng chữ: hhelp, hplay (tiền tố lấy từ .env, mặc định "h").
 * Chỉ xử lý tin nhắn trong server và bỏ qua tin nhắn của bot.
 */

const { Events } = require('discord.js');

const { config } = require('../config');
const { CommandContext } = require('../utils/context');
const { createLogger } = require('../utils/logger');

const logger = createLogger('message');

/**
 * Tách tiền tố và tên lệnh từ nội dung tin nhắn.
 * Hỗ trợ cả "hplay" và "h play" (không phân biệt hoa/thường).
 *
 * @param {string} content
 * @param {string} [prefix]
 * @returns {{ commandName: string, args: string[] } | null}
 */
function parsePrefix(content, prefix = config.prefix) {
  if (typeof content !== 'string') return null;

  const trimmed = content.trimStart();

  if (!trimmed) return null;
  if (!trimmed.toLowerCase().startsWith(prefix.toLowerCase())) return null;

  const rest = trimmed.slice(prefix.length).trim();

  if (!rest) return null;

  const [rawName, ...args] = rest.split(/\s+/);

  if (!rawName) return null;

  return { commandName: rawName.toLowerCase(), args };
}

/**
 * @param {import('discord.js').Client} client
 */
module.exports = (client) => {
  client.on(Events.MessageCreate, async (message) => {
    try {
      if (!message.guild) return;
      if (!message.author || message.author.bot) return;
      if (!message.content) return;

      const parsed = parsePrefix(message.content);

      if (!parsed) return;

      const command = client.commands.get(parsed.commandName);

      // Tin nhắn thường tình cờ bắt đầu bằng "h" → bỏ qua, không trả lời.
      if (!command) return;

      const member =
        message.member ??
        (await message.guild.members.fetch(message.author.id).catch(() => null));

      const ctx = new CommandContext({
        client,
        guild: message.guild,
        channel: message.channel,
        user: message.author,
        member,
        message,
        args: parsed.args,
      });

      await command.execute(ctx);
    } catch (error) {
      logger.error(`Lỗi prefix command: ${error.stack || error.message}`);

      await message
        .reply('❌ Có lỗi xảy ra khi xử lý lệnh. Hãy thử lại sau ít phút.')
        .catch(() => {});
    }
  });
};

module.exports.parsePrefix = parsePrefix;
