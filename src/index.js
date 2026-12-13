'use strict';

/**
 * Entry point: chạy song song Discord Bot và Website học tập.
 *   npm start
 */

const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

const { config } = require('./config');
const logger = require('./lib/logger').createLogger('main');
const { createClient } = require('./bot/client');
const { startBot } = require('./bot');
const { createServer } = require('./web/server');
const library = require('./lib/library');

function checkFfmpeg() {
  if (config.ffmpegPath === 'ffmpeg') {
    const probe = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
    if (probe.error || probe.status !== 0) {
      logger.warn('Chưa tìm thấy ffmpeg → bot sẽ không phát được nhạc.');
      logger.warn('Cách xử lý: chạy `npm install` lại (ffmpeg-static tự tải binary) hoặc cài ffmpeg hệ thống.');
      return;
    }
    logger.info('Dùng ffmpeg từ PATH hệ thống.');
    return;
  }

  if (fs.existsSync(config.ffmpegPath)) {
    logger.info(`ffmpeg: ${config.ffmpegPath} (${config.ffmpegSource})`);
    return;
  }

  logger.warn(`Không tìm thấy ffmpeg tại: ${config.ffmpegPath}`);
  logger.warn('Chạy `npm rebuild ffmpeg-static` hoặc cài ffmpeg hệ thống rồi đặt FFMPEG_PATH trong .env.');
}

async function main() {
  const client = createClient();
  const app = createServer({ client });

  const server = app.listen(config.port, '0.0.0.0', () => {
    logger.ready(`Website học tập: http://localhost:${config.port}`);
    logger.ready(`Thư viện nhạc: ${config.musicDir}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      logger.error(`Cổng ${config.port} đang được sử dụng. Đổi PORT trong .env hoặc tắt ứng dụng đang chiếm cổng.`);
    } else {
      logger.error('Lỗi Express server:', error.message);
    }
  });

  checkFfmpeg();
  library
    .listTracks()
    .then((tracks) => logger.info(`Tìm thấy ${tracks.length} file nhạc trong thư viện.`))
    .catch((error) => logger.warn(`Không đọc được thư mục nhạc: ${error.message}`));

  await startBot(client);

  const shutdown = (signal) => {
    logger.warn(`Nhận tín hiệu ${signal} — đang tắt an toàn…`);
    try {
      client.music.destroyAll('Bot đang tắt.');
    } catch {
      /* noop */
    }
    try {
      client.destroy();
    } catch {
      /* noop */
    }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2500).unref();
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception (bot vẫn tiếp tục chạy):', error);
});

main().catch((error) => {
  logger.error('Không thể khởi động ứng dụng:', error);
  process.exitCode = 1;
});
