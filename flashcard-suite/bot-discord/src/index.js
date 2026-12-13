'use strict';

/**
 * Điểm khởi động bot:
 * đọc cấu hình → tạo client → nạp lệnh/sự kiện → đăng nhập → đăng ký slash command.
 */

const fs = require('node:fs');
const path = require('node:path');
const { ActivityType, Client, Events, GatewayIntentBits } = require('discord.js');
const prism = require('prism-media');

const { config, validateConfig } = require('./config');
const { PlayerManager } = require('./player/manager');
const { scanMusic } = require('./utils/scanMusic');
const { createLogger } = require('./utils/logger');

const logger = createLogger('bot');

const configErrors = validateConfig();

if (configErrors.length > 0) {
  configErrors.forEach((message) => logger.error(message));
  logger.error('Sao chép .env.example thành .env rồi điền DISCORD_TOKEN, sau đó chạy lại.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.prefix = config.prefix;
client.commands = new Map();
client.aliases = new Map();
client.players = new PlayerManager(client);

/**
 * Nạp toàn bộ file trong thư mục commands.
 *
 * @returns {Array<{ data: import('discord.js').SlashCommandBuilder, execute: Function }>}
 */
function loadCommands() {
  const commandsDir = path.join(__dirname, 'commands');
  const files = fs.readdirSync(commandsDir).filter((file) => file.endsWith('.js'));
  const loaded = [];

  for (const file of files) {
    const command = require(path.join(commandsDir, file));

    if (!command?.data || typeof command.execute !== 'function') {
      logger.warn(`Bỏ qua "${file}" vì thiếu data hoặc execute.`);
      continue;
    }

    client.commands.set(command.data.name, command);

    for (const alias of command.aliases ?? []) {
      client.aliases.set(alias, command);
    }

    loaded.push(command);
  }

  return loaded;
}

/** Nạp các module trong thư mục events. */
function loadEvents() {
  const eventsDir = path.join(__dirname, 'events');
  const files = fs.readdirSync(eventsDir).filter((file) => file.endsWith('.js'));

  for (const file of files) {
    const register = require(path.join(eventsDir, file));

    if (typeof register === 'function') register(client);
  }
}

const commands = loadCommands();
loadEvents();

/**
 * Đăng ký slash command: ưu tiên GUILD_ID để cập nhật tức thì khi phát triển.
 */
async function registerCommands() {
  const payload = commands.map((command) => command.data.toJSON());

  try {
    if (config.guildId) {
      const guild = await client.guilds.fetch(config.guildId);
      await guild.commands.set(payload);
      logger.info(`Đã đăng ký ${payload.length} lệnh cho server "${guild.name}".`);
      return;
    }

    await client.application.commands.set(payload);
    logger.info(`Đã đăng ký ${payload.length} lệnh global (có thể mất vài phút mới hiện).`);
  } catch (error) {
    logger.error(`Đăng ký slash command thất bại: ${error.message}`);
    logger.error('Kiểm tra CLIENT_ID, GUILD_ID và quyền của bot (cần scope applications.commands).');
  }
}

client.once(Events.ClientReady, async () => {
  logger.ready(`Đã đăng nhập: ${client.user.tag}`);
  logger.info(`Đang phục vụ ${client.guilds.cache.size} server.`);

  client.user.setPresence({
    status: 'online',
    activities: [{ name: 'nhạc từ ./music', type: ActivityType.Listening }],
  });

  try {
    const ffmpeg = prism.FFmpeg.getInfo();
    logger.info(`ffmpeg: ${ffmpeg.version}`);
  } catch {
    logger.warn('Không tìm thấy ffmpeg — bot sẽ không phát được nhạc.');
    logger.warn('Chạy "npm install" để tải ffmpeg-static hoặc cài ffmpeg vào PATH rồi khởi động lại.');
  }

  const scan = await scanMusic().catch((error) => {
    logger.error(`Không quét được thư mục nhạc: ${error.message}`);
    return null;
  });

  if (scan && !scan.exists) {
    logger.warn(`Chưa có thư mục "${scan.folder}". Hãy tạo thư mục music và thêm file .mp3.`);
  } else if (scan) {
    logger.info(`Thư mục nhạc: ${scan.folder} · ${scan.tracks.length} file .mp3.`);
  }

  const invite = `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=3230720&scope=bot%20applications.commands`;
  logger.info(`Link mời bot: ${invite}`);

  await registerCommands();
});

client.login(config.token).catch((error) => {
  logger.error(`Đăng nhập thất bại: ${error.message}`);
  logger.error('Kiểm tra DISCORD_TOKEN trong .env (có thể token đã bị reset hoặc dán thiếu).');
  process.exitCode = 1;
});

/* ───────────────  Tắt máy an toàn  ─────────────── */

let shuttingDown = false;

/**
 * Rời tất cả kênh thoại trước khi thoát.
 *
 * @param {string} signal
 */
async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;
  logger.warn(`Nhận ${signal}, đang dọn dẹp và tắt bot...`);

  await client.players.destroyAll('Bot đang tắt').catch(() => {});

  client.destroy();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error('Promise bị từ chối mà không được bắt:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Lỗi không mong đợi:', error);
});
