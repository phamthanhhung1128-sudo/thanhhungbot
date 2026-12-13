'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer, requireSameVoice } = require('./_helpers');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

module.exports = {
  name: 'pause',
  aliases: ['tamdung'],
  category: 'controls',
  description: 'Tạm dừng hoặc tiếp tục bài đang phát.',
  usage: `${PREFIX}pause   ·   /pause`,

  data: new SlashCommandBuilder().setName('pause').setDescription('Tạm dừng / tiếp tục bài đang phát'),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx, { needTrack: true });
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const wrongVoice = requireSameVoice(ctx, player);
    if (wrongVoice) return ctx.replyEmbed(wrongVoice, { ephemeral: true });

    const result = player.togglePause();
    if (!result.ok) {
      return ctx.replyEmbed(theme.infoEmbed('Chưa có bài nào đang phát', 'Hãy chọn một bài trong phòng nhạc trước.'), {
        ephemeral: true,
      });
    }

    return ctx.replyEmbed(
      theme.noticeEmbed({
        tone: result.paused ? 'warning' : 'success',
        title: result.paused ? 'Đã tạm dừng' : 'Tiếp tục phát',
        description: player.current
          ? `**${theme.escapeMarkdown(player.current.track.title)}** · \`${player.current.track.formattedDuration}\``
          : null,
      }),
      { ephemeral: true },
    );
  },
};
