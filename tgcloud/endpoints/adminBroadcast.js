import { api, db } from 'sdk';
import { eq } from 'sdk/db';
import { users } from '../schema.js';
import { isUserSuperAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !isUserSuperAdmin(userId)) {
    return { success: false, error: 'Unauthorized: SuperAdmin only' };
  }

  const audience = input?.audience || 'all';
  const text = (input?.text || '').trim();
  const mediaType = ['text', 'photo', 'video'].includes(input?.mediaType) ? input.mediaType : 'text';
  const mediaUrl = (input?.mediaUrl || '').trim();
  const rawButtons = Array.isArray(input?.buttons) ? input.buttons : [];

  if (mediaType === 'text' && !text) {
    return { success: false, error: 'Message text is required' };
  }
  if ((mediaType === 'photo' || mediaType === 'video') && !mediaUrl) {
    return { success: false, error: 'Media URL or file_id is required' };
  }

  const inlineKeyboard = rawButtons
    .filter((b) => b && String(b.text || '').trim() && String(b.url || '').trim())
    .map((b) => [{
      text: String(b.text).trim(),
      url: String(b.url).trim(),
    }]);

  const replyMarkup = inlineKeyboard.length > 0 ? { inline_keyboard: inlineKeyboard } : undefined;

  let recipients = [];
  if (audience === 'seeker' || audience === 'employer') {
    recipients = await db.select({ tgId: users.tgId })
      .from(users)
      .where(eq(users.role, audience))
      .all();
  } else {
    recipients = await db.select({ tgId: users.tgId })
      .from(users)
      .all();
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const r of recipients) {
    if (!r.tgId) continue;
    try {
      if (mediaType === 'photo') {
        await api.sendPhoto({
          chat_id: r.tgId,
          photo: mediaUrl,
          caption: text || undefined,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        });
      } else if (mediaType === 'video') {
        await api.sendVideo({
          chat_id: r.tgId,
          video: mediaUrl,
          caption: text || undefined,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        });
      } else {
        await api.sendMessage({
          chat_id: r.tgId,
          text,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        });
      }
      sentCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  return {
    success: true,
    sentCount,
    failedCount,
    totalCount: recipients.length,
  };
}
