'use strict';

/** Quản lý tất cả GuildPlayer đang hoạt động. */

const { GuildPlayer } = require('./player');
const logger = require('../../lib/logger').createLogger('music');

class MusicManager {
  constructor(client) {
    this.client = client;
    /** @type {Map<string, GuildPlayer>} */
    this.players = new Map();
  }

  get(guildId) {
    const player = this.players.get(guildId);
    if (!player || player.destroyed) return null;
    return player;
  }

  getOrCreate(guild) {
    const existing = this.get(guild.id);
    if (existing) return existing;

    const player = new GuildPlayer(this, guild);
    this.players.set(guild.id, player);
    logger.debug(`Tạo phòng nhạc cho guild ${guild.id}`);
    return player;
  }

  destroy(guildId, reason = 'Phòng nhạc đã đóng.') {
    const player = this.players.get(guildId);
    this.players.delete(guildId);

    if (!player) return false;

    try {
      player.stop(reason);
    } catch (error) {
      logger.warn(`Lỗi khi đóng phòng nhạc ${guildId}: ${error.message}`);
    }

    return true;
  }

  destroyAll(reason = 'Bot đang tắt.') {
    for (const guildId of [...this.players.keys()]) {
      this.destroy(guildId, reason);
    }
  }

  stats() {
    return {
      guilds: this.players.size,
      playing: [...this.players.values()].filter((player) => Boolean(player.current)).length,
    };
  }
}

module.exports = { MusicManager };
