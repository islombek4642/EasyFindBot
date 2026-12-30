/**
 * EasyFindBot — Vacancies Discovery View
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { api } from '../../services/api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useTranslation } from '../../locales/index.jsx';
import { CATEGORIES } from '../../constants/categories.js';
import { REGIONS } from '../../constants/regions.js';
import {
  Input,
  Select,
  VacancyCard,
  EmptyState,
  Skeleton,
  Button,
} from '../../components/common/index.js';
import { VacancyDetailModal } from './VacancyDetailModal.jsx';

export function VacanciesView({ initialVacancyId = null, onClearInitialVacancyId = null }) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [vacancies, setVacancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [salaryMin, setSalaryMin] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Detail Modal & Applied State
  const [activeVacancy, setActiveVacancy] = useState(null);
  const [appliedVacancyIds, setAppliedVacancyIds] = useState(new Set());
  const [applying, setApplying] = useState(false);

  // Load User's Applied Vacancies
  const fetchMyApplications = useCallback(async () => {
    try {
      const res = await api.getMyApplications();
      if (res && res.items) {
        setAppliedVacancyIds(new Set(res.items.map((app) => app.vacancyId)));
      }
    } catch (err) {
      console.error('Failed to load my applications:', err);
    }
  }, []);

  // Debounced search for API calls
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Fetch Vacancies List
  const fetchVacancies = useCallback(async (pageNum = 1, append = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const res = await api.getVacancies({
        search: debouncedSearch.trim() || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        region: selectedRegion !== 'all' ? selectedRegion : undefined,
        salaryMin: salaryMin ? Number(salaryMin) : undefined,
        page: pageNum,
        limit: 15,
      });

      const list = res?.items || res?.vacancies || [];
      setVacancies((prev) => (append ? [...prev, ...list] : list));
      setHasMore(res?.hasMore || false);
    } catch (err) {
      console.error('Failed to load vacancies:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedSearch, selectedCategory, selectedRegion, salaryMin]);

  useEffect(() => {
    fetchMyApplications();
  }, [fetchMyApplications]);

  useEffect(() => {
    setPage(1);
    fetchVacancies(1, false);
  }, [fetchVacancies]);

  // Deep Link Opener
  useEffect(() => {
    if (initialVacancyId) {
      api.getVacancyById({ id: initialVacancyId })
        .then((res) => {
          const vac = res?.vacancy || res;
          if (vac && (vac.title || vac.id)) setActiveVacancy(vac);
        })
        .catch((err) => console.error('Deep link vacancy not found:', err))
        .finally(() => {
          if (onClearInitialVacancyId) onClearInitialVacancyId();
        });
    }
  }, [initialVacancyId, onClearInitialVacancyId]);

  const handleApply = async (vacId, coverLetter) => {
    try {
      setApplying(true);
      const res = await api.applyVacancy({ vacancyId: vacId, coverLetter });
      if (res && (res.success || res.ok)) {
        setAppliedVacancyIds((prev) => new Set([...prev, vacId]));
        if (typeof window !== 'undefined' && window.Telegram?.WebApp?.HapticFeedback) {
          window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
        }
        return true;
      } else {
        const errorMsg = res?.error || t('common.error');
        if (typeof window !== 'undefined' && window.Telegram?.WebApp?.showAlert) {
          window.Telegram.WebApp.showAlert(errorMsg);
        } else {
          alert(errorMsg);
        }
        return false;
      }
    } catch (err) {
      console.error('Apply error:', err);
      const errorMsg = err.message || t('common.error');
      if (typeof window !== 'undefined' && window.Telegram?.WebApp?.showAlert) {
        window.Telegram.WebApp.showAlert(errorMsg);
      } else {
        alert(errorMsg);
      }
      return false;
    } finally {
      setApplying(false);
    }
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchVacancies(nextPage, true);
  };

  const regionOptions = [
    { value: 'all', label: t('regions.all'), icon: 'solar:map-point-wave-bold' },
    ...REGIONS.map((r) => ({
      value: r,
      label: t(`regions.${r}`) || r,
      icon: r === 'remote' ? 'solar:global-bold' : 'solar:map-point-bold',
    })),
  ];

  // Client-side text filter on title or company
  const filteredVacancies = vacancies.filter((v) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const comp = v.companyName || v.company || '';
    return (
      (v.title && v.title.toLowerCase().includes(q)) ||
      (comp && comp.toLowerCase().includes(q))
    );
  });

  const hasActiveFilters = Boolean(
    (selectedCategory && selectedCategory !== 'all') ||
    (selectedRegion && selectedRegion !== 'all') ||
    salaryMin ||
    (searchQuery && searchQuery.trim().length > 0)
  );

  return (
    <div className="page-content">
      {/* Search & Filter Bar */}
      <div className="search-toolbar">
        <Input
          placeholder={t('vacancies.search_placeholder')}
          icon="solar:magnifer-linear"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          rightIcon={searchQuery ? 'solar:close-circle-bold' : null}
          onRightIconClick={() => setSearchQuery('')}
          className="search-toolbar-input"
        />
        <Button
          variant="secondary"
          size="md"
          icon={viewMode === 'grid' ? 'solar:list-bold' : 'solar:widget-2-bold'}
          onClick={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
          aria-label="Toggle layout"
        />
        <Button
          variant={showFilters ? 'primary' : 'secondary'}
          size="md"
          icon="solar:tuning-bold"
          onClick={() => setShowFilters(!showFilters)}
          aria-label={t('common.filter')}
        />
      </div>

      {/* Smooth Collapsible Filter Drawer */}
      <div className={`filter-drawer-wrap ${showFilters ? 'open' : ''}`}>
        <div className="filter-drawer-inner">
          <div className="glass-card filter-panel">
            <Select
              label={t('vacancies.filter_region')}
              icon="solar:map-point-bold"
              options={regionOptions}
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
            />

            <Input
              label={t('vacancies.filter_salary_min')}
              icon="solar:wallet-bold"
              type="number"
              inputMode="numeric"
              placeholder="5000000"
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
            />

            <div className="filter-panel-actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedRegion('all');
                  setSelectedCategory('all');
                  setSalaryMin('');
                }}
              >
                {t('common.clear')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 1-Tap Category Horizontal Chips */}
      <div className="chip-strip">
        <button
          type="button"
          className={`chip-btn ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          <Icon icon="fluent-emoji:sparkles" width="15" height="15" />
          {t('categories.all')}
        </button>
        {CATEGORIES.map((cat) => {
          const isSel = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              className={`chip-btn ${isSel ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              <Icon icon={cat.icon} width="14" height="14" />
              {t(`categories.${cat.id}`) || cat.id}
            </button>
          );
        })}
      </div>

      {/* Vacancy Feed */}
      {loading ? (
        <Skeleton type="card" count={4} />
      ) : filteredVacancies.length === 0 ? (
        <EmptyState
          icon="solar:folder-open-bold"
          title={t('vacancies.empty_title')}
          description={hasActiveFilters ? t('vacancies.empty_desc') : t('vacancies.empty_no_data')}
          actionLabel={hasActiveFilters ? t('common.clear_filters') : t('common.refresh')}
          actionIcon={hasActiveFilters ? 'solar:filter-remove-bold' : 'solar:restart-bold'}
          onAction={() => {
            if (hasActiveFilters) {
              setSelectedCategory('all');
              setSelectedRegion('all');
              setSalaryMin('');
              setSearchQuery('');
            } else {
              setPage(1);
              fetchVacancies(1, false);
            }
          }}
        />
      ) : (
        <>
          <div className={viewMode === 'grid' ? 'cards-grid-2col' : 'feed-list'}>
            {filteredVacancies.map((vac) => (
              <VacancyCard
                key={vac.id}
                vacancy={vac}
                compact={viewMode === 'grid'}
                hasApplied={appliedVacancyIds.has(vac.id)}
                onClick={() => setActiveVacancy(vac)}
              />
            ))}
          </div>

          {hasMore && (
            <div className="load-more-wrap">
              <Button
                variant="secondary"
                size="md"
                loading={loadingMore}
                onClick={handleLoadMore}
              >
                {t('common.loading')}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Vacancy Detail Modal */}
      <VacancyDetailModal
        vacancy={activeVacancy}
        isOpen={Boolean(activeVacancy)}
        onClose={() => setActiveVacancy(null)}
        hasApplied={activeVacancy ? appliedVacancyIds.has(activeVacancy.id) : false}
        onApply={handleApply}
        applying={applying}
      />
    </div>
  );
}
