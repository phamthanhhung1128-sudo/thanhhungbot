'use strict';

/** Logger nhỏ, dễ đọc, có màu — tránh thêm dependency không cần thiết. */

const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

const LEVELS = {
  info: { color: COLORS.cyan, label: 'INFO ' },
  ready: { color: COLORS.green, label: 'READY' },
  warn: { color: COLORS.yellow, label: 'WARN ' },
  error: { color: COLORS.red, label: 'ERROR' },
  debug: { color: COLORS.magenta, label: 'DEBUG' },
};

function timestamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function write(level, scope, args) {
  const meta = LEVELS[level] || LEVELS.info;
  const prefix = `${COLORS.gray}${timestamp()}${COLORS.reset} ${meta.color}${meta.label}${COLORS.reset} ${
    scope ? `${COLORS.blue}[${scope}]${COLORS.reset} ` : ''
  }`;
  // eslint-disable-next-line no-console
  console.log(prefix, ...args);
}

/**
 * Tạo logger có scope cố định: const log = createLogger('bot');
 */
function createLogger(scope = '') {
  return {
    info: (...args) => write('info', scope, args),
    ready: (...args) => write('ready', scope, args),
    warn: (...args) => write('warn', scope, args),
    error: (...args) => write('error', scope, args),
    debug: (...args) => {
      if (process.env.DEBUG) write('debug', scope, args);
    },
  };
}

module.exports = createLogger();
module.exports.createLogger = createLogger;
