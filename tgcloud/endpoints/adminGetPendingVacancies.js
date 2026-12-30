import { db } from 'sdk';
import { eq, desc } from 'sdk/db';
import { vacancies } from '../schema.js';
import { isUserAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !(await isUserAdmin(userId))) {
    return { success: false, error: 'Unauthorized' };
  }

  const status = input?.status || 'pending';
  const limit = Math.min(Number(input?.limit) || 30, 60);

  let items;
  if (status === 'all') {
    items = await db.select()
      .from(vacancies)
      .orderBy(desc(vacancies.createdAt))
      .limit(limit)
      .all();
  } else {
    items = await db.select()
      .from(vacancies)
      .where(eq(vacancies.status, status))
      .orderBy(desc(vacancies.createdAt))
      .limit(limit)
      .all();
  }

  return {
    success: true,
    items: items || [],
  };
}

