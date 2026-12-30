/**
 * EasyFindBot — Unified Reusable ResumeCard Component
 */

import React from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from '../../locales/index.jsx';
import { Badge } from './Badge.jsx';
import { CATEGORIES } from '../../constants/categories.js';

const CATEGORY_ICON_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.icon]));
const CATEGORY_COLOR_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.color]));
const CATEGORY_GRADIENT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.gradient]));

export function ResumeCard({
  resume,
  onClick,
  onActionClick = null,
  actionLabel = null,
  actionIcon = null,
  compact = false,
  className = '',
}) {
  const { t } = useTranslation();

  if (!resume) return null;

  const {
    fullName,
    title,
    category,
    region,
    experienceYears = 0,
    skills,
    expectedSalary,
    salaryCurrency = 'USD',
    bio,
    contacts,
  } = resume;

  const skillsList = Array.isArray(skills)
    ? skills
    : typeof skills === 'string' && skills.trim()
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const candidateName =
    resume.fullName ||
    resume.candidateName ||
    (resume.user ? [resume.user.firstName, resume.user.lastName].filter(Boolean).join(' ') : '') ||
    '';

  if (compact) {
    const catIcon = CATEGORY_ICON_MAP[category] || 'solar:user-bold';
    const catGradient = CATEGORY_GRADIENT_MAP[category] || 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)';
    return (
      <div
        className={`hub-card hub-vacancy-card ${className}`}
        style={{ background: catGradient }}
        onClick={onClick}
      >
        <span className="hub-pill">
          <span className="hub-live-dot" />
          <span>{experienceYears} {t('common.experience_years')}</span>
        </span>

        <div className="hub-vacancy-body">
          <h4 className="hub-vacancy-title" title={title || candidateName}>
            {title || candidateName || t('profile.role_seeker')}
          </h4>
          <span className="hub-vacancy-sub">
            {candidateName || t(`categories.${category}`) || category}
          </span>
        </div>

        <div className="hub-vacancy-footer">
          <span className="card-compact-region">
            <Icon icon="solar:map-point-bold" width="12" height="12" />
            <span>{t(`regions.${region}`) || region}</span>
          </span>
          {expectedSalary && (
            <span className="card-compact-views">
              {Number(expectedSalary) ? `${Number(expectedSalary).toLocaleString()} ${salaryCurrency}` : expectedSalary}
            </span>
          )}
        </div>

        <Icon icon={catIcon} width="68" height="68" className="hub-watermark" />
      </div>
    );
  }

  const catIcon = CATEGORY_ICON_MAP[category] || 'solar:user-bold';
  const catColor = CATEGORY_COLOR_MAP[category] || '#4F46E5';

  return (
    <div className={`glass-card resume-card ${className}`} onClick={onClick}>
      <div className="card-top">
        <span className="card-cat-icon" style={{ background: catColor }}>
          <Icon icon={catIcon} width="18" height="18" />
        </span>
        <div className="card-title-group">
          <h4 className="card-job-title" title={title || candidateName || t('profile.role_seeker')}>
            {title || candidateName || t('profile.role_seeker')}
          </h4>
          <span className="card-company-name">
            <Icon icon="solar:user-bold" width="14" height="14" />
            <span className="card-company-text">
              {candidateName || t(`categories.${category}`) || category}
            </span>
          </span>
        </div>

        {expectedSalary && (
          <div className="card-salary-box">
            {Number(expectedSalary) ? `${Number(expectedSalary).toLocaleString()} ${salaryCurrency}` : expectedSalary}
          </div>
        )}
      </div>

      <div className="card-meta-row">
        <Badge variant="primary" icon="solar:user-bold">
          {experienceYears} {t('common.experience_years')}
        </Badge>
        <Badge variant="neutral" icon="solar:map-point-bold">
          {t(`regions.${region}`) || region}
        </Badge>
      </div>

      {bio && (
        <p className="resume-bio-clamp">
          {bio}
        </p>
      )}

      {skillsList.length > 0 && (
        <div className="skills-wrap">
          {skillsList.slice(0, 5).map((skill, idx) => (
            <span key={idx} className="skill-tag">
              {skill}
            </span>
          ))}
          {skillsList.length > 5 && (
            <span className="skill-tag">+{skillsList.length - 5}</span>
          )}
        </div>
      )}

      <div className="card-footer-row">
        <div className="card-footer-item">
          <Icon icon="solar:phone-calling-bold" width="14" height="14" />
          <span>{contacts}</span>
        </div>

        {onActionClick && actionLabel && (
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={(e) => {
              e.stopPropagation();
              onActionClick(resume);
            }}
          >
            {actionIcon && <Icon icon={actionIcon} width="14" height="14" />}
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
