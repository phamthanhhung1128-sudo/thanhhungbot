'use strict';

/**
 * Giao diện "Phòng nhạc": Embed trạng thái + dropdown chọn bài (phân trang)
 * + hàng nút điều khiển.
 */

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  EmbedBuilder,
} = require('discord.js');

const path = require('node:path');

const { config } = require('../../config');
const theme = require('./theme');

const PAGE_SIZE = config.limits.selectOptions;

const STATUS_MAP = {
  playing: { label: 'Đang phát', emoji: '▶️', color: config.colors.success },
  paused: { label: 'Tạm dừng', emoji: '⏸️', color: config.colors.warning },
  idle: { label: 'Đang chờ', emoji: '💤', color: config.colors.base },
  stopped: { label: 'Đã dừng', emoji: '⏹️', color: config.colors.muted },
};

const LOOP_MAP = {
  off: { label: 'Tắt', emoji: '➖', style: ButtonStyle.Secondary },
  track: { label: 'Một bài', emoji: '🔂', style: ButtonStyle.Primary },
  queue: { label: 'Cả danh sách', emoji: '🔁', style: ButtonStyle.Success },
};

function statusOf(player) {
  if (player.current) {
    return player.isPaused ? STATUS_MAP.paused : STATUS_MAP.playing;
  }
  return STATUS_MAP.idle;
}

function totalPages(player) {
  return Math.max(1, Math.ceil((player.tracks?.length || 0) / PAGE_SIZE));
}

function clampPage(player) {
  const maxPage = totalPages(player) - 1;
  return Math.min(Math.max(player.page || 0, 0), maxPage);
}

function trackLine(index, track) {
  return `\`${String(index).padStart(2, '0')}\` **${theme.truncate(theme.escapeMarkdown(track.title), 52)}** · \`${track.formattedDuration}\``;
}

/**
 * Embed chính của phòng nhạc.
 */
function buildPanelEmbed(player) {
  const status = statusOf(player);
  const loop = LOOP_MAP[player.loopMode] || LOOP_MAP.off;
  const page = clampPage(player);
  const pages = totalPages(player);
  const current = player.current?.track || null;
  const requesterId = player.current?.requesterId || null;
  const libraryCount = player.tracks?.length || 0;
  const voiceChannelName = player.voiceChannel?.name || 'kênh thoại';

  const lines = [];

  if (current) {
    lines.push(
      `**${theme.truncate(theme.escapeMarkdown(current.title), 70)}**`,
      `${theme.escapeMarkdown(current.artist)}  ·  \`${current.formattedDuration}\`  ·  yêu cầu bởi ${theme.mentionUser(requesterId)}`,
    );
  } else {
    lines.push(
      '**Chưa có bài nào đang phát**',
      'Chọn một bài trong menu bên dưới để bắt đầu phiên nhạc của bạn.',
    );
  }

  lines.push('', theme.DIVIDER, '');

  const queue = player.queue || [];
  if (queue.length) {
    lines.push(`**Tiếp theo**  ·  còn ${queue.length} bài`);
    queue.slice(0, config.limits.queuePreview).forEach((item, index) => {
      lines.push(trackLine(index + 1, item.track));
    });
    if (queue.length > config.limits.queuePreview) {
      lines.push(`\`…\` và ${queue.length - config.limits.queuePreview} bài khác`);
    }
  } else {
    lines.push('**Hàng đợi trống**  ·  thêm bài từ menu bên dưới');
  }

  const embed = new EmbedBuilder()
    .setColor(status.color)
    .setAuthor({
      name: `${config.brand.name.toUpperCase()} · PHÒNG NHẠC`,
      iconURL: player.client?.user?.displayAvatarURL({ size: 64 }) || undefined,
    })
    .setTitle(`${status.emoji}  ${status.label}  ·  ${theme.truncate(voiceChannelName, 60)}`)
    .setDescription(lines.join('\n'))
    .addFields(
      { name: 'Trạng thái', value: `${status.emoji} ${status.label}`, inline: true },
      { name: 'Lặp lại', value: `${loop.emoji} ${loop.label}`, inline: true },
      { name: 'Hàng đợi', value: `🎵 ${queue.length} bài`, inline: true },
      { name: 'Thư viện', value: `📁 ${libraryCount} bài · trang ${page + 1}/${pages}`, inline: true },
      { name: 'Kênh thoại', value: `🔊 ${theme.truncate(voiceChannelName, 40)}`, inline: true },
      { name: 'Âm lượng', value: `🔉 ${Math.round((player.volume ?? 1) * 100)}%`, inline: true },
    )
    .setFooter({
      text: `${config.prefix}help để xem hướng dẫn  ·  ${libraryCount} file trong ./${path.basename(config.musicDir)}`,
    })
    .setTimestamp();

  const guildIcon = player.guild?.iconURL?.({ size: 256 });
  if (guildIcon) embed.setThumbnail(guildIcon);

  return embed;
}

