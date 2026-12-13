'use strict';

/**
 * Lệnh /help (slash) và hhelp (prefix): liệt kê toàn bộ lệnh kèm mô tả,
 * cách dùng và ví dụ bằng tiếng Việt.
 */

const { EmbedBuilder, SlashCommandBuilder, InteractionContextType } = require('discord.js');
const { config } = require('../config');

const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Xem danh sách lệnh và cách sử dụng bot nhạc.')
  .setContexts(InteractionContextType.Guild);

/**
 * @param {import('../utils/context').CommandContext} ctx
 */
async function execute(ctx) {
  const prefix = config.prefix;

  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setTitle('📖 Hướng dẫn sử dụng bot nhạc')
    .setDescription(
      [
        'Bot phát các file MP3 có sẵn trong thư mục `./music` trên server.',
        `Bạn có thể dùng **slash command** (\`/play\`) hoặc **lệnh chữ** có tiền tố \`${prefix}\` (\`${prefix}play\`).`,
      ].join('\n'),
    )
    .addFields(
      {
        name: `❓ \`/help\` hoặc \`${prefix}help\``,
        value: [
          'Hiển thị danh sách lệnh và cách dùng (chính là tin nhắn này).',
          `Cách dùng: \`/help\` hoặc \`${prefix}help\``,
          `Ví dụ: \`${prefix}help\``,
        ].join('\n'),
      },
      {
        name: `▶️ \`/play\` hoặc \`${prefix}play\``,
        value: [
          'Mở danh sách bài hát trong thư mục `./music` để chọn và phát.',
          'Bot sẽ vào kênh thoại của bạn, phát bài đã chọn và tự phát tiếp các bài trong hàng đợi.',
          `Cách dùng: \`/play\` hoặc \`${prefix}play\` (không cần tham số)`,
          `Ví dụ: \`${prefix}play\``,
        ].join('\n'),
      },
      {
        name: '🎛️ Nút điều khiển',
        value: [
          '**⏸️ Tạm dừng / ▶️ Tiếp tục** — dừng tạm hoặc phát tiếp bài hiện tại.',
          '**⏭️ Bỏ qua** — chuyển ngay sang bài kế tiếp trong hàng đợi.',
          '**⏹️ Dừng & rời kênh** — xoá hàng đợi, rời kênh thoại và xoá bảng điều khiển.',
          'Chỉ thành viên đang ở cùng kênh thoại với bot mới bấm được các nút này.',
        ].join('\n'),
      },
      {
        name: '💡 Lưu ý',
        value: [
          '• Bot chỉ đọc file `.mp3` ở ngay trong thư mục `./music` (không quét thư mục con).',
          '• Hết hàng đợi, bot chờ **5 phút** rồi tự rời kênh và xoá tin nhắn trình phát.',
          '• Bạn cần vào một kênh thoại trước khi dùng lệnh phát nhạc.',
        ].join('\n'),
      },
    )
    .setFooter({ text: 'Nhạc được lấy từ thư mục ./music trên server' });

  await ctx.reply({ embeds: [embed] });
}

module.exports = { data, execute };
