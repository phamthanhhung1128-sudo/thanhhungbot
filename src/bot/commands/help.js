'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { config } = require('../../config');
const { buildHelpPayload, CATEGORIES } = require('../ui/help');

const PREFIX = config.prefix;

module.exports = {
  name: 'help',
  aliases: ['h', 'commands', 'guide'],
  category: 'utility',
  description: 'Bảng hướng dẫn sử dụng bot theo từng danh mục.',
  usage: `${PREFIX}help [music|controls|guide]   ·   /help`,
  examples: [`${PREFIX}help`, `${PREFIX}help music`, '/help'],

  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Xem hướng dẫn sử dụng bot')
    .addStringOption((option) =>
      option
        .setName('category')
        .setDescription('Danh mục muốn xem')
        .setRequired(false)
        .addChoices(
          Object.entries(CATEGORIES).map(([value, meta]) => ({
            name: `${meta.emoji} ${meta.label}`,
            value,
          })),
        ),
    ),

  async execute(ctx) {
    const raw = ctx.isSlash
      ? (ctx.interaction.options.getString('category') || 'home').toLowerCase()
      : (ctx.args[0] || 'home').toLowerCase();

    const aliasMap = { command: 'music', commands: 'music', control: 'controls', tutorial: 'guide', home: 'home' };
    const category = CATEGORIES[raw] ? raw : aliasMap[raw] && CATEGORIES[aliasMap[raw]] ? aliasMap[raw] : 'home';

    return ctx.reply(buildHelpPayload(ctx.client, category));
  },
};
