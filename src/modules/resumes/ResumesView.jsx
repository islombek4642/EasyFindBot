/**
 * EasyFindBot — Resumes / Specialists Discovery View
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
  ResumeCard,
  EmptyState,
  Skeleton,
  Button,
} from '../../components/common/index.js';
import { CreateResumeModal } from './CreateResumeModal.jsx';
import { ResumeDetailModal } from './ResumeDetailModal.jsx';

export function ResumesView() {
  const { t } = useTranslation();
  const { resume } = useAuth();
  const [selectedResume, setSelectedResume] = useState(null);

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Modal
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Debounced search for API calls
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchResumes = useCallback(async (pageNum = 1, append = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const res = await api.getResumes({
        search: debouncedSearch.trim() || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        region: selectedRegion !== 'all' ? selectedRegion : undefined,
        page: pageNum,
        limit: 15,
      });

      const list = res?.items || res?.resumes || [];
      setResumes((prev) => (append ? [...prev, ...list] : list));
      setHasMore(res?.hasMore || false);
    } catch (err) {
      console.error('Failed to load resumes:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedSearch, selectedCategory, selectedRegion]);

  useEffect(() => {
    setPage(1);
    fetchResumes(1, false);
  }, [fetchResumes]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchResumes(nextPage, true);
  };

  const regionOptions = [
    { value: 'all', label: t('regions.all'), icon: 'solar:map-point-wave-bold' },
    ...REGIONS.map((r) => ({
      value: r,
      label: t(`regions.${r}`) || r,
      icon: r === 'remote' ? 'solar:global-bold' : 'solar:map-point-bold',
    })),
  ];

  const filteredResumes = resumes.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const candidateName = r.fullName || (r.user ? [r.user.firstName, r.user.lastName].filter(Boolean).join(' ') : '') || '';
    const skillsStr = Array.isArray(r.skills) ? r.skills.join(' ') : (r.skills || '');
    return (
      (r.title && r.title.toLowerCase().includes(q)) ||
      (candidateName && candidateName.toLowerCase().includes(q)) ||
      skillsStr.toLowerCase().includes(q)
    );
  });

  const hasActiveFilters = Boolean(
    (selectedCategory && selectedCategory !== 'all') ||
    (selectedRegion && selectedRegion !== 'all') ||
    (searchQuery && searchQuery.trim().length > 0)
  );

  return (
    <div className="page-content">
      {/* Top Banner to Create/Edit Resume */}
      <div className="glass-card resume-cta-banner">
        <div className="resume-cta-left">
          <Icon icon="flat-color-icons:document" width="24" height="24" className="resume-cta-icon" />
          <div className="resume-cta-title">
            {resume ? t('resumes.edit_btn') : t('resumes.create_btn')}
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={resume ? 'solar:pen-bold' : 'solar:add-circle-bold'}
          onClick={() => setShowCreateModal(true)}
        >
          {resume ? t('resumes.edit_btn') : t('resumes.create_btn')}
        </Button>
      </div>

      {/* Search & Filter Bar */}
      <div className="search-toolbar">
        <Input
          placeholder={t('resumes.search_placeholder')}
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

            <div className="filter-panel-actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedRegion('all');
                  setSelectedCategory('all');
                }}
              >
                {t('common.clear')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 1-Tap Category Chips */}
      <div className="chip-strip">
        <button
          type="button"
          className={`chip-btn ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          <Icon icon="flat-color-icons:list" width="15" height="15" />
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

      {/* Resumes Feed */}
      {loading ? (
        <Skeleton type="card" count={4} />
      ) : filteredResumes.length === 0 ? (
        <EmptyState
          icon="solar:user-cross-bold"
          title={t('resumes.empty_title')}
          description={t('resumes.empty_desc')}
          actionLabel={hasActiveFilters ? t('common.clear_filters') : t('resumes.create_btn')}
          actionIcon={hasActiveFilters ? 'solar:filter-remove-bold' : 'solar:add-circle-bold'}
          onAction={() => {
            if (hasActiveFilters) {
              setSelectedCategory('all');
              setSelectedRegion('all');
              setSearchQuery('');
            } else {
              setShowCreateModal(true);
            }
          }}
        />
      ) : (
        <>
          <div className={viewMode === 'grid' ? 'cards-grid-2col' : 'feed-list'}>
            {filteredResumes.map((res) => (
              <ResumeCard
                key={res.id}
                resume={res}
                compact={viewMode === 'grid'}
                onClick={() => setSelectedResume(res)}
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

      {/* Create / Edit Resume Modal */}
      <CreateResumeModal
        isOpen={showCreateModal}
        existingResume={resume}
        onClose={() => setShowCreateModal(false)}
        onSaved={() => {
          fetchResumes(1, false);
        }}
      />

      {/* Resume Detail Modal */}
      <ResumeDetailModal
        resume={selectedResume}
        isOpen={Boolean(selectedResume)}
        onClose={() => setSelectedResume(null)}
      />
    </div>
  );
}
