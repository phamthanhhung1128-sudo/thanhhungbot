'use strict';

/**
 * GuildPlayer — "phòng nhạc" cho một server.
 * Quản lý: kết nối voice, hàng đợi, vòng lặp, trạng thái phát và bảng điều khiển.
 */

const { spawn } = require('node:child_process');
const {
  AudioPlayerStatus,
  VoiceConnectionStatus,
  createAudioPlayer,
  createAudioResource,
  joinVoiceChannel,
  entersState,
  StreamType,
  NoSubscriberBehavior,
} = require('@discordjs/voice');

const { config } = require('../../config');
const logger = require('../../lib/logger').createLogger('player');
const library = require('../../lib/library');
const panel = require('../ui/panel');
const theme = require('../ui/theme');

const LOOP_ORDER = ['off', 'track', 'queue'];

class GuildPlayer {
  constructor(manager, guild) {
    this.manager = manager;
    this.client = manager.client;
    this.guild = guild;

    /** @type {{ track: object, requesterId: string } | null} */
    this.current = null;
    /** @type {Array<{ track: object, requesterId: string }>} */
    this.queue = [];
    /** @type {Array<object>} toàn bộ thư viện (dùng cho menu) */
    this.tracks = [];

    this.loopMode = 'off';
    this.volume = 1;
    this.page = 0;
    this.textChannel = null;
    this.panel = null;

    this.connection = null;
    this.ffmpeg = null;
    this.destroyed = false;

    this._advancing = false;
    this._stopping = false;
    this._sequence = 0;
    this._idleTimer = null;
    this._emptyTimer = null;
    this._panelTimer = null;
    this._ffmpegWarned = false;

    this.player = createAudioPlayer({
      behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
    });

    this.player.on(AudioPlayerStatus.Idle, () => this._onIdle());
    this.player.on(AudioPlayerStatus.Playing, () => this.schedulePanelUpdate());
    this.player.on(AudioPlayerStatus.Paused, () => this.schedulePanelUpdate());
    this.player.on('error', (error) => this._onAudioError(error));
  }

  /* ─────────────────────────  Trạng thái  ───────────────────────── */

  get isPaused() {
    const status = this.player.state.status;
    return status === AudioPlayerStatus.Paused || status === AudioPlayerStatus.AutoPaused;
  }

  get voiceChannel() {
    return this.guild.members.me?.voice?.channel ?? null;
  }

  get panelChannel() {
    return this.panel?.channel ?? this.textChannel;
  }

  /* ─────────────────────────  Kết nối voice  ───────────────────────── */

