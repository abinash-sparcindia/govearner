import { useState, useEffect } from 'react';
import { getTenderById, bookmarkTender, unbookmarkTender } from '../services/api';
import './TenderDetailsModal.css';

const TenderDetailsModal = ({ tenderId, isOpen, onClose, onBookmarkChange }) => {
  const [tender, setTender] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    if (isOpen && tenderId) {
      fetchTenderDetails();
    }
  }, [isOpen, tenderId]);

  const fetchTenderDetails = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getTenderById(tenderId);
      setTender(result.tender);
      setIsBookmarked(result.tender.isBookmarked || false);
    } catch (err) {
      setError(err.message || 'Failed to load tender details');
    } finally {
      setLoading(false);
    }
  };

  const getSimilarityColor = (similarity) => {
    if (similarity >= 70) return '#10b981';
    if (similarity >= 50) return '#f59e0b';
    if (similarity >= 30) return '#ef4444';
    return '#6b7280';
  };

  const getSimilarityLabel = (similarity) => {
    if (similarity >= 70) return 'High Match';
    if (similarity >= 50) return 'Moderate Match';
    if (similarity >= 30) return 'Low Match';
    return 'Poor Match';
  };

  const handleBookmarkToggle = async () => {
    try {
      if (isBookmarked) {
        await unbookmarkTender(tenderId);
        setIsBookmarked(false);
      } else {
        await bookmarkTender(tenderId);
        setIsBookmarked(true);
      }
      
      if (onBookmarkChange) {
        onBookmarkChange();
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      alert('Failed to update bookmark. Please try again.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        {loading && (
          <div className="modal-loading">
            <div className="spinner-large"></div>
            <p>Loading tender details...</p>
          </div>
        )}

        {error && (
          <div className="modal-error">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <h3>Error</h3>
            <p>{error}</p>
            <button onClick={fetchTenderDetails} className="retry-btn">
              Retry
            </button>
          </div>
        )}

        {tender && !loading && !error && (
          <>
            <div className="modal-header">
              <h2>{tender.title}</h2>
              <div className="modal-header-right">
                <button
                  className={`bookmark-btn-large ${isBookmarked ? 'bookmarked' : ''}`}
                  onClick={handleBookmarkToggle}
                  title={isBookmarked ? 'Remove bookmark' : 'Bookmark this tender'}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                </button>
                <div className="similarity-badge-large" style={{ backgroundColor: getSimilarityColor(tender.similarity) }}>
                  <span className="similarity-score-large">{tender.similarity}%</span>
                  <span className="similarity-label-large">{getSimilarityLabel(tender.similarity)}</span>
                </div>
              </div>
            </div>

            <div className="modal-body">
              <div className="tender-info-grid">
                <div className="info-item">
                  <div className="info-label">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    Department
                  </div>
                  <div className="info-value">{tender.department}</div>
                </div>

                <div className="info-item">
                  <div className="info-label">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    Deadline
                  </div>
                  <div className="info-value">{tender.deadline}</div>
                </div>

                <div className="info-item">
                  <div className="info-label">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="1" x2="12" y2="23"></line>
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                    </svg>
                    Value
                  </div>
                  <div className="info-value">{tender.value}</div>
                </div>

                <div className="info-item">
                  <div className="info-label">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                    </svg>
                    Tender ID
                  </div>
                  <div className="info-value">{tender.id}</div>
                </div>
              </div>

              <div className="description-section">
                <h3>Description</h3>
                <p>{tender.description}</p>
              </div>

              {tender.similarityBreakdown && (
                <div className="similarity-breakdown-section">
                  <h3>Similarity Breakdown</h3>
                  <div className="breakdown-summary">
                    <div className="summary-item">
                      <span className="summary-label">Overall Match:</span>
                      <span className="summary-value">{tender.similarityBreakdown.overallSimilarity}%</span>
                    </div>
                    <div className="summary-item">
                      <span className="summary-label">Aspects Analyzed:</span>
                      <span className="summary-value">{tender.similarityBreakdown.totalAspectsAnalyzed}</span>
                    </div>
                  </div>
                  
                  {tender.similarityBreakdown.topMatchingAspects && tender.similarityBreakdown.topMatchingAspects.length > 0 && (
                    <div className="top-aspects">
                      <h4>Top Matching Areas:</h4>
                      <div className="aspects-tags">
                        {tender.similarityBreakdown.topMatchingAspects.map((aspect, idx) => (
                          <span key={idx} className="aspect-tag">{aspect}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="aspects-breakdown">
                    <h4>Detailed Breakdown:</h4>
                    {tender.similarityBreakdown.aspects && tender.similarityBreakdown.aspects.length > 0 ? (
                      <div className="aspects-list">
                        {tender.similarityBreakdown.aspects.map((aspect, idx) => (
                          <div key={idx} className="aspect-item">
                            <div className="aspect-header">
                              <span className="aspect-name">{aspect.aspect}</span>
                              <span className="aspect-score">{aspect.similarity}%</span>
                            </div>
                            <div className="aspect-progress">
                              <div 
                                className="aspect-progress-bar" 
                                style={{ 
                                  width: `${aspect.similarity}%`,
                                  backgroundColor: aspect.similarity >= 70 ? '#10b981' : 
                                                  aspect.similarity >= 50 ? '#f59e0b' : 
                                                  aspect.similarity >= 30 ? '#ef4444' : '#6b7280'
                                }}
                              ></div>
                            </div>
                            {aspect.matchingKeywords && aspect.matchingKeywords.length > 0 && (
                              <div className="aspect-keywords">
                                <span className="keywords-label">Matching keywords:</span>
                                <div className="keywords-list">
                                  {aspect.matchingKeywords.map((keyword, kIdx) => (
                                    <span key={kIdx} className="keyword-tag">{keyword}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="breakdown-note">No detailed breakdown available.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TenderDetailsModal;

