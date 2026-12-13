'use strict';

/**
 * Lệnh /play (slash) và hplay (prefix):
 * kiểm tra người dùng đang ở kênh thoại → quét ./music → mở menu chọn bài.
 */

const path = require('node:path');
const { MessageFlags, SlashCommandBuilder, InteractionContextType } = require('discord.js');

const { config } = require('../config');
const { scanMusic } = require('../utils/scanMusic');
const { openMenu } = require('../player/menu');
const { createLogger } = require('../utils/logger');

const logger = createLogger('play');

const data = new SlashCommandBuilder()
  .setName('play')
  .setDescription('Mở danh sách bài hát trong thư mục ./music và phát nhạc.')
  .setContexts(InteractionContextType.Guild);

/** Đường dẫn thư mục nhạc hiển thị gọn cho người dùng. */
function displayMusicFolder() {
  const relative = path.relative(config.rootDir, config.musicDir);

  if (!relative || relative.startsWith('..')) return config.musicDir;

  return `./${relative.split(path.sep).join('/')}`;
}

/**
 * @param {import('../utils/context').CommandContext} ctx
 */
async function execute(ctx) {
  let member = ctx.member ?? ctx.guild.members.cache.get(ctx.user.id) ?? null;
  let voiceChannel = member?.voice?.channel ?? null;

  // Interaction trong server thường đã có member, nhưng vẫn dự phòng trường hợp cache trống.
  if (!voiceChannel) {
    member = ctx.guild.members.cache.get(ctx.user.id) ?? (await ctx.guild.members.fetch(ctx.user.id).catch(() => null));
    voiceChannel = member?.voice?.channel ?? null;
  }

  if (!voiceChannel) {
    await ctx.reply({ content: 'Bạn cần vào một kênh thoại trước đã nhé.', flags: MessageFlags.Ephemeral });
    return;
  }

  const player = ctx.client.players.getOrCreate(ctx.guild);

  if (player.voiceChannelId && player.voiceChannelId !== voiceChannel.id) {
    await ctx.reply({
      content: `Bot đang phát nhạc ở kênh <#${player.voiceChannelId}>. Hãy vào kênh đó để yêu cầu bài hát.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const missingPermissions = player.getMissingPermissions(voiceChannel);

  if (missingPermissions.length > 0) {
    await ctx.reply({
      content: `Bot còn thiếu quyền: **${missingPermissions.join('**, **')}** tại kênh **${voiceChannel.name}**. Hãy cấp quyền cho bot rồi thử lại.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const folderLabel = displayMusicFolder();

  let scan;

  try {
    scan = await scanMusic();
  } catch (error) {
    logger.error(`Không quét được thư mục nhạc: ${error.message}`);

    await ctx.reply({
      content: `❌ Không đọc được thư mục \`${folderLabel}\`. Hãy kiểm tra quyền truy cập thư mục rồi thử lại.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (!scan.exists) {
    await ctx.reply({
      content: [
        `📁 Bot không tìm thấy thư mục \`${folderLabel}\`.`,
        'Hãy tạo thư mục này ngay cạnh file `package.json` của bot, chép các file `.mp3` vào trong rồi chạy lại lệnh.',
      ].join('\n'),
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (scan.tracks.length === 0) {
    await ctx.reply({
      content: [
        `📁 Thư mục \`${folderLabel}\` chưa có file MP3 nào.`,
        'Hãy chép ít nhất một file `.mp3` vào thư mục đó (bot chỉ quét file `.mp3` ở ngay trong thư mục, không quét thư mục con) rồi thử lại.',
      ].join('\n'),
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await openMenu(ctx, scan.tracks);
}

module.exports = { data, execute };
