'use strict';

/** Chạy lệnh thống nhất cho slash + prefix: cooldown, log lỗi, phản hồi an toàn. */

const { config } = require('../config');
const logger = require('../lib/logger').createLogger('command');
const theme = require('./ui/theme');

const COOLDOWN_MS = 1500;

function isOnCooldown(client, userId, commandName) {
  const key = `${userId}:${commandName}`;
  const now = Date.now();
  const expiresAt = client.cooldowns.get(key);

  if (expiresAt && expiresAt > now) {
    return Math.ceil((expiresAt - now) / 1000);
  }

  client.cooldowns.set(key, now + COOLDOWN_MS);

  // Dọn entry cũ để map không phình to.
  if (client.cooldowns.size > 500) {
    for (const [entryKey, expiry] of client.cooldowns) {
      if (expiry <= now) client.cooldowns.delete(entryKey);
    }
  }

  return 0;
}

async function runCommand({ client, command, ctx }) {
  const remaining = isOnCooldown(client, ctx.user.id, command.name);

  if (remaining > 0) {
    return ctx
      .reply(`⏳ Chậm thôi nhé! Thử lại sau **${remaining}s**.`, { ephemeral: true })
      .catch(() => {});
  }

  try {
    return await command.execute(ctx);
  } catch (error) {
    logger.error(`Lệnh "${config.prefix}${command.name}" lỗi:`, error);

    try {
      if (!ctx.isSlash || (!ctx.interaction.replied && !ctx.interaction.deferred)) {
        await ctx.replyEmbed(
          theme.errorEmbed('Có lỗi xảy ra', 'Bot gặp sự cố khi xử lý lệnh này. Chi tiết đã được ghi vào console.'),
          { ephemeral: true },
        );
      }
    } catch {
      /* không làm gì thêm */
    }

    return null;
  }
}

module.exports = { runCommand, COOLDOWN_MS };
