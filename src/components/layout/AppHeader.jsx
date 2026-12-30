/**
 * EasyFindBot — App Header Chrome
 */

import React from 'react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../hooks/useAuth.js';
import { useTranslation } from '../../locales/index.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';

const LANG_FLAGS = {
  uz: 'circle-flags:uz',
  ru: 'circle-flags:ru',
  en: 'circle-flags:us',
};

export function AppHeader({
  showFilterControls = false,
  showFilters = false,
  hasActiveFilters = false,
  onToggleFilters,
  viewMode = 'grid',
  onToggleViewMode,
}) {
  const { updateLanguage } = useAuth();
  const { lang, setLang, t } = useTranslation();

  const cycleLanguage = () => {
    const langs = ['uz', 'ru', 'en'];
    const current = lang || 'uz';
    const nextIdx = (langs.indexOf(current) + 1) % langs.length;
    const nextLang = langs[nextIdx];
    setLang(nextLang);
    if (updateLanguage) {
      updateLanguage(nextLang);
    }
  };

  const currentFlag = LANG_FLAGS[lang] || 'circle-flags:uz';

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-brand">
          {showFilterControls && (
            <div className="header-control-pill">
              <button
                type="button"
                className={`header-icon-btn ${showFilters || hasActiveFilters ? 'active' : ''}`}
                onClick={onToggleFilters}
                aria-label={t('common.filter')}
                title={t('common.filter')}
              >
                <Icon icon="solar:tuning-bold" width="16" height="16" />
                <span>{t('common.filter')}</span>
              </button>

              <span className="header-pill-divider" />

              <button
                type="button"
                className="header-icon-btn"
                onClick={onToggleViewMode}
                aria-label="Toggle layout"
                title="Toggle layout"
              >
                <Icon
                  icon={viewMode === 'grid' ? 'solar:list-bold' : 'solar:widget-2-bold'}
                  width="16"
                  height="16"
                />
              </button>
            </div>
          )}
        </div>

        <div className="header-control-pill">
          <button
            type="button"
            className="lang-btn"
            onClick={cycleLanguage}
            title={t('profile.language') || "Tilni o'zgartirish"}
            aria-label="Switch Language"
          >
            <Icon
              icon={currentFlag}
              width="15"
              height="15"
              className="lang-flag-icon"
            />
            <span>{(lang || 'uz').toUpperCase()}</span>
          </button>

          <span className="header-pill-divider" />

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
