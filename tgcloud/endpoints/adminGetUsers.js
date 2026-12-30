import { db } from 'sdk';
import { eq, desc, count } from 'sdk/db';
import { users } from '../schema.js';
import { isUserAdmin, isUserSuperAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';
import { config } from '../lib/config.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !(await isUserAdmin(userId))) {
    return { success: false, error: 'Unauthorized' };
  }

  const page = Math.max(1, Number(input?.page) || 1);
  const limit = Math.min(Number(input?.limit) || 20, 50);
  const search = (input?.search || '').trim().toLowerCase();

  const allUsers = await db.select()
    .from(users)
    .orderBy(desc(users.createdAt))
    .all();

  const filtered = search
    ? allUsers.filter((u) => {
        const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
        const uname = (u.username || '').toLowerCase();
        const tid = String(u.tgId || '');
        return name.includes(search) || uname.includes(search) || tid.includes(search);
      })
    : allUsers;

  const offset = (page - 1) * limit;
  const items = filtered.slice(offset, offset + limit);

  const admins = allUsers.filter(
    (u) => u.role === 'admin' || Number(u.tgId) === Number(config.superAdminTgId)
  );

  const [totalRow] = await db.select({ value: count() }).from(users);

  return {
    success: true,
    items,
    total: filtered.length,
    totalAll: totalRow?.value || allUsers.length,
    hasMore: offset + limit < filtered.length,
    admins,
    superAdminTgId: config.superAdminTgId,
    isSuperAdmin: isUserSuperAdmin(userId),
  };
}

