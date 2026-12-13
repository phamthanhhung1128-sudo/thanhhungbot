'use strict';

/** REST API cho website: trạng thái bot, danh sách nhạc, stream audio (hỗ trợ Range). */

const express = require('express');
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');

const { config } = require('../../config');
const library = require('../../lib/library');
const logger = require('../../lib/logger').createLogger('api');

/** Quyền tối thiểu để bot đọc kênh, gửi tin, dùng slash command và phát nhạc. */
const INVITE_PERMISSIONS = 3230720;

function createInviteUrl() {
  if (!config.clientId) return null;
  const params = new URLSearchParams({
    client_id: config.clientId,
    scope: 'bot applications.commands',
    permissions: String(INVITE_PERMISSIONS),
  });
  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

function publicTrack(track) {
  return {
    id: track.id,
    title: track.title,
    artist: track.artist,
    album: track.album,
    file: track.file,
    duration: track.duration,
    formattedDuration: track.formattedDuration,
    size: track.size,
    mime: track.mime,
    url: track.streamUrl,
  };
}

function createApiRouter({ client = null } = {}) {
  const router = express.Router();

  router.get('/health', (req, res) => {
    const botReady = Boolean(client?.isReady?.());
    const musicStats = client?.music?.stats?.() ?? { guilds: 0, playing: 0 };

    res.json({
      status: 'ok',
      app: config.brand.webName,
      version: require('../../../package.json').version,
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString(),
      bot: {
        ready: botReady,
        tag: botReady ? client.user.tag : null,
        guilds: botReady ? client.guilds.cache.size : 0,
        players: musicStats,
      },
      inviteUrl: createInviteUrl(),
      musicFolder: path.relative(config.rootDir, config.musicDir) || 'music',
      extensions: config.musicExtensions,
    });
  });

  router.get('/music', async (req, res) => {
    try {
      const tracks = await library.listTracks({ fresh: req.query.refresh === '1' });
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        folder: path.relative(config.rootDir, config.musicDir) || 'music',
        count: tracks.length,
        totalDuration: tracks.reduce((sum, track) => sum + (track.duration || 0), 0),
        tracks: tracks.map(publicTrack),
      });
    } catch (error) {
      logger.error('GET /api/music lỗi:', error);
      res.status(500).json({ error: 'Không đọc được thư viện nhạc.' });
    }
  });

  router.get('/music/:id', async (req, res) => {
    try {
      const track = await library.getTrackById(req.params.id);
      if (!track) return res.status(404).json({ error: 'Không tìm thấy bài hát.' });
      return res.json(publicTrack(track));
    } catch (error) {
      logger.error('GET /api/music/:id lỗi:', error);
      return res.status(500).json({ error: 'Lỗi máy chủ.' });
    }
  });

  router.get('/music/:id/stream', async (req, res) => {
    let track;
    try {
      track = await library.getTrackById(req.params.id);
    } catch (error) {
      logger.error('Không đọc được thư viện:', error);
      return res.status(500).json({ error: 'Lỗi máy chủ.' });
    }

    if (!track) return res.status(404).json({ error: 'Không tìm thấy bài hát.' });

    let stat;
    try {
      stat = await fsp.stat(track.path);
    } catch {
      return res.status(404).json({ error: 'File nhạc không còn tồn tại.' });
    }

    const total = stat.size;
    const range = req.headers.range;

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', track.mime || 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    const streamFile = (start, end, status = 200) => {
      const stream = fs.createReadStream(track.path, { start, end });

      stream.on('error', (error) => {
        logger.warn(`Lỗi stream ${track.file}: ${error.message}`);
        if (!res.headersSent) res.status(500).end();
        else res.destroy();
      });

      res.on('close', () => stream.destroy());
      stream.pipe(res);
    };

    if (!range) {
      res.status(200);
      res.setHeader('Content-Length', total);
      return streamFile(0, total - 1);
    }

    const match = /bytes=(\d*)-(\d*)/.exec(String(range));
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${total}`);
      return res.end();
    }

    let start = match[1] ? Number.parseInt(match[1], 10) : 0;
    let end = match[2] ? Number.parseInt(match[2], 10) : total - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
      res.status(416).setHeader('Content-Range', `bytes */${total}`);
      return res.end();
    }

    end = Math.min(end, total - 1);

    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
    res.setHeader('Content-Length', end - start + 1);
    return streamFile(start, end, 206);
  });

  router.use((req, res) => {
    res.status(404).json({ error: `API route không tồn tại: ${req.method} ${req.originalUrl}` });
  });

  return router;
}

module.exports = { createApiRouter, createInviteUrl };
