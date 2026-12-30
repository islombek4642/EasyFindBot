/**
 * EasyFindBot — App Header Chrome
 */

import React from 'react';
import { Icon } from '@iconify/react';
import { useAuth } from '../../hooks/useAuth.js';
import { useTranslation } from '../../locales/index.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import botAvatar from '../../../assets/bot_avatar.png';

const LANG_FLAGS = {
  uz: 'circle-flags:uz',
  ru: 'circle-flags:ru',
  en: 'circle-flags:us',
};

export function AppHeader() {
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
          <div className="header-brand-group">
            <div className="brand-icon-box" title="EasyFind">
              <img
                src={botAvatar}
                alt="EasyFind"
                className="brand-avatar-img"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
            <span className="brand-title">EasyFind</span>
          </div>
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
