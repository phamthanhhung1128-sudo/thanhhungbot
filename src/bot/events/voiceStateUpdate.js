'use strict';

/** Tự rời kênh khi phòng thoại trống hoặc bot bị ngắt kết nối. */

const logger = require('../../lib/logger').createLogger('voice');

module.exports = {
  name: 'voiceStateUpdate',

  execute(client, oldState, newState) {
    const guild = newState.guild ?? oldState.guild;
    if (!guild) return;

    const player = client.music.get(guild.id);
    if (!player) return;

    const botId = client.user?.id;

    // Bot bị kick / mất kết nối khỏi voice channel.
    if (oldState.id === botId && !newState.channelId) {
      logger.info(`[${guild.id}] Bot đã rời kênh thoại.`);
      client.music.destroy(guild.id, 'Bot đã bị ngắt khỏi kênh thoại.');
      return;
    }

    const channel = player.voiceChannel;
    if (!channel) return;

    const humans = channel.members.filter((member) => !member.user.bot).size;

    if (humans === 0) {
      player.scheduleEmptyLeave();
    } else {
      player.cancelEmptyLeave();
    }
  },
};
