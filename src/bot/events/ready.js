'use strict';

const { ActivityType } = require('discord.js');
const { config } = require('../../config');
const logger = require('../../lib/logger').createLogger('ready');
const { registerCommands } = require('../register');
const library = require('../../lib/library');

module.exports = {
  name: 'ready',
  once: true,

  async execute(client) {
    logger.ready(`Đã đăng nhập: ${client.user.tag}`);
    logger.ready(`Đang phục vụ ${client.guilds.cache.size} server · ${client.users.cache.size} người dùng trong cache.`);

    client.user.setPresence({
      status: 'online',
      activities: [{ name: `${config.prefix}play · /play`, type: ActivityType.Listening }],
    });

    // Quét sẵn thư viện để lần đầu dùng lệnh không bị chậm.
    library
      .listTracks()
      .then((tracks) => logger.info(`Thư viện hiện có ${tracks.length} bài.`))
      .catch((error) => logger.warn(`Không quét được thư viện: ${error.message}`));

    if (config.autoDeploy) {
      try {
        await registerCommands(client);
      } catch (error) {
        logger.error('Đăng ký slash command thất bại:', error.message);
        logger.error('Kiểm tra lại CLIENT_ID trong .env và quyền của bot.');
      }
    } else {
      logger.info('AUTO_DEPLOY=false — bỏ qua đăng ký slash command.');
    }
  },
};
