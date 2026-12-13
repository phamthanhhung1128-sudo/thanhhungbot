'use strict';

/** Hàm dùng chung cho các lệnh (file bắt đầu bằng `_` sẽ không bị loader nạp). */

const { PermissionsBitField } = require('discord.js');
const { config } = require('../../config');
const theme = require('../ui/theme');

const PREFIX = config.prefix;

/**
 * Kiểm tra người dùng đã vào voice channel và bot có quyền tham gia chưa.
 * @returns {{ channel?: import('discord.js').VoiceBasedChannel, embed?: object }}
 */
function checkVoice(ctx) {
  const channel = ctx.voiceChannel;

  if (!channel) {
    return {
      embed: theme.noticeEmbed({
        tone: 'warning',
        title: 'Bạn chưa vào kênh thoại',
        description: `Hãy vào một kênh thoại trước, sau đó dùng lại \`${PREFIX}play\` hoặc \`/play\`.`,
      }),
    };
  }

  const me = ctx.guild.members.me;
  const permissions = channel.permissionsFor(me);

  if (!permissions?.has(PermissionsBitField.Flags.ViewChannel)) {
    return {
      embed: theme.noticeEmbed({
        tone: 'danger',
        title: 'Bot không thấy kênh thoại này',
        description: 'Hãy cấp quyền **View Channel** cho bot tại kênh thoại đó.',
      }),
    };
  }

  if (!permissions?.has(PermissionsBitField.Flags.Connect)) {
    return {
      embed: theme.noticeEmbed({
        tone: 'danger',
        title: 'Bot thiếu quyền Connect',
        description: `Cấp quyền **Connect** cho bot tại kênh **${channel.name}** rồi thử lại.`,
      }),
    };
  }

  if (!permissions?.has(PermissionsBitField.Flags.Speak)) {
    return {
      embed: theme.noticeEmbed({
        tone: 'danger',
        title: 'Bot thiếu quyền Speak',
        description: `Cấp quyền **Speak** cho bot tại kênh **${channel.name}** rồi thử lại.`,
      }),
    };
  }

  if (
    channel.userLimit > 0 &&
    channel.members.size >= channel.userLimit &&
    !channel.members.has(me.id)
  ) {
    return {
      embed: theme.noticeEmbed({
        tone: 'warning',
        title: 'Kênh thoại đã đầy',
        description: 'Hãy chọn kênh khác hoặc nhờ ai đó rời kênh để bot có chỗ.',
      }),
    };
  }

  return { channel };
}

/**
 * Lấy player đang hoạt động của guild + kiểm tra có bài hay không.
 * @returns {{ player?: import('./music/player').GuildPlayer, embed?: object }}
 */
function requirePlayer(ctx, { needTrack = false } = {}) {
  const player = ctx.client.music.get(ctx.guild.id);

  if (!player) {
    return {
      embed: theme.noticeEmbed({
        tone: 'muted',
        title: 'Phòng nhạc chưa mở',
        description: `Dùng \`${PREFIX}play\` hoặc \`/play\` để mở phòng nhạc trước nhé.`,
      }),
    };
  }

  if (needTrack && !player.current) {
    return {
      embed: theme.noticeEmbed({
        tone: 'muted',
        title: 'Chưa có bài nào đang phát',
        description: `Mở menu bằng \`${PREFIX}play\` để chọn bài từ thư viện.`,
      }),
    };
  }

  return { player };
}

/** Người dùng phải ở cùng kênh thoại với bot. */
function requireSameVoice(ctx, player) {
  const memberChannel = ctx.voiceChannel;
  const botChannel = player.voiceChannel;

  if (!botChannel || !memberChannel || memberChannel.id !== botChannel.id) {
    return theme.noticeEmbed({
      tone: 'warning',
      title: 'Sai kênh thoại',
      description: `Bạn cần vào cùng kênh thoại với bot${botChannel ? ` (**${botChannel.name}**)` : ''} để điều khiển nhạc.`,
    });
  }

  return null;
}

module.exports = { checkVoice, requirePlayer, requireSameVoice, PREFIX };
