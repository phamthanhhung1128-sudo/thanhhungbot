'use strict';

/**
 * Quản lý trình phát nhạc cho từng server:
 * hàng đợi, kết nối voice, embed "đang phát", nút điều khiển và vòng đời player.
 */

const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  StreamType,
  NoSubscriberBehavior,
} = require('@discordjs/voice');
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionsBitField,
} = require('discord.js');
const prism = require('prism-media');

const { config } = require('../config');
const { createLogger } = require('../utils/logger');
const { escapeMarkdown } = require('../utils/format');

const logger = createLogger('player');

/** Thông tin embed lấy trực tiếp từ trạng thái thật của AudioPlayer. */
const STATUS_TEXT = {
  playing: '▶️ Đang phát',
  paused: '⏸️ Tạm dừng',
  idle: '⏹️ Đã dừng',
};

/**
 * Tạo Error có mã lỗi để nơi gọi hiển thị thông báo phù hợp.
 *
 * @param {string} message
 * @param {string} code
 * @returns {Error & { code: string }}
 */
function voiceError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

class GuildMusicPlayer {
  /**
   * @param {PlayerManager} manager
   * @param {import('discord.js').Guild} guild
   */
  constructor(manager, guild) {
    this.manager = manager;
    this.client = manager.client;
    this.guild = guild;

    /** @type {Array<{ track: object, requesterId: string, requestedAt: number }>} */
    this.queue = [];
    /** @type {{ track: object, requesterId: string, requestedAt: number } | null} */
    this.current = null;

    this.connection = null;
    this.ffmpeg = null;
    this.textChannel = null;
    this.panelMessage = null;

    this.idleTimer = null;
    this.panelTimer = null;
    this.destroyed = false;

    this._advancing = false;
    this._ignoreIdle = false;
    this._destroying = false;

    this.player = createAudioPlayer({
      behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
    });

    this.player.on(AudioPlayerStatus.Idle, () => {
      if (this._ignoreIdle || this.destroyed) return;
      if (!this.current) return;

      this.advance({ reason: 'ended' }).catch((error) => {
        logger.error(`Lỗi khi chuyển bài: ${error.message}`);
      });
    });

    this.player.on(AudioPlayerStatus.Playing, () => this.schedulePanelUpdate());
    this.player.on(AudioPlayerStatus.Paused, () => this.schedulePanelUpdate());
    this.player.on(AudioPlayerStatus.AutoPaused, () => this.schedulePanelUpdate());

    this.player.on('error', (error) => {
      const track = this.current?.track;

      logger.error(`AudioPlayer báo lỗi${track ? ` ở bài "${track.name}"` : ''}: ${error.message}`);

      if (!track) return;

      this.advance({ reason: 'error', failedTrack: track, error }).catch((advanceError) => {
        logger.error(`Lỗi xử lý bài hỏng: ${advanceError.message}`);
      });
    });
  }

  /* ───────────────  Trạng thái  ─────────────── */

  get isPaused() {
    const status = this.player.state.status;
    return status === AudioPlayerStatus.Paused || status === AudioPlayerStatus.AutoPaused;
  }

  get voiceChannelId() {
    if (!this.connection) return null;
    if (this.connection.state.status === VoiceConnectionStatus.Destroyed) return null;
    return this.connection.joinConfig.channelId ?? null;
  }

  /**
   * Danh sách quyền bot còn thiếu tại một kênh thoại.
   *
   * @param {import('discord.js').VoiceBasedChannel} channel
   * @returns {string[]}
   */
  getMissingPermissions(channel) {
    const me = this.guild.members.me;

    if (!me) return ['Bot chưa sẵn sàng trong server'];

    const permissions = channel.permissionsFor(me);

    const required = [
      { flag: PermissionsBitField.Flags.ViewChannel, label: 'Xem kênh (View Channel)' },
      { flag: PermissionsBitField.Flags.Connect, label: 'Kết nối (Connect)' },
      { flag: PermissionsBitField.Flags.Speak, label: 'Nói (Speak)' },
    ];

    return required
      .filter((item) => !permissions?.has(item.flag))
      .map((item) => item.label);
  }

  /* ───────────────  Kết nối voice  ─────────────── */

