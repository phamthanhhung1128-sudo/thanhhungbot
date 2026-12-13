'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer } = require('./_helpers');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

module.exports = {
  name: 'queue',
  aliases: ['q', 'list', 'hangdoi'],
  category: 'music',
  description: 'Xem bài đang phát và danh sách bài chờ tiếp theo.',
  usage: `${PREFIX}queue   ·   /queue`,

  data: new SlashCommandBuilder().setName('queue').setDescription('Xem hàng đợi nhạc hiện tại'),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx);
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const lines = [];

    if (player.current) {
      lines.push(
        `**Đang phát**  ·  ${player.isPaused ? '⏸️ tạm dừng' : '▶️ đang phát'}`,
        `\`${player.current.track.formattedDuration}\` **${theme.escapeMarkdown(player.current.track.title)}**`,
      );
    } else {
      lines.push('**Đang phát**  ·  💤 chưa có bài nào');
    }

    lines.push('', theme.DIVIDER, '');

    if (player.queue.length) {
      lines.push(`**Tiếp theo**  ·  ${player.queue.length} bài`);
      player.queue.slice(0, 10).forEach((item, index) => {
        lines.push(
          `\`${String(index + 1).padStart(2, '0')}\` **${theme.truncate(theme.escapeMarkdown(item.track.title), 55)}** · \`${item.track.formattedDuration}\``,
        );
      });
      if (player.queue.length > 10) lines.push(`\`…\` và ${player.queue.length - 10} bài khác`);
    } else {
      lines.push('**Tiếp theo**  ·  📭 hàng đợi trống');
    }

    const loopLabel = { off: 'tắt', track: 'một bài', queue: 'cả danh sách' }[player.loopMode] || 'tắt';

    const queueEmbed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setAuthor({ name: `${config.brand.name.toUpperCase()} · HÀNG ĐỢI`, iconURL: ctx.client.user?.displayAvatarURL({ size: 64 }) })
      .setTitle('📜  Danh sách phát')
      .setDescription(lines.join('\n'))
      .addFields(
        { name: 'Lặp lại', value: `🔁 ${loopLabel}`, inline: true },
        { name: 'Thư viện', value: `📁 ${player.tracks.length} bài`, inline: true },
        { name: 'Kênh thoại', value: `🔊 ${theme.truncate(player.voiceChannel?.name || '—', 40)}`, inline: true },
      )
      .setFooter({ text: `${PREFIX}play để mở menu chọn bài` })
      .setTimestamp();

    return ctx.reply({ embeds: [queueEmbed] }, { ephemeral: ctx.isSlash });
  },
};
