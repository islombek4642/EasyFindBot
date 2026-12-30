import { db } from 'sdk';
import { eq, sql, count } from 'sdk/db';
import { users, vacancies, applications, resumes } from '../schema.js';
import { isUserAdmin, isUserSuperAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';
import { getModerationChannelId, getPublicChannelId } from '../lib/bot/settings.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !(await isUserAdmin(userId))) {
    return { success: false, error: 'Unauthorized' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const dayAgoSec = nowSec - 86400;
  const weekAgoSec = nowSec - 7 * 86400;

  const [totalU] = await db.select({ value: count() }).from(users);
  const [dayU] = await db.select({ value: count() }).from(users).where(sql`(CASE WHEN ${users.createdAt} > 10000000000 THEN ${users.createdAt} / 1000 ELSE ${users.createdAt} END) >= ${dayAgoSec}`);
  const [weekU] = await db.select({ value: count() }).from(users).where(sql`(CASE WHEN ${users.createdAt} > 10000000000 THEN ${users.createdAt} / 1000 ELSE ${users.createdAt} END) >= ${weekAgoSec}`);
  const [seekersU] = await db.select({ value: count() }).from(users).where(eq(users.role, 'seeker'));
  const [employersU] = await db.select({ value: count() }).from(users).where(eq(users.role, 'employer'));

  const [totalV] = await db.select({ value: count() }).from(vacancies);
  const [dayV] = await db.select({ value: count() }).from(vacancies).where(sql`(CASE WHEN ${vacancies.createdAt} > 10000000000 THEN ${vacancies.createdAt} / 1000 ELSE ${vacancies.createdAt} END) >= ${dayAgoSec}`);
  const [weekV] = await db.select({ value: count() }).from(vacancies).where(sql`(CASE WHEN ${vacancies.createdAt} > 10000000000 THEN ${vacancies.createdAt} / 1000 ELSE ${vacancies.createdAt} END) >= ${weekAgoSec}`);
  const [activeV] = await db.select({ value: count() }).from(vacancies).where(eq(vacancies.status, 'approved'));
  const [pendingV] = await db.select({ value: count() }).from(vacancies).where(eq(vacancies.status, 'pending'));
  const [rejectedV] = await db.select({ value: count() }).from(vacancies).where(eq(vacancies.status, 'rejected'));
  const [closedV] = await db.select({ value: count() }).from(vacancies).where(eq(vacancies.status, 'closed'));

  const [totalA] = await db.select({ value: count() }).from(applications);
  const [dayA] = await db.select({ value: count() }).from(applications).where(sql`(CASE WHEN ${applications.createdAt} > 10000000000 THEN ${applications.createdAt} / 1000 ELSE ${applications.createdAt} END) >= ${dayAgoSec}`);
  const [totalR] = await db.select({ value: count() }).from(resumes);
  const [activeR] = await db.select({ value: count() }).from(resumes).where(eq(resumes.isActive, true));

  const categoryRows = await db.select({
    category: vacancies.category,
    total: count(),
  })
    .from(vacancies)
    .groupBy(vacancies.category)
    .all();

  const categoryBreakdown = (categoryRows || [])
    .map((r) => ({ category: r.category, count: Number(r.total || 0) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const publicChannel = await getPublicChannelId();
  const moderationChannel = await getModerationChannelId();

  return {
    success: true,
    isSuperAdmin: isUserSuperAdmin(userId),
    stats: {
      totalUsers: totalU?.value || 0,
      newUsers24h: dayU?.value || 0,
      newUsers7d: weekU?.value || 0,
      seekers: seekersU?.value || 0,
      employers: employersU?.value || 0,
      totalVacancies: totalV?.value || 0,
      activeVacancies: activeV?.value || 0,
      pendingVacancies: pendingV?.value || 0,
      rejectedVacancies: rejectedV?.value || 0,
      closedVacancies: closedV?.value || 0,
      newVacancies24h: dayV?.value || 0,
      newVacancies7d: weekV?.value || 0,
      totalApplications: totalA?.value || 0,
      newApplications24h: dayA?.value || 0,
      totalResumes: totalR?.value || 0,
      activeResumes: activeR?.value || 0,
    },
    categoryBreakdown,
    channels: {
      publicChannel: publicChannel || '',
      moderationChannel: moderationChannel || '',
    },
  };
}

