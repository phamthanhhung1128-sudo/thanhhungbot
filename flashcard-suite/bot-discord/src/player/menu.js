'use strict';

/**
 * Menu chọn bài hát: StringSelectMenu 25 option/trang, có nút chuyển trang.
 * Phiên menu được lưu trong bộ nhớ và tự hết hạn sau 15 phút.
 */

const crypto = require('node:crypto');
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');

const { config } = require('../config');
const { truncate, escapeMarkdown } = require('../utils/format');
const { createLogger } = require('../utils/logger');

const logger = createLogger('menu');

/** @type {Map<string, { id: string, guildId: string, userId: string, tracks: object[], createdAt: number }>} */
const sessions = new Map();

function createSessionId() {
  return crypto.randomBytes(5).toString('hex');
}

/** Xoá các phiên quá hạn để không giữ dữ liệu vô hạn. */
function cleanupSessions() {
  const now = Date.now();

  for (const [id, session] of sessions) {
    if (now - session.createdAt > config.menuTtlMs) sessions.delete(id);
  }
}

/**
 * @param {{ tracks: object[] }} session
 * @returns {number}
 */
function getPageCount(session) {
  return Math.max(1, Math.ceil(session.tracks.length / config.pageSize));
}

/**
 * @param {{ tracks: object[] }} session
 * @param {number} page
 * @returns {number}
 */
function clampPage(session, page) {
  const lastPage = getPageCount(session) - 1;
  return Math.min(Math.max(0, Math.trunc(Number(page) || 0)), lastPage);
}

/**
 * Tạo payload embed + select + nút phân trang cho một trang cụ thể.
 *
 * @param {{ id: string, tracks: object[] }} session
 * @param {number} page
 * @param {import('discord.js').Guild} guild
 */
