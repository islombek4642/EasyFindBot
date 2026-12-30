/**
 * EasyFindBot — Vacancy Detail & Application Modal
 */

import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from '../../locales/index.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { Modal, Badge, Button, Input } from '../../components/common/index.js';
import { CATEGORIES } from '../../constants/categories.js';

const CATEGORY_ICON_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.icon]));
const CATEGORY_COLOR_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.color]));

export function VacancyDetailModal({
  vacancy: rawVacancy,
  isOpen,
  onClose,
  hasApplied,
  onApply,
  applying = false,
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');

  const vacancy = rawVacancy?.vacancy || rawVacancy;
  if (!vacancy) return null;

  const currentUserId = user?.id || user?.tgId;
  const isOwner = Boolean(
    vacancy?.isOwner ||
    (currentUserId && Number(vacancy.employerTgId) === Number(currentUserId))
  );

  const {
    title,
    company,
    companyName,
    category,
    region,
    employmentType,
    salaryType,
    salaryMin,
    salaryMax,
    currency,
    salaryCurrency,
    description,
    requirements,
    contacts,
    viewsCount = 0,
    createdAt,
  } = vacancy;

  const displayCompany = companyName || company || '';
  const displayCurrency = salaryCurrency || currency || 'UZS';

  const formatDateTime = (val) => {
    if (!val) return '';
    try {
      let d;
      const num = Number(val);
      if (!isNaN(num) && num > 0) {
        const ms = num < 1e11 ? num * 1000 : num;
        d = new Date(ms);
      } else if (typeof val === 'string') {
        d = new Date(val.replace(' ', 'T'));
      } else if (val instanceof Date) {
        d = val;
      }
      if (!d || isNaN(d.getTime())) return '';

      const pad = (n) => String(n).padStart(2, '0');
      const day = pad(d.getDate());
      const month = pad(d.getMonth() + 1);
      const year = d.getFullYear();
      const hours = pad(d.getHours());
      const minutes = pad(d.getMinutes());

      return `${day}.${month}.${year}, ${hours}:${minutes}`;
    } catch {
      return '';
    }
  };

  const renderSalary = () => {
    if (salaryType === 'negotiable') {
      return (
        <span className="card-salary-box" style={{ fontSize: '1.1rem' }}>
          {t('salary_types.negotiable')}
        </span>
      );
    }
    if (salaryType === 'fixed') {
      return (
        <div className="card-salary-box">
          <span>{Number(salaryMin || 0).toLocaleString()}</span>
          <span className="card-salary-unit">
            {displayCurrency} {t('vacancies.per_month')}
          </span>
        </div>
      );
    }
    if (!Number(salaryMin) && !Number(salaryMax)) {
      return (
        <span className="card-salary-box" style={{ fontSize: '1.1rem' }}>
          {t('salary_types.negotiable')}
        </span>
      );
    }
    return (
      <div className="card-salary-box">
        <span>
          {Number(salaryMin || 0).toLocaleString()} - {Number(salaryMax || 0).toLocaleString()}
        </span>
        <span className="card-salary-unit">
          {displayCurrency} {t('vacancies.per_month')}
        </span>
      </div>
    );
  };

  const handleSubmitApply = async () => {
    const success = await onApply(vacancy.id, coverLetter);
    if (success) {
      setShowApplyForm(false);
      setCoverLetter('');
    }
  };

  const catIcon = CATEGORY_ICON_MAP[category] || 'solar:suitcase-tag-bold';
  const catColor = CATEGORY_COLOR_MAP[category] || '#0A84FF';

  const formatSalaryText = () => {
    if (salaryType === 'negotiable' || (!Number(salaryMin) && !Number(salaryMax))) {
      return t('salary_types.negotiable');
    }
    if (salaryType === 'fixed') {
      return `${Number(salaryMin || 0).toLocaleString()} ${displayCurrency} ${t('vacancies.per_month')}`;
    }
    return `${Number(salaryMin || 0).toLocaleString()} - ${Number(salaryMax || 0).toLocaleString()} ${displayCurrency} ${t('vacancies.per_month')}`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setShowApplyForm(false);
        onClose();
      }}
      title={t('vacancies.details_title')}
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
          <div className="drawer-hero-sub">
            <Icon icon="solar:buildings-2-bold" width="15" height="15" />
            <span>{displayCompany}</span>
          </div>
          {vacancy.status === 'closed' && (
            <Badge variant="danger" icon="solar:lock-bold">
              {t('statuses.closed')}
            </Badge>
          )}
        </div>

        {/* Grouped Spec Table */}
        <div className="drawer-spec-table">
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('common.salary')}</span>
            <span className="drawer-spec-val salary">{formatSalaryText()}</span>
          </div>
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('vacancies.filter_category')}</span>
            <span className="drawer-spec-val">{t(`categories.${category}`) || category}</span>
          </div>
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('vacancies.filter_region')}</span>
            <span className="drawer-spec-val">{t(`regions.${region}`) || region}</span>
          </div>
          {employmentType && (
            <div className="drawer-spec-row">
              <span className="drawer-spec-label">{t('post_job.type_label')}</span>
              <span className="drawer-spec-val">{t(`employment_types.${employmentType}`) || employmentType}</span>
            </div>
          )}
          <div className="drawer-spec-row">
            <span className="drawer-spec-label">{t('vacancies.published_at')}</span>
            <span className="drawer-spec-val">
              {createdAt ? `${formatDateTime(createdAt)} · ` : ''}
              {viewsCount || 0} {t('common.views')}
            </span>
          </div>
        </div>

        {description && (
          <div className="drawer-section-card">
            <span className="drawer-section-title">{t('common.description')}</span>
            <p className="drawer-section-body">{description}</p>
          </div>
        )}

        {requirements && (
          <div className="drawer-section-card">
            <span className="drawer-section-title">{t('common.requirements')}</span>
            <p className="drawer-section-body">{requirements}</p>
          </div>
        )}

        {contacts && (
          <div className="drawer-section-card">
            <span className="drawer-section-title">{t('common.contacts')}</span>
            <div className="drawer-hero-sub">
              <Icon icon="solar:phone-calling-bold" width="16" height="16" />
              <span>{contacts}</span>
            </div>
          </div>
        )}

        {/* Action / Apply Section */}
        <div>
          {isOwner ? (
            <div className="drawer-notice-box">
              <Icon icon="solar:user-check-bold" width="20" height="20" />
              <span>{t('vacancies.own_vacancy_notice')}</span>
            </div>
          ) : vacancy.status === 'closed' ? (
            <div className="drawer-notice-box">
              <Icon icon="solar:lock-bold" width="18" height="18" />
              <span>{t('vacancies.closed_notice')}</span>
            </div>
          ) : hasApplied ? (
            <div className="drawer-notice-box success">
              <Icon icon="solar:check-circle-bold" width="20" height="20" />
              <span>{t('vacancies.applied_btn')}</span>
            </div>
          ) : showApplyForm ? (
            <div className="drawer-stack">
              <Input
                multiline
                rows={3}
                placeholder={t('vacancies.cover_letter_placeholder')}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
              />
              <div className="drawer-actions-row">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setShowApplyForm(false)}
                  className="drawer-action-flex-1"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  icon="solar:plain-bold"
                  loading={applying}
                  onClick={handleSubmitApply}
                  className="drawer-action-flex-2"
                >
                  {t('common.apply')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="primary"
              size="lg"
              icon="solar:letter-bold"
              onClick={() => setShowApplyForm(true)}
            >
              {t('vacancies.apply_btn')}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
