'use strict';

/** Logger nhỏ, không phụ thuộc thư viện ngoài. */

const LEVEL_COLORS = {
  info: '\x1b[36m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  ready: '\x1b[32m',
};

const RESET = '\x1b[0m';
const GRAY = '\x1b[90m';

/**
 * Ghi log kèm thời gian và mức độ.
 *
 * @param {'info'|'warn'|'error'|'ready'} level
 * @param {string} scope
 * @param {unknown[]} args
 */
function write(level, scope, args) {
  const time = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const color = LEVEL_COLORS[level] || LEVEL_COLORS.info;
  const label = level.toUpperCase().padEnd(5);

  // eslint-disable-next-line no-console
  console.log(`${GRAY}${time}${RESET} ${color}${label}${RESET} [${scope}]`, ...args);
}

/**
 * Tạo logger cho một module.
 *
 * @param {string} scope
 */
function createLogger(scope) {
  return {
    info: (...args) => write('info', scope, args),
    warn: (...args) => write('warn', scope, args),
    error: (...args) => write('error', scope, args),
    ready: (...args) => write('ready', scope, args),
  };
}

module.exports = { createLogger };