function buildSelectRow(player) {
  const page = clampPage(player);
  const start = page * PAGE_SIZE;
  const pageTracks = (player.tracks || []).slice(start, start + PAGE_SIZE);
  const currentId = player.current?.track?.id;

  const menu = new StringSelectMenuBuilder()
    .setCustomId('music:select')
    .setPlaceholder(
      pageTracks.length ? '🎵  Chọn bài để phát hoặc thêm vào hàng đợi…' : 'Thư viện trống — hãy thêm file .mp3 vào ./music',
    )
    .setMinValues(1)
    .setMaxValues(1)
    .setDisabled(pageTracks.length === 0);

  if (pageTracks.length) {
    menu.addOptions(
      pageTracks.map((track, index) => {
        const isCurrent = track.id === currentId;
        const position = start + index + 1;
        return new StringSelectMenuOptionBuilder()
          .setLabel(theme.truncate(`${isCurrent ? '▶ ' : ''}${position}. ${track.title}`, 100))
          .setDescription(
            theme.truncate(
              `${track.artist}  ·  ${track.formattedDuration}${isCurrent ? '  ·  đang phát' : ''}`,
              100,
            ),
          )
          .setValue(`track:${track.id}`);
      }),
    );
  }

  return new ActionRowBuilder().addComponents(menu);
}

function buildControlRow(player) {
  const hasCurrent = Boolean(player.current);
  const isPaused = Boolean(player.isPaused);
  const loop = LOOP_MAP[player.loopMode] || LOOP_MAP.off;

  const pauseButton = new ButtonBuilder()
    .setCustomId('music:pause')
    .setLabel(isPaused ? 'Tiếp tục' : 'Tạm dừng')
    .setEmoji(isPaused ? '▶️' : '⏸️')
    .setStyle(isPaused ? ButtonStyle.Success : ButtonStyle.Secondary)
    .setDisabled(!hasCurrent);

  const skipButton = new ButtonBuilder()
    .setCustomId('music:skip')
    .setLabel('Bài tiếp')
    .setEmoji('⏭️')
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(!hasCurrent && player.queue.length === 0);

  const loopButton = new ButtonBuilder()
    .setCustomId('music:loop')
    .setLabel(`Lặp: ${loop.label}`)
    .setEmoji(loop.emoji)
    .setStyle(loop.style);

  const stopButton = new ButtonBuilder()
    .setCustomId('music:stop')
    .setLabel('Dừng & rời kênh')
    .setEmoji('⏹️')
    .setStyle(ButtonStyle.Danger);

  return new ActionRowBuilder().addComponents(pauseButton, skipButton, loopButton, stopButton);
}

function buildPaginationRow(player) {
  const pages = totalPages(player);
  if (pages <= 1) return null;

  const page = clampPage(player);

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('music:page:prev')
      .setLabel('Trang trước')
      .setEmoji('◀️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId('music:page:info')
      .setLabel(`Trang ${page + 1} / ${pages}`)
      .setStyle(ButtonStyle.Primary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId('music:page:next')
      .setLabel('Trang sau')
      .setEmoji('▶️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= pages - 1),
  );
}

/**
 * Payload đầy đủ để gửi/cập nhật bảng điều khiển.
 */
function buildPanelPayload(player) {
  const components = [buildSelectRow(player), buildControlRow(player)];
  const pagination = buildPaginationRow(player);
  if (pagination) components.push(pagination);

  return { embeds: [buildPanelEmbed(player)], components };
}

/** Payload khi phòng nhạc đóng. */
function buildClosedPayload(reason = 'Phòng nhạc đã đóng.') {
  return {
    embeds: [
      theme.noticeEmbed({
        tone: 'muted',
        title: 'Phòng nhạc đã đóng',
        description: `${reason}\nDùng \`${config.prefix}play\` hoặc \`/play\` để mở lại bất cứ lúc nào.`,
      }),
    ],
    components: [],
  };
}

module.exports = {
  PAGE_SIZE,
  STATUS_MAP,
  LOOP_MAP,
  totalPages,
  clampPage,
  buildPanelEmbed,
  buildPanelPayload,
  buildClosedPayload,
};
