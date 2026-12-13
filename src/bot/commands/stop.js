'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer } = require('./_helpers');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

module.exports = {
  name: 'stop',
  aliases: ['leave', 'disconnect', 'dung'],
  category: 'controls',
  description: 'Dừng phát nhạc, xoá hàng đợi và rời kênh thoại.',
  usage: `${PREFIX}stop   ·   /stop`,

  data: new SlashCommandBuilder().setName('stop').setDescription('Dừng phát nhạc và rời kênh thoại'),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx);
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const currentTitle = player.current?.track?.title ?? null;
    ctx.client.music.destroy(ctx.guild.id, 'Đã dừng và rời kênh thoại.');

    return ctx.replyEmbed(
      theme.noticeEmbed({
        tone: 'muted',
        title: 'Đã dừng phát nhạc',
        description: [
          currentTitle ? `Đã dừng: **${theme.escapeMarkdown(currentTitle)}**` : 'Hàng đợi đã được xoá.',
          `Bot đã rời kênh thoại. Dùng \`${PREFIX}play\` khi bạn muốn nghe tiếp.`,
        ].join('\n'),
      }),
      { ephemeral: true },
    );
  },
};
