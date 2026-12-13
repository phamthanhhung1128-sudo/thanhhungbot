'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const { requirePlayer, requireSameVoice } = require('./_helpers');
const { LOOP_MAP } = require('../ui/panel');
const theme = require('../ui/theme');

const PREFIX = config.prefix;
const VALID_MODES = ['off', 'track', 'queue'];

module.exports = {
  name: 'loop',
  aliases: ['repeat', 'lap'],
  category: 'controls',
  description: 'Bật/tắt chế độ lặp: tắt → lặp một bài → lặp cả danh sách.',
  usage: `${PREFIX}loop [off|track|queue]   ·   /loop`,
  examples: [`${PREFIX}loop`, `${PREFIX}loop track`, '/loop mode:queue'],

  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Đổi chế độ lặp nhạc')
    .addStringOption((option) =>
      option
        .setName('mode')
        .setDescription('Chế độ lặp mong muốn')
        .setRequired(false)
        .addChoices(
          { name: 'Tắt lặp', value: 'off' },
          { name: 'Lặp một bài', value: 'track' },
          { name: 'Lặp cả danh sách', value: 'queue' },
        ),
    ),

  async execute(ctx) {
    const { player, embed } = requirePlayer(ctx);
    if (!player) return ctx.replyEmbed(embed, { ephemeral: true });

    const wrongVoice = requireSameVoice(ctx, player);
    if (wrongVoice) return ctx.replyEmbed(wrongVoice, { ephemeral: true });

    const requested = ctx.isSlash
      ? (ctx.interaction.options.getString('mode') || '').toLowerCase()
      : (ctx.args[0] || '').toLowerCase();

    if (VALID_MODES.includes(requested)) {
      player.loopMode = requested;
      player.schedulePanelUpdate();
    } else {
      player.cycleLoop();
    }

    const meta = LOOP_MAP[player.loopMode] ?? LOOP_MAP.off;

    return ctx.replyEmbed(
      theme.noticeEmbed({
        tone: player.loopMode === 'off' ? 'muted' : 'success',
        title: `Chế độ lặp: ${meta.label}`,
        description:
          player.loopMode === 'track'
            ? 'Bài hiện tại sẽ được phát lại khi kết thúc.'
            : player.loopMode === 'queue'
              ? 'Cả danh sách sẽ được phát lại từ đầu khi hết hàng đợi.'
              : 'Nhạc sẽ dừng khi hàng đợi kết thúc.',
      }),
      { ephemeral: true },
    );
  },
};