  /**
   * Vào kênh thoại của người dùng.
   *
   * @param {import('discord.js').VoiceBasedChannel} channel
   */
  async ensureConnection(channel) {
    const missing = this.getMissingPermissions(channel);

    if (missing.length > 0) {
      throw voiceError(
        `Bot còn thiếu quyền: **${missing.join('**, **')}** tại kênh **${channel.name}**. Hãy cấp quyền cho bot rồi thử lại.`,
        'MISSING_PERMISSIONS',
      );
    }

    if (
      channel.userLimit > 0 &&
      channel.members.size >= channel.userLimit &&
      !channel.members.has(this.client.user.id)
    ) {
      throw voiceError(
        `Kênh thoại **${channel.name}** đã đầy. Hãy chọn kênh khác hoặc nhờ ai đó rời kênh.`,
        'CHANNEL_FULL',
      );
    }

    if (this.connection && this.connection.state.status !== VoiceConnectionStatus.Destroyed) {
      if (this.connection.joinConfig.channelId === channel.id) {
        if (this.connection.state.status !== VoiceConnectionStatus.Ready) {
          await entersState(this.connection, VoiceConnectionStatus.Ready, 20_000);
        }

        return this.connection;
      }

      throw voiceError(
        `Bot đang phát nhạc ở kênh <#${this.connection.joinConfig.channelId}>. Hãy vào kênh đó để yêu cầu bài hát.`,
        'DIFFERENT_CHANNEL',
      );
    }

    const connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: this.guild.id,
      adapterCreator: this.guild.voiceAdapterCreator,
      selfDeaf: true,
      selfMute: false,
    });

    this.connection = connection;
    connection.subscribe(this.player);
    this.attachConnectionListeners(connection);

    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    } catch {
      this.destroy({ reason: 'Không kết nối được kênh thoại' });
      throw voiceError(
        'Bot không thể kết nối tới kênh thoại (quá thời gian chờ). Hãy thử lại sau ít phút.',
        'VOICE_TIMEOUT',
      );
    }

    logger.info(`[${this.guild.id}] Đã vào kênh thoại "${channel.name}".`);
    return connection;
  }

  /**
   * Lắng nghe sự kiện mất kết nối để dọn dẹp trạng thái, tránh treo.
   *
   * @param {import('@discordjs/voice').VoiceConnection} connection
   */
  attachConnectionListeners(connection) {
    connection.on('error', (error) => {
      logger.error(`[${this.guild.id}] Lỗi kết nối voice: ${error.message}`);
    });

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        // Discord có thể đang chuyển vùng voice — thử phục hồi trước.
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        logger.warn(`[${this.guild.id}] Mất kết nối voice, đang dọn dẹp.`);
        await this.handleConnectionLost();
      }
    });

    connection.on(VoiceConnectionStatus.Destroyed, () => {
      if (this._destroying) return;
      this.cleanupConnectionState();
    });
  }

  /** Dọn dẹp khi connection bị Discord huỷ từ bên ngoài. */
  cleanupConnectionState() {
    this.destroyed = true;
    this.connection = null;
    this.killFfmpeg();
    this.clearIdleTimer();

    this._ignoreIdle = true;

    try {
      this.player.stop(true);
    } catch {
      /* bỏ qua */
    }

    this._ignoreIdle = false;

    this.current = null;
    this.queue = [];

    const panel = this.panelMessage;
    this.panelMessage = null;
    panel?.delete().catch(() => {});

    this.player.removeAllListeners();
    this.manager.remove(this.guild.id);
  }

  /** Mất kết nối voice: báo người dùng và dọn sạch. */
  async handleConnectionLost() {
    if (this.destroyed) return;

    const channel = this.panelMessage?.channel ?? this.textChannel;

    await this.destroy({ reason: 'Mất kết nối tới kênh thoại' });

    if (channel?.send) {
      await channel
        .send('⚠️ Bot đã mất kết nối tới kênh thoại và đã dọn dẹp trạng thái. Dùng `/play` hoặc `hplay` để bắt đầu lại.')
        .catch(() => {});
    }
  }

  /* ───────────────  Hàng đợi & phát nhạc  ─────────────── */

  /**
   * Thêm bài vào hàng đợi, tự phát nếu đang rảnh.
   *
   * @param {object} track
   * @param {string} requesterId
   * @param {import('discord.js').TextBasedChannel} [textChannel]
   * @returns {number} vị trí trong hàng đợi (1 = sắp phát)
   */
  enqueue(track, requesterId, textChannel = null) {
    if (textChannel) this.textChannel = textChannel;

    this.queue.push({ track, requesterId, requestedAt: Date.now() });

    const position = this.queue.length + (this.current ? 1 : 0);

    if (!this.current) this.startIfIdle();

    return position;
  }

  startIfIdle() {
    if (this.destroyed || this.current) return;

    if (this._advancing) {
      const retry = setTimeout(() => this.startIfIdle(), 100);
      retry.unref?.();
      return;
    }

    this.advance({ reason: 'auto' }).catch((error) => {
      logger.error(`Không thể bắt đầu phát: ${error.message}`);
    });
  }

  /**
   * Kết thúc bài hiện tại và chuyển sang bài kế tiếp.
   *
   * @param {{ reason?: 'ended'|'skip'|'error'|'auto', failedTrack?: object|null, error?: Error|null }} options
   */
  async advance({ reason = 'ended', failedTrack = null, error = null } = {}) {
    if (this.destroyed || this._advancing) return;

    this._advancing = true;

    try {
      this.clearIdleTimer();
      this.current = null;
      this.killFfmpeg();

      // Chặn sự kiện Idle phát sinh do player.stop() ngay bên dưới.
      this._ignoreIdle = true;
      try {
        this.player.stop(true);
      } catch {
        /* bỏ qua */
      }
      this._ignoreIdle = false;

      if (reason === 'error' && failedTrack) {
        await this.notifyTrackFailure(failedTrack, error);
      }

      await this.startNext();
    } finally {
      this._advancing = false;
    }
  }

  /** Phát bài đầu tiên trong hàng đợi (bỏ qua các file hỏng liên tiếp). */
  async startNext() {
    if (this.destroyed) return;

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      this.current = item;

      try {
        const ffmpeg = new prism.FFmpeg({
          args: [
            '-hide_banner',
            '-loglevel',
            'error',
            '-nostdin',
            '-i',
            item.track.path,
            '-vn',
            '-f',
            's16le',
            '-ar',
            '48000',
            '-ac',
            '2',
            'pipe:1',
          ],
        });

        this.ffmpeg = ffmpeg;
        this.attachFfmpegListeners(ffmpeg, item.track);

        const resource = createAudioResource(ffmpeg, {
          inputType: StreamType.Raw,
          metadata: { trackId: item.track.id },
        });

        this.player.play(resource);
        logger.info(`[${this.guild.id}] ▶ ${item.track.name} — ${item.track.file}`);

        await this.updatePanel();
        return;
      } catch (playError) {
        this.current = null;
        this.killFfmpeg();
        await this.notifyTrackFailure(item.track, playError);
      }
    }

    await this.onQueueEnded();
  }

  /**
   * Theo dõi ffmpeg để phát hiện file hỏng (exit code khác 0).
   *
   * @param {import('stream').Duplex & { process?: import('child_process').ChildProcess }} ffmpeg
   * @param {object} track
   */
  attachFfmpegListeners(ffmpeg, track) {
    ffmpeg.on('error', (error) => {
      logger.error(`ffmpeg lỗi ở "${track.name}": ${error.message}`);

      if (this.current?.track.id !== track.id) return;

      this.advance({ reason: 'error', failedTrack: track, error }).catch(() => {});
    });

    ffmpeg.process?.once('close', (code, signal) => {
      if (this.destroyed || this._destroying) return;
      if (this.ffmpeg !== ffmpeg) return;
      if (this.current?.track.id !== track.id) return;
      if (signal || code === 0) return;

      logger.warn(`ffmpeg thoát với mã ${code} khi phát "${track.name}" (file có thể bị hỏng).`);

      this.advance({
        reason: 'error',
        failedTrack: track,
        error: new Error(`ffmpeg thoát với mã ${code}`),
      }).catch(() => {});
    });
  }

  /** Dừng tiến trình ffmpeg hiện tại. */
  killFfmpeg() {
    if (!this.ffmpeg) return;

    const ffmpeg = this.ffmpeg;
    this.ffmpeg = null;

    try {
      ffmpeg.process?.kill('SIGKILL');
    } catch {
      /* bỏ qua */
    }

    try {
      ffmpeg.destroy();
    } catch {
      /* bỏ qua */
    }
  }

  /** Báo lỗi file hỏng / thiếu ffmpeg rồi đi tiếp. */
  async notifyTrackFailure(track, error) {
    const message = String(error?.message || '');

    const ffmpegMissing =
      error?.code === 'ENOENT' ||
      /ffmpeg\/avconv not found|spawn ffmpeg|not found/i.test(message);

    logger.error(`Không phát được "${track.name}": ${message}`);

    const notice = ffmpegMissing
      ? [
          '❌ **Không tìm thấy ffmpeg** — bot cần ffmpeg để giải mã MP3.',
          'Chạy `npm install` lại (gói `ffmpeg-static` sẽ tự tải binary) hoặc cài ffmpeg vào PATH rồi khởi động lại bot.',
        ].join('\n')
      : `❌ Không phát được **${escapeMarkdown(track.name)}** — file có thể bị hỏng hoặc không đọc được. Đang bỏ qua và phát bài tiếp theo…`;

    if (this.textChannel?.send) {
      await this.textChannel.send(notice).catch(() => {});
    }
  }

  /**
   * Hết hàng đợi: cập nhật embed, chờ 5 phút rồi rời kênh.
   */
  async onQueueEnded() {
    if (this.destroyed) return;

    this.current = null;
    this.clearIdleTimer();
    await this.updatePanel();

    this.idleTimer = setTimeout(() => {
      if (!this.current && this.queue.length === 0) {
        this.destroy({ reason: 'Hết nhạc sau 5 phút chờ' }).catch(() => {});
      }
    }, config.idleLeaveMs);

    this.idleTimer.unref?.();
  }

  /* ───────────────  Điều khiển  ─────────────── */

  /**
   * Đổi trạng thái tạm dừng / tiếp tục.
   *
   * @returns {boolean} true nếu đang tạm dừng sau khi gọi
   */
  togglePause() {
    if (!this.current) return false;

    if (this.isPaused) {
      this.player.unpause();
    } else {
      this.player.pause();
    }

    return this.isPaused;
  }

  /**
   * Bỏ qua bài hiện tại.
   *
   * @returns {boolean} false nếu không có gì để bỏ qua
   */
  skip() {
    if (!this.current) return false;

    this.advance({ reason: 'skip' }).catch((error) => {
      logger.error(`Lỗi khi bỏ qua bài: ${error.message}`);
    });

    return true;
  }

  /* ───────────────  Bảng điều khiển  ─────────────── */

  /** Tạo embed bài đang phát (hoặc trạng thái nghỉ). */
  buildEmbed() {
    const current = this.current;
    const paused = this.isPaused;
    const status = !current ? 'idle' : paused ? 'paused' : 'playing';

    const embed = new EmbedBuilder()
      .setColor(
        status === 'playing'
          ? config.colors.primary
          : status === 'paused'
            ? config.colors.warning
            : config.colors.neutral,
      )
      .setTitle(current ? '🎶 Nhạc đang phát' : '⏹️ Đã dừng phát')
      .setDescription(
        current
          ? `**${escapeMarkdown(current.track.name)}**`
          : 'Hàng đợi đã hết. Bot sẽ tự rời kênh thoại sau **5 phút** nếu không có bài mới.',
      )
      .addFields(
        { name: '⏱️ Thời lượng', value: current ? current.track.durationLabel : '--:--', inline: true },
        {
          name: '🙋 Người yêu cầu',
          value: current ? `<@${current.requesterId}>` : '—',
          inline: true,
        },
        { name: '📜 Trạng thái', value: STATUS_TEXT[status], inline: true },
        {
          name: '📋 Hàng đợi',
          value: `${this.queue.length} bài tiếp theo`,
          inline: true,
        },
      )
      .setFooter({ text: 'Dùng /play hoặc hplay để thêm bài mới' })
      .setTimestamp();

    return embed;
  }

  /** Tạo hàng nút điều khiển. */
  buildButtons() {
    const hasTrack = Boolean(this.current);
    const paused = this.isPaused;

    return new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('player:pause')
        .setLabel(paused ? 'Tiếp tục' : 'Tạm dừng')
        .setEmoji(paused ? '▶️' : '⏸️')
        .setStyle(paused ? ButtonStyle.Success : ButtonStyle.Primary)
        .setDisabled(!hasTrack),
      new ButtonBuilder()
        .setCustomId('player:skip')
        .setLabel('Bỏ qua')
        .setEmoji('⏭️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(!hasTrack && this.queue.length === 0),
      new ButtonBuilder()
        .setCustomId('player:stop')
        .setLabel('Dừng & rời kênh')
        .setEmoji('⏹️')
        .setStyle(ButtonStyle.Danger),
    );
  }

  /** Cập nhật tin nhắn trình phát (tạo mới nếu chưa có). */
  async updatePanel() {
    if (this.destroyed) return;

    const payload = { embeds: [this.buildEmbed()], components: [this.buildButtons()] };

    if (this.panelMessage) {
      try {
        this.panelMessage = await this.panelMessage.edit(payload);
        return;
      } catch {
        // Tin nhắn có thể đã bị xoá — thử gửi lại bên dưới.
        this.panelMessage = null;
      }
    }

    // Chỉ tạo tin nhắn mới khi đang có bài; nếu chỉ còn trạng thái nghỉ thì bỏ qua.
    if (!this.panelMessage && !this.current) return;
    if (!this.textChannel?.send) return;

    try {
      this.panelMessage = await this.textChannel.send(payload);
    } catch (error) {
      logger.warn(`Không gửi được bảng điều khiển: ${error.message}`);
    }
  }

  /** Cập nhật panel có debounce khi trạng thái đổi liên tục. */
  schedulePanelUpdate() {
    if (!this.panelMessage || this.destroyed) return;

    clearTimeout(this.panelTimer);
    this.panelTimer = setTimeout(() => {
      this.updatePanel().catch(() => {});
    }, 300);
    this.panelTimer.unref?.();
  }

  clearIdleTimer() {
    if (!this.idleTimer) return;

    clearTimeout(this.idleTimer);
    this.idleTimer = null;
  }

  /* ───────────────  Vòng đời  ─────────────── */

  /**
   * Dừng hoàn toàn: rời kênh, xoá hàng đợi, xoá tin nhắn trình phát.
   *
   * @param {{ reason?: string, deletePanel?: boolean }} options
   */
  async destroy({ reason = 'Đã dừng phát', deletePanel = true } = {}) {
    if (this._destroying) return;

    this._destroying = true;
    this.destroyed = true;

    this.clearIdleTimer();
    clearTimeout(this.panelTimer);
    this.killFfmpeg();
    this.queue = [];
    this.current = null;

    this._ignoreIdle = true;

    try {
      this.player.stop(true);
    } catch {
      /* bỏ qua */
    }

    this.player.removeAllListeners();

    if (this.connection) {
      try {
        this.connection.destroy();
      } catch {
        /* bỏ qua */
      }
      this.connection = null;
    }

    const panel = this.panelMessage;
    this.panelMessage = null;

    if (deletePanel && panel) {
      await panel.delete().catch(() => {});
    }

    this.manager.remove(this.guild.id);
    logger.info(`[${this.guild.id}] Đã dọn dẹp trình phát — ${reason}.`);
  }
}

class PlayerManager {
  /**
   * @param {import('discord.js').Client} client
   */
  constructor(client) {
    this.client = client;
    /** @type {Map<string, GuildMusicPlayer>} */
    this.players = new Map();
  }

  /**
   * @param {string} guildId
   * @returns {GuildMusicPlayer | null}
   */
  get(guildId) {
    const player = this.players.get(guildId);
    if (!player || player.destroyed) return null;
    return player;
  }

  /**
   * @param {import('discord.js').Guild} guild
   * @returns {GuildMusicPlayer}
   */
  getOrCreate(guild) {
    const existing = this.get(guild.id);
    if (existing) return existing;

    const player = new GuildMusicPlayer(this, guild);
    this.players.set(guild.id, player);
    return player;
  }

  remove(guildId) {
    this.players.delete(guildId);
  }

  async destroyAll(reason = 'Bot đang tắt') {
    const players = [...this.players.values()];
    await Promise.all(players.map((player) => player.destroy({ reason }).catch(() => {})));
  }
}

module.exports = { GuildMusicPlayer, PlayerManager };
