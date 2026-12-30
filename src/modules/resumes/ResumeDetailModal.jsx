/**
 * EasyFindBot — Resume Detail Modal
 */

import React from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from '../../locales/index.jsx';
import { Modal, Button } from '../../components/common/index.js';
import { CATEGORIES } from '../../constants/categories.js';

const CATEGORY_ICON_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.icon]));
const CATEGORY_COLOR_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.color]));

export function ResumeDetailModal({ resume, isOpen, onClose }) {
  const { t } = useTranslation();

  if (!resume) return null;

  const {
    title,
    fullName,
    candidateName,
    category,
    region,
    experienceYears = 0,
    expectedSalary,
    salaryCurrency = 'USD',
    skills,
    bio,
    contacts,
    phone,
    username,
    seekerTgId,
  } = resume;

  const userFullName = resume.user ? [resume.user.firstName, resume.user.lastName].filter(Boolean).join(' ') : '';
  const displayName = candidateName || fullName || userFullName || '';
  const displayContacts = contacts || phone || (username ? `@${username}` : '');

  const skillsList = Array.isArray(skills)
    ? skills
    : typeof skills === 'string' && skills.trim()
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const handleOpenTelegram = () => {
    const url = username ? `https://t.me/${username}` : `tg://user?id=${seekerTgId}`;
    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.openTelegramLink) {
      window.Telegram.WebApp.openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  const catIcon = CATEGORY_ICON_MAP[category] || 'solar:user-bold';
  const catColor = CATEGORY_COLOR_MAP[category] || '#0A84FF';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('resumes.details_title')}
    >
      <div className="drawer-stack">
        {/* Portals-Inspired Hero Card */}
        <div
          className="drawer-hero-card"
          style={{
            background: `linear-gradient(160deg, ${catColor}26 0%, var(--bg-input) 100%)`,
          }}
        >
          <span className="drawer-hero-icon" style={{ background: catColor }}>
            <Icon icon={catIcon} width="24" height="24" />
          </span>
          <h2 className="drawer-hero-title">{title}</h2>
          {displayName && (
            <div className="drawer-hero-sub">
              <Icon icon="solar:user-bold" width="15" height="15" />
              <span>{displayName}</span>
            </div>
          )}
        </div>

        {/* Grouped Spec Table */}
        <div className="drawer-spec-table">
          {expectedSalary && (
            <div className="drawer-spec-row">
              <span className="drawer-spec-label">{t('common.expected_salary')}</span>
              <span className="drawer-spec-val salary">
                {Number(expectedSalary) ? `${Number(expectedSalary).toLocaleString()} ${salaryCurrency}` : expectedSalary}
              </span>
            </div>
          )}
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('vacancies.filter_category')}</span>
            <span className="drawer-spec-val">{t(`categories.${category}`) || category}</span>
          </div>
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('vacancies.filter_region')}</span>
            <span className="drawer-spec-val">{t(`regions.${region}`) || region}</span>
          </div>
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('common.experience_years')}</span>
            <span className="drawer-spec-val">{experienceYears} {t('common.experience_years')}</span>
          </div>
        </div>

        {/* Skills Section */}
        {skillsList.length > 0 && (
          <div className="drawer-section-card">
            <span className="drawer-section-title">{t('resumes.skills_header')}</span>
            <div className="skills-wrap">
              {skillsList.map((skill, idx) => (
                <span key={idx} className="skill-tag">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Bio / About Section */}
        {bio && (
          <div className="drawer-section-card">
            <span className="drawer-section-title">{t('resumes.bio_header')}</span>
            <p className="drawer-section-body">{bio}</p>
          </div>
        )}

        {/* Contacts Section */}
        {displayContacts && (
          <div className="drawer-section-card">
            <span className="drawer-section-title">{t('common.contacts')}</span>
            <div className="drawer-actions-row">
              <div className="drawer-hero-sub">
                <Icon icon="solar:phone-calling-bold" width="16" height="16" />
                <span>{displayContacts}</span>
              </div>
              {(username || seekerTgId) && (
                <button
                  type="button"
                  onClick={handleOpenTelegram}
                  className="drawer-tg-link-btn"
                >
                  <Icon icon="solar:plain-bold" width="13" height="13" />
                  <span>{username ? `@${username}` : t('profile.contact_via_tg')}</span>
                  <Icon icon="solar:arrow-right-up-linear" width="12" height="12" />
                </button>
              )}
            </div>
          </div>
        )}

        <Button variant="secondary" size="md" onClick={onClose}>
          {t('common.close')}
        </Button>
      </div>
    </Modal>
  );
}