function buildMenuView(session, page, guild) {
  const totalPages = getPageCount(session);
  const safePage = clampPage(session, page);
  const startIndex = safePage * config.pageSize;
  const visibleTracks = session.tracks.slice(startIndex, startIndex + config.pageSize);

  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setTitle('Chọn bài hát để phát')
    .setDescription('Chọn một bài trong danh sách bên dưới, bot sẽ vào kênh thoại và phát ngay.')
    .setFooter({
      text: `${truncate(guild.name, 120)} — ${session.tracks.length} bài trong thư mục`,
    });

  if (totalPages > 1) {
    embed.addFields({
      name: '📄 Trang',
      value: `${safePage + 1}/${totalPages} · ${session.tracks.length} bài`,
      inline: true,
    });
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId(`music:select:${session.id}`)
    .setPlaceholder('🎵 Chọn bài hát...')
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      visibleTracks.map((track, index) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(`${startIndex + index + 1}. ${truncate(track.name, config.maxTrackNameLength)}`)
          .setDescription(track.durationLabel)
          .setValue(`track:${track.id}`)
          .setEmoji('🎵'),
      ),
    );

  const rows = [new ActionRowBuilder().addComponents(select)];

  if (totalPages > 1) {
    const prevButton = new ButtonBuilder()
      .setCustomId(`music:page:${session.id}:${safePage - 1}`)
      .setLabel('Trang trước')
      .setEmoji('⬅️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(safePage === 0);

    const pageIndicator = new ButtonBuilder()
      .setCustomId(`music:page:${session.id}:${safePage}`)
      .setLabel(`Trang ${safePage + 1}/${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true);

    const nextButton = new ButtonBuilder()
      .setCustomId(`music:page:${session.id}:${safePage + 1}`)
      .setLabel('Trang sau')
      .setEmoji('➡️')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(safePage >= totalPages - 1);

    rows.push(new ActionRowBuilder().addComponents(prevButton, pageIndicator, nextButton));
  }

  return { embeds: [embed], components: rows };
}

/**
 * Gửi menu chọn bài cho người dùng.
 *
 * @param {import('../utils/context').CommandContext} ctx
 * @param {object[]} tracks
 */
async function openMenu(ctx, tracks) {
  cleanupSessions();

  const session = {
    id: createSessionId(),
    guildId: ctx.guild.id,
    userId: ctx.user.id,
    tracks,
    createdAt: Date.now(),
  };

  sessions.set(session.id, session);

  await ctx.reply(buildMenuView(session, 0, ctx.guild));
}

/**
 * Trả lời tạm (ephemeral) an toàn cho interaction.
 *
 * @param {import('discord.js').Interaction} interaction
 * @param {string} content
 */
async function replyEphemeral(interaction, content) {
  if (!interaction.isRepliable()) return;

  const payload = { content, flags: MessageFlags.Ephemeral };

  if (interaction.deferred || interaction.replied) {
    await interaction.followUp(payload).catch(() => {});
    return;
  }

  await interaction.reply(payload).catch(() => {});
}

/**
 * Xử lý khi người dùng chọn một bài trong menu.
 *
 * @param {import('discord.js').StringSelectMenuInteraction} interaction
 * @param {import('discord.js').Client} client
 */
async function handleSelect(interaction, client) {
  const sessionId = interaction.customId.split(':')[2];
  const session = sessions.get(sessionId);

  if (!session) {
    await replyEphemeral(interaction, '⌛ Menu này đã hết hạn. Hãy dùng `/play` hoặc `hplay` để mở lại danh sách.');
    return;
  }

  if (session.guildId !== interaction.guildId) {
    await replyEphemeral(interaction, '⚠️ Menu này không thuộc server hiện tại.');
    return;
  }

  const rawValue = interaction.values?.[0] || '';
  const trackId = rawValue.replace(/^track:/, '');
  const track = session.tracks.find((item) => item.id === trackId);

  if (!track) {
    await replyEphemeral(interaction, '❌ Không tìm thấy bài hát này trong danh sách (file có thể đã bị xoá). Hãy mở lại menu bằng `/play`.');
    return;
  }

  const member = interaction.member;
  const voiceChannel = member?.voice?.channel;

  if (!voiceChannel) {
    await replyEphemeral(interaction, 'Bạn cần vào một kênh thoại trước đã nhé.');
    return;
  }

  const player = client.players.getOrCreate(interaction.guild);

  if (player.voiceChannelId && player.voiceChannelId !== voiceChannel.id) {
    await replyEphemeral(
      interaction,
      `Bot đang phát nhạc ở kênh <#${player.voiceChannelId}>. Hãy vào kênh đó để chọn bài hát.`,
    );
    return;
  }

  // Phản hồi ngay để Discord không báo "This interaction failed".
  await interaction.reply({ content: '🎧 Đang mở bài...', flags: MessageFlags.Ephemeral }).catch(() => {});

  try {
    await player.ensureConnection(voiceChannel);

    const position = player.enqueue(track, interaction.user.id, interaction.channel);

    await interaction.deleteReply().catch(() => {});

    if (position > 1) {
      await interaction
        .followUp({
          content: `➕ Đã thêm **${escapeMarkdown(track.name)}** vào hàng đợi (vị trí **#${position}**).`,
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  } catch (error) {
    logger.error(`Không mở được bài "${track.name}": ${error.message}`);

    await interaction
      .editReply({ content: `❌ ${error.message}` })
      .catch(() => {});
  }
}

/**
 * Xử lý nút "Trang trước" / "Trang sau".
 *
 * @param {import('discord.js').ButtonInteraction} interaction
 */
async function handlePage(interaction) {
  const [, , sessionId, rawPage] = interaction.customId.split(':');
  const session = sessions.get(sessionId);

  if (!session) {
    await replyEphemeral(interaction, '⌛ Menu này đã hết hạn. Hãy dùng `/play` hoặc `hplay` để mở lại danh sách.');
    return;
  }

  if (session.guildId !== interaction.guildId) {
    await replyEphemeral(interaction, '⚠️ Menu này không thuộc server hiện tại.');
    return;
  }

  await interaction
    .update(buildMenuView(session, Number(rawPage), interaction.guild))
    .catch((error) => logger.warn(`Không cập nhật được trang menu: ${error.message}`));
}

module.exports = { openMenu, handleSelect, handlePage, buildMenuView };
