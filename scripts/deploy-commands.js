'use strict';

/**
 * Đăng ký slash command thủ công:
 *   npm run deploy
 *
 * - Có GUILD_ID  → đăng ký cho server đó, hiệu lực ngay.
 * - Không có     → đăng ký global, Discord có thể mất vài phút để cập nhật.
 */

require('dotenv').config({ quiet: true });

const { REST, Routes } = require('discord.js');
const { config, validateBotConfig } = require('../src/config');
const { loadCommands } = require('../src/bot/commands');
const logger = require('../src/lib/logger').createLogger('deploy');

async function main() {
  const errors = validateBotConfig();

  if (errors.length) {
    logger.error('Không thể deploy vì thiếu cấu hình:');
    for (const error of errors) logger.error(`  • ${error}`);
    logger.info('Sao chép .env.example thành .env rồi điền DISCORD_TOKEN và CLIENT_ID.');
    process.exitCode = 1;
    return;
  }

  const { commands } = loadCommands();
  const body = [...commands.values()].map((command) => command.data.toJSON());
  const rest = new REST({ version: '10' }).setToken(config.token);

  const route = config.guildId
    ? Routes.applicationGuildCommands(config.clientId, config.guildId)
    : Routes.applicationCommands(config.clientId);

  logger.info(`Đang đăng ký ${body.length} lệnh ${config.guildId ? `cho server ${config.guildId}` : 'global'}…`);

  try {
    const data = await rest.put(route, { body });
    logger.ready(`Đăng ký thành công ${data.length} slash command.`);

    if (!config.guildId) {
      logger.info('Lệnh global có thể mất vài phút mới hiển thị. Đặt GUILD_ID để cập nhật tức thì khi phát triển.');
    }
  } catch (error) {
    logger.error('Đăng ký thất bại:', error.message);
    logger.info('Kiểm tra DISCORD_TOKEN, CLIENT_ID và quyền của bot trong server.');
    process.exitCode = 1;
  }
}

main();
