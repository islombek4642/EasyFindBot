/**
 * EasyFindBot — Main Mini App Root Component
 */

import React, { useState, useEffect } from 'react';
import { ROUTES } from './constants/routes.js';
import { useDeepLink } from './hooks/useDeepLink.js';
import { AppHeader } from './components/layout/AppHeader.jsx';
import { BottomNav } from './components/layout/BottomNav.jsx';
import { VacanciesView } from './modules/vacancies/VacanciesView.jsx';
import { PostJobWizard } from './modules/post-job/PostJobWizard.jsx';
import { ResumesView } from './modules/resumes/ResumesView.jsx';
import { ProfileView } from './modules/profile/ProfileView.jsx';
import { AdminPanelView } from './modules/admin/AdminPanelView.jsx';

export function App() {
  const {
    initialRoute,
    deepLinkVacancyId,
    initialProfileModal,
    clearDeepLinkVacancyId,
    clearInitialProfileModal,
  } = useDeepLink();

  const [activeTab, setActiveTab] = useState(initialRoute);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [hasActiveFilters, setHasActiveFilters] = useState(false);

  // Synchronize initial route from deep link
  useEffect(() => {
    if (initialRoute) {
      setActiveTab(initialRoute);
    }
  }, [initialRoute]);

  const handleTabChange = (nextTab) => {
    setShowFilters(false);
    setHasActiveFilters(false);
    setActiveTab(nextTab);
  };

  // Inform Telegram client that Mini App is initialized and ready
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      try {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
      } catch (err) {
        // Safe outside Telegram
      }
    }
  }, []);

  const showFilterControls = activeTab === ROUTES.VACANCIES || activeTab === ROUTES.RESUMES;

  return (
    <div className="app-container">
      <AppHeader
        showFilterControls={showFilterControls}
        showFilters={showFilters}
        hasActiveFilters={hasActiveFilters}
        onToggleFilters={() => setShowFilters((prev) => !prev)}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
      />

      <main className="app-main">
        {activeTab === ROUTES.VACANCIES && (
          <VacanciesView
            initialVacancyId={deepLinkVacancyId}
            onClearInitialVacancyId={clearDeepLinkVacancyId}
            showFilters={showFilters}
            viewMode={viewMode}
            onActiveFiltersChange={setHasActiveFilters}
          />
        )}

        {activeTab === ROUTES.POST_JOB && (
          <PostJobWizard
            onSuccess={() => {
              handleTabChange(ROUTES.VACANCIES);
            }}
          />
        )}

        {activeTab === ROUTES.RESUMES && (
          <ResumesView
            showFilters={showFilters}
            viewMode={viewMode}
            onActiveFiltersChange={setHasActiveFilters}
          />
        )}

        {activeTab === ROUTES.PROFILE && (
          <ProfileView
            initialModal={initialProfileModal}
            onClearInitialModal={clearInitialProfileModal}
          />
        )}

        {activeTab === ROUTES.ADMIN && (
          <AdminPanelView onExit={() => handleTabChange(ROUTES.VACANCIES)} />
        )}
      </main>

      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  );
}
