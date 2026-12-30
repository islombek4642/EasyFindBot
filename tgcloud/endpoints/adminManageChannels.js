import { api } from 'sdk';
import { isUserSuperAdmin, getAuthenticatedUserId } from '../lib/bot/auth.js';
import {
  normalizeChannelId,
  setSetting,
  getModerationChannelId,
  getPublicChannelId,
} from '../lib/bot/settings.js';
import { t } from '../lib/locales/index.js';

export default async function (input, ctx) {
  const userId = getAuthenticatedUserId(ctx, input);
  if (!userId || !isUserSuperAdmin(userId)) {
    return { success: false, error: 'Unauthorized: SuperAdmin only' };
  }

  const action = input?.action;
  const type = input?.type;

  if (!['set', 'test'].includes(action) || !['public', 'moderation'].includes(type)) {
    return { success: false, error: 'Invalid parameters' };
  }

  const settingKey = type === 'public' ? 'public_channel_id' : 'moderation_channel_id';

  if (action === 'set') {
    const normalized = normalizeChannelId(input?.channelId);
    if (!normalized) {
      return { success: false, error: 'Invalid channel ID' };
    }
    await setSetting(settingKey, normalized);
    return { success: true, channelId: normalized, type };
  }

  const targetChannel = type === 'public'
    ? await getPublicChannelId()
    : await getModerationChannelId();

  if (!targetChannel) {
    return { success: false, error: 'Channel not configured' };
  }

  try {
    await api.sendMessage({
      chat_id: targetChannel,
      text: t('uz', 'admin.channel_test_msg'),
      parse_mode: 'HTML',
    });
    return { success: true, channelId: targetChannel };
  } catch (err) {
    return { success: false, error: err?.message || 'Failed to post test message' };
  }
}

