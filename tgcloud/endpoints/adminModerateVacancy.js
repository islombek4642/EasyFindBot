import { api, db } from 'sdk';
import { eq, sql } from 'sdk/db';
import { vacancies } from '../schema.js';
import { isUserAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';
import { publishToChannel } from '../lib/bot/channel.js';
import { notifyEmployer, notifySubscribers } from '../lib/bot/notifier.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !(await isUserAdmin(userId))) {
    return { success: false, error: 'Unauthorized' };
  }

  const vacancyId = Number(input?.vacancyId);
  const action = input?.action;
  const reason = (input?.reason || '').trim();

  if (!vacancyId || !['approve', 'reject'].includes(action)) {
    return { success: false, error: 'Invalid parameters' };
  }

  const vacancy = await db.select().from(vacancies).where(eq(vacancies.id, vacancyId)).get();
  if (!vacancy) {
    return { success: false, error: 'Vacancy not found' };
  }
  if (vacancy.status !== 'pending') {
    return { success: false, error: 'Vacancy already reviewed' };
  }

  if (action === 'approve') {
    await db.update(vacancies)
      .set({
        status: 'approved',
        moderatedByTgId: Number(userId),
        updatedAt: sql`(unixepoch())`,
      })
      .where(eq(vacancies.id, vacancyId))
      .run();

    const channelMsgId = await publishToChannel(api, vacancy, 'uz');
    if (channelMsgId) {
      await db.update(vacancies)
        .set({ channelMessageId: channelMsgId })
        .where(eq(vacancies.id, vacancyId))
        .run();
    }

    await notifyEmployer(api, vacancy.employerTgId, vacancy, 'approved');
    await notifySubscribers(api, vacancy);

    return { success: true, status: 'approved', channelMessageId: channelMsgId || null };
  }

  await db.update(vacancies)
    .set({
      status: 'rejected',
      rejectionReason: reason || null,
      moderatedByTgId: Number(userId),
      updatedAt: sql`(unixepoch())`,
    })
    .where(eq(vacancies.id, vacancyId))
    .run();

  await notifyEmployer(api, vacancy.employerTgId, vacancy, 'rejected', reason || null);

  return { success: true, status: 'rejected' };
}

