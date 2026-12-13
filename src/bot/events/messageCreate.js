'use strict';

/** Xử lý prefix command: `hplay`, `h play`, `hp`, `h help`… */

const { config } = require('../../config');
const { CommandContext } = require('../context');
const { runCommand } = require('../dispatch');
const logger = require('../../lib/logger').createLogger('prefix');

const PREFIX = config.prefix;
const MAX_ARGS = 10;

function parsePrefix(content) {
  if (!content.toLowerCase().startsWith(PREFIX)) return null;

  const rest = content.slice(PREFIX.length).trimStart();
  if (!rest) return null;

  const spaceIndex = rest.search(/\s/);
  const headRaw = spaceIndex === -1 ? rest : rest.slice(0, spaceIndex);
  const tailRaw = spaceIndex === -1 ? '' : rest.slice(spaceIndex + 1).trim();

  return {
    name: headRaw.toLowerCase(),
    args: tailRaw ? tailRaw.split(/\s+/).slice(0, MAX_ARGS) : [],
  };
}

module.exports = {
  parsePrefix,
  name: 'messageCreate',

  async execute(client, message) {
    try {
      if (!message.guild || message.author?.bot || message.webhookId) return;

      const parsed = parsePrefix(message.content || '');
      if (!parsed) return;

      const command = client.commands.get(parsed.name) || client.commands.get(client.aliases.get(parsed.name));
      if (!command) return;

      const ctx = new CommandContext({
        client,
        source: 'prefix',
        message,
        args: parsed.args,
      });

      logger.debug(`${message.author.tag}: ${PREFIX}${parsed.name}`);
      await runCommand({ client, command, ctx });
    } catch (error) {
      logger.error('Lỗi xử lý prefix command:', error);
    }
  },
};
