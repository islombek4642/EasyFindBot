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

  if (!text) {
    return { success: false, error: 'Message text is required' };
  }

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
      await api.sendMessage({
        chat_id: r.tgId,
        text,
        parse_mode: 'HTML',
      });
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

