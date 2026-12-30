/**
 * EasyFindBot — Unified Reusable VacancyCard Component
 */

import React from 'react';
import { Icon } from '@iconify/react';
import { useTranslation } from '../../locales/index.jsx';
import { Badge } from './Badge.jsx';
import { CATEGORIES } from '../../constants/categories.js';

const CATEGORY_ICON_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.icon]));
const CATEGORY_COLOR_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.color]));
const CATEGORY_GRADIENT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.gradient]));

export function VacancyCard({
  vacancy,
  onClick,
  hasApplied = false,
  showStatus = false,
  onActionClick = null,
  actionLabel = null,
  actionIcon = null,
  compact = false,
  className = '',
}) {
  const { t } = useTranslation();

  if (!vacancy) return null;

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
    status,
    viewsCount = 0,
    createdAt,
  } = vacancy;

  const displayCompany = companyName || company || '';
  const displayCurrency = salaryCurrency || currency || 'UZS';

  // Format Salary Display
  const renderSalary = () => {
    if (salaryType === 'negotiable') {
      return (
        <span className="card-salary-box card-salary-negotiable">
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
        <span className="card-salary-box card-salary-negotiable">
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

  const formatDate = (val) => {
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

  const getStatusBadgeVariant = (st) => {
    switch (st) {
      case 'approved':
        return 'success';
      case 'pending':
        return 'warning';
      case 'rejected':
      case 'closed':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  const isClosed = status === 'closed';
  const catIcon = CATEGORY_ICON_MAP[category] || 'solar:suitcase-tag-bold';
  const catColor = CATEGORY_COLOR_MAP[category] || '#4F46E5';
  const catGradient = CATEGORY_GRADIENT_MAP[category] || 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)';

  const formatCompactSalary = () => {
    if (salaryType === 'negotiable' || (!Number(salaryMin) && !Number(salaryMax))) {
      return { text: t('salary_types.negotiable'), isNegotiable: true };
    }
    if (salaryType === 'fixed') {
      return { text: `${Number(salaryMin || 0).toLocaleString()} ${displayCurrency}`, isNegotiable: false };
    }
    return {
      text: `${Number(salaryMin || 0).toLocaleString()} - ${Number(salaryMax || 0).toLocaleString()} ${displayCurrency}`,
      isNegotiable: false,
    };
  };

  if (compact) {
    const sal = formatCompactSalary();
    return (
      <div
        className={`hub-card hub-vacancy-card ${isClosed ? 'vacancy-card-closed' : ''} ${className}`}
        style={{ background: catGradient }}
        onClick={onClick}
      >
        <span className="hub-pill hub-salary-pill">
          <span
            className="hub-live-dot"
            style={
              isClosed
                ? { background: '#F87171', boxShadow: '0 0 8px #F87171' }
                : hasApplied
                  ? { background: '#38BDF8', boxShadow: '0 0 8px #38BDF8' }
                  : undefined
            }
          />
          <span className="hub-salary-text">{sal.text}</span>
        </span>

        <div className="hub-vacancy-body">
          <h4 className="hub-vacancy-title" title={title}>{title}</h4>
          <span className="hub-vacancy-sub" title={displayCompany}>
            {displayCompany}
          </span>
        </div>

        <div className="hub-vacancy-footer">
          <span className="card-compact-region">
            <Icon icon="solar:map-point-bold" width="12" height="12" />
            <span>{t(`regions.${region}`) || region}</span>
          </span>
          <span className="card-compact-views">
            <Icon icon="solar:eye-bold" width="12" height="12" />
            {viewsCount}
          </span>
        </div>

        <Icon icon={catIcon} width="68" height="68" className="hub-watermark" />
      </div>
    );
  }

  return (
    <div
      className={`glass-card vacancy-card ${isClosed ? 'vacancy-card-closed' : ''} ${className}`}
      onClick={onClick}
    >
      <div className="card-top">
        <span className="card-cat-icon" style={{ background: catColor }}>
          <Icon icon={catIcon} width="18" height="18" />
        </span>
        <div className="card-title-group">
          <h4 className="card-job-title" title={title}>{title}</h4>
          <span className="card-company-name" title={displayCompany}>
            <Icon icon="solar:buildings-2-bold" width="14" height="14" />
            <span className="card-company-text">{displayCompany}</span>
          </span>
        </div>

        {(hasApplied || ((showStatus || isClosed) && status)) && (
          <div className="card-badges-group">
            {hasApplied && (
              <Badge variant="primary" icon="solar:check-circle-bold">
                {t('vacancies.applied_btn')}
              </Badge>
            )}

            {(showStatus || isClosed) && status && (
              <Badge
                variant={getStatusBadgeVariant(status)}
                icon={isClosed ? 'solar:lock-bold' : null}
              >
                {t(`statuses.${status}`) || status}
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="card-meta-row">
        <Badge variant="neutral" icon="solar:widget-bold">
          {t(`categories.${category}`) || category}
        </Badge>
        <Badge variant="neutral" icon="solar:map-point-bold">
          {t(`regions.${region}`) || region}
        </Badge>
        {employmentType && (
          <Badge variant="neutral" icon="solar:clock-circle-bold">
            {t(`employment_types.${employmentType}`) || employmentType}
          </Badge>
        )}
      </div>

      {renderSalary()}

      <div className="card-footer-row">
        <div className="card-footer-item">
          <Icon icon="solar:eye-bold" width="14" height="14" />
          <span>
            {viewsCount} {t('common.views')}
          </span>
        </div>

        {onActionClick && actionLabel ? (
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={(e) => {
              e.stopPropagation();
              onActionClick(vacancy);
            }}
          >
            {actionIcon && <Icon icon={actionIcon} width="14" height="14" />}
            {actionLabel}
          </button>
        ) : (
          <div className="card-footer-item">
            <Icon icon="solar:calendar-date-bold" width="14" height="14" />
            <span>
              {formatDate(createdAt)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
