'use strict';

const { config, validateBotConfig } = require('../config');
const logger = require('../lib/logger').createLogger('bot');
const { loadEvents } = require('./events');

/**
 * Khởi động bot. Nếu thiếu cấu hình thì chỉ cảnh báo,
 * website học tập vẫn chạy bình thường.
 */
async function startBot(client) {
  const errors = validateBotConfig();

  if (errors.length) {
    logger.warn('Bot chưa thể khởi động vì thiếu cấu hình:');
    for (const error of errors) logger.warn(`  • ${error}`);
    logger.warn('Website học tập vẫn hoạt động. Điền .env rồi chạy lại để bật bot.');
    return null;
  }

  loadEvents(client);

  try {
    await client.login(config.token);
    return client;
  } catch (error) {
    logger.error('Đăng nhập Discord thất bại:', error.message);
    logger.error('Kiểm tra lại DISCORD_TOKEN / CLIENT_ID và các intent đã bật trên Developer Portal.');
    return null;
  }
}

module.exports = { startBot };
