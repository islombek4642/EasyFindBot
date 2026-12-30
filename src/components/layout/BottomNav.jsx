/**
 * EasyFindBot — Floating Bottom Navigation Chrome
 */

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Icon } from '@iconify/react';
import { ROUTES } from '../../constants/routes.js';
import { useTranslation } from '../../locales/index.jsx';
import { useAuth } from '../../hooks/useAuth.js';

export function BottomNav({ activeTab, onTabChange }) {
  const { t, lang } = useTranslation();
  const { user, isAdmin } = useAuth();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const trackRef = useRef(null);
  const btnRefs = useRef({});
  const [gliderStyle, setGliderStyle] = useState({ x: 0, w: 0 });

  useEffect(() => {
    // Record baseline height when keyboard is closed
    let baseHeight = typeof window !== 'undefined' ? window.innerHeight : 0;

    const isTextInput = (el) => {
      if (!el || !el.tagName) return false;
      const tag = el.tagName.toLowerCase();
      if (tag === 'textarea') return true;
      if (tag === 'input') {
        const type = (el.type || 'text').toLowerCase();
        return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image'].includes(type);
      }
      return false;
    };

    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    // 1. Focusin: as soon as user taps a text input on mobile, hide the bottom nav
    const handleFocusIn = (e) => {
      if (isTouch && isTextInput(e.target)) {
        setIsKeyboardOpen(true);
      }
    };

    // 2. Focusout: when user leaves input, restore bottom nav
    const handleFocusOut = () => {
      setTimeout(() => {
        const active = document.activeElement;
        if (!isTextInput(active)) {
          setIsKeyboardOpen(false);
          baseHeight = window.innerHeight;
        }
      }, 60);
    };

    // 3. Resize handler: accurately detects when keyboard opens/closes via height change
    const handleResize = () => {
      if (!isTouch) return;
      const currentHeight = window.innerHeight;
      const vvHeight = window.visualViewport ? window.visualViewport.height : currentHeight;
      const effectiveHeight = Math.min(currentHeight, vvHeight);

      // If viewport has expanded back to (or near) baseline height, keyboard is closed
      if (effectiveHeight >= baseHeight - 60) {
        setIsKeyboardOpen(false);
        baseHeight = Math.max(baseHeight, currentHeight);
      } else if (baseHeight - effectiveHeight > 100) {
        // If viewport shrank significantly, keyboard is open
        setIsKeyboardOpen(true);
      }
    };

    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);
    window.addEventListener('resize', handleResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
    }

    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('resize', handleResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
      }
    };
  }, []);

  const tgUser = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initDataUnsafe?.user : null;
  const profilePhoto = user?.photo_url || tgUser?.photo_url || null;
  const profileInitial = (
    user?.first_name ||
    user?.firstName ||
    tgUser?.first_name ||
    user?.username ||
    'U'
  ).charAt(0).toUpperCase();

  const dockTabs = [
    {
      key: ROUTES.VACANCIES,
      label: t('nav.vacancies'),
      icon: 'solar:suitcase-tag-bold',
      iconOutline: 'solar:suitcase-tag-linear',
      color: '#FF9500',
    },
    {
      key: ROUTES.POST_JOB,
      label: t('nav.post_job'),
      icon: 'solar:add-circle-bold',
      iconOutline: 'solar:add-circle-linear',
      color: '#34C759',
    },
    {
      key: ROUTES.RESUMES,
      label: t('nav.resumes'),
      icon: 'solar:users-group-rounded-bold',
      iconOutline: 'solar:users-group-rounded-linear',
      color: '#AF52DE',
    },
    ...(isAdmin
      ? [
          {
            key: ROUTES.ADMIN,
            label: t('nav.admin'),
            icon: 'solar:shield-star-bold',
            iconOutline: 'solar:shield-star-linear',
            color: '#FF3B30',
          },
        ]
      : []),
  ];

  const activeDockIdx = dockTabs.findIndex((tab) => tab.key === activeTab);
  const isProfileActive = activeTab === ROUTES.PROFILE;

  useLayoutEffect(() => {
    const updateGlider = () => {
      const btn = btnRefs.current[activeTab];
      if (btn) {
        setGliderStyle({ x: btn.offsetLeft, w: btn.offsetWidth });
      }
    };
    updateGlider();
    const timer = setTimeout(updateGlider, 340);
    window.addEventListener('resize', updateGlider);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateGlider);
    };
  }, [activeTab, isAdmin, lang]);

  if (activeTab === ROUTES.ADMIN) return null;

  const handleTabClick = (key) => {
    if (activeTab === key) return;
    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.HapticFeedback) {
      try {
        window.Telegram.WebApp.HapticFeedback.selectionChanged();
      } catch (err) {
        // Ignore haptic outside supported clients
      }
    }
    onTabChange(key);
  };

  return (
    <nav className={`floating-bottom-nav ${isKeyboardOpen ? 'keyboard-hidden' : ''}`}>
      <div className="nav-pill-dock">
        <div
          ref={trackRef}
          className="nav-track"
          style={{
            '--glider-x': `${gliderStyle.x}px`,
            '--glider-w': `${gliderStyle.w}px`,
          }}
        >
          <span className={`nav-glider ${activeDockIdx < 0 || !gliderStyle.w ? 'hidden' : ''}`} />
          {dockTabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => { btnRefs.current[tab.key] = el; }}
                type="button"
                className={`nav-tab-btn ${isActive ? 'active' : ''}`}
                style={{ '--nav-badge-color': tab.color }}
                onClick={() => handleTabClick(tab.key)}
                aria-label={tab.label}
              >
                <span className="nav-icon">
                  <Icon
                    icon={isActive ? tab.icon : tab.iconOutline}
                    width={isActive ? '16' : '20'}
                    height={isActive ? '16' : '20'}
                  />
                </span>
                <span className="nav-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className={`nav-profile-orb ${isProfileActive ? 'active' : ''}`}
        onClick={() => handleTabClick(ROUTES.PROFILE)}
        aria-label={t('nav.profile')}
        title={t('nav.profile')}
      >
        {profilePhoto ? (
          <img src={profilePhoto} alt={t('nav.profile')} className="nav-avatar-img" />
        ) : (
          <span className="nav-avatar-fallback">{profileInitial}</span>
        )}
      </button>
    </nav>
  );
}
