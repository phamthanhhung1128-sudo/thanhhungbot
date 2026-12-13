'use strict';

/**
 * Lớp bọc mỏng để một lệnh dùng chung cho cả slash command và prefix command.
 */

class CommandContext {
  /**
   * @param {{
   *   client: import('discord.js').Client,
   *   guild: import('discord.js').Guild,
   *   channel: import('discord.js').TextBasedChannel,
   *   user: import('discord.js').User,
   *   member: import('discord.js').GuildMember | null,
   *   interaction?: import('discord.js').ChatInputCommandInteraction | null,
   *   message?: import('discord.js').Message | null,
   *   args?: string[]
   * }} options
   */
  constructor({ client, guild, channel, user, member, interaction = null, message = null, args = [] }) {
    this.client = client;
    this.guild = guild;
    this.channel = channel;
    this.user = user;
    this.member = member;
    this.interaction = interaction;
    this.message = message;
    this.args = args;
  }

  get isSlash() {
    return Boolean(this.interaction);
  }

  /** Tiền tố hiển thị trong hướng dẫn: "/" hoặc "h". */
  get commandPrefix() {
    return this.isSlash ? '/' : (this.client.prefix || 'h');
  }

  /**
   * Trả lời người dùng, tự chọn reply/followUp cho slash command.
   *
   * @param {string | import('discord.js').InteractionReplyOptions | import('discord.js').MessageCreateOptions} payload
   * @returns {Promise<import('discord.js').Message | import('discord.js').InteractionResponse | void>}
   */
  async reply(payload) {
    const normalized = typeof payload === 'string' ? { content: payload } : payload;

    if (this.interaction) {
      if (this.interaction.deferred || this.interaction.replied) {
        return this.interaction.followUp(normalized);
      }

      return this.interaction.reply(normalized);
    }

    if (this.channel?.send) return this.channel.send(normalized);

    return undefined;
  }
}

module.exports = { CommandContext };
