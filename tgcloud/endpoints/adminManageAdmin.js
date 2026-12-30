import { db } from 'sdk';
import { eq, sql } from 'sdk/db';
import { users } from '../schema.js';
import { isUserSuperAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';
import { config } from '../lib/config.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !isUserSuperAdmin(userId)) {
    return { success: false, error: 'Unauthorized: SuperAdmin only' };
  }

  const action = input?.action;
  const targetTgId = Number(input?.targetTgId);

  if (!targetTgId || !['add', 'remove'].includes(action)) {
    return { success: false, error: 'Invalid parameters' };
  }

  if (Number(targetTgId) === Number(config.superAdminTgId)) {
    return { success: false, error: 'Cannot modify SuperAdmin' };
  }

  const existing = await db.select().from(users).where(eq(users.tgId, targetTgId)).get();

  if (action === 'add') {
    if (!existing) {
      await db.insert(users)
        .values({
          tgId: targetTgId,
          role: 'admin',
          language: 'uz',
        })
        .run();
    } else {
      await db.update(users)
        .set({ role: 'admin', updatedAt: sql`(unixepoch())` })
        .where(eq(users.tgId, targetTgId))
        .run();
    }
    return { success: true, role: 'admin', tgId: targetTgId };
  }

  if (existing) {
    await db.update(users)
      .set({ role: 'seeker', updatedAt: sql`(unixepoch())` })
      .where(eq(users.tgId, targetTgId))
      .run();
  }

  return { success: true, role: 'seeker', tgId: targetTgId };
}