  async connect(channel, textChannel = null) {
    if (textChannel) this.textChannel = textChannel;

    if (
      this.connection &&
      this.connection.state.status !== VoiceConnectionStatus.Destroyed &&
      this.connection.joinConfig.channelId === channel.id
    ) {
      if (this.connection.state.status !== VoiceConnectionStatus.Ready) {
        await entersState(this.connection, VoiceConnectionStatus.Ready, 20_000);
      }
      return this.connection;
    }

    if (this.connection) {
      try {
        this.connection.destroy();
      } catch {
        /* noop */
      }
      this.connection = null;
    }

    this.connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: this.guild.id,
      adapterCreator: this.guild.voiceAdapterCreator,
      selfDeaf: true,
      selfMute: false,
    });

    this.connection.subscribe(this.player);

    this.connection.on('error', (error) => {
      logger.warn(`[${this.guild.id}] Voice connection error: ${error.message}`);
    });

    this.connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        // Thử phục hồi (mạng chập chờn) trước khi kết luận là bị ngắt.
        await Promise.race([
          entersState(this.connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(this.connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        this.manager.destroy(this.guild.id, 'Bot đã bị ngắt khỏi kênh thoại.');
      }
    });

    this.connection.on(VoiceConnectionStatus.Destroyed, () => {
      if (!this._stopping && !this.destroyed) {
        this.connection = null;
      }
    });

    try {
      await entersState(this.connection, VoiceConnectionStatus.Ready, 20_000);
    } catch {
      const error = new Error('Không thể kết nối tới kênh thoại (quá thời gian chờ).');
      error.code = 'VOICE_TIMEOUT';
      throw error;
    }

    logger.info(`[${this.guild.id}] Đã kết nối kênh thoại "${channel.name}"`);
    return this.connection;
  }

  /* ─────────────────────────  Thư viện & bảng điều khiển  ───────────────────────── */

  async refreshTracks(fresh = false) {
    this.tracks = await library.listTracks({ fresh });
    const maxPage = Math.max(0, panel.totalPages(this) - 1);
    if (this.page > maxPage) this.page = maxPage;
    return this.tracks;
  }

  async sendPanel(channel) {
    this.textChannel = channel;
    const message = await channel.send(panel.buildPanelPayload(this));
    this.panel = { channel, message };
    return message;
  }

  schedulePanelUpdate() {
    if (!this.panel || this.destroyed) return;
    clearTimeout(this._panelTimer);
    this._panelTimer = setTimeout(() => {
      this.updatePanel().catch(() => {});
    }, config.limits.panelUpdateDelayMs);
    this._panelTimer.unref?.();
  }

  async updatePanel() {
    if (!this.panel || this.destroyed) return false;
    const { channel, message } = this.panel;

    try {
      const target =
        message ?? (channel?.messages ? await channel.messages.fetch(this.panel.messageId) : null);
      if (!target) return false;
      this.panel.message = await target.edit(panel.buildPanelPayload(this));
      return true;
    } catch (error) {
      logger.debug(`Không cập nhật được panel: ${error.message}`);
      this.panel = null;
      return false;
    }
  }

  /* ─────────────────────────  Phát nhạc  ───────────────────────── */

  _killFfmpeg() {
    if (!this.ffmpeg) return;
    const proc = this.ffmpeg;
    this.ffmpeg = null;
    try {
      proc.kill('SIGKILL');
    } catch {
      /* noop */
    }
  }

  _createResource(track, sequence) {
    this._killFfmpeg();

    const args = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-nostdin',
      '-i',
      track.path,
      '-vn',
      '-map',
      '0:a:0',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      'pipe:1',
    ];

    const proc = spawn(config.ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    this.ffmpeg = proc;

    proc.on('error', (error) => this._onFfmpegError(error, track));
    proc.stderr?.on('data', (chunk) => {
      const text = String(chunk).trim();
      if (text) logger.debug(`ffmpeg: ${text.slice(0, 300)}`);
    });
    proc.on('close', (code) => {
      if (code && code !== 0 && code !== 255) {
        logger.warn(`ffmpeg kết thúc với mã ${code} khi phát "${track.title}"`);
      }
    });

    const resource = createAudioResource(proc.stdout, {
      inputType: StreamType.Raw,
      inlineVolume: true,
      metadata: { track, sequence },
    });

    if (resource.volume) resource.volume.setVolume(this.volume);
    return resource;
  }

  /**
   * Bắt đầu phát một item { track, requesterId }.
   */
  start(item) {
    if (!item?.track || this.destroyed) return;
    this.clearIdleTimer();
    this.current = { track: item.track, requesterId: item.requesterId ?? null };
    this._sequence += 1;

    try {
      const resource = this._createResource(item.track, this._sequence);
      this.player.play(resource);
      logger.info(`[${this.guild.id}] ▶ ${item.track.title} — ${item.track.file}`);
    } catch (error) {
      logger.error(`Không phát được "${item.track.title}":`, error.message);
      this._advance('error');
      return;
    }

    this.schedulePanelUpdate();
  }

  /** Thêm một bài vào hàng đợi, phát ngay nếu đang rảnh. */
  addToQueue(track, requesterId) {
    const item = { track, requesterId };
    this.queue.push(item);

    if (!this.current && !this.destroyed) {
      const next = this.queue.shift();
      this.start(next);
      return { started: true, position: 1 };
    }

    this.schedulePanelUpdate();
    return { started: false, position: this.queue.length };
  }

  _advance(reason = 'skip') {
    if (this._advancing || this.destroyed) return;
    this._advancing = true;

    const previous = this.current;
    this.current = null;
    this._killFfmpeg();

    try {
      if (reason === 'ended' && previous) {
        if (this.loopMode === 'track') {
          this.start(previous);
          return;
        }
        if (this.loopMode === 'queue') {
          this.queue.push(previous);
        }
      }

      const next = this.queue.shift();
      if (next) {
        this.start(next);
        return;
      }

      this._handleQueueEnd(reason);
    } finally {
      this._advancing = false;
    }
  }

  _handleQueueEnd(reason) {
    this.current = null;

    try {
      this.player.stop(true);
    } catch {
      /* noop */
    }

    this.schedulePanelUpdate();

    if (reason === 'ended') {
      this.notify({
        tone: 'muted',
        title: 'Đã phát hết danh sách',
        description: 'Hàng đợi đã trống. Thêm bài mới từ menu hoặc dùng `' + config.prefix + 'play` nhé.',
        footer: `Bot sẽ rời kênh sau ${Math.round(config.limits.idleLeaveMs / 1000)} giây nếu không có bài mới.`,
      });
    }

    this._scheduleIdleLeave();
  }

  _onIdle() {
    if (this.destroyed || this._stopping || this._advancing) return;

    // Bỏ qua sự kiện Idle "cũ" phát ra khi vừa chuyển sang bài khác.
    const idleSequence = this.player.state.resource?.metadata?.sequence;
    if (idleSequence !== undefined && idleSequence !== this._sequence) return;

    if (!this.current) return;
    this._advance('ended');
  }

  _onAudioError(error) {
    logger.error(`[${this.guild.id}] Audio player error:`, error?.message || error);
    if (this.destroyed) return;

    this.notify({
      tone: 'danger',
      title: 'Không phát được bài này',
      description: 'File có thể bị lỗi hoặc ffmpeg không đọc được. Đang chuyển sang bài tiếp theo…',
    });

    this._advance('error');
  }

  _onFfmpegError(error, track) {
    logger.error(`ffmpeg spawn error (${config.ffmpegPath}):`, error.message);

    if (error.code === 'ENOENT' && !this._ffmpegWarned) {
      this._ffmpegWarned = true;
      this.notify({
        tone: 'danger',
        title: 'Chưa có ffmpeg',
        description:
          'Bot cần **ffmpeg** để giải mã MP3.\nChạy `npm install` lại (package `ffmpeg-static` sẽ tự tải binary) hoặc cài ffmpeg hệ thống rồi đặt `FFMPEG_PATH` trong `.env`.',
      });
      this.manager.destroy(this.guild.id, 'Không thể phát nhạc vì thiếu ffmpeg.');
      return;
    }

    if (track) this._advance('error');
  }

  /* ─────────────────────────  Điều khiển  ───────────────────────── */

  togglePause() {
    if (!this.current) return { ok: false, reason: 'no-track' };

    if (this.isPaused) {
      this.player.unpause();
      logger.info(`[${this.guild.id}] ⏵ Tiếp tục`);
    } else {
      this.player.pause();
      logger.info(`[${this.guild.id}] ⏸ Tạm dừng`);
    }

    this.schedulePanelUpdate();
    return { ok: true, paused: this.isPaused };
  }

  skip() {
    const hadTrack = Boolean(this.current);
    if (!hadTrack && this.queue.length === 0) return { ok: false, reason: 'empty' };

    this._advance('skip');
    return { ok: true, next: this.current?.track ?? null };
  }

  cycleLoop() {
    const index = LOOP_ORDER.indexOf(this.loopMode);
    this.loopMode = LOOP_ORDER[(index + 1) % LOOP_ORDER.length];
    this.schedulePanelUpdate();
    return this.loopMode;
  }

  setVolume(value) {
    const clamped = Math.min(1.5, Math.max(0, Number(value) || 0));
    this.volume = clamped;
    const resource = this.player.state.resource;
    if (resource?.volume) resource.volume.setVolume(clamped);
    this.schedulePanelUpdate();
    return clamped;
  }

  setPage(page) {
    const maxPage = Math.max(0, panel.totalPages(this) - 1);
    this.page = Math.min(Math.max(0, Number(page) || 0), maxPage);
    return this.page;
  }

  /* ─────────────────────────  Timer & thông báo  ───────────────────────── */

  _scheduleIdleLeave() {
    this.clearIdleTimer();
    if (this.destroyed) return;

    this._idleTimer = setTimeout(() => {
      if (!this.current && this.queue.length === 0 && !this.destroyed) {
        this.manager.destroy(this.guild.id, 'Không còn bài nào trong hàng đợi.');
      }
    }, config.limits.idleLeaveMs);

    this._idleTimer.unref?.();
  }

  clearIdleTimer() {
    if (this._idleTimer) {
      clearTimeout(this._idleTimer);
      this._idleTimer = null;
    }
  }

  scheduleEmptyLeave() {
    if (this._emptyTimer || this.destroyed) return;
    this._emptyTimer = setTimeout(() => {
      this._emptyTimer = null;
      const channel = this.voiceChannel;
      if (!channel) return;
      const humans = channel.members.filter((member) => !member.user.bot).size;
      if (humans === 0) {
        this.manager.destroy(this.guild.id, 'Mọi người đã rời kênh thoại.');
      }
    }, 25_000);
    this._emptyTimer.unref?.();
  }

  cancelEmptyLeave() {
    if (this._emptyTimer) {
      clearTimeout(this._emptyTimer);
      this._emptyTimer = null;
    }
  }

  async notify({ tone = 'info', title, description, footer }) {
    const channel = this.panelChannel;
    if (!channel?.send) return;

    try {
      await channel.send({ embeds: [theme.noticeEmbed({ tone, title, description, footer })] });
    } catch (error) {
      logger.debug(`Không gửi được thông báo: ${error.message}`);
    }
  }

  /* ─────────────────────────  Dọn dẹp  ───────────────────────── */

  stop(reason = 'Đã dừng theo yêu cầu.') {
    if (this.destroyed) return;
    this._stopping = true;
    this.destroyed = true;

    this.clearIdleTimer();
    this.cancelEmptyLeave();
    clearTimeout(this._panelTimer);
    this._killFfmpeg();

    this.current = null;
    this.queue = [];

    try {
      this.player.stop(true);
      this.player.removeAllListeners();
    } catch {
      /* noop */
    }

    if (this.connection) {
      try {
        this.connection.destroy();
      } catch {
        /* noop */
      }
      this.connection = null;
    }

    const panelRef = this.panel;
    this.panel = null;

    if (panelRef?.channel) {
      const payload = panel.buildClosedPayload(reason);
      const edit = (message) => (message ? message.edit(payload).catch(() => {}) : null);

      if (panelRef.message) edit(panelRef.message);
      else {
        panelRef.channel.messages
          ?.fetch(panelRef.messageId)
          .then(edit)
          .catch(() => {});
      }
    }

    logger.info(`[${this.guild.id}] Phòng nhạc đã đóng — ${reason}`);
  }
}

module.exports = { GuildPlayer, LOOP_ORDER };
