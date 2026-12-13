'use strict';

/**
 * Kiểm tra nhanh dự án trước khi chạy:
 *   npm run check
 *
 * - Cú pháp toàn bộ file JS
 * - Metadata slash command & alias
 * - Giới hạn kích thước Embed / Select / Button của Discord
 * - Phân trang menu nhạc (> 25 bài)
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

let failures = 0;
let passes = 0;

function check(label, condition, detail = '') {
  if (condition) {
    passes += 1;
    return;
  }
  failures += 1;
  console.log(`  ✗ ${label}${detail ? ` → ${detail}` : ''}`);
}

function walkJs(dir, output = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full, output);
    else if (entry.name.endsWith('.js')) output.push(full);
  }
  return output;
}

function validateEmbed(embed, label) {
  const json = embed.toJSON();
  check(`${label}: title ≤ 256`, !json.title || json.title.length <= 256);
  check(`${label}: description ≤ 4096`, !json.description || json.description.length <= 4096);
  check(`${label}: fields ≤ 25`, (json.fields || []).length <= 25);

  for (const field of json.fields || []) {
    check(`${label}: field name ≤ 256`, field.name.length <= 256, field.name);
    check(`${label}: field value ≤ 1024`, field.value.length <= 1024, field.name);
  }

  if (json.footer) check(`${label}: footer ≤ 2048`, json.footer.text.length <= 2048);
  if (json.author) check(`${label}: author name ≤ 256`, json.author.name.length <= 256);
}

function validateComponents(components, label) {
  check(`${label}: ≤ 5 action rows`, components.length <= 5, String(components.length));

  for (const row of components) {
    const json = row.toJSON();
    const items = json.components || [];

    if (json.type === 1) {
      check(`${label}: ≤ 5 button mỗi hàng`, items.length <= 5);
    }

    for (const item of items) {
      check(`${label}: customId ≤ 100`, !item.custom_id || item.custom_id.length <= 100);
      if (item.label) check(`${label}: label ≤ 80`, item.label.length <= 80, item.label);
      if (item.type === 3) {
        check(`${label}: option label ≤ 100`, (item.options || []).every((option) => option.label.length <= 100));
        check(
          `${label}: option description ≤ 100`,
          (item.options || []).every((option) => !option.description || option.description.length <= 100),
        );
        check(`${label}: option value ≤ 100`, (item.options || []).every((option) => option.value.length <= 100));
        check(`${label}: ≤ 25 options`, (item.options || []).length <= 25);
      }
    }
  }
}

function main() {
  console.log('▸ Cú pháp JavaScript');
  const files = walkJs(path.join(ROOT, 'src')).concat(walkJs(path.join(ROOT, 'scripts')));
  let syntaxErrors = 0;

  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) {
      syntaxErrors += 1;
      console.log(`  ✗ ${path.relative(ROOT, file)}\n${result.stderr}`);
    }
  }

  check(`Đã kiểm tra ${files.length} file`, syntaxErrors === 0);
  console.log(`  ${syntaxErrors === 0 ? '✓' : '✗'} ${files.length} file JS`);

  console.log('▸ Slash command');
  const { loadCommands } = require('../src/bot/commands');
  const { commands, aliases } = loadCommands();

  check('Có ít nhất 1 lệnh', commands.size > 0);

  for (const command of commands.values()) {
    const json = command.data.toJSON();
    check(`/${json.name}: tên hợp lệ`, /^[\w-]{1,32}$/.test(json.name), json.name);
    check(`/${json.name}: mô tả ≤ 100`, json.description.length > 0 && json.description.length <= 100);
    check(`/${json.name}: options ≤ 25`, (json.options || []).length <= 25);
    check(`/${json.name}: execute là hàm`, typeof command.execute === 'function');
    for (const alias of command.aliases) {
      check(`alias "${alias}" hợp lệ`, /^[\w-]{1,32}$/.test(alias), alias);
    }
  }

  check(`Alias không trùng (${aliases.size})`, aliases.size === new Set(aliases.keys()).size);

  console.log('▸ Giao diện phòng nhạc');
  const panel = require('../src/bot/ui/panel');
  const trackCount = 30;
  const tracks = Array.from({ length: trackCount }, (_, index) => ({
    id: `track${String(index).padStart(2, '0')}`,
    title: `Bài hát mẫu số ${index + 1} với tên khá dài để kiểm tra truncate`,
    artist: 'Nghệ sĩ thử nghiệm',
    formattedDuration: '03:45',
    duration: 225,
  }));

  const fakePlayer = {
    client: { user: { displayAvatarURL: () => null } },
    guild: { id: '1', iconURL: () => null },
    current: { track: tracks[0], requesterId: '123456789012345678' },
    queue: tracks.slice(1, 8).map((track) => ({ track, requesterId: '123456789012345678' })),
    tracks,
    loopMode: 'queue',
    page: 0,
    isPaused: false,
    volume: 0.8,
    voiceChannel: { id: '2', name: 'Study Room · Kênh học tập' },
    panel: null,
  };

  const pageOne = panel.buildPanelPayload(fakePlayer);
  validateEmbed(pageOne.embeds[0], 'panel');
  validateComponents(pageOne.components, 'panel');
  check('30 bài → 2 trang', panel.totalPages(fakePlayer) === 2, String(panel.totalPages(fakePlayer)));
  check('Trang 1 có 25 option', pageOne.components[0].toJSON().components[0].options.length === 25);
  check('Có hàng phân trang', pageOne.components.length === 3, String(pageOne.components.length));

  fakePlayer.page = 1;
  const pageTwo = panel.buildPanelPayload(fakePlayer);
  validateEmbed(pageTwo.embeds[0], 'panel-trang-2');
  validateComponents(pageTwo.components, 'panel-trang-2');
  check('Trang 2 có 5 option', pageTwo.components[0].toJSON().components[0].options.length === 5);

  const closed = panel.buildClosedPayload('Kiểm tra.');
  validateEmbed(closed.embeds[0], 'closed');

  console.log('▸ Parser prefix & thư viện');
  const { parsePrefix } = require('../src/bot/events/messageCreate');

  const assertParse = (input, expected) =>
    check(
      `parse "${input}"`,
      JSON.stringify(parsePrefix(input)) === JSON.stringify(expected),
      JSON.stringify(parsePrefix(input)),
    );

  assertParse('hplay', { name: 'play', args: [] });
  assertParse('h play mưa đêm', { name: 'play', args: ['mưa', 'đêm'] });
  assertParse('hhelp music', { name: 'help', args: ['music'] });
  assertParse('h  loop   track ', { name: 'loop', args: ['track'] });
  // "hello" bị cắt thành name "ello" nhưng không khớp lệnh nào nên bị bỏ qua khi dispatch.
  assertParse('hello world', { name: 'ello', args: ['world'] });
  assertParse('h', null);
  assertParse('không phải lệnh', null);

  const library = require('../src/lib/library');
  const guessed = library.guessFromFileName('Lo-fi Focus - Mưa Đêm Sài Gòn.mp3');
  check('đoán artist từ tên file', guessed.artist === 'Lo-fi Focus', guessed.artist);
  check('đoán title từ tên file', guessed.title === 'Mưa Đêm Sài Gòn', guessed.title);
  check('formatDuration 225s', library.formatDuration(225) === '3:45', library.formatDuration(225));
  check('formatDuration 3725s', library.formatDuration(3725) === '1:02:05', library.formatDuration(3725));
  check('formatDuration không hợp lệ', library.formatDuration(0) === '--:--');

  console.log('▸ Giao diện /help');
  const help = require('../src/bot/ui/help');
  const fakeClient = {
    commands,
    user: { displayAvatarURL: () => null },
    guilds: { cache: new Map() },
  };

  for (const category of ['home', 'music', 'controls', 'guide']) {
    const payload = help.buildHelpPayload(fakeClient, category);
    validateEmbed(payload.embeds[0], `help:${category}`);
    validateComponents(payload.components, `help:${category}`);
  }

  console.log(`\n${failures === 0 ? '✅' : '❌'} ${passes} kiểm tra đạt, ${failures} lỗi.`);

  if (failures > 0) process.exitCode = 1;
}

Promise.resolve()
  .then(main)
  .catch((error) => {
    console.error('❌ Kiểm tra thất bại:', error);
    process.exitCode = 1;
  });
