'use strict';

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer } = require('./_helpers');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

module.exports = {
  name: 'nowplaying',
  aliases: ['np', 'current', 'baihat'],
  category: 'music',
  description: 'Xem chi tiết bài đang phát kèm thanh tiến trình.',
  usage: `${PREFIX}nowplaying   ·   /nowplaying`,

  data: new SlashCommandBuilder().setName('nowplaying').setDescription('Xem bài đang phát'),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx, { needTrack: true });
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const track = player.current.track;
    const positionMs = player.player.state.resource?.playbackDuration ?? 0;
    const durationMs = (track.duration || 0) * 1000;
    const progress = theme.progressBar(positionMs, durationMs, 18);
    const positionText = theme.truncate(formatPosition(positionMs), 10);

    const npEmbed = new EmbedBuilder()
      .setColor(player.isPaused ? config.colors.warning : config.colors.success)
      .setAuthor({ name: `${config.brand.name.toUpperCase()} · NOW PLAYING`, iconURL: ctx.client.user?.displayAvatarURL({ size: 64 }) })
      .setTitle(theme.truncate(track.title, 250))
      .setDescription(
        [
          `**${theme.escapeMarkdown(track.artist)}**` + (track.album ? `  ·  *${theme.escapeMarkdown(track.album)}*` : ''),
          '',
          `\`${positionText}\`  ${progress}  \`${track.formattedDuration}\``,
        ].join('\n'),
      )
      .addFields(
        { name: 'Trạng thái', value: player.isPaused ? '⏸️ Tạm dừng' : '▶️ Đang phát', inline: true },
        { name: 'Yêu cầu bởi', value: theme.mentionUser(player.current.requesterId), inline: true },
        { name: 'Hàng đợi', value: `🎵 ${player.queue.length} bài`, inline: true },
      )
      .setFooter({ text: `File: ${track.file}` })
      .setTimestamp();

    const guildIcon = ctx.guild.iconURL({ size: 256 });
    if (guildIcon) npEmbed.setThumbnail(guildIcon);

    return ctx.reply({ embeds: [npEmbed] }, { ephemeral: ctx.isSlash });
  },
};

function formatPosition(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
