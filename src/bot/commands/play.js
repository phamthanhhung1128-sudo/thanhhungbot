'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const library = require('../../lib/library');
const { checkVoice } = require('./_helpers');
const theme = require('../ui/theme');
const panelUI = require('../ui/panel');

const PREFIX = config.prefix;

function emptyLibraryEmbed() {
  return theme.noticeEmbed({
    tone: 'warning',
    title: 'Thư viện đang trống',
    description: [
      'Chưa tìm thấy file nhạc nào để phát.',
      '',
      '**Cách thêm nhạc**',
      `1. Mở thư mục \`${config.musicDir}\` của dự án.`,
      `2. Thả file ${config.musicExtensions.map((ext) => `\`${ext}\``).join(', ')} vào (có thể tạo thư mục con).`,
      '3. Quay lại Discord và chạy lại lệnh này.',
      '',
      'Mẹo: đặt tên file dạng `Nghệ sĩ - Tên bài.mp3` để menu hiển thị đẹp hơn.',
    ].join('\n'),
  });
}

function notFoundEmbed(query, tracks) {
  const suggestions = tracks
    .slice(0, 5)
    .map((track) => `• ${theme.truncate(track.title, 40)} — \`${track.formattedDuration}\``)
    .join('\n');

  return theme.noticeEmbed({
    tone: 'warning',
    title: 'Không tìm thấy bài phù hợp',
    description: [
      `Không có kết quả cho **${theme.truncate(theme.escapeMarkdown(query), 60)}**.`,
      suggestions ? `\n**Một vài bài trong thư viện**\n${suggestions}` : '',
      `\nDùng \`${PREFIX}play\` (không kèm tên) để mở menu và chọn trực tiếp.`,
    ].join('\n'),
  });
}

async function presentPanel(ctx, player) {
  const payload = panelUI.buildPanelPayload(player);

  if (ctx.isSlash && !ctx.interaction.replied && !ctx.interaction.deferred) {
    await ctx.interaction.reply(payload);
    const message = await ctx.interaction.fetchReply();
    player.panel = { channel: ctx.channel, message };
    return message;
  }

  return player.sendPanel(ctx.channel);
}

module.exports = {
  name: 'play',
  aliases: ['p', 'music'],
  category: 'music',
  description: 'Vào kênh thoại, quét thư mục nhạc và mở menu chọn bài.',
  usage: `${PREFIX}play [tên bài]   ·   /play`,
  examples: [`${PREFIX}play`, `${PREFIX}play mưa`, '/play', '/play song:lofi'],

  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Mở menu chọn nhạc từ thư viện MP3 nội bộ')
    .addStringOption((option) =>
      option
        .setName('song')
        .setDescription('Tên bài muốn phát ngay (bỏ trống để mở menu)')
        .setAutocomplete(true)
        .setRequired(false),
    ),

  async execute(ctx) {
    const { channel, embed } = checkVoice(ctx);
    if (!channel) return ctx.replyEmbed(embed, { ephemeral: true });

    const player = ctx.client.music.getOrCreate(ctx.guild);
    await player.refreshTracks();

    if (!player.tracks.length) {
      return ctx.replyEmbed(emptyLibraryEmbed(), { ephemeral: true });
    }

    try {
      await player.connect(channel, ctx.channel);
    } catch (error) {
      return ctx.replyEmbed(
        theme.noticeEmbed({
          tone: 'danger',
          title: 'Không vào được kênh thoại',
          description: error.message,
        }),
        { ephemeral: true },
      );
    }

    const query = ctx.isSlash
      ? (ctx.interaction.options.getString('song') || '').trim()
      : ctx.query;

    let queued = null;

    if (query) {
      const track = await library.findTrack(query);
      if (!track) {
        return ctx.replyEmbed(notFoundEmbed(query, player.tracks), { ephemeral: true });
      }

      player.addToQueue(track, ctx.user.id);
      queued = track;
    }

    if (!player.panel) {
      return presentPanel(ctx, player);
    }

    const panelUpdated = await player.updatePanel();
    if (!panelUpdated) return presentPanel(ctx, player);

    if (queued) {
      const position = player.current?.track?.id === queued.id ? 1 : player.queue.length;
      const detail = [
        `**${theme.escapeMarkdown(queued.title)}**`,
        `${theme.escapeMarkdown(queued.artist)} · \`${queued.formattedDuration}\``,
        player.current?.track?.id === queued.id ? '▶️ Đang phát ngay' : `➕ Đã xếp vào hàng đợi — vị trí #${position}`,
      ].join('\n');

      if (ctx.isSlash) {
        return ctx.replyEmbed(theme.successEmbed('Đã thêm vào hàng đợi', detail), { ephemeral: true });
      }
      return ctx.react('🎧');
    }

    if (ctx.isSlash) {
      return ctx.replyEmbed(
        theme.infoEmbed('Phòng nhạc đã sẵn sàng', 'Bảng điều khiển đã được làm mới. Chọn bài trong menu để phát nhé.'),
        { ephemeral: true },
      );
    }

    return ctx.react('🎧');
  },
};
