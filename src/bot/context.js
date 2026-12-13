'use strict';

/**
 * Lớp trung gian giúp cùng một lệnh chạy được cho cả Slash Command và Prefix Command.
 */

const { MessageFlags } = require('discord.js');

class CommandContext {
  constructor({ client, source, interaction = null, message = null, args = [] }) {
    this.client = client;
    this.source = source;
    this.interaction = interaction;
    this.message = message;
    this.args = args;

    const base = interaction ?? message;
    this.guild = base?.guild ?? null;
    this.channel = base?.channel ?? null;
    this.user = interaction ? interaction.user : message?.author ?? null;
    this.member = interaction ? interaction.member : message?.member ?? null;
  }

  get isSlash() {
    return this.source === 'slash';
  }

  get voiceChannel() {
    return this.member?.voice?.channel ?? null;
  }

  /** Toàn bộ phần đằng sau tên lệnh, dạng chuỗi. */
  get query() {
    return this.args.join(' ').trim();
  }

  _prepare(payload, ephemeral) {
    let body;
    if (typeof payload === 'string') {
      body = { content: payload };
    } else if (payload && 'embeds' in payload) {
      body = { ...payload, embeds: payload.embeds };
    } else {
      body = { ...payload };
    }

    if (ephemeral && this.isSlash) {
      body.flags = (body.flags ?? 0) | MessageFlags.Ephemeral;
    }
    if (!this.isSlash) delete body.flags;

    return body;
  }

  /**
   * Trả lời người dùng. Slash command hỗ trợ ephemeral, prefix thì gửi tin thường.
   */
  async reply(payload, { ephemeral = false } = {}) {
    const body = this._prepare(payload, ephemeral);

    if (this.isSlash) {
      if (this.interaction.deferred || this.interaction.replied) {
        return this.interaction.followUp(body);
      }
      return this.interaction.reply(body);
    }

    return this.channel.send(body);
  }

  async replyEmbed(embed, options = {}) {
    return this.reply({ embeds: [embed] }, options);
  }

  /** Phản ứng emoji cho prefix command (thay cho tin nhắn thừa). */
  async react(emoji = '🎧') {
    if (!this.message) return;
    await this.message.react(emoji).catch(() => {});
  }

  async defer() {
    if (!this.isSlash) return;
    if (!this.interaction.deferred && !this.interaction.replied) {
      await this.interaction.deferReply();
    }
  }
}

module.exports = { CommandContext };
