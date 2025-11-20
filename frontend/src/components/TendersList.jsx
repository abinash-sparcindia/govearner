import { useState, useEffect } from 'react';
import { getTenders, bookmarkTender, unbookmarkTender, exportTendersCSV } from '../services/api';
import './TendersList.css';

const TendersList = ({ 
  refreshTrigger, 
  refreshTenders,
  onTenderClick,
  selectedForComparison,
  onComparisonToggle,
  onOpenComparison,
  onClearComparison
}) => {
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [minSimilarity, setMinSimilarity] = useState(0);
  const [deadlineFilter, setDeadlineFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('similarity');
  const [sortOrder, setSortOrder] = useState('desc');
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());

  const fetchTenders = async () => {
    setLoading(true);
    setError(null);

    try {
      const filters = {};
      if (searchQuery.trim()) {
        filters.search = searchQuery.trim();
      }
      if (minSimilarity > 0) {
        filters.minSimilarity = minSimilarity;
      }
      if (deadlineFilter) {
        filters.deadline = deadlineFilter;
      }
      if (sortBy) {
        filters.sortBy = sortBy;
      }
      if (sortOrder) {
        filters.sortOrder = sortOrder;
      }

      const result = await getTenders(filters);
      const tendersList = result.tenders || [];
      setTenders(tendersList);
      
      // Update bookmarked IDs set
      const bookmarked = new Set(tendersList.filter(t => t.isBookmarked).map(t => t.id));
      setBookmarkedIds(bookmarked);
    } catch (err) {
      setError(err.message || 'Failed to fetch tenders. Please upload a capability statement first.');
      setTenders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenders();
  }, [refreshTrigger, refreshTenders, minSimilarity, deadlineFilter, searchQuery, sortBy, sortOrder]);

  const handleSimilarityChange = (e) => {
    setMinSimilarity(parseFloat(e.target.value));
  };

  const handleDeadlineChange = (e) => {
    setDeadlineFilter(e.target.value);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleSortChange = (e) => {
    const value = e.target.value;
    if (value === 'similarity-desc') {
      setSortBy('similarity');
      setSortOrder('desc');
    } else if (value === 'similarity-asc') {
      setSortBy('similarity');
      setSortOrder('asc');
    } else if (value === 'deadline-asc') {
      setSortBy('deadline');
      setSortOrder('asc');
    } else if (value === 'deadline-desc') {
      setSortBy('deadline');
      setSortOrder('desc');
    } else if (value === 'value-desc') {
      setSortBy('value');
      setSortOrder('desc');
    } else if (value === 'value-asc') {
      setSortBy('value');
      setSortOrder('asc');
    }
  };

  const clearFilters = () => {
    setMinSimilarity(0);
    setDeadlineFilter('');
    setSearchQuery('');
  };

  const hasActiveFilters = minSimilarity > 0 || deadlineFilter !== '' || searchQuery.trim() !== '';


  const handleBookmarkToggle = async (e, tenderId) => {
    e.stopPropagation(); // Prevent opening modal when clicking bookmark button
    
    try {
      const isBookmarked = bookmarkedIds.has(tenderId);
      
      if (isBookmarked) {
        await unbookmarkTender(tenderId);
        setBookmarkedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(tenderId);
          return newSet;
        });
      } else {
        await bookmarkTender(tenderId);
        setBookmarkedIds(prev => new Set([...prev, tenderId]));
      }
      
      // Update the tender in the list
      setTenders(prevTenders => 
        prevTenders.map(t => 
          t.id === tenderId 
            ? { ...t, isBookmarked: !isBookmarked }
            : t
        )
      );
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      alert('Failed to update bookmark. Please try again.');
    }
  };


  const handleExport = async () => {
    try {
      const filters = {};
      if (searchQuery.trim()) {
        filters.search = searchQuery.trim();
      }
      if (minSimilarity > 0) {
        filters.minSimilarity = minSimilarity;
      }
      if (deadlineFilter) {
        filters.deadline = deadlineFilter;
      }
      if (sortBy) {
        filters.sortBy = sortBy;
      }
      if (sortOrder) {
        filters.sortOrder = sortOrder;
      }

      const blob = await exportTendersCSV(filters);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tenders-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export tenders. Please try again.');
    }
  };

  const getSimilarityColor = (similarity) => {
    if (similarity >= 70) return '#10b981'; // Green
    if (similarity >= 50) return '#f59e0b'; // Amber
    if (similarity >= 30) return '#ef4444'; // Red
    return '#6b7280'; // Gray
  };

  const getSimilarityLabel = (similarity) => {
    if (similarity >= 70) return 'High Match';
    if (similarity >= 50) return 'Moderate Match';
    if (similarity >= 30) return 'Low Match';
    return 'Poor Match';
  };

  if (loading) {
    return (
      <div className="tenders-container">
        <div className="loading-state">
          <div className="spinner-large"></div>
          <p>Loading tenders...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tenders-container">
        <div className="error-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <h3>Unable to Load Tenders</h3>
          <p>{error}</p>
          <button onClick={fetchTenders} className="retry-btn">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (tenders.length === 0 && !loading) {
    return (
      <div className="tenders-container">
        <div className="filters-section">
          <div className="filters-header">
            <h3>Filters</h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="clear-filters-btn">
                Clear Filters
              </button>
            )}
          </div>
          
          <div className="filters-grid">
            <div className="filter-group">
              <label htmlFor="similarity-slider">
                Minimum Similarity: <span className="filter-value">{minSimilarity}%</span>
              </label>
              <div className="slider-container">
                <input
                  type="range"
                  id="similarity-slider"
                  min="0"
                  max="100"
                  step="1"
                  value={minSimilarity}
                  onChange={handleSimilarityChange}
                  className="similarity-slider"
                />
                <div className="slider-labels">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="deadline-filter">
                Deadline Before:
              </label>
              <input
                type="date"
                id="deadline-filter"
                value={deadlineFilter}
                onChange={handleDeadlineChange}
                className="deadline-input"
              />
            </div>
          </div>
        </div>

        <div className="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          <h3>No Tenders Found</h3>
          <p>
            {hasActiveFilters
              ? 'No tenders match your current filters. Try adjusting your filters or clearing them.'
              : 'Please upload a capability statement first to see ranked tenders.'}
          </p>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="retry-btn" style={{ marginTop: '1rem' }}>
              Clear Filters
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="tenders-container">
      <div className="tenders-header">
        <div>
          <div className="header-top">
            <div>
              <h2>Top {tenders.length} Matching Tenders</h2>
              <p>Ranked by semantic similarity to your capability statement</p>
            </div>
            <button onClick={handleExport} className="export-btn" title="Export to CSV">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Export CSV
            </button>
          </div>
        </div>
        <button onClick={fetchTenders} className="refresh-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Refresh
        </button>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3>Filters & Search</h3>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="clear-filters-btn">
              Clear Filters
            </button>
          )}
        </div>

        <div className="search-sort-row">
          <div className="search-group">
            <label htmlFor="search-input">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
              Search Tenders
            </label>
            <input
              type="text"
              id="search-input"
              placeholder="Search by title or description..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="search-input"
            />
          </div>

          <div className="sort-group">
            <label htmlFor="sort-select">Sort By:</label>
            <select
              id="sort-select"
              value={`${sortBy}-${sortOrder}`}
              onChange={handleSortChange}
              className="sort-select"
            >
              <option value="similarity-desc">Similarity (High to Low)</option>
              <option value="similarity-asc">Similarity (Low to High)</option>
              <option value="deadline-asc">Deadline (Earliest)</option>
              <option value="deadline-desc">Deadline (Latest)</option>
              <option value="value-desc">Value (High to Low)</option>
              <option value="value-asc">Value (Low to High)</option>
            </select>
          </div>
        </div>
        
        <div className="filters-grid">
          <div className="filter-group">
            <label htmlFor="similarity-slider">
              Minimum Similarity: <span className="filter-value">{minSimilarity}%</span>
            </label>
            <div className="slider-container">
              <input
                type="range"
                id="similarity-slider"
                min="0"
                max="100"
                step="1"
                value={minSimilarity}
                onChange={handleSimilarityChange}
                className="similarity-slider"
              />
              <div className="slider-labels">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="deadline-filter">
              Deadline Before:
            </label>
            <input
              type="date"
              id="deadline-filter"
              value={deadlineFilter}
              onChange={handleDeadlineChange}
              className="deadline-input"
            />
          </div>
        </div>
      </div>

      <div className="tenders-grid">
        {tenders.map((tender, index) => (
          <div key={tender.id} className="tender-card" onClick={() => onTenderClick(tender.id)}>
            <div className="tender-rank">#{index + 1}</div>
            <div className="tender-header">
              <div className="tender-title-section">
                <label className="compare-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedForComparison.has(tender.id)}
                    onChange={(e) => {
                      e.stopPropagation();
                      onComparisonToggle(tender.id);
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <span className="checkmark"></span>
                </label>
                <h3>{tender.title}</h3>
              </div>
              <div className="tender-header-right">
                <button
                  className={`bookmark-btn ${bookmarkedIds.has(tender.id) ? 'bookmarked' : ''}`}
                  onClick={(e) => handleBookmarkToggle(e, tender.id)}
                  title={bookmarkedIds.has(tender.id) ? 'Remove bookmark' : 'Bookmark this tender'}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={bookmarkedIds.has(tender.id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                </button>
                <div className="similarity-badge" style={{ backgroundColor: getSimilarityColor(tender.similarity) }}>
                  <span className="similarity-score">{tender.similarity}%</span>
                  <span className="similarity-label">{getSimilarityLabel(tender.similarity)}</span>
                </div>
              </div>
            </div>
            <p className="tender-description">{tender.description}</p>
            <div className="tender-details">
              <div className="detail-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>{tender.department}</span>
              </div>
              <div className="detail-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>Deadline: {tender.deadline}</span>
              </div>
              <div className="detail-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="1" x2="12" y2="23"></line>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
                <span>{tender.value}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};

export default TendersList;

