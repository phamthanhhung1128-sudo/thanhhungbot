'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer, requireSameVoice } = require('./_helpers');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

module.exports = {
  name: 'skip',
  aliases: ['s', 'next', 'boqua'],
  category: 'controls',
  description: 'Bỏ qua bài hiện tại, phát bài kế tiếp trong hàng đợi.',
  usage: `${PREFIX}skip   ·   /skip`,

  data: new SlashCommandBuilder().setName('skip').setDescription('Bỏ qua bài hiện tại'),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx);
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const wrongVoice = requireSameVoice(ctx, player);
    if (wrongVoice) return ctx.replyEmbed(wrongVoice, { ephemeral: true });

    const skipped = player.current?.track ?? null;
    const result = player.skip();

    if (!result.ok) {
      return ctx.replyEmbed(theme.infoEmbed('Không còn bài nào', 'Hàng đợi đang trống — chọn thêm bài trong menu nhé.'), {
        ephemeral: true,
      });
    }

    const lines = [];
    if (skipped) lines.push(`⏭️ Đã bỏ qua: ~~${theme.escapeMarkdown(skipped.title)}~~`);
    lines.push(
      player.current
        ? `▶️ Đang phát: **${theme.escapeMarkdown(player.current.track.title)}**`
        : '📭 Hàng đợi đã hết.',
    );

    return ctx.replyEmbed(theme.noticeEmbed({ tone: 'success', title: 'Bài tiếp theo', description: lines.join('\n') }), {
      ephemeral: true,
    });
  },
};
