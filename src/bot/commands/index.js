'use strict';

/** Loader cho toàn bộ slash/prefix command trong thư mục này. */

const fs = require('node:fs');
const path = require('node:path');
const { Collection } = require('discord.js');
const logger = require('../../lib/logger').createLogger('commands');

const REQUIRED_FIELDS = ['name', 'description', 'data', 'execute'];

function loadCommands() {
  const commands = new Collection();
  const aliases = new Collection();
  const dir = __dirname;

  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.js') && file !== 'index.js' && !file.startsWith('_'));

  for (const file of files) {
    const filePath = path.join(dir, file);
    delete require.cache[require.resolve(filePath)];
    const command = require(filePath);

    const missing = REQUIRED_FIELDS.filter((field) => !command[field]);
    if (missing.length) {
      logger.warn(`Bỏ qua ${file}: thiếu ${missing.join(', ')}`);
      continue;
    }

    if (commands.has(command.name)) {
      logger.warn(`Bỏ qua ${file}: lệnh "${command.name}" đã tồn tại`);
      continue;
    }

    command.aliases = Array.isArray(command.aliases) ? command.aliases.map((alias) => alias.toLowerCase()) : [];
    command.category = command.category || 'utility';

    commands.set(command.name, command);

    for (const alias of command.aliases) {
      if (aliases.has(alias)) {
        logger.warn(`Alias "${alias}" của ${command.name} bị trùng, bỏ qua.`);
        continue;
      }
      aliases.set(alias, command.name);
    }
  }

  return { commands, aliases };
}

module.exports = { loadCommands };
