/**
 * EasyFindBot — Modern Mini App Admin Control Center
 * Restricted to authorized administrators (SuperAdmin: 8756078762).
 */

import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { Icon } from '@iconify/react';
import { api } from '../../services/api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useTranslation } from '../../locales/index.jsx';
import {
  Badge,
  Button,
  Input,
  Modal,
  Skeleton,
  EmptyState,
} from '../../components/common/index.js';

const ADMIN_TABS = {
  STATS: 'stats',
  MODERATION: 'moderation',
  USERS: 'users',
  SETTINGS: 'settings',
};

function VacancyDonutChart({ stats, t }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(raf);
  }, [stats]);

  const active = Number(stats?.activeVacancies || 0);
  const pending = Number(stats?.pendingVacancies || 0);
  const rejected = Number(stats?.rejectedVacancies || 0);
  const closed = Number(stats?.closedVacancies || 0);
  const total = Math.max(1, active + pending + rejected + closed);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: 'active', label: t('admin.status_active'), value: active, color: 'var(--success)' },
    { key: 'pending', label: t('admin.status_pending'), value: pending, color: 'var(--warning)' },
    { key: 'rejected', label: t('admin.status_rejected'), value: rejected, color: 'var(--danger)' },
    { key: 'closed', label: t('admin.status_closed'), value: closed, color: 'var(--text-muted)' },
  ];

  let offsetAcc = 0;

  return (
    <div className="donut-wrap">
      <div className="donut-box">
        <svg viewBox="0 0 110 110" className="donut-svg">
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="var(--bg-input)"
            strokeWidth="12"
          />
          {segments.map((seg) => {
            const len = (seg.value / total) * circumference;
            const dashArray = `${len} ${circumference - len}`;
            const dashOffset = animated ? -offsetAcc : circumference;
            offsetAcc += len;
            if (seg.value === 0) return null;
            return (
              <circle
                key={seg.key}
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="donut-segment"
              />
            );
          })}
        </svg>
        <div className="donut-center">
          <span className="donut-center-num">{stats?.totalVacancies || 0}</span>
          <span className="donut-center-sub">{t('nav.vacancies')}</span>
        </div>
      </div>

      <div className="chart-legend">
        {segments.map((seg) => (
          <div key={seg.key} className="chart-legend-row">
            <span className="chart-legend-left">
              <span className="chart-dot" style={{ background: seg.color }} />
              <span>{seg.label}</span>
            </span>
            <span className="chart-legend-val">{seg.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPanelView({ onExit }) {
  const { isAdmin, isSuperAdmin } = useAuth();
  const { t } = useTranslation();

  const [activeSubTab, setActiveSubTab] = useState(ADMIN_TABS.STATS);
  const [loading, setLoading] = useState(true);
  const adminBtnRefs = useRef({});
  const [adminGlider, setAdminGlider] = useState({ x: 0, w: 0 });

  // Dashboard state
  const [dashboard, setDashboard] = useState(null);

  // Moderation state
  const [modStatus, setModStatus] = useState('pending');
  const [modItems, setModItems] = useState([]);
  const [modLoading, setModLoading] = useState(false);
  const [moderatingId, setModeratingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Users & Admins state
  const [usersList, setUsersList] = useState([]);
  const [adminsList, setAdminsList] = useState([]);
  const [superAdminId, setSuperAdminId] = useState(8756078762);
  const [userSearch, setUserSearch] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersHasMore, setUsersHasMore] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [newAdminId, setNewAdminId] = useState('');
  const [adminActionBusy, setAdminActionBusy] = useState(false);

  // Settings & Broadcast state
  const [publicChannel, setPublicChannel] = useState('');
  const [modChannel, setModChannel] = useState('');
  const [channelBusy, setChannelBusy] = useState(false);
  const [audience, setAudience] = useState('all');
  const [broadcastText, setBroadcastText] = useState('');
  const [mediaType, setMediaType] = useState('text');
  const [mediaUrl, setMediaUrl] = useState('');
  const [broadcastButtons, setBroadcastButtons] = useState([]);
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);

  const notify = (msg) => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.showAlert) {
      window.Telegram.WebApp.showAlert(msg);
    } else {
      alert(msg);
    }
  };

  // Telegram native BackButton returns to main app
  useEffect(() => {
    const backBtn = typeof window !== 'undefined' ? window.Telegram?.WebApp?.BackButton : null;
    if (!backBtn) return;

    const handleBack = () => {
      if (onExit) onExit();
    };
    try {
      backBtn.show();
      backBtn.onClick(handleBack);
    } catch (e) {}

    return () => {
      try {
        backBtn.offClick(handleBack);
        backBtn.hide();
      } catch (e) {}
    };
  }, [onExit]);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.adminGetDashboard();
      if (res?.success) {
        setDashboard(res);
        setPublicChannel(res.channels?.publicChannel || '');
        setModChannel(res.channels?.moderationChannel || '');
      }
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadModeration = useCallback(async (st = modStatus) => {
    try {
      setModLoading(true);
      const res = await api.adminGetPendingVacancies({ status: st, limit: 40 });
      setModItems(res?.items || []);
    } catch (err) {
      console.error('Failed to load moderation queue:', err);
    } finally {
      setModLoading(false);
    }
  }, [modStatus]);

  const loadUsers = useCallback(async (q = userSearch, pageNum = usersPage) => {
    try {
      setUsersLoading(true);
      const res = await api.adminGetUsers({ search: q, page: pageNum, limit: 15 });
      if (res?.success) {
        setUsersList(res.items || []);
        setAdminsList(res.admins || []);
        setUsersTotal(res.total || 0);
        setUsersHasMore(Boolean(res.hasMore));
        if (res.superAdminTgId) setSuperAdminId(res.superAdminTgId);
      }
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, usersPage]);

  useEffect(() => {
    if (!isAdmin) return;
    loadDashboard();
  }, [isAdmin, loadDashboard]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeSubTab === ADMIN_TABS.MODERATION) {
      loadModeration(modStatus);
    } else if (activeSubTab === ADMIN_TABS.USERS) {
      loadUsers(userSearch, usersPage);
    }
  }, [isAdmin, activeSubTab, modStatus, loadModeration, loadUsers, userSearch, usersPage]);

  useLayoutEffect(() => {
    if (!isAdmin) return;
    const updateGlider = () => {
      const btn = adminBtnRefs.current[activeSubTab];
      if (btn) {
        setAdminGlider({ x: btn.offsetLeft, w: btn.offsetWidth });
      }
    };
    updateGlider();
    const timer = setTimeout(updateGlider, 340);
    window.addEventListener('resize', updateGlider);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateGlider);
    };
  }, [isAdmin, activeSubTab, isSuperAdmin]);

  if (!isAdmin) {
    return (
      <div className="page-content">
        <EmptyState
          icon="solar:shield-warning-bold"
          title={t('common.error')}
          description={t('admin.title')}
          actionLabel={t('common.back')}
          onAction={onExit}
        />
      </div>
    );
  }

  const handleModerate = async (vacancyId, action, reason = '') => {
    try {
      setModeratingId(vacancyId);
      const res = await api.adminModerateVacancy({ vacancyId, action, reason });
      if (res?.success) {
        setModItems((prev) => prev.filter((item) => item.id !== vacancyId));
        setRejectTarget(null);
        setRejectReason('');
        loadDashboard();
      } else {
        notify(res?.error || t('common.error'));
      }
    } catch (err) {
      notify(err?.message || t('common.error'));
    } finally {
      setModeratingId(null);
    }
  };

  const handleAddAdmin = async () => {
    const tid = Number(newAdminId.trim());
    if (!tid) return;
    try {
      setAdminActionBusy(true);
      const res = await api.adminManageAdmin({ action: 'add', targetTgId: tid });
      if (res?.success) {
        setNewAdminId('');
        await loadUsers(userSearch);
      } else {
        notify(res?.error || t('common.error'));
      }
    } catch (err) {
      notify(err?.message || t('common.error'));
    } finally {
      setAdminActionBusy(false);
    }
  };

  const handleRemoveAdmin = async (tid) => {
    try {
      setAdminActionBusy(true);
      const res = await api.adminManageAdmin({ action: 'remove', targetTgId: tid });
      if (res?.success) {
        await loadUsers(userSearch);
      } else {
        notify(res?.error || t('common.error'));
      }
    } catch (err) {
      notify(err?.message || t('common.error'));
    } finally {
      setAdminActionBusy(false);
    }
  };

  const handleChannelAction = async (action, type) => {
    try {
      setChannelBusy(true);
      const channelId = type === 'public' ? publicChannel : modChannel;
      const res = await api.adminManageChannels({ action, type, channelId });
      if (res?.success) {
        if (action === 'set') {
          if (type === 'public') setPublicChannel(res.channelId);
          else setModChannel(res.channelId);
          notify(t('admin.channel_saved'));
        } else {
          notify(t('admin.channel_tested'));
        }
      } else {
        notify(res?.error || t('common.error'));
      }
    } catch (err) {
      notify(err?.message || t('common.error'));
    } finally {
      setChannelBusy(false);
    }
  };

  const handleSendBroadcast = async () => {
    if (mediaType === 'text' && !broadcastText.trim()) return;
    if ((mediaType === 'photo' || mediaType === 'video') && !mediaUrl.trim()) return;
    try {
      setBroadcastBusy(true);
      setBroadcastResult(null);
      const res = await api.adminBroadcast({
        audience,
        text: broadcastText.trim(),
        mediaType,
        mediaUrl: mediaUrl.trim(),
        buttons: broadcastButtons.filter((b) => b.text.trim() && b.url.trim()),
      });
      if (res?.success) {
        setBroadcastResult(res);
        setBroadcastText('');
        setMediaUrl('');
        setBroadcastButtons([]);
      } else {
        notify(res?.error || t('common.error'));
      }
    } catch (err) {
      notify(err?.message || t('common.error'));
    } finally {
      setBroadcastBusy(false);
    }
  };

  const handleAddBroadcastBtn = () => {
    setBroadcastButtons((prev) => [...prev, { text: '', url: '' }]);
  };

  const handleUpdateBroadcastBtn = (idx, field, val) => {
    setBroadcastButtons((prev) => prev.map((b, i) => (i === idx ? { ...b, [field]: val } : b)));
  };

  const handleRemoveBroadcastBtn = (idx) => {
    setBroadcastButtons((prev) => prev.filter((_, i) => i !== idx));
  };

  const stats = dashboard?.stats || {};
  const categoryBreakdown = dashboard?.categoryBreakdown || [];
  const maxCatCount = Math.max(1, ...categoryBreakdown.map((c) => c.count));
  const totalRoles = Math.max(1, Number(stats.seekers || 0) + Number(stats.employers || 0));
  const seekersPct = Math.round((Number(stats.seekers || 0) / totalRoles) * 100);
  const employersPct = 100 - seekersPct;

  const adminTabs = [
    { key: ADMIN_TABS.STATS, label: t('admin.tab_stats'), icon: 'solar:chart-2-bold', color: '#FF9500' },
    { key: ADMIN_TABS.MODERATION, label: t('admin.tab_mod'), icon: 'solar:clipboard-check-bold', color: '#34C759' },
    { key: ADMIN_TABS.USERS, label: t('admin.tab_users'), icon: 'solar:users-group-rounded-bold', color: '#AF52DE' },
    ...(isSuperAdmin
      ? [{ key: ADMIN_TABS.SETTINGS, label: t('admin.tab_settings'), icon: 'solar:settings-bold', color: '#5856D6' }]
      : []),
    { key: 'exit', label: t('admin.tab_exit'), icon: 'solar:logout-2-bold', color: '#FF3B30' },
  ];

  return (
    <div className="page-content">
      {/* Admin Hero Header */}
      <div className="glass-card admin-hero">
        <div>
          <div className="admin-hero-title">{t('admin.title')}</div>
        </div>
        <Badge variant="primary" icon="solar:shield-star-bold">
          {isSuperAdmin ? t('admin.super_badge') : t('nav.admin')}
        </Badge>
      </div>

      {/* TAB 1: ANALYTICS & CHARTS */}
      {activeSubTab === ADMIN_TABS.STATS && (
        <div className="feed-list admin-section-enter">
          {loading ? (
            <Skeleton type="card" count={3} />
          ) : (
            <>
              <div className="admin-kpi-grid">
                <div className="glass-card admin-kpi-card">
                  <div className="admin-kpi-head">
                    <span className="bento-icon-box">
                      <Icon icon="solar:users-group-rounded-bold" width="18" height="18" />
                    </span>
                    <span className="admin-kpi-delta">
                      {t('admin.today_plus', { count: stats.newUsers24h || 0 })}
                    </span>
                  </div>
                  <div className="admin-kpi-val">{stats.totalUsers || 0}</div>
                  <div className="admin-kpi-label">{t('admin.kpi_users')}</div>
                </div>

                <div className="glass-card admin-kpi-card">
                  <div className="admin-kpi-head">
                    <span className="bento-icon-box success">
                      <Icon icon="solar:suitcase-tag-bold" width="18" height="18" />
                    </span>
                    <span className="admin-kpi-delta">
                      {t('admin.today_plus', { count: stats.newVacancies24h || 0 })}
                    </span>
                  </div>
                  <div className="admin-kpi-val">{stats.totalVacancies || 0}</div>
                  <div className="admin-kpi-label">{t('admin.kpi_vacancies')}</div>
                </div>

                <div className="glass-card admin-kpi-card">
                  <div className="admin-kpi-head">
                    <span className="bento-icon-box purple">
                      <Icon icon="solar:letter-opened-bold" width="18" height="18" />
                    </span>
                    <span className="admin-kpi-delta">
                      {t('admin.today_plus', { count: stats.newApplications24h || 0 })}
                    </span>
                  </div>
                  <div className="admin-kpi-val">{stats.totalApplications || 0}</div>
                  <div className="admin-kpi-label">{t('admin.kpi_apps')}</div>
                </div>

                <div className="glass-card admin-kpi-card">
                  <div className="admin-kpi-head">
                    <span className="bento-icon-box orange">
                      <Icon icon="solar:document-text-bold" width="18" height="18" />
                    </span>
                  </div>
                  <div className="admin-kpi-val">{stats.activeResumes || 0}</div>
                  <div className="admin-kpi-label">{t('admin.kpi_resumes')}</div>
                </div>
              </div>

              {/* Animated Vacancy Status Donut Chart */}
              <div className="glass-card admin-chart-card">
                <div className="admin-chart-title">
                  <Icon icon="solar:pie-chart-2-bold" width="18" height="18" />
                  <span>{t('admin.chart_vacancy_status')}</span>
                </div>
                <VacancyDonutChart stats={stats} t={t} />
              </div>

              {/* Role Split Progress Bar */}
              <div className="glass-card admin-chart-card">
                <div className="admin-chart-title">
                  <Icon icon="solar:users-group-two-rounded-bold" width="18" height="18" />
                  <span>{t('admin.chart_roles')}</span>
                </div>
                <div className="role-split-track">
                  <div className="role-split-seekers" style={{ width: `${seekersPct}%` }} />
                  <div className="role-split-employers" style={{ width: `${employersPct}%` }} />
                </div>
                <div className="chart-legend">
                  <div className="chart-legend-row">
                    <span className="chart-legend-left">
                      <span className="chart-dot" style={{ background: 'var(--accent-primary)' }} />
                      <span>{t('profile.role_seeker_short')}</span>
                    </span>
                    <span className="chart-legend-val">
                      {stats.seekers || 0} ({seekersPct}%)
                    </span>
                  </div>
                  <div className="chart-legend-row">
                    <span className="chart-legend-left">
                      <span className="chart-dot" style={{ background: 'var(--success)' }} />
                      <span>{t('profile.role_employer_short')}</span>
                    </span>
                    <span className="chart-legend-val">
                      {stats.employers || 0} ({employersPct}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Category Bar Chart */}
              {categoryBreakdown.length > 0 && (
                <div className="glass-card admin-chart-card">
                  <div className="admin-chart-title">
                    <Icon icon="solar:chart-bold" width="18" height="18" />
                    <span>{t('admin.chart_categories')}</span>
                  </div>
                  <div className="bar-chart-list">
                    {categoryBreakdown.map((item, idx) => (
                      <div key={item.category} className="bar-row">
                        <div className="bar-row-head">
                          <span>{t(`categories.${item.category}`) || item.category}</span>
                          <span className="bar-row-count">{item.count}</span>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${Math.max(8, Math.round((item.count / maxCatCount) * 100))}%`,
                              animationDelay: `${idx * 70}ms`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: MODERATION QUEUE */}
      {activeSubTab === ADMIN_TABS.MODERATION && (
        <div className="feed-list admin-section-enter">
          <div className="chip-strip">
            {[
              { id: 'pending', label: t('admin.status_pending') },
              { id: 'approved', label: t('admin.status_active') },
              { id: 'rejected', label: t('admin.status_rejected') },
              { id: 'all', label: t('common.all') },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                className={`chip-btn ${modStatus === st.id ? 'active' : ''}`}
                onClick={() => setModStatus(st.id)}
              >
                {st.label}
              </button>
            ))}
          </div>

          {modLoading ? (
            <Skeleton type="card" count={3} />
          ) : modItems.length === 0 ? (
            <EmptyState
              icon="solar:check-circle-bold"
              title={t('admin.queue_empty')}
              actionLabel={t('common.refresh')}
              actionIcon="solar:restart-bold"
              onAction={() => loadModeration(modStatus)}
            />
          ) : (
            modItems.map((vac) => (
              <div key={vac.id} className="glass-card admin-mod-card">
                <div className="card-top">
                  <div className="card-title-group">
                    <h4 className="card-job-title">{vac.title}</h4>
                    <span className="card-company-name">
                      <Icon icon="solar:buildings-2-bold" width="14" height="14" />
                      <span className="card-company-text">{vac.companyName}</span>
                    </span>
                  </div>
                  <Badge
                    variant={
                      vac.status === 'approved'
                        ? 'success'
                        : vac.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {t(`statuses.${vac.status}`) || vac.status}
                  </Badge>
                </div>

                <div className="card-meta-row">
                  <Badge variant="neutral" icon="solar:widget-bold">
                    {t(`categories.${vac.category}`) || vac.category}
                  </Badge>
                  <Badge variant="neutral" icon="solar:map-point-bold">
                    {t(`regions.${vac.region}`) || vac.region}
                  </Badge>
                </div>

                <p className="resume-bio-clamp">{vac.description}</p>

                {vac.status === 'pending' && (
                  <div className="admin-mod-actions">
                    <Button
                      variant="primary"
                      size="sm"
                      icon="solar:check-circle-bold"
                      loading={moderatingId === vac.id}
                      onClick={() => handleModerate(vac.id, 'approve')}
                    >
                      {t('admin.btn_approve')}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon="solar:close-circle-bold"
                      disabled={moderatingId === vac.id}
                      onClick={() => {
                        setRejectTarget(vac);
                        setRejectReason('');
                      }}
                    >
                      {t('admin.btn_reject')}
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: USERS & ADMINS */}
      {activeSubTab === ADMIN_TABS.USERS && (
        <div className="feed-list admin-section-enter">
          <Input
            placeholder={t('admin.users_search')}
            icon="solar:magnifer-linear"
            value={userSearch}
            onChange={(e) => {
              setUserSearch(e.target.value);
              setUsersPage(1);
            }}
            rightIcon={userSearch ? 'solar:close-circle-bold' : null}
            onRightIconClick={() => {
              setUserSearch('');
              setUsersPage(1);
            }}
          />

          {isSuperAdmin && (
            <div className="glass-card admin-chart-card">
              <div className="admin-chart-title">
                <Icon icon="solar:shield-user-bold" width="18" height="18" />
                <span>{t('admin.admins_title')}</span>
              </div>

              <div className="admin-inline-form">
                <Input
                  placeholder={t('admin.add_admin_placeholder')}
                  type="number"
                  inputMode="numeric"
                  value={newAdminId}
                  onChange={(e) => setNewAdminId(e.target.value)}
                  className="search-toolbar-input"
                />
                <Button
                  variant="primary"
                  size="md"
                  icon="solar:user-plus-bold"
                  loading={adminActionBusy}
                  onClick={handleAddAdmin}
                >
                  {t('admin.btn_add_admin')}
                </Button>
              </div>

              <div className="feed-list">
                {adminsList.map((adm) => {
                  const isSuper = Number(adm.tgId) === Number(superAdminId);
                  return (
                    <div key={adm.tgId} className="glass-card admin-user-row">
                      <div className="admin-user-meta">
                        <span className="admin-user-name">
                          {adm.firstName || adm.username || adm.tgId}
                        </span>
                        <span className="admin-user-sub">
                          {adm.username ? `@${adm.username} · ` : ''}
                          {adm.tgId}
                        </span>
                      </div>
                      {isSuper ? (
                        <Badge variant="primary" icon="solar:crown-bold">
                          {t('admin.super_badge')}
                        </Badge>
                      ) : (
                        <Button
                          variant="danger"
                          size="sm"
                          loading={adminActionBusy}
                          onClick={() => handleRemoveAdmin(adm.tgId)}
                        >
                          {t('admin.btn_remove_admin')}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {usersLoading ? (
            <Skeleton type="card" count={4} />
          ) : (
            <div className="feed-list">
              {usersList.map((u) => (
                <div key={u.tgId} className="glass-card admin-user-row">
                  <div className="admin-user-meta">
                    <span className="admin-user-name">
                      {[u.firstName, u.lastName].filter(Boolean).join(' ') || u.username || String(u.tgId)}
                    </span>
                    <span className="admin-user-sub">
                      {u.username ? `@${u.username} · ` : ''}
                      {u.tgId}
                    </span>
                  </div>
                  <Badge variant={u.role === 'admin' ? 'primary' : u.role === 'employer' ? 'success' : 'neutral'}>
                    {u.role}
                  </Badge>
                </div>
              ))}

              {usersTotal > 15 && (
                <div className="glass-card admin-pagination">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="solar:alt-arrow-left-linear"
                    disabled={usersPage <= 1}
                    onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                  >
                    {t('common.back')}
                  </Button>
                  <span className="admin-pagination-info">
                    {usersPage} / {Math.max(1, Math.ceil(usersTotal / 15))} ({usersTotal})
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="solar:alt-arrow-right-linear"
                    disabled={!usersHasMore}
                    onClick={() => setUsersPage((p) => p + 1)}
                  >
                    {t('common.next')}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BROADCAST & CHANNELS */}
      {activeSubTab === ADMIN_TABS.SETTINGS && isSuperAdmin && (
        <div className="feed-list admin-section-enter">
          {/* Broadcast */}
          <div className="glass-card admin-chart-card">
            <div className="admin-chart-title">
              <span className="bento-icon-box purple">
                <Icon icon="solar:megaphone-bold" width="18" height="18" />
              </span>
              <span>{t('admin.broadcast_title')}</span>
            </div>

            <div className="chip-strip">
              {[
                { id: 'all', label: t('admin.audience_all') },
                { id: 'seeker', label: t('admin.audience_seekers') },
                { id: 'employer', label: t('admin.audience_employers') },
              ].map((aud) => (
                <button
                  key={aud.id}
                  type="button"
                  className={`chip-btn ${audience === aud.id ? 'active' : ''}`}
                  onClick={() => setAudience(aud.id)}
                >
                  {aud.label}
                </button>
              ))}
            </div>

            <div className="chip-strip">
              {[
                { id: 'text', label: t('admin.broadcast_media_text'), icon: 'solar:document-text-bold' },
                { id: 'photo', label: t('admin.broadcast_media_photo'), icon: 'solar:gallery-bold' },
                { id: 'video', label: t('admin.broadcast_media_video'), icon: 'solar:videocamera-bold' },
              ].map((mt) => (
                <button
                  key={mt.id}
                  type="button"
                  className={`chip-btn ${mediaType === mt.id ? 'active' : ''}`}
                  onClick={() => setMediaType(mt.id)}
                >
                  <Icon icon={mt.icon} width="15" height="15" />
                  <span>{mt.label}</span>
                </button>
              ))}
            </div>

            {mediaType !== 'text' && (
              <Input
                placeholder={t('admin.broadcast_media_url')}
                icon="solar:link-bold"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
              />
            )}

            <textarea
              className="textarea-field"
              placeholder={t('admin.broadcast_placeholder')}
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
            />

            {/* Dynamic Inline Link Buttons */}
            <div className="broadcast-buttons-box">
              <div className="broadcast-buttons-head">
                <span className="input-label">{t('admin.broadcast_buttons_title')}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="solar:add-circle-bold"
                  onClick={handleAddBroadcastBtn}
                >
                  {t('admin.broadcast_add_btn')}
                </Button>
              </div>

              {broadcastButtons.map((btn, idx) => (
                <div key={idx} className="broadcast-btn-row">
                  <Input
                    placeholder={t('admin.broadcast_btn_label')}
                    value={btn.text}
                    onChange={(e) => handleUpdateBroadcastBtn(idx, 'text', e.target.value)}
                    className="search-toolbar-input"
                  />
                  <Input
                    placeholder={t('admin.broadcast_btn_url')}
                    value={btn.url}
                    onChange={(e) => handleUpdateBroadcastBtn(idx, 'url', e.target.value)}
                    className="search-toolbar-input"
                  />
                  <Button
                    variant="danger"
                    size="sm"
                    icon="solar:trash-bin-trash-bold"
                    onClick={() => handleRemoveBroadcastBtn(idx)}
                    aria-label="Remove"
                  />
                </div>
              ))}
            </div>

            {/* Live Telegram Message Preview */}
            {(broadcastText.trim() || mediaUrl.trim() || broadcastButtons.length > 0) && (
              <div className="broadcast-preview-card">
                <div className="broadcast-preview-badge">{t('admin.broadcast_preview')}</div>
                {mediaType === 'photo' && mediaUrl.startsWith('http') && (
                  <img src={mediaUrl} alt="Preview" className="broadcast-preview-img" />
                )}
                {mediaType === 'video' && mediaUrl.trim() && (
                  <div className="broadcast-preview-video">
                    <Icon icon="flat-color-icons:clapperboard" width="22" height="22" />
                    <span className="card-company-text">{mediaUrl}</span>
                  </div>
                )}
                {broadcastText.trim() && (
                  <div className="broadcast-preview-text">{broadcastText}</div>
                )}
                {broadcastButtons.some((b) => b.text.trim() && b.url.trim()) && (
                  <div className="broadcast-preview-btns">
                    {broadcastButtons
                      .filter((b) => b.text.trim() && b.url.trim())
                      .map((b, idx) => (
                        <div key={idx} className="broadcast-preview-btn">
                          <span>{b.text}</span>
                          <Icon icon="solar:arrow-right-up-linear" width="14" height="14" />
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {broadcastResult && (
              <Badge variant="success" icon="solar:check-circle-bold">
                {t('admin.broadcast_result', {
                  sent: broadcastResult.sentCount,
                  total: broadcastResult.totalCount,
                  failed: broadcastResult.failedCount,
                })}
              </Badge>
            )}

            <Button
              variant="primary"
              size="md"
              icon="solar:plain-bold"
              loading={broadcastBusy}
              disabled={mediaType === 'text' ? !broadcastText.trim() : !mediaUrl.trim()}
              onClick={handleSendBroadcast}
            >
              {t('admin.btn_send_broadcast')}
            </Button>
          </div>

          {/* Channel Settings */}
          <div className="glass-card admin-chart-card">
            <div className="admin-chart-title">
              <Icon icon="solar:tv-bold" width="18" height="18" />
              <span>{t('admin.channels_title')}</span>
            </div>

            <Input
              label={t('admin.public_channel')}
              icon="solar:globus-bold"
              value={publicChannel}
              onChange={(e) => setPublicChannel(e.target.value)}
            />
            <div className="admin-channel-row">
              <Button
                variant="primary"
                size="sm"
                loading={channelBusy}
                onClick={() => handleChannelAction('set', 'public')}
              >
                {t('admin.btn_save_channel')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={channelBusy}
                onClick={() => handleChannelAction('test', 'public')}
              >
                {t('admin.btn_test_channel')}
              </Button>
            </div>

            <Input
              label={t('admin.mod_channel')}
              icon="solar:shield-check-bold"
              value={modChannel}
              onChange={(e) => setModChannel(e.target.value)}
            />
            <div className="admin-channel-row">
              <Button
                variant="primary"
                size="sm"
                loading={channelBusy}
                onClick={() => handleChannelAction('set', 'moderation')}
              >
                {t('admin.btn_save_channel')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={channelBusy}
                onClick={() => handleChannelAction('test', 'moderation')}
              >
                {t('admin.btn_test_channel')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={t('admin.reject_modal_title')}
        footer={
          <Button
            variant="danger"
            size="md"
            loading={Boolean(rejectTarget && moderatingId === rejectTarget.id)}
            onClick={() => rejectTarget && handleModerate(rejectTarget.id, 'reject', rejectReason)}
          >
            {t('admin.btn_reject')}
          </Button>
        }
      >
        <div className="admin-reason-chips">
          {[
            t('admin.reason_incomplete'),
            t('admin.reason_contacts'),
            t('admin.reason_rules'),
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip-btn ${rejectReason === preset ? 'active' : ''}`}
              onClick={() => setRejectReason(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
        <textarea
          className="textarea-field"
          placeholder={t('admin.reject_reason_placeholder')}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>

      {/* Dedicated Admin Bottom Navigation Dock with Smooth Gliding Pill */}
      <nav className="floating-bottom-nav">
        <div className="nav-pill-dock">
          <div
            className="nav-track"
            style={{
              '--glider-x': `${adminGlider.x}px`,
              '--glider-w': `${adminGlider.w}px`,
            }}
          >
            <span className={`nav-glider ${!adminGlider.w ? 'hidden' : ''}`} />
            {adminTabs.map((tab) => {
              const isActive = activeSubTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => { adminBtnRefs.current[tab.key] = el; }}
                  type="button"
                  className={`nav-tab-btn ${isActive ? 'active' : ''}`}
                  style={{ '--nav-badge-color': tab.color }}
                  onClick={() => {
                    if (tab.key === 'exit') {
                      if (onExit) onExit();
                      return;
                    }
                    setActiveSubTab(tab.key);
                  }}
                  aria-label={tab.label}
                >
                  <span className="nav-icon">
                    <Icon icon={tab.icon} width={isActive ? '15' : '20'} height={isActive ? '15' : '20'} />
                  </span>
                  <span className="nav-tab-label">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}

