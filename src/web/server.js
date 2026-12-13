'use strict';

/** Express server phục vụ website học tập + API nhạc. */

const express = require('express');
const path = require('node:path');

const { config } = require('../config');
const logger = require('../lib/logger').createLogger('web');
const { createApiRouter } = require('./routes/api');

const PUBLIC_DIR = path.join(__dirname, 'public');

function createServer({ client = null } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '32kb' }));

  // API
  app.use('/api', createApiRouter({ client }));

  // Trang tĩnh
  app.use(
    express.static(PUBLIC_DIR, {
      extensions: ['html'],
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }),
  );

  // 404
  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Không tìm thấy API.' });
    }
    return res.status(404).send(
      '<!doctype html><meta charset="utf-8"><title>404</title><body style="background:#0b0d13;color:#edf0f7;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h1 style="font-size:64px;margin:0">404</h1><p style="color:#7c8699">Trang này không tồn tại.</p><a href="/" style="color:#8b93ff">← Về trang chủ</a></div></body>',
    );
  });

  // Xử lý lỗi tập trung
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    logger.error('Lỗi request:', error.message);

    if (req.path.startsWith('/api')) {
      return res.status(500).json({ error: 'Lỗi máy chủ nội bộ.' });
    }

    return res.status(500).send('Lỗi máy chủ nội bộ.');
  });

  return app;
}

module.exports = { createServer, PUBLIC_DIR };
