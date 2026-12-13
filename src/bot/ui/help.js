'use strict';

/** Giao diện lệnh /help: tổng quan + menu chuyển danh mục nhanh. */

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  EmbedBuilder,
} = require('discord.js');

const { config } = require('../../config');
const theme = require('./theme');

const CATEGORIES = {
  home: {
    label: 'Tổng quan',
    emoji: '🏠',
    description: 'Tất cả danh mục lệnh',
  },
  music: {
    label: 'Phát nhạc',
    emoji: '🎵',
    description: 'Mở thư viện, chọn bài, xem hàng đợi',
  },
  controls: {
    label: 'Điều khiển',
    emoji: '🎛️',
    description: 'Tạm dừng, bỏ qua, lặp, dừng phát',
  },
  guide: {
    label: 'Hướng dẫn',
    emoji: '📚',
    description: 'Cách thêm nhạc và dùng website',
  },
};

const CATEGORY_ORDER = ['music', 'controls', 'guide'];

function prefixOf(command) {
  return `${config.prefix}${command.name}`;
}

function commandLine(command) {
  const aliases = (command.aliases || []).map((alias) => `\`${config.prefix}${alias}\``).join(' ');
  const head = `**\`/${command.name}\`  ·  \`${prefixOf(command)}\`**${aliases ? `  ·  ${aliases}` : ''}`;
  return `${head}\n${command.description}${command.usage ? `\n> \`${command.usage}\`` : ''}`;
}

function commandsByCategory(client, category) {
  if (!client?.commands) return [];
  const all = [...client.commands.values()];
  return all.filter((command) => command.category === category);
}

function buildHomeEmbed(client) {
  const counts = {
    music: commandsByCategory(client, 'music').length,
    controls: commandsByCategory(client, 'controls').length,
  };

  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setAuthor({
      name: config.brand.name.toUpperCase(),
      iconURL: client?.user?.displayAvatarURL({ size: 64 }) || undefined,
    })
    .setTitle('🎧  Trung tâm hướng dẫn')
    .setDescription(
      [
        'Phát nhạc từ **thư viện MP3 nội bộ** ngay trong kênh thoại, kèm góc học tập trên web.',
        '',
        `Tiền tố hiện tại: \`${config.prefix}\`  ·  Slash command: \`/\``,
        `Có thể viết liền \`${config.prefix}play\` hoặc tách \`${config.prefix} play\`.`,
        '',
        theme.DIVIDER,
      ].join('\n'),
    )
    .addFields(
      {
        name: '🎵  Nhạc',
        value: `\`${config.prefix}play\`  ·  \`${config.prefix}queue\`  ·  \`${config.prefix}nowplaying\`\n${counts.music} lệnh`,
        inline: true,
      },
      {
        name: '🎛️  Điều khiển',
        value: `\`${config.prefix}pause\`  ·  \`${config.prefix}skip\`  ·  \`${config.prefix}loop\`  ·  \`${config.prefix}stop\`\n${counts.controls} lệnh`,
        inline: true,
      },
      {
        name: '🌐  Website',
        value: `Pomodoro · To-do · Notes\n\`${config.publicUrl}\``,
        inline: true,
      },
    )
    .setFooter({ text: 'Chọn danh mục bên dưới để xem chi tiết từng lệnh' })
    .setTimestamp();

  const icon = client?.guilds?.cache?.first?.()?.iconURL?.({ size: 256 });
  if (icon) embed.setThumbnail(icon);

  return embed;
}

function buildCategoryEmbed(client, category) {
  const meta = CATEGORIES[category] || CATEGORIES.home;
  const commands = commandsByCategory(client, category);

  const body = commands.length
    ? commands.map(commandLine).join('\n\n')
    : 'Chưa có lệnh nào trong danh mục này.';

  return new EmbedBuilder()
    .setColor(config.colors.accent)
    .setAuthor({
      name: `${config.brand.name.toUpperCase()} · HƯỚNG DẪN`,
      iconURL: client?.user?.displayAvatarURL({ size: 64 }) || undefined,
    })
    .setTitle(`${meta.emoji}  ${meta.label}`)
    .setDescription(`${meta.description}\n\n${theme.DIVIDER}\n\n${body}`)
    .setFooter({ text: `Tổng ${commands.length} lệnh  ·  ${config.prefix}help để quay lại` })
    .setTimestamp();
}

function buildGuideEmbed(client) {
  const embed = new EmbedBuilder()
    .setColor(config.colors.success)
    .setAuthor({
      name: `${config.brand.name.toUpperCase()} · HƯỚNG DẪN`,
      iconURL: client?.user?.displayAvatarURL({ size: 64 }) || undefined,
    })
    .setTitle('📚  Bắt đầu trong 3 bước')
    .setDescription(
      [
        '**1 · Thêm nhạc**',
        `Thả file \`.mp3\` vào thư mục \`./music\` của dự án (có thể tạo thư mục con).`,
        '',
        '**2 · Vào kênh thoại**',
        'Bạn phải ở trong một kênh thoại trước khi dùng lệnh phát nhạc.',
        '',
        '**3 · Mở phòng nhạc**',
        `Gõ \`${config.prefix}play\` hoặc \`/play\`, chọn bài trong menu và tận hưởng.`,
        '',
        theme.DIVIDER,
        '',
        '**Mẹo**',
        '• Đặt tên file theo dạng `Nghệ sĩ - Tên bài.mp3` để menu hiển thị đẹp hơn.',
        '• Thêm tag ID3 (title/artist) để bot và web đọc đúng tên bài.',
        '• Website học tập chạy cùng lúc tại cổng `' + config.port + '`.',
        '• Bot tự rời kênh khi hết nhạc hoặc khi mọi người đã rời kênh.',
      ].join('\n'),
    )
    .setFooter({ text: 'Cần ffmpeg để phát nhạc — xem README.md' });

  return embed;
}

function buildHelpPayload(client, category = 'home') {
  const key = CATEGORIES[category] ? category : 'home';

  let embed;
  if (key === 'home') embed = buildHomeEmbed(client);
  else if (key === 'guide') embed = buildGuideEmbed(client);
  else embed = buildCategoryEmbed(client, key);

  const select = new StringSelectMenuBuilder()
    .setCustomId('help:select')
    .setPlaceholder('📂  Chuyển nhanh danh mục…')
    .addOptions(
      Object.entries(CATEGORIES).map(([value, meta]) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(meta.label)
          .setDescription(meta.description)
          .setEmoji(meta.emoji)
          .setValue(value)
          .setDefault(value === key),
      ),
    );

  const buttons = CATEGORY_ORDER.map((value) => {
    const meta = CATEGORIES[value];
    return new ButtonBuilder()
      .setCustomId(`help:cat:${value}`)
      .setLabel(meta.label)
      .setEmoji(meta.emoji)
      .setStyle(value === key ? ButtonStyle.Primary : ButtonStyle.Secondary);
  });

  const homeButton = new ButtonBuilder()
    .setCustomId('help:cat:home')
    .setLabel('Tổng quan')
    .setEmoji('🏠')
    .setStyle(key === 'home' ? ButtonStyle.Primary : ButtonStyle.Secondary);

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder().addComponents(select),
      new ActionRowBuilder().addComponents(homeButton, ...buttons),
    ],
  };
}

module.exports = { CATEGORIES, buildHelpPayload };
