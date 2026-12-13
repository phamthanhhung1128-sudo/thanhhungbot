'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer, requireSameVoice } = require('./_helpers');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

module.exports = {
  name: 'resume',
  aliases: ['tieptuc'],
  category: 'controls',
  description: 'Tiếp tục phát bài đang tạm dừng.',
  usage: `${PREFIX}resume   ·   /resume`,

  data: new SlashCommandBuilder().setName('resume').setDescription('Tiếp tục phát bài đang tạm dừng'),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx, { needTrack: true });
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const wrongVoice = requireSameVoice(ctx, player);
    if (wrongVoice) return ctx.replyEmbed(wrongVoice, { ephemeral: true });

    if (!player.isPaused) {
      return ctx.replyEmbed(theme.infoEmbed('Đang phát rồi', 'Bài này không bị tạm dừng.'), { ephemeral: true });
    }

    player.togglePause();

    return ctx.replyEmbed(
      theme.noticeEmbed({
        tone: 'success',
        title: 'Tiếp tục phát',
        description: `**${theme.escapeMarkdown(player.current.track.title)}**`,
      }),
      { ephemeral: true },
    );
  },
};
