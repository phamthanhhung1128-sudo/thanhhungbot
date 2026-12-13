'use strict';

/** Gắn toàn bộ event listener vào client. */

const fs = require('node:fs');
const path = require('node:path');
const logger = require('../../lib/logger').createLogger('events');

function loadEvents(client) {
  const dir = __dirname;
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.js') && file !== 'index.js' && !file.startsWith('_'));

  let count = 0;

  for (const file of files) {
    const filePath = path.join(dir, file);
    delete require.cache[require.resolve(filePath)];
    const event = require(filePath);

    if (!event.name || typeof event.execute !== 'function') {
      logger.warn(`Bỏ qua event không hợp lệ: ${file}`);
      continue;
    }

    const handler = (...args) => {
      Promise.resolve(event.execute(client, ...args)).catch((error) => {
        logger.error(`Event "${event.name}" lỗi:`, error);
      });
    };

    if (event.once) client.once(event.name, handler);
    else client.on(event.name, handler);

    count += 1;
  }

  logger.info(`Đã gắn ${count} event listener.`);
}

module.exports = { loadEvents };
